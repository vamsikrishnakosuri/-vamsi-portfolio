"""Records everything MAI says word for word, once, with Kokoro (an open voice model, Apache 2.0). Run it again after changing a text in blocks/answers.js: only new texts are recorded, unless you add --all.
   python tools/voice.py MODEL_FOLDER [--all]   (model.onnx and af_heart.bin from huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX; pip install kokoro-onnx soundfile)
   Writes public/voice/*.mp3 and blocks/clips.json: for each clip how far her mouth is open and how round it is, 20 times a second. The voice itself is in api/say.py, which speaks the live answers."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(here, 'api')); sys.dont_write_bytecode = True
from say import RATE, Voice, lips, loud, sentences, spoken

js = "import('./blocks/answers.js').then(m=>{const t=[...m.ANSWERS.map(a=>a.say),...Object.values(m.HERE),...Object.values(m.LINES),...Object.values(m.GREETING)];console.log(JSON.stringify([...new Set(t)].map(x=>[m.clipOf(x),x])))})"
texts = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=here, capture_output=True, text=True, encoding='utf8', check=True).stdout)
out, path = os.path.join(here, 'public', 'voice'), os.path.join(here, 'blocks', 'clips.json'); os.makedirs(out, exist_ok=True)
old = json.load(open(path)) if os.path.exists(path) and '--all' not in sys.argv else {}; clips, secs, voice = {}, 0, Voice(sys.argv[1])
for f in os.listdir(out):
    if f.endswith('.mp3') and f[:-4] not in dict(texts): os.remove(os.path.join(out, f))
for key, text in texts:
    if key in old and os.path.exists(os.path.join(out, key + '.mp3')): clips[key] = old[key]; continue
    gap = np.zeros(int(RATE * .22), np.float32); wav = np.concatenate([np.zeros(int(RATE * .05), np.float32)] + [x for p in sentences(spoken(text)) for x in (loud(voice.sentence(p)), gap)]); secs += len(wav) / RATE
    sf.write(os.path.join(out, key + '.mp3'), wav, RATE, format='MP3', subtype='MPEG_LAYER_III', compression_level=.72); clips[key] = lips(wav)
json.dump(clips, open(path, 'w'), separators=(',', ':')); print(len(texts), 'clips,', round(secs), 'new seconds,', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
