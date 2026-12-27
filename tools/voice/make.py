"""Records every Swedish text the app can say. Run it from the repository root; see README.md here for the setup.

    python3 tools/voice/make.py speak  WORK   one clip per text into WORK/clips (skips what is there; safe to stop and start)
    python3 tools/voice/make.py check  WORK   a Swedish speech recognizer listens to the short clips; WORK/doubt.json lists misheard ones
    python3 tools/voice/make.py again  WORK   records the doubtful ones a few more times and keeps the take that is understood best
    python3 tools/voice/make.py pack   WORK   writes voice/sv-<hash>/ (the clips joined into packs of about 400 KB, and index.json)
"""
import sys, os, re, json, glob, hashlib, subprocess, difflib, shutil
from multiprocessing import Pool
import numpy as np

STEP, WORK = sys.argv[1], sys.argv[2]
CLIPS, RATE, VOICE, PROCS = WORK + "/clips", 24000, 2, 4
TEXTS = json.loads(subprocess.check_output(["node", "tools/voice/texts.js"]))

# written forms the voice should not have to guess at
SAY = [(r"\b2-3\b", "två tre"), (r"\b25:e\b", "tjugofemte"), (r"\b55\b", "femtiofem"), (r"\b1900-talet\b", "nittonhundratalet"),
       (r"\b1628\b", "sextonhundratjugoåtta"), (r"\b1961\b", "nittonhundrasextioett"), (r"\b1994\b", "nittonhundranittiofyra"), (r"\b2006\b", "tjugohundrasex"),
       (r"\bVM\b", "ve-em"), (r"\bOS-", "o-ess-"), (r"\bNHL\b", "en-hå-ell"), (r"['’]", ""), (r" – ", " "), (r" / ", ", ")]
# words it reads with the wrong vowel length or sj-sound as spelled, and the spelling that comes out right
AS = {"ful": "fuul", "kal": "kaal", "brun": "bruun", "vis": "viis", "viss": "visss", "stjärna": "skärna", "Kakan äts.": "Kaakan äts.", "Kakan åts.": "Kaakan åts."}
def spoken(t):
    for a, b in SAY: t = re.sub(a, b, t)
    if re.search(r"\d", t): raise SystemExit("write this number out in SAY: " + t)
    return t if re.search(r"[.!?]$", t) else t + "."
def name(t): return hashlib.md5(t.encode()).hexdigest()[:16]

tts = None
def voice():
    global tts
    if tts: return tts
    import sherpa_onnx as so
    d = glob.glob(WORK + "/voice-model/*/")[0]
    s = so.OfflineTtsSupertonicModelConfig(*[d + f for f in ["duration_predictor.int8.onnx", "text_encoder.int8.onnx", "vector_estimator.int8.onnx", "vocoder.int8.onnx", "tts.json", "unicode_indexer.bin", "voice.bin"]])
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=s, num_threads=1)))
    return tts
def take(text, speed=0.95):
    """one reading, sentence by sentence, with the silence at both ends cut and the loudness evened out"""
    import sherpa_onnx as so
    g = so.GenerationConfig(); g.sid = VOICE; g.num_steps = 10; g.speed = speed; g.extra = {"lang": "sv"}
    parts = []
    for s in re.findall(r"[^.!?]+[.!?]+", spoken(AS.get(text, text))):
        a = voice().generate(s.strip(), g); x = np.array(a.samples, dtype="f4"); sr = a.sample_rate
        n = sr // 100; e = np.sqrt(np.add.reduceat(x * x, np.arange(0, len(x), n)) / n); on = np.where(e > max(e.max() * 0.02, 1e-4))[0]
        x = x[max(0, on[0] * n - sr // 25): min(len(x), (on[-1] + 1) * n + sr // 8)]
        f = sr // 100; x[:f] *= np.linspace(0, 1, f); x[-f * 3:] *= np.linspace(1, 0, f * 3)
        parts += ([np.zeros(int(sr * .35), "f4")] if parts else []) + [x]
    x = np.concatenate(parts); loud = np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)); x = x * min(0.11 / loud, 0.95 / np.abs(x).max())
    return x, sr
def save(t, x, sr):
    p = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-ar", str(RATE), "-b:a", "32k", "-write_xing", "0", "-id3v2_version", "0", "-map_metadata", "-1", CLIPS + "/" + name(t) + ".part.mp3"], input=x.astype("f4").tobytes(), check=True)
    os.replace(CLIPS + "/" + name(t) + ".part.mp3", CLIPS + "/" + name(t) + ".mp3")
def speak(t): save(t, *take(t)); return 1

ear = None
def hear(waves):
    """what a Swedish listener makes of some clips played one after the other"""
    global ear
    import sherpa_onnx as so
    if not ear:
        d = glob.glob(WORK + "/ear-model/*/turbo-encoder.int8.onnx")[0].replace("encoder.int8.onnx", "")
        ear = so.OfflineRecognizer.from_whisper(encoder=d + "encoder.int8.onnx", decoder=d + "decoder.int8.onnx", tokens=d + "tokens.txt", language="sv", num_threads=PROCS)
    s = ear.create_stream(); s.accept_waveform(16000, np.concatenate(sum([[w, np.zeros(8000, "f4")] for w in waves], []))); ear.decode_stream(s); return s.result.text
