/* The AI on the front page: a friendly face made of zeros and ones, with a little silk of digits moving behind it.
   She is not a real person. The portrait behind her was generated for this site, and ai.webp holds what the page needs from it: brightness,
   depth, outline and the red of the lips, as four grey pictures in one. About 30,000 digits sit on that relief. Eyes, lids, brows and lips move; the lips only while her voice is really heard.
   Distances are picture pixels, y pointing down, the same as in face.js, so the digits can turn into Vamsi's face. */
import * as THREE from 'three';
import faceUrl from './ai.webp';

const S = .0108, CENTER = [320, 372];      // picture pixel -> scene unit; middle

export const MOODS = {     // friendly by default: every other look is a small step away from this one
  neutral: { lid: 0, brow: 0, glow: .8, lookX: 0, lookY: 0, nod: 0, tilt: 0 },
  asleep: { lid: 1, glow: .3, nod: .06 },
  notice: { lid: -.12, brow: .5, glow: 1, nod: -.02 },
  warm: { lid: .16, brow: .2, glow: 1, nod: .025, tilt: .035 },
  consider: { lid: .1, brow: .35, glow: 1, lookX: .5, lookY: -.55, tilt: -.045 },
};
Object.keys(MOODS).forEach(k => { MOODS[k] = { ...MOODS.neutral, ...MOODS[k] }; });

const HASH = /* glsl */`
float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }`;

/* the moving parts, shared by the digits and by the solid head behind them */
const MOVE = /* glsl */`
uniform float uLid, uBrow; uniform vec2 uLook, uMouth;
float bump(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
void eye(inout vec3 p, inout float lum, vec2 c) {
  vec2 d = p.xy - c; float across = exp(-pow(d.x / 20., 4.)); vec2 g = d - uLook * vec2(5., 3.); p.xy += uLook * vec2(5., 3.) * exp(-dot(g, g) / 120.) * step(abs(d.y), 9.);
  float shut = clamp(uLid, 0., 1.), hole = across * smoothstep(8.5, 5., abs(d.y));
  lum = mix(lum, .62, hole * smoothstep(.25, .9, shut)); lum = mix(lum, .06, across * shut * smoothstep(2.8, .8, abs(d.y - 5. + d.x * d.x * .009)));
  float upper = across * smoothstep(-19., -5., d.y) * smoothstep(5., 0., d.y); p.y += upper * uLid * 7.; p.z += hole * shut * 3.;
  float b = bump(p.xy, c + vec2(0., -26.), vec2(40., 14.)); p.y -= b * uBrow * 7.;
}
void move(inout vec3 p, inout float lum) {
  eye(p, lum, vec2(267., 300.)); eye(p, lum, vec2(373., 300.));
  // speaking: the smile relaxes, the lips part in the middle, the lower one and the chin drop a little
  float x = p.x - 320., line = 408. - x * x * .0061, d = p.y - line, w = 40. - uMouth.y * 13., q = clamp(1. - x * x / (w * w), 0., 1.), across = q * q * (3. - 2. * q), around = exp(-d * d / 500.) * exp(-pow(x / 72., 4.));
  float gap = across * uMouth.x * exp(-d * d / 7.); lum = mix(lum, .1, gap * .85);
  p.y += uMouth.x * mix(-across * 1.5 * exp(min(d, 0.) / 8.), across * 6.5 * exp(-max(d, 0.) / 20.) + 4. * exp(-pow(x / 95., 4.)) * smoothstep(0., 48., d), smoothstep(-2.6, 2.6, d));
  p.y += min(1., uMouth.x * 1.6) * x * x * .0021 * around; p.x -= x * (uMouth.x * .05 + uMouth.y * .12) * around;
}`;

