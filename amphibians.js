/* The second room of the walk-around: amphibians. Wave 1 is the way in and the empty room.
   Loaded only for ?try=amphibians, a parent's look that saves nothing. index.html hands over its tools in `c`;
   this file never touches a saved game.

   Emmie's Rendezvous doors slide open on an airlock. The far doors stay dark until the near ones have closed behind
   her, so the two rooms are never drawn together: from then on everything here lives in a scene of its own.
   All light is painted into the colours, once for day and once for night, so no lamp is ever computed. */
import { homes as makeHomes, HIGH } from './amphibian-homes.js?v=32';
import { folk as makeFolk } from './amphibian-folk.js?v=33';
import { kinds as makeKinds } from './amphibian-kinds.js?v=32';
import { life as makeLife } from './amphibian-life.js?v=35';
import { care as makeCare } from './amphibian-care.js?v=47';
import { signs as makeSigns } from './amphibian-signs.js?v=32';
import { night as makeNight } from './amphibian-night.js?v=32';
import { tadpoles as makeTadpoles } from './amphibian-tadpoles.js?v=32';
import { guests as makeGuests, PLACE as GP } from './amphibian-guests.js?v=35';
export function start(c) {
  const { THREE, FL, TOUR, player, tex, leaf: LEAF } = c, V = (x, y, z) => new THREE.Vector3(x, y, z), C = v => new THREE.Color(v), { clamp, smoothstep: S, lerp } = THREE.MathUtils;
  const stage = new THREE.Scene(), lock = new THREE.Group(), room = new THREE.Group(); stage.background = C('#0a0f0e'); stage.add(room); const far = new THREE.Group(); c.scene.add(lock, far); room.visible = false;

  /* Sizes in metres. y counts from the floor. The room is as large as the first one. */
  const Z1 = -7.3, Z2 = -10.9, W1 = 1.78, H1 = 2.8;                               // airlock: outer and inner end, half width, height
  const X = 9, ZS = -11.2, ZN = -25.2, H = 4.9, ZC = (ZS + ZN) / 2;               // room: half width, south and north wall, ceiling, middle
  const A = 3.77, B = 2.28, RIM = 0.5, WET = 0.37;                                 // stream: half length and width of the water, height of the rim and of the water
  const LIGHTWELL = { x: 4.8, z: 3.7, up: 0.6 }, SILL = 0.62, TOP = 2.92;
  const SWITCH = V(1.98, 1.42, ZS - 0.03);
  const HOMES = [                                                                 // side, middle along its wall, name, colours of the empty home: back wall low and high, ground
    ['w', ZC + (c.west ? 5 : 4.6), 'Western Lesser Siren', '#5d6b3a', '#a9bd86', '#6d5b3e', 'sand'], ['w', ZC - (c.west ? 0.3 : 0), 'Eastern Hellbender', '#4d7078', '#a9ccd0', '#a39a86', 'pebble'], ['w', ZC - 4.6, 'Lake Titicaca Frog', '#2f7f96', '#a4dbe2', '#cbbfa2', 'pebble'],
    ['n', -6.6, 'Andean Marsupial Frog', '#6f9468', '#c9dfe4', '#7d6a45', 'sand'], ['n', -2.2, 'Spurrell’s Leaf Frog', '#2f7a45', '#a8d38c', '#5d4a30', 'litter'], ['n', 2.2, 'Kiki Poison Dart Frog', '#3c7540', '#b5d698', '#4f5f34', 'litter'], ['n', 6.6, 'Rio Pescado Stubfoot Toad', '#5c8a78', '#c4dccb', '#8f8b7d', 'pebble'],
    ['e', ZC - 4.6, 'Mountain Chicken', '#42783f', '#bcd68f', '#6b5134', 'litter'], ['e', ZC, 'Puerto Rican Crested Toad', '#b9a882', '#e9ddbb', '#cdbd98', 'rock'], ['e', ZC + 4.6, 'Green Toad', '#c79f68', '#d7e4e6', '#dcbd8a', 'sand']].map(([side, at, name, low, high, ground, kind]) => ({ side, at, name, high, w: 3.5 }));
  const GARDEN = [-5.45], GW = 5, GLOW = 0.38, GTOP = 2.92;                        // the window on the garden, left of the way in
  const NOOK = { a: 2.5, b: 5.9, top: 2.62, deep: 0.8, stand: x => c.camera.aspect < 1 ? { x: (x ?? 5) > 4.22 ? 5.02 : 3.26, z: ZS - 1.62, yaw: Math.PI, pitch: -0.2 } : { x: 4.2, z: ZS - 1.4, yaw: Math.PI, pitch: -0.23 } };   // the keeper's corner, right of the way in: everything within one glance, clear of the doors

  /* Paint: colour by day plus colour by night, each turned up or down as a whole */
  const day = { value: 1 }, moon = { value: C('#000') }, lamp = { value: C('#fff') }, wash = { value: C('#000') }, time = { value: 0 };
  function paint(map, a, b, o = {}, fx = null) {
    const m = new THREE.MeshBasicMaterial({ map, vertexColors: true, fog: false, ...o });
    m.onBeforeCompile = s => { s.uniforms.uA = a; s.uniforms.uB = b; const T = typeof a.value === 'number' ? 'float' : 'vec3';
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 night; uniform ${T} uA; uniform vec3 uB;`).replace('#include <color_vertex>', 'vColor.rgb = color * uA + night * uB;' + (fx ? ' vP = position;' : ''));
      if (fx) { Object.assign(s.uniforms, { uT: time, uD: day, uRip: { value: tex.ripple } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (fx.bend || '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uT, uD; uniform sampler2D uRip;').replace('#include <opaque_fragment>', (fx.light || '') + '\n#include <opaque_fragment>'); } };
    m.customProgramCacheKey = () => 'paint' + typeof a.value + (fx?.name || ''); return m;
  }
  /* Two small textures of its own: a fine, nearly white grain for walls and carpet, and soft clouds for the fog */
  const own = (size, f) => { const k = document.createElement('canvas'); k.width = k.height = size; f(k.getContext('2d')); return k; };
  const fine = c.toTexture(own(256, g => { g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 256, 256); c.veil(g, 'grain', '#8d8780', 0.2, 1); c.veil(g, 'cloud', '#ffffff', 0.35, 1); }), true), tuft = c.toTexture(own(256, g => { g.fillStyle = '#ebe6e4'; g.fillRect(0, 0, 256, 256); c.veil(g, 'grain', '#6f6462', 0.5, 2); c.veil(g, 'grain', '#ffffff', 0.4, 1); }), true), clouds = c.toTexture(own(256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); c.veil(g, 'cloud', '#ffffff', 1, 1); }), false);
  /* Polished terrazzo: one-metre slabs, four of them painted, each with its own scatter of chips and a fine brass strip between */
  const slabs = c.toTexture(own(1024, g => {
    const R = (() => { let q = 77; return () => (q = (q * 48271) % 2147483647) / 2147483647; })(), chips = ['#e9dcd2', '#f3ebe0', '#c9b2b2', '#7c666e', '#5d4a53', '#b98f8f', '#d8c3a6', '#8f7f86', '#fffaf2'];
    for (let i = 0; i < 4; i++) { const x = i % 2 * 512, y = (i >> 1) * 512; g.save(); g.beginPath(); g.rect(x, y, 512, 512); g.clip(); g.fillStyle = ['#a18b90', '#a68f93', '#9d878d', '#a48d8f'][i]; g.fillRect(x, y, 512, 512);
      for (const [n, lo, hi, a] of [[2600, 0.6, 1.6, 0.6], [620, 1.6, 3.4, 0.8], [170, 3.4, 6.5, 0.9], [34, 6.5, 11, 0.92]]) for (let k = 0; k < n; k++) { const p = x + R() * 512, q = y + R() * 512, w = lo + (hi - lo) * R(), t = R() * 6.28, m = 4 + (R() * 3 | 0); g.globalAlpha = a; g.fillStyle = chips[R() * chips.length | 0]; g.beginPath(); for (let j = 0; j < m; j++) { const e = t + (j + R() * 0.5) / m * 6.28, l = w * (0.7 + R() * 0.5); g.lineTo(p + Math.cos(e) * l, q + Math.sin(e) * l * 0.8); } g.fill(); }
      g.globalAlpha = 1; g.restore(); }
    for (const v of [0, 512, 1024]) for (const [w, k] of [[4.5, '#6d5a55'], [2.4, '#c8a873']]) { g.fillStyle = k; g.fillRect(v - w / 2, 0, w, 1024); g.fillRect(0, v - w / 2, 1024, w); } }), true);
  const SHINE = { name: 'shine', light: `{ vec3 v = normalize(vP - cameraPosition), R = vec3(v.x, -v.y, v.z); float f = .05 + .95 * pow(1. - R.y, 5.); vec2 q = vP.xz + R.xz / max(R.y, .04) * ${H.toFixed(2)} - vec2(0., ${ZC.toFixed(2)}); float soft = .5 + 2.2 * (1. - R.y); vec2 e = smoothstep(vec2(soft), vec2(-soft), abs(q) - vec2(${LIGHTWELL.x}, ${LIGHTWELL.z}));
      outgoingLight += (vec3(.86, .97, 1.05) * e.x * e.y * mix(.12, 1., uD) * f * 1.5${c.shine ? '' : ' + vec3(.5, .48, .44) * f * .5 * uD'}); }` };
  /* Under water: light nets drift over everything, and weeds sway */
  const NET = `{ vec2 q = vP.xz * .55 + vP.y * .3; float n = texture2D(uRip, q + uT * vec2(.021, .013)).x + texture2D(uRip, q * 1.7 - uT * vec2(.017, .024)).y - 1.; outgoingLight *= 1. + (pow(max(0., 1. - abs(n) * 5.), 3.) * .55 - .08) * mix(.35, 1., uD); }`, SWAY = 'transformed.xz += vec2(sin(uT * .9 + position.x * 3. + position.y * 2.2), cos(uT * .75 + position.z * 3. + position.y * 2.)) * .028;';
  const cloth = c.cloth, foliage = { ...cloth, side: THREE.DoubleSide, alphaTest: 0.28, alphaToCoverage: true };
  const kinds = { plain: [null], wall: [fine, 1.6], carpet: [tuft, 0.8], stone: [tex.stone, 1.6], wood: [tex.wood, 1.3], rock: [tex.rock, 1.1], sand: [tex.sand, 0.9], pebble: [tex.pebble, 0.9], litter: [tex.litter, 0.85], terrazzo: [slabs, 2, {}, SHINE], wetrock: [tex.rock, 1.1, {}, { name: 'net', light: NET }], wetpebble: [tex.pebble, 0.9, {}, { name: 'net', light: NET }], wetsand: [tex.sand, 0.9, {}, { name: 'net', light: NET }], frieze: [tex.frieze, 0], leaf: [null, 0, foliage], weed: [null, 0, foliage, { name: 'sway', bend: SWAY, light: NET }] };

  /* Shapes are collected by kind of surface, lit once, and joined, so a whole room is about a dozen things to draw */
  const heap = new Map();
  let bag = 'room', shade = [];
  const seen = V(0, 0, 0), nn = V(0, 0, 0), to = V(0, 0, 0);
  const blocked = (p, q) => { for (const [x0, x1, y0, y1, z0, z1] of shade) {     // does anything stand between a spot and a light?
    let a = 0.02, b = 0.98; for (const [o, d, l, h] of [[p.x, q.x - p.x, x0, x1], [p.y, q.y - p.y, y0, y1], [p.z, q.z - p.z, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < l || o > h) { a = 2; break; } continue; } let t = (l - o) / d, u = (h - o) / d; if (t > u) [t, u] = [u, t]; a = Math.max(a, t); b = Math.min(b, u); if (a > b) break; }
    if (a <= b) return true; } return false; };
  /** Adds a shape. tint: a colour, or (x, y, z, nx, ny, nz) → colour. o.sun: its own lamp instead of the room's. o.cast: shadows fall on it. */
  function add(kind, g, tint = '#ffffff', o = {}) {
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, col = new Float32Array(N * 3), dim = new Float32Array(N * 3), flat = typeof tint !== 'function' && C(tint), tile = kinds[kind][1], uv = tile && !o.uv ? new Float32Array(N * 2) : null, t = C('#fff');
    for (let i = 0; i < N; i++) {
      seen.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); if (flat) t.copy(flat); else t.set(tint(seen.x, seen.y, seen.z, nn.x, nn.y, nn.z)); const e = o.sun ? homeLight(o.sun) : o.even ? [o.even, o.even, o.even, ...(o.dusk || [0, 0, 0])] : bag === 'lock' ? lockLight() : roomLight(o.cast);
      for (let k = 0; k < 3; k++) { const v = [t.r, t.g, t.b][k] * (kind === 'wood' ? 2.3 : 1); col[i * 3 + k] = v * e[k]; dim[i * 3 + k] = v * e[3 + k]; }
      if (uv) { const x = Math.abs(nn.x), y = Math.abs(nn.y), z = Math.abs(nn.z); uv[i * 2] = (y > x && y > z || z >= x ? seen.x : seen.z) / tile; uv[i * 2 + 1] = (y > x && y > z ? seen.z - (kind === 'terrazzo' ? ZN : 0) : seen.y) / tile; }
      p.setY(i, seen.y + FL);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('night', new THREE.BufferAttribute(dim, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // Stones: each little face takes the grain from its own side, so that it is never stretched where a stone turns
    if (uv && /rock|moss/.test(kind) && g.index) { const q = g.toNonIndexed(), P = q.attributes.position.array, U = q.attributes.uv.array, a = V(0, 0, 0), b = V(0, 0, 0); g.dispose(); g = q; for (let i = 0, j = 0; i < P.length; i += 9, j += 6) { a.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]); b.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]); a.cross(b); const x = Math.abs(a.x), y = Math.abs(a.y) * 0.8, z = Math.abs(a.z); for (let v = 0; v < 3; v++) { const k = i + v * 3; U[j + v * 2] = (y > x && y > z || z >= x ? P[k] : P[k + 2]) / tile; U[j + v * 2 + 1] = (y > x && y > z ? P[k + 2] : P[k + 1]) / tile; } } }
    const key = `${bag}|${o.into || ''}|${kind}`; if (!heap.has(key)) heap.set(key, []); heap.get(key).push(g);
  }
  function join(list) {
    const n = list.reduce((s, g) => s + (g.index ? g.index.count : g.attributes.position.count), 0), out = new THREE.BufferGeometry();
    for (const [k, z] of [['position', 3], ['color', 3], ['night', 3], ['uv', 2]]) { const a = new Float32Array(n * z); let o = 0; for (const g of list) { const s = g.attributes[k]?.array, I = g.index?.array, m = I ? I.length : g.attributes.position.count; if (s) for (let i = 0; i < m; i++) { const j = (I ? I[i] : i) * z; for (let q = 0; q < z; q++) a[o + i * z + q] = s[j + q]; } o += m * z; } out.setAttribute(k, new THREE.BufferAttribute(a, z)); }
    for (const g of list) g.dispose(); out.computeBoundingSphere(); return out;
  }
  const mats = {};
  function flush(which, home) {
    for (const [key, list] of heap) { const [b, into, kind] = key.split('|'); if (b !== which) continue; heap.delete(key); const air = b === 'lock', m = mats[kind + b] ||= paint(kinds[kind][0], air ? lamp : day, air ? wash : moon, kinds[kind][2], kinds[kind][3]); if (!m.userData.key) { if (kind === 'terrazzo' && which === 'room') c.shine?.(m, { x0: -X, x1: X, z0: ZN, z1: ZS, floor: FL, h: H, isle: [-A * 0.85, A * 0.85, ZC - B * 0.85, ZC + B * 0.85], over: [0.1, 0.6], root: stage, k: 1.3 }); } const mesh = new THREE.Mesh(join(list), m); mesh.matrixAutoUpdate = false; (into ? parts[into] : home).add(mesh); }
  }
  const parts = {};
  /** Furniture for the keeper's corner, in the first room's wood: the grain runs the long way of every board. */
  const OAK = C('#ffe9cd').multiplyScalar(1.45), PINE = C('#f0cfae').multiplyScalar(1.35);
  function put(kind, g, tint, sun) {
    const o = sun ? { sun } : {}; if (kind === 'wood') { g.computeBoundingBox(); const s = g.boundingBox.getSize(V(0, 0, 0)).toArray(), l = s.indexOf(Math.max(...s)), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, t = kinds.wood[1]; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], m = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), f = m.indexOf(Math.max(...m)), u = [0, 1, 2].find(q => q !== l && q !== f); uv.setXY(i, a[u] / t, (f === l ? a[[0, 1, 2].find(q => q !== l && q !== u)] * 0.2 : a[l]) / t); } o.uv = true; }
    add(kind, g, tint === 'pine' ? PINE : tint === 'oak' ? OAK : tint, o);
  }

  /* The light of each place, worked out for one spot at a time: [red, green, blue by day, red, green, blue by night] */
  const SKY = []; for (const x of [-3, 0, 3]) for (const z of [-1.4, 1.4]) SKY.push(V(x, H + 0.5, ZC + z));
  const GLOBES = []; for (const x of [-6.4, 6.4]) for (const z of [-4.8, 0, 4.8]) GLOBES.push(V(x, 3.55, ZC + z));
  const PANES = HOMES.map(h => { const y = 1.8; return { p: h.side === 'n' ? V(h.at, y, ZN) : V(h.side === 'w' ? -X : X, y, h.at), n: h.side === 'n' ? V(0, 0, 1) : V(h.side === 'w' ? 1 : -1, 0, 0), c: C(h.high) }; });
  const YARDS = GARDEN.map(x => ({ p: V(x, 1.9, ZS + 0.2), n: V(0, 0, -1), c: C('#f4f3df') }));
  const facing = q => { to.copy(q).sub(seen); const l = to.length(); to.divideScalar(l); return [nn.dot(to), l]; };
  function roomLight(cast) {
    const e = [0, 0, 0, 0, 0, 0], amb = 0.4 + 0.02 * nn.y; let r = amb * 1.02, g = amb, b = amb * 0.96; if (nn.y < -0.5) { const q = 0.34 / (1 + 0.02 * ((seen.x) ** 2 + (seen.z - ZC) ** 2)); r += q * 1.03; g += q; b += q * 0.97; }
    let near = Math.min(X - Math.abs(seen.x), ZS - seen.z, seen.z - ZN), dip = 1 - 0.28 * Math.exp(-Math.max(0, seen.y) / 0.3) * (nn.y > 0.5 ? 0 : 1); if (nn.y > 0.5 && seen.y < 0.05) dip *= 1 - 0.4 * Math.exp(-Math.max(0, near) / 0.35);
    for (const q of SKY) { const [d, l] = facing(q), k = Math.max(0, d * 0.8 + 0.2) * Math.max(0.12, to.y) * 5.4 / (2.2 + l * l); if (k < 0.004) continue; const s = cast && blocked(seen, q) ? 0.12 : 1; r += k * s * 0.98; g += k * s; b += k * s * 1.03; e[3] += k * s * 0.42; e[4] += k * s * 0.62; e[5] += k * s; }
    for (const q of GLOBES) { const [d, l] = facing(q), k = Math.max(0, d * 0.7 + 0.3) * 1.35 / (1.2 + l * l); if (k < 0.004) continue; const s = cast && blocked(seen, q) ? 0.2 : 1; r += k * s * 1.06; g += k * s * 0.97; b += k * s * 0.8; }
    for (const q of YARDS) { const [d, l] = facing(q.p), k = Math.max(0, d * 0.8 + 0.2) * Math.max(0, -to.dot(q.n)) * 4.2 / (2.5 + l * l); r += k; g += k * 1.02; b += k * 0.94; e[3] += k * 0.1; e[4] += k * 0.15; e[5] += k * 0.24; }
    for (const q of PANES) { const [d, l] = facing(q.p), k = Math.max(0, d * 0.8 + 0.2) * Math.max(0, -to.dot(q.n)) / (1 + l * l); r += k * q.c.r * 1.2; g += k * q.c.g * 1.2; b += k * q.c.b * 1.2; e[3] += k * q.c.r * 1.5; e[4] += k * q.c.g * 1.7; e[5] += k * q.c.b * 1.9; }
    e[0] = r * dip; e[1] = g * dip; e[2] = b * dip; e[3] = (e[3] + 0.035) * dip; e[4] = (e[4] + 0.05) * dip; e[5] = (e[5] + 0.085) * dip; return e;
  }
  /** A lit window: bright under its own strip, softer in the corners, a little left on at night. */
  function homeLight(q) { const [d, l] = facing(q), k = 0.5 + 0.95 * Math.max(0, d * 0.7 + 0.3) / (0.6 + l * l * 0.4); return [k * 1.02, k, k * 0.95, k * 0.8, k * 0.95, k * 1.25]; }
  const TUBES = [V(-1.1, H1 - 0.12, -8.2), V(1.1, H1 - 0.12, -8.2), V(-1.1, H1 - 0.12, -10), V(1.1, H1 - 0.12, -10)], BEACONS = [V(0, 2.62, Z2 + 0.25), V(0, 2.62, Z1 - 0.25)];
  function lockLight() {
    let r = 0.4 + 0.07 * nn.y, k2 = 0.05; const dip = 1 - 0.35 * Math.exp(-Math.max(0, seen.y) / 0.2) - 0.2 * Math.exp(-Math.max(0, W1 - Math.abs(seen.x)) / 0.15) * Math.abs(nn.y);
    for (const q of TUBES) { const [d, l] = facing(q); r += Math.max(0, d * 0.75 + 0.25) * 0.95 / (0.9 + l * l); } for (const q of BEACONS) { const [d, l] = facing(q); k2 += Math.max(0, d * 0.7 + 0.3) * 1.5 / (0.7 + l * l); }
    r *= dip; k2 *= dip; return [r, r * 0.99, r * 0.94, k2, k2, k2];
  }

  /* Shape kit */
  const cuts = (a, b, step, more = []) => { const n = Math.max(1, Math.round((b - a) / step)), l = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); for (const m of more) if (m > a && m < b && !l.some(v => Math.abs(v - m) < 0.004)) l.push(m); return l.sort((p, q) => p - q); };
  /** A flat sheet seen from its front. at(u, v) → [x, y, z]; hole(u, v): leave this patch out. */
  function sheet(kind, us, vs, at, n, tint, o = {}) {
    const P = [], N = [], I = [], U = [], w = us.length; for (const v of vs) for (const u of us) { P.push(...at(u, v)); N.push(...n); U.push((u - us[0]) / (us.at(-1) - us[0]), (v - vs[0]) / (vs.at(-1) - vs[0])); }
    const [a, b, d] = [at(us[0], vs[0]), at(us[1], vs[0]), at(us[0], vs[1])].map(q => V(...q)), turn = b.sub(a).cross(d.sub(a)).dot(V(...n)) < 0;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) { if (o.hole?.((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue; const p = j * w + i, q = p + 1, r = p + w, s = r + 1; I.push(...(turn ? [p, r, q, q, r, s] : [p, q, r, q, s, r])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); add(kind, g, tint, o);
  }
  const box = (kind, x0, x1, y0, y1, z0, z1, tint, o = {}, step = 0.6) => { const n = v => clamp(Math.round(v / step), 1, 30), g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, n(x1 - x0), n(y1 - y0), n(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(kind, g, tint, o); };
  const spin = (kind, profile, x, y, z, tint, seg = 18, o = {}) => { const g = new THREE.LatheGeometry(profile.map(q => new THREE.Vector2(...q)), seg); if (o.flutes) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0.36 || p.getY(i) > 2.98) continue; const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - 0.09 * Math.abs(Math.sin(a * o.flutes / 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); } g.translate(x, y, z); add(kind, g, tint, o); };
  const tube = (kind, pts, r, tint, o = {}, seg = 16, rad = 7) => add(kind, c.limb(pts, typeof r === 'number' ? () => r : r, seg, rad), tint, o);
  const rock = (x, y, z, a, b, d, k, tint, ry = 0, o = {}, seg = 18) => { const g = c.rock(a, b, d, k, seg); g.rotateY(ry); g.translate(x, y, z); add('rock', g, tint, o); };
  /** A moulding laid along an oval: profile points are [outwards, height]. */
  function oval(kind, a, b, profile, tint, seg = 72, o = {}) {
    const P = [], I = [], U = [], n = profile.length; let run = 0; for (let i = 0; i <= seg; i++) { const t = i / seg * 6.28319, x = Math.cos(t), z = Math.sin(t), l = Math.hypot(b * x, a * z), nx = b * x / l, nz = a * z / l; if (i) run += Math.hypot(a * (x - Math.cos(t - 6.28319 / seg)), b * (z - Math.sin(t - 6.28319 / seg))); profile.forEach(([q, y], j) => { P.push(a * x + nx * q, y, ZC + b * z + nz * q); U.push(run / 1.02, j / (n - 1)); }); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j, q = p + n; I.push(p, p + 1, q, q, p + 1, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); add(kind, g, tint, o);
  }
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler();
  let grain = 11; const rnd = () => (grain = (grain * 16807) % 2147483647) / 2147483647;
  const sprout = (kind, x, y, z, yaw, tilt, size, tint, o, wide = 1) => { const g = LEAF[kind].clone(); g.applyMatrix4(m4.compose(V(x, y, z), qt.setFromEuler(eu.set(tilt, yaw, 0, 'YXZ')), V(size * wide, size, size))); add('leaf', g, tint, { uv: true, ...o }); };
  function bush(kind, x, y, z, n, size, lo, hi, tint = '#ffffff', o = {}, wide = 1) { const a0 = rnd() * 6; for (let i = 0; i < n; i++) { const t = C(tint).multiplyScalar(0.75 + 0.45 * rnd()), a = a0 + i * 2.39996; sprout(kind, x + Math.sin(a) * 0.05, y, z + Math.cos(a) * 0.05, a, lo + (hi - lo) * i / Math.max(1, n - 1) + (rnd() - 0.5) * 0.2, size * (0.8 + rnd() * 0.35), t, o, wide); } }
  const CREAM = '#f3e8cf', PALE = '#d9dcc0', SAGE = '#aebd9b', WHITE = '#f4f1e6', STEEL = '#c5cccb';

  /* Pictures of its own: one sheet for the signs, one for the frog medallion */
  const canvas = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d'), w, h); k.keepable = true; return k; };
  /** A sitting frog seen from above, about two units tall, painted with whatever colour is set. */
  function frog(g) {
    const e = (x, y, a, b, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); }; e(0, 0.12, 0.42, 0.58); e(0, -0.42, 0.36, 0.32); for (const s of [-1, 1]) { e(s * 0.24, -0.62, 0.13, 0.15); e(s * 0.5, 0.42, 0.2, 0.42, s * 0.75); e(s * 0.62, 0.72, 0.3, 0.1, s * -0.5); e(s * 0.5, -0.12, 0.3, 0.1, s * -0.55); for (const [x, y] of [[0.78, -0.42], [0.66, -0.46], [0.86, -0.32], [0.94, 0.62], [0.92, 0.76], [0.84, 0.88]]) { g.save(); g.translate(s * x, y); e(0, 0, 0.065, 0.065); g.restore(); } g.lineWidth = 0.07; g.lineCap = 'round'; g.beginPath(); for (const [x, y] of [[0.78, -0.42], [0.66, -0.46], [0.86, -0.32]]) { g.moveTo(s * 0.68, -0.25); g.lineTo(s * x, y); } for (const [x, y] of [[0.94, 0.62], [0.92, 0.76], [0.84, 0.88]]) { g.moveTo(s * 0.72, 0.74); g.lineTo(s * x, y); } g.stroke(); }
  }
  const medal = c.toTexture(canvas(256, 256, (g, w) => {
    g.translate(w / 2, w / 2); g.fillStyle = '#d9ccae'; g.beginPath(); g.arc(0, 0, 124, 0, 7); g.fill(); g.lineWidth = 11; g.strokeStyle = '#f7efd9'; g.beginPath(); g.arc(0, 0, 114, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#a8966c'; for (const r of [106, 121]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.fillStyle = '#f7efd9'; for (let i = 0; i < 28; i++) { g.beginPath(); g.arc(Math.cos(i * 0.2244) * 95, Math.sin(i * 0.2244) * 95, 4, 0, 7); g.fill(); } g.fillStyle = '#7f9a6a'; g.beginPath(); g.arc(0, 0, 86, 0, 7); g.fill();
    for (const [col, d] of [['#55704a', 4], ['#f3ead2', 0]]) { g.save(); g.translate(d, d + 2); g.scale(68, 68); g.fillStyle = g.strokeStyle = col; frog(g); g.restore(); } g.fillStyle = '#55704a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 16.5, -41, 4.6, 0, 7); g.fill(); } }), true, false);
  const FF = '"IBM Plex Sans", system-ui, "Segoe UI", sans-serif';
  kinds.medal = [medal, 0, { transparent: true, depthWrite: false }];
  const decal = (kind, w, h, x, y, z, ry, rx, [u0, v0, du, dv], o) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u0 + u.getX(i) * du, v0 + u.getY(i) * dv); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); add(kind, g, '#ffffff', { uv: true, ...o }); };

  /* Its own surfaces: glazed wall tiles, small round floor tiles with a rubber mat, and ferns painted on the plaster */
  kinds.glaze = [c.toTexture(own(512, g => { let q = 5; const R = () => (q = (q * 48271) % 2147483647) / 2147483647; g.fillStyle = '#cfd6cb'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 3, y = j * 128 + 3, k = 236 + 19 * R(), s = g.createLinearGradient(x, y, x + 60, y + 122); s.addColorStop(0, '#fff'); s.addColorStop(0.25, `rgb(${k},${k},${k})`); s.addColorStop(1, `rgb(${k - 22},${k - 18},${k - 22})`); g.fillStyle = s; g.beginPath(); g.roundRect(x, y, 122, 122, 9); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 6, y + 112); g.lineTo(x + 6, y + 9); g.lineTo(x + 112, y + 6); g.stroke(); } }), true), 0.6];
  kinds.penny = [c.toTexture(own(512, g => { let q = 9; const R = () => (q = (q * 48271) % 2147483647) / 2147483647; g.fillStyle = '#8d958c'; g.fillRect(0, 0, 512, 512); const d = 512 / 12, e = 512 / 14; for (let j = 0; j < 14; j++) for (let i = 0; i < 13; i++) { const x = i * d + (j % 2) * d / 2, y = j * e + e / 2, dark = j % 7 === 3 && (i % 12 + (j > 6 ? 6 : 0)) % 6 === 0, k = 214 + 30 * R(); g.fillStyle = dark ? '#5a8f79' : `rgb(${k},${k},${k - 9})`; for (const u of [0, -512]) { g.beginPath(); g.arc(x + u, y, d * 0.455, 0, 7); g.fill(); } } }), true), 0.62];
  kinds.fern = [c.toTexture(canvas(1024, 384, (g, w, h) => {
    let q = 31; const R = () => (q = (q * 48271) % 2147483647) / 2147483647, frond = (x, y, a, l, bend, col) => { g.strokeStyle = g.fillStyle = col; g.lineCap = 'round'; let px = x, py = y; for (let i = 0; i <= 26; i++) { const t = i / 26, b = a + bend * t * t; px += Math.sin(b) * l / 26; py -= Math.cos(b) * l / 26; const s = l * 0.27 * Math.sin(Math.PI * (0.14 + 0.83 * t)) * (1 - 0.35 * t); g.lineWidth = 3.4 - 2.6 * t; g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.sin(b) * l / 26, py + Math.cos(b) * l / 26); g.stroke(); if (i > 2) for (const u of [-1, 1]) { const c2 = b + u * 1.02; g.save(); g.translate(px + Math.sin(c2) * s / 2, py - Math.cos(c2) * s / 2); g.rotate(c2); g.beginPath(); g.ellipse(0, 0, l * 0.016, s / 2, 0, 0, 7); g.fill(); g.restore(); } } };
    for (const [n, col, lo, hi] of [[13, 'rgba(120,160,128,.42)', 190, 290], [15, 'rgba(82,136,98,.6)', 130, 230], [12, 'rgba(52,108,74,.78)', 90, 170]]) for (let i = 0; i < n; i++) { const x = 60 + (w - 120) * (i + 0.2 + 0.6 * R()) / n; for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.55 + (R() - 0.5) * 0.4; frond(x + k * 5, h + 4, a, (lo + (hi - lo) * R()) * (0.75 + 0.25 * Math.cos(a)), a * 1.3 + (R() - 0.5) * 0.5, col); } } }), true, false), 0, { transparent: true, depthWrite: false }];

  /* ── The airlock ─────────────────────────────────────────────────── */
  const NOZZLES = []; for (const x of [-0.95, 0, 0.95]) for (const z of [-8.35, -9.75]) NOZZLES.push(V(x, H1 - 0.17, z));
  function buildLock() {
    bag = 'lock'; const w = W1, wallTint = '#b4d0bf', ZI = Z1 - 0.014, band = '#5fa88c', edge = '#f3ead2', ends = [[ZI, -1, 1.1, 2.5], [Z2, 1, 1.1, 2.42]];
    sheet('penny', cuts(-w, w, 0.4, [-1.5, 1.5]), cuts(Z2, Z1, 0.2), (u, v) => [u, 0.006, v], [0, 1, 0], x => Math.abs(x) > 1.49 ? '#79a592' : '#d9ddd2');
    // A black rubber mat for wet boots, ribbed, with a sloping rim, and a brass drain
    { const a = -10.15, b = -8.05, m = 0.82; box('plain', -m, m, 0.006, 0.016, a, b, '#2f3a37'); for (let i = 0; i < 19; i++) { const z = a + 0.13 + i * (b - a - 0.26) / 18; box('plain', -m + 0.08, m - 0.08, 0.016, 0.022, z - 0.024, z + 0.024, '#46544f'); } for (const u of [-1, 1]) box('plain', Math.min(u * m, u * (m - 0.05)), Math.max(u * m, u * (m - 0.05)), 0.016, 0.02, a, b, '#5f9c84'); spin('plain', [[0.001, 0.012], [0.075, 0.012], [0.088, 0.007], [0.09, 0.004]], -1.2, 0.002, -9.1, '#c9a254', 20); for (let i = -2; i < 3; i++) box('plain', -1.2 - 0.055, -1.2 + 0.055, 0.0135, 0.0145, -9.1 + i * 0.024 - 0.005, -9.1 + i * 0.024 + 0.005, '#3a3426'); }
    for (const s of [-1, 1]) { const at = o => (u, v) => [s * (w - o), v, u]; sheet('glaze', cuts(Z2, ZI, 0.3), cuts(0.1, 1.02, 0.23), at(0), [-s, 0, 0], band); sheet('plain', cuts(Z2, ZI, 0.3), cuts(1.02, H1, 0.3), at(0), [-s, 0, 0], wallTint); }
    // Skirting, chair rail and cornice all the way round, a casing round each doorway, brass handrails
    { const DK = c.doors, len = ZI - Z2, trim = DK.mesh(raw => {
        for (const s of [-1, 1]) { const add = DK.at(raw, s * w, 0, (ZI + Z2) / 2, -s * Math.PI / 2), o = { a: -len / 2, b: len / 2 }; DK.run(add, { ...o, role: 'skirt' }); DK.run(add, { ...o, y: 1.06, kind: 'chair' }); DK.run(add, { ...o, y: H1, kind: 'crown' }); DK.rail(add, { a: 0.34 - len / 2, b: len / 2 - 0.34 }); }
        for (const [z, n, half, top] of ends) { const add = DK.at(raw, 0, 0, z, n > 0 ? 0 : Math.PI), q = { w: half - 0.004, h: top - 0.004, band: 0.16 }; DK.casing(add, { ...q, back: n > 0 ? 0.07 : 0.002, foot: 0.15 }); DK.plinths(add, q); DK.run(add, { a: -w, b: w, y: H1, kind: 'crown' }); for (const s of [-1, 1]) for (const [kind, y, role] of [['base', 0, 'skirt'], ['chair', 1.06, 'cream']]) DK.run(add, { a: Math.min(s * (half + 0.15), s * w), b: Math.max(s * (half + 0.15), s * w), y, kind, role }); }
        DK.sill(DK.at(raw, 0, 0.006, Z2 - 0.3), { w: 1.09, a: 0.02, b: 0.3 }); }, lockSkin, { skirt: ['#5f7f71', 0.5] }); trim.position.y = FL; lock.add(trim);
      for (const [z, n, half, top] of ends) { const q = DK.shade({ w: half, h: top, band: 0.16, reach: 0.08 }); q.position.set(0, FL + 0.008, z); q.rotation.y = n > 0 ? 0 : Math.PI; lock.add(q); } }
    // Ceiling: panels with thin strips between them, and frames round the two lamps
    sheet('plain', cuts(-w, w, 0.3), cuts(Z2, ZI, 0.3), (u, v) => [u, H1, v], [0, -1, 0], '#dfe6da'); for (const x of [-0.6, 0.6]) box('plain', x - 0.012, x + 0.012, H1 - 0.01, H1, Z2, ZI, '#b9c6bb'); for (let i = 1; i < 6; i++) { const z = Z2 + i * (ZI - Z2) / 6; box('plain', -w, w, H1 - 0.01, H1, z - 0.012, z + 0.012, '#b9c6bb'); } for (const s of [-1, 1]) for (const [x0, x1, z0, z1] of [[-0.1, -0.065, -10.5, -7.7], [0.065, 0.1, -10.5, -7.7], [-0.1, 0.1, -7.735, -7.7], [-0.1, 0.1, -10.5, -10.465]]) box('plain', s * 1.1 + x0, s * 1.1 + x1, H1 - 0.05, H1, z0, z1, STEEL);
    for (const [z, n, half, top] of ends) { const hole = (u, v) => Math.abs(u) < half && v < top; sheet('glaze', cuts(-w, w, 0.25, [-half, half]), cuts(0.1, 1.02, 0.23), (u, v) => [u, v, z], [0, 0, n], band, { hole }); sheet('plain', cuts(-w, w, 0.25, [-half, half]), cuts(1.02, H1, 0.2, [top]), (u, v) => [u, v, z], [0, 0, n], wallTint, { hole }); }
    for (const z of [-8.35, -9.75]) { tube('plain', [[-w, H1 - 0.09, z], [0, H1 - 0.09, z], [w, H1 - 0.09, z]], 0.02, '#b8784a', {}, 12, 12); for (const x of [-1.45, -0.48, 0.48, 1.45]) { add('plain', new THREE.TorusGeometry(0.026, 0.007, 6, 16).rotateY(Math.PI / 2).translate(x, H1 - 0.09, z), STEEL); add('plain', new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6).translate(x, H1 - 0.035, z), STEEL); } } for (const q of NOZZLES) { add('plain', new THREE.SphereGeometry(0.032, 12, 8).translate(q.x, H1 - 0.09, q.z), '#a86c40'); spin('plain', [[0.012, 0.09], [0.02, 0.06], [0.05, 0.02], [0.055, 0], [0.001, 0.004]], q.x, q.y, q.z, '#d9b06a', 18); }
    // The way through the wall, seen from both sides, and a frog trail along the green band
    for (const s of [-1, 1]) sheet('plain', [Z2 - 0.3, Z2], cuts(0, 2.42, 0.6), (u, v) => [s * 1.1, v, u], [-s, 0, 0], '#d5c9ac'); sheet('plain', cuts(-1.1, 1.1, 0.6), [Z2 - 0.3, Z2], (u, v) => [u, 2.42, v], [0, -1, 0], '#d5c9ac'); sheet('plain', cuts(-1.1, 1.1, 0.4), [Z2 - 0.3, Z2], (u, v) => [u, 0.007, v], [0, 1, 0], '#8b9791');
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) decal('medal', 0.46, 0.46, s * (w - 0.008), 1.84, Z1 - 0.75 - i * 1.05, -s * Math.PI / 2, 0, [0, 0, 1, 1]);
    for (const s of [-1, 1]) decal('fern', ZI - Z2, 1.1, s * (w - 0.004), 1.68, (ZI + Z2) / 2, -s * Math.PI / 2, 0, s > 0 ? [0, 0, 1, 1] : [1, 0, -1, 1]);
    flush('lock', lock);
    // Backs of the Rendezvous doors, and the dark glass doors to the new room
    const steel = new THREE.MeshBasicMaterial({ fog: false }); for (const s of [-1, 1]) {
      const G = new THREE.Group(), leaf = (z, faces, h, skin) => { const m = c.doors.mesh(add => c.doors.glassLeaf(add, { x0: -0.55, x1: 0.55, h, z, grip: -s * 0.51, faces }), skin); m.position.y = FL; return m; }; G.add(leaf(Z1 + 0.015, [-1], 2.5, lockSkin)); if (TOUR.glass) { const q = new THREE.PlaneGeometry(0.96, 2.24).rotateY(Math.PI), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 0.5 + s * 0.034 + ((1 - uv.getX(i)) - (s > 0 ? 0 : 1)) * 0.436); const o = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: TOUR.glass, color: '#d5dfd8', fog: false, toneMapped: false })); o.position.set(0, FL + 1.285, Z1 + 0.012); G.add(o); } G.position.x = s * 0.55; lock.add(G); outer.push({ G, s });
      const D = new THREE.Group(), z = Z2 - 0.16; D.add(leaf(z, [1, -1], 2.42, leafSkin));
      const sheet2 = new THREE.PlaneGeometry(0.94, 2.17); if (TOUR.glass) { const uv = sheet2.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 0.5 + s * 0.034 + (uv.getX(i) - (s > 0 ? 0 : 1)) * 0.436); glass.map = TOUR.glass; glass.color.set('#d5dfd8'); glass.toneMapped = false; } const pane = new THREE.Mesh(sheet2, glass); pane.position.set(0, FL + 1.245, z); pane.renderOrder = 6; D.add(pane); D.position.x = s * 0.55; far.add(D); inner.push({ G: D, s });
    }
    for (const q of BEACONS) { const n = q === BEACONS[0] ? 1 : -1, g = new THREE.CapsuleGeometry(0.055, 0.5, 6, 14).rotateZ(Math.PI / 2), m = new THREE.Mesh(g, beacon); m.position.set(0, FL + q.y, q.z - n * 0.19); lock.add(m); const h = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), halo); h.position.set(0, FL + q.y, q.z - n * 0.1); h.rotation.y = n > 0 ? 0 : Math.PI; h.renderOrder = 7; lock.add(h); }
    const strips = []; for (const s of [-1, 1]) strips.push(new THREE.BoxGeometry(0.12, 0.03, 2.7).translate(s * 1.1, FL + H1 - 0.02, (Z1 + Z2) / 2)); for (const g of strips) lock.add(new THREE.Mesh(g, strip)); steel.dispose();
  }
  const strip = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), outer = [], inner = [], glass = new THREE.MeshBasicMaterial({ color: '#07100e', transparent: true, opacity: 1, side: THREE.DoubleSide, fog: false, depthWrite: false }), RED = C('#ff3322'), GREEN = C('#2fd873'), beacon = new THREE.MeshBasicMaterial({ color: RED, fog: false }), halo = new THREE.MeshBasicMaterial({ map: c.halo, color: RED, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

  /* A shower of misty fog: fine drops from the nozzles, and one soft sheet of drifting fog over the picture */
  const mist = { value: 0 }, fog = new THREE.Group();
  function buildMist() {
    const n = 210, p = new Float32Array(n * 3), k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = NOZZLES[i % NOZZLES.length], a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.55; p.set([q.x, q.y + FL, q.z], i * 3); k.set([Math.cos(a) * r, Math.sin(a) * r, rnd()], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('way', new THREE.BufferAttribute(k, 3));
    const drops = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, k: mist, map: { value: c.halo }, high: { value: 800 }, tone: beaconTone }, vertexShader: 'attribute vec3 way; uniform float t, k, high; varying float a; void main() { float u = fract(way.z + t * .62); vec3 p = position + vec3(way.x * u * 1.5, -u * u * 2.1 - u * .35, way.y * u * 1.5); vec4 v = modelViewMatrix * vec4(p, 1.); a = k * (1. - u) * smoothstep(0., .08, u) * smoothstep(.25, .8, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = min((.05 + .34 * u) * high / max(.3, -v.z), 190.); }', fragmentShader: 'uniform sampler2D map; uniform vec3 tone; varying float a; void main() { gl_FragColor = vec4(mix(vec3(.93, .97, .96), tone, .16), texture2D(map, gl_PointCoord).a * a * .6); }' }));
    drops.frustumCulled = false; drops.renderOrder = 8; drops.onBeforeRender = r => { drops.material.uniforms.high.value = r.domElement.height; }; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const veil = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: time, k: mist, map: { value: clouds }, tone: beaconTone, turn: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D map; uniform float t, k; uniform vec3 tone; uniform vec2 turn; varying vec2 q; void main() { vec2 p = q * .16 + turn; float n = texture2D(map, p + vec2(.04, .22) * t).g + texture2D(map, p * 1.9 + vec2(-.07, .34) * t).g; gl_FragColor = vec4(mix(vec3(.9, .95, .94), tone, .22), k * clamp(.42 + (n - .95) * .8 + q.y * .12, .06, .82)); }' }));
    veil.frustumCulled = false; veil.renderOrder = 9; veil.onBeforeRender = () => veil.material.uniforms.turn.value.set(-player.yaw * 0.25, player.pitch * 0.2); fog.add(drops, veil); fog.visible = false; lock.add(fog);
  }
  const beaconTone = { value: C('#fff') }, lockSkin = c.doors.skin(), leafSkin = c.doors.skin(), wallSkin = c.doors.skin();
  /** The doors and mouldings of the airlock follow its lamps. */
  function toneDoors() { const l = lamp.value, q = wash.value; lockSkin.color.setRGB(l.r + 0.1 * q.r, l.g + 0.1 * q.g, l.b + 0.1 * q.b); leafSkin.color.copy(lockSkin.color); }

  /* ── The room ────────────────────────────────────────────────────── */
  const sheen = new THREE.MeshBasicMaterial({ map: c.toTexture(canvas(128, 128, (g, w) => { const k = g.createLinearGradient(0, w, w, 0); for (const [t, v] of [[0, 0.05], [0.3, 0.02], [0.42, 0.2], [0.5, 0.05], [0.56, 0.13], [0.62, 0.02], [1, 0.06]]) k.addColorStop(t, `rgba(255,255,255,${v})`); g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.fillStyle = k; g.fillRect(0, 0, w, w); }), true, false), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.55 });
  const onWall = (side, u, y, out) => side === 'n' ? [u, y, ZN + out] : side === 's' ? [u, y, ZS - out] : side === 'w' ? [-X + out, y, u] : [X - out, y, u];
  const inward = { n: [0, 0, 1], s: [0, 0, -1], w: [1, 0, 0], e: [-1, 0, 0] }, spun = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 };
  /** A box against a wall: along it from u0 to u1, from y0 to y1, standing out from a to b. */
  const slab = (kind, side, u0, u1, y0, y1, a, b, tint, o, step) => { const p = onWall(side, u0, y0, a), q = onWall(side, u1, y1, b); box(kind, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0, y1, Math.min(p[2], q[2]), Math.max(p[2], q[2]), tint, o, step); };
  const COLUMNS = [...(c.west ? [[-X + 0.24, ZC - 2.4]] : [[-X + 0.24, ZC - 2.3], [-X + 0.24, ZC + 2.3]]), [X - 0.24, ZC - 2.3], [X - 0.24, ZC + 2.3], [-4.4, ZN + 0.24], [0, ZN + 0.24], [4.4, ZN + 0.24], [-2.35, ZS - 0.24], [6.35, ZS - 0.24]];
  const BENCHES = [[-4.7, ZC + 3.9], [4.7, ZC + 3.9]], POTS = [[-X + 0.75, ZN + 0.75, 1], [X - 0.75, ZN + 0.75, 1], [-X + 0.75, ZS - 0.75, 1], [X - 0.75, ZS - 0.75, 1]];
  const tasks = [], DEEP = 1.45, inside = makeHomes({ THREE, c, kinds, rnd, cuts, canvas, own });
  function plan() {
    const F = makeFolk({ THREE, c, tex, time, day, canvas }), G2K = { THREE, c, room, FL, ZS, F, day, sheen, canvas, parts, kinds, add, rnd, time, tex, leaf: LEAF, night: () => !I.on, wood: null, frame() {
      const a = GP.x[1] - GP.w / 2, b = GP.x[0] + GP.w / 2, m = [GP.x[1] + GP.w / 2, GP.x[0] - GP.w / 2], lo = GP.low, hi = GP.top, x = (a + b) / 2;
      for (const [u0, u1] of [[a - 0.16, a + 0.02], [m[0] - 0.02, m[1] + 0.02], [b - 0.02, b + 0.16]]) slab('plain', 's', u0, u1, lo - 0.1, hi + 0.16, -0.08, 0.06, CREAM); slab('plain', 's', a, b, hi - 0.02, hi + 0.158, -0.08, 0.058, CREAM); slab('plain', 's', a + 0.02, b - 0.02, lo, lo + 0.05, -0.075, -0.045, CREAM); slab('plain', 's', a - 0.2, b + 0.24, hi + 0.16, hi + 0.23, 0, 0.13, WHITE); slab('wood', 's', a - 0.16, b + 0.2, lo - 0.1, lo, -0.08, 0.2, '#e2b58a'); slab('plain', 's', a - 0.08, b + 0.1, 0.17, lo - 0.1, 0, 0.035, SAGE);
      for (const u of [a - 0.07, x, b + 0.08]) for (const q of [0, Math.PI]) { const pts = Array.from({ length: 21 }, (_, k) => { const v = k / 20, r = 0.017; return onWall('s', u + Math.cos(v * 25 + q) * r, lo + 0.06 + v * (hi - lo - 0.1), 0.085 + Math.sin(v * 25 + q) * r); }); tube('plain', pts, 0.021, q ? '#e0bd6e' : '#fbf3de', {}, 40, 5); }
      const arch = Array.from({ length: 13 }, (_, k) => { const s = k / 12 * Math.PI; return [x - Math.cos(s) * 2.15, 3.88 + Math.sin(s) * 0.82, ZS - 0.05]; }); tube('plain', arch, 0.055, WHITE, {}, 28, 6); for (const u of [-1, 1]) decal('medal', 0.6, 0.6, x + u * 1.05, 4.2, ZS - 0.02, Math.PI, 0, [0, 0, 1, 1]);
    } }; tasks.push(() => {                                                             // floor
      bag = 'room'; shade = [[-A - 0.2, A + 0.2, 0, RIM, ZC - B * 0.72, ZC + B * 0.72], [-A * 0.72, A * 0.72, 0, RIM, ZC - B - 0.2, ZC + B + 0.2], ...BENCHES.map(([x, z]) => [x - 0.95, x + 0.95, 0.38, 0.44, z - 0.22, z + 0.22]), ...POTS.map(([x, z]) => [x - 0.32, x + 0.32, 0, 0.6, z - 0.32, z + 0.32]), ...POTS.map(([x, z]) => [x - 0.6, x + 0.6, 1.3, 1.5, z - 0.6, z + 0.6]), ...COLUMNS.map(([x, z]) => [x - 0.16, x + 0.16, 0, 3.3, z - 0.16, z + 0.16])];
      const e = [0.32, 0.33, 0.46, 0.47], edges = (a, b) => e.flatMap(v => [a + v, b - v]), n = v => Math.max(0, v), carpet = (x, y, z) => { const d = Math.min(X - Math.abs(x), ZS - z, z - ZN); return d > 0.325 && d < 0.465 ? '#fff3d8' : d < 0.325 ? '#a08a8e' : '#ffffff'; };
      sheet('terrazzo', cuts(-X, X, 0.25, edges(-X, X)), cuts(ZN, ZS, 0.25, edges(ZN, ZS)), (u, v) => [u, 0, v], [0, 1, 0], carpet, { cast: true });
    }, () => {                                                                     // walls, with their windows left open
      const homes = side => HOMES.filter(h => h.side === side).map(h => [h.at - h.w / 2, h.at + h.w / 2, SILL, TOP]), walls = [['n', -X, X, homes('n')], ['w', ZN, ZS, [...homes('w'), ...(c.west ? [[-16.5, -15.2, 0, 2.42]] : [])]], ['e', ZN, ZS, homes('e')], ['s', -X, X, [...GP.x.map(x => [x - GP.w / 2, x + GP.w / 2, GP.low, GP.top]), [-1.1, 1.1, 0, 2.42], [NOOK.a, NOOK.b, 0, NOOK.top], [6.82, 7.62, 0, 2.1]]]], tint = (x, y) => y < 0.2 ? '#cfc4a8' : y < 3.4 ? PALE : '#eeeadb';
      for (const [side, a, b, holes] of walls) { const us = cuts(a, b, 0.5, holes.flatMap(h => [h[0], h[1]])), ys = cuts(0, H, 0.45, [0.195, 0.205, 3.395, 3.405, ...holes.flatMap(h => [h[2], h[3]])]); sheet('wall', us, ys, (u, v) => onWall(side, u, v, 0), inward[side], tint, { hole: (u, v) => holes.some(h => u > h[0] && u < h[1] && v > h[2] && v < h[3]) }); }
      // Ceiling round the skylight, and the sides of its well
      const L = LIGHTWELL; sheet('wall', cuts(-X, X, 0.6, [-L.x, L.x]), cuts(ZN, ZS, 0.6, [ZC - L.z, ZC + L.z]), (u, v) => [u, H, v], [0, -1, 0], '#efe9e6', { hole: (u, v) => Math.abs(u) < L.x && Math.abs(v - ZC) < L.z });
      for (const s of [-1, 1]) { sheet('wall', cuts(-L.x, L.x, 0.6), cuts(H, H + L.up, 0.3), (u, v) => [u, v, ZC + s * L.z], [0, 0, -s], WHITE, { even: 1.25, dusk: [0.12, 0.17, 0.28] }); sheet('wall', cuts(ZC - L.z, ZC + L.z, 0.6), cuts(H, H + L.up, 0.3), (u, v) => [s * L.x, v, u], [-s, 0, 0], WHITE, { even: 1.2, dusk: [0.12, 0.17, 0.28] }); }
      for (let i = 1; i < 6; i++) box('plain', -L.x + i * L.x / 3 - 0.035, -L.x + i * L.x / 3 + 0.035, H + 0.42, H + 0.5, ZC - L.z, ZC + L.z, WHITE); for (const z of [-1.85, 0, 1.85]) box('plain', -L.x, L.x, H + 0.4, H + 0.5, ZC + z - 0.04, ZC + z + 0.04, WHITE);
      for (const s of [-1, 1]) { box('plain', -L.x - 0.14, L.x + 0.14, H - 0.07, H + 0.02, ZC + s * L.z - 0.07 + s * 0.07, ZC + s * L.z + 0.07 + s * 0.07, WHITE); box('plain', s * L.x - 0.07 + s * 0.07, s * L.x + 0.07 + s * 0.07, H - 0.07, H + 0.02, ZC - L.z - 0.14, ZC + L.z + 0.14, WHITE); }
    }, () => {                                                                     // the band of carving, the cornice and the skirting
      const F = { uv: true }; for (const [side, a, b] of [['n', -X, X], ['s', -X, X], ['w', ZN, ZS], ['e', ZN, ZS]]) {
        const us = cuts(a, b, 1.2), n = us.length - 1, l = b - a, g = []; for (let i = 0; i < n; i++) sheet('frieze', [us[i], (us[i] + us[i + 1]) / 2, us[i + 1]], [3.42, 3.7], (u, v) => onWall(side, u, v, 0.05), inward[side], '#fff6df', F);
        slab('plain', side, a, b, 3.36, 3.43, 0, 0.11, CREAM); slab('plain', side, a, b, 3.69, 3.78, 0, 0.13, CREAM); slab('plain', side, a, b, 3.78, 3.86, 0, 0.2, WHITE); slab('plain', side, a, b, 4.8, 4.9, 0, 0.09, WHITE);
        for (const [p, q] of side === 's' ? [[a, -1.32], [1.32, NOOK.a - 0.12], [NOOK.b + 0.12, 6.75], [7.69, b]] : side === 'w' && c.west ? [[a, -16.6], [-15.1, b]] : [[a, b]]) slab('plain', side, p, q, 0, 0.17, 0, 0.045, '#d9cdb0'); }
    }, () => {                                                                     // columns
      const shaft = [[0.23, 0], [0.23, 0.09], [0.2, 0.09], [0.215, 0.13], [0.21, 0.17], [0.175, 0.2], [0.19, 0.24], [0.16, 0.28], [0.15, 0.36], [0.15, 0.9], [0.147, 1.5], [0.142, 2.1], [0.136, 2.7], [0.132, 2.98], [0.155, 3], [0.155, 3.03], [0.13, 3.05], [0.14, 3.15], [0.19, 3.27], [0.21, 3.3]], g0 = new THREE.PlaneGeometry(0.11, 1, 2, 4), p = g0.attributes.position;
      for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, x = p.getX(i) * (1 - 0.6 * v * v * v); p.setXYZ(i, x, v - 0.5 * Math.max(0, v - 0.75), 0.02 + 0.45 * v ** 4 - Math.abs(x) * 0.5); } g0.computeVertexNormals();
      for (const [x, z] of COLUMNS) { spin('plain', shaft, x, 0, z, (px, y) => y > 2.99 ? '#fbf1d8' : '#f1e6cd', 42, { flutes: 14 }); box('plain', x - 0.23, x + 0.23, 3.3, 3.37, z - 0.23, z + 0.23, CREAM); for (const [t, s] of [[0, 0.16], [1, 0.25]]) for (let i = 0; i < 8; i++) { const g = g0.clone(), a = (i + t / 2) / 8 * 6.283; g.applyMatrix4(m4.compose(V(x + Math.sin(a) * 0.13, 3.04, z + Math.cos(a) * 0.13), qt.setFromEuler(eu.set(0, a, 0)), V(1, s, s))); add('plain', g, '#f3e3b8'); } }
    }, ...HOMES.map((h, i) => () => {                                              // a window home: empty, clean and lit, waiting for whoever moves in
      const { side, at, w } = h, a = at - w / 2, b = at + w / 2, sun = V(...onWall(side, at, TOP - 0.05, -0.35));
      parts[side] || room.add(parts[side] = new THREE.Group()); h.M = new THREE.Matrix4().makeRotationY(spun[side]).setPosition(...onWall(side, at, SILL, 0)); const back = h.M.clone().invert(), p = V(0, 0, 0), d = V(0, 0, 0);
      inside.build(h, i, h.M, (kind, g, M, tint, o) => { g.applyMatrix4(M); add(kind, g, (x, y, z, nx, ny, nz) => { p.set(x, y, z).applyMatrix4(back); d.set(nx, ny, nz).transformDirection(back); return tint(p.x, p.y, p.z, d.x, d.y, d.z); }, { ...o, into: side, ...(o.sky ? { even: 1.1, dusk: [0.55, 0.68, 0.95] } : { sun }) }); });
      sheet('plain', cuts(a, b, 0.5), cuts(-DEEP, 0, 0.3), (u, q) => onWall(side, u, TOP, q), [0, -1, 0], '#d9ddd2', { sun });
      // Frame: cream, with a deep ledge, a slim twisted column on either side, and an arch with the frog medallion
      for (const [u0, u1] of [[a - 0.16, a + 0.02], [b - 0.02, b + 0.16]]) slab('plain', side, u0, u1, SILL - 0.1, TOP + 0.16, -0.08, 0.06, CREAM); slab('plain', side, a, b, TOP - 0.02, TOP + 0.158, -0.08, 0.058, CREAM); slab('plain', side, a + 0.02, b - 0.02, SILL, SILL + 0.065, -0.075, -0.045, CREAM); slab('plain', side, a - 0.24, b + 0.24, TOP + 0.16, TOP + 0.23, 0, 0.13, WHITE); slab('wood', side, a - 0.2, b + 0.2, SILL - 0.1, SILL, -0.08, 0.2, '#e2b58a'); slab('plain', side, a - 0.1, b + 0.1, 0.17, SILL - 0.1, 0, 0.035, SAGE);
      for (const u of [a - 0.08, b + 0.08]) for (const q of [0, Math.PI]) { const pts = Array.from({ length: 21 }, (_, k) => { const v = k / 20, r = 0.017; return onWall(side, u + Math.cos(v * 25 + q) * r, SILL + 0.06 + v * (TOP - SILL - 0.1), 0.085 + Math.sin(v * 25 + q) * r); }); tube('plain', pts, 0.021, q ? '#e0bd6e' : '#fbf3de', {}, 40, 5); }
      const arch = Array.from({ length: 13 }, (_, k) => { const s = k / 12 * Math.PI; return onWall(side, at - Math.cos(s) * 1.45, 3.88 + Math.sin(s) * 0.82, 0.05); }); tube('plain', arch, 0.055, WHITE, {}, 28, 6); decal('medal', 0.66, 0.66, ...onWall(side, at, 4.25, 0.02), spun[side], 0, [0, 0, 1, 1]);
    }), () => { { const g2 = new THREE.MeshBasicMaterial({ map: tex.wood, fog: false }); G2K.wood = g2; nightly.push(g2); } G2 = makeGuests(Object.defineProperties(G2K, { K: { get: () => K }, N: { get: () => N } })); G2.scenery();                                                      // the big window beside the way in: two guests
    }, () => {                                                                     // the way back: cream frame, a turtle for the first room, and the switch
      { const DK = c.doors, o = { w: 1.096, h: 2.416 }, m = DK.mesh(add => { DK.casing(add, { ...o, back: 0.05, foot: 0.15 }); DK.plinths(add, o); DK.cap(add, { w: 1.296, y: 2.611 }); }, wallSkin), q = DK.shade(o); for (const k of [m, q]) { k.position.set(0, FL, ZS); k.rotation.y = Math.PI; room.add(k); } }
      for (const q of GLOBES) { tube('plain', [[q.x, q.y + 0.2, q.z], [q.x, (q.y + H) / 2, q.z], [q.x, H, q.z]], 0.014, '#d9b06a', {}, 2, 6); spin('plain', [[0.001, 0.27], [0.03, 0.25], [0.075, 0.2], [0.09, 0.17]], q.x, q.y, q.z, '#d9b06a', 16); spin('plain', [[0.09, H - q.y - 0.03], [0.07, H - q.y - 0.05], [0.001, H - q.y - 0.05]], q.x, q.y, q.z, '#d9b06a', 16); }
      for (const [px, z] of POTS) { spin('stone', [[0.001, 0], [0.26, 0], [0.3, 0.05], [0.27, 0.1], [0.34, 0.45], [0.4, 0.52], [0.4, 0.58], [0.34, 0.58], [0.32, 0.5], [0.001, 0.5]], px, 0, z, '#fff3dc', 22); if (z < ZC || px > 0) bush('palm', px, 0.5, z, 12, 1.5, 0, 0.32, '#f4ffe0', {}, 1.2); bush('strap', px, 0.6, z, 12, 0.6, 0.3, 0.95, '#e4ffd8', {}, 1.3); bush('split', px, 0.6, z, 7, 0.6, 0.3, 0.95, '#e4ffd8'); }
      for (const [x, z] of BENCHES) { for (let i = 0; i < 6; i++) box('wood', x - 0.95, x + 0.95, 0.4, 0.44, z - 0.225 + i * 0.077, z - 0.165 + i * 0.077, '#ffcf98', {}, 1); for (const q of [-0.72, 0.72]) { box('plain', x + q - 0.025, x + q + 0.025, 0.36, 0.4, z - 0.22, z + 0.22, '#2b2f30'); for (const s of [-1, 1]) box('plain', x + q - 0.025, x + q + 0.025, 0, 0.38, z + s * 0.2 - 0.02, z + s * 0.2 + 0.02, '#2b2f30'); } }
      const pad = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = -1.571 + 0.17 + i / 40 * (6.283 - 0.34); pad.lineTo(Math.cos(a) * 0.17, Math.sin(a) * 0.17); } pad.lineTo(0, 0.02); const g = new THREE.ExtrudeGeometry(pad, { depth: 0.014, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 1 }); g.rotateY(Math.PI); g.translate(SWITCH.x, SWITCH.y, ZS - 0.008); add('plain', g, '#4f9a55', { even: 1, dusk: [0.7, 1.3, 0.8] });
      { const q = 0.06; for (let i = 0; i < 7; i++) { const a = 1.571 + (i - 3) * 0.78; tube('plain', [[SWITCH.x, SWITCH.y, ZS - 0.031], [SWITCH.x + Math.cos(a) * 0.08, SWITCH.y + Math.sin(a) * 0.08, ZS - 0.031], [SWITCH.x + Math.cos(a) * 0.15, SWITCH.y + Math.sin(a) * 0.15, ZS - 0.03]], 0.004, '#8fca7c', { even: 1, dusk: [0.7, 1.3, 0.8] }, 3, 4); } }
    }, () => {                                                                     // the keeper's corner: plain stand-ins in their places, the working ones come later
      const { a, b, top, deep } = NOOK, z = ZS + deep, m = (a + b) / 2, o = { sun: V(m, top - 0.1, ZS - 0.5) }, bx = (kind, x0, x1, y0, y1, z0, z1, t) => box(kind, x0, x1, y0, y1, z0, z1, t, o);
      sheet('wall', cuts(a, b, 0.3), cuts(0, top, 0.3), (u, v) => [u, v, z], [0, 0, -1], (x, y) => y < 0.86 ? '#b9c8a8' : '#eeecdc', o); for (const [u, n] of [[a, 1], [b, -1]]) sheet('wall', cuts(ZS, z, 0.3), cuts(0, top, 0.3), (d, v) => [u, v, d], [n, 0, 0], (x, y) => y < 0.86 ? '#b9c8a8' : '#eeecdc', o); sheet('wall', cuts(a, b, 0.5), cuts(ZS, z, 0.3), (u, d) => [u, top, d], [0, -1, 0], WHITE, o); sheet('wall', cuts(a, b, 0.3), cuts(ZS, z, 0.3), (u, d) => [u, 0.002, d], [0, 1, 0], '#a08f8b', o);
      for (const u of [a, b]) box('plain', u - 0.1, u + 0.1, 0, top + 0.12, ZS - 0.08, ZS + 0.02, CREAM); box('plain', a, b, top, top + 0.12, ZS - 0.08, ZS + 0.02, CREAM); slab('plain', 's', a - 0.18, b + 0.18, top + 0.12, top + 0.19, 0, 0.13, WHITE); bx('plain', a + 0.15, b - 0.15, top - 0.05, top - 0.01, ZS + 0.02, ZS + 0.08, '#ffffff');
      // The desk: a planked top on square legs, with a rail between them. Everything on it and on the wall belongs to amphibian-care.js
      const sun = V(4.2, NOOK.top - 0.1, ZS - 0.5), plank = (x0, x1, y0, y1, z0, z1, t) => put('wood', new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), t, sun); plank(a, 4.88, 0.822, 0.86, ZS + 0.15, z, 'oak'); plank(a, 4.86, 0.74, 0.822, ZS + 0.19, ZS + 0.21, 'pine'); for (const u of [2.56, 3.72, 4.82]) for (const d of [ZS + 0.2, z - 0.07]) plank(u - 0.028, u + 0.028, 0, 0.822, d, d + 0.056, 'pine'); for (const u of [3.72, 4.82]) plank(u - 0.015, u + 0.015, 0.16, 0.2, ZS + 0.25, z - 0.07, 'pine'); plank(a, 4.82, 0.16, 0.2, z - 0.06, z - 0.03, 'pine');
      plank(3.77, 4.83, 1.65, 2.39, z - 0.035, z, 'pine');
    }, () => {                                                                     // the stream: a low rim, a cobbled bed, flat rocks to hide under, one small cascade
      const path = (x, y) => '#f0e4cb'; oval('stone', A, B, [[0.6, 0.004], [0.24, 0.006]], path, 72, { cast: false }); oval('stone', A, B, [[0.24, 0], [0.24, 0.09], [0.2, 0.11]], '#fff4dd'); oval('frieze', A, B, [[0.19, 0.1], [0.19, 0.38]], '#fff6e0', 72, { uv: true }); oval('stone', A, B, [[0.19, 0.38], [0.24, 0.4], [0.27, 0.43], [0.27, 0.47], [0.24, RIM], [0.02, RIM], [-0.03, 0.48], [-0.04, 0.42], [-0.04, 0.02]], '#fff4dd');
      const P = [], N = [], I = [], rows = 9, seg = 56; for (let r = 0; r <= rows; r++) for (let i = 0; i <= seg; i++) { const a = i / seg * 6.28319, k = r / rows, x = Math.cos(a) * A * k, z = Math.sin(a) * B * k; P.push(x, 0.05 + 0.03 * Math.sin(x * 2.1) * Math.cos(z * 2.6) + 0.12 * S(k, 0.75, 1), ZC + z); N.push(0, 1, 0); if (r < rows && i < seg) { const p = r * (seg + 1) + i, q = p + seg + 1; I.push(p, p + 1, q, q, p + 1, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); shade = [[-0.95, 1.05, 0.2, 0.3, ZC - 0.45, ZC + 0.75]]; add('wetpebble', g, '#efe9d6', { cast: true });
      const stone = '#c9a884', wet = '#a08a70', slabRock = (x, z, a, b, k, ry, y = 0.27, tilt = 0, t = stone) => { const q = c.rock(a, 0.055, b, k, 26); q.rotateX(tilt); q.rotateY(ry); q.translate(x, y, ZC + z); add('wetrock', q, t); }, under = (x, z, a, b, d, k) => { const q = c.rock(a, b, d, k, 12); q.rotateY(k); q.translate(x, 0.1, ZC + z); add('wetrock', q, wet); };
      slabRock(0.05, 0.15, 1.02, 0.6, 3, 0.2, 0.285, 0.05); for (const [x, z, a] of [[-0.68, -0.16, 0.18], [0.76, -0.14, 0.19], [0.12, -0.36, 0.19], [-0.74, 0.5, 0.14]]) under(x, z, a, 0.15, a * 0.85, x * 7 + 2);          // the big flat rock: the hellbender's den, open towards her
      slabRock(2.25, -0.65, 0.5, 0.36, 5, -0.5, 0.25, -0.08); under(2.0, -0.82, 0.17, 0.14, 0.15, 8); under(2.62, -0.52, 0.15, 0.13, 0.14, 9); slabRock(-1.8, 1.12, 0.44, 0.32, 7, 0.7, 0.24); under(-1.98, 0.94, 0.15, 0.12, 0.14, 4); under(-1.6, 1.3, 0.13, 0.12, 0.12, 5); slabRock(1.25, 1.35, 0.4, 0.27, 11, 0.3, 0.22, 0.04, '#b9a186'); under(1.05, 1.42, 0.13, 0.11, 0.11, 6); under(1.48, 1.28, 0.12, 0.11, 0.11, 7);
      for (const [x, y, z, a, b, d, k] of [[-3.06, 0.3, -0.46, 0.54, 0.48, 0.5, 1], [-3.0, 0.3, 0.6, 0.5, 0.42, 0.46, 2], [-3.42, 0.44, 0.06, 0.34, 0.47, 0.52, 6], [-2.55, 0.18, -1.0, 0.34, 0.29, 0.3, 11], [-2.4, 0.16, 1.18, 0.28, 0.24, 0.26, 12], [2.95, 0.18, 0.86, 0.33, 0.27, 0.28, 13], [3.2, 0.16, 0.36, 0.22, 0.24, 0.22, 17], [0.5, 0.12, 1.78, 0.22, 0.2, 0.17, 14], [-0.65, 0.12, -1.62, 0.26, 0.21, 0.2, 15], [1.05, 0.12, -1.4, 0.2, 0.17, 0.17, 16], [-1.3, 0.1, -1.25, 0.15, 0.14, 0.13, 18]]) rock(x, y, ZC + z, a, b, d, k, (px, py) => py > 0.66 ? '#a9b184' : stone, k, {}, 20);
      for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, k = 0.25 + 0.68 * Math.sqrt(rnd()), x = Math.cos(a) * A * k, z = Math.sin(a) * B * k, q = 0.035 + rnd() * 0.06; if (Math.abs(x - 0.05) < 1.15 && Math.abs(z - 0.2) < 0.75) continue; const g = c.rock(q, q * 0.6, q * 0.85, i, 7); g.translate(x, 0.075 + 0.1 * S(k, 0.75, 1), ZC + z); add('wetrock', g, ['#d9c5a4', '#a78a6c', '#8f8672', '#c7b698'][i % 4]); pebbles.push([x, z, q, 0.075 + 0.1 * S(k, 0.75, 1), q * 0.6]); }
      tube('bark', [[1.75, 0.3, ZC - 1.62], [2.2, 0.4, ZC - 1.32], [2.75, 0.44, ZC - 1.12], [3.3, 0.6, ZC - 0.62]], t => 0.075 - 0.03 * t, '#d9c3a0', {}, 22, 9); tube('bark', [[2.55, 0.43, ZC - 1.18], [2.62, 0.62, ZC - 1.3], [2.8, 0.78, ZC - 1.34]], t => 0.035 - 0.02 * t, '#d9c3a0', {}, 10, 7);
      for (const [x, y, z, q] of [[-3.3, 0.42, -0.72, 0.8], [-3.25, 0.42, 0.86, 0.72], [-3.55, 0.42, 0.42, 0.78], [3.38, 0.36, 0.62, 0.5]]) bush('fern', x, y, ZC + z, 11, q, 0.2, 1.25, '#e6ffd6'); for (const [x, z] of [[3.18, 0.62], [3.05, -0.98], [-2.1, 1.42]]) bush('grass', x, 0.24, ZC + z, 5, 0.5, 0, 0.5, '#e2ffc8'); bush('split', -3.5, 0.45, ZC - 0.2, 6, 0.6, 0.3, 1.1, '#e2ffd8');
      for (const [x, z, n] of [[-3.02, 1.02, 5], [-2.86, -1.02, 6], [3.0, 1.06, 5], [3.42, -0.42, 4]]) for (let i = 0; i < n; i++) { const a = i * 2.4 + x, l = 0.08 + 0.1 * rnd(), px = x + Math.cos(a) * l, pz = ZC + z + Math.sin(a) * l, h = 0.55 + 0.16 * rnd(); tube('plain', [[x, 0.3, ZC + z], [(x + px) / 2, 0.3 + (h - 0.3) * 0.6, (ZC + z + pz) / 2], [px, h, pz]], 0.005, '#6f9a45', {}, 5, 4); for (let k = 0; k < 6; k++) { const g = new THREE.SphereGeometry(1, 6, 4); g.scale(0.011, 0.004, 0.024); g.translate(0, 0, 0.024); g.rotateX(-0.35); g.rotateY(k * 1.047); g.translate(px, h, pz); add('plain', g, '#f6cf33'); } const g = new THREE.SphereGeometry(0.011, 7, 5); g.translate(px, h + 0.004, pz); add('plain', g, '#c98a1c'); }   // yellow flowers at the water's edge
    }, () => { flush('room', room); buildExtras(); }, () => { folks(F, G2K); });
  }

  /* ── Who lives here ─────────────────────────────────────────────── */
  const pebbles = [], bed = (x, z) => { let y = 0.05 + 0.03 * Math.sin(x * 2.1) * Math.cos(z * 2.6) + 0.12 * S(Math.hypot(x / A, z / B), 0.75, 1); for (const [a, b, q, h, t] of pebbles) { const d = Math.hypot((x - a) / q, (z - b) / q / 0.85); if (d < 1) y = Math.max(y, h + t * Math.sqrt(1 - d * d)); } return y; };
  const BED = { name: 'Ozark Hellbender', side: 'c', ground: bed, top: bed, W: WET, M: new THREE.Matrix4().makeTranslation(0, 0, ZC) }; let L = null, G2 = null;
  function folks(F, G2K) {
    const looks = makeKinds(F.rnd); L = makeLife({ THREE, F, looks, homes: HOMES, room, FL, night: () => !I.on, mud: () => mud.value, sound: c.sound, stream: BED, halo: c.halo });
    for (const h of [BED, ...HOMES]) tasks.push(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(h.M); g.matrix.elements[13] += FL; room.add(g); g.updateMatrixWorld(true); L.settle(h, g, h === BED ? V(0.6, H, ZC + 0.8) : V(0.25, TOP - SILL - 0.05, -0.3).applyMatrix4(g.matrixWorld), h === BED ? '#2c5a55' : h.murk || '#5c8a8c'); });
    tasks.push(() => { K = makeCare({ THREE, c, room, stage, FL, L, F, HOMES, BED, NOOK, X, ZS, ZN, ZC, A, B, WET, SILL, spun, inward, nightly, EYE, homeAt, SWITCH, put, flush: () => flush('room', room) }); });
    tasks.push(() => { N = makeSigns({ THREE, c, room, FL, SILL, ZC, A, B, X, ZN, spun, inward, night: () => !I.on }, K); });
    { const more = () => { if (G2.paint()) tasks.unshift(more); }; more.light = true; tasks.push(() => { G2.prep('iguana'); }, more, () => G2.move(), () => { G2.prep('turtle'); }, more, () => G2.swim()); }
    tasks.push(() => { T3 = makeTadpoles({ THREE, c, room, FL, L, I, EYE, nightly }, K); });
    tasks.push(() => { G3 = makeNight({ THREE, c, room, FL, L, I, ZS, ZN, ZC, A, B, H, WET, BED, day, nightly, homeAt, dark: () => !I.on, lights: (on, quiet) => { I.on = on; quiet || c.sound('click'); }, ripple: (x, z) => RING.value.set(x, z, 0, 0) }, K); });
  }

  /* What moves or glows: water, sky, lamps, switch */
  const toned = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
  let knob = null; const orb = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), lampHalo = new THREE.PointsMaterial({ map: c.halo, size: 1.5, color: '#ffe2b0', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const mud = { value: 0, to: 0 }; c.mud = mud; const FL0 = c.flow || {}, brook = { fl: { value: 1 }, rt: { value: 0 } }, rain = { n: { value: 1 }, rt: { value: 0 }, m: null };                                                // how brown the big stream is, 0 to 1: the filter in the basement keeps it clear
  const RING = { value: new THREE.Vector4(0, 0, 9, 0) };                           // where a tap touched the water: x, z, seconds since
  /** Soft rain in the frogs' homes: a black pipe with little nozzles under each roof, and drops that end where they meet a leaf, a stone or the ground. The valve in the basement sets how much falls. */
  function buildRain() {
    const H1 = HOMES.filter(h => h.top && !/Green Toad|Crested/.test(h.name) && (h.pools?.length || h.cups?.length || h.run)), N1 = 170, P = [], Q = [], I1 = [], q = V(0, 0, 0), m = new THREE.Matrix4(), up = HIGH - 0.1; if (!H1.length) return;
    const pipe = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 3.3, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#20292a' }), H1.length), nose = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.011, 0.045, 8), pipe.material, H1.length * 5);
    H1.forEach((h, i) => { pipe.setMatrixAt(i, m.makeTranslation(0, up + 0.03, -0.6).premultiply(h.M).premultiply(new THREE.Matrix4().makeTranslation(0, FL, 0))); for (let j = 0; j < 5; j++) nose.setMatrixAt(i * 5 + j, m.makeTranslation(-1.3 + j * 0.65, up, -0.6).premultiply(h.M).premultiply(new THREE.Matrix4().makeTranslation(0, FL, 0)));
      for (let j = 0; j < N1; j++) { const x = (Math.random() - 0.5) * 3.1, z = -0.1 - Math.random() * 1.15, g = Math.max(0, h.top(x, z)), k = Math.random(), a = P.length / 3; if (g > up - 0.3) continue; q.set(x, g, z).applyMatrix4(h.M); const y0 = q.y + FL, side = V(1, 0, 0).transformDirection(h.M); for (const s of [-1, 1]) for (const e of [0, 1]) { P.push(q.x, y0, q.z); Q.push(s, e, k, up - g); S1.push(side.x, side.z, (j + 0.5) / N1); } I1.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('sd', new THREE.Float32BufferAttribute(S1, 3)); g.setIndex(I1); g.computeBoundingSphere();
    rain.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { n: rain.n, rt: rain.rt, day }, vertexShader: `uniform float n, rt; attribute vec4 q; attribute vec3 sd; varying float a; varying vec2 u; void main() { float f = fract(rt * (1.15 + .3 * q.z) + q.z * 7.), hit = smoothstep(.93, .97, f), on = step(sd.z, n < 1. ? .34 * n : .34 + .78 * (n - 1.)) * step(.03, n), big = .75 + .35 * n + .5 * max(0., n - 1.2); float y = q.w * (1. - min(1., f / .95)); vec3 p = position; float wide = mix(.0042, .026, hit) * big, tall = mix(.15, .014, hit) * big; p.xz += sd.xy * q.x * wide * on; p.y += min(q.w, y + q.y * tall * on) + .004; u = vec2(q.x, q.y); a = on * mix(.85, .8 * (1. - smoothstep(.97, 1., f)), hit); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, fragmentShader: `uniform float day; varying float a; varying vec2 u; void main() { gl_FragColor = vec4(mix(vec3(.2, .3, .42), vec3(.86, .95, 1.), day), a * (1. - abs(u.x) * .6) * (1. - .7 * u.y)); }` }));
    rain.m.renderOrder = 4; room.add(pipe, nose, rain.m);
  }
  const S1 = [];
  function flowStep(dt) {
    if (I.ready && !rain.m && !rain.no) { rain.no = true; buildRain(); } const e = (u, to, k = 1.2) => { u.value += (to - u.value) * (1 - Math.exp(-dt * k)); };
    const k0 = FL0.stream ?? 1; e(brook.fl, Math.min(1.85, k0)); { const f = brook.fl.value, over = Math.max(0, f - 1.2) / 0.65; brook.rt.value = (brook.rt.value + dt * (0.06 + 0.94 * f + 1.3 * over)) % 1000; brook.over = over;
      // the water stands lower with little of it, and up to the brim with too much; then it slops over onto the floor
      if (I.pool) I.pool.position.y = f < 1 ? -0.1 * (1 - f) : 0.1 * Math.min(1, (f - 1) / 0.7) + 0.006 * over * Math.sin(time.value * 5); c.mop?.()?.splash('stream', 'amph', Math.max(0, k0 - 1.25) / 0.6, [1.75, RIM + 0.02, ZC + B * 0.885 + 0.22, 1.1, 0.12], [1.85, ZC + B * 0.885 + 0.86, 0.8], dt, '#1d150a'); } e(rain.n, Math.min(1.9, FL0.frogs ?? 1)); rain.rt.value = (rain.rt.value + dt) % 1000;
  }
  function buildExtras() {
    const BK = globalThis.HERP?.BRIM, WL = { value: 0 }, WY = { value: FL + WET }; let SH = null, banded = [];
    if (BK?.glsl?.head.includes('wetEdge')) try { const from = [mats.wetrockroom, mats.rockroom, mats.wetpebbleroom, mats.stoneroom, mats.barkroom].filter(Boolean);
      SH = BK.bake({ meshes: room.children.filter(o => o.isMesh && from.includes(o.material)), x0: -A - 0.06, x1: A + 0.06, z0: ZC - B - 0.06, z1: ZC + B + 0.06, y: FL + WET, n: 256, reach: 0.3, deep: 0.4, walls: false, ceil: 0.5 });
      for (const k of ['wetrockroom', 'rockroom', 'barkroom', 'stoneroom']) if (mats[k]) { BK.band(mats[k], { y: WY, rect: [-A, A, ZC - B, ZC + B], round: true, dark: 0.2, rise: 0.035, fog: 0, line: 0.09, time }); banded.push(mats[k].userData.wet); } } catch (e) { console.warn('shore', e); SH = null; }
    room.userData.wet = { shore: SH, bands: banded };
    const water = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, defines: SH ? { SHORE: 1 } : {}, uniforms: { t: time, day, map: { value: tex.ripple }, ring: RING, mud, ...brook, wl: WL, ...(SH ? BK.glsl.uniforms(SH, BK.noise, { foam: 0.5, rings: 0.8, tint: '#eef5f0', time }) : {}) },
      vertexShader: 'varying vec3 w; varying float e, dp; attribute float edge, dep; void main() { w = position; e = edge; dp = dep; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float t, day, mud, fl, rt, wl; uniform vec4 ring; varying vec3 w; varying float e, dp;
#ifdef SHORE
${SH ? BK.glsl.head : ''}
#endif
        void main() { vec2 p = w.xz * .42; vec2 n = texture2D(map, p * vec2(1., 1.3) - vec2(rt * .07, .012 * rt)).xy + texture2D(map, p * 1.9 - vec2(rt * .11, -.02 * rt)).xy - 1.; n *= fl < 1. ? .12 + .88 * fl : 1. + 1.5 * (fl - 1.);
          float run = texture2D(map, p * vec2(.45, 2.1) - vec2(rt * .16, 0.)).x + texture2D(map, p * vec2(.8, 3.4) - vec2(rt * .24, .3)).y - 1., foam = smoothstep(.76 - .13 * fl, .94 - .13 * fl, run + .5) * clamp((fl - .55) * .55, 0., .8);
          vec2 r = w.xz - ring.xy; float d = length(r), q = exp(-pow((d - ring.z * .55) * 9., 2.)) * exp(-ring.z * 1.6); n += normalize(r + 1e-4) * q * .9;
#ifdef SHORE
          wetLift = wl; wetRipple(w.xz, n);
#endif
          vec3 v = normalize(cameraPosition - w), N = normalize(vec3(n.x * .55, 1., n.y * .55)); float f = pow(1. - max(dot(v, N), 0.), 4.); vec3 R = reflect(-v, N);
          float s = smoothstep(.55, .95, R.y), g = pow(max(0., 1. - abs(n.x + n.y) * 6.), 4.) * .8;
          vec3 c = mix(vec3(.02, .035, .07), vec3(.04, .26, .28), day) + mix(vec3(.05, .09, .17), vec3(.75, .9, .95), day) * (f * .75 + s * .10) + g * mix(vec3(.02, .05, .08), vec3(.42, .52, .44), day);
          float cloud = .5 + .5 * texture2D(map, p * .35 - vec2(t * .02, 0.)).x; c = mix(c, mix(vec3(.05, .04, .03), vec3(.34, .25, .11), day) * (.7 + .6 * cloud) + f * .2 * day, mud * .85); c = mix(c, vec3(.92, .97, .97) * (.12 + .88 * day), foam); gl_FragColor = vec4(c, clamp(foam * .85 + .17 + f * .5 + g * .35 + q * .35 + smoothstep(.93, 1., e) * .12 + mud * (.3 + .22 * cloud), 0., .9));
#ifdef SHORE
          { float a = gl_FragColor.a; wetEdge(w.xz, c, a, vec3(.12 + .88 * day)); gl_FragColor = vec4(c, a); }
#endif
#ifdef PONDS
          { float lap = .5 + .5 * sin(t * 1.15 + (n.x + n.y) * 4. + w.x * 9. - w.z * 6.), ed = dp - .002 - .009 * lap, a = gl_FragColor.a * smoothstep(0., .02, ed) * (1. - smoothstep(.9, .936, e)), gl = (1. - smoothstep(0., .0045, abs(ed - .0035))) * (.25 + .3 * lap) * step(dp, .5);
            gl_FragColor = vec4(mix(c, vec3(.92, .97, .97) * (.12 + .88 * day), gl), max(a, gl * .75)); }
#endif
${toned}
}` });
    const P = [0, FL + WET, ZC], E = [0], I = []; const seg = 64; for (const k of [0.6, 1]) for (let i = 0; i < seg; i++) { const a = i / seg * 6.28319; P.push(Math.cos(a) * (A - 0.03) * k, FL + WET, ZC + Math.sin(a) * (B - 0.03) * k); E.push(k); } for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; I.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + seg + i, 1 + j, 1 + seg + j, 1 + seg + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); const pool = new THREE.Mesh(g, water); pool.renderOrder = 2; room.add(pool); I.pool = pool; pool.onBeforeRender = () => { WL.value = pool.position.y; WY.value = FL + WET + pool.position.y; for (const u of banded) u.uWetY.value[0] = WY.value; };
    // Still water, running water and the surface of the ponds in the homes, all in one
    { const P2 = [], E2 = [], D2 = [], I2 = [], q = V(0, 0, 0), put = (h, x, y, z, e, d = 1) => { q.set(x, y, z).applyMatrix4(h.M); P2.push(q.x, q.y + FL, q.z); E2.push(e); D2.push(d); return E2.length - 1; }, disc = (h, x, z, rx, rz, y, f = null) => { const n = 28, K = f ? [0.3, 0.55, 0.75, 0.9, 1.04] : [1], d = (px, pz, k) => f ? Math.max(-0.03, y - f(px, pz)) : 0.04 * (1 - k * k), o = put(h, x, y, z, 0, d(x, z, 0));
        K.forEach((k, r) => { for (let i = 0; i < n; i++) { const t = i / n * 6.28319, px = x + Math.cos(t) * rx * k, pz = z + Math.sin(t) * rz * k; put(h, px, y, pz, 0.9 * k, d(px, pz, k)); const a = o + 1 + r * n + i, b = o + 1 + r * n + (i + 1) % n; if (r) I2.push(a - n, b, a, a - n, b - n, b); else I2.push(o, b, a); } }); };
      for (const h of HOMES) { for (const [x, z, a, b2, y] of h.pools) disc(h, x, z, a, b2, y, h.bed || h.top || h.ground); for (const [x, y, z, r0] of h.cups) disc(h, x, z, r0, r0, y); if (h.W && h.W < HIGH) { const o = put(h, -1.75, h.W, -1.45, 0); put(h, 1.75, h.W, -1.45, 0); put(h, -1.75, h.W, -0.03, 0); put(h, 1.75, h.W, -0.03, 0); I2.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } if (h.run) for (let i = 0; i <= 24; i++) { const x = -1.75 + 3.5 * i / 24, z = h.run.z(x), z1 = Math.min(-0.04, z + h.run.w), o = put(h, x, h.run.y, z - h.run.w, 0.9, 0); put(h, x, h.run.y, (z - h.run.w + z1) / 2, 0.4, 0.035); put(h, x, h.run.y, z1, 0.9, 0); if (i < 24) I2.push(o, o + 1, o + 3, o + 3, o + 1, o + 4, o + 1, o + 2, o + 4, o + 4, o + 2, o + 5); } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('edge', new THREE.Float32BufferAttribute(E2, 1)); g2.setAttribute('dep', new THREE.Float32BufferAttribute(D2, 1)); g2.setIndex(I2); const m2 = water.clone(); m2.defines = { PONDS: 1 }; room.userData.wet.ponds = m2; room.userData.wet.water = water; Object.assign(m2.uniforms, { t: time, day, map: { value: tex.ripple }, ring: { value: new THREE.Vector4(0, 0, 9, 0) }, mud: { value: 0 }, fl: { value: 0.5 }, rt: time }); m2.side = THREE.DoubleSide; const ponds = new THREE.Mesh(g2, m2); ponds.renderOrder = 2; room.add(ponds); }
    // The little cascade runs down between the rocks at the far end
    const fall = new THREE.PlaneGeometry(0.44, 1, 6, 14), p = fall.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i), u = p.getX(i) * (1 + v * 0.5); p.setXYZ(i, -3.3 + 0.12 * v + 0.5 * Math.pow(v, 0.7) - Math.abs(u) * 0.1, FL + 0.92 - 0.56 * Math.pow(v, 1.7), ZC + 0.05 + u); } fall.computeVertexNormals();
    const stream = new THREE.Mesh(fall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, day, map: { value: tex.ripple }, mud, ...brook }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D map; uniform float t, day, mud, fl, rt; varying vec2 u; void main() { float n = texture2D(map, vec2(u.x * .55, u.y * .5 + rt * .55)).x + texture2D(map, vec2(u.x * .9 + .3, u.y * .35 + rt * .8)).y - 1.; float w = .5 * clamp(.1 + .66 * fl, 0., 1.), a = smoothstep(0., .18, w - abs(u.x - .5) + .0001) * step(.02, fl) * smoothstep(1., .9, u.y); gl_FragColor = vec4(mix(vec3(.06, .1, .17), vec3(.72, .86, .86), day) * mix(vec3(1.), vec3(.72, .55, .32), mud) * (.8 + n * 1.4), a * clamp(.5 + n * 1.5, .15, .92)); 
${toned}
}` })); stream.renderOrder = 3; room.add(stream);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(LIGHTWELL.x * 2, LIGHTWELL.z * 2).rotateX(Math.PI / 2).translate(0, FL + H + LIGHTWELL.up, ZC), new THREE.ShaderMaterial({ uniforms: { t: time, day, map: { value: tex.ripple } }, vertexShader: 'varying vec3 w; void main() { w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D map; uniform float t, day; varying vec3 w; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() { vec2 p = w.xz; float n = texture2D(map, p * .035 + t * .0022).x + texture2D(map, p * .09 - t * .003).y * .5; vec3 d = mix(vec3(.3, .62, 1.08), vec3(1.5, 1.5, 1.45), smoothstep(.62, .95, n)); vec2 q = p * 2.6, i = floor(q); float k = h(i), s = smoothstep(.16, 0., length(fract(q) - vec2(.2 + .6 * h(i + 3.), .2 + .6 * h(i + 7.)))) * step(.55, k) * (.7 + .3 * sin(t * (1. + k * 2.) + k * 40.));
      gl_FragColor = vec4(mix(vec3(.012, .022, .06) + s * vec3(1., .95, .8), d, day), 1.); 
${toned}
}` })); room.add(sky);
    const gs = GLOBES.map(q => new THREE.SphereGeometry(0.21, 20, 14).translate(q.x, q.y + FL, q.z)), whole = joinPlain(gs), globes = new THREE.Mesh(whole, orb); room.add(globes); const pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(GLOBES.map(q => V(q.x, q.y + FL, q.z))), lampHalo); room.add(pts);
    const panes = []; for (const h of HOMES) { const g2 = new THREE.PlaneGeometry(h.w, TOP - SILL); g2.rotateY(spun[h.side]); g2.translate(...onWall(h.side, h.at, FL + (SILL + TOP) / 2, -0.03)); panes.push(g2); } const pg = joinPlain(panes, true), pane = new THREE.Mesh(pg, sheen); pane.renderOrder = 4; room.add(pane);
    // The switch: a small golden frog on a lily pad. It sits up when the lights are on and leans down when they are off.
    knob = new THREE.Group(); const gold = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), bits = [], ball = (x, y, z, a, b, d, tint) => { const s = new THREE.SphereGeometry(1, 12, 9); s.scale(a, b, d); s.translate(x, y, z); const q = C(tint), n = s.attributes.normal, k = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const l = 0.72 + 0.4 * n.getY(i) - 0.18 * n.getZ(i); k.set([q.r * l, q.g * l, q.b * l], i * 3); } s.setAttribute('color', new THREE.BufferAttribute(k, 3)); bits.push(s); };
    ball(0, 0, 0, 0.05, 0.062, 0.035, '#f2b632'); ball(0, 0.052, -0.008, 0.042, 0.03, 0.032, '#f7c445'); for (const s of [-1, 1]) { ball(s * 0.026, 0.078, -0.016, 0.0135, 0.0135, 0.0135, '#f7c445'); ball(s * 0.027, 0.08, -0.028, 0.007, 0.007, 0.005, '#241a08'); ball(s * 0.052, -0.035, 0, 0.022, 0.04, 0.022, '#e0a124'); ball(s * 0.07, -0.066, 0.006, 0.028, 0.009, 0.014, '#e0a124'); ball(s * 0.055, 0.01, 0.004, 0.026, 0.009, 0.01, '#e0a124'); ball(s * 0.08, 0.022, 0.008, 0.012, 0.012, 0.008, '#f7c445'); }
    const fg = new THREE.Mesh(joinPlain(bits, true, true), gold); knob.add(fg); knob.position.set(SWITCH.x, FL + SWITCH.y, ZS - 0.055); room.add(knob); knob.userData.gold = gold;
    // A turtle above the way back
    const tc = c.toTexture(canvas(128, 128, g3 => { g3.fillStyle = '#2f6a5b'; g3.beginPath(); g3.arc(64, 64, 62, 0, 7); g3.fill(); g3.strokeStyle = '#f6eed9'; g3.lineWidth = 6; g3.beginPath(); g3.arc(64, 64, 56, 0, 7); g3.stroke(); g3.save(); g3.translate(64, 66); g3.scale(200, -200); g3.fillStyle = '#f6eed9'; g3.beginPath(); c.turtle().forEach(q => g3.lineTo(q.x, q.y)); g3.fill(); g3.restore(); }), true, false), badge = new THREE.Mesh(new THREE.CircleGeometry(0.24, 28), new THREE.MeshBasicMaterial({ map: tc, fog: false, color: '#e8e8e8' })); badge.position.set(0, FL + 3.02, ZS - 0.06); badge.rotation.y = Math.PI; room.add(badge); badge.userData.dim = true; nightly.push(badge.material);
  }
  const nightly = []; let K = null, N = null, G3 = null, T3 = null;
  function joinPlain(list, uv = false, col = false) { const out = new THREE.BufferGeometry(), keys = [['position', 3], ...(uv ? [['uv', 2]] : []), ...(col ? [['color', 3]] : [])], n = list.reduce((s, g) => s + g.index.count, 0); for (const [k, z] of keys) { const a = new Float32Array(n * z); let o = 0; for (const g of list) { const s = g.attributes[k].array; for (const i of g.index.array) { for (let q = 0; q < z; q++) a[o + q] = s[i * z + q]; o += z; } } out.setAttribute(k, new THREE.BufferAttribute(a, z)); } return out; }

  /* ── Walls to walk into ──────────────────────────────────────────── */
  const solids = c.solids, solid = (x0, x1, z0, z1, o = {}) => { const s = { x0, x1, z0, z1, on: true, ...o }; solids.push(s); return s; };
  const north = solids.find(s => s.x0 < -10 && s.x1 > 10 && s.z0 < -9 && s.z1 === -7); north.x1 = -0.96; solid(0.96, north.x1 + 14, north.z0, north.z1); Object.assign(north, { z0: Z1 }); solids.at(-1).z0 = Z1;
  for (const s of [-1, 1]) { solid(Math.min(s * W1, s * 13), Math.max(s * W1, s * 13), Z2 - 0.3, Z1); solid(Math.min(s * 0.98, s * 13), Math.max(s * 0.98, s * 13), ZS, Z2); if (s < 0 && c.west) { solid(-10.98, -X, ZN, -16.5); solid(-10.98, -X, -15.2, ZS); } else solid(Math.min(s * X, s * 13), Math.max(s * X, s * 13), ZN, ZS); } solid(-13, 13, ZN - 2, ZN);
  const gate = z => ({ s: solid(-1, 1, z - 0.1, z + 0.1), z }), outerGate = gate(Z1 + 0.12), innerGate = gate(Z2 - 0.15), setGate = (g, shut) => { g.s.on = shut; g.s.z0 = shut ? g.z - 0.1 : 999; g.s.z1 = shut ? g.z + 0.1 : 999.1; };   // an open door is out of the way altogether, also for finding a path
  for (const [x, z] of COLUMNS) solid(x - 0.22, x + 0.22, z - 0.22, z + 0.22); for (const [x, z] of BENCHES) solid(x - 0.95, x + 0.95, z - 0.23, z + 0.23, { top: 0.45 }); for (const [x, z] of POTS) solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45);
  for (const [a, b] of [[0.98, 0.35], [0.82, 0.66], [0.55, 0.88], [0.25, 0.99]]) solid(-(A + 0.27) * a, (A + 0.27) * a, ZC - (B + 0.27) * b, ZC + (B + 0.27) * b, { on: false, top: 0.5 });     // for finding a way round; the oval itself is met in step()
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 6.28319; c.nodes.push([Math.cos(a) * (A + 1.25), ZC + Math.sin(a) * (B + 1.2)]); } c.nodes.push([0, ZS - 1.4], [0, ZN + 1.8]); for (const q of [-1, 1]) c.nodes.push([q * 7.2, ZS - 1.9], [q * 7.2, ZC], [q * 7.2, ZN + 1.8]);

  /* ── The way in and out ──────────────────────────────────────────── */
  const I = { away: false, at: 'hall', free: '', seq: null, out: 0, in: 0, green: 0, tint: 1, go: [], auto: false, on: true, ready: false, lean: 0, n: 0, dusk: null };
  const SLIDE = 0.82, near = (z, far) => Math.abs(player.x) < 1.45 && Math.abs(player.z - z) < far;
  function setOuter(k) { const e = S(k, 0, 1); for (const { G, s } of TOUR.leaves) G.position.x = s * (1.1 + SLIDE * e); for (const { G, s } of outer) G.position.x = s * (0.55 + SLIDE * e); for (const [m, o] of c.washes) m.material.opacity = o * (1 - e); for (const m of c.pulse) m.visible = k === 0; lock.visible = far.visible = I.away || k > 0; setGate(outerGate, k < 0.6); }
  function setInner(k) { const e = S(k, 0, 1); for (const { G, s } of inner) G.position.x = s * (0.55 + 1.06 * e); setGate(innerGate, k < 0.6); }
  function setTint(k) { I.tint = k; glass.opacity = 0.16 + 0.84 * k; room.visible = I.away && (k < 1 || I.in > 0 || I.at === 'room'); }
  function setLamp(k) { I.green = k; beacon.color.copy(RED).lerp(GREEN, k).multiplyScalar(1.15); halo.color.copy(RED).lerp(GREEN, k); beaconTone.value.copy(RED).lerp(GREEN, k); shine(); }
  /** While the doors are shut the lamps go down and the red or green light fills the place. */
  function shine() { const q = I.seq, k = I.glow = q && q.shut ? S(q.t, 0, 0.3) * (1 - S(q.t, 1.5, 2.2)) : 0; lamp.value.setScalar(1 - 0.62 * k); wash.value.copy(beaconTone.value).multiplyScalar(0.55 + 0.9 * k); halo.opacity = 0.6 + 0.4 * k; strip.color.setScalar(1.6 - 1.1 * k); toneDoors(); }
  /** The switch-over, while every door is shut: from here on only one of the two scenes is drawn. */
  function cross(away) { if (I.away === away) return; I.away = away; (away ? stage : c.scene).add(lock, far, c.footprint); if (away) c.lower(); c.calm(); }
  /** One pass through the airlock. In: about two and a half seconds, with mist. Back: just the light. */
  function pass(to) { I.seq = { to, t: 0, shut: false }; I.free = ''; c.sound('door'); }
  function updatePass(dt) {
    const q = I.seq, inn = q.to === 'room', back = inn ? 'out' : 'in'; if (I[back] > 0) { if (inn) I.out = Math.max(0, I.out - dt / 0.5), setOuter(I.out); else I.in = Math.max(0, I.in - dt / 0.5), setInner(I.in); if (I[back] > 0) return void (inn && (mist.value = 0.35 * (1 - I.out), fog.visible = true)); }
    const was = q.t, past = v => was < v && q.t >= v || was === 0 && v === 0; if (!q.shut) { q.shut = true; if (inn) cross(true); else setTint(1); I.held = 0; c.sound(inn ? 'air' : 'click'); }
    if (!inn && !c.claim('hall')) { I.held = (I.held || 0) + dt; mist.value = Math.max(mist.value, 0.85 * S(I.held, 0, 0.9)); fog.visible = true; if (c.live()) setLamp(Math.max(0, I.green - dt * 1.6)); return; }   // the frogs let go, and the hall comes back, behind shut doors
    if (inn && !I.ready && q.t > 0.9) { q.t = 0.9; return; } q.t += dt;          // the light stays red until the room is ready
    if (inn) { mist.value = S(q.t, 0, 0.3) * (1 - 0.35 * S(q.t, 1.2, 1.6)); mist.value = Math.max(mist.value, 0.35 * (1 - S(q.t, 0, 0.5))); fog.visible = true; setLamp(S(q.t, 0.8, 1.35)); if (past(0.7)) c.sound('air'); if (past(1.1)) c.sound('croak'); setTint(1 - S(q.t, 1, 1.6)); if (q.t > 1.6 || q.t > 1.55 && c.still()) { I.free = 'room'; c.sound('door'); } }
    else { setLamp(S(q.t, 0.35, 0.85)); if (past(0.8)) c.sound('click'); if (q.t > 1) { cross(false); I.free = 'hall'; c.sound('door'); } }
    if (I.free) { I.seq = null; shine(); }
  }
  const calmBusy = () => c.busy();
  function step(dt) {
    time.value += dt; build(dt); if (I.away) flowStep(dt); if (!I.seq && mist.value > 0) { mist.value = Math.max(0, mist.value - dt * 1.1); fog.visible = mist.value > 0.01; } RING.value.z += dt; const paused = c.paused(), walks = c.gliding();
    if (I.away) { if (!paused) { c.move(dt); aroundStream(); } }
    // Easy to get into: close to a doorway, the way bends gently to its middle
    if (!walks && !paused && dt > 0) for (const z of [Z1 + 0.15, Z2 - 0.15]) if (Math.abs(player.z - z) < 1 && Math.abs(player.x) < 1.35 && Math.abs(player.vz) > 0.3) player.x += clamp(-player.x, -1, 1) * Math.min(1, dt * 3.2) * (1 - Math.abs(player.z - z) * 0.5);
    const facesSouth = Math.cos(player.yaw) < -0.3, facesNorth = Math.cos(player.yaw) > 0.3;
    if (I.at === 'hall') { const want = !calmBusy() && (near(-7, I.out > 0 ? 2.5 : 1.95) || I.go.length > 0 && I.go[0].z < -7); slide('out', want, dt); if (player.z < -8.02 && I.out > 0) { I.at = 'lock'; pass('room'); } }
    else if (I.at === 'lock') {
      if (I.seq) updatePass(dt); else { slide(I.free === 'room' ? 'in' : 'out', true, dt); if (I.free === 'room' && player.z > Z1 - 0.85 && facesSouth) pass('hall'); else if (I.free === 'hall' && player.z < Z2 + 0.75 && facesNorth) pass('room'); }
      if (I.free === 'room' && player.z < ZS - 0.35) I.at = 'room'; if (I.free === 'hall' && player.z > -6.75) I.at = 'hall', setLamp(0);
    } else { slide('in', near(ZS, I.in > 0 ? 2.6 : 2.1) || I.go.length > 0 && I.go[0].z > ZS, dt); if (player.z > Z2 + 0.55 && I.in > 0) { I.at = 'lock'; pass('hall'); } }
    lead();
    if (!I.away) return false; if (!paused || I.seq) L?.update(dt, c.camera);
    if (I.at === 'room') { if (I.in === 0 && I.tint < 1) setTint(Math.min(1, I.tint + dt * 2)); else if (I.in > 0 && I.tint > 0) setTint(Math.max(0, I.tint - dt * 3)); lock.visible = I.in > 0 || I.tint < 1; far.visible = true; { const d = TOUR.glass ? 0.3 + 0.62 * day.value : 1; far.shade = (far.shade ?? 1) + (d - (far.shade ?? 1)) * Math.min(1, dt * 3); glass.color.set(TOUR.glass ? '#d5dfd8' : '#07100e').multiplyScalar(far.shade); leafSkin.color.setScalar(far.shade); } } else { if (far.shade !== 1) { far.shade = 1; glass.color.set(TOUR.glass ? '#d5dfd8' : '#07100e'); leafSkin.color.copy(lockSkin.color); } lock.visible = true; if (!I.seq && I.free === 'room') setTint(0); }
    { const w = mud.to; mud.want = Math.max(w, Math.min(0.6, 0.75 * (brook.over || 0))); } if (!paused && mud.value !== mud.want && !calmBusy()) { const v = mud.want - mud.value; mud.value = Math.abs(v) < 0.004 ? mud.want : mud.value + Math.sign(v) * Math.min(Math.abs(v), dt / 9); } lightsStep(dt); view(dt); if (K) { c.viewStep(dt); if (I.at !== 'room') { if (K.busy) K.stop(); if (K.JOB.tool && !K.JOB.load) K.put(); } if (!paused) K.update(dt); } if (!paused) { N?.update(dt, day.value); T3?.update(dt); G2?.T && I.ready && G2.update(dt); } G3?.update(paused ? 0 : dt); c.steps(dt); return true;
  }
  const slide = (k, want, dt) => { const v = clamp(I[k] + (want ? dt / 0.55 : -dt / 0.7), 0, 1); if (v === I[k]) return; if (I[k] === 0) c.sound('door'); I[k] = v; k === 'in' ? (setInner(v), I.at === 'lock' && setTint(0)) : setOuter(v); };
  /** A tap on a door leads her all the way through. Any touch of her own takes over. */
  function lead() {
    if (!I.go.length) return; const g = I.go[0]; if (c.gliding()) { if (I.walk && c.glide() !== I.walk) I.go = []; return; }
    if (I.walk) { const at = Math.hypot(player.x - I.walk.P.x, player.z - I.walk.P.z) < 0.25; I.walk = null; if (!at) { I.go = []; return; } I.go.shift(); if (!I.go.length) return; return; }
    if (Math.hypot(player.vx, player.vz) > 0.25 || c.held()) { I.go = []; return; }
    if (g.when()) { c.walk({ x: g.x, z: g.z, yaw: g.yaw, pitch: g.pitch ?? -0.04 }); I.walk = c.glide(); if (!I.walk) I.go = []; }
  }
  const T = Math.PI, toRoom = () => [{ x: 0, z: -5.15, yaw: 0, when: () => true }, { x: 0, z: -8.75, yaw: 0, when: () => I.out > 0.85 }, { x: 0, z: ZS - 1.55, yaw: 0, pitch: -0.08, when: () => I.free === 'room' && I.in > 0.85 }], toHall = () => [{ x: 0, z: ZS - 1.3, yaw: T, when: () => true }, { x: 0, z: -9.5, yaw: T, when: () => I.in > 0.85 && I.tint < 0.5 }, { x: 0, z: -5.1, yaw: T, when: () => I.free === 'hall' && I.out > 0.85 }];
  function goThrough(list, from) { I.go = list.slice(from); I.walk = null; c.hush(); }
  function aroundStream() { const a = A + 0.27 + player.r, b = B + 0.27 + player.r, x = player.x / a, z = (player.z - ZC) / b, d = Math.hypot(x, z); if (d < 1 && d > 0.01) { player.x = x / d * a; player.z = ZC + z / d * b; } }
  /* At a window she leans in by herself: close to the glass, and just far enough back to see everyone who lives there. Looking around still works; walking or turning away leans back. */
  const EYE = { low: 0.13, calm: 0, k: 0, h: null, at: V(0, 0, 0), from: V(0, 0, 0), zoom: 1, yaw: 0, pitch: 0, one: null, t: 0 }, e1 = V(0, 0, 0), e2 = V(0, 0, 0), e3 = V(0, 0, 0);
  function lookIn(dt) {
    if (c.view.on || c.view.k > 0) { EYE.k = 0; EYE.h = null; return; }
    let best = null; const K0 = EYE.look; if (K0) best = L.places.find(q => q.h === K0.p.h) || K0.p.place; else if (L && I.at === 'room' && !c.gliding() && !c.held() && Math.hypot(player.vx, player.vz) < 0.12) for (const q of L.places) { if (q.h === BED) { if (player.pitch > -0.28 || EYE.h === q && Math.abs(Math.atan2(Math.sin(player.yaw - EYE.yaw), Math.cos(player.yaw - EYE.yaw))) > 0.5) continue; const p = L.centre(q.list[0], e1), d = Math.hypot(p.x - player.x, p.z - player.z), o = Math.atan2(player.x - p.x, player.z - p.z) - player.yaw; if (d < 3.6 && Math.abs(Math.atan2(Math.sin(o), Math.cos(o))) < 0.75) { best = q; break; } continue; } e1.set(player.x, 0, player.z).applyMatrix4(e4.copy(q.group.matrixWorld).invert()); e2.setFromMatrixColumn(q.group.matrixWorld, 2); if (player.pitch > -0.45 && e1.z > 0.6 && e1.z < 2.3 && Math.abs(e1.x) < 1.3 && Math.sin(player.yaw) * e2.x + Math.cos(player.yaw) * e2.z > 0.8) { best = q; break; } }
    if (best && EYE.h !== best && EYE.k < 0.02) { EYE.h = best; EYE.fresh = true; EYE.one = null; EYE.yaw = player.yaw; EYE.pitch = player.pitch; } const want = best && EYE.h === best ? 1 : 0; EYE.k += (want - EYE.k) * (1 - Math.exp(-dt * (want ? 2.2 : 4.5))); if (EYE.k < 0.004) { EYE.k = 0; if (c.camera.zoom !== 1) { c.camera.zoom = 1; c.camera.updateProjectionMatrix(); } if (!want) EYE.h = null; return; }
    if (EYE.h.h === BED) { const p = K0 ? e2.copy(K0.at).applyMatrix4(EYE.h.group.matrixWorld) : L.centre(EYE.h.list[0], e2), ease = EYE.fresh ? 1 : 1 - Math.exp(-dt * 1.4), k = S(EYE.k, 0, 1); EYE.fresh = false; EYE.at.lerp(p, ease); e1.copy(c.camera.position); e2.copy(EYE.at).sub(e1); const yaw = Math.atan2(-e2.x, -e2.z), pitch = Math.atan2(e2.y, Math.hypot(e2.x, e2.z)), turn = Math.atan2(Math.sin(yaw - EYE.yaw), Math.cos(yaw - EYE.yaw)); c.camera.rotation.set(player.pitch + (pitch - EYE.pitch) * k, player.yaw + turn * k, 0); EYE.zoom += (clamp(K0 ? Math.tan(c.camera.fov * Math.PI / 360) * e2.length() / (K0.half * 1.5) * Math.min(1, c.camera.aspect * 1.3) : Math.min(2.4, Math.max(1.4, e2.length() * 0.95)), 1, 3.6) - EYE.zoom) * ease; c.camera.zoom = 1 + (EYE.zoom - 1) * k; c.camera.updateProjectionMatrix(); return; }
    const M = EYE.h.group.matrixWorld, all = EYE.one && (EYE.t -= dt) > 0 ? [EYE.one] : EYE.h.list; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z = 0; for (const A of all) { const p = A.line ? A.line[14] : A.pos, w = A.size * (A.line ? 0.55 : 0.75); x0 = Math.min(x0, p.x - w); x1 = Math.max(x1, p.x + w); y0 = Math.min(y0, p.y - w * 0.3); y1 = Math.max(y1, p.y + w * 0.7); z += p.z / all.length; } if (K0) { const { at, half: q } = K0; x0 = at.x - q * 0.8; x1 = at.x + q * 0.8; y0 = at.y - q; y1 = at.y + q; z = at.z; }
    const wide = Math.tan(c.camera.fov * Math.PI / 360), a = c.camera.aspect, half = Math.max((x1 - x0) / 2 / a, (y1 - y0) / 2, K0 ? 0.05 : 0.2), gap = clamp(half * 1.5 / wide / 1.7 + z, 0.3, 1.25), dist = gap - z, zoom = clamp(wide * dist / (half * 1.5), 1, K0 ? 5 : 2.3), ease = EYE.fresh ? 1 : 1 - Math.exp(-dt * 1.6), cx = clamp((x0 + x1) / 2, -1.45, 1.45), cy = (y0 + y1) / 2; EYE.fresh = false;
    let steep = K0?.steep || 0.28; if (!K0) for (const A of all) { const p = A.line ? A.line[14] : A.pos; steep = Math.max(steep, (0.13 - p.y) / (-0.02 - p.z)); } e1.set(cx * 0.88, clamp(Math.max(cy + 0.28 * dist, y0 + Math.min(steep, 0.8) * dist), 0.25, K0?.high || 1.4), gap); e2.set(cx, cy, z); EYE.from.lerp(e1, ease); EYE.at.lerp(e2, ease); EYE.zoom += (zoom - EYE.zoom) * ease; const k = S(EYE.k, 0, 1); e1.copy(EYE.from).applyMatrix4(M); e2.copy(EYE.at).applyMatrix4(M).sub(e1); const yaw = Math.atan2(-e2.x, -e2.z), pitch = Math.atan2(e2.y, Math.hypot(e2.x, e2.z)), base = spun[EYE.h.h.side], turn = Math.atan2(Math.sin(yaw - base), Math.cos(yaw - base));
    c.camera.position.lerp(e1, k); EYE.low += ((K0 ? Math.atan((K.VET.open ? a < 1 ? 0.16 : -0.12 : 0.08) * wide / EYE.zoom) : 0.13) - EYE.low) * ease; EYE.calm += ((K0 ? 1 : 0) - EYE.calm) * ease; c.camera.rotation.set(player.pitch * (1 - k) + (clamp(player.pitch, lerp(-9, -0.1 - 0.12 / EYE.zoom, EYE.calm), lerp(9, -0.1 + 0.12 / EYE.zoom, EYE.calm)) + lerp(0, 0.1, EYE.calm) + pitch + EYE.low) * k, player.yaw + turn * k, 0); c.camera.zoom = 1 + (EYE.zoom - 1) * k; c.camera.updateProjectionMatrix();
  }
  const e4 = new THREE.Matrix4(), eb = V(0, 0, 0);
  function view(dt) {
    // At the stream, looking down leans her out over the water
    const x = player.x / (A + 0.6), z = (player.z - ZC) / (B + 0.6), d = Math.hypot(x, z) || 1, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), l = Math.hypot(player.x, player.z - ZC) || 1, toward = -(fx * player.x + fz * (player.z - ZC)) / l, want = I.at === 'room' && !c.gliding() ? 0.55 * S(-player.pitch, 0.15, 0.5) * S(toward, 0.3, 0.7) * S(1.45 - d, 0, 0.4) : 0;
    I.lean += (want - I.lean) * (1 - Math.exp(-dt * 5)); c.camera.position.set(player.x - player.x / l * I.lean, player.y + player.eye, player.z - (player.z - ZC) / l * I.lean); c.camera.rotation.set(player.pitch, player.yaw, 0); lookIn(dt);
  }

  /* ── The room's own light switch ─────────────────────────────────── */
  function lightsStep(dt) {
    const v = day.value, to = I.dusk ?? (I.on ? 1 : 0), k = v + (to - v) * (1 - Math.exp(-dt * (I.dusk !== null ? 1.3 : I.on ? 6 : 4))); day.value = Math.abs(k - to) < 0.004 ? to : k; if (day.value !== v || !I.n++) paintNight();
    if (knob) knob.rotation.x += ((I.on ? 0 : -0.55) - knob.rotation.x) * (1 - Math.exp(-dt * 14));
  }
  function paintNight() { const d = day.value, n = 1 - d; moon.value.setRGB(0.5 * n, 0.62 * n, 0.9 * n); orb.color.setRGB(0.09 + 1.7 * d, 0.11 + 1.5 * d, 0.17 + 1.1 * d); lampHalo.opacity = 0.4 * d; sheen.opacity = 0.2 + 0.35 * d; for (const m of nightly) m.color.setScalar(0.22 + 0.72 * d); wallSkin.color.setRGB(0.2 + 0.74 * d, 0.31 + 0.63 * d, 0.6 + 0.34 * d); knob?.userData.gold.color.setScalar(0.62 + 0.38 * d); }
  function setLights(on) { I.on = on; c.sound('click'); }

  /* ── Taps ────────────────────────────────────────────────────────── */
  const on = V(0, 0, 0), plane = (axis, v) => { const { origin: o, direction: d } = c.ray(), t = (v - o[axis]) / d[axis]; return t > 0 ? on.copy(d).multiplyScalar(t).add(o) : null; };
  /** A tap in the first room: only her Rendezvous doors belong to this file. */
  function doorTap() { if (calmBusy()) return false; goThrough(toRoom(), player.z < -4.5 && Math.abs(player.x) < 0.5 ? 1 : 0); return true; }
  /** The home behind a tap: a window, or the stream. */
  function homeAt(r) {
    for (const h of HOMES) { const f = h.side === 'n' ? plane('z', ZN) : plane('x', h.side === 'w' ? -X : X); if (!f) continue; const u = h.side === 'n' ? f.x : f.z, wall = h.side === 'n' ? Math.abs(f.x) < X : f.z < ZS && f.z > ZN; if (!wall || Math.abs(u - h.at) > h.w / 2 + 0.15 || f.y < FL + 0.3 || f.y > FL + TOP + 0.1 || (h.side === 'w') === (r.direction.x > 0) && h.side !== 'n') continue; const w = plane('y', FL + RIM); if (w && Math.hypot(w.x / (A + 0.2), (w.z - ZC) / (B + 0.2)) < 1) return BED; return h; }
    const w = plane('y', FL + RIM); return w && Math.hypot(w.x / (A + 0.2), (w.z - ZC) / (B + 0.2)) < 1 ? BED : null;
  }
  function tap(cx, cy) {
    c.aim(cx, cy); if (c.paused()) return; const r = c.ray(), inLock = I.at === 'lock', south = r.direction.z > 0;
    if (inLock) { if (I.seq) return; const p = plane('z', south ? Z1 : Z2), hit = p && Math.abs(p.x) < 1.2 && p.y < FL + 2.55; if (hit && south) { if (I.free === 'hall') return goThrough(toHall(), 2); pass('hall'); return goThrough(toHall(), 2); } if (hit && I.free === 'room' && p.y > FL + 1) return goThrough(toRoom(), 2); if (hit && !south && I.free === 'hall') { pass('room'); return goThrough(toRoom(), 2); } }
    else {
      if (K && !c.view.on && c.photoTap(cx, cy)) return; const idle = !K?.busy && !c.view.on && !K?.VET.on; if (idle && G3?.tap(r)) return; if (idle && !G3?.on && (T3?.tap(r) || N?.tap(r) || !K?.JOB.tool && G2?.tap(r))) return; if (!G3?.on && K?.tap(r)) return; if (G3?.on && (south && ((p) => p && Math.abs(p.x) < 1.3 && p.y > FL && p.y < FL + 2.6)(plane('z', ZS)) || r.distanceToPoint(knobAt) < Math.max(0.2, 0.035 * knobAt.distanceTo(r.origin)))) return;   // neither the doors nor the switch end a goodnight
      if (r.distanceToPoint(knobAt) < Math.max(0.2, 0.035 * knobAt.distanceTo(r.origin))) { if (Math.hypot(player.x - SWITCH.x, player.z - ZS) < 3) return setLights(!I.on); return c.stroll({ x: SWITCH.x, z: ZS - 1.35, yaw: T, pitch: -0.1 }, () => setLights(!I.on)); }
      const who = L?.touched(r, 3.9); if (who) { L.poke(who); if (EYE.h && who.h === EYE.h.h) { EYE.one = who; EYE.t = 9; } if (who.h === BED) { const q = plane('y', FL + WET); if (q) RING.value.set(q.x, q.z, 0, 0); c.sound('splash'); } return; }
      const p = south && plane('z', ZS); if (p && Math.abs(p.x) < 1.3 && p.y > FL && p.y < FL + 2.6) return goThrough(toHall(), Math.abs(player.x) < 0.5 && player.z > ZS - 1.9 ? 1 : 0);
      const w = plane('y', FL + WET); if (w) { const e = Math.hypot(w.x / A, (w.z - ZC) / B), i = r.direction.y ? (FL + RIM - r.origin.y) / r.direction.y : -1, over = i > 0 && Math.hypot((r.origin.x + r.direction.x * i) / (A + 0.27), (r.origin.z + r.direction.z * i - ZC) / (B + 0.27)) < 1; if ((e < 1 || over) && w.distanceTo(r.origin) < 16) { const l = Math.hypot(player.x / (A + 0.62), (player.z - ZC) / (B + 0.62)); if (l < 1.35) { RING.value.set(w.x, w.z, 0, 0); G3?.water(w.x, w.z); return c.sound('splash'); } const a = Math.atan2(player.z - ZC, player.x), x = Math.cos(a) * (A + 0.72), z = ZC + Math.sin(a) * (B + 0.72); return c.stroll({ x, z, yaw: Math.atan2(x - w.x, z - w.z), pitch: -0.62 }); } }
      const h = homeAt(r); if (h && h !== BED) { const f = h.side === 'n' ? plane('z', ZN) : plane('x', h.side === 'w' ? -X : X), v = clamp(h.side === 'n' ? f.x : f.z, h.at - 0.8, h.at + 0.8), q = onWall(h.side, v, 0, 1.7); return c.stroll({ x: q[0], z: q[2], yaw: spun[h.side], pitch: -0.1 }); }
    }
    const p = c.floor(); if (p) c.stroll({ x: p[0], z: p[1], pitch: -0.05 });
  }
  const knobAt = V(SWITCH.x, FL + SWITCH.y, ZS - 0.05);

  /* ── Getting ready, a little at a time ───────────────────────────── */
  let warm = null, eye = null; const HOLD = { x: 0, z: 0, yaw: 0, pitch: 0, still: 0, waited: 0 };
  /** Is this a good moment for a heavy step? Yes while the title is up, while she stands and looks at one spot, when she is on her way to the frog doors, or after a wait of three seconds. */
  function quiet(dt) { if (dt === undefined) return true; const p = c.player, same = p.x === HOLD.x && p.z === HOLD.z && p.yaw === HOLD.yaw && p.pitch === HOLD.pitch; Object.assign(HOLD, { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch }); HOLD.still = same ? HOLD.still + dt : 0; HOLD.waited += dt;
    if (c.paused() || HOLD.still > 0.2 || HOLD.waited > 3 || I.at !== 'hall' || p.z < -1.5 && Math.abs(p.x) < 3) { HOLD.waited = 0; return true; } return false; }
  /** Draws one thing into a single dot, so that its shape and pictures are on the graphics chip before they are needed. */
  function ready(o) {
    const { renderer } = c, back = []; eye ||= c.camera.clone(); eye.layers.set(1); o.layers.enable(1); for (const [q, k, v] of [[o, 'frustumCulled', false], ...(function* () { for (let q = o; q; q = q.parent) yield [q, 'visible', true]; })()]) { back.push([q, k, q[k]]); q[k] = v; }
    renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.render(stage, eye); renderer.setScissorTest(false); renderer.autoClear = true; for (const [q, k, v] of back.reverse()) q[k] = v; o.layers.disable(1); c.calm();
  }
  /** Out of sight: the pictures and shapes that only this room uses leave the graphics chip. Nothing is thrown away: they are sent there again, behind closed doors, before she comes back. */
  function rest(all) {
    if (!I.ready && !(all && warm)) return; const keep = new Set(), of = (root, f) => root?.traverse(o => { if (o.geometry) f(o.geometry); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) f(m[k]); if (m.uniforms) for (const k in m.uniforms) { const t = m.uniforms[k]?.value; if (t?.isTexture) f(t); } } });
    for (const r of [c.scene, lock, far]) of(r, q => keep.add(q)); of(room, q => { if (!keep.has(q) && !q.isRenderTargetTexture) { keep.add(q); q.dispose(); } }); warm = null; I.ready = false; I.rested = (I.rested || 0) + 1; c.foldUp('frogs', room);
  }
  /** Is she on her way in? Then the room is loaded, and only then: with every room in memory at once the tablet's browser gives up. */
  const sought = () => I.at !== 'hall' || I.go.length > 0 || player.z < -3.9 && Math.abs(player.x) < 1.7 && Math.cos(player.yaw) > 0.3; let gone = 0;
  function build(dt, may) {
    if (I.ready) { gone = dt === undefined || sought() ? 0 : gone + dt; if (gone > 2.5) rest(); return; } if (dt !== undefined && !sought()) return; const shut = I.at === 'lock' || dt === undefined, most = shut ? 24 : 6;   // behind closed doors there is time for more
    if (tasks.length) { if (!tasks[0].light && !quiet(dt)) return; const t = performance.now(); do tasks.shift()(); while (tasks.length && performance.now() - t < most && (tasks[0].light || shut)); c.calm(); return; }
    if (c.live() && !may && !(I.away && I.seq?.to !== 'hall') || !c.claim('frogs')) return;   // onto the graphics chip only once the room she comes from has left it
    if (!warm) { c.slim?.(room); warm = []; for (const g of [lock, far, c.footprint]) g?.traverse?.(o => { if (o.isMesh || o.isPoints) warm.push([o, g]); }); room.traverse(o => { if (o.isMesh || o.isPoints) warm.push(o); }); paintNight(); }
    /* the airlock and its doors move into this scene at the switch-over, so they are drawn here once too and put straight back */
    const t1 = performance.now(); while (warm.length) { const q = warm.pop(); if (q.isObject3D) ready(q); else { const [o, g] = q, home = g.parent, i = home ? home.children.indexOf(g) : 0; if (home !== stage) stage.add(g); ready(o); if (home && home !== stage) { home.add(g); home.children.splice(i, 0, home.children.pop()); } else if (!home) stage.remove(g); } if (warm.length && performance.now() - t1 > most) return; } I.ready = true;
  }
  buildLock(); buildMist(); plan(); setOuter(0); setInner(0); setTint(1); setLamp(0); if (TOUR.room) TOUR.room.visible = false;
  /** The other way in and out, by the basement stairs: no airlock, just the switch-over. */
  const shutAll = () => { I.seq = null; I.go = []; I.free = ''; I.out = I.in = 0; setOuter(0); setInner(0); setLamp(0); };
  function enter() { if (!I.ready) return false; shutAll(); cross(true); I.at = 'room'; setTint(1); lock.visible = false; far.visible = true; room.visible = true; return true; }
  function leave() { cross(false); shutAll(); I.at = 'hall'; EYE.k = 0; EYE.h = null; if (c.camera.zoom !== 1) { c.camera.zoom = 1; c.camera.updateProjectionMatrix(); } }
  return { room, free: (x, z, r) => { const a = Math.hypot(x / (A + 0.3 + r), (z - ZC) / (B + 0.3 + r)); return a > 1 && Math.abs(x) < X - 0.45 - r && z < ZS - 0.45 - r && z > ZN + 0.45 + r; }, mud, tools: c, step, tap, doorTap, enter, leave, rest, folk: o => makeFolk({ THREE, c, tex, time, day, canvas, ...o }), looks: makeKinds, guestsOf: o => makeGuests({ THREE, c, tex, sheen, canvas, ...o }), prepare: may => build(undefined, may), get ready() { return I.ready; }, setLights, I, day, stage, lock, goThrough, toRoom, toHall, get away() { return I.away; }, get mine() { return I.away || I.at === 'lock'; }, get busy() { return !!(I.seq || I.away && (K?.busy || K?.VET.on || K?.JOB.tool || G3?.on || G3?.HUNT.busy || T3?.busy)); }, get scene() { return I.away ? stage : null; }, ZC, ZS, ZN, A, B, HOMES, SWITCH, NOOK, get care() { return K; }, get signs() { return N; }, get night() { return G3; }, get tadpoles() { return T3; }, get guests() { return G2; }, setDay(v) { day.value = v; paintNight(); }, get life() { return L; }, EYE };
}