def wave(t): return np.frombuffer(subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", CLIPS + "/" + name(t) + ".mp3", "-f", "f32le", "-ar", "16000", "-ac", "1", "-"]), dtype="f4")
ONES = "noll ett två tre fyra fem sex sju åtta nio tio elva tolv tretton fjorton femton sexton sjutton arton nitton".split()
TENS = "tjugo trettio fyrtio femtio sextio sjuttio åttio nittio".split()
def number(n):   # the recognizer writes numbers as digits
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10 - 2] + (ONES[n % 10] if n % 10 else "")
    return ("" if n < 200 else ONES[n // 100]) + "hundra" + (number(n % 100) if n % 100 else "")
def words(s): return re.sub(r"[^a-zåäöé ]", "", s.lower().replace("-", " ")).split()
def misheard(ts, text):
    A = [(w, t) for t in ts for w in words(spoken(t))]; B = words(re.sub(r"\d+", lambda m: number(int(m[0])) if len(m[0]) < 4 else m[0], text))
    ok = set(); [ok.update(range(m.a, m.a + m.size)) for m in difflib.SequenceMatcher(None, [a[0] for a in A], B, False).get_matching_blocks()]
    return list(dict.fromkeys(t for i, (w, t) in enumerate(A) if i not in ok))

def doubtful(pairs):
    """the texts not understood when their clips are played one after the other, about half a minute at a time"""
    out, batch, secs = [], [], 0
    for t, w in pairs + [(None, None)]:
        if batch and (t is None or secs + len(w) / 16000 + .5 > 29): out += misheard([b[0] for b in batch], hear([b[1] for b in batch])); batch, secs = [], 0
        if t is not None: batch.append((t, w)); secs += len(w) / 16000 + .5
    return out
def another(a):
    x, sr = take(*a); return a[0], x, sr

if __name__ == "__main__":
    os.makedirs(CLIPS, exist_ok=True); all_ = [x["text"] for x in TEXTS]
    if STEP == "speak":
        todo = [t for t in all_ if not os.path.exists(CLIPS + "/" + name(t) + ".mp3")]
        with Pool(PROCS) as p:
            for i, _ in enumerate(p.imap_unordered(speak, todo, 4), 1):
                if i % 200 == 0 or i == len(todo): print(i, "of", len(todo), flush=True)
    if STEP == "check":
        short = [x["text"] for x in TEXTS if x["kind"] != "reader" and len(x["text"]) > 1]
        few = [t for t in short if len(t.split()) < 3]; short = few + [t for t in short if len(t.split()) > 2][::14]   # every word, and one sentence in 14
        doubt = doubtful([(t, wave(t)) for t in short])
        json.dump(doubt, open(WORK + "/doubt.json", "w"), ensure_ascii=False); print(len(doubt), "of", len(short), "doubtful")
    if STEP == "again":
        import random
        left = json.load(open(WORK + "/doubt.json"))
        left = doubtful([(t, wave(t)) for t in random.Random(1).sample(left, len(left))])   # in other company: many were fine
        print(len(left), "to record again", flush=True)
        with Pool(PROCS) as p:
            for speed in [.95, .85, .9, .8]:
                if not left: break
                new = p.map(another, [(t, speed) for t in left])
                bad = set(doubtful([(t, np.interp(np.arange(0, len(x), sr / 16000), np.arange(len(x)), x).astype("f4")) for t, x, sr in new]))
                for t, x, sr in new:
                    if t not in bad: save(t, x, sr)
                left = [t for t in left if t in bad]; json.dump(left, open(WORK + "/doubt.json", "w"), ensure_ascii=False); print(len(left), "left at speed", speed, flush=True)
        json.dump(left, open(WORK + "/left.json", "w"), ensure_ascii=False); print("still misheard:", left)
    if STEP == "pack":
        packs, at, cur = [], {}, b""
        for t in all_:
            b = open(CLIPS + "/" + name(t) + ".mp3", "rb").read()
            if cur and len(cur) + len(b) > 400000: packs.append(cur); cur = b""
            at[t] = [len(packs), len(cur), len(b)]; cur += b
        packs.append(cur); h = hashlib.md5(b"".join(packs) + json.dumps(at).encode()).hexdigest()[:8]
        for d in glob.glob("voice/sv-*"): shutil.rmtree(d)
        d = "voice/sv-" + h; os.makedirs(d)
        for i, p in enumerate(packs): open(f"{d}/{i:03d}.mp3", "wb").write(p)
        json.dump({"packs": len(packs), "clips": at}, open(d + "/index.json", "w"), ensure_ascii=False, separators=(",", ":"))
        print(d, len(at), "clips", len(packs), "packs", sum(map(len, packs)) // 1000, "KB")
