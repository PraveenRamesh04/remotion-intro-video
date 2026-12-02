"""Tests for the pure parts of make_voice.py and make_music.py (no Kokoro, numpy or ffmpeg)."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import make_music
import make_voice

RATE = 1000  # a small rate keeps the synthetic clips short


def fake_synthesiser(seconds_at_1x: float, rate: int = RATE):
    """Returns 0.1 s of silence, then speech lasting ``seconds_at_1x / speed``, then 0.1 s of silence."""
    calls: list[float] = []

    def synthesise(text: str, speed: float) -> list[float]:
        calls.append(speed)
        pad = [0.0] * round(0.1 * rate)
        return pad + [0.5] * round(seconds_at_1x / speed * rate) + pad

    return synthesise, calls


class SlotTests(unittest.TestCase):
    def test_slot_runs_to_next_frame_minus_gap(self) -> None:
        slots = make_voice.slot_seconds([0, 30, 90], fps=30, end_frame=150, gap=0.12)
        self.assertEqual(len(slots), 3)
        self.assertAlmostEqual(slots[0], 0.88)
        self.assertAlmostEqual(slots[1], 1.88)
        self.assertAlmostEqual(slots[2], 1.88)

    def test_last_slot_uses_end_frame(self) -> None:
        slots = make_voice.slot_seconds([2047], fps=30)
        self.assertAlmostEqual(slots[0], (2340 - 2047) / 30 - 0.12)

    def test_frames_too_close_raise(self) -> None:
        with self.assertRaises(ValueError):
            make_voice.slot_seconds([0, 3], fps=30, end_frame=100, gap=0.12)

    def test_script_file_slots_are_positive(self) -> None:
        script = make_voice.load_script(make_voice.ROOT / "voice" / "script.json")
        slots = make_voice.slot_seconds(
            [line.frame for line in script.lines], script.fps
        )
        self.assertTrue(all(slot > 0 for slot in slots))


class TrimTests(unittest.TestCase):
    def test_trims_silence_keeping_padding(self) -> None:
        samples = (
            [0.0] * 500 + [0.001] * 100 + [0.3, -0.4, 0.2] + [0.002] * 100 + [0.0] * 500
        )
        start, end = make_voice.trim_bounds(
            samples, rate=RATE, threshold_db=-40, lead=0.01, tail=0.02
        )
        self.assertEqual(start, 600 - 10)
        self.assertEqual(end, 603 + 20)

    def test_padding_is_clamped_to_the_array(self) -> None:
        samples = [0.5, 0.5, 0.0, 0.0]
        self.assertEqual(
            make_voice.trim_bounds(samples, rate=RATE, lead=0.1, tail=0.1), (0, 4)
        )

    def test_all_silent_returns_empty(self) -> None:
        self.assertEqual(
            make_voice.trim_bounds([0.0, 0.001, -0.002], rate=RATE), (0, 0)
        )
        self.assertEqual(len(make_voice.trim_silence([0.0] * 10, rate=RATE)), 0)

    def test_negative_samples_count_as_loud(self) -> None:
        trimmed = make_voice.trim_silence([0.0] * 100 + [-0.5] + [0.0] * 100, rate=RATE)
        self.assertIn(-0.5, trimmed)
        self.assertLess(len(trimmed), 201)


class FitTests(unittest.TestCase):
    def test_speed_steps_end_at_max(self) -> None:
        self.assertEqual(
            make_voice.speed_steps(1.0, 0.05, 1.25), [1.0, 1.05, 1.1, 1.15, 1.2, 1.25]
        )
        self.assertEqual(make_voice.speed_steps(1.0, 0.1, 1.25), [1.0, 1.1, 1.2, 1.25])

    def test_fits_at_base_speed_without_retry(self) -> None:
        synthesise, calls = fake_synthesiser(1.0)
        clip, speed = make_voice.fit_clip(synthesise, "hi", slot=1.5, rate=RATE)
        self.assertEqual(speed, 1.0)
        self.assertEqual(calls, [1.0])
        self.assertLessEqual(len(clip) / RATE, 1.5)

    def test_steps_up_speed_until_it_fits(self) -> None:
        # Speech of 1.2 s plus 0.05 s of trim padding needs speed >= 1.2 for a 1.05 s slot.
        synthesise, calls = fake_synthesiser(1.2)
        clip, speed = make_voice.fit_clip(synthesise, "hi", slot=1.05, rate=RATE)
        self.assertEqual(speed, 1.2)
        self.assertEqual(calls, [1.0, 1.05, 1.1, 1.15, 1.2])
        self.assertLessEqual(len(clip) / RATE, 1.05)

    def test_raises_when_too_long_at_max_speed(self) -> None:
        synthesise, calls = fake_synthesiser(3.0)
        with self.assertRaises(make_voice.FitError):
            make_voice.fit_clip(synthesise, "hi", slot=1.0, rate=RATE)
        self.assertEqual(calls[-1], 1.25)


class GainTests(unittest.TestCase):
    def test_peak_ceiling_wins_over_loudness_target(self) -> None:
        gain = make_voice.normalise_gain(
            peak=1.0, rms=0.01, target_rms_db=-19, ceiling_db=-1
        )
        self.assertAlmostEqual(gain, 10 ** (-1 / 20))

    def test_quiet_speech_is_raised_to_target(self) -> None:
        gain = make_voice.normalise_gain(
            peak=0.1, rms=0.05, target_rms_db=-20, ceiling_db=-1
        )
        self.assertAlmostEqual(gain * 0.05, 0.1)


class MusicTests(unittest.TestCase):
    def test_one_second_render_has_exact_sample_count(self) -> None:
        left, right = make_music.render(duration=1.0)
        self.assertEqual(len(left), make_music.RATE)
        self.assertEqual(len(right), make_music.RATE)

    def test_render_is_deterministic_and_within_range(self) -> None:
        first = make_music.render(duration=1.0, seed=7)
        second = make_music.render(duration=1.0, seed=7)
        self.assertEqual(first, second)
        self.assertLessEqual(max(abs(v) for channel in first for v in channel), 1.0)


if __name__ == "__main__":
    unittest.main()
