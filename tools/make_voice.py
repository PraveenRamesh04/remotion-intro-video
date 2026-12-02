#!/usr/bin/env python3
"""Synthesise the voiceover from voice/script.json with Kokoro and lay it on the video timeline.

Each script line has a frame (at the script's fps) where its speech must start. A clip must end at
least ``GAP`` seconds before the next line's frame (the last one before ``END_FRAME``). Clips that run
long are re-synthesised faster, in steps up to ``MAX_SPEED``; if one still doesn't fit the script
exits non-zero naming the line.

Writes public/voiceover.mp3 (mono, 24 kHz, 128k) and voice/timing.json.

Only the pure helpers (slots, trimming, fitting, gain) are needed by the tests; numpy, soundfile and
kokoro_onnx are imported inside ``main`` so the tests run on a bare Python.
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import tempfile
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path.home() / ".cache" / "hyperframes" / "tts"
DEFAULT_MODEL = CACHE / "models" / "kokoro-v1.0.onnx"
DEFAULT_VOICES = CACHE / "voices" / "voices-v1.0.bin"

RATE = 24_000
END_FRAME = 2340  # 78.0 s at 30 fps
GAP = 0.12  # seconds of quiet kept before the next line starts
SILENCE_DB = -40.0
LEAD = 0.01  # seconds kept before the first loud sample
TAIL = 0.04  # seconds kept after the last loud sample
BASE_SPEED = 1.0
SPEED_STEP = 0.05
MAX_SPEED = 1.25
TARGET_RMS_DB = -19.0  # speech RMS that lands near -16 LUFS
PEAK_CEILING_DB = -1.0


class FitError(Exception):
    """A line is too long for its slot even at the fastest speed."""


@dataclass(frozen=True)
class Line:
    id: str
    frame: int
    text: str


@dataclass(frozen=True)
class Script:
    voice: str
    fps: int
    lines: list[Line]


@dataclass(frozen=True)
class Placed:
    line: Line
    slot: float
    duration: float
    speed: float
    end_frame: int


def load_script(path: Path) -> Script:
    data = json.loads(path.read_text(encoding="utf-8"))
    lines = [
        Line(str(item["id"]), int(item["frame"]), str(item["text"]))
        for item in data["lines"]
    ]
    if not lines:
        raise ValueError(f"{path}: no lines")
    return Script(voice=str(data["voice"]), fps=int(data["fps"]), lines=lines)


def slot_seconds(
    frames: Sequence[int], fps: int, end_frame: int = END_FRAME, gap: float = GAP
) -> list[float]:
    """Seconds each line may last: up to the next line's frame (or ``end_frame``), minus ``gap``."""
    bounds = [*frames[1:], end_frame]
    slots = []
    for index, (start, stop) in enumerate(zip(frames, bounds, strict=True)):
        slot = (stop - start) / fps - gap
        if slot <= 0:
            raise ValueError(
                f"line {index}: frame {start} leaves no room before frame {stop}"
            )
        slots.append(slot)
    return slots


def db_to_amplitude(db: float) -> float:
    return 10 ** (db / 20)


def trim_bounds(
    samples: Sequence[float],
    rate: int = RATE,
    threshold_db: float = SILENCE_DB,
    lead: float = LEAD,
    tail: float = TAIL,
) -> tuple[int, int]:
    """Start and end index of the audible part, with a little padding. (0, 0) if all silent."""
    threshold = db_to_amplitude(threshold_db)
    n = len(samples)
    first = next((i for i in range(n) if abs(samples[i]) >= threshold), None)
    if first is None:
        return 0, 0
    last = next(i for i in range(n - 1, -1, -1) if abs(samples[i]) >= threshold)
    start = max(0, first - round(lead * rate))
    end = min(n, last + 1 + round(tail * rate))
    return start, end


def trim_silence(
    samples: Sequence[float], rate: int = RATE, threshold_db: float = SILENCE_DB
) -> Sequence[float]:
    start, end = trim_bounds(samples, rate, threshold_db)
    return samples[start:end]


def speed_steps(
    base: float = BASE_SPEED, step: float = SPEED_STEP, maximum: float = MAX_SPEED
) -> list[float]:
    """Speeds to try in order: ``base``, ``base + step``, … up to and including ``maximum``."""
    count = max(0, math.floor((maximum - base) / step + 1e-9))
    speeds = [round(base + i * step, 4) for i in range(count + 1)]
    if speeds[-1] < maximum - 1e-9:
        speeds.append(maximum)
    return speeds


