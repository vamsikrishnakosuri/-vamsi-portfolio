"""POST /api/say  { text, sig, part }  ->  { audio (base64 WAV), lips, parts }
MAI's own voice for the answers the AI writes live: the same open voice model (Kokoro, Apache 2.0) that made the recordings in public/voice.
It only says what /api/chat wrote: sig is that answer signed with AI_API_KEY. One sentence at a time, so the first one is heard soon.
{ warm: 1 } loads the model ahead of time. tools/voice.py uses the functions below too."""
import base64, hashlib, hmac, io, json, os, re, tempfile, threading, time, urllib.request, wave
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse
import numpy as np

RATE = 24000
FROM = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/'
FILES = {'model.onnx': ('onnx/model_quantized.onnx', 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'), 'af_heart.bin': ('voices/af_heart.bin', 'd583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b')}
SAY = [(r'kosurivamsi5@gmail\.com', 'kosuri vamsi five, at gmail dot com'), (r'\bMAI\b', 'My'), (r'\bAI-AC\b', 'AI, AC'), (r"ASSETS '26", 'Assets twenty twenty-six'), (r"UISE '26", 'U I S E twenty twenty-six'), (r'UR2PhD', 'you are too, PhD'), (r'C#', 'C sharp'), (r'K-12', 'K twelve'), (r'WCAG 2\.2', 'WCAG two point two'), (r'DiscoverABILITY', 'Discover Ability'), (r'\bDr\.', 'Doctor'), (r'3D', 'three D'), (r'["*_#`]', '')]
NAMES = [(r'\b[Vv]amsi\b', 'Vumsee'), (r'\b[Kk]osuri\b', 'Kohsooree'), (r'\bBlockly\b', 'Block-lee')]
SOUNDS = [('kˈoʊsɔːɹˌiː', 'koʊsˈʊɹi')]   # Kosuri: the weight is on the middle


class Voice:
    def __init__(self, folder):
        import onnxruntime as ort
        from kokoro_onnx.tokenizer import Tokenizer
        self.tok, self.net = Tokenizer(), ort.InferenceSession(os.path.join(folder, 'model.onnx'), providers=['CPUExecutionProvider'])
        self.style = np.fromfile(os.path.join(folder, 'af_heart.bin'), dtype=np.float32).reshape(-1, 1, 256)

    def sentence(self, text):
        sounds = self.tok.phonemize(text, 'en-us')
        for a, b in SOUNDS: sounds = sounds.replace(a, b)
        ids = self.tok.tokenize(sounds)[:508]
        wav = np.asarray(self.net.run(None, {'input_ids': np.array([[0, *ids, 0]], dtype=np.int64), 'style': self.style[len(ids)], 'speed': np.array([.97], dtype=np.float32)})[0]).ravel()
        loud = np.flatnonzero(np.abs(wav) > .01)
        return wav[max(0, loud[0] - 700):loud[-1] + 1400] if len(loud) else np.zeros(2400, np.float32)


def spoken(text):
    text = re.sub('[\u2018\u2019]', "'", re.sub('[\u2010-\u2013]', '-', text))
    for a, b in SAY + NAMES: text = re.sub(a, b, text)
    return re.sub(r'\s+', ' ', text).strip()


def sentences(text):
    out = []
    for s in re.split(r'(?<=[.!?])\s+', text):
        for p in ([s] if len(s) < 230 else re.split(r'(?<=[,;:])\s+', s)):
            if out and (len(out[-1]) < 25 or (len(s) >= 230 and len(out[-1]) + len(p) < 200)): out[-1] += ' ' + p
            elif re.search(r'\w', p): out.append(p)
    return out


BREAKS = [r'(?<=[.!?,;:])\s+', r'\s+(?=(?:and|with|because|which|that|for|so|but|where|who)\s)', r'\s+(?=(?:a|an|the|to|in|on|at|by|from|of|as)\s)', r'\s+']


def pieces(text):
    """A live answer in pieces, each at most a little longer than the one before. The server needs about 0.85 seconds for each second of speech, so this way the next piece is ready in time. Cuts at a pause if there is one, else where a new phrase starts."""
    out, room = [], 64
    while text:
        if len(text) <= room + 15: out.append(text); break
        for b in BREAKS:
            cuts = [m for m in re.finditer(b, text) if room * .55 <= m.start() <= room]
            if cuts: break
        cut = cuts[-1] if cuts else re.search(r'\s+|$', text[room:]); at = 0 if cuts else room
        out.append(text[:at + cut.start()]); text = text[at + cut.end():]; room = min(200, max(60, int(1.15 * len(out[-1]))))
    return [p for p in out if re.search(r'\w', p)]


def loud(wav):
    """Even and strong enough for a phone's small speaker: 5 dB up, with the peaks held down gently."""
    x = wav * (.89 / max(1e-4, np.abs(wav).max())) * 1.8; n = 120; k = len(x) // n + 1
    peak = np.abs(np.pad(x, (0, k * n - len(x)))).reshape(k, n).max(1); pad = np.pad(peak, 3, mode='edge'); peak = np.max([pad[i:i + k] for i in range(7)], axis=0)
    gain = np.convolve(np.pad(np.minimum(1, .92 / np.maximum(peak, 1e-4)), 2, mode='edge'), np.ones(5) / 5, 'valid')
    return np.clip(x * np.interp(np.arange(len(x)), np.arange(k) * n + n / 2, gain), -.97, .97).astype(np.float32)


def lips(wav):
    """How far the mouth is open and how round it is, 20 times a second, as digits."""
    n = RATE // 20; parts = [wav[i:i + n] for i in range(0, len(wav), n)]; top = np.percentile([np.sqrt(np.mean(p ** 2)) for p in parts], 92) + 1e-6; mouth = ring = ''
    for w in parts:
        rms = np.sqrt(np.mean(w ** 2)); spec = np.abs(np.fft.rfft(w * np.hanning(len(w)))) ** 2; hz = np.fft.rfftfreq(len(w), 1 / RATE); mid = (hz > 250) & (hz < 3200)
        voiced = spec[hz < 1000].sum() / (spec.sum() + 1e-9); c = (spec[mid] * hz[mid]).sum() / (spec[mid].sum() + 1e-9)
        mouth += str(int(np.clip(9 * (rms / top) ** .8 * (.35 + .65 * voiced), 0, 9))); ring += str(int(np.clip(9 * (620 - c) / 330, 0, 9))) if rms > top * .15 else '0'
    return [mouth, ring]


# ---- the server part ----
_voice, _lock, _hits = None, threading.Lock(), {}


def voice():
    global _voice
    with _lock:
        if _voice is None:
            folder = os.path.join(tempfile.gettempdir(), 'mai-voice'); os.makedirs(folder, exist_ok=True)
            for name, (path, sha) in FILES.items():
                file = os.path.join(folder, name)
                if os.path.exists(file): continue
                data = urllib.request.urlopen(FROM + path, timeout=25).read()
                if hashlib.sha256(data).hexdigest() != sha: raise ValueError('unexpected file: ' + name)
                with open(file + '.part', 'wb') as f: f.write(data)
                os.replace(file + '.part', file)
            _voice = Voice(folder)
        return _voice


def limited(ip):
    now = time.time(); arr = [t for t in _hits.get(ip, []) if now - t < 60] + [now]; _hits[ip] = arr
    return len(arr) > 40


class handler(BaseHTTPRequestHandler):
    def reply(self, code, body):
        data = json.dumps(body).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Cache-Control', 'no-store'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)

    def do_POST(self):
        key, host = os.environ.get('AI_API_KEY', ''), self.headers.get('x-forwarded-host') or self.headers.get('host')
        if not key: return self.reply(500, {'error': 'AI_API_KEY is not set'})
        if urlparse(self.headers.get('origin') or '').netloc != host: return self.reply(403, {'error': 'Only for this website.'})
        if limited((self.headers.get('x-forwarded-for') or '').split(',')[0]): return self.reply(429, {'error': 'Too many requests, try again in a minute.'})
        try:
            size = int(self.headers.get('content-length') or 0); body = json.loads(self.rfile.read(size)) if 0 < size < 9000 else {}
            if body.get('warm'): voice(); return self.reply(200, {'ready': True})
            text, part = str(body.get('text', '')), int(body.get('part', 0))
        except (ValueError, TypeError, AttributeError): return self.reply(400, {'error': 'Send { text, sig, part }.'})
        except Exception as e: print('say', type(e).__name__, e); return self.reply(502, {'error': 'No voice right now.'})
        if not hmac.compare_digest(hmac.new(key.encode(), ('say:' + text).encode(), hashlib.sha256).hexdigest().encode(), str(body.get('sig', '')).encode()): return self.reply(403, {'error': 'I only say my own answers.'})
        parts = pieces(spoken(text[:1200]))
        if not 0 <= part < len(parts): return self.reply(400, {'error': 'No such part.'})
        try:
            rest = 4300 if parts[part][-1] in '.!?' else 1900 if parts[part][-1] in ',;:' else 1; wav = np.concatenate([np.zeros(240 if part else 1200, np.float32), loud(voice().sentence(parts[part])), np.zeros(rest, np.float32)]); file = io.BytesIO()
            with wave.open(file, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(RATE); f.writeframes((wav * 32767).astype('<i2').tobytes())
            self.reply(200, {'audio': base64.b64encode(file.getvalue()).decode(), 'lips': lips(wav), 'parts': len(parts)})
        except Exception as e: print('say', type(e).__name__, e); self.reply(502, {'error': 'No voice right now.'})
