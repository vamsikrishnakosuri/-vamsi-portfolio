/* A listener of our own. The microphone stays open for the whole conversation, like a phone call on speaker. That matters twice:
   - the visitor can interrupt MAI while she talks (the browser's echo cancelling takes her own voice out of the microphone);
   - iPhones keep playing through the loudspeaker. When the microphone closes they can leave the sound in the quiet earpiece (bugs.webkit.org 295889), and Safari's own listener goes deaf after sound (321436).
   Each question is recorded until the visitor goes quiet, and /api/hear turns it into text. Nothing is recorded before Talk is pressed, and nothing is stored on this site.
   An Ear answers to the same names as the browser's SpeechRecognition, so chat.js can use either. */
let ctx = null, line = null, taker = null, wanted = 0, echo = .008;   // line: the open microphone. taker: the ear that gets its sound. echo: how loud her own voice still comes through
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext));
export const isOpen = () => !!line;
/* hang up: the microphone light goes off */
export function hangUp() { wanted++; taker = null; if (!line) return; line.node.onaudioprocess = null; line.node.disconnect(); line.src.disconnect(); line.stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); line = null; }
async function pickUp() { if (line) { ctx.resume?.(); return true; } const mine = ++wanted, stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  if (mine !== wanted) { stream.getTracks().forEach(t => t.stop()); return false; }
  try { await ctx.resume(); } catch (e) { /* tried */ } const src = ctx.createMediaStreamSource(stream), node = ctx.createScriptProcessor(2048, 1, 1); node.onaudioprocess = e => taker?.take(e.inputBuffer.getChannelData(0)); src.connect(node); node.connect(ctx.destination);
  line = { stream, src, node }; stream.getTracks().forEach(t => { t.onended = () => { const e = taker; hangUp(); e?.fail('audio-capture'); }; }); return true; }

export class Ear {
  own = true; #open = true; #parts = []; #spoke = 0; #hush = 0; #floor = .004; #time = 0; #timer = 0; #over; #recent = []; #peak = 0;
  constructor(over = false) { this.#over = over; }   // over: she is talking. Only a clear voice over hers counts, and that calls onbarge
  start() { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.();   // inside the press, or iPhones keep it asleep
    pickUp().then(ok => { if (!ok || !this.#open) return; taker = this; this.#timer = setTimeout(() => { if (!this.#time) { hangUp(); this.fail('audio-capture'); } }, 3000); }).catch(e => this.fail(/NotAllowed|Security/.test(e.name) ? 'not-allowed' : 'audio-capture')); }
  take(data) { if (!this.#open) return; const len = data.length / ctx.sampleRate; let sum = 0; for (let i = 0; i < data.length; i++) sum += data[i] * data[i]; const loud = Math.sqrt(sum / data.length); this.#parts.push(new Float32Array(data)); this.#time += len;
    if (this.#over) { this.#listenOver(loud, len); return; }
    if (!this.#spoke && loud < this.#floor * 2) this.#floor = Math.max(.002, this.#floor * .92 + loud * .08); const voice = loud > Math.max(.009, this.#floor * 3);
    if (voice) { this.#spoke += len; this.#hush = 0; } else this.#hush += len;
    if (this.#spoke < .16 && this.#hush > .6) { this.#spoke = 0; this.#keep(len, .6); }   // a click or a cough is not a question
    if (this.#spoke >= .16 && this.#hush > 1.15) this.#finish(); else if (this.#time > 9 && !this.#spoke) this.fail('no-speech'); else if (this.#time > 24 || this.#spoke > 14) this.#finish(); }
  /* the first moments of her voice teach how much of it leaks through; after that, a quarter of a second of clearly more than that is somebody talking */
  #listenOver(loud, len) { this.#keep(len, 1); if (this.#time < .5) { echo = Math.max(echo * .97, loud); return; }
    const over = loud > Math.max(.018, echo * 1.8); if (!over) echo = Math.max(.004, echo * .995, loud * .9); this.#recent.push(over); if (this.#recent.length > Math.ceil(.36 / len)) this.#recent.shift(); this.#peak = Math.max(this.#peak * .98, loud);
    const said = this.#recent.filter(Boolean).length * len; if (said < .24) return; this.#over = false; this.#spoke = said; this.#hush = 0; this.#time = 0; this.onbarge?.(); }
  #keep(len, secs) { const n = Math.ceil(secs / len); if (this.#parts.length > n) this.#parts.splice(0, this.#parts.length - n); }
  wasEcho() { echo = Math.max(echo, this.#peak * .8); }   // it was her own voice after all: be harder to interrupt
  #close() { this.#open = false; clearTimeout(this.#timer); if (taker === this) taker = null; }
  fail(error) { if (!this.#open) return; this.#close(); this.onerror?.({ error }); this.onend?.(); }
  async #finish() { if (!this.#open) return; const parts = this.#parts; this.#close(); this.onheard?.(); let text = '', error = '';
    try { const r = await fetch('/api/hear', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: wav(parts, ctx.sampleRate), signal: AbortSignal.timeout(12000) }); if (r.ok) text = (await r.json()).text || ''; else error = 'network'; } catch (e) { error = 'network'; }
    if (text) this.onresult?.({ results: [[{ transcript: text }]] }); else if (error) this.onerror?.({ error }); this.onend?.(); }
  stop() { if (this.#spoke >= .16) this.#finish(); else this.fail('aborted'); }
  abort() { this.fail('aborted'); }
}

/* 16,000 samples a second, one channel: small, and all that speech needs */
function wav(parts, rate) { const len = parts.reduce((n, p) => n + p.length, 0), all = new Float32Array(len); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  const step = rate / 16000, n = Math.floor(len / step), v = new DataView(new ArrayBuffer(44 + n * 2)), word = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  word(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)); let s = 0; for (let j = a; j < b; j++) s += all[j]; v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / (b - a))) * 32767, true); }
  return v.buffer; }
