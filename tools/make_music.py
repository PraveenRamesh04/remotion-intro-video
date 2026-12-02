#!/usr/bin/env python3
"""Synthesise the music bed: a calm, original ambient-electronic track, stdlib only.

Structure (87.3 BPM, so a bar is 2.75 s and the 4-chord loop is 22 s):

- 0 s: soft pad on a Dmaj7 / Bm9 / Gmaj7 / A7sus4 loop, 1 s fade-in.
- ~5.5 s: a gentle quarter-note pluck pulse.
- 16.5 s: light kick on beats 1 and 3, arp moves to eighths.
- 44 s (the Differentiator section): lift: brighter pad, kick on every beat, shaker, octave arp.
- 66 s: resolves to the home chord, rhythm thins out, last 3 s fade out.

All randomness comes from one seeded ``random.Random``, so every run writes the same samples.
Writes public/music.mp3 (stereo, 44.1 kHz, 192k) via a temporary wav.
"""

from __future__ import annotations

import argparse
import math
import subprocess
import sys
import tempfile
import wave
from array import array
from collections.abc import Sequence
from pathlib import Path
from random import Random

ROOT = Path(__file__).resolve().parent.parent
RATE = 44_100
DURATION = 78.0
SEED = 1517
TAU = 2 * math.pi

BAR = 2.75
BEAT = BAR / 4
BARS_PER_CHORD = 2
KICK_FROM = 6 * BAR  # 16.5 s
LIFT_AT = 16 * BAR  # 44.0 s
RESOLVE_AT = 24 * BAR  # 66.0 s
FADE_IN = 1.0
FADE_OUT = 3.0
PEAK_DB = -3.0

TONIC = 50  # D3
# (root in semitones above the tonic, chord tones above that root)
CHORDS: tuple[tuple[int, tuple[int, ...]], ...] = (
    (0, (0, 4, 7, 11)),  # Dmaj7
    (-3, (0, 3, 7, 14)),  # Bm(add9)
    (-7, (0, 4, 7, 11)),  # Gmaj7
    (-5, (0, 5, 7, 10)),  # A7sus4
)
HOME = (0, (0, 4, 7, 14))  # Dadd9 for the resolve
ARPEGGIO = (0, 2, 1, 3, 2, 1, 3, 2)

Track = list[float]


def samples(seconds: float, rate: int = RATE) -> int:
    return max(0, round(seconds * rate))


def note_hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def add(track: Track, sound: Sequence[float], start: int, gain: float = 1.0) -> None:
    """Mix ``sound`` into ``track`` from sample ``start``, cutting whatever falls outside."""
    first = max(0, -start)
    last = min(len(sound), len(track) - start)
    if last <= first:
        return
    a, b = start + first, start + last
    track[a:b] = [
        x + y * gain for x, y in zip(track[a:b], sound[first:last], strict=True)
    ]


def fade_edges(buffer: list[float], attack: int, release: int) -> list[float]:
    n = len(buffer)
    for i in range(min(n, attack)):
        buffer[i] *= i / attack
    for i in range(min(n, release)):
        buffer[n - 1 - i] *= i / release
    return buffer


def chord_at(time: float) -> tuple[int, tuple[int, ...]]:
    if time >= RESOLVE_AT - 1e-6:
        return HOME
    index = int(time / (BAR * BARS_PER_CHORD) + 1e-6) % len(CHORDS)
    return CHORDS[index]


def pad(
    midis: Sequence[int], length: float, detune: float, bright: float, rate: int = RATE
) -> list[float]:
    """A held chord with a slow swell. ``bright`` adds upper harmonics for the lift."""
    n = samples(length, rate)
    out = [0.0] * n
    for k, midi in enumerate(midis):
        step = TAU * note_hz(midi) * (1 + detune) / rate
        wobble = TAU * (0.11 + 0.03 * k) / rate
        level = 0.03 if k == 0 else 0.022  # the first note is the bass
        h2 = 0.12 + 0.18 * bright
        h3 = 0.04 * bright
        for i in range(n):
            p = step * i
            amp = level * (0.85 + 0.15 * math.sin(wobble * i + k))
            out[i] += amp * (
                math.sin(p) + h2 * math.sin(2.003 * p) + h3 * math.sin(3.007 * p)
            )
    return fade_edges(out, samples(0.9, rate), samples(1.2, rate))


def pluck(midi: int, rate: int = RATE) -> list[float]:
    step = TAU * note_hz(midi) / rate
    out = []
    for i in range(samples(0.7, rate)):
        t = i / rate
        tone = math.sin(step * i) * math.exp(-t / 0.22)
        tone += math.sin(2 * step * i) * 0.25 * math.exp(-t / 0.08)
        tone += math.sin(4.01 * step * i) * 0.06 * math.exp(-t / 0.03)
        out.append(tone * 0.05)
    return fade_edges(out, samples(0.006, rate), samples(0.1, rate))


def kick(rate: int = RATE) -> list[float]:
    phase = 0.0
    out = []
    for i in range(samples(0.38, rate)):
        t = i / rate
        hz = 46.0 + (110.0 - 46.0) * math.exp(-t * 30)
        phase += TAU * hz / rate
        out.append(math.sin(phase) * math.exp(-t / 0.13) * 0.16)
    return fade_edges(out, samples(0.004, rate), samples(0.06, rate))


