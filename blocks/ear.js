/* A listener of our own, for browsers whose built-in one can't be trusted (Safari on iPhone goes deaf after a page has played sound: bugs.webkit.org 321436) or is missing (Firefox).
   It records one question, notices when the visitor has finished, and lets /api/hear turn the recording into text. Nothing is recorded before Talk is pressed, and the recording is not stored on this site.
   It answers to the same names as the browser's SpeechRecognition, so chat.js can use either. */
let ctx = null;
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext));

export class Ear {
  own = true; #open = true; #parts = []; #stream = null; #node = null; #src = null; #spoke = 0; #hush = 0; #floor = .004; #time = 0; #timer = 0;
  start() { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.();   // inside the press, or iPhones keep it asleep
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(async s => { if (!this.#open) { s.getTracks().forEach(t => t.stop()); return; } this.#stream = s;
      try { await ctx.resume(); } catch (e) { /* tried */ } this.#src = ctx.createMediaStreamSource(s); this.#node = ctx.createScriptProcessor(4096, 1, 1); this.#node.onaudioprocess = e => this.#take(e.inputBuffer.getChannelData(0)); this.#src.connect(this.#node); this.#node.connect(ctx.destination);
      this.#timer = setTimeout(() => { if (!this.#parts.length) this.#fail('audio-capture'); }, 3000);
    }).catch(e => this.#fail(/NotAllowed|Security/.test(e.name) ? 'not-allowed' : 'audio-capture')); }
  #take(data) { if (!this.#open) return; const len = data.length / ctx.sampleRate; let sum = 0; for (let i = 0; i < data.length; i++) sum += data[i] * data[i]; const loud = Math.sqrt(sum / data.length); this.#parts.push(new Float32Array(data)); this.#time += len;
    if (!this.#spoke && loud < this.#floor * 2) this.#floor = Math.max(.002, this.#floor * .85 + loud * .15); const voice = loud > Math.max(.009, this.#floor * 3);
    if (voice) { this.#spoke += len; this.#hush = 0; } else this.#hush += len;
    if (this.#spoke < .16 && this.#hush > .6) { this.#spoke = 0; if (this.#parts.length * len > 1.2) this.#parts.splice(0, this.#parts.length - Math.ceil(.6 / len)); }   // a click or a cough is not a question
    if (this.#spoke >= .16 && this.#hush > 1.15) this.#finish(); else if (this.#time > 9 && !this.#spoke) this.#fail('no-speech'); else if (this.#time > 24 || this.#spoke > 14) this.#finish(); }
  #close() { this.#open = false; clearTimeout(this.#timer); if (this.#node) { this.#node.onaudioprocess = null; this.#node.disconnect(); this.#src.disconnect(); } this.#stream?.getTracks().forEach(t => t.stop()); this.#stream = this.#node = this.#src = null; }
  #fail(error) { if (!this.#open) return; this.#close(); this.onerror?.({ error }); this.onend?.(); }
  async #finish() { if (!this.#open) return; const parts = this.#parts; this.#close(); this.onheard?.(); let text = '', error = '';
    try { const r = await fetch('/api/hear', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: wav(parts, ctx.sampleRate), signal: AbortSignal.timeout(12000) }); if (r.ok) text = (await r.json()).text || ''; else error = 'network'; } catch (e) { error = 'network'; }
    if (text) this.onresult?.({ results: [[{ transcript: text }]] }); else if (error) this.onerror?.({ error }); this.onend?.(); }
  stop() { if (this.#spoke >= .16) this.#finish(); else this.#fail('aborted'); }
  abort() { this.#fail('aborted'); }
}

/* 16,000 samples a second, one channel: small, and all that speech needs */
function wav(parts, rate) { const len = parts.reduce((n, p) => n + p.length, 0), all = new Float32Array(len); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  const step = rate / 16000, n = Math.floor(len / step), v = new DataView(new ArrayBuffer(44 + n * 2)), word = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  word(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)); let s = 0; for (let j = a; j < b; j++) s += all[j]; v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / (b - a))) * 32767, true); }
  return v.buffer; }
