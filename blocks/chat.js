/* The conversation with MAI, Vamsi's AI. Her name is said like "my". On the front page it stands beside her face; on every other page the same talk waits behind a small glossy ball.
   Common questions are answered from answers.js at once. Everything else goes to the AI model. */
import * as THREE from 'three';
import { ANSWERS, GREETING, PAGES, HERE, LINES, findAnswer, turnOf, pageOf, heard, clipOf } from './answers.js';
import { Ear as OwnEar, canRecord } from './ear.js';

const $ = (s, r = document) => r.querySelector(s), html = document.documentElement, still = () => html.classList.contains('calm'), tell = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
const orb = $('#orb'), panel = $('#chat'), list = $('#msgs'), form = $('#ask'), q = $('#q'), chips = $('#asks'), log = []; let turn = 0, busy = 0, docked = false, him = false;
const Built = window.SpeechRecognition || window.webkitSpeechRecognition; let own = canRecord() && (!Built || /Apple/.test(navigator.vendor));   // own: record the question ourselves (see ear.js)
const Ear = Built || own, mic = $('#mic'), HELLO = Ear ? GREETING.talk : GREETING.type; let last = HELLO;

/* ---- her voice, only when the visitor turns sound on: recordings for everything written ahead (the same warm voice on every device), the browser's own speech for what the AI writes live ---- */
const box = new Audio(), NOTHING = 'data:audio/wav;base64,' + btoa('RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x90\x01\0\0' + '\x80'.repeat(400));   // a blink of silence: playing it inside the press allows her voice later
 let clips = {}; box.preload = 'auto'; setTimeout(() => import('./clips.json').then(m => { clips = m.default; }).catch(() => {}), 1200);
const synth = window.speechSynthesis, soundBtn = $('#sound'), voiceBtn = $('#voice'), aloud = () => soundBtn.getAttribute('aria-pressed') === 'true'; let voice = null, saying = [];
const LIKED = [/\b(aria|jenny|ava|emma|michelle)\b.*(natural|online)/i, /\b(samantha|ava|allison|zoe|susan)\b/i, /google us english/i, /\b(zira|aria|jenny|hazel|susan|libby|sonia|karen|moira|tessa|serena|kate|victoria|fiona|heera|neerja|catherine|linda)\b/i, /female|woman/i], MALE = /\b(david|mark|guy|daniel|alex|fred|george|james|ryan|rishi|ravi|aaron|arthur|gordon|christopher|eric|roger|steffan|andrew|brian|tom|oliver|lee|albert|ralph|junior|male)\b/i;
const bad = new Set(), LOUD = v => v && /google/i.test(v.name);   // bad: voices that stayed silent on this device
function findVoice() { const en = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang) && !bad.has(v.name)) : []; voice = null; for (const want of LIKED) { voice = en.find(v => want.test(v.name)); if (voice) break; } voice = voice || en.find(v => !MALE.test(v.name)) || null; voiceBtn.hidden = false; }
voiceBtn.hidden = false; if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); addEventListener('pagehide', () => synth.cancel()); }
/* iPhones tie all sound to one "audio session". After the microphone it stays in call mode (very quiet, from the earpiece), and otherwise the silent switch mutes it. 'playback' means: this is something to listen to, use the speaker */
const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* not every browser has it */ } };
let guard = 0, told = false, quietAt = 0;   // quietAt: when the voice was last cut off or the microphone closed
function cut() { if (synth.speaking || synth.pending) { synth.cancel(); quietAt = Math.max(quietAt, performance.now() + 60); } }
function hush() { clearTimeout(guard); saying = []; box.onplaying = box.onended = box.onerror = null; if (!box.paused) box.pause(); if (synth) cut(); tell('speak', 0); }
function speak(text) { last = text; hush(); list.querySelector('.hearit')?.remove(); if (!aloud()) { offer(); again(); return; } const id = clipOf(text); if (clips[id]) play(text, id); else if (synth) begin(text); else again(); }
/* a recording. If it can't be played, the browser's voice takes over */
function play(text, id) { const mine = saying = [id]; let begun = false; const end = () => { if (saying !== mine) return; hush(); again(); }, other = () => { if (saying !== mine || begun) return; hush(); if (synth) begin(text); else again(); };
  session('playback'); const go = () => { if (saying !== mine) return; box.onplaying = () => { if (begun || saying !== mine) return; begun = true; clearTimeout(guard); guard = setTimeout(end, clips[id][0].length * 50 + 6000); tell('speak', { text, clip: clips[id], clock: () => box.currentTime }); }; box.onended = end; box.onerror = other;
    box.src = `/voice/${id}.mp3`; guard = setTimeout(other, 6000); box.play().catch(other); }, rest = quietAt - performance.now(); if (rest > 0) setTimeout(go, rest); else go(); }
