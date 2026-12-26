/* The stage: a lit face of zeros and ones, and fourteen blocks that rebuild into a new figure for every chapter.
   All words, links and controls live in the HTML; this file only stages them. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PIECES, FIGURES, toPath } from './pieces.js';
import { makeAI, MOODS } from './ai.js';
import { makeLips } from './lips.js';
import portraitUrl from './portrait.jpg';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const chapters = $$('.ch'), fig = Object.fromEntries(FIGURES.map(f => [f.key, f]));
const FACE = { key: 'face', bg: '#0B0D12', wc: '#262B3A', ink: '#F7F4EC', look: [], at: Object.fromEntries(PIECES.map((p, k) => [p.id, [Math.cos(k * 2.4) * 13, Math.sin(k * 2.4) * 9, k * 70, -2]])) };
const scenes = chapters.map(c => fig[c.dataset.key] || FACE), ME = scenes.findIndex(s => s.key === 'vamsi');
const SKILLS = {   // on = which block carries which skill; blocks of one group sit a third of the circle apart
  research: { name: 'Research', say: "I find out what people really need: co-design, surveys, interviews, usability studies and statistics. I've run several studies with people, and another is under way now.", on: { long: 'Co-design', petal: 'Interviews', moon: 'Usability studies' } },
  design: { name: 'Design', say: 'I sketch it and test it before I build it: Figma, prototypes and interaction design.', on: { flower: 'Figma', c: 'Interaction design', short: 'Prototypes' } },
  build: { name: 'Build', say: 'I ship software that works: JavaScript, Python, C#, React and Chrome extensions.', on: { loop: 'Python', pill: 'C#', arch: 'JavaScript' } },
  include: { name: 'Include', say: 'I make sure it works for everyone: WCAG 2.2, screen readers, keyboard use and audio interfaces.', on: { orange: 'WCAG 2.2', butter: 'Screen readers', sun: 'Audio interfaces' } } };
$('#skillList').innerHTML = Object.values(SKILLS).map(g => `<li><b>${g.name}.</b> ${g.say}</li>`).join('');
// links to sections of the old site still land on the matching chapter
const MOVED = { '#top': '#vamsi', '#research': '#listen', '#think': '#build', '#work': '#build', '#publications': '#read', '#teaching': '#teach', '#about': '#me', '#contact': '#write' }; if (MOVED[location.hash]) location.replace(MOVED[location.hash]);
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- flat figures: the menu, and the pictures of the plain page ---- */
const flat = (f, tag = '') => `<svg viewBox="-4.2 -4 8.4 8" aria-hidden="true" focusable="false" ${tag}><g transform="scale(1 -1)">${PIECES.map(p => [p, f.at[p.id]]).sort((a, b) => a[1][3] - b[1][3]).map(([p, [x, y, r, , z = 1]]) => `<path data-c style="--c:${p.color}" fill="${p.color}" transform="translate(${x} ${y}) rotate(${r}) scale(${z})" d="${toPath(p.d)}"/>`).join('')}</g></svg>`;
const MENU = {   // plain, familiar signs: the strange things happen on the page, not in the menu
  face: ['Home', '<path d="M4 11.500 12 5l8 6.500M6 10v9h12v-9M10 19v-5h4v5"/>'],
  hello: ['Build', '<path d="M5 14h14v5H5zM8 9h8v5H8zM11 4h5v5h-5z"/>'],
  listen: ['Listen', '<path d="M4 16v-4a8 8 0 0 1 16 0v4M4 14h3.500v6H6a2 2 0 0 1-2-2zM20 14h-3.500v6H18a2 2 0 0 0 2-2z"/>'],
  press: ['Press', '<path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 12h8M13 9l3 3-3 3"/>'],
  focus: ['Focus', '<circle class="o" cx="12" cy="12" r="8.500"/><circle class="o" cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1.200"/>'],
  look: ['Look', '<path d="M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>'],
  meet: ['Meet', '<circle class="o" cx="8" cy="8" r="3.200"/><circle class="o" cx="17" cy="9" r="2.600"/><path d="M2.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M16 14.200c3-.4 5.500 1.300 5.500 4.800"/>'],
  read: ['Read', '<path d="M12 7c-2-1.700-5-2-8.500-2v13c3.500 0 6.500.3 8.500 2 2-1.700 5-2 8.500-2V5C17 5 14 5.300 12 7zM12 7v13"/>'],
  teach: ['Teach', '<path d="M2 9.500 12 5l10 4.500L12 14zM6.500 12v4.500c3 2.500 8 2.500 11 0V12M22 9.500V15"/>'],
  vamsi: ['About', '<circle class="o" cx="12" cy="8" r="4"/><path d="M4.500 20.500c0-4.500 3.300-7 7.500-7s7.500 2.500 7.500 7"/>'],
  write: ['Write', '<path d="M3 6h18v13H3zM3.500 6.500 12 13l8.500-6.500"/>'] };
// Research and Projects are blocks in the menu. Each is one button until you are inside it, then it opens around its pages the way a code block holds what is in it
const GROUPS = {
  Research: { on: ['listen', 'press', 'focus', 'read'], icon: '<path d="M9.500 3.500h5M10.500 3.500v6L5 18.500a1.500 1.500 0 0 0 1.300 2.200h11.400a1.500 1.500 0 0 0 1.300-2.200L13.500 9.500v-6M7.800 14.500h8.400"/>' },
  Projects: { on: ['look', 'meet'], icon: '<path d="M12 3.500 20 8v8.500L12 21l-8-4.500V8zM4 8l8 4.500L20 8M12 12.500V21"/>' } };
