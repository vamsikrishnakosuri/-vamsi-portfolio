/* A small glossy ball in the corner. It opens a little chat only when someone asks for it, and never covers the page by itself.
   Common questions are answered from answers.js at once. Everything else goes to the AI. */
import * as THREE from 'three';
import { ANSWERS, findAnswer } from './answers.js';

const $ = (s, r = document) => r.querySelector(s), still = () => document.documentElement.classList.contains('calm'), tell = state => document.dispatchEvent(new CustomEvent('ai', { detail: state }));
const orb = $('#orb'), panel = $('#chat'), list = $('#msgs'), form = $('#ask'), q = $('#q'), chips = $('#asks'), log = []; let turn = 0, busy = 0;

/* ---- the conversation ---- */
function put(kind, text) { const p = document.createElement('p'); p.className = 'msg ' + kind; const who = document.createElement('span'); who.className = 'hush'; who.textContent = kind === 'you' ? 'You: ' : 'AI: '; p.append(who);
  text.split(/([\w.]+@[\w.]+\w)/).forEach((t, i) => { if (i % 2) { const a = document.createElement('a'); a.href = 'mailto:' + t; a.textContent = t; p.append(a); } else p.append(t); }); list.append(p); list.scrollTop = kind === 'you' ? list.scrollHeight : Math.min(list.scrollHeight, p.offsetTop - 60); return p; }
async function ask(text, ready) { const mine = ++turn; list.querySelector('.wait')?.remove(); put('you', text); log.push({ role: 'user', content: text });
  if (ready) { log.push({ role: 'assistant', content: ready }); busy = 0; setTimeout(() => { if (mine === turn) put('ai', ready); }, still() ? 0 : 260); tell('answer'); return; }
  const wait = put('ai wait', 'Thinking'); list.scrollTop = list.scrollHeight; busy = 1; tell('wait'); let out = '';
  try { const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ as: 'me', messages: log.slice(-8) }), signal: AbortSignal.timeout(20000) }); out = r.ok ? (await r.json()).reply : ''; } catch (e) { out = ''; }
  if (mine !== turn) return; wait.remove(); busy = 0; tell('idle'); if (out) log.push({ role: 'assistant', content: out }); else log.pop();
  put('ai', out || findAnswer(text, true)?.say || "I can't reach that answer right now. Try one of the questions below, or email kosurivamsi5@gmail.com."); }
const queue = ANSWERS.filter(a => a.start);   // three suggestions at a time: the one you ask makes room for the next
for (let i = 0; i < 3; i++) { const b = document.createElement('button'); let a = queue.shift(); b.type = 'button'; b.textContent = a.ask; b.onclick = () => { const now = a; queue.push(a); a = queue.shift(); b.textContent = a.ask; ask(now.ask, now.say); }; chips.append(b); }
form.addEventListener('submit', e => { e.preventDefault(); const t = q.value.trim(); if (!t) { q.focus(); return; } q.value = ''; ask(t, findAnswer(t)?.say); });

function open(on) { panel.hidden = !on; orb.setAttribute('aria-expanded', on); document.documentElement.classList.toggle('chatting', on); if (on) { if (matchMedia('(hover: hover)').matches) q.focus({ preventScroll: true }); else $('#chatX').focus({ preventScroll: true }); } else orb.focus({ preventScroll: true }); }
orb.onclick = () => open(panel.hidden); $('#chatX').onclick = () => open(false);
panel.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });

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
