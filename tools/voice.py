"""Records everything MAI says word for word, once, with Kokoro (an open voice model, Apache 2.0). Run it again after changing a text in blocks/answers.js: only new texts are recorded, unless you add --all.
   python tools/voice.py MODEL_FOLDER [--all]   (model.onnx and af_heart.bin from huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX; pip install kokoro-onnx soundfile)
   Writes public/voice/*.mp3 and blocks/clips.json: for each clip how far her mouth is open and how round it is, 20 times a second."""
import json, os, re, subprocess, sys
import numpy as np, onnxruntime as ort, soundfile as sf
from kokoro_onnx.tokenizer import Tokenizer

model, here = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = "import('./blocks/answers.js').then(m=>{const t=[...m.ANSWERS.map(a=>a.say),...Object.values(m.HERE),...Object.values(m.LINES),...Object.values(m.GREETING)];console.log(JSON.stringify([...new Set(t)].map(x=>[m.clipOf(x),x])))})"
texts = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=here, capture_output=True, text=True, encoding='utf8', check=True).stdout)
SAY = [(r'kosurivamsi5@gmail\.com', 'kosuri vamsi five, at gmail dot com'), (r'\bMAI\b', 'My'), (r'\bAI-AC\b', 'AI, AC'), (r"ASSETS '26", 'Assets twenty twenty-six'), (r"UISE '26", 'U.I.S.E. twenty twenty-six'), (r'UR2PhD', 'you are too, PhD'), (r'C#', 'C sharp'), (r'K-12', 'K twelve'), (r'WCAG 2\.2', 'WCAG two point two'), (r'DiscoverABILITY', 'Discover Ability'), (r'\bDr\.', 'Doctor'), (r'3D', 'three D'), (r'"', '')]
NAMES = [(r"\bVamsi\b", 'Vumsee'), (r"\bvamsi\b", 'Vumsee'), (r"\b[Kk]osuri\b", 'Kohsooree'), (r'\bBlockly\b', 'Block-lee')]
SOUNDS = [('kˈoʊsɔːɹˌiː', 'koʊsˈʊɹi')]   # Kosuri: the weight is on the middle
tok, net, style = Tokenizer(), ort.InferenceSession(os.path.join(model, 'model.onnx'), providers=['CPUExecutionProvider']), np.fromfile(os.path.join(model, 'af_heart.bin'), dtype=np.float32).reshape(-1, 1, 256)

def speak(text):
    sounds = tok.phonemize(text, 'en-us')
    for a, b in SOUNDS: sounds = sounds.replace(a, b)
    ids = tok.tokenize(sounds)[:508]
    wav = np.asarray(net.run(None, {'input_ids': np.array([[0, *ids, 0]], dtype=np.int64), 'style': style[len(ids)], 'speed': np.array([.97], dtype=np.float32)})[0]).ravel()
    loud = np.flatnonzero(np.abs(wav) > .01); return wav[max(0, loud[0] - 700):loud[-1] + 1400]

out, RATE = os.path.join(here, 'public', 'voice'), 24000; os.makedirs(out, exist_ok=True); clips = {}; secs = 0
for f in os.listdir(out):
    if f.endswith('.mp3') and f[:-4] not in dict(texts): os.remove(os.path.join(out, f))
path = os.path.join(here, 'blocks', 'clips.json'); old = json.load(open(path)) if os.path.exists(path) and '--all' not in sys.argv else {}
for key, text in texts:
    if key in old and os.path.exists(os.path.join(out, key + '.mp3')): clips[key] = old[key]; continue
    for a, b in SAY + NAMES: text = re.sub(a, b, text)
    parts = [speak(p) for p in re.findall(r'[^.!?]+[.!?]*', text) if p.strip()]; gap = np.zeros(int(RATE * .22), np.float32); wav = np.concatenate([np.zeros(int(RATE * .05), np.float32)] + [x for p in parts for x in (p, gap)]); wav *= .89 / np.abs(wav).max(); secs += len(wav) / RATE
    sf.write(os.path.join(out, key + '.mp3'), wav, RATE, format='MP3', subtype='MPEG_LAYER_III', compression_level=.72)
    n = RATE // 20; mouth, ring = '', ''; top = np.percentile([np.sqrt(np.mean(wav[i:i + n] ** 2)) for i in range(0, len(wav), n)], 92)
    for i in range(0, len(wav), n):
        w = wav[i:i + n]; rms = np.sqrt(np.mean(w ** 2)); spec = np.abs(np.fft.rfft(w * np.hanning(len(w)))) ** 2; hz = np.fft.rfftfreq(len(w), 1 / RATE); voiced = spec[hz < 1000].sum() / (spec.sum() + 1e-9)
        c = (spec[(hz > 250) & (hz < 3200)] * hz[(hz > 250) & (hz < 3200)]).sum() / (spec[(hz > 250) & (hz < 3200)].sum() + 1e-9)
        mouth += str(int(np.clip(9 * (rms / top) ** .8 * (.35 + .65 * voiced), 0, 9))); ring += str(int(np.clip(9 * (620 - c) / 330, 0, 9))) if rms > top * .15 else '0'
    clips[key] = [mouth, ring]
json.dump(clips, open(path, 'w'), separators=(',', ':')); print(len(texts), 'clips,', round(secs), 'new seconds,', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
