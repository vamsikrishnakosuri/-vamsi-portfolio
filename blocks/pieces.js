/* Fourteen blocks and the ten figures they rebuild into.
   Everything is plain 2D data: the 3D scene extrudes it, the menu icons draw it flat, so the two always match.
   A shape is a list of drawing commands. A figure places every block: [x, y, turn in degrees, layer]. */

const INK = '#101116', ORANGE = '#F03C06', BLUE = '#1F39E6', PINK = '#F48BAA', BUTTER = '#FFBE1A', BONE = '#F7F4EC', GREEN = '#14835A';

/* polygon with rounded corners; points are [x, y, radius] */
function poly(pts) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = pts[i], p = pts[(i + n - 1) % n], q = pts[(i + 1) % n];
    const la = Math.hypot(p[0] - x, p[1] - y), lb = Math.hypot(q[0] - x, q[1] - y), k = Math.min(r, la / 2, lb / 2);
    const a = [x + (p[0] - x) / la * k, y + (p[1] - y) / la * k], b = [x + (q[0] - x) / lb * k, y + (q[1] - y) / lb * k];
    out.push([i ? 'L' : 'M', a[0], a[1]]); if (k) out.push(['Q', x, y, b[0], b[1]]);
  }
  out.push(['Z']); return out;
}
/* the little step that lets code blocks click together: a notch on top, a tab underneath */
const D = .13, NX = .34, NW = .5;
const notch = (x, y) => [[x + NX, y, .05], [x + NX + .12, y - D, .05], [x + NX + NW - .12, y - D, .05], [x + NX + NW, y, .05]];
const tab = (x, y) => [[x + NX + NW, y, .05], [x + NX + NW - .12, y - D, .05], [x + NX + .12, y - D, .05], [x + NX, y, .05]];
function bar(w, h = .7) { const l = -w / 2, r = w / 2, t = h / 2; return poly([[l, t, .15], ...notch(l, t), [r, t, .15], [r, -t, .15], ...tab(l, -t), [l, -t, .15]]); }
function cBlock(w, h, arm, spine) {
  const l = -w / 2, r = w / 2, t = h / 2, il = l + spine, it = t - arm;
  return poly([[l, t, .15], ...notch(l, t), [r, t, .15], [r, it, .15], ...tab(il, it), [il, it, .12], [il, -it, .12], ...notch(il, -it), [r, -it, .15], [r, -t, .15], ...tab(l, -t), [l, -t, .15]]);
}
const arch = (R, r) => [['M', R, 0], ['A', 0, 0, R, 0, Math.PI, 0], ['L', -r, 0], ['A', 0, 0, r, Math.PI, 0, 1], ['Z']];
const disc = r => [['M', r, 0], ['A', 0, 0, r, 0, Math.PI, 0], ['A', 0, 0, r, Math.PI, Math.PI * 2, 0], ['Z']];
const wedge = r => [['M', 0, 0], ['L', r, 0], ['A', 0, 0, r, 0, Math.PI / 2, 0], ['Z']];
function pill(w, h) { const k = w / 2 - h / 2, r = h / 2; return [['M', -k, -r], ['L', k, -r], ['A', k, 0, r, -Math.PI / 2, Math.PI / 2, 0], ['L', -k, r], ['A', -k, 0, r, Math.PI / 2, Math.PI * 1.5, 0], ['Z']]; }
function flower(R, n = 7) { const out = [], c = R * .66;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, h = Math.PI / n, bx = Math.cos(a) * c, by = Math.sin(a) * c;
    const p0 = [Math.cos(a - h) * c * .99, Math.sin(a - h) * c * .99], a0 = Math.atan2(p0[1] - by, p0[0] - bx), p1 = [Math.cos(a + h) * c * .99, Math.sin(a + h) * c * .99]; let a1 = Math.atan2(p1[1] - by, p1[0] - bx);
    while (a1 < a0) a1 += Math.PI * 2; const rr = Math.hypot(p0[0] - bx, p0[1] - by); if (!i) out.push(['M', p0[0], p0[1]]); out.push(['A', bx, by, rr, a0, a1, 0]); }
  out.push(['Z']); return out; }