/* sentence by sentence: long texts get cut off in some browsers. A voice that doesn't start is swapped for the next one, so she never goes quiet without a word */
function begin(text) { const mine = saying = (text.replace(/\bMAI\b/g, 'My').replace(/@/g, ' at ').match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*/g) || [text]).map(t => Object.assign(new SpeechSynthesisUtterance(t.trim()), { lang: 'en-US', pitch: 1.04, rate: .98 }, voice ? { voice, lang: voice.lang } : {}));
  let started = false; const quick = LOUD(voice), done = () => { if (saying !== mine) return; clearTimeout(guard); saying = []; tell('speak', 0); again(); };
  const fail = () => { if (saying !== mine || started) return; clearTimeout(guard); saying = []; synth.cancel(); if (voice) { bad.add(voice.name); findVoice(); setTimeout(() => { if (!saying.length && last === text && aloud()) begin(text); }, 80); return; }
    tell('speak', 0); if (!told) { told = true; put('ai', "My voice isn't working in this browser, so I'll keep answering in text."); } again(); };
  mine.forEach((u, i) => { u.onstart = () => { if (saying !== mine) return; started = true; clearTimeout(guard); guard = setTimeout(() => { synth.cancel(); done(); }, u.text.length * 130 + 6000); tell('speak', { text: u.text, quick }); };
    u.onboundary = e => { if (saying === mine && e.name !== 'sentence') tell('word', e.charIndex); }; u.onend = () => { if (saying !== mine) return; tell('speak', 0); if (i === mine.length - 1) done(); };
    u.onerror = e => { if (/cancel|interrupt/.test(e.error)) return; if (e.error === 'not-allowed' || started) done(); else fail(); }; });
  session('playback'); const go = () => { if (saying !== mine) return; guard = setTimeout(fail, 3000); if (synth.paused) synth.resume(); mine.forEach(u => synth.speak(u)); }, rest = quietAt - performance.now();
  if (rest > 0) setTimeout(go, rest); else go(); }   // a short breath after a cut or after listening: some browsers drop a voice that follows at once. Otherwise right away, because iPhones want sound to start inside the press