export async function makeAI() {
  const img = new Image(); img.src = faceUrl; await img.decode();
  const W = img.naturalWidth / 2, H = img.naturalHeight / 2, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W * 2, H * 2).data;
  /* smooth read of one of the four pictures at a stage pixel: 0 brightness, 1 depth, 2 outline, 3 red */
  const read = (x, y, n) => { const u = Math.max(0, Math.min(W - 1.001, x * W / 640 - .5)), v = Math.max(0, Math.min(H - 1.001, y * H / 800 - .5)), i = u | 0, j = v | 0, fx = u - i, fy = v - j, ox = n % 2 * W, oy = (n >> 1) * H, k = (a, b) => d[((j + b + oy) * W * 2 + i + a + ox) * 4];
    return ((k(0, 0) * (1 - fx) + k(1, 0) * fx) * (1 - fy) + (k(0, 1) * (1 - fx) + k(1, 1) * fx) * fy) / 255; };
  const depth = (x, y) => read(x, y, 1) * 270 - 200;

  /* digits: a loose brick grid over the head */
  const pos = [], nor = [], info = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const put = (x, y, step) => { if (read(x, y, 2) < .6) return; const e = 3, nx = depth(x - e, y) - depth(x + e, y), ny = depth(x, y + e) - depth(x, y - e), l = Math.hypot(nx, ny, e * 2) || 1; pos.push(x, y, depth(x, y)); nor.push(nx / l, ny / l, e * 2 / l); info.push(read(x, y, 0), rnd(), step, read(x, y, 3)); };
  for (let y = 100, r = 0, s = 2.1; y < 486; y += s * 1.24, r++) { for (let x = (r % 2) * s / 2; x < 640; x += s) put(x + (rnd() - .5) * .25, y + (rnd() - .5) * .25, s); }
  const n = info.length / 4, to = new Float32Array(pos);

  const atlas = document.createElement('canvas'); atlas.width = 128; atlas.height = 96; const a = atlas.getContext('2d');
  a.fillStyle = '#fff'; a.textAlign = 'center'; a.textBaseline = 'middle'; a.font = '800 92px "Atkinson Hyperlegible Next", "Atkinson Hyperlegible", system-ui, sans-serif'; a.fillText('0', 32, 52); a.fillText('1', 96, 52);
  const tex = new THREE.CanvasTexture(atlas); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;

  const m = { ...MOODS.neutral };       // the mood being shown, eased by whoever drives it
  const U = {
    uTime: { value: 0 }, uGather: { value: 1 }, uLight: { value: 1 }, uGlow: { value: .8 }, uPaper: { value: 0 }, uLid: { value: 1 }, uBrow: { value: 0 }, uTalk: { value: 0 }, uTouch: { value: 0 }, uTurn: { value: 0 }, uMouth: { value: new THREE.Vector2() }, uAtlas: { value: tex },
    uScan: { value: 0 }, uScanOn: { value: 0 }, uLook: { value: new THREE.Vector2() }, uLamp: { value: new THREE.Vector3(-3, 3, 6) }, uBack: { value: new THREE.Color('#0B0D12') }, uShape: { value: null }, uCenter: { value: new THREE.Vector2(...CENTER) },
  };
  const shape = new THREE.Texture(img); shape.flipY = false; shape.needsUpdate = true; U.uShape.value = shape;

  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1.5); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('iNor', new THREE.InstancedBufferAttribute(new Float32Array(nor), 3)); geo.setAttribute('iInfo', new THREE.InstancedBufferAttribute(new Float32Array(info), 4)); const goal = new THREE.InstancedBufferAttribute(to, 3); geo.setAttribute('iTo', goal);
  const digits = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: /* glsl */`
    attribute vec3 iPos, iNor, iTo; attribute vec4 iInfo; uniform float uTime, uGather, uLight, uGlow, uPaper, uTalk, uTouch, uTurn, uScan, uScanOn; uniform vec3 uLamp; uniform vec2 uCenter;
    varying vec2 vUv; varying vec3 vCol; varying float vA; ${HASH} ${MOVE}
    void main() {
      vec3 p = iPos; float lum = iInfo.x, seed = iInfo.y, red = iInfo.w; move(p, lum);
      vec3 o = vec3((p.x - uCenter.x) * ${S}, (uCenter.y - p.y) * ${S}, p.z * ${S}); vec3 world = (modelMatrix * vec4(o, 1.)).xyz, N = normalize(mat3(modelMatrix) * iNor), V = normalize(cameraPosition - world);
      // one big soft light that leans toward the visitor. The portrait does the modelling; a blue edge on one side and a pink one on the other lift her out of the dark
      vec3 L = normalize(vec3(uLamp.xy * vec2(.55, .35) + vec2(0., .4), 4.)); float key = .8 + .3 * pow(max(dot(normalize(N * vec3(.7, .7, 1.)), L), 0.), 1.4), rim = pow(1. - max(dot(N, V), 0.), 2.);
      float tone = pow(lum, 1.2) * 1.06;
      vec3 col = mix(vec3(.1, .15, .5), vec3(.5, .6, 1.), smoothstep(.0, .3, tone)); col = mix(col, vec3(.8, .82, 1.), smoothstep(.25, .6, tone)); col = mix(col, vec3(1., .93, .94), smoothstep(.55, .95, tone));
      col *= (.05 + tone * 1.25) * key; float lip = smoothstep(.22, .6, red) * smoothstep(372., 384., iPos.y) * (1. - smoothstep(436., 446., iPos.y)); col = mix(col, col * vec3(1.22, .84, .9), lip);   // bare lips: the colour of the skin, a touch warmer
      col += rim * (vec3(.16, .36, 1.) * smoothstep(.1, -.8, N.x) + vec3(1., .34, .66) * smoothstep(-.1, .8, N.x)) * (.25 + lum) * .85;
      vec2 e = vec2(abs(iPos.x - 320.) - 53., iPos.y - 300.); float iris = smoothstep(9., 6., length(e)) * smoothstep(.08, .3, lum) * (1. - clamp(uLid, 0., 1.)); col += iris * vec3(.1, .42, 1.) * uGlow * .55;       // a hint of light in the eyes: she is an AI
      // speaking: soft rings of light travel out from the mouth. Thinking: a thin slice of light passes through the head in depth
      float far = length((iPos.xy - vec2(320., 408.)) * vec2(1., 1.2)), ring = pow(.5 + .5 * sin(far * .05 - uTime * 3.4), 3.) * exp(-far * .008); col += uTalk * ring * vec3(.4, .6, 1.) * .3 * lum;
      float slice = (iPos.z - mix(60., -110., uScan)) / 6., scan = exp(-slice * slice) * uScanOn; col += scan * vec3(.35, .6, 1.) * (.2 + lum * .7); o.z += scan * .05;
      col *= uLight; col = col / (1. + max(max(col.r, col.g), col.b) * .3); float bright = clamp(dot(col, vec3(.35, .45, .2)), 0., 1.2);
      vec2 near2 = uLamp.xy - world.xy; float near = exp(-dot(near2, near2) * .55), digit = step(.5, hash(seed * 77. + floor(uTime * (.2 + seed * .4 + near * 4.) + seed * 9. + scan * 3.))); o.z += near * uTouch * (.25 + seed * .5);
      // gathering: every digit has its own flight path in from the dark
      float t = clamp(uGather * 1.7 - seed * .7, 0., 1.); t = t * t * (3. - 2. * t); float away = 1. - t, ang = seed * 40. + away * 2.4; o.xy += vec2(cos(ang), sin(ang)) * away * (2. + seed * 7.); o.z += away * (hash(seed * 3.) * 9. - 2.); o.y -= away * away * 2.;
      // turning into Vamsi: from the forehead down, each digit swings out and lands on his face
      float k = clamp((uTurn * 1.75 - clamp((iPos.y - 110.) / 380., 0., 1.) * .55 - seed * .2), 0., 1.), f = k * k * (3. - 2. * k), arc = sin(f * 3.14159); vec3 goal = vec3((iTo.x - uCenter.x) * ${S}, (uCenter.y - iTo.y) * ${S}, iTo.z * ${S});
      o = mix(o, goal, f); o.xy += vec2(cos(seed * 30.), sin(seed * 30.)) * arc * (.15 + seed * .5); o.z += arc * (.4 + seed * 1.4); col = mix(col, col * .6 + vec3(.2, .26, .4), arc);
      float onPaper = clamp(1.15 - lum * 1.2, 0., 1.);
      float size = iInfo.z * ${S} * mix(mix(.86, 1.3, clamp(bright * 1.15, 0., 1.)), .34 + onPaper * 1.4, uPaper) * (1. - smoothstep(.93, 1., k)) * smoothstep(0., .25, t + .15);
      vec4 mv = modelViewMatrix * vec4(o, 1.); mv.xy += position.xy * size * length(modelMatrix[0].xyz); mv.z += .03; gl_Position = projectionMatrix * mv;
      vUv = vec2(uv.x * .5 + digit * .5, uv.y); vCol = mix(col, vec3(.09, .1, .125), uPaper); vA = mix(clamp(.2 * uLight + bright * 1.8, 0., 1.), smoothstep(.04, .5, onPaper), uPaper) * t * mix(.85, 1., digit);
    }`, fragmentShader: /* glsl */`
    uniform sampler2D uAtlas; varying vec2 vUv; varying vec3 vCol; varying float vA;
    void main() { float a = texture2D(uAtlas, vUv).a * vA; if (a < .03) discard; gl_FragColor = vec4(vCol, a);
    #include <colorspace_fragment>
    }` })); digits.frustumCulled = false; digits.renderOrder = 3;

  /* the solid head behind the digits, the colour of the backdrop: it hides what stands behind her */
  const nx = 128, ny = 128, sp = [], suv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i / nx * 640, y = j / ny * 640, steep = Math.hypot(depth(x + 4, y) - depth(x - 4, y), depth(x, y + 4) - depth(x, y - 4)); sp.push(x, y, depth(x, y) - 6 - Math.min(9, steep * .5)); suv.push(x / 1280, y / 1600 + .5); if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2)); sg.setIndex(idx);
  const solid = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, vertexShader: /* glsl */`
    uniform vec2 uCenter; varying vec2 vUv; varying float vY; ${MOVE}
    void main() { vec3 p = position; float l = 0.; vY = p.y; move(p, l); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4((p.x - uCenter.x) * ${S}, (uCenter.y - p.y) * ${S}, p.z * ${S}, 1.); }`, fragmentShader: /* glsl */`
    uniform sampler2D uShape; uniform vec3 uBack; uniform float uGather, uTurn; varying vec2 vUv; varying float vY; ${HASH}
    void main() { if (texture2D(uShape, vUv).g < .6 || vY > 486.) discard; if (hash(floor(vUv.x * 320.) + floor(vUv.y * 400.) * 7.13) > min((uGather - .82) * 6., (.62 - uTurn) * 5.)) discard; gl_FragColor = vec4(uBack, 1.);
    #include <colorspace_fragment>
    }` })); solid.frustumCulled = false; solid.renderOrder = 2;

  /* a small sheet of silk behind her, woven from the same digits: slow folds, thin light, and only about half of it showing at a time */
  const thread = [], NX = 132, NY = 34; for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) thread.push((c + (r % 2) * .5) / NX * 2 - 1, r / (NY - 1) * 2 - 1, rnd());
  const sheet = new THREE.InstancedBufferGeometry(); sheet.index = q.index; sheet.setAttribute('position', q.attributes.position); sheet.setAttribute('uv', q.attributes.uv); sheet.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(thread), 3));
  const silk = new THREE.Mesh(sheet, new THREE.ShaderMaterial({ uniforms: { ...U, uFade: { value: 1 }, uWide: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: /* glsl */`
    attribute vec3 iAt; uniform float uTime, uFade, uLight, uWide; varying vec2 vUv; varying vec4 vC; ${HASH}
    float fold(vec2 p) { float t = uTime * .22; return sin(p.x * 3.1 + p.y * 1.4 + t) * .5 + sin(p.x * 5.7 - p.y * 2.3 - t * 1.3) * .24 + sin(p.x * 1.3 + p.y * 3.4 + t * .7) * .3; }
    void main() { vec2 p = iAt.xy; float h = fold(p), slope = (fold(p + vec2(.03, 0.)) - h) / .03;
      vec3 o = vec3(p.x * 5.4 * uWide, p.y * (1.15 + .3 * sin(p.x * 2.2 + uTime * .15)) + sin(p.x * 2.4 + uTime * .18) * .5 - .1, -2.2 + h * .7);
      float sheen = pow(.5 + .5 * sin(slope * 1.1 + 1.2), 3.), patches = smoothstep(-.12, .3, sin(p.x * 4.3 + p.y * 2.1 + uTime * .13) * .5 + sin(p.x * 2.1 - p.y * 4.7 - uTime * .1 + 2.) * .5 + (iAt.z - .5) * .7), hem = smoothstep(1., .45, abs(p.x)) * smoothstep(1., .5, abs(p.y));
      float one = step(.5, hash(iAt.z * 91. + floor(uTime * (.1 + iAt.z * .3) + iAt.z * 9.)));
      vec4 mv = modelViewMatrix * vec4(o, 1.); mv.xy += position.xy * .088 * (.8 + sheen * .35) * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * mv; vUv = vec2(uv.x * .5 + one * .5, uv.y);
      vC = vec4(mix(vec3(.36, .5, 1.), vec3(1., .62, .82), smoothstep(-.5, .7, p.x + h * .3)), (.06 + .4 * sheen) * patches * hem * uFade * uLight); }`, fragmentShader: /* glsl */`
    uniform sampler2D uAtlas; varying vec2 vUv; varying vec4 vC; void main() { float a = texture2D(uAtlas, vUv).a * vC.a; if (a < .006) discard; gl_FragColor = vec4(vC.rgb, a);
    #include <colorspace_fragment>
    }` })); silk.frustumCulled = false; silk.renderOrder = 1;

  const group = new THREE.Group(); group.add(solid, digits);
  return { group, silk, U, mood: m, count: n,
    /* where the points land when they become somebody: both faces are walked from the top down, so no digit has to cross the head */
    aim(spots) { const far = spots.length / 3, rank = (arr, len) => Array.from({ length: len }, (_, i) => i).sort((i, j) => (Math.round(arr[i * 3 + 1] / 9) - Math.round(arr[j * 3 + 1] / 9)) || arr[i * 3] - arr[j * 3]); const from = rank(pos, n), dest = rank(spots, far); from.forEach((i, k) => { const j = dest[Math.floor(k * far / n)] * 3; to[i * 3] = spots[j]; to[i * 3 + 1] = spots[j + 1]; to[i * 3 + 2] = spots[j + 2]; }); goal.needsUpdate = true; },
    sync(lookX, lookY, blink = 0, talk = 0, mouth = null) { if (mouth) U.uMouth.value.set(mouth.open, mouth.round); U.uLid.value = Math.max(m.lid, blink); U.uBrow.value = m.brow; U.uGlow.value = m.glow; U.uTalk.value = talk; U.uLook.value.set(Math.max(-1.1, Math.min(1.1, lookX + m.lookX)), Math.max(-1, Math.min(1, lookY + m.lookY))); } };
}
