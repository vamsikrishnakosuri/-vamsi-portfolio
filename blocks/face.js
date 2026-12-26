/* Vamsi's face, drawn with zeros and ones.
   face.png holds brightness, depth and outline (see build-face.py). About 25,000 digits sit on that relief, lit like a
   film set by a lamp that follows the visitor. The muscles (lids, brows, lips, cheeks) are small pushes around points
   measured on the real photo, so every expression bends his actual face. Distances are photo pixels, y pointing down. */
import * as THREE from 'three';
import faceUrl from './face.png';

const S = .0108;                                    // photo pixel -> scene unit
export const CENTER = [320, 372];
/* photo pixels -> scene units, relative to the face's own origin */
export const at = (x, y, z = 0) => new THREE.Vector3((x - CENTER[0]) * S, (CENTER[1] - y) * S, z * S);

export const MOODS = {     // he stays composed: every other look is a small step away from this one
  neutral: { smile: .62, gap: 0, pout: 0, lidL: .05, lidR: .05, browL: 0, browR: 0, frown: 0, lookX: 0, lookY: 0, nod: 0, tilt: 0 },
  asleep: { lidL: 1, lidR: 1, nod: .06 },
  notice: { browL: .28, browR: .28, lidL: -.08, lidR: -.08, nod: -.02 },
  warm: { smile: .95, lidL: .14, lidR: .14, browL: .08, browR: .08 },
  consider: { browL: .22, frown: .15, lidL: .12, lidR: .12, tilt: -.035 },
};
Object.keys(MOODS).forEach(k => { MOODS[k] = { ...MOODS.neutral, ...MOODS[k] }; });

/* shared by the digits and by the solid head behind them */
const MUSCLES = /* glsl */`
uniform float uSmile, uGap, uPout, uLidL, uLidR, uBrowL, uBrowR, uFrown; uniform vec2 uLook;
float bump(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
/* one eye: the lid slides from its open position down to the lower lash line */
void eye(inout vec3 p, inout float lum, inout float keep, vec2 c, float lid, float brow, float inner) {
  vec2 d = p.xy - c; float across = exp(-pow(d.x / 21., 4.));
  vec2 g = d - uLook * vec2(6., 4.); p.xy += uLook * vec2(6., 4.) * exp(-dot(g, g) / 150.) * step(abs(d.y), 12.);
  float hole = across * smoothstep(9., 5., abs(d.y + .5));
  float shut = clamp(lid, 0., 1.);
  lum = mix(lum, .5 + .1 * sin(d.x * .3), hole * smoothstep(.25, .9, shut));
  lum = mix(lum, .05, across * shut * smoothstep(3.2, .8, abs(d.y - 5. + d.x * d.x * .006)));
  float upper = across * smoothstep(-20., -4., d.y) * smoothstep(6., 0., d.y);
  p.y += upper * lid * 7.; p.z += hole * shut * 4.;
  float b = bump(p.xy, c + vec2(0., -37.), vec2(42., 21.)); p.y -= b * brow * 13.; p.z += b * max(brow, 0.) * 3.;
  float f = bump(p.xy, c + vec2(inner * 28., -31.), vec2(17., 18.)); p.x += inner * f * uFrown * 5.; p.y += f * uFrown * 5.;
}
void muscles(inout vec3 p, inout float lum, inout float keep) {
  eye(p, lum, keep, vec2(265.6, 301.), uLidL, uBrowL, 1.); eye(p, lum, keep, vec2(371., 296.), uLidR, uBrowR, -1.);
  // the photo is a full smile (1). Less than that brings the corners in and down and lets the cheeks fall
  float s = uSmile - 1.;
  float cl = bump(p.xy, vec2(268., 397.), vec2(30., 27.)), cr = bump(p.xy, vec2(376., 391.), vec2(30., 27.));
  p.x += (cr - cl) * (s * 13. - uPout * 16.); p.y -= (cl + cr) * s * 11.;
  float ck = bump(p.xy, vec2(246., 356.), vec2(30., 28.)) + bump(p.xy, vec2(395., 350.), vec2(30., 28.)); p.y -= ck * s * 6.; p.z += ck * s * 9.;
  // lips and jaw: 0 closed, 1 the open smile of the photo, 2 wide open
  float mid = 397. - (p.x - 321.) * .045 + pow((p.x - 321.) / 52., 2.) * -5., w = exp(-pow((p.x - 321.) / 50., 4.));
  float dy = p.y - mid, up = w * step(dy, 0.) * smoothstep(-42., -8., dy);
  float jaw = max(uGap - 1., 0.), inside = smoothstep(50. - uPout * 14., 34. - uPout * 14., abs(p.x - 321.));     // the lips part only between the corners; the cheeks just stretch
  float jw = mix(smoothstep(-26., 74., dy), step(9.5, dy), inside) * exp(-pow((p.x - 321.) / 104., 4.)) * smoothstep(545., 484., p.y);
  p.y += jw * jaw * 24.; p.z -= jw * jaw * 9.; p.y -= up * jaw * 3.;
}`;