const item = (href, name, d, attrs) => `<a href="#${href}" ${attrs}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg><b>${name}</b></a>`;
$('#rail').innerHTML = chapters.map((c, i) => { const key = scenes[i].key, [n, d] = MENU[key], [name, g] = Object.entries(GROUPS).find(([, g]) => g.on.includes(key)) || [], page = item(c.id, n, d, 'class="page"');
  return !g ? page : (key === g.on[0] ? `<div class="set" id="set${name}" role="group" aria-label="${name}">${item(c.id, name, g.icon, 'class="head" aria-expanded="false"')}<div class="in"><div>` : '') + page + (key === g.on.at(-1) ? '</div></div></div>' : ''); }).join('');
chapters.forEach((c, i) => { if (i && !scenes[i].ring) $('.word', c).insertAdjacentHTML('afterend', `<div class="glyph">${flat(scenes[i])}</div>`); });
const railLinks = $$('#rail .page');
function mark(n) { railLinks.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const now = railLinks[n], r = $('#rail');
  $$('#rail .set').forEach(s => { const open = s.contains(now) || !!$('.page:focus-visible', s); s.classList.toggle('open', open); $('.head', s).setAttribute('aria-expanded', open); });
  const centre = () => { const b = r.getBoundingClientRect(), set = now.closest('.set'), a = (set && set.offsetWidth <= b.width ? set : now).getBoundingClientRect(); r.scrollTo({ left: r.scrollLeft + a.left - b.left - (b.width - a.width) / 2, behavior: calm ? 'auto' : 'smooth' }); }; centre(); clearTimeout(mark.t); mark.t = setTimeout(centre, calm ? 30 : 460); }