/* sound is off: the newest answer offers to be heard */
function offer() { const p = [...list.querySelectorAll('.msg.ai')].at(-1); if (!p || p.classList.contains('wait')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'hearit'; b.textContent = 'Hear this'; b.onclick = () => { b.remove(); soundBtn.click(); speak(last); voiceBtn.focus({ preventScroll: true }); }; row(p).append(b);
  if (p.offsetTop + p.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = p.offsetTop - 6; }
function row(p) { let r = $('.more', p); if (!r) { r = document.createElement('span'); r.className = 'more'; p.append(r); } return r; }   // the last line of an answer: where to go, and the button to hear it
const showVoice = () => { voiceBtn.setAttribute('aria-pressed', aloud()); if (!aloud()) hush(); else list.querySelector('.hearit')?.remove(); }; soundBtn.addEventListener('click', () => setTimeout(showVoice));
voiceBtn.onclick = () => { soundBtn.click(); if (aloud()) speak(last); };

/* ---- talking to her: press Talk once and it is a real back and forth. She listens, answers aloud, then listens again, until Stop, a silence, or leaving the page.
   The browser turns speech into text and asks for permission itself ---- */
let ear = null, talking = false; const slot = () => { mic.hidden = !Ear || (!ear && !talking && (html.classList.contains('typing') || !!q.value.trim())); $('.act', form).hidden = !mic.hidden; };   // one place for two buttons: Talk while the box is empty, Ask once something is typed
function light() { const on = talking || !!ear; html.classList.toggle('hearing', !!ear); mic.classList.toggle('on', on); mic.classList.toggle('ear', !!ear); $('span', mic).textContent = on ? 'Stop' : 'Talk'; q.placeholder = ear ? 'Listening...' : 'Type a question'; slot(); }
function endTalk() { talking = false; if (ear) { const e = ear; ear = null; e.abort(); q.value = ''; tell('ai', 'idle'); } light(); }
function again() { if (!talking) return; const now = turn; setTimeout(() => { if (talking && !ear && now === turn) listen(false); }, aloud() ? 250 : 1200); }   // never while she speaks, or she would hear herself
function listen(first) { hush(); if (first && !aloud()) soundBtn.click();   // pressing Talk always means hearing her
   session(own ? 'play-and-record' : 'auto'); if (first) { box.src = NOTHING; box.play().catch(() => {}); } if (first && synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }   // phones only allow a voice that starts from a press
  const e = ear = own ? new OwnEar() : new Built(); let text = '', why = ''; e.lang = 'en-US'; e.interimResults = true; e.maxAlternatives = 1; light(); tell('ai', 'hear'); const quiet = own ? 0 : setTimeout(() => { if (!text) e.stop(); }, 10000);
  e.onheard = () => { if (ear !== e) return; mic.classList.remove('ear'); q.placeholder = 'One moment...'; tell('ai', 'wait'); };
  e.onresult = r => { text = [...r.results].map(x => x[0].transcript).join(' '); q.value = text; if (r.results[r.results.length - 1]?.isFinal) e.stop(); }; e.onerror = x => { why = x.error; };
  e.onend = () => { clearTimeout(quiet); e.onend = e.onerror = e.onresult = null; try { e.abort(); } catch (x) { /* already closed */ } if (ear !== e) return; ear = null; quietAt = performance.now() + (own ? 0 : 80); q.value = ''; tell('ai', 'idle'); const t = heard(text); if (t && !/^(stop|stop (it|listening|talking)|that'?s (all|it)|no,? thanks?( you)?)[.!]?$/i.test(t)) { light(); ask(t, true); return; }
    if (!own && canRecord() && /network|service-not-allowed/.test(why) && talking) { own = true; listen(first); return; }   // the built-in listener is not available here: use ours
    const asked = talking; talking = false; light(); if (t || !first || !asked) return;
    say(/not-allowed|service-not-allowed|audio-capture/.test(why) ? LINES.nomic : why === 'network' ? LINES.noear : LINES.again); };
  try { e.start(); } catch (x) { clearTimeout(quiet); ear = null; talking = false; tell('ai', 'idle'); light(); } }
function say(text) { put('ai', text); html.classList.add('talked'); speak(text); }
mic.onclick = () => { if (ear) { talking = false; ear.stop(); } else if (talking) { turn++; hush(); list.querySelector('.wait')?.remove(); busy = 0; tell('ai', 'idle'); endTalk(); } else { talking = true; listen(true); } }; q.addEventListener('input', slot); html.classList.toggle('noear', !Ear); light();
/* phones start with one big Talk button. The keyboard button swaps it for the text box, and an empty box swaps back */
function typing(on) { html.classList.toggle('typing', on); slot(); if (on) q.focus(); }
$('#keys').onclick = () => { endTalk(); typing(true); }; q.addEventListener('blur', () => setTimeout(() => { if (!q.value.trim() && document.activeElement !== q) typing(false); }, 200));
document.addEventListener('visibilitychange', () => { if (document.hidden) endTalk(); });   // never listens in a tab nobody is looking at

/* ---- the conversation ---- */
function put(kind, text, page) { const p = document.createElement('p'); p.className = 'msg ' + kind; const who = document.createElement('span'); who.className = 'hush'; who.textContent = kind === 'you' ? 'You: ' : 'MAI: '; p.append(who);
  text.split(/([\w.]+@[\w.]+\w)/).forEach((t, i) => { if (i % 2) { const a = document.createElement('a'); a.href = 'mailto:' + t; a.textContent = t; p.append(a); } else p.append(t); });
  if (page) { const a = document.createElement('a'); a.className = 'to'; a.href = '#' + page; a.textContent = PAGES[page]; a.onclick = e => { if (!html.classList.contains('stage')) return; e.preventDefault(); endTalk(); if (!docked) show(false); tell('goto', page); }; row(p).append(a); }
  list.append(p); list.scrollTop = kind === 'you' ? list.scrollHeight : Math.min(list.scrollHeight, p.offsetTop - 60); return p; }
function answer(text, page, mine, wait) { log.push({ role: 'assistant', content: text }); busy = 0; tell('ai', 'answer'); setTimeout(() => { if (mine !== turn) return; put('ai', text, page); speak(text); }, still() ? 0 : wait); }
async function ask(text, spoken) { if (!spoken) endTalk(); const mine = ++turn, page = pageOf(text), move = page ? null : turnOf(text), ready = move ? null : findAnswer(text); hush(); list.querySelector('.wait')?.remove(); html.classList.add('talked'); put('you', text); log.push({ role: 'user', content: text });
  if (page) { const all = [...document.querySelectorAll('.ch')].map(c => c.id), at = all.indexOf($('.ch.on')?.id), to = page === 'next' ? all[Math.min(all.length - 1, at + 1)] : page; endTalk(); if (!docked) show(false);   // "show me his research": she takes you there and says where you are
    if (html.classList.contains('stage')) tell('goto', to); else location.hash = to; answer(HERE[to] || LINES.next, null, mine, 0); return; }
  if (move) { if (!html.classList.contains('stage')) { answer(LINES.plain, null, mine, 0); return; }
    if (!docked) show(false); if (him !== (move === 'him')) { him = !him; tell('turn', him); label(); } answer(him ? LINES.him : LINES.her, him ? 'me' : null, mine, 900); return; }
  if (ready) { answer(ready.say, ready.go, mine, 260); return; }
  const wait = put('ai wait', 'Thinking'); list.scrollTop = list.scrollHeight; busy = 1; tell('ai', 'wait'); let out = '';
  try { const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ as: 'ai', messages: log.slice(-8) }), signal: AbortSignal.timeout(20000) }); out = r.ok ? (await r.json()).reply : ''; } catch (e) { out = ''; }
  if (mine !== turn) return; wait.remove(); busy = 0; tell('ai', 'idle'); if (out) log.push({ role: 'assistant', content: out }); else log.pop();
  const near = findAnswer(text, true); out = out || near?.say || LINES.lost; put('ai', out, near?.go); speak(out); }
