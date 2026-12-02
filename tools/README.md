# Audio tools

Two scripts make the audio for the 78 s (2340 frames at 30 fps) intro video.

## `make_voice.py`: voiceover

Reads `voice/script.json` and synthesises each line locally with
[Kokoro](https://github.com/thewh1teagle/kokoro-onnx). For each line it:

1. synthesises the text with the script's `voice` at speed 1.0,
2. trims leading and trailing silence (below about −40 dBFS),
3. checks the clip fits its slot: from the line's `frame` to the next line's frame (the last line
   runs to frame 2340), minus a 0.12 s gap,
4. if it runs long, re-synthesises at 1.05, 1.10, … up to 1.25; if it still doesn't fit, the
   script exits non-zero and names the line.

The clips are placed at their frames on a mono 24 kHz timeline, normalised (peak ≤ −1 dBFS) and
written to `public/voiceover.mp3` (128k). `voice/timing.json` records each line's `startFrame`,
`endFrame` (first frame after the speech ends) and the `speed` used. A table prints one row per line.

### Install

```sh
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile numpy
```

The model is Kokoro-82M v1.0 in ONNX form (Apache-2.0). Download `kokoro-v1.0.onnx` and
`voices-v1.0.bin` from the release assets of the `kokoro-onnx` project
(<https://github.com/thewh1teagle/kokoro-onnx/releases>). By default the script looks for them at

- `~/.cache/hyperframes/tts/models/kokoro-v1.0.onnx`
- `~/.cache/hyperframes/tts/voices/voices-v1.0.bin`

Pass `--model` and `--voices` to use other paths, and `--voice` to override the script's voice.

```sh
.venv/bin/python tools/make_voice.py
```

### Change the script and re-time

1. Edit `voice/script.json`: change a line's `text`, or its `frame` (30 fps) to move where it starts.
   Frames must increase, and the last one must be before 2340.
2. Run `make_voice.py` again. Check the table: `dur s` must stay under `slot s`, and a `speed` above
   1.00 means the line was sped up to fit.
3. If a line doesn't fit, shorten its text or move the next line's frame later.
4. Use the new `voice/timing.json` to line up captions and scenes in the video.

## `make_music.py`: music bed

Synthesises an original, calm ambient-electronic bed with only the Python standard library: a soft
pad on a four-chord loop, a gentle pluck pulse/arpeggio, a light kick from 16.5 s, a lift at 44 s
(the Differentiator section), and a resolve to the home chord at 66 s, with a 1 s fade-in and a 3 s
fade-out. It is seeded, so every run gives the same audio. Output: `public/music.mp3`, 78.0 s,
stereo, 44.1 kHz, 192k.

```sh
python3 tools/make_music.py            # options: --seed, --duration, --out
```

Both scripts need `ffmpeg` on the `PATH` for the mp3 encoding.

## Tests

```sh
python3 -m unittest discover tools/tests
```

They cover slot computation, silence trimming, the speed-step fitting (with a fake synthesiser),
gain and the music render's length and determinism. They don't need Kokoro or numpy.