/* ---- sound: one plucked note per nesting level ---- */
let audio = null, soundOn = false;
function tone(level, when = 0, force) { if (!soundOn && !force) return; try { audio = audio || new AudioContext(); audio.resume(); const t = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle'; o.frequency.value = 262 * 2 ** (level * 4 / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .55); } catch (e) { /* no audio here */ } }
function press(btn, on, text) { btn.setAttribute('aria-pressed', on); if (text) $('span', btn).textContent = text; }
$('#sound').onclick = e => { soundOn = !soundOn; press(e.currentTarget, soundOn, soundOn ? 'Sound on' : 'Sound off'); tone(2); };

let stage = null;
$('#plain').onclick = e => { const on = html.classList.contains('stage'); html.classList.toggle('stage', !on); press(e.currentTarget, on); document.dispatchEvent(new CustomEvent('home', { detail: false })); if (on) paint(fig.read); else if (stage) stage.refresh(true); scrollTo(0, 0); };
$('#motion').onclick = e => { calm = !calm; html.classList.toggle('calm', calm); press(e.currentTarget, !calm, calm ? 'Motion off' : 'Motion on'); };
if (calm) { html.classList.add('calm'); press($('#motion'), false, 'Motion off'); }
function paint(s) { html.classList.toggle('dark', s.ink === '#F7F4EC'); html.style.setProperty('--bg', s.bg); html.style.setProperty('--ink', s.ink); html.style.setProperty('--wc', s.wc); $('meta[name=theme-color]').content = s.bg; }

/* ---- giant words: as wide as the screen allows ---- */
function fitWords() { const g = document.createElement('canvas').getContext('2d'); g.font = '800 100px "Atkinson Hyperlegible Next", system-ui, sans-serif';
  chapters.forEach(c => { const el = $('.word span', c), n = el.textContent.length, w = g.measureText(el.textContent).width - n * 4.5; $('.word', c).style.setProperty('--fit', Math.min(95 / (w / 100), innerHeight * (n < 3 ? .6 : .56) / innerWidth * 100).toFixed(2)); }); }

// words slide between chapters, but not while the stage is being set up
new MutationObserver(() => { const on = html.classList.contains('stage'), moving = html.classList.contains('moving');
  if (!on && moving) html.classList.remove('moving'); else if (on && !moving) setTimeout(() => { if (html.classList.contains('stage') && !html.classList.contains('moving')) html.classList.add('moving'); }, 120); }).observe(html, { attributes: true, attributeFilter: ['class'] });

/* a block's outline as a three.js shape */
function outline(p) { const s = new THREE.Shape(); p.d.forEach(c => { if (c[0] === 'M') s.moveTo(c[1], c[2]); else if (c[0] === 'L') s.lineTo(c[1], c[2]); else if (c[0] === 'Q') s.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'A') s.absarc(c[1], c[2], c[3], c[4], c[5], !!c[6]); }); return s; }

async function start() {
  await Promise.race([document.fonts.load('800 90px "Atkinson Hyperlegible Next"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  fitWords(); addEventListener('resize', fitWords);
  const canvas = document.createElement('canvas'); canvas.id = 'scene'; canvas.setAttribute('aria-hidden', 'true');
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { paint(fig.read); return; }   // no 3D: the plain page stands on its own
  document.body.prepend(canvas); paint(FACE); html.classList.add('stage');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 60); camera.position.z = 17.5;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42;
  const sun = new THREE.DirectionalLight('#FFF6EA', 2.15); sun.position.set(-5, 7, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .03; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 26 }); scene.add(sun, sun.target);
  // an invisible wall just in front of the lettering: it only shows shadows, so the blocks really shade the words
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ depthWrite: false, opacity: .26 })); wall.position.z = -1.1; wall.receiveShadow = true; scene.add(wall);

  /* the fourteen blocks */
  const world = new THREE.Group(); scene.add(world);
  const pieces = PIECES.map((p, k) => { const s = outline(p);
    const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .07, bevelSize: .055, bevelOffset: -.055, bevelSegments: 5, curveSegments: 40 }); g.translate(0, 0, -.25);
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: p.color, roughness: .46, clearcoat: .35, clearcoatRoughness: .35 })); m.castShadow = m.receiveShadow = true; world.add(m);
    const color = new THREE.Color(p.color);
    return { id: p.id, k, m, color, show: color.clone(), off: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Vector3(), rv: new THREE.Vector3(), lift: 0, want: 0, dim: 0, wantDim: 0, order: ((k * 5) % 14) / 13 }; });
  const by = Object.fromEntries(pieces.map(p => [p.id, p]));

  /* every figure is a different size: scale and centre each one so it fills the same space */
  const spot = new THREE.Vector3(), turn = new THREE.Euler(), fits = scenes.map(f => { if (f === FACE) return null; let y0 = 9, y1 = -9, x1 = 0; pieces.forEach(p => { const [x, y, r, , z = 1] = f.at[p.id], a = p.m.geometry.attributes.position; turn.set(0, 0, r * Math.PI / 180); for (let i = 0; i < a.count; i += 7) { spot.fromBufferAttribute(a, i).multiplyScalar(z).applyEuler(turn); y0 = Math.min(y0, spot.y + y); y1 = Math.max(y1, spot.y + y); x1 = Math.max(x1, Math.abs(spot.x + x)); } });
    return { s: Math.min(1.06, 6.7 / (y1 - y0), 3.45 / x1), y: (y0 + y1) / 2, dx: f.key === 'vamsi' ? 0 : chapters[scenes.indexOf(f)].querySelector('.copy.right') ? -.6 : .6 }; }); fits.forEach((f, i) => { if (!f) fits[i] = fits[i + 1]; });

  /* the face */
  const face = await makeAI(); scene.add(face.group, face.silk);
  let faceOn = true;
  const lips = makeLips(), talk = { v: 0 }, turned = { v: 0 }; let his = null, wantHis = false;   // talk: how strongly light travels across the face, only while her voice is really heard. turned: 0 the AI, 1 Vamsi
  /* "Transform to Vamsi": her digits swing over and land as the digits of his real face. That face is only fetched when somebody asks for it */
  async function become(on) { wantHis = on; if (here > 0) go(0); if (on && !his) { try { const m = await import('./face.js'), f = await m.makeFace(); f.MOODS = m.MOODS; f.U.uTurn.value = 0; scene.add(f.group); face.aim(f.spots); renderer.compile(scene, camera); f.group.visible = false; his = f; } catch (e) { console.error(e); return; } }
    gsap.to(turned, { v: wantHis ? 1 : 0, duration: calm ? .01 : 2.6, ease: 'none', overwrite: true }); if (on) setTimeout(() => feel('warm', 2200), calm ? 0 : 2400); }
  document.addEventListener('turn', e => become(e.detail));
  document.addEventListener('speak', e => { gsap.killTweensOf(talk); if (e.detail?.clip) lips.clip(e.detail.clip, e.detail.clock); else if (e.detail) lips.say(e.detail.text, e.detail.quick); else lips.stop(); if (calm || !e.detail) { gsap.to(talk, { v: 0, duration: calm ? .01 : .4 }); return; } gsap.timeline().to(talk, { v: 1, duration: .25 }).to(talk, { v: 0, duration: .5 }, 1 + e.detail.text.length / 9); });
  document.addEventListener('word', e => lips.word(e.detail));
  document.addEventListener('goto', e => { const i = chapters.findIndex(c => c.id === e.detail); if (i >= 0) { go(i, e.target.closest?.('a')); history.replaceState(null, '', '#' + e.detail); } });
  /* small changes only: it settles back to a calm face each time */
  let calmAt = 0; function feel(name, hold = 1600) { gsap.killTweensOf(face.mood); clearTimeout(calmAt); if (his) { gsap.killTweensOf(his.mood); gsap.to(his.mood, { ...his.MOODS[name], duration: calm ? .01 : .9, ease: 'sine.inOut' }); } gsap.to(face.mood, { ...MOODS[name], duration: calm ? .01 : .9, ease: 'sine.inOut' }); if (hold) calmAt = setTimeout(() => feel('neutral', 0), hold); }

  /* ---- when someone asks a question, the face thinks along: a thin slice of light passes through it ---- */
  function scan(on) { if (his) { his.U.uScan = face.U.uScan; his.U.uScanOn = face.U.uScanOn; } const u = face.U; gsap.killTweensOf([u.uScan, u.uScanOn]); if (calm) { u.uScanOn.value = 0; return; } if (on === 'wait') { gsap.fromTo(u.uScan, { value: 0 }, { value: 1, duration: 1.7, ease: 'sine.inOut', repeat: -1, yoyo: true }); gsap.to(u.uScanOn, { value: 1, duration: .3 }); }
    else if (on) { gsap.fromTo(u.uScan, { value: 0 }, { value: 1, duration: 1.5, ease: 'sine.inOut' }); gsap.fromTo(u.uScanOn, { value: 1 }, { value: 0, duration: .5, delay: 1.1, ease: 'sine.in' }); } else gsap.to(u.uScanOn, { value: 0, duration: .5 }); }
  document.addEventListener('ai', e => { if (e.detail === 'hear') { scan(false); feel('notice', 0); } else if (e.detail === 'wait') { scan('wait'); feel('consider', 0); } else if (e.detail === 'answer') { scan(true); feel('notice', 1600); } else { scan(false); feel('neutral', 0); } });

  /* ---- where we are in the story: T runs 0, 1, 2 ... one whole number per chapter, resting on each ---- */
  const st = { T: 0 }; let centers = [], here = -1, goal = 0;
  function measure() { centers = chapters.map(c => c.offsetTop + c.offsetHeight / 2); }
  function where() { const y = scrollY + innerHeight / 2; let i = centers.findIndex(c => c > y); if (i < 0) return centers.length - 1; if (!i) return 0; const f = (y - centers[i - 1]) / (centers[i] - centers[i - 1]); return i - 1 + smooth(clamp((f - .06) / .88, 0, 1)); }   // the blocks answer the first turn of the wheel
  function update(now) { if (!html.classList.contains('stage')) return; goal = where(); if (calm) goal = Math.round(goal); if (now) { gsap.killTweensOf(st); st.T = goal; } else gsap.to(st, { T: goal, duration: calm ? .01 : .38, ease: 'power2.out', overwrite: true });
    const n = Math.round(goal); if (n !== here) { here = n; paint(scenes[n]); chapters.forEach((c, i) => { c.classList.toggle('on', i === n); c.classList.toggle('past', i < n); }); mark(n); leave(); home(!n); } }
  const home = on => { document.dispatchEvent(new CustomEvent('home', { detail: on })); room(); };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => update() });
  const spotOf = i => Math.max(0, centers[i] - innerHeight / 2);
  /* next door: scroll there, and the blocks rebuild on the way. Further away: a soft bloom of colour grows from the button, the page changes behind it, and the robot settles in */
  const bloom = $('#bloom i'), land = { s: 1 }; let hop = null, to = 0;
  function go(i, from) { if (calm) { scrollTo({ top: spotOf(i), behavior: 'instant' }); return; } if (!hop && Math.abs(i - here) < 2) { scrollTo({ top: spotOf(i), behavior: 'smooth' }); return; }
    to = i; paint(scenes[i]); bloom.style.setProperty('--veil', scenes[i].bg); if (hop && !hop.landed) return;   // changed their mind while it grows: land on the newer choice
    const again = hop; if (again) again.kill(); hop = gsap.timeline({ onComplete() { hop = null; } });
    if (again) hop.to(bloom, { opacity: 1, duration: .14 }); else { const b = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight, width: 0, height: 0 }; hop.set(bloom, { x: b.left + b.width / 2, y: b.top + b.height / 2, scale: 0, opacity: 1 }).to(bloom, { scale: Math.hypot(innerWidth, innerHeight) / 120, duration: .36, ease: 'power2.in' }); }
    hop.add(() => { hop.landed = true; html.classList.add('hopping'); setTimeout(() => html.classList.remove('hopping'), 80); scrollTo({ top: spotOf(to), behavior: 'instant' }); here = -1; update(true); land.s = .84; }).to(land, { s: 1, duration: .75, ease: 'back.out(1.7)' }).to(bloom, { opacity: 0, duration: .42, ease: 'sine.inOut' }, '<.04').set(bloom, { scale: 0 }); }
  $$('#rail a').forEach(a => { const i = chapters.findIndex(c => '#' + c.id === a.hash); a.onclick = e => { if (!html.classList.contains('stage')) return; e.preventDefault(); go(i, a); history.replaceState(null, '', a.hash); }; });
  $$('a[href^="#"]:not(#rail a)').forEach(a => a.addEventListener('click', e => { if (!html.classList.contains('stage')) return; const i = chapters.findIndex(c => '#' + c.id === a.hash); if (i >= 0) { e.preventDefault(); go(i, a); chapters[i].querySelector('.copy a, .copy button')?.focus({ preventScroll: true }); } }));
  // tabbing into a chapter brings it on stage
  chapters.forEach((c, i) => c.addEventListener('focusin', () => { if (html.classList.contains('stage') && Math.round(where()) !== i) go(i); }));

  function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); measure(); }
  size(); addEventListener('resize', () => { size(); update(true); });
  /* on narrow screens the face fills whatever is left between the header and the words */
  const fit = { s: 0, y: 0 }; let floor = 0; function room() { const c = $('#vamsi .copy'), t = $('#chat'), flat = innerHeight <= 500; floor = flat ? innerHeight - 74 : Math.min(html.classList.contains('talked') ? innerHeight : c.offsetTop, t.hidden || !t.offsetHeight ? innerHeight : t.offsetTop); }
  document.addEventListener('talksize', room); addEventListener('resize', () => requestAnimationFrame(room));
  const view = () => { const h = 2 * 17.5 * Math.tan(13 * Math.PI / 180), w = h * camera.aspect, stack = innerWidth <= 1080 || camera.aspect < 1.15; return { w, h, stack, s: stack ? Math.min(.8, w / 8.6, h / 13.2) : Math.min(.9, w / 14), y: stack ? h * .142 : .42 }; };

  /* ---- pointer: the lamp, his eyes, and blocks you can pull ---- */
  const ptr = { x: -.35, y: .35, px: 0, py: 0, speed: 0, idle: 0, touch: 0 }, lamp = new THREE.Vector3(-4, 4, 4), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hover = null, drag = null;
  const toWorld = (x, y) => { const v = view(); return new THREE.Vector3(x * v.w / 2, y * v.h / 2, 0); };
  addEventListener('pointermove', e => { const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; ptr.speed += Math.hypot(x - ptr.x, y - ptr.y); ptr.x = x; ptr.y = y; ptr.idle = 0;
    if (drag) { const w = toWorld(x, y).multiplyScalar(1 / world.scale.x); drag.p.off.copy(drag.o).add(w.sub(drag.a)); drag.p.off.z = 1.4; drag.p.vel.set(0, 0, 0); } });
  const hit = () => { ndc.set(ptr.x, ptr.y); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(pieces.map(p => p.m), false)[0]; return h ? pieces.find(p => p.m === h.object) : null; };
  canvas.addEventListener('pointerdown', e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; const p = hit();
    if (p) { drag = { p, a: toWorld(ptr.x, ptr.y).multiplyScalar(1 / world.scale.x), o: p.off.clone() }; tone(p.k % 6); if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); return; }
    if (face.U.uGather.value > .8 && !calm) gsap.fromTo(ptr, { touch: 1.6 }, { touch: 0, duration: 1.4, ease: 'power3.out' }); });   // a press lifts the digits near the lamp
  addEventListener('pointerup', () => { if (drag) { drag.p.rv.set(0, 0, (Math.random() - .5) * 9); drag = null; } });

  /* ---- chapter toys ---- */
  function leave() { pieces.forEach(p => { p.want = 0; p.wantDim = 0; }); clearTimers(); press($('#quiet'), false); $('#quiet').textContent = 'Quiet the rest'; see('typical'); const r = $('input[value=typical]'); if (r) r.checked = true; if (here === ME) skill(shown, true); }
  /* me: every block around the photo is one skill. Choosing a group brings its three forward and names them */
  const tags = $('#tags'), TAG = {}; Object.values(SKILLS).forEach(g => Object.entries(g.on).forEach(([id, name]) => { const b = document.createElement('b'); b.textContent = name; tags.append(b); TAG[id] = { el: b, x: 0 }; }));
  let shown = 'research'; function skill(name, quiet) { shown = name; const g = SKILLS[name]; pieces.forEach(p => { const id = p.id === 'dotA' ? 'moon' : p.id === 'dotB' ? 'flower' : p.id, on = id in g.on; p.want = on ? .55 : 0; p.wantDim = on ? 0 : .42; }); $('#skillSay').textContent = g.say; if (!quiet) tone(Object.keys(SKILLS).indexOf(name)); }
  $$('input[name=skill]').forEach(r => r.addEventListener('change', () => skill(r.value)));
  let timers = []; const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  $('#knock').onclick = () => { tone(0); pieces.forEach(p => { p.vel.set((Math.random() - .5) * 26, 5 + Math.random() * 15, (Math.random() - .1) * 9); p.rv.set((Math.random() - .5) * 16, (Math.random() - .5) * 16, (Math.random() - .5) * 22); }); };
  // the program is the three blocks beside the robot, each one level deeper than the last. The robot only listens
  const PROGRAM = [['orange', 0, 'repeat 3 times'], ['butter', 1, 'if the sensor is on'], ['short', 2, 'say hello']], STEP = 700;
  $('#play').onclick = () => { clearTimers(); const up = id => PROGRAM.forEach(([b]) => { by[b].want = b === id ? .75 : 0; }); PROGRAM.forEach(([id, d, text], i) => { tone(d * 2, i * STEP / 1000, true); timers.push(setTimeout(() => { up(id); $('#heard').textContent = text; }, i * STEP)); }); timers.push(setTimeout(() => { up(); $('#heard').textContent = 'Deeper code, higher note.'; }, PROGRAM.length * STEP)); };
  const TREE = [['long', 0, 'when run is clicked', -1], ['orange', 0, 'wait 1 second', -1], ['c', 0, 'repeat 3 times', -1], ['butter', 1, 'say hello', 2], ['short', 0, 'play a chime', -1]], tree = $('#tree'); let cur = 0;
  tree.innerHTML = TREE.map(([, d, t], i) => `<li role="treeitem" id="t${i}" aria-level="${d + 1}" aria-selected="false" ${i === 2 ? 'aria-expanded="true"' : ''} style="padding-left:${12 + d * 22}px">${t}</li>`).join('');
  function pick(i, speak = true) { cur = clamp(i, 0, TREE.length - 1); $$('li', tree).forEach((l, k) => l.setAttribute('aria-selected', k === cur)); tree.setAttribute('aria-activedescendant', 't' + cur); pieces.forEach(p => { p.want = 0; }); by[TREE[cur][0]].want = 1; if (speak) { tone(TREE[cur][1] * 2); $('#treeSay').textContent = cur === 3 ? 'Inside repeat 3 times.' : cur === 2 ? 'Holds one block. Right goes in.' : 'Top level.'; } }
  tree.addEventListener('focus', () => { if (tree.getAttribute('aria-activedescendant') === null) pick(0); else pick(cur); });
  tree.addEventListener('blur', () => { pieces.forEach(p => { p.want = 0; }); });
  tree.addEventListener('keydown', e => { const to = { ArrowDown: cur + 1, ArrowUp: cur - 1, Home: 0, End: TREE.length - 1, ArrowRight: cur === 2 ? 3 : cur, ArrowLeft: TREE[cur][3] >= 0 ? TREE[cur][3] : cur }[e.key]; if (to === undefined) return; e.preventDefault(); pick(to); });
  tree.addEventListener('click', e => { const l = e.target.closest('li'); if (l) pick(+l.id.slice(1)); });
  $('#quiet').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; press(e.currentTarget, on); e.currentTarget.textContent = on ? 'Bring it all back' : 'Quiet the rest'; pieces.forEach(p => { p.wantDim = on && !['flower', 'dotB', 'arch', 'c'].includes(p.id) ? 1 : 0; }); by.flower.want = by.dotB.want = on ? .5 : 0; };
  // red-green colour blindness (deuteranopia), applied to the paint of every block
  function see(mode) { html.classList.toggle('lowvision', mode === 'low'); pieces.forEach(p => { const c = p.color; if (mode === 'colour') p.show.setRGB(.367 * c.r + .861 * c.g - .228 * c.b, .28 * c.r + .673 * c.g + .047 * c.b, -.012 * c.r + .043 * c.g + .969 * c.b); else p.show.copy(c); ['r', 'g', 'b'].forEach(k => { p.show[k] = clamp(p.show[k], 0, 1); }); }); }
  $$('input[name=see]').forEach(r => r.addEventListener('change', () => see(r.value)));

  /* ---- the opening: he wakes up as the lamp comes on ---- */
  const wake = { light: calm ? 1 : 0, gather: calm ? 1 : 0 }; if (!calm) { Object.assign(face.mood, MOODS.asleep); gsap.timeline().to(wake, { gather: 1, duration: 1.9, ease: 'power2.out' }, .1).to(wake, { light: 1, duration: 1.8, ease: 'power2.inOut' }, .3).add(() => feel('neutral', 0), 1.5); }

  /* ---- every frame ---- */
  let last = performance.now(), blinkAt = 3000, stirAt = 9000, blink = 0; const tmp = new THREE.Vector3(), bgc = new THREE.Color();
  function pose(p, T, out) { const i = clamp(Math.floor(T), 0, scenes.length - 1), j = Math.min(i + 1, scenes.length - 1), a = scenes[i].at[p.id], b = scenes[j].at[p.id], t = smooth(clamp((T - i) * 1.75 - p.order * .75, 0, 1)), arc = Math.sin(t * Math.PI), far = Math.hypot(a[0] - b[0], a[1] - b[1]) > .8; let r = (b[2] - a[2]) % 360; if (r > 180) r -= 360; if (r < -180) r += 360;
    out.x = lerp(a[0], b[0], t); out.y = lerp(a[1], b[1], t) + arc * .5; out.z = lerp(a[3], b[3], t) * .62 + arc * 2.4; out.rz = (a[2] + r * t) * Math.PI / 180; out.rx = far && p.k % 2 ? t * Math.PI * 2 : 0; out.ry = far && !(p.k % 2) ? t * Math.PI * 2 : 0; if (t === 1) out.rx = out.ry = 0; out.look = t < .5 ? scenes[i].look : scenes[j].look; out.s = lerp(a[4] || 1, b[4] || 1, t);
    const share = (scenes[i].ring ? 1 - t : 0) + (scenes[j].ring && j !== i ? t : 0); if (share > 0) { const g = ring.place(p.id), e = share; out.x = lerp(out.x, g.x, e); out.y = lerp(out.y, g.y, e); out.z = lerp(out.z, g.z, e); out.rz = lerp(out.rz, g.turn, e); out.s = lerp(out.s, g.s, e); } return out; }
  /* "Me": his real photo on a white disc, with the blocks travelling around its edge */
  const disc = new THREE.Group(), pic = new THREE.TextureLoader().load(portraitUrl, t => renderer.initTexture(t)); pic.colorSpace = THREE.SRGBColorSpace; pic.anisotropy = 8;
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, .14, 96), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .5 })); coin.rotation.x = Math.PI / 2; coin.castShadow = true;
  const white = new THREE.Mesh(new THREE.CircleGeometry(1.07, 96), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false })), photo = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ map: pic, toneMapped: false })); white.position.z = .072; photo.position.z = .076; disc.add(coin, white, photo); scene.add(disc);
  const ring = { t: 0, x: 0, y: 0, r: 1, ws: 1, wx: 0, wy: 0, spot: {}, place(id) { const k = fig.vamsi.ring[id], a = k / 12 * Math.PI * 2 + this.t * .13, g = this.spot, on = id === 'dotA' || id === 'dotB' ? .34 * this.r * .25 : 0, out = this.r * 1.47;
    g.x = (this.x + Math.cos(a) * out - this.wx) / this.ws; g.y = (this.y + Math.sin(a) * out - this.wy) / this.ws; g.z = (Math.sin(this.t * .7 + k * 1.9) * .16 * this.r + on) / this.ws; g.turn = a - Math.PI / 2; g.s = this.r * .235 / this.ws; return g; } };
  const P = {};
  /* the words and the text of a page move up with every bit of scrolling, so it always feels like scrolling */
  let rode = -1; function ride(T) { if (T === rode) return; rode = T; const i = Math.floor(T); chapters.forEach((c, n) => { if (Math.abs(n - T) < 2) c.style.setProperty('--d', (T - n).toFixed(4)); }); html.style.setProperty('--d0', Math.min(1, T).toFixed(4)); }
  function frame(now) { requestAnimationFrame(frame); if (document.hidden || !html.classList.contains('stage')) { last = now; return; }
    const dt = Math.min(.04, (now - last) / 1000); last = now; const t = now / 1000, v = view(), T = st.T, k = 1 - Math.exp(-dt * 7); ptr.idle += dt; ptr.speed *= Math.exp(-dt * 6);
    // blocks: glide to their place in the figure, with a loose spring for anything the visitor does to them
    const fi = clamp(Math.floor(T), 0, fits.length - 1), fa = fits[fi], fb = fits[Math.min(fi + 1, fits.length - 1)], ft = smooth(T - fi), ws = v.s * lerp(fa.s, fb.s, ft) * land.s, wy = v.y - lerp(fa.y, fb.y, ft) * ws; world.scale.setScalar(ws); world.position.set(v.stack ? 0 : lerp(fa.dx, fb.dx, ft), wy, 0); if (!calm) { world.rotation.y = lerp(world.rotation.y, ptr.x * .2, k); world.rotation.x = lerp(world.rotation.x, -ptr.y * .1, k); }
    const top = innerHeight <= 500 ? 56 : innerWidth <= 620 ? 62 : 74, px = v.h / innerHeight, want = v.stack ? Math.min(.95, v.w / 4.1, Math.max(120, floor - top) * px / 4.35) : Math.min(1.2, v.w / 9.2), wantY = v.stack ? v.h / 2 - (top + floor) / 2 * px - .84 * want : -.35; if (!fit.s || calm) { fit.s = want; fit.y = wantY; } else { fit.s = lerp(fit.s, want, k * .6); fit.y = lerp(fit.y, wantY, k * .6); } const place = fit; ride(T); const R = (v.stack ? Math.min(1.7, v.w * .28, v.h * .165) : 1.62) * land.s; Object.assign(ring, { t: calm ? 1.2 : t, r: R, x: v.stack ? 0 : -.75, y: v.stack ? v.h * .14 : .3, ws, wx: world.position.x, wy });
    const near2 = clamp(1 - Math.abs(T - ME) / .6, 0, 1), pop = smooth(near2); disc.visible = pop > .002; disc.position.set(ring.x, ring.y, -.1); disc.scale.setScalar(Math.max(.001, R * pop)); if (!calm) { disc.rotation.y = lerp(disc.rotation.y, ptr.x * .3, k); disc.rotation.x = lerp(disc.rotation.x, -ptr.y * .18, k); }
    const at = scenes[Math.round(T)], over = drag ? drag.p : (T > .6 && !document.querySelector('.copy:hover') ? hit() : null); if (over !== hover) { hover = over; canvas.style.cursor = over ? 'grab' : ''; if (over) tone(over.k % 6); }
    bgc.set(at.bg);
    pieces.forEach(p => { pose(p, T, P); if (!(drag && drag.p === p)) { const damp = Math.exp(-dt * 5.2); if (calm) { p.off.set(0, 0, 0); p.vel.set(0, 0, 0); } else { p.vel.addScaledVector(p.off, -dt * 78); } p.vel.multiplyScalar(damp); p.off.addScaledVector(p.vel, dt); } p.rv.addScaledVector(p.rot, -dt * 70); p.rv.multiplyScalar(Math.exp(-dt * 5)); p.rot.addScaledVector(p.rv, dt);
      p.lift = lerp(p.lift, Math.max(p.want * 1.5, hover === p && !drag ? .45 : 0), calm ? 1 : 1 - Math.exp(-dt * 13)); p.dim = lerp(p.dim, p.wantDim, calm ? 1 : k);
      let lx = 0, ly = 0; if (P.look.includes(p.id)) { lx = clamp(ptr.x * 2.2, -1, 1) * .2; ly = clamp(ptr.y * 2.2, -1, 1) * .2; if (p.id === 'moon') { lx *= .6; ly *= .6; } }
      const breathe = calm ? 0 : Math.sin(t * 1.3 + p.k * .7) * .018; p.m.position.set(P.x + p.off.x + lx, P.y + p.off.y + ly + breathe, P.z + p.off.z + p.lift + p.k * .011); p.m.rotation.set(P.rx + p.rot.x, P.ry + p.rot.y, P.rz + p.rot.z); p.m.scale.setScalar(P.s * (1 + p.lift * .05) * (1 - p.dim * .3)); p.m.visible = T > .03;
      if (!calm && P.look.includes(p.id) && p.id !== 'moon') p.m.scale.y *= 1 - .88 * Math.max(0, 1 - Math.abs((t % 4.3) - 4.1) / .1);      // the robot blinks
      if (!calm && p.id === 'orange' && at.key !== 'press') p.m.rotation.z += Math.sin(t * 1.7) * .045;
      p.m.material.color.copy(p.show).lerp(bgc, p.dim * .8); });
    // the names of the skills ride along with their blocks, clear of the header and the text
    const named = here === ME && Math.abs(T - ME) < .12, text = named && chapters[ME].querySelector('.copy').getBoundingClientRect(); Object.entries(TAG).forEach(([id, g]) => { const on = named && (id in SKILLS[shown].on || (hover && (hover.id === id || (hover.id === 'dotA' && id === 'moon') || (hover.id === 'dotB' && id === 'flower')))); g.el.classList.toggle('on', !!on); if (!on) return;
      by[id].m.getWorldPosition(tmp); const dx = tmp.x - ring.x, dy = tmp.y - ring.y, l = Math.hypot(dx, dy) || 1; tmp.x += dx / l * ring.r * .42; tmp.y += dy / l * ring.r * .4; tmp.project(camera); const half = g.el.offsetWidth / 2 + 8, x = clamp((tmp.x * .5 + .5) * innerWidth, half, (v.stack ? innerWidth : text.left - 6) - half), y = clamp((-tmp.y * .5 + .5) * innerHeight, 82, v.stack ? text.top - 24 : innerHeight - 100); g.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; });
    // the face of zeros and ones: only in the opening
    const gather = clamp(1 - T / .62, 0, 1) * wake.gather; faceOn = gather > .002; face.group.visible = face.silk.visible = faceOn;
    if (faceOn) { const U = face.U;
      face.group.scale.setScalar(place.s); face.group.position.set(v.stack && innerHeight <= 500 ? -v.w * .045 : 0, place.y, 0);
      const ink = here ? 1 : 0; U.uPaper.value = lerp(U.uPaper.value, ink, k); U.uBack.value.set(here ? at.bg : '#0B0D12');
      if (!calm && now > blinkAt) { blinkAt = now + 2600 + Math.random() * 3600; gsap.fromTo({ b: 0 }, { b: 0 }, { b: 1, duration: .085, yoyo: true, repeat: 1, onUpdate() { blink = this.targets()[0].b; }, onComplete() { blink = 0; } }); }
      if (!calm && now > stirAt) { stirAt = now + 6500 + Math.random() * 6000; feel(['notice', 'warm', 'consider'][Math.random() * 3 | 0], 1500 + Math.random() * 1200); }
      const near = Math.max(0, 1 - ptr.idle / 6), tx = lerp(Math.sin(t * .31) * .12, clamp(ptr.x * .34, -.3, .3), near), ty = lerp(0, clamp(-ptr.y * .16, -.16, .16), near) + face.mood.nod, slow = 1 - Math.exp(-dt * 3.2);
      face.group.rotation.y = lerp(face.group.rotation.y, calm ? .1 : tx, slow); face.group.rotation.x = lerp(face.group.rotation.x, calm ? 0 : ty + Math.sin(t * .9) * .008, slow); face.group.rotation.z = lerp(face.group.rotation.z, face.mood.tilt, slow);
      face.sync(calm ? 0 : near * clamp(ptr.x * 1.3 - face.group.rotation.y, -.9, .9), calm ? 0 : near * clamp(-ptr.y * 1.1, -.7, .7), blink, talk.v, calm || turned.v > 0 ? { open: 0, round: 0 } : lips.read(now));
      U.uGather.value = gather; face.silk.scale.copy(face.group.scale); face.silk.position.copy(face.group.position); face.silk.material.uniforms.uWide.value = v.stack ? .6 : 1; face.silk.material.uniforms.uFade.value = here ? 0 : gather * gather; U.uLight.value = wake.light; U.uTime.value = calm ? 0 : t; U.uTouch.value = calm ? 0 : clamp(ptr.speed * .3, 0, .2) + ptr.touch;
      tmp.set(clamp(ptr.x * v.w * .42, -4.2, 4.2), Math.max(1.4, ptr.y * v.h * .3 + 2.2), 5); if (ptr.idle > 5 && !calm) tmp.set(-1 + Math.sin(t * .4) * 2.6, 2.6 + Math.cos(t * .3) * .7, 5); lamp.lerp(tmp, 1 - Math.exp(-dt * 4)); U.uLamp.value.copy(lamp); U.uTurn.value = turned.v; face.group.visible = turned.v < 1;
      if (his) { his.group.visible = turned.v > .3; if (his.group.visible) { const H = his.U; ['scale', 'position', 'rotation'].forEach(p => his.group[p].copy(face.group[p])); ['uGather', 'uLight', 'uTime', 'uTouch', 'uPaper'].forEach(p => { H[p].value = U[p].value; }); H.uLamp.value.copy(lamp); H.uBack.value.copy(U.uBack.value); H.uTurn.value = turned.v; H.uCrop.value = v.stack ? 600 : 700; H.uGrow.value = ink ? 1.6 : 1;
        his.sync(calm ? 0 : near * clamp(ptr.x * 1.3 - face.group.rotation.y, -.9, .9), calm ? 0 : near * clamp(-ptr.y * 1.1, -.7, .7)); H.uLidL.value = Math.max(H.uLidL.value, blink); H.uLidR.value = Math.max(H.uLidR.value, blink); } }
 } else if (his) his.group.visible = false;
    renderer.render(scene, camera); }

  stage = { refresh(now) { ScrollTrigger.refresh(); measure(); here = -1; update(now); }, st, face, pieces, feel, lips }; window.__stage = stage;
  // the typeface comes from Google. Give it a moment, but never let a slow connection hold the page: refit the big words when it does arrive
  const link = $('#font'), typeface = new Promise(done => { const load = () => document.fonts.load('800 40px "Atkinson Hyperlegible Next"').then(done, done); if (link.media === 'all') load(); else link.addEventListener('load', () => setTimeout(load)); });
  await Promise.race([typeface, new Promise(r => setTimeout(r, 1200))]); fitWords(); measure(); update(true); typeface.then(() => { fitWords(); measure(); ScrollTrigger.refresh(); update(true); });
  // draw everything once before it is needed, so the first far jump doesn't stutter
  pieces.forEach(p => { p.m.visible = true; }); disc.visible = true; disc.scale.setScalar(.001); renderer.render(scene, camera);
  requestAnimationFrame(frame);
  if (location.hash) { const i = chapters.findIndex(c => '#' + c.id === location.hash); if (i > 0) { scrollTo({ top: centers[i] - innerHeight / 2, behavior: 'instant' }); update(true); } }
}
start().catch(e => { console.error(e); html.classList.remove('stage'); paint(fig.read); });
