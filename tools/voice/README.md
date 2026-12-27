# The recorded Swedish

Every Swedish text the app says aloud is a recording in `voice/sv-<hash>/`, made once on a computer. The app only plays files: no server, no key, no cost.

- **Voice**: [Supertonic 3](https://github.com/supertone-inc/supertonic), voice number 2, set to Swedish. The code is MIT, the model [OpenRAIL-M](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE): say that the voice is computer-made wherever it is used, as the app's shadowing lesson does. Of 13 free voices tried, a Swedish speech recognizer understood this one best. The three Piper Swedish voices were misheard on the sj-sound every time.
- **What gets recorded**: `texts.js` lists it from the course itself. Seven drills and the numbers build more sentences than can be recorded, so with recordings present they ask from a fixed set (`VOX_POOL` in `sb/vox.js`).

## After changing Swedish text or a Swedish drill

`npm test` fails and names the texts with no recording. Then:

```sh
pip install sherpa-onnx numpy        # and ffmpeg
W=/tmp/voice-work; mkdir -p $W/voice-model $W/ear-model
R=https://github.com/k2-fsa/sherpa-onnx/releases/download
curl -L $R/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2 | tar xj -C $W/voice-model
curl -L $R/asr-models/sherpa-onnx-whisper-turbo.tar.bz2 | tar xj -C $W/ear-model
python3 tools/voice/make.py speak $W   # about half an hour for all of it on four cores
python3 tools/voice/make.py check $W   # a speech recognizer listens for clips that came out wrong
python3 tools/voice/make.py again $W   # and those are recorded again
python3 tools/voice/make.py pack  $W && node build.js
```

A number or abbreviation the voice should not guess at is written out in `SAY` in `make.py`.
