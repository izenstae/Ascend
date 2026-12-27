# The recorded Swedish and Hebrew

Every Swedish and Hebrew text the app says aloud is a recording in `voice/sv-<hash>/` and `voice/he-<hash>/`, made once on a computer. The app only plays files: no server, no key, no cost.

- **Swedish voice**: [Supertonic 3](https://github.com/supertone-inc/supertonic), voice number 2, set to Swedish. The code is MIT, the model [OpenRAIL-M](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE): say that the voice is computer-made wherever it is used, as the app's shadowing lesson does. Of 13 free voices tried, a Swedish speech recognizer understood this one best. The three Piper Swedish voices were misheard on the sj-sound every time.
- **Hebrew voice**: [BlueTTS](https://github.com/maxmelichov/BlueTTS) with the [BlueV3 weights](https://huggingface.co/notmax123/BlueV3-onnx), voice "noa". The code is MIT, the decoder OpenRAIL-M (say that the voice is computer-made), and the voice's timbre comes from a [LibriTTS-R](https://www.openslr.org/141/) speaker (CC BY 4.0). Its own reader ignores the vowel points and guesses the word from its letters, so `hebrew.py` turns the course's pointed text into phonetic letters first and the voice reads those. A word said with the wrong vowel, shva or stress goes in `WORDS` there.
- **What gets recorded**: `texts.js` lists it from the course itself. Some drills build more sentences than can be recorded, so with recordings present they ask from a fixed set (`VOX_POOL` in `sb/vox.js`).

## After changing Swedish or Hebrew text or a drill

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

A Swedish number or abbreviation the voice should not guess at is written out in `SAY` in `make.py`, a Hebrew one in `NUMBERS` in `hebrew.py`.

For Hebrew the work folder's name ends in `he`, the voice is other files, and there is one more step first:

```sh
W=/tmp/voice-work-he; mkdir -p $W     # with ear-model as above
pip install phonikud==0.4.1 blue-onnx==3.1.0 renikud-plus==0.6.0 huggingface_hub
hf download notmax123/BlueV3-onnx --local-dir $W/voice-model
export HEBREW_G2P=$W/voice-model/frontend/renikud/model.onnx
python3 tools/voice/make.py sounds $W  # then speak, check, again, pack
```
