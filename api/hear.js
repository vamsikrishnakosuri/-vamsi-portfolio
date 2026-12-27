// Serverless function: POST /api/hear  (a short WAV recording as application/octet-stream)  ->  { text }
// Turns one spoken question into text with Whisper, using the same key as /api/chat (AI_API_KEY, AI_BASE_URL). The recording is passed on and not stored here.
//   AI_HEAR_MODEL (optional)  default whisper-large-v3-turbo

const BASE_URL = process.env.AI_BASE_URL || 'https://router.huggingface.co/v1';
const MODEL = process.env.AI_HEAR_MODEL || 'whisper-large-v3-turbo';
const LIMIT = 900_000;   // bytes: about 28 seconds

const hits = new Map();   // small in-memory limit per visitor and instance (best effort)
function limited(ip) { const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 60_000); arr.push(now); hits.set(ip, arr); return arr.length > 12; }

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.AI_API_KEY) return res.status(500).json({ error: 'AI_API_KEY is not set' });
  let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* no origin */ }
  if (from !== req.headers.host) return res.status(403).json({ error: 'Only for this website.' });
  if (limited((req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown')) return res.status(429).json({ error: 'Too many requests, try again in a minute.' });
  const body = req.body;
  if (!Buffer.isBuffer(body) || body.length < 3000 || body.length > LIMIT || body.toString('latin1', 0, 4) !== 'RIFF') return res.status(400).json({ error: 'Send a short WAV recording.' });
  try {
    let r; for (const model of [MODEL, 'whisper-large-v3']) {   // the free plan counts each model on its own, so the second one takes over when the first is used up
    const form = new FormData(); form.append('file', new Blob([body], { type: 'audio/wav' }), 'question.wav'); form.append('model', model); form.append('language', 'en'); form.append('temperature', '0'); form.append('response_format', 'json');
    form.append('prompt', 'A visitor asks MAI about Vamsi Krishna Kosuri: AI-AC, Blockly, Strangers Connect, his papers, his dissertation. Transform to Vamsi.');
    r = await fetch(`${BASE_URL}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.AI_API_KEY}` }, body: form, signal: AbortSignal.timeout(10_000) }); if (r.status !== 429) break; }
    if (!r.ok) { console.error('hear', r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ error: 'Could not listen right now.' }); }
    return res.status(200).json({ text: String((await r.json()).text || '').trim().slice(0, 300) });
  } catch (e) { console.error('hear', e?.name); return res.status(502).json({ error: 'Could not listen right now.' }); }
}