const NOISE = /* glsl */`
float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }`;

export async function makeFace() {
  const img = new Image(); img.src = faceUrl; await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H).data;
  /* smooth read of one channel at a photo pixel */
  const read = (x, y, ch) => { const u = Math.max(0, Math.min(W - 1.001, x * W / 640 - .5)), v = Math.max(0, Math.min(H - 1.001, y * H / 800 - .5)), i = u | 0, j = v | 0, fx = u - i, fy = v - j, k = (a, b) => d[((j + b) * W + i + a) * 4 + ch];
    return ((k(0, 0) * (1 - fx) + k(1, 0) * fx) * (1 - fy) + (k(0, 1) * (1 - fx) + k(1, 1) * fx) * fy) / 255; };
  const depth = (x, y) => read(x, y, 1) * 270 - 200;

  /* the photo is an open smile. For closed lips, each digit reads the photo from where that bit of lip came from:
     the upper lip comes down, the lower lip comes up, and they meet in one soft line that lifts at the corners */
  const curve = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c2, e] = pts[i], t = (x - a) / (c2 - a); return b + (e - b) * t; } return pts[pts.length - 1][1]; };
  const UP = [[275, 397.9], [280, 394], [287, 391], [296, 388.4], [307, 387.2], [321, 386.6], [335, 385.4], [347, 384.9], [356, 386.2], [364, 388.6], [369.5, 392]];
  const LOW = [[275, 397.9], [282, 403.4], [289, 406.4], [298, 408.4], [309, 409.4], [322, 409.4], [335, 408.2], [346, 405.8], [356, 402.4], [363, 398.6], [369.5, 392]];
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const closed = (x, y) => { if (y < 355 || y > 485 || x < 240 || x > 405) return read(x, y, 0);
    const sx = 321 + (x - 321) * (1 + .07 * Math.exp(-(((x - 321) / 60) ** 4)) * Math.exp(-(((y - 398) / 34) ** 2))), u = curve(UP, sx), l = curve(LOW, sx), seam = u + (l - u) * .52, near = ease((58 - Math.abs(sx - 321)) / 12);
    const sy = y < seam ? y + (u - 1.2 - seam) * ease((y - 358) / (seam - 358)) : y + (l + 1.2 - seam) * ease((482 - y) / (482 - seam));
    const inner = ease((54 - Math.abs(sx - 322)) / 14), line = Math.exp(-(((y - seam) / 1.9) ** 2)) * inner;
    return read(sx, sy, 0) * (1 - .62 * line * near); };

  /* digits: a loose brick grid, even and fine over the whole head, coarser on the jacket */
  const pos = [], nor = [], info = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const put = (x, y, step) => { if (read(x, y, 2) < .55) return; const e = 3, nx = depth(x - e, y) - depth(x + e, y), ny = depth(x, y + e) - depth(x, y - e), l = Math.hypot(nx, ny, e * 2) || 1;
    pos.push(x, y, depth(x, y)); nor.push(nx / l, ny / l, e * 2 / l); info.push(read(x, y, 0), rnd(), step, closed(x, y)); };
  for (let y = 90, r = 0, s; y < 800; y += s * 1.24, r++) { s = y < 480 ? 2.4 : Math.min(4.4, 2.4 + (y - 480) * .014); for (let x = (r % 2) * s / 2; x < 640; x += s) put(x + (rnd() - .5) * .35, y + (rnd() - .5) * .35, s); }

  const atlas = document.createElement('canvas'); atlas.width = 128; atlas.height = 96; const a = atlas.getContext('2d');
  a.fillStyle = '#fff'; a.textAlign = 'center'; a.textBaseline = 'middle'; a.font = '800 92px "Atkinson Hyperlegible Next", "Atkinson Hyperlegible", system-ui, sans-serif'; a.fillText('0', 32, 52); a.fillText('1', 96, 52);
  const tex = new THREE.CanvasTexture(atlas); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;

  const m = {}; Object.entries(MOODS.neutral).forEach(([k, v]) => { m[k] = v; });       // the mood being shown, eased by whoever drives it
  const U = {
    uScan: { value: 0 }, uScanOn: { value: 0 }, uSmile: { value: 0 }, uGap: { value: 0 }, uPout: { value: 0 }, uLidL: { value: 1 }, uLidR: { value: 1 }, uBrowL: { value: 0 }, uBrowR: { value: 0 }, uFrown: { value: 0 }, uLook: { value: new THREE.Vector2() },
    uTime: { value: 0 }, uGather: { value: 1 }, uCrop: { value: 800 }, uPaper: { value: 0 }, uLight: { value: 1 }, uTouch: { value: 0 }, uAtlas: { value: tex }, uCenter: { value: new THREE.Vector2(...CENTER) },
    uLamp: { value: new THREE.Vector3(-3, 3, 6) }, uBack: { value: new THREE.Color('#0B0D12') }, uMask: { value: null }, uGrow: { value: 1 }, uTurn: { value: 1 },
  };
  const maskTex = new THREE.Texture(c); maskTex.flipY = false; maskTex.needsUpdate = true; U.uMask.value = maskTex;

  const geo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1.5); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('iNor', new THREE.InstancedBufferAttribute(new Float32Array(nor), 3)); geo.setAttribute('iInfo', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: /* glsl */`
    attribute vec3 iPos, iNor; attribute vec4 iInfo; uniform float uTime, uGather, uCrop, uPaper, uLight, uTouch, uGrow, uScan, uScanOn, uTurn; uniform vec3 uLamp; uniform vec2 uCenter;
    varying vec2 vUv; varying vec3 vCol; varying float vA; ${NOISE} ${MUSCLES}
    void main() {
      vec3 p = iPos; float seed = iInfo.y, keep = 1., lum = mix(iInfo.w, iInfo.x, smoothstep(seed * .6, seed * .6 + .3, uGap));   // lips part digit by digit
      muscles(p, lum, keep);
      vec3 o = vec3((p.x - uCenter.x) * ${S}, (uCenter.y - p.y) * ${S}, p.z * ${S}); vec3 world = (modelMatrix * vec4(o, 1.)).xyz, n = normalize(mat3(modelMatrix) * iNor);
      // the lamp: warm, close, follows the visitor. Two coloured rims keep the outline alive in the dark
      vec3 L = uLamp - world; float dist = length(L); L /= dist;
      vec3 soft = normalize(n * vec3(.6, .6, 1.));                                    // a big soft lamp: the relief only leans the light, the photo does the modelling
      float key = (pow(max(dot(soft, L) * .72 + .28, 0.), 1.5)) * 12. / (3. + dist * dist * .3);
      vec3 V = normalize(cameraPosition - world); float rim = pow(1. - max(dot(n, V), 0.), 2.2) * smoothstep(58., 100., abs(iPos.x - 320.));   // only along the outline, never on the nose
      float tone = pow(lum, 2.1), skin = .035 + tone;
      vec3 warm = mix(vec3(1., .36, .15), vec3(1., .5, .25), smoothstep(.02, .3, tone)); warm = mix(warm, vec3(1., .68, .44), smoothstep(.3, .8, tone)); warm = mix(warm, vec3(1., .9, .78), smoothstep(.8, 1., tone)); warm = mix(warm, vec3(.8, .86, 1.), smoothstep(495., 540., iPos.y));   // skin, then cool cloth
      float body = 1. - .7 * smoothstep(480., 570., iPos.y) - .16 * smoothstep(600., 680., iPos.y), hair = smoothstep(235., 190., iPos.y) * (1. - smoothstep(.1, .3, lum));
      vec3 col = warm * tone * (key * 3.9 + .3) * body * uLight + rim * uLight * body * (vec3(.22, .4, 1.) * smoothstep(.35, .95, -n.x) * 1.5 + vec3(1., .4, .14) * smoothstep(.5, 1., n.x) * 1.3) * (.3 + skin);
      col += vec3(.02, .024, .036) * uLight + hair * vec3(.06, .07, .1) * uLight;  // black hair keeps a faint glow, the beard and brows stay deep
      col = col / (1. + max(max(col.r, col.g), col.b) * .64);   // highlights roll off softly and stay skin coloured
      // thinking: a thin slice of light passes through the head in depth, from the nose back to the ears, tracing its real shape
      float slice = (iPos.z - mix(75., -150., uScan)) / 7., glow = exp(-slice * slice) * uScanOn * (1. - smoothstep(470., 560., iPos.y)); col += glow * vec3(.42, .6, 1.) * (.16 + lum * .75) * uLight; o.z += glow * .05;
      float bright = clamp(dot(col, vec3(.35, .45, .2)), 0., 1.3);
      // near the lamp digits change more often, and lift a little when touched
      vec2 lamp2 = uLamp.xy - world.xy; float near = exp(-dot(lamp2, lamp2) * .55);
      float digit = step(.5, hash(seed * 77. + floor(uTime * (.25 + seed * .5 + near * 5.) + seed * 9. + glow * 3.)));
      o.z += near * uTouch * (.25 + seed * .5);
      // gathering: every digit has its own flight path in from the dark
      float t = clamp(uGather * 1.7 - seed * .7, 0., 1.); t = t * t * (3. - 2. * t); float away = 1. - t, ang = seed * 40. + away * 2.4;
      o.xy += vec2(cos(ang), sin(ang)) * away * (2. + seed * 7.); o.z += away * (hash(seed * 3.) * 9. - 2.); o.y -= away * away * 2.;
      float edge = smoothstep(uCrop, uCrop - 90. - seed * 60., iPos.y);
      float onPaper = clamp(1.2 - lum * 1.32 - (key - .9) * .12, .0, 1.);
      float size = iInfo.z * ${S} * mix(mix(.92, 1.34, clamp(bright * 1.2, 0., 1.)), .34 + onPaper * 1.4, uPaper) * keep * edge * smoothstep(0., .25, t + .15) * uGrow;
      vec4 mv = modelViewMatrix * vec4(o, 1.); mv.xy += position.xy * size * length(modelMatrix[0].xyz); mv.z += .03; gl_Position = projectionMatrix * mv;
      vUv = vec2(uv.x * .5 + digit * .5, uv.y); vCol = mix(col, vec3(.09, .1, .125), uPaper); vA = mix(clamp(.3 * uLight + bright * 1.5, 0., 1.), smoothstep(.04, .5, onPaper), uPaper) * keep * step(.01, edge) * t * mix(.8, 1., digit);
      vA *= smoothstep(.68, 1., uTurn * 1.75 - clamp((iPos.y - 110.) / 380., 0., 1.) * .55 - seed * .2);   // each digit shows once hers has landed on it
    }`, fragmentShader: /* glsl */`
    uniform sampler2D uAtlas; varying vec2 vUv; varying vec3 vCol; varying float vA;
    void main() { float a = texture2D(uAtlas, vUv).a * vA; if (a < .04) discard; gl_FragColor = vec4(vCol, a);
    #include <colorspace_fragment>
    }` });
  const digits = new THREE.Mesh(geo, mat); digits.frustumCulled = false; digits.renderOrder = 3;

  /* the solid head behind the digits, almost the colour of the backdrop: it hides what stands behind him */
  const nx = 128, ny = 160, sp = [], suv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i / nx * 640, y = j / ny * 800; const z = depth(x, y), steep = Math.hypot(depth(x + 4, y) - depth(x - 4, y), depth(x, y + 4) - depth(x, y - 4)); sp.push(x, y, Math.max(z, -260) - 6 - Math.min(y > 455 ? 60 : 9, steep * (y > 455 ? 1.6 : .5)) - (y > 455 ? Math.min(14, (y - 455) * .4) : 0)); suv.push(i / nx, j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2)); sg.setIndex(idx);
  const head = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, vertexShader: /* glsl */`
    uniform vec2 uCenter; varying vec2 vUv; varying float vY; ${MUSCLES}
    void main() { vec3 p = position; float l = 0., k = 1.; vY = p.y; muscles(p, l, k); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4((p.x - uCenter.x) * ${S}, (uCenter.y - p.y) * ${S}, p.z * ${S}, 1.); }`, fragmentShader: /* glsl */`
    uniform sampler2D uMask; uniform vec3 uBack; uniform float uGather, uCrop, uTurn; varying vec2 vUv; varying float vY; ${NOISE}
    void main() { if (texture2D(uMask, vUv).b < .5 || vY > min(uCrop - 60., 492.)) discard; if (hash(floor(vUv.x * 160.) + floor(vUv.y * 200.) * 7.13) > min((uGather - .82) * 6., (uTurn - .55) * 5.)) discard; gl_FragColor = vec4(uBack, 1.);
    #include <colorspace_fragment>
    }` })); head.frustumCulled = false; head.renderOrder = 2;

  const group = new THREE.Group(); group.add(head, digits);
  return { group, U, mood: m, count: info.length / 4, spots: pos,
    sync(lookX, lookY) { U.uSmile.value = m.smile; U.uGap.value = Math.max(0, m.gap); U.uPout.value = m.pout; U.uLidL.value = m.lidL; U.uLidR.value = m.lidR; U.uBrowL.value = m.browL; U.uBrowR.value = m.browR; U.uFrown.value = m.frown;
      U.uLook.value.set(Math.max(-1.1, Math.min(1.1, lookX + m.lookX)), Math.max(-1, Math.min(1, lookY + m.lookY))); } };
}