const queue = ANSWERS.filter(a => a.start), chip = () => { const b = document.createElement('button'); b.type = 'button'; chips.append(b); return b; };   // two questions at a time: the one you ask makes room for the next
for (let i = 0; i < 2; i++) { const b = chip(); let a = queue.shift(); b.textContent = a.ask; b.onclick = () => { const now = a; queue.push(a); a = queue.shift(); b.textContent = a.ask; ask(now.ask); }; }
const swap = chip(), label = () => { swap.textContent = him ? 'Turn back' : 'Transform to Vamsi'; }; swap.onclick = () => ask(swap.textContent); label();
form.addEventListener('submit', e => { e.preventDefault(); const t = q.value.trim(); if (!t) { q.focus(); return; } ask(t); q.value = ''; if (html.classList.contains('typing')) { q.blur(); typing(false); } slot(); });
put('ai', HELLO);

/* ---- where it stands: beside her on the front page, behind the ball everywhere else ---- */
let leaving = 0;
function show(on) { clearTimeout(leaving); panel.classList.remove('going'); panel.hidden = !on; orb.setAttribute('aria-expanded', on); html.classList.toggle('chatting', on); if (on) list.scrollTop = list.scrollHeight; }
function open(on) { show(on); if (on) { if (matchMedia('(hover: hover)').matches) q.focus({ preventScroll: true }); else $('#chatX').focus({ preventScroll: true }); } else orb.focus({ preventScroll: true }); }
orb.onclick = () => open(panel.hidden); $('#chatX').onclick = () => { if (docked) clear(); else { endTalk(); hush(); open(false); } };
/* closing on the front page: the talk ends, her voice stops, and the page is back as it was */
function clear() { turn++; endTalk(); hush(); log.length = 0; list.replaceChildren(); put('ai', HELLO); html.classList.remove('talked'); busy = 0; tell('ai', 'idle'); last = HELLO; tell('talksize'); chips.firstElementChild.focus({ preventScroll: true }); }
panel.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!docked) { endTalk(); hush(); open(false); } else if (html.classList.contains('talked')) clear(); });
document.addEventListener('home', e => { const on = e.detail; if (on === docked) return; docked = on; clearTimeout(leaving);
  if (on) { show(false); html.classList.add('home'); panel.setAttribute('role', 'region'); panel.hidden = false; list.scrollTop = list.scrollHeight; }
  else { endTalk(); panel.classList.add('going'); leaving = setTimeout(() => { html.classList.remove('home'); show(false); panel.setAttribute('role', 'dialog'); }, still() || !html.classList.contains('stage') ? 0 : 180); } });