export const PIECES = [
  { id: 'long', color: INK, d: bar(3) },
  { id: 'orange', color: ORANGE, d: bar(2.2) },
  { id: 'butter', color: BUTTER, d: bar(2.2) },
  { id: 'short', color: PINK, d: bar(1.4) },
  { id: 'c', color: BLUE, d: cBlock(3, 2.1, .7, .62) },
  { id: 'arch', color: ORANGE, d: arch(1.5, .78) },
  { id: 'loop', color: INK, d: arch(.8, .36) },
  { id: 'moon', color: BONE, d: disc(.64) },
  { id: 'dotA', color: INK, d: disc(.26) },
  { id: 'dotB', color: INK, d: disc(.26) },
  { id: 'sun', color: BUTTER, d: wedge(1.1) },
  { id: 'petal', color: PINK, d: wedge(1.1) },
  { id: 'flower', color: GREEN, d: flower(.82) },
  { id: 'pill', color: BONE, d: pill(1.05, .42) },
];

/* at = [x, y, turn, layer, size]. bg = backdrop, word = giant lettering, ink = small text. look = blocks that follow the pointer (pupils) */
export const FIGURES = [
  { key: 'hello', word: 'HELLO', name: 'A one-legged-arch creature with mismatched eyes, waving', bg: '#E4E7EB', wc: '#17191F', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    arch: [0, -3, 0, 0], sun: [-1.5, -3, 90, 0], petal: [1.5, -3, 0, 0], c: [0, -.45, 0, 0], pill: [.75, -.55, -14, 1], long: [0, .95, 0, 0], moon: [-.78, 1.92, 0, 0], dotA: [-.78, 1.92, 0, 1], flower: [.82, 2.06, 0, 0], dotB: [.82, 2.06, 0, 1],
    short: [-.78, 2.9, -9, 0], butter: [-2.35, -.75, 62, 0], orange: [2.4, .5, 58, 0], loop: [3.12, 1.85, 152, 0] } },
  { key: 'think', word: 'THINK', name: 'The robot having a bright idea: a light bulb above its raised arm', bg: '#0E3B36', wc: '#8FE3CF', ink: '#F7F4EC', look: ['dotA', 'dotB'], at: {
    arch: [-1.2, -3, 0, 0], loop: [-1.2, -3, 0, -1], c: [-1.2, -.45, 0, 0], long: [-1.2, .95, 0, 0], pill: [-1.2, .93, 0, 1], moon: [-1.98, 1.92, 0, 0], dotA: [-1.98, 1.92, 0, 1], flower: [-.38, 2.06, 0, 0], dotB: [-.38, 2.06, 0, 1],
    butter: [-3.3, -.9, 66, 0], orange: [1.35, .1, 38, 0], sun: [2.75, 2.0, 90, 0], petal: [2.75, 2.0, 0, 0], short: [2.75, 1.6, 0, 0] } },
  { key: 'listen', word: 'LISTEN', name: 'The robot with one giant ear, listening to three lines of code, each deeper than the last', bg: '#BCD3F7', wc: '#2B46F0', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    sun: [-1.9, -2.95, 90, 0], petal: [-1.7, -2.95, 0, 0], c: [-1.8, -.8, 0, 0], long: [-1.8, .6, 0, 0], pill: [-1.8, .58, 0, 1], moon: [-2.58, 1.57, 0, 0], dotA: [-2.58, 1.57, 0, 1], flower: [-.98, 1.71, 0, 0], dotB: [-.98, 1.71, 0, 1],
    loop: [-3.3, .75, 90, 0], arch: [-.2, .75, -90, 0], orange: [2.55, 1.6, 0, 0], butter: [2.95, .72, 0, 0], short: [3.02, -.16, 0, 0] } },
  { key: 'press', word: 'PRESS', name: 'The robot made of a working program, with an arrow pressing one of its blocks', bg: '#FF9F80', wc: '#17191F', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    arch: [-.35, -3.1, 0, 0], short: [-1.15, -1.25, 0, 0], c: [-.35, .15, 0, 0], butter: [.37, .15, 0, 1], orange: [-.75, 1.55, 0, 0], long: [-.35, 2.25, 0, 0], moon: [-1.13, 3.22, 0, 0], dotA: [-1.13, 3.22, 0, 1], flower: [.47, 3.36, 0, 0], dotB: [.47, 3.36, 0, 1],
    loop: [-1.85, .2, 90, 0], petal: [1.75, .15, -45, 1], pill: [3.3, .15, 0, 1], sun: [1.15, -3.1, 0, 0] } },
  { key: 'focus', word: 'FOCUS', name: 'The robot with a single eye, giving all of it to one flower in a pot', bg: '#5C1426', wc: '#F59DB6', ink: '#F7F4EC', look: ['dotA'], at: {
    arch: [-1.6, -3, 0, 0], c: [-1.6, -.45, 0, 0], long: [-1.6, .95, 0, 0], moon: [-1.6, 1.93, 0, 0], dotA: [-1.5, 1.88, 0, 1], butter: [.1, -.45, 0, 1], loop: [2.0, -2.2, 180, 0], orange: [2.0, -1.2, 90, -1], flower: [2.0, .45, 0, 0], dotB: [2.0, .45, 0, 1],
    sun: [-3.7, 2.3, 20, 0], petal: [3.0, 2.1, -20, 0], pill: [-3.6, .2, 40, 0], short: [.75, 2.9, -14, 0] } },
  { key: 'look', word: 'LOOK', name: 'The robot staring through enormous goggles', bg: '#DCE75B', wc: '#17191F', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    sun: [-.1, -3, 90, 0], petal: [.1, -3, 0, 0], c: [0, -.85, 0, 0], long: [0, .55, 0, 0], pill: [0, .53, 0, 1], moon: [-1.05, 1.62, 0, 1], dotA: [-1.05, 1.62, 0, 2], arch: [-1.05, 1.5, 0, 0], flower: [1.1, 1.72, 0, 0], dotB: [1.1, 1.72, 0, 1], loop: [1.1, 2.35, 0, 1],
    short: [-2.35, .15, 70, 0], butter: [2.5, -.6, -62, 0], orange: [-2.45, -1.6, 66, -1] } },
  { key: 'meet', word: 'MEET', name: 'Two robots who have just met, shaking hands', bg: '#FACBD7', wc: '#B00F33', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    c: [-2.4, -1.95, 0, 0], short: [-2.4, -.55, 0, 0], moon: [-2.4, .42, 0, 0], dotA: [-2.3, .42, 0, 1], sun: [-2.4, 1.98, 225, -1], arch: [2.4, -3, 0, 0], orange: [2.4, -1.15, 0, 0], butter: [2.4, -.45, 0, 0], flower: [2.4, .66, 0, 0], dotB: [2.3, .66, 0, 1], petal: [2.4, 2.4, 225, -1],
    long: [0, -.85, 0, 1], loop: [0, 1.0, 0, 0], pill: [0, .55, 0, 0] } },
  { key: 'read', word: 'READ', name: 'The robot reading an open book', bg: '#F3F2EE', wc: '#2B46F0', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    arch: [0, -3, 0, 0], sun: [-1.5, -3, 90, 0], petal: [1.5, -3, 0, 0], c: [0, -.45, 0, 0], long: [0, .95, 0, 0], pill: [0, .93, 0, 1], moon: [-.78, 1.92, 0, 0], dotA: [-.78, 1.74, 0, 1], flower: [.82, 2.06, 0, 0], dotB: [.82, 1.86, 0, 1],
    orange: [-1.24, -.62, -15, 2, 1.18], butter: [1.24, -.62, 15, 2, 1.18], short: [-.78, 2.9, 9, 0], loop: [.82, 2.75, 0, -1] } },
  { key: 'teach', word: 'TEACH', name: 'The robot in a hat, pointing at a program on the board', bg: '#FFDD7A', wc: '#B93104', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    arch: [-1.9, -3, 0, 0], loop: [-1.9, -3, 0, -1], butter: [-1.9, -1.15, 0, 0], long: [-1.9, -.45, 0, 0], pill: [-1.9, -.47, 0, 1], moon: [-2.68, .52, 0, 0], dotA: [-2.68, .52, 0, 1], flower: [-1.08, .66, 0, 0], dotB: [-1.08, .66, 0, 1],
    short: [-1.95, 1.65, 0, 0], sun: [-1.95, 2.0, 90, 0], petal: [-1.95, 2.0, 0, 0], orange: [.45, -.15, 34, 0], c: [2.6, 1.2, 0, 0] } },
  /* here the blocks travel around his photo; ring gives each its place on the way round */
  { key: 'vamsi', word: 'VAMSI', name: 'The blocks travelling around his photo', bg: '#D6CCF8', wc: '#3B1FA8', ink: '#17191F', look: [], ring: { long: 0, flower: 1, loop: 2, orange: 3, petal: 4, c: 5, pill: 6, butter: 7, moon: 8, short: 9, arch: 10, sun: 11, dotA: 8, dotB: 1 }, at: {
    long: [3.3, -0.0, 0, 0, .5], flower: [2.86, -0.85, 0, 0, .5], loop: [1.65, -1.47, 0, 0, .5], orange: [0.0, -1.7, 0, 0, .5], petal: [-1.65, -1.47, 0, 0, .5], c: [-2.86, -0.85, 0, 0, .5], pill: [-3.3, -0.0, 0, 0, .5], butter: [-2.86, 0.85, 0, 0, .5], moon: [-1.65, 1.47, 0, 0, .5], short: [-0.0, 1.7, 0, 0, .5], arch: [1.65, 1.47, 0, 0, .5], sun: [2.86, 0.85, 0, 0, .5], dotA: [-1.65, 1.47, 0, 1, .5], dotB: [2.86, -0.85, 0, 1, .5] } },
  { key: 'write', word: 'WRITE', name: 'The robot writing with a giant pencil', bg: '#A9DCC6', wc: '#0B5A3C', ink: '#17191F', look: ['dotA', 'dotB'], at: {
    arch: [-1.5, -3, 0, 0], loop: [-3.15, 1.0, 90, 0], c: [-1.5, -.45, 0, 0], long: [-1.5, .95, 0, 0], pill: [-1.5, .93, 0, 1], moon: [-2.28, 1.92, 0, 0], dotA: [-2.28, 1.92, 0, 1], flower: [-.68, 2.06, 0, 0], dotB: [-.68, 2.06, 0, 1],
    orange: [.55, -.75, -8, -1], sun: [1.3, -2.95, 15, 0, .5], butter: [2.12, -1.53, 60, 0], short: [3.0, 0, 60, 0], petal: [-2.28, 3.42, 225, -1] } },
];

/* ---- the same drawing, flat ---- */
export function toPath(d) {
  return d.map(c => { const [k] = c; if (k === 'Z') return 'Z'; if (k !== 'A') return k + c.slice(1).map(n => +n.toFixed(3)).join(' ');
    const [, cx, cy, r, a0, a1, cw] = c; let s = cw ? a0 - a1 : a1 - a0; while (s < 0) s += Math.PI * 2;
    return `A${r.toFixed(3)} ${r.toFixed(3)} 0 ${s > Math.PI + .001 ? 1 : 0} ${cw ? 0 : 1} ${(cx + Math.cos(a1) * r).toFixed(3)} ${(cy + Math.sin(a1) * r).toFixed(3)}`; }).join('');
}
export function figureSVG(fig, attrs = '') {
  const order = PIECES.map(p => [p, fig.at[p.id]]).sort((a, b) => a[1][3] - b[1][3]);
  return `<svg viewBox="-4.3 -4 8.6 8" ${attrs} aria-hidden="true" focusable="false"><g transform="scale(1 -1)">` +
    order.map(([p, [x, y, r, , s = 1]]) => `<path fill="${p.color}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="${toPath(p.d)}"/>`).join('') + '</g></svg>';
}