def shaker(rng: Random, rate: int = RATE) -> list[float]:
    """Seeded high-passed noise with a fast decay."""
    out = []
    low = 0.0
    a = 1.0 - math.exp(-TAU * 6000 / rate)
    for i in range(samples(0.07, rate)):
        noise = rng.random() * 2 - 1
        low += a * (noise - low)
        out.append((noise - low) * math.exp(-i / rate / 0.016) * 0.025)
    return fade_edges(out, samples(0.004, rate), samples(0.02, rate))


def render(
    duration: float = DURATION, seed: int = SEED, rate: int = RATE
) -> tuple[Track, Track]:
    """Left and right channels, ``round(duration * rate)`` samples each."""
    total = samples(duration, rate)
    left, right = [0.0] * total, [0.0] * total
    rng = Random(seed)

    # Pads: one per chord change, overlapping slightly so changes crossfade.
    chord_len = BAR * BARS_PER_CHORD
    pads: dict[tuple[tuple[int, ...], float, float, float], list[float]] = {}
    start = 0.0
    while start < duration:
        final = start >= RESOLVE_AT - 1e-6
        length = (duration - start) if final else min(chord_len + 1.0, duration - start)
        root, tones = chord_at(start)
        notes = (TONIC + root - 12, *(TONIC + root + t for t in tones))
        bright = 1.0 if LIFT_AT - 1e-6 <= start < RESOLVE_AT - 1e-6 else 0.0
        gain = 1.0 if start >= LIFT_AT - 1e-6 else 0.85
        for channel, detune in ((left, -0.0018), (right, 0.0018)):
            key = (notes, round(length, 4), detune, bright)
            if key not in pads:
                pads[key] = pad(notes, length, detune, bright, rate)
            add(channel, pads[key], samples(start, rate), gain)
        if final:
            break
        start += chord_len

    plucks: dict[int, list[float]] = {}
    kick_sound = kick(rate)
    shakers = [shaker(rng, rate) for _ in range(4)]
    eighth = BEAT / 2
    for index in range(int(duration / eighth) + 1):
        time = index * eighth
        if time >= duration - 0.05:
            break
        position = samples(time, rate)
        on_beat = index % 2 == 0
        beat_number = index // 2
        resolved = time >= RESOLVE_AT - 1e-6
        lifted = LIFT_AT - 1e-6 <= time < RESOLVE_AT - 1e-6
        kicking = KICK_FROM - 1e-6 <= time < RESOLVE_AT + 2 * BAR - 1e-6

        if on_beat and kicking and (lifted or beat_number % 2 == 0):
            gain = (1.0 if lifted else 0.8) * (0.9 + 0.1 * rng.random())
            if resolved:
                gain *= 0.6
            add(left, kick_sound, position, gain)
            add(right, kick_sound, position, gain)
        if lifted and not on_beat:
            sound = shakers[index % len(shakers)]
            add(left, sound, position, 0.8)
            add(right, sound, position, 1.0)

        # Pulse: quarters from bar 2, eighths once the kick is in, thinning after the resolve.
        if time < 2 * BAR:
            continue
        if not on_beat and (time < KICK_FROM or resolved):
            continue
        if resolved and time > duration - FADE_OUT:
            continue
        root, tones = chord_at(time)
        degree = ARPEGGIO[index % len(ARPEGGIO)]
        midi = TONIC + root + tones[degree] + 12
        if lifted and index % 8 == 7:
            midi += 12
        if midi not in plucks:
            plucks[midi] = pluck(midi, rate)
        gain = (0.55 + 0.45 * min(1.0, time / KICK_FROM)) * (0.85 + 0.15 * rng.random())
        if lifted:
            gain *= 1.15
        pan = 0.3 if index % 4 < 2 else -0.3
        add(left, plucks[midi], position, gain * (1 - pan))
        add(right, plucks[midi], position, gain * (1 + pan))

    fade_in = samples(min(FADE_IN, duration / 4), rate)
    fade_out = samples(min(FADE_OUT, duration / 4), rate)
    for channel in (left, right):
        for i in range(min(fade_in, total)):
            channel[i] *= i / fade_in
        for i in range(min(fade_out, total)):
            channel[total - 1 - i] *= (i / fade_out) ** 1.5

    peak = max((abs(v) for channel in (left, right) for v in channel), default=0.0)
    if peak > 0:
        scale = 10 ** (PEAK_DB / 20) / peak
        left[:] = [v * scale for v in left]
        right[:] = [v * scale for v in right]
    return left, right


def write_wav(
    path: Path, left: Sequence[float], right: Sequence[float], rate: int = RATE
) -> None:
    pcm = array("h")
    for lv, rv in zip(left, right, strict=True):
        pcm.append(max(-32767, min(32767, round(lv * 32767))))
        pcm.append(max(-32767, min(32767, round(rv * 32767))))
    if sys.byteorder == "big":
        pcm.byteswap()
    with wave.open(str(path), "wb") as out:
        out.setnchannels(2)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes(pcm.tobytes())


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", type=Path, default=ROOT / "public" / "music.mp3")
    parser.add_argument("--duration", type=float, default=DURATION)
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args(argv)

    left, right = render(args.duration, args.seed)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "music.wav"
        write_wav(wav, left, right)
        command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav)]
        command += ["-c:a", "libmp3lame", "-b:a", "192k", str(args.out)]
        subprocess.run(command, check=True)
    print(f"wrote {args.out} ({len(left) / RATE:.2f} s, stereo, {RATE} Hz)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