new ResizeObserver(() => { html.style.setProperty('--talk', panel.offsetHeight + 'px'); tell('talksize'); }).observe(panel);

/* ---- the ball: liquid colour under glass, with two eyes that follow you ---- */
try {
  const canvas = $('#orb canvas'), r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }), U = { t: { value: 0 }, look: { value: new THREE.Vector2(0, 0) }, blink: { value: 0 }, stir: { value: 0 } }; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(68, 68, false);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2); cam.position.z = 1;
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`
    varying vec2 v; uniform float t, blink, stir; uniform vec2 look;
    float eye(vec2 p, float side) { vec3 e = normalize(vec3(side * .3 + look.x * .34, .1 + look.y * .3, 1.)); vec2 d = (p - e.xy) / vec2(.095, max(.19 * (1. - blink), .018)); return smoothstep(1.16, .86, length(d)); }
    void main() { vec2 p = v * 1.06; float r2 = dot(p, p), a = smoothstep(1., .95, sqrt(r2)); if (a <= 0.) discard; vec3 n = vec3(p, sqrt(max(0., 1. - r2)));
      vec3 f = n * 1.5; float s = t * (.45 + stir * .0); for (int i = 0; i < 3; i++) f += .55 * sin(f.zxy * 1.7 + vec3(s, s * .8 + 2., s * 1.2 + 4.)); 
      vec3 c = mix(vec3(.13, .22, .98), vec3(.98, .36, .62), smoothstep(-.7, .8, sin(f.x * 1.1))); c = mix(c, vec3(1., .42, .16), smoothstep(.1, 1., sin(f.y * 1.2 + 1.))); c = mix(c, vec3(1., .82, .35), smoothstep(.45, 1., sin(f.z * 1.3 + 2.)) * .8);
      float lit = .74 + .36 * dot(n, normalize(vec3(-.45, .75, .6))), rim = pow(1. - n.z, 2.6); c = c * lit + rim * vec3(.5, .62, 1.) * .55;
      c = mix(c, vec3(1.), max(eye(p, -1.), eye(p, 1.)));
      c += pow(max(dot(n, normalize(vec3(-.42, .72, .62))), 0.), 46.) * .85 + smoothstep(.2, 0., length((p - vec2(-.34, .62)) / vec2(1.5, .7))) * .22;
      gl_FragColor = vec4(min(c, 1.), a); }` })));
  let mx = 0, my = 0, clock = 0, last = 0, nextBlink = 2600, turnBy = 0; addEventListener('pointermove', e => { const b = orb.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, dy = b.top + b.height / 2 - e.clientY, l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 260); mx = dx / l * m; my = dy / l * m; }, { passive: true });
  const draw = now => { requestAnimationFrame(draw); if (document.hidden || now - last < 30) return; const dt = Math.min(.1, (now - last) / 1000), calm = still(); last = now; if (calm && turnBy) return; turnBy = calm ? 1 : 0;
    clock += calm ? 0 : dt * (busy ? 3.4 : 1); U.t.value = clock + 3; const lx = busy ? Math.sin(clock * 1.3) * .8 : mx, ly = busy ? .7 : my; U.look.value.x += ((calm ? 0 : lx) - U.look.value.x) * .16; U.look.value.y += ((calm ? 0 : ly) - U.look.value.y) * .16;
    if (now > nextBlink + 190) nextBlink = now + 2400 + Math.random() * 3800; U.blink.value = calm ? 0 : Math.max(0, 1 - Math.abs(now - nextBlink - 90) / 90); r.render(scene, cam); };
  requestAnimationFrame(draw); orb.classList.add('live');
} catch (e) { /* no 3D here: the ball keeps its plain gradient */ }