def fit_clip(
    synthesise: Callable[[str, float], Sequence[float]],
    text: str,
    slot: float,
    rate: int = RATE,
    speeds: Sequence[float] | None = None,
) -> tuple[Sequence[float], float]:
    """Synthesise ``text`` at each speed until the trimmed clip fits ``slot`` seconds."""
    duration = 0.0
    for speed in speeds or speed_steps():
        clip = trim_silence(synthesise(text, speed), rate)
        duration = len(clip) / rate
        if 0 < duration <= slot:
            return clip, speed
    raise FitError(f"{duration:.2f}s even at the fastest speed, slot is {slot:.2f}s")


def normalise_gain(
    peak: float,
    rms: float,
    target_rms_db: float = TARGET_RMS_DB,
    ceiling_db: float = PEAK_CEILING_DB,
) -> float:
    """Gain that brings speech RMS to the target without pushing the peak past the ceiling."""
    if peak <= 0 or rms <= 0:
        return 1.0
    return min(db_to_amplitude(target_rms_db) / rms, db_to_amplitude(ceiling_db) / peak)


def frame_at(seconds: float, fps: int) -> int:
    """First whole frame at or after ``seconds``."""
    return math.ceil(seconds * fps - 1e-9)


def parse_args(argv: Sequence[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--script", type=Path, default=ROOT / "voice" / "script.json")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL)
    parser.add_argument("--voices", type=Path, default=DEFAULT_VOICES)
    parser.add_argument("--voice", help="override the script's voice")
    parser.add_argument("--out", type=Path, default=ROOT / "public" / "voiceover.mp3")
    parser.add_argument("--timing", type=Path, default=ROOT / "voice" / "timing.json")
    return parser.parse_args(argv)


def encode_mp3(wav: Path, out: Path, bitrate: str) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav)]
    command += ["-c:a", "libmp3lame", "-b:a", bitrate, str(out)]
    subprocess.run(command, check=True)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    import numpy as np
    import soundfile as sf
    from kokoro_onnx import Kokoro

    script = load_script(args.script)
    voice = args.voice or script.voice
    for path in (args.model, args.voices):
        if not path.is_file():
            print(f"missing model file: {path} (see tools/README.md)", file=sys.stderr)
            return 2
    kokoro = Kokoro(str(args.model), str(args.voices))

    def synthesise(text: str, speed: float) -> Any:
        samples, rate = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
        if rate != RATE:
            raise RuntimeError(f"Kokoro returned {rate} Hz, expected {RATE}")
        return np.asarray(samples, dtype=np.float32)

    slots = slot_seconds([line.frame for line in script.lines], script.fps)
    total = round(END_FRAME / script.fps * RATE)
    timeline = np.zeros(total, dtype=np.float32)
    speech = np.zeros(total, dtype=bool)
    placed: list[Placed] = []
    for line, slot in zip(script.lines, slots, strict=True):
        try:
            clip, speed = fit_clip(synthesise, line.text, slot)
        except FitError as error:
            print(f"line {line.id!r} does not fit: {error}", file=sys.stderr)
            return 1
        start = round(line.frame / script.fps * RATE)
        timeline[start : start + len(clip)] += clip
        speech[start : start + len(clip)] = True
        duration = len(clip) / RATE
        end_frame = frame_at(line.frame / script.fps + duration, script.fps)
        placed.append(Placed(line, slot, duration, speed, end_frame))

    voiced = timeline[speech]
    rms = (
        float(np.sqrt(np.mean(voiced.astype(np.float64) ** 2))) if voiced.size else 0.0
    )
    gain = normalise_gain(float(np.max(np.abs(timeline))), rms)
    timeline *= gain

    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "voiceover.wav"
        sf.write(wav, timeline, RATE, subtype="PCM_16")
        encode_mp3(wav, args.out, "128k")

    timing = {
        "fps": script.fps,
        "voice": voice,
        "lines": {
            p.line.id: {
                "startFrame": p.line.frame,
                "endFrame": p.end_frame,
                "speed": p.speed,
            }
            for p in placed
        },
    }
    args.timing.write_text(json.dumps(timing, indent=2) + "\n", encoding="utf-8")

    print(
        f"{'id':<12} {'frame':>5} {'end':>5} {'start s':>7} {'dur s':>6} {'slot s':>6} {'speed':>5}"
    )
    for p in placed:
        start_s = p.line.frame / script.fps
        print(
            f"{p.line.id:<12} {p.line.frame:>5} {p.end_frame:>5} {start_s:>7.2f} "
            f"{p.duration:>6.2f} {p.slot:>6.2f} {p.speed:>5.2f}"
        )
    print(
        f"gain {20 * math.log10(gain):+.1f} dB -> {args.out.relative_to(ROOT) if args.out.is_relative_to(ROOT) else args.out}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
