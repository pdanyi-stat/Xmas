/* ════════════════════════════════════════════════════════════════════
   THE KEEPERS' SIDE
   Behind the plain gray door in the east wall: a short passage between the backs of
   two windows, and the kitchen where every animal's meal is made. Everything beyond
   the passage is a scene of its own, built only when the door is first used, and
   crossing over happens while both doors are shut, so the halls cost no more than before.
   Light is worked out in the surfaces themselves, so no lamps are needed.
   Nothing here saves anything by itself: a finished meal goes to c.log().
   ════════════════════════════════════════════════════════════════════ */
import { vipers } from './keepers-vipers.js?v=1';
import { cellar } from './keepers-cellar.js?v=1';
export function start(c) {
  const { THREE, FL, player, camera, tex } = c, { box, soft, lathe, put, apart, limb } = c.kit, V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, smoothstep: S, lerp } = THREE.MathUtils;
  const stage = new THREE.Scene(), gate = new THREE.Group(), lock = new THREE.Group(), room = new THREE.Group(), vault = new THREE.Group(), deep = new THREE.Group(); stage.background = new THREE.Color('#0b0c0d'); stage.add(room, vault, deep); deep.visible = false; c.scene.add(gate, lock); lock.visible = false;

  /* Sizes in metres. x runs away from the hall, heights count from the floor. */
  const F = FL, ZD = -2.98, W = 0.39, X0 = 9, X1 = 12, H1 = 2.3, HD = 2.1;                     // the doors: middle, half width; the passage: from, to, height; door height
  const R = { x0: X1 + 0.1, x1: 17.2, z0: -6.4, z1: 0.6, h: 3 }, TABLE = { x: 14.72, z: -3, w: 0.76, l: 2.2, y: 0.9 }, CART = { x: 13.75, z: -1.36 }, WIN = { z: -1.15, w: 1.5, y0: 1.35, y1: 2.45 };
  const D4 = { x: 12.98, w: 0.4 };                                                              // the door from the kitchen down to the basement, in the wall at R.z0
  const D3 = { x: 14.1, w: 0.42, z: 0.66 };                                                     // the door from the kitchen to the viper room
  const POST = { x: 13.5, z: -3, yaw: -Math.PI / 2, pitch: -0.3 };                              // where she stands to work

  /* ── Surfaces ────────────────────────────────────────────────────── */
  const own = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d'), w, h); return k; };
  const LIGHT = `uniform float uSun, uDown; varying vec3 vK, vKn;
    float kLamp(vec3 n, vec3 l, float reach) { float d = length(l); return max(dot(n, l / d), 0.) / (1. + d * d * reach); }
    vec3 kLight(vec3 p, vec3 n) { p.y -= ${F.toFixed(2)}; vec3 a = mix(vec3(.2, .17, .145), vec3(.4, .39, .375), .5 + .5 * n.y);
      if (p.x > 28.) { a = mix(vec3(.13, .125, .13), vec3(.27, .27, .285), .5 + .5 * n.y); for (int i = 0; i < 3; i++) a += vec3(1.02, .95, .82) * 1.25 * uDown * kLamp(n, vec3(31.55, 2.4, float(i) * 3.6 - 3.6) - p, .32); float s = abs(p.z) - 5.6; if (s > 0.) a = mix(a, vec3(.5, .49, .45) * (.35 + .65 * max(n.y, .3)), smoothstep(0., 3., s)); a *= mix(1., mix(.6, 1., smoothstep(0., .6, p.y)), step(abs(n.y), .5)); }
      else if (p.x > ${(R.x0 - 0.06).toFixed(2)} && p.z < .67) { for (int i = 0; i < 2; i++) { vec3 q = vec3(clamp(p.x, 13.1, 16.1), 2.86, i == 0 ? -4.7 : -1.5); a += vec3(1., .97, .9) * .66 * kLamp(n, q - p, .13); }
        a += vec3(.86, .95, 1.06) * uSun * kLamp(n, vec3(17.1, 1.9, ${WIN.z.toFixed(2)}) - p, .24) * 1.1;
        float e = min(min(p.x - ${R.x0.toFixed(2)}, ${R.x1.toFixed(2)} - p.x), min(p.z - ${R.z0.toFixed(2)}, ${R.z1.toFixed(2)} - p.z)); a *= mix(1., mix(.74, 1., smoothstep(0., .55, e)), step(.7, abs(n.y))) * mix(1., mix(.72, 1., smoothstep(0., .5, p.y)), step(abs(n.y), .5)); a *= mix(.25, 1., smoothstep(-7.6, -6.42, p.z)); }
      else if (p.z > .67) { a += vec3(1., .97, .9) * .8 * kLamp(n, vec3(clamp(p.x, 13.1, 16.1), 2.86, 2.2) - p, .1); a *= mix(.72, 1., smoothstep(0., .5, p.y + step(.5, abs(n.y)))); if (p.z > 4.34 && p.y > .98 && p.y < 1.43 && abs(p.x - 14.65) < 1.36) { vec3 q = vec3(clamp(p.x, 13.3, 16.), 1.42, 4.5); a = vec3(.62, .5, .36) + vec3(1., .82, .55) * 1.05 * max(dot(n, normalize(q - p)), 0.); a *= mix(.6, 1., smoothstep(4.9, 4.6, p.z)); } }
      else a = a * 1.05 + vec3(1., .93, .8) * .8 * kLamp(n, vec3(10.5, 2.2, ${ZD}) - p, .5) + vec3(.1) * smoothstep(2., 0., p.y);
      return a; }`, sun = { value: 1 }, glow = { value: 0.62 };
  /** A surface that carries the kitchen's light. shine: brushed steel. */
  function mat(color, o = {}) {
    const { tile, shine, ...rest } = o, m = new THREE.MeshBasicMaterial({ color, ...rest }); m.userData.tile = tile || 1;
    m.onBeforeCompile = s => { s.uniforms.uSun = sun; s.uniforms.uDown = glow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK, vKn;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 kp = vec4(transformed, 1.); vec3 kn = normal;
        #ifdef USE_INSTANCING
          kp = instanceMatrix * kp; kn = mat3(instanceMatrix) * kn;
        #endif
        vK = (modelMatrix * kp).xyz; vKn = mat3(modelMatrix) * kn;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIGHT).replace('#include <opaque_fragment>', `vec3 kn = normalize(vKn); if (!gl_FrontFacing) kn = -kn; outgoingLight *= kLight(vK, kn);
        ${shine ? 'vec3 kr = reflect(normalize(vK - cameraPosition), kn); float kb = .26 + .3 * smoothstep(-.3, .5, kr.y) + .1 * sin(kr.x * 7. + kr.z * 5.) + .05 * sin(kr.z * 23. + kr.y * 11.); outgoingLight *= kb; vec2 kq = vK.xz + kr.xz / max(kr.y, .06) * (2.86 - (vK.y - ' + F.toFixed(2) + ')); outgoingLight += step(vK.x, 28.) * vec3(.95, .97, 1.) * (step(.05, kr.y) * .75 * (smoothstep(.55, .0, abs(kq.y + 4.7)) + smoothstep(.55, .0, abs(kq.y + 1.5))));' : ''}
        #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'keepers' + (shine ? 1 : 0); return m;
  }
  const plain = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
  const paper = (w, h, f, o) => { const k = own(w, h, f), t = c.toTexture(k, true, false); t.anisotropy = 4; return { k, t, g: k.getContext('2d'), m: plain(t, o) }; };
  const block = () => c.toTexture(own(512, 512, (g, w) => { g.fillStyle = '#f0ebe0'; g.fillRect(0, 0, w, w); c.veil(g, 'cloud', '#d9cfbd', 0.35, 1); c.veil(g, 'grain', '#a79c88', 0.16, 2); for (let y = 0; y < 4; y++) { g.fillStyle = 'rgba(120,108,88,.22)'; g.fillRect(0, y * 128, w, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y * 128 + 3, w, 2); for (const x of [0, 256]) { g.fillStyle = 'rgba(120,108,88,.2)'; g.fillRect((x + (y % 2) * 128) % 512, y * 128, 3, 128); } } }), true);
  const ground = () => c.toTexture(own(512, 512, (g, w) => { g.fillStyle = '#b08a62'; g.fillRect(0, 0, w, w); c.veil(g, 'cloud', '#8d6943', 0.55, 1); c.veil(g, 'cloud', '#c9a780', 0.35, 2); c.veil(g, 'grain', '#6f5233', 0.3, 2); }), true);
  const concrete = () => c.toTexture(own(512, 512, (g, w) => { g.fillStyle = '#b7aa96'; g.fillRect(0, 0, w, w); c.veil(g, 'cloud', '#8a7758', 0.6, 1); c.veil(g, 'cloud', '#d3cabb', 0.5, 2); c.veil(g, 'grain', '#6f6450', 0.3, 2); g.strokeStyle = 'rgba(80,68,50,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 170); for (let i = 1; i < 9; i++) g.lineTo(i * 64, 170 + 26 * Math.sin(i * 2.3)); g.stroke(); }), true);
  const K = {}; let made = false;
  function surfaces() {
    const wall = block(), floor = ground();
    Object.assign(K, { wall: mat('#fff', { map: wall, tile: 1.6 }), floor: mat('#fff', { map: floor, tile: 2.4 }), white: mat('#eceae4'), cream: mat('#d8c8ae'), gray: mat('#8b9197'), dark: mat('#33383d'), pipe: mat('#565d66'), black: mat('#1d2024'), steel: mat('#eef1f4', { shine: true }), wood: mat('#fff', { map: tex.wood, tile: 1 }), red: mat('#a3202c'), teal: mat('#2f7d74'), yellow: mat('#e8bf2c'), glass: new THREE.MeshBasicMaterial({ color: '#cfe6ea', transparent: true, opacity: 0.16, depthWrite: false }), tub: mat('#f3f1ec'), blue: mat('#4d86b5'), orange: mat('#e8842c'), leaf: mat('#fff', { side: THREE.DoubleSide, vertexColors: true }), bits: mat('#fff', { side: THREE.DoubleSide }), egg: mat('#efe0c8'), silver: mat('#b9c6cf'), pink: mat('#eba794'), hay: mat('#cdb35f') });
  }
  const group = (f, to = room) => { const G = apart(f); to.add(G); return G; };
  const shade = [], blob = (x, z, w, l, k = 0.5) => shade.push([x, z, w, l, k]);

  /* ── The gray door, the passage and its second door ──────────────── */
  const hinge = (x, f) => { const G = new THREE.Group(); G.position.set(x, 0, ZD - W); const I = apart(f); I.position.set(-x, 0, W - ZD); G.add(I); return G; };
  let first, second, third, fourth;
  {
    surfaces();
    const label = paper(512, 160, (g, w, h) => { g.fillStyle = '#5d6469'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9ecee'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#f4f6f7'; g.font = '700 74px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('KEEPERS ONLY', w / 2, 107, w - 60); });
    const face = mat('#7f868c'), rim = mat('#6f767c');
    first = hinge(X0 + 0.06, () => { box(face, X0 + 0.035, X0 + 0.085, F + 0.012, F + HD - 0.012, ZD - W + 0.008, ZD + W - 0.008); box(K.steel, X0 + 0.028, X0 + 0.092, F + 0.02, F + 0.24, ZD - W + 0.03, ZD + W - 0.03);
      for (const s of [-1, 1]) { const x = X0 + 0.06 + s * 0.055; lathe(K.steel, [[0.001, -0.004], [0.026, -0.004], [0.026, 0.004], [0.001, 0.004]].map(([r, y]) => [r, y]), x, F + 1.02, ZD + W - 0.075, 14); put(K.steel, new THREE.CylinderGeometry(0.009, 0.009, 0.05, 8).rotateZ(Math.PI / 2), x + s * 0.012, F + 1.02, ZD + W - 0.075); put(K.steel, new THREE.BoxGeometry(0.016, 0.018, 0.12), x + s * 0.034, F + 1.02, ZD + W - 0.13); } });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.1375), label.m); plate.rotation.y = -Math.PI / 2; plate.position.set(X0 + 0.031 - first.position.x, F + 1.55, ZD - first.position.z); first.add(plate); gate.add(first);
    second = hinge(X1 - 0.02, () => { const z0 = ZD - W + 0.008, z1 = ZD + W - 0.008, a = X1 - 0.045, b = X1 + 0.005; box(K.cream, a, b, F + 0.012, F + 1.2, z0, z1); box(K.cream, a, b, F + 1.85, F + HD - 0.012, z0, z1); box(K.cream, a, b, F + 1.2, F + 1.85, z0, z0 + 0.16); box(K.cream, a, b, F + 1.2, F + 1.85, z1 - 0.16, z1); box(K.steel, a - 0.006, b + 0.006, F + 0.02, F + 0.24, z0 + 0.02, z1 - 0.02);
      for (const x of [a - 0.02, b + 0.02]) put(K.steel, new THREE.BoxGeometry(0.03, 0.02, 0.13), x, F + 1.02, z1 - 0.12); });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.65).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfe9ea', side: THREE.DoubleSide })); pane.position.set(0, F + 1.525, W); second.add(pane); lock.add(second);
    // The passage: painted boards, the backs of two windows, pipes along the top
    const z0 = -3.46, z1 = -2.5, x0 = X0 + 0.1, tag = (t, sub) => paper(512, 200, (g, w, h) => { g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#a3202c'; g.fillRect(0, 0, w, 54); g.fillStyle = '#fff'; g.font = '700 34px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(sub, w / 2, 39); g.fillStyle = '#23282c'; let q = 58; do g.font = `700 ${q}px "IBM Plex Sans", system-ui, sans-serif`; while (g.measureText(t).width > w - 40 && --q > 20); g.fillText(t, w / 2, 145); });
    group(() => { box(K.floor, X0, X1 + 0.1, F - 0.05, F + 0.002, z0, z1); box(K.white, x0, X1, F, F + H1, z0 - 0.06, z0); box(K.white, x0, X1, F, F + H1, z1, z1 + 0.06); box(K.white, x0, X1, F + H1, F + H1 + 0.05, z0, z1); for (const [a, b] of [[X0 + 0.1, X0 + 0.16], [X1 - 0.09, X1 + 0.1]]) { box(rim, a, b, F + HD, F + H1, z0, z1); box(rim, a, b, F, F + HD, z0, ZD - W); box(rim, a, b, F, F + HD, ZD + W, z1); }
      for (const [z, s] of [[z0, 1], [z1, -1]]) { box(K.wood, x0, X1, F, F + 0.12, Math.min(z, z + s * 0.018), Math.max(z, z + s * 0.018)); const a = 10.2, b = 11.05; box(K.gray, a, b, F + 0.85, F + 1.6, Math.min(z, z + s * 0.012), Math.max(z, z + s * 0.012)); box(K.cream, a + 0.04, b - 0.04, F + 0.89, F + 1.56, Math.min(z, z + s * 0.022), Math.max(z, z + s * 0.022)); box(K.steel, b - 0.12, b - 0.07, F + 1.17, F + 1.27, Math.min(z, z + s * 0.045), Math.max(z, z + s * 0.045)); }      // the little doors at the back of each home
      for (const [z, r, m] of [[z0 + 0.1, 0.045, K.pipe], [z0 + 0.2, 0.026, K.gray], [z1 - 0.09, 0.034, K.gray]]) put(m, new THREE.CylinderGeometry(r, r, X1 - x0, 10).rotateZ(Math.PI / 2), (X1 + x0) / 2, F + H1 - 0.08, z);
      lathe(K.white, [[0.07, 0.05], [0.07, 0.02], [0.02, 0]], 10.5, F + H1 - 0.05, ZD, 14); }, lock);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff4d8' })); lamp.position.set(10.5, F + H1 - 0.08, ZD); lock.add(lamp);
    for (const [z, ry, t] of [[z0 + 0.026, 0, 'Jamaican Boa'], [z1 - 0.026, Math.PI, 'Caucasus Viper']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.164), tag(t, 'BACK DOOR').m); m.position.set(10.62, F + 1.38, z); m.rotation.y = ry; lock.add(m); }
  }

  const stairSign = t => paper(512, 205, (g, w, h) => { g.fillStyle = '#5d6469'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9ecee'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#f4f6f7'; g.textAlign = 'center'; g.font = '700 80px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('BASEMENT', w / 2, 100, w - 60); g.font = '500 40px "IBM Plex Sans", system-ui, sans-serif'; g.fillText(t, w / 2, 160, w - 60); });

  /* ── The kitchen ─────────────────────────────────────────────────── */
  const hot = [], spot = (name, x, y, z, r, act, when = () => true) => hot.push({ name, p: V(x, F + y, z), r, act, when });
  const halo = (size, color, o = 1) => new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: c.halo, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
  const T = {};                                                                                 // everything that moves
  function build() {
    const { x0, x1, z0, z1, h } = R, t = TABLE, ty = F + t.y;
    group(() => {
      box(K.floor, x0 - 0.1, x1, F - 0.05, F, z0, z1); box(K.white, x0 - 0.1, x1, F + h, F + h + 0.05, z0, z1); box(K.wall, x0, D4.x - D4.w - 0.06, F, F + h, z0 - 0.06, z0); box(K.wall, D4.x + D4.w + 0.06, x1, F, F + h, z0 - 0.06, z0); box(K.wall, D4.x - D4.w - 0.06, D4.x + D4.w + 0.06, F + HD + 0.06, F + h, z0 - 0.06, z0);
      // The frame of the basement door, and the first steps down into the dark
      const side = (m, s, a, b, ...o) => box(m, Math.min(D4.x + s * a, D4.x + s * b), Math.max(D4.x + s * a, D4.x + s * b), ...o); for (const s of [-1, 1]) { side(K.gray, s, D4.w, D4.w + 0.07, F, F + HD + 0.06, z0 - 0.08, z0 + 0.02); side(K.gray, s, D4.w, D4.w + 0.05, F - 2, F + HD + 0.1, z0 - 2.2, z0 - 0.08); } box(K.gray, D4.x - D4.w, D4.x + D4.w, F + HD, F + HD + 0.07, z0 - 0.08, z0 + 0.02); box(K.dark, D4.x - 0.5, D4.x + 0.5, F - 2, F + HD + 0.1, z0 - 2.25, z0 - 2.2); box(K.dark, D4.x - 0.5, D4.x + 0.5, F + HD, F + HD + 0.05, z0 - 2.2, z0 - 0.08);
      for (let i = 0; i < 7; i++) { const q = z0 - 0.08 - i * 0.28; box(K.gray, D4.x - D4.w, D4.x + D4.w, F - 0.2 - i * 0.18, F - 0.02 - i * 0.18, q - 0.28, q); box(K.yellow, D4.x - D4.w, D4.x + D4.w, F - 0.02 - i * 0.18, F - 0.017 - i * 0.18, q - 0.28, q - 0.245); } put(K.black, limb([[D4.x + 0.33, F + 0.92, z0 - 0.2], [D4.x + 0.33, F - 0.2, z0 - 2]], () => 0.02, 8, 8)); box(K.wall, x0, D3.x - D3.w - 0.07, F, F + h, z1, z1 + 0.06); box(K.wall, D3.x + D3.w + 0.07, x1, F, F + h, z1, z1 + 0.06); box(K.wall, D3.x - D3.w - 0.07, D3.x + D3.w + 0.07, F + HD + 0.07, F + h, z1, z1 + 0.06); for (const s of [-1, 1]) box(K.sage ||= mat('#a9bba0'), Math.min(D3.x + s * D3.w, D3.x + s * (D3.w + 0.08)), Math.max(D3.x + s * D3.w, D3.x + s * (D3.w + 0.08)), F, F + HD + 0.07, z1 - 0.02, z1 + 0.1); box(K.sage, D3.x - D3.w, D3.x + D3.w, F + HD, F + HD + 0.08, z1 - 0.02, z1 + 0.1); box(K.floor, D3.x - D3.w, D3.x + D3.w, F - 0.05, F, z1, z1 + 0.1);
      box(K.wall, x0 - 0.1, x0, F, F + h, z0, ZD - W - 0.07); box(K.wall, x0 - 0.1, x0, F, F + h, ZD + W + 0.07, z1); box(K.wall, x0 - 0.1, x0, F + HD + 0.07, F + h, ZD - W - 0.07, ZD + W + 0.07);
      for (const s of [-1, 1]) box(K.cream, x0 - 0.1, x0 + 0.02, F, F + HD + 0.07, Math.min(ZD + s * W, ZD + s * (W + 0.08)), Math.max(ZD + s * W, ZD + s * (W + 0.08))); box(K.cream, x0 - 0.1, x0 + 0.02, F + HD, F + HD + 0.08, ZD - W, ZD + W);
      const a = WIN.z - WIN.w / 2, b = WIN.z + WIN.w / 2; box(K.wall, x1, x1 + 0.08, F, F + h, z0, a); box(K.wall, x1, x1 + 0.08, F, F + h, b, z1); box(K.wall, x1, x1 + 0.08, F, F + WIN.y0, a, b); box(K.wall, x1, x1 + 0.08, F + WIN.y1, F + h, a, b);
      for (const z of [a, WIN.z - 0.02, b - 0.04]) box(K.white, x1 - 0.02, x1 + 0.05, F + WIN.y0, F + WIN.y1, z, z + 0.04); for (const y of [WIN.y0, (WIN.y0 + WIN.y1) / 2 - 0.02, WIN.y1 - 0.04]) box(K.white, x1 - 0.02, x1 + 0.05, F + y, F + y + 0.04, a, b); box(K.white, x1 - 0.09, x1, F + WIN.y0 - 0.04, F + WIN.y0, a - 0.05, b + 0.05);
      for (const [p, q, r, s] of [[x0, D4.x - D4.w - 0.07, z0, z0 + 0.02], [D4.x + D4.w + 0.07, x1, z0, z0 + 0.02], [x0, D3.x - D3.w - 0.08, z1 - 0.02, z1], [D3.x + D3.w + 0.08, x1, z1 - 0.02, z1], [x1 - 0.02, x1, z0, z1]]) box(K.dark, p, q, F, F + 0.1, r, s);
      // Pipes, ducts and wiring under the ceiling and on the walls, as in the real one
      const run = (m, r, pts) => put(m, limb(pts.map(p => [p[0], F + p[1], p[2]]), () => r, 8 * pts.length, 10));
      put(K.steel, new THREE.CylinderGeometry(0.17, 0.17, x1 - x0, 18).rotateZ(Math.PI / 2), (x0 + x1) / 2, F + 2.76, z0 + 0.3); for (let i = 0; i < 6; i++) put(K.gray, new THREE.CylinderGeometry(0.176, 0.176, 0.03, 18).rotateZ(Math.PI / 2), x0 + 0.5 + i * 0.85, F + 2.76, z0 + 0.3);
      for (const q of [0, 0.15]) { put(K.pipe, new THREE.CylinderGeometry(0.055, 0.055, h, 12), x1 - 0.12, F + h / 2, z0 + 0.13 + q); put(K.dark, new THREE.CylinderGeometry(0.066, 0.066, 0.09, 12), x1 - 0.12, F + 1.6 + q, z0 + 0.13 + q); }
      for (const [z, r] of [[-3.15, 0.02], [-2.95, 0.03], [-0.2, 0.026]]) put(K.gray, new THREE.CylinderGeometry(r, r, x1 - x0, 8).rotateZ(Math.PI / 2), (x0 + x1) / 2, F + h - 0.08, z);
      run(K.gray, 0.014, [[x1 - 0.03, 2.95, -5.35], [x1 - 0.03, 2.2, -5.35], [x1 - 0.03, 1.75, -5.35]]); box(K.gray, x1 - 0.1, x1, F + 1.42, F + 1.78, -5.5, -5.2);
      // Steel table with a shelf below
      soft(K.steel, t.x - t.w / 2, t.x + t.w / 2, ty - 0.035, ty, t.z - t.l / 2, t.z + t.l / 2, 0.012); box(K.steel, t.x - t.w / 2 + 0.04, t.x + t.w / 2 - 0.04, F + 0.24, F + 0.26, t.z - t.l / 2 + 0.05, t.z + t.l / 2 - 0.05);
      for (const p of [-1, 1]) for (const q of [-1, 1]) put(K.steel, new THREE.CylinderGeometry(0.019, 0.019, t.y - 0.03, 10), t.x + p * (t.w / 2 - 0.05), F + (t.y - 0.03) / 2, t.z + q * (t.l / 2 - 0.06));
      soft(K.tub, t.x - 0.24, t.x + 0.2, F + 0.26, F + 0.52, -3.9, -3.35, 0.03); soft(K.blue, t.x - 0.25, t.x + 0.21, F + 0.52, F + 0.55, -3.91, -3.34, 0.01); soft(K.tub, t.x - 0.22, t.x + 0.18, F + 0.26, F + 0.45, -2.9, -2.5, 0.03); lathe(K.tub, [[0.001, 0], [0.11, 0], [0.11, 0.2], [0.05, 0.25], [0.05, 0.29], [0.001, 0.29]], t.x, F + 0.26, -2.2, 18);
      // The tall refrigerator with a glass door: its case and shelves
      const f = { x: x1 - 0.72, z0: -5.02, z1: -4.12 }; box(K.black, x1 - 0.06, x1, F, F + 2.1, f.z0, f.z1); box(K.black, f.x, x1, F, F + 2.1, f.z0, f.z0 + 0.04); box(K.black, f.x, x1, F, F + 2.1, f.z1 - 0.04, f.z1); box(K.black, f.x, x1, F, F + 0.18, f.z0, f.z1); box(K.black, f.x - 0.03, x1, F + 1.84, F + 2.1, f.z0, f.z1);
      for (const y of [0.55, 0.95, 1.35]) box(K.steel, f.x + 0.05, x1 - 0.06, F + y, F + y + 0.014, f.z0 + 0.04, f.z1 - 0.04);
      // On its shelves: greens, tubs, eggs
      const ball = (m, x, y, z, a, b, q) => put(m, new THREE.IcosahedronGeometry(1, 2).scale(a, b, q), x, F + y, z); for (let i = 0; i < 9; i++) ball(i % 3 ? K.green ||= mat('#5f9a3f') : K.pale ||= mat('#9cc06a'), f.x + 0.22 + (i % 3) * 0.1, 1.43 + 0.03 * (i % 2), f.z0 + 0.16 + (i / 3 | 0) * 0.13 + 0.03 * (i % 2), 0.085, 0.065, 0.09);
      soft(K.tub, f.x + 0.12, f.x + 0.44, F + 0.965, F + 1.1, f.z0 + 0.08, f.z0 + 0.4, 0.02); soft(K.blue, f.x + 0.11, f.x + 0.45, F + 1.1, F + 1.125, f.z0 + 0.07, f.z0 + 0.41, 0.008); soft(K.tub, f.x + 0.12, f.x + 0.44, F + 0.965, F + 1.06, f.z1 - 0.4, f.z1 - 0.08, 0.02); soft(K.tub, f.x + 0.12, f.x + 0.46, F + 0.565, F + 0.74, f.z0 + 0.1, f.z1 - 0.12, 0.02); soft(K.red, f.x + 0.11, f.x + 0.47, F + 0.74, F + 0.765, f.z0 + 0.09, f.z1 - 0.11, 0.008); for (let i = 0; i < 8; i++) ball(K.egg, f.x + 0.18 + (i % 2) * 0.07, 1.385, f.z1 - 0.32 + (i >> 1) * 0.07, 0.024, 0.031, 0.024); for (let i = 0; i < 5; i++) put(K.orange, new THREE.ConeGeometry(0.022, 0.2, 10).rotateX(Math.PI / 2), f.x + 0.16 + i * 0.05, F + 0.25, f.z0 + 0.35); 
      // The white freezer in the corner, the sink under the window, the shelf, the black bin
      soft(K.white, x1 - 0.68, x1 - 0.04, F + 0.03, F + 1.5, -5.98, -5.32, 0.02); box(K.dark, x1 - 0.69, x1 - 0.675, F + 1.02, F + 1.03, -5.97, -5.33); for (const y of [0.72, 1.12]) box(K.steel, x1 - 0.72, x1 - 0.69, F + y, F + y + 0.22, -5.42, -5.39);
      const sx = x1 - 0.62; box(K.steel, sx, x1, F + 0.86, F + 0.9, -2, -1.62); box(K.steel, sx, x1, F + 0.86, F + 0.9, -0.72, 0.3); box(K.steel, sx, sx + 0.07, F + 0.86, F + 0.9, -1.62, -0.72); box(K.steel, x1 - 0.12, x1, F + 0.86, F + 0.9, -1.62, -0.72); box(K.steel, x1 - 0.015, x1, F + 0.9, F + 1.12, -2, 0.3); box(K.gray, sx + 0.07, x1 - 0.12, F + 0.6, F + 0.61, -1.62, -0.72); for (const [p, q, r, s] of [[sx + 0.05, sx + 0.07, -1.62, -0.72], [x1 - 0.12, x1 - 0.1, -1.62, -0.72], [sx + 0.05, x1 - 0.1, -1.64, -1.62], [sx + 0.05, x1 - 0.1, -0.72, -0.7]]) box(K.steel, p, q, F + 0.6, F + 0.87, r, s);
      for (const z of [-1.96, 0.26]) for (const x of [sx + 0.05, x1 - 0.05]) put(K.steel, new THREE.CylinderGeometry(0.018, 0.018, 0.86, 8), x, F + 0.43, z); run(K.steel, 0.014, [[x1 - 0.06, 0.9, -1.17], [x1 - 0.06, 1.2, -1.17], [x1 - 0.12, 1.27, -1.17], [x1 - 0.24, 1.24, -1.17], [x1 - 0.27, 1.12, -1.17]]);
      soft(K.tub, sx + 0.12, x1 - 0.14, F + 0.9, F + 1.04, -0.5, 0.1, 0.03); lathe(K.teal, [[0.001, 0], [0.035, 0], [0.035, 0.13], [0.012, 0.16], [0.012, 0.19], [0.001, 0.19]], x1 - 0.12, F + 0.9, -1.8, 12);
      lathe(K.dark, [[0.001, 0], [0.24, 0], [0.29, 0.66], [0.31, 0.67], [0.31, 0.72], [0.28, 0.75], [0.001, 0.78]], 12.44, F, 0.12, 24); for (const s of [-1, 1]) box(K.dark, 12.44 - 0.04, 12.44 + 0.04, F + 0.55, F + 0.64, 0.12 + s * 0.3 - 0.03, 0.12 + s * 0.3 + 0.03);
      const w = { x: 14.6, z: z0 + 0.28 }; for (const y of [0.35, 0.85, 1.35, 1.85]) { box(K.steel, w.x - 0.7, w.x + 0.7, F + y, F + y + 0.02, w.z - 0.2, w.z + 0.2); } for (const p of [-0.68, 0.68]) for (const q of [-0.18, 0.18]) put(K.steel, new THREE.CylinderGeometry(0.013, 0.013, 2, 8), w.x + p, F + 1, w.z + q);
      for (const [x, y, b, m] of [[-0.5, 0.37, 0.36, K.tub], [0, 0.37, 0.36, K.tub], [0.46, 0.37, 0.3, K.blue], [-0.45, 0.87, 0.3, K.wood], [0.35, 0.87, 0.5, K.tub], [-0.42, 1.37, 0.42, K.cream], [0.12, 1.37, 0.28, K.tub]]) soft(m, w.x + x - b / 2, w.x + x + b / 2, F + y, F + y + 0.24, w.z - 0.16, w.z + 0.16, 0.015); for (let i = 0; i < 5; i++) lathe(i % 2 ? K.teal : K.red, [[0.001, 0], [0.045, 0], [0.045, 0.15], [0.03, 0.17], [0.03, 0.2], [0.001, 0.2]], w.x + 0.02 + i * 0.12, F + 1.87, w.z, 12); for (let i = 0; i < 3; i++) soft(K.hay, w.x - 0.62 + i * 0.2, w.x - 0.45 + i * 0.2, F + 1.87, F + 2.05, w.z - 0.14, w.z + 0.14, 0.03);
      for (const z of [-4.7, -1.5]) { box(K.white, 13, 16.2, F + h - 0.07, F + h - 0.02, z - 0.09, z + 0.09); }
      for (const [x, z, sx1, sz1] of [[x0 + 0.62, ZD, 0.03, 1.5]]) box(K.yellow, x, x + sx1, F + 0.001, F + 0.003, z - sz1, z + sz1);
    });
    blob(t.x, t.z, 1.1, 2.6, 0.55); blob(R.x1 - 0.36, -4.57, 1, 1.2, 0.6); blob(R.x1 - 0.36, -5.65, 0.95, 1, 0.55); blob(R.x1 - 0.3, -0.85, 0.9, 2.7, 0.5); blob(12.44, 0.12, 0.85, 0.85, 0.6); blob(14.6, z0 + 0.28, 1.7, 0.7, 0.45);
    for (const z of [-4.7, -1.5]) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: '#fffdf4' })); m.position.set(14.6, F + h - 0.08, z); room.add(m); }
    // Morning sky and tree tops behind the window
    const sky = paper(256, 200, (g, w, k) => { const q = g.createLinearGradient(0, 0, 0, k); q.addColorStop(0, '#bcd9ec'); q.addColorStop(1, '#f2f4ea'); g.fillStyle = q; g.fillRect(0, 0, w, k); for (let i = 0; i < 70; i++) { g.fillStyle = `hsla(${95 + i % 5 * 8},28%,${34 + i % 7 * 5}%,.8)`; g.beginPath(); g.arc((i * 53) % w, k - 6 - (i * 29) % 62, 12 + i % 5 * 4, 0, 7); g.fill(); } }); T.sky = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.5, 1.5).rotateY(-Math.PI / 2), sky.m); T.sky.position.set(x1 + 0.12, F + 1.9, WIN.z); room.add(T.sky);

    // The refrigerator's door
    { const f = { x: x1 - 0.72, z0: -5.02, z1: -4.12 }, G = new THREE.Group(), I = apart(() => { const a = f.x - 0.035, b = f.x - 0.002; box(K.black, a, b, F + 0.18, F + 1.84, f.z0, f.z0 + 0.06); box(K.black, a, b, F + 0.18, F + 1.84, f.z1 - 0.06, f.z1); box(K.black, a, b, F + 0.18, F + 0.26, f.z0, f.z1); box(K.black, a, b, F + 1.77, F + 1.84, f.z0, f.z1); box(K.steel, a - 0.035, a - 0.015, F + 0.85, F + 1.3, f.z1 - 0.05, f.z1 - 0.03); for (const y of [0.87, 1.26]) box(K.steel, a - 0.02, a, F + y, F + y + 0.02, f.z1 - 0.05, f.z1 - 0.03); });
      G.position.set(f.x, 0, f.z0); I.position.set(-f.x, 0, -f.z0); G.add(I); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.51).rotateY(-Math.PI / 2), K.glass); p.position.set(-0.02, F + 1.015, 0.45); G.add(p); room.add(G); T.fridge = { G, k: 0, to: 0 };
      const name = paper(512, 110, (g, w, k) => { g.fillStyle = '#7e1a25'; g.fillRect(0, 0, w, k); g.fillStyle = '#fff'; g.font = '700 58px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('ANIMAL FOOD', w / 2, 76); }), n = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.172).rotateY(-Math.PI / 2), name.m); n.position.set(f.x - 0.032, F + 1.97, -4.57); room.add(n); }

    // The chopper: a press with a long lever
    T.chop = { base: group(() => { const x = 14.8, z = -3.78; soft(K.white, x - 0.17, x + 0.17, ty, ty + 0.05, z - 0.18, z + 0.18, 0.015); for (const q of [-1, 1]) put(K.steel, new THREE.CylinderGeometry(0.012, 0.012, 0.42, 10), x + 0.12, ty + 0.24, z + q * 0.14); soft(K.steel, x + 0.08, x + 0.16, ty + 0.42, ty + 0.46, z - 0.17, z + 0.17, 0.01); for (let i = 0; i < 7; i++) box(K.steel, x - 0.12, x + 0.05, ty + 0.051, ty + 0.056, z - 0.13 + i * 0.043, z - 0.127 + i * 0.043); }), plate: group(() => { soft(K.steel, -0.12, 0.06, 0, 0.025, -0.14, 0.14, 0.008); for (let i = 0; i < 6; i++) box(K.gray, -0.11, 0.05, -0.02, 0.002, -0.115 + i * 0.045, -0.111 + i * 0.045); put(K.steel, new THREE.CylinderGeometry(0.011, 0.011, 0.2, 8), 0, 0.12, 0); }), arm: group(() => { put(K.steel, limb([[0, 0, 0], [-0.2, 0.02, 0], [-0.42, 0.06, 0]], () => 0.011, 8, 8)); put(K.red, new THREE.CapsuleGeometry(0.02, 0.09, 4, 10).rotateZ(Math.PI / 2 - 0.18), -0.46, 0.068, 0); }), t: 9, n: 0 };
    T.chop.arm.position.set(14.92, ty + 0.44, -3.78); T.chop.plate.position.set(14.8, ty + 0.3, -3.78);

    // Scale, bowl and red numbers
    group(() => { const x = 14.66, z = -3; soft(K.white, x - 0.17, x + 0.15, ty, ty + 0.055, z - 0.17, z + 0.17, 0.02); lathe(K.steel, [[0.001, 0], [0.135, 0], [0.135, 0.012], [0.001, 0.014]], x + 0.01, ty + 0.058, z, 26); soft(K.dark, x - 0.225, x - 0.16, ty, ty + 0.098, z - 0.16, z + 0.16, 0.008); });
    T.led = paper(256, 80, () => {}); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.0875).rotateY(-Math.PI / 2), T.led.m); m.position.set(14.66 - 0.2265, ty + 0.049, -3); room.add(m); }
    T.bowl = group(() => { lathe(K.steel, [[0.001, 0.004], [0.07, 0.004], [0.115, 0.04], [0.148, 0.1], [0.155, 0.104], [0.15, 0.098], [0.112, 0.034], [0.068, 0.012], [0.001, 0.012]], 0, 0, 0, 30); }); T.bowl.position.set(14.67, ty + 0.07, -3);

    // The warm water tub with its thermometer
    group(() => { const x = 14.72, z = -2.22, w = 0.2, l = 0.25; box(K.tub, x - w, x + w, ty, ty + 0.012, z - l, z + l); for (const s of [-1, 1]) { box(K.tub, Math.min(x + s * w, x + s * (w - 0.012)), Math.max(x + s * w, x + s * (w - 0.012)), ty, ty + 0.17, z - l, z + l); box(K.tub, x - w, x + w, ty, ty + 0.17, Math.min(z + s * l, z + s * (l - 0.012)), Math.max(z + s * l, z + s * (l - 0.012))); } soft(K.blue, x - w - 0.012, x - w + 0.002, ty + 0.15, ty + 0.18, z - l - 0.01, z + l + 0.01, 0.004); });
    T.water = new THREE.Mesh(new THREE.PlaneGeometry(0.376, 0.476).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8cc3d6', transparent: true, opacity: 0.55, depthWrite: false })); T.water.position.set(14.72, ty + 0.13, -2.22); room.add(T.water);
    T.temp = paper(200, 80, () => {}); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.08).rotateY(-Math.PI / 2), T.temp.m); m.position.set(14.72 - 0.201, ty + 0.075, -2.22); room.add(m); }
    T.steam = [0, 1, 2, 3].map(i => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.halo, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.position.set(14.72, ty + 0.2, -2.35 + i * 0.09); room.add(m); return m; });

    // Vitamin shaker
    T.shaker = group(() => { lathe(K.white, [[0.001, 0], [0.034, 0], [0.034, 0.1], [0.028, 0.112]], 0, 0, 0, 16); lathe(K.teal, [[0.031, 0.1], [0.031, 0.125], [0.001, 0.132]], 0, 0, 0, 16); lathe(K.orange, [[0.0345, 0.03], [0.0345, 0.075]], 0, 0, 0, 16); }); T.shaker.position.set(14.95, ty, -2.62); T.shakeT = 9;
    T.dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: c.halo, color: '#fff3d0', size: 0.02, transparent: true, opacity: 0, depthWrite: false })); T.dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 90 }, (_, i) => [(Math.sin(i * 7.1) * 0.06), 0, Math.cos(i * 4.3) * 0.06][i % 3]), 3)); T.dust.frustumCulled = false; room.add(T.dust);

    // The recipe card on its stand
    T.card = paper(1024, 760, () => {}); group(() => { box(K.steel, 15.0, 15.012, ty, ty + 0.5, -3.32, -3.3); box(K.steel, 15.0, 15.012, ty, ty + 0.5, -2.7, -2.68); box(K.steel, 14.93, 15.08, ty, ty + 0.008, -3.34, -3.28); box(K.steel, 14.93, 15.08, ty, ty + 0.008, -2.72, -2.66); soft(K.wood, 14.985, 15.0, ty + 0.125, ty + 0.695, -3.38, -2.62, 0.006); });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.534).rotateY(-Math.PI / 2), T.card.m); m.position.set(14.982, ty + 0.41, -3); room.add(m); }
    // The board with today's meals
    T.board = paper(1024, 640, () => {}); group(() => { soft(K.wood, x1 - 0.035, x1 - 0.002, F + 1.62, F + 2.54, -3.78, -2.34, 0.01); }); { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.85).rotateY(-Math.PI / 2), T.board.m); m.position.set(x1 - 0.038, F + 2.08, -3.06); room.add(m); }

    // The cart for finished meals
    group(() => { const { x, z } = CART; for (const y of [0.3, 0.78]) { soft(K.steel, x - 0.42, x + 0.42, F + y, F + y + 0.022, z - 0.25, z + 0.25, 0.008); } for (const p of [-0.4, 0.4]) for (const q of [-0.23, 0.23]) { put(K.steel, new THREE.CylinderGeometry(0.013, 0.013, 0.86, 8), x + p, F + 0.5, z + q); put(K.black, new THREE.CylinderGeometry(0.045, 0.045, 0.026, 14).rotateX(Math.PI / 2), x + p, F + 0.047, z + q); } put(K.steel, limb([[x + 0.4, F + 0.9, z - 0.23], [x + 0.47, F + 0.98, z - 0.2], [x + 0.47, F + 0.98, z + 0.2], [x + 0.4, F + 0.9, z + 0.23]], () => 0.012, 14, 8)); }); blob(CART.x, CART.z, 1.1, 0.8, 0.5);

    // The sage green door to the viper room, half of it glass
    third = new THREE.Group(); { const a = D3.x - D3.w + 0.008, b = D3.x + D3.w - 0.008, z = D3.z - 0.025, y = D3.z + 0.025, I = apart(() => { box(K.sage, a, b, F + 0.012, F + 1.16, z, y); box(K.sage, a, b, F + 1.86, F + HD - 0.012, z, y); box(K.sage, a, a + 0.12, F + 1.16, F + 1.86, z, y); box(K.sage, b - 0.12, b, F + 1.16, F + 1.86, z, y); for (const q of [-1, 1]) { const w = q < 0 ? z - 0.008 : y; box(K.sage, a + 0.1, b - 0.1, F + 0.2, F + 0.24, w, w + 0.008); box(K.sage, a + 0.1, b - 0.1, F + 1, F + 1.04, w, w + 0.008); put(K.dark, new THREE.BoxGeometry(0.13, 0.022, 0.03), a + 0.09, F + 1.02 + 0.06, q < 0 ? z - 0.03 : y + 0.03); } });
      third.position.set(D3.x + D3.w, 0, D3.z); I.position.set(-D3.x - D3.w, 0, -D3.z); third.add(I); const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshBasicMaterial({ color: '#e6eee6', side: THREE.DoubleSide })); pane.position.set(-D3.w, F + 1.51, 0); third.add(pane);
      const tag = paper(512, 190, (g, w, k) => { g.fillStyle = '#a3202c'; g.fillRect(0, 0, w, k); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, k - 24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 74px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('VIPER ROOM', w / 2, 92, w - 60); g.font = '500 44px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('Count the snakes!', w / 2, 154, w - 60); }); for (const q of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.156), tag.m); m.rotation.y = q < 0 ? Math.PI : 0; m.position.set(-D3.w, F + 1.52, q * 0.012); third.add(m); } stage.add(third); }

    // The gray door to the basement
    fourth = new THREE.Group(); { const a = D4.x - D4.w + 0.008, b = D4.x + D4.w - 0.008, leaf = apart(() => { box(K.door4 ||= mat('#7f868c'), a, b, F + 0.012, F + HD - 0.012, z0 - 0.05, z0); box(K.steel, a + 0.02, b - 0.02, F + 0.02, F + 0.22, z0 - 0.056, z0 + 0.006); for (const q of [z0 - 0.08, z0 + 0.03]) put(K.steel, new THREE.BoxGeometry(0.12, 0.018, 0.016), b - 0.12, F + 1.02, q); put(K.steel, new THREE.CylinderGeometry(0.009, 0.009, 0.12, 8).rotateX(Math.PI / 2), b - 0.075, F + 1.02, z0 - 0.025); }); fourth.position.set(a, 0, z0); leaf.position.set(-a, 0, -z0); fourth.add(leaf); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), stairSign('To the amphibian room').m); m.position.set(D4.w - 0.008, F + 1.55, 0.004); fourth.add(m); room.add(fourth); }

    foods(ty); marks();
    { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: c.halo, color: '#000', transparent: true, opacity: 0.62, depthWrite: false }), shade.length), M = new THREE.Matrix4(); shade.forEach(([x, z, w, l], i) => m.setMatrixAt(i, M.makeScale(w * 1.25, 1, l * 1.2).setPosition(x, F + 0.006, z))); m.frustumCulled = false; room.add(m); }
    made = true; next(true);
  }

  /* ── Food ────────────────────────────────────────────────────────── */
  const PACKS = [['MOUSE', 0.075, 0.034, [15, 19]], ['BIG MOUSE', 0.1, 0.045, [26, 31]], ['RAT', 0.15, 0.07, [86, 104]]], EGGS = [[44, 0.9], [57, 1], [74, 1.13]];
  function foods(ty) {
    // Lettuce, hay and carrots, waiting to be chopped
    T.raw = group(() => { const ruffle = (a, w, l, lift, hue) => { const g = new THREE.PlaneGeometry(w, l, 6, 6), p = g.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / l + 0.5, r = 0.02 + v * l, wide = Math.sin(Math.PI * (0.12 + v * 0.74)) ** 0.7; p.setXYZ(i, Math.cos(a) * r - Math.sin(a) * u * w / 2 * wide, lift * v * v * 1.3 + 0.013 * Math.sin(u * 11 + v * 9 + a) * (0.3 + v) * Math.abs(u) + 0.022 * u * u * wide, Math.sin(a) * r + Math.cos(a) * u * w / 2 * wide); const q = new THREE.Color(hue).lerp(new THREE.Color('#eef2c2'), Math.max(0, 0.8 - Math.abs(u) * 3) * (1 - v * 0.6)); C.push(q.r, q.g, q.b); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); put(K.leaf, g, 0, 0.005, 0); };
      for (let i = 0; i < 13; i++) ruffle(i * 2.4, 0.2 - i * 0.007, 0.15 - i * 0.007, 0.02 + i * 0.0095, i % 3 ? '#5f9d37' : '#7fb84a');
      for (let i = 0; i < 16; i++) put(K.hay, new THREE.CylinderGeometry(0.0022, 0.0022, 0.22, 4).rotateX(Math.PI / 2 + 0.12 * Math.sin(i * 3)).rotateY(0.5 * Math.sin(i * 5)), -0.07 + 0.02 * Math.sin(i * 9), 0.02 + 0.0035 * i, 0.02 * Math.cos(i * 4)); for (const q of [-1, 1]) put(K.orange, new THREE.ConeGeometry(0.015, 0.15, 10).rotateX(Math.PI / 2 * q).rotateY(0.4 * q), 0.05, 0.03, 0.08 * q); });
    // Chopped bits: one batch, each bit somewhere on its way from the pile to the bowl
    const N = 150, g = new THREE.PlaneGeometry(0.03, 0.017, 2, 1); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 14); g.computeVertexNormals(); } T.bits = new THREE.InstancedMesh(g, K.bits, N); T.bits.frustumCulled = false; const col = new THREE.Color(); for (let i = 0; i < N; i++) T.bits.setColorAt(i, col.set(i % 7 === 3 ? '#e58a2e' : i % 4 === 1 ? '#cfb768' : ['#4f8a30', '#6ba63f', '#8fbf5c'][i % 3])); room.add(T.bits); T.bitAt = Array.from({ length: N }, (_, i) => ({ s: 0, k: 0, n: i }));
    T.tray = group(() => { const w = 0.15, l = 0.21; box(K.steel, -w, w, 0, 0.008, -l, l); for (const s of [-1, 1]) { box(K.steel, Math.min(s * w, s * (w - 0.008)), Math.max(s * w, s * (w - 0.008)), 0, 0.045, -l, l); box(K.steel, -w, w, 0, 0.045, Math.min(s * l, s * (l - 0.008)), Math.max(s * l, s * (l - 0.008))); } }); T.tray.position.set(14.52, ty, -3.5);
    // Wrapped, frozen food for the snakes: plain white parcels with a label
    const parcel = i => { const [name, r, h2] = PACKS[i], tag = T['tag' + i] ||= paper(256, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b5f9e'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.textAlign = 'center'; let q = 56; do g.font = `700 ${q}px "IBM Plex Sans", system-ui, sans-serif`; while (g.measureText(name).width > w - 24 && --q > 20); g.fillText(name, w / 2, 64 + q * 0.36); }), G = group(() => { soft(K.white, -r * 0.42, r * 0.42, 0, h2, -r * 0.62, r * 0.62, Math.min(0.014, h2 * 0.38)); }), m = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.98, r * 0.49), tag.m); m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); m.position.y = h2 + 0.0015; G.add(m); return G; };
    T.pack = PACKS.map((_, i) => { const G = parcel(i); G.visible = false; return G; }); T.new = i => parcel(i);
    const egg = i => { const G = group(() => { const k = EGGS[i][1]; put(K.egg, new THREE.SphereGeometry(1, 20, 14).scale(0.0215 * k, 0.0215 * k, 0.029 * k), 0, 0.0215 * k, 0); }); return G; }; T.eggs = EGGS.map((_, i) => { const G = egg(i); G.visible = false; return G; }); T.newEgg = egg;
    const fish = () => group(() => { for (let i = 0; i < 3; i++) { const g = new THREE.SphereGeometry(1, 12, 8), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const z = p.getZ(j), t = z < -0.55 ? 0.35 + (-0.55 - z) * 2.2 : Math.sqrt(Math.max(0.12, 1 - z * z * 0.8)); p.setXYZ(j, p.getX(j) * 0.009, p.getY(j) * 0.016 * t, z * 0.048); } g.computeVertexNormals(); g.rotateZ(1.3).rotateY(i * 1.1 - 0.9); put(i === 1 ? K.pink : K.silver, g, (i - 1) * 0.022, 0.012 + 0.006 * i, (i % 2) * 0.02); } }); T.fish = fish; T.fishTub = group(() => { for (let i = 0; i < 9; i++) { const f = new THREE.SphereGeometry(1, 10, 7).scale(0.009, 0.015, 0.046).rotateZ(1.3).rotateY(i * 1.7); put(i % 4 === 1 ? K.pink : K.silver, f, 0.09 * Math.sin(i * 2.3), 0.022 + 0.004 * (i % 3), 0.14 * Math.cos(i * 1.9)); } }); T.fishTub.position.copy(T.tray.position); T.fishTub.visible = false;
    // Lidded boxes for the finished meals
    T.boxes = [0, 1, 2].map(() => { const G = new THREE.Group(), base = apart(() => { const w = 0.12, l = 0.15, y = 0.1; box(K.tub, -w, w, 0, 0.006, -l, l); for (const s of [-1, 1]) { box(K.tub, Math.min(s * w, s * (w - 0.006)), Math.max(s * w, s * (w - 0.006)), 0, y, -l, l); box(K.tub, -w, w, 0, y, Math.min(s * l, s * (l - 0.006)), Math.max(s * l, s * (l - 0.006))); } }), lid = apart(() => { soft(K.teal, -0.126, 0.126, 0, 0.014, -0.156, 0.156, 0.005); }), tag = paper(512, 110, () => {}), m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.056).rotateY(-Math.PI / 2), tag.m); m.position.set(-0.1215, 0.052, 0); G.add(base, lid, m); G.visible = false; room.add(G); return { G, lid, tag, t: 9 }; });
  }
  /** A soft ring that breathes over whatever is needed next. */
  function marks() { const t = c.toTexture(own(128, 128, g => { g.strokeStyle = 'rgba(255,226,120,1)'; g.shadowColor = '#ffcf4a'; g.shadowBlur = 12; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); }), true, false); T.ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); T.ring.renderOrder = 9; T.ring.visible = false; room.add(T.ring); }

  /* ── Recipes and the work itself ─────────────────────────────────── */
  const MIX = { salad: ['Hay, greens and carrots', ['fetch', 'chop', 'weigh', 'pack']], snake: ['Thawed in the refrigerator', ['fetch', 'weigh', 'warm', 'pack']], fish: ['Fish and shrimp', ['fetch', 'weigh', 'dust', 'pack']], egg: ['One boiled egg', ['fetch', 'weigh', 'pack']] };
  const TELL = { fetch: 'Tap the refrigerator', chop: 'Tap the red handle to chop', weigh: { salad: 'Tap the pile to fill the bowl', snake: 'Tap parcels until the scale is right', fish: 'Tap the fish to fill the bowl', egg: 'Tap an egg to weigh it' }, warm: 'Tap the warm water', dust: 'Tap the shaker: vitamins!', pack: 'Lid on!' }, SHORT = { fetch: 'Get the food', chop: 'Chop it', weigh: 'Weigh it', warm: 'Warm it', dust: 'Add vitamins', pack: 'Put the lid on' };
  const J = { r: null, i: 0, sum: 0, load: [], pile: 0, t: 0, hold: 0, idle: 0, wait: 0, done: 0, temp: 6, taps: 0, extra: false, gift: '', told: false };
  const step = () => J.r ? MIX[J.r.kind][1][J.i] : '', say = () => { const s = step(), q = TELL[s]; return typeof q === 'string' ? q : q?.[J.r.kind] || ''; };
  /** The next meal: today's three first, then any other, as often as she likes. */
  function next(first = false, pick = null) {
    const list = c.meals(), todo = list.filter(m => !m.done), r = pick || todo[0] || (first ? null : c.extra(J.r?.key)); J.done = list.length - todo.length; J.all = !todo.length; J.r = r; Object.assign(J, { i: 0, sum: 0, pile: 0, t: 0, hold: 0, idle: 0, wait: 0, temp: 6, taps: 0, extra: !todo.length });
    for (const l of J.load) l.G.removeFromParent(); J.load = []; for (const b of T.bitAt) { b.s = 0; b.k = 0; } T.raw.visible = false; for (const G of [...T.pack, ...T.eggs, T.fishTub]) G.visible = false; T.fridge.to = 0; drawBoard(list); drawCard(); drawLed(); drawTemp(); shelfBoxes(list);
  }
  /** Meals already made today stand on the cart when she comes in. */
  function shelfBoxes(list) { list.filter(m => m.done).slice(0, 3).forEach((m, i) => { const b = T.boxes[i]; if (b.G.visible && b.key === m.key) return; b.key = m.key; stick(b, m); b.G.visible = true; b.t = 9; b.lid.position.y = 0.1; b.G.position.set(CART.x - 0.25 + i * 0.27, F + 0.802, CART.z); b.G.rotation.y = 0; }); }
  const FF = 'Fredoka, "IBM Plex Sans", system-ui, sans-serif', fitted = (g, t, w, size, weight = 700) => { let q = size; do g.font = `${weight} ${q}px ${FF}`; while (g.measureText(t).width > w && --q > 14); return q; };
  function stick(b, m) { const g = b.tag.g; g.fillStyle = '#b3202d'; g.fillRect(0, 0, 512, 110); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, 512, 8); g.fillStyle = '#fff'; g.textAlign = 'center'; const q = fitted(g, m.who, 480, 58); g.fillText(m.who, 256, 55 + q * 0.35); b.tag.t.needsUpdate = true; }
  function drawBoard(list) {
    const { g, t } = T.board, w = 1024; g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, 640); c.veil(g, 'cloud', '#dfe6e6', 0.5, 1); g.textAlign = 'left'; g.fillStyle = '#1f5a4b'; g.font = `700 70px ${FF}`; g.fillText('Today’s meals', 56, 96); g.fillRect(56, 118, 912, 5);
    list.forEach((m, i) => { const y = 190 + i * 150; g.strokeStyle = '#4a5a58'; g.lineWidth = 6; g.strokeRect(60, y, 74, 74); if (m.done) { g.strokeStyle = '#2f9a5b'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(70, y + 36); g.lineTo(94, y + 62); g.lineTo(144, y - 8); g.stroke(); } g.fillStyle = m.done ? '#8a9793' : '#23302d'; fitted(g, m.who, 780, 56); g.fillText(m.who, 176, y + 40); g.fillStyle = m.done ? '#a5afac' : '#7a4b22'; fitted(g, MIX[m.kind][0], 780, 38, 500); g.fillText(MIX[m.kind][0], 176, y + 86); }); t.needsUpdate = true;
  }
  const mass = v => v >= 1000 ? `${(v / 1000).toFixed(1)} kg` : `${Math.round(v)} g`;
  function drawCard() {
    const { g, t } = T.card, w = 1024, r = J.r; g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, 760); g.fillStyle = '#1f6f5c'; g.fillRect(0, 0, w, 138); g.textAlign = 'center'; g.fillStyle = '#fff';
    if (!r) { fitted(g, 'All meals are ready!', 940, 84); g.fillText('All meals are ready!', w / 2, 98); g.fillStyle = '#2b3a36'; g.font = `600 58px ${FF}`; ['The cart goes out to', 'the animals tonight.', '', 'Tap the board to make', 'one more.'].forEach((q, i) => g.fillText(q, w / 2, 250 + i * 84)); t.needsUpdate = true; return; }
    const q = fitted(g, r.who, 950, 82); g.fillText(r.who, w / 2, 70 + q * 0.34); g.textAlign = 'left'; g.fillStyle = '#7a4b22'; fitted(g, MIX[r.kind][0], 900, 50, 600); g.fillText(MIX[r.kind][0], 60, 204);
    const goal = `${r.lo} to ${r.hi} g`, line = r.kg ? `Weighs ${mass(r.kg * 1000)}. Meal: ${goal}` : `Fill the bowl: ${goal}`; g.fillStyle = '#23302d'; fitted(g, line, 900, 52, 600); g.fillText(line, 60, 272); g.fillStyle = '#d8ceb0'; g.fillRect(60, 300, 904, 4);
    const s = MIX[r.kind][1], h = 340 / s.length + 4; s.forEach((k, i) => { const y = 318 + i * h; if (i === J.i) { g.fillStyle = '#ffe08a'; g.beginPath(); g.roundRect(44, y, 936, h - 8, 18); g.fill(); } g.beginPath(); g.arc(96, y + h / 2 - 4, 27, 0, 7); g.fillStyle = i < J.i ? '#2f9a5b' : i === J.i ? '#c2521f' : '#b9b196'; g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 36px ${FF}`; g.fillText(i < J.i ? '✓' : String(i + 1), 96, y + h / 2 + 9); g.textAlign = 'left'; g.fillStyle = i < J.i ? '#8d9a91' : '#23302d'; g.font = `${i === J.i ? 700 : 500} 46px ${FF}`; g.fillText(SHORT[k], 148, y + h / 2 + 12); });
    const over = step() === 'weigh' && J.sum > r.hi; g.fillStyle = over ? '#b3202d' : '#1f6f5c'; g.fillRect(0, 676, w, 84); g.fillStyle = '#fff'; g.textAlign = 'center'; const m = over ? 'Too much! Tap the bowl.' : say(); fitted(g, m, 960, 54); g.fillText(m, w / 2, 737); t.needsUpdate = true;
  }
  function drawLed() { const { g, t } = T.led, r = J.r, ok = r && J.sum >= r.lo && J.sum <= r.hi; g.fillStyle = '#160a0a'; g.fillRect(0, 0, 256, 80); g.fillStyle = ok ? '#5dff8a' : r && J.sum > r.hi ? '#ffb02e' : '#ff4a3a'; g.font = '700 60px "IBM Plex Mono", ui-monospace, monospace'; g.textAlign = 'right'; g.fillText(`${Math.round(J.sum)} g`, 238, 61); t.needsUpdate = true; }
  function drawTemp() { const { g, t } = T.temp; g.fillStyle = '#101814'; g.fillRect(0, 0, 200, 80); g.fillStyle = J.temp > 29 ? '#5dff8a' : '#7fd4ff'; g.font = '700 50px "IBM Plex Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(`${Math.round(J.temp)} °C`, 100, 58); t.needsUpdate = true; }

  const moving = [];                                                                            // {G, a, b, t, T, up, then}
  /** Something floats over to where it is needed, in a small arc. */
  function fly(G, to, T2 = 0.7, up = 0.22, then = null, wait = 0) { const i = moving.findIndex(m => m.G === G); if (i >= 0) moving.splice(i, 1); moving.push({ G, a: G.position.clone(), b: to.clone(), t: -wait, T: T2, up, then }); }
  const seat = i => { const a = i * 2.2 + 0.6, r = i ? 0.045 : 0; return V(14.67 + Math.cos(a) * r, F + TABLE.y + 0.083 + 0.026 * (i / 3 | 0), -3 + Math.sin(a) * r); };
  const between = (a, b) => a + Math.random() * (b - a);
  function advance() { J.i++; J.t = 0; J.idle = 0; J.hold = 0; J.taps = 0; drawCard(); const s = step(); if (s === 'pack') pack(); else if (s) c.sound('click'); }
  /** What a tap on each thing does. True when it was of use. */
  const DO = {
    fridge() { if (step() !== 'fetch' || T.fridge.to) return false; const k = J.r.kind, from = V(R.x1 - 0.45, F + 1.45, -4.57), ty = F + TABLE.y; T.fridge.to = 1; c.sound('swish');
      if (k === 'salad') { T.raw.visible = true; T.raw.position.copy(from); T.raw.scale.setScalar(1); fly(T.raw, V(14.77, ty + 0.06, -3.78), 0.95, 0.3, () => { T.fridge.to = 0; advance(); }, 0.45); }
      else { const set = k === 'snake' ? T.pack : k === 'egg' ? T.eggs : [T.fishTub], at = i => k === 'snake' ? V(14.52, ty + 0.01, -3.62 + [0, 0.1, 0.23][i]) : k === 'egg' ? V(14.52, ty + 0.01, -3.61 + i * 0.11) : V(14.52, ty, -3.5); set.forEach((G, i) => { G.visible = true; G.scale.setScalar(1); G.position.copy(from).add(V(0, 0, i * 0.1)); fly(G, at(i), 0.95, 0.3, i === set.length - 1 ? () => { T.fridge.to = 0; advance(); } : null, 0.45 + i * 0.1); }); } return true; },
    chop() { if (step() !== 'chop' || T.chop.t < 0.55) return false; T.chop.t = 0; J.taps++; return true; },
    pile(i = 0) { if (step() !== 'weigh' || J.wait > 0) return false; const r = J.r, k = r.kind; if (J.sum > r.hi) { c.sound('tap'); return true; } if (J.sum >= r.lo) return true; J.hold = 0; J.idle = 0; c.sound('rustle');
      if (k === 'salad') { const g = between(0.19, 0.25) * r.hi, n = Math.ceil(150 / 6.2), l = T.bitAt.filter(b => b.s === 1).slice(0, n); l.forEach((b, j) => { b.s = 2; b.k = -j * 0.012; b.p = null; }); J.load.push({ g, bits: l, G: new THREE.Group() }); J.sum += g; }
      else { const G = k === 'snake' ? T.new(i) : k === 'egg' ? T.newEgg(i) : T.fish(), src = k === 'snake' ? T.pack[i] : k === 'egg' ? T.eggs[i] : T.fishTub, g = k === 'snake' ? between(...PACKS[i][3]) : k === 'egg' ? EGGS[i][0] : between(0.2, 0.26) * r.hi; if (k === 'egg') { if (J.load.length) DO.bowl(); src.visible = false; } G.position.copy(src.position); J.load.push({ g, G, i }); fly(G, k === 'egg' ? seat(0) : seat(J.load.length - 1), 0.45, 0.16); J.sum += g; } J.wait = 0.5; return true; },
    bowl() { if (step() !== 'weigh' || !J.load.length) return false; const l = J.load.pop(), k = J.r.kind; J.sum = Math.max(0, J.sum - l.g); J.hold = 0; c.sound('rustle'); if (l.bits) for (const b of l.bits) { b.s = 1; b.k = 0; b.p = null; } else { const src = k === 'snake' ? T.pack[l.i] : k === 'egg' ? T.eggs[l.i] : T.fishTub; fly(l.G, src.position, 0.4, 0.14, () => { l.G.removeFromParent(); if (k === 'egg') src.visible = true; }); } J.wait = 0.4; return true; },
    warm() { if (step() !== 'warm' || J.taps) return false; J.taps = 1; J.t = 0; J.load.forEach((l, i) => fly(l.G, V(14.72 + 0.07 * Math.cos(i * 2.3), F + TABLE.y + 0.085, -2.22 + 0.11 * Math.sin(i * 1.9)), 0.7, 0.2, () => c.sound('splash'), i * 0.08)); return true; },
    dust() { if (step() !== 'dust' || T.shakeT < 0.6) return false; T.shakeT = 0; J.taps++; J.idle = 0; c.sound('rustle'); return true; },
    board() { if (J.r) return false; next(); c.chime([523, 659]); return true; } };
  /** Everything goes into its box, the lid snaps on, the label shows whose it is, and the box rides to the cart. */
  function pack() {
    const n = J.done % 3, b = T.boxes[n], r = J.r, ty = F + TABLE.y, at = V(14.5, ty, -2.62); Object.assign(b, { key: r.key, t: 0, n }); stick(b, r); b.G.visible = true; b.G.position.set(14.5, ty - 0.02, -2.62); b.lid.position.set(0, 0.5, 0); b.lid.visible = false; const into = i => at.clone().add(V(0.05 * Math.cos(i * 2.2), 0.012 + 0.012 * (i % 3), 0.07 * Math.sin(i * 2.2)));
    J.load.forEach((l, i) => { if (l.bits) for (const q of l.bits) { q.s = 3; q.k = -0.25 - Math.random() * 0.3; q.p = null; q.b = b; } else fly(l.G, into(i), 0.55, 0.2, null, 0.3 + i * 0.07); }); J.now = b;
  }
  function packing(dt) {
    const b = J.now; if (!b) return; const was = b.t; b.t += dt; const past = v => was < v && b.t >= v;
    if (b.t > 1.25) { b.lid.visible = true; b.lid.position.y = lerp(0.42, 0.1, S(b.t, 1.25, 1.7)); } if (past(1.7)) { c.sound('click'); for (const l of J.load) l.G.visible = false; for (const q of T.bitAt) if (q.s === 3) q.s = 0; }
    if (past(2.05)) { fly(b.G, V(CART.x - 0.25 + b.n * 0.27, F + 0.802, CART.z), 1.1, 0.25); c.sound('swish'); c.chime([659, 784, 1047]); }
    if (past(3.4)) { J.now = null; const r = J.r; c.log(r, J.sum, J.extra); J.gift = r.tool || J.gift; if (r.tool) c.say(`Take it to ${r.short} when you go back out!`); next(!J.extra && !c.meals().some(m => !m.done)); if (!J.r) c.chime([523, 659, 784, 1047]); }
  }
  const e = V(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = V(1, 1, 1);
  function work(dt) {
    J.idle += dt; J.t += dt; J.wait = Math.max(0, J.wait - dt);
    for (let i = moving.length - 1; i >= 0; i--) { const m = moving[i]; if (!m) continue; m.t += dt; if (m.t < 0) continue; const k = Math.min(1, m.t / m.T), s = k * k * (3 - 2 * k); m.G.position.lerpVectors(m.a, m.b, s); m.G.position.y += m.up * Math.sin(Math.PI * k); if (k === 1) { moving.splice(moving.indexOf(m), 1); m.then?.(); } }
    { const f = T.fridge; f.k += (f.to - f.k) * (1 - Math.exp(-dt * 5)); f.G.rotation.y = -1.5 * f.k; }
    // The press comes down, and part of the greens falls out as bits
    { const q = T.chop, was = q.t; q.t += dt; const k = q.t < 0.5 ? Math.sin(Math.PI * Math.min(1, q.t / 0.5)) : 0; q.arm.rotation.z = lerp(-0.42, 0.42, k); q.plate.position.y = F + TABLE.y + lerp(0.3, 0.075, k); if (was < 0.24 && q.t >= 0.24) { c.sound('crunch'); const n = J.taps; T.raw.scale.set(1 - n * 0.12, Math.max(0.1, 1 - n * 0.24), 1 - n * 0.12); T.bitAt.slice((n - 1) * 38, n * 38).forEach(b => { b.s = 1; b.k = -Math.random() * 0.2; b.p = null; }); if (n >= 4) T.raw.visible = false; } if (step() === 'chop' && J.taps >= 4 && q.t > 0.75) advance(); }
    // Bits: 1 in the tray, 2 in the bowl, 3 in the box
    for (const b of T.bitAt) { const i = b.n, a = i * 2.4, r = Math.sqrt((i % 50 + 0.5) / 50); b.p ||= b.w?.clone() || V(14.78, F + TABLE.y + 0.07, -3.78); b.k += dt; const k = clamp(b.k / 0.4, 0, 1), to = b.s === 1 ? e.set(14.52 + Math.cos(a) * r * 0.115, F + TABLE.y + 0.014 + 0.035 * (1 - r) + i % 5 * 0.004, -3.5 + Math.sin(a) * r * 0.17) : b.s === 2 ? e.set(14.67 + Math.cos(a) * r * 0.1, F + TABLE.y + 0.092 + r * r * 0.03 + 0.05 * (1 - r) * Math.min(1, J.load.length / 4) + i % 4 * 0.004, -3 + Math.sin(a) * r * 0.1) : e.set(14.5 + Math.cos(a) * r * 0.09, F + TABLE.y + 0.02 + i % 6 * 0.006, -2.62 + Math.sin(a) * r * 0.115), W1 = b.w ||= V(0, 0, 0); W1.lerpVectors(b.p, to, k); W1.y += 0.14 * Math.sin(Math.PI * k); M4.compose(W1, Q.setFromEuler(EU.set(-1.57 + 0.7 * Math.sin(i * 5.1), 0.6 * Math.sin(i * 3.3), i * 1.9)), ONE); if (!b.s) { M4.makeScale(0, 0, 0); b.w = null; } T.bits.setMatrixAt(i, M4); } T.bits.instanceMatrix.needsUpdate = true;
    // The scale settles; right for a moment means right
    const s = step(), r = J.r; if (s === 'weigh') { const ok = J.sum >= r.lo && J.sum <= r.hi; if (J.shown !== J.sum && J.wait < 0.12) { J.shown = J.sum; drawLed(); drawCard(); if (ok) c.chime([784, 1047]); } if (ok && J.wait === 0 && !moving.length && (J.hold += dt) > 0.8) advance(); } else J.shown = -1;
    if (s === 'warm' && J.taps) { const t = J.t - 0.9, v = 6 + 26 * S(t, 0, 3.4); if (Math.round(v) !== Math.round(J.temp)) { J.temp = v; drawTemp(); } if (t > 3.9) { J.load.forEach((l, i) => fly(l.G, seat(i), 0.6, 0.2, null, i * 0.06)); c.sound('splash'); J.temp = 32; advance(); } } T.steam.forEach((m, i) => { const u = (clock * 0.32 + i * 0.27) % 1, k = s === 'warm' ? 0.2 : 0.07; m.material.opacity = k * Math.sin(Math.PI * u); m.position.y = F + TABLE.y + 0.14 + u * 0.32; m.scale.setScalar(0.14 + 0.2 * u); });
    { const q = T.shaker; T.shakeT += dt; const on = s === 'dust', home = V(14.95, F + TABLE.y, -2.62), up = V(14.6, F + TABLE.y + 0.36, -2.93); T.sk = clamp((T.sk || 0) + (on ? dt : -dt) / 0.5, 0, 1); q.position.lerpVectors(home, up, T.sk * T.sk * (3 - 2 * T.sk)); const w = T.shakeT < 0.6 ? Math.sin(T.shakeT * 32) * (1 - T.shakeT / 0.6) : 0; q.rotation.x = -2.5 * S(T.sk, 0.4, 1); q.position.y += 0.03 * w; const d = T.shakeT; T.dust.material.opacity = d < 0.9 ? 0.8 * (1 - d / 0.9) : 0; T.dust.position.set(14.66, F + TABLE.y + 0.33 - 0.22 * Math.min(1, d / 0.6), -3); if (on && J.taps >= 3 && T.shakeT > 0.8) advance(); }
    packing(dt);
    // Where the ring goes, and a word when she seems to be looking for the next thing
    const at = J.now || !J.r && !J.all ? null : AIM[J.r ? s === 'weigh' && J.sum > r.hi ? 'bowl' : s : 'board']; const busy = s === 'fetch' && T.fridge.to || s === 'warm' && J.taps; T.ring.visible = !!at && !busy && at !== AIM.pack && I.at === 'room'; if (T.ring.visible) { const u = 0.5 + 0.5 * Math.sin(clock * 3.4); T.ring.position.set(...at.slice(0, 3)); T.ring.scale.setScalar(at[3] * (0.92 + 0.16 * u)); T.ring.material.opacity = 0.35 + 0.5 * u; }
    if (J.idle > 9 && T.ring.visible && !J.told && atWork()) { J.told = true; c.say(J.r ? say() + '.' : 'Tap the board to make one more.'); } if (J.idle < 1) J.told = false;
  }
  const ty0 = F + TABLE.y, AIM = { fetch: [R.x1 - 0.78, F + 1.1, -4.57, 0.95], chop: [14.5, ty0 + 0.66, -3.78, 0.26], weigh: [14.52, ty0 + 0.05, -3.5, 0.42], bowl: [14.67, ty0 + 0.12, -3, 0.42], warm: [14.72, ty0 + 0.13, -2.22, 0.55], dust: [14.6, ty0 + 0.42, -2.93, 0.26], pack: [14.5, ty0, -2.62, 0], board: [R.x1 - 0.1, F + 2.08, -3.06, 1.5] };
  const atWork = () => Math.hypot(player.x - POST.x, player.z - POST.z) < 0.5;

  const down = cellar({ THREE, c, F, K, V, mat, paper, own, room: deep, player, glow, concrete: () => concrete() });

  /* ── Walls to walk into ──────────────────────────────────────────── */
  const VS = {}; const solids = c.solids, solid = (x0, x1, z0, z1) => { const s = { x0, x1, z0, z1, on: true }; solids.push(s); return s; };
  { const east = solids.find(s => s.x0 === 9 && s.x1 >= 12 && s.z0 <= -9 && s.z1 >= 9), z1 = east.z1; Object.assign(east, { x1: R.x0, z1: ZD - W - 0.03 }); solid(9, R.x0, ZD + W + 0.03, z1); solid(R.x0, 20, -9, R.z0); for (const q of down.SOLID) solid(...q); c.nodes.push(...down.NODES, [D4.x, -5.7]); solid(R.x0, D3.x - D3.w, R.z1, 0.72); solid(D3.x + D3.w, 20, R.z1, 0.72); solid(R.x0, 20, 5.05, 9); solid(R.x0 - 0.05, R.x0 + 0.02, 0.7, 5.1); solid(R.x1, 20, 0.7, 5.1); solid(13.2, 16.1, 4.28, 5); const cart2 = solid(14, 14.6, 3.68, 4.12); VS.cart = cart2; solid(R.x1, 20, -9, 9);
    solid(TABLE.x - TABLE.w / 2, TABLE.x + TABLE.w / 2, TABLE.z - TABLE.l / 2, TABLE.z + TABLE.l / 2); solid(R.x1 - 0.72, R.x1, -6, -4.1); solid(R.x1 - 0.62, R.x1, -2, 0.3); solid(12.1, 12.76, -0.2, 0.44); solid(13.9, 15.3, R.z0, R.z0 + 0.5); solid(CART.x - 0.44, CART.x + 0.5, CART.z - 0.26, CART.z + 0.26); }
  const bar = x => solid(x - 0.05, x + 0.05, ZD - W - 0.03, ZD + W + 0.03), bar1 = bar(X0 + 0.06), bar2 = bar(X1 - 0.02), bar3 = solid(D3.x - D3.w, D3.x + D3.w, D3.z - 0.04, D3.z + 0.04), setBar = (b, x, shut) => { b.on = shut; b.x0 = shut ? x - 0.05 : 999; b.x1 = shut ? x + 0.05 : 999.1; };
  c.nodes.push([8.3, ZD], [10.5, ZD], [12.75, ZD], [13.2, -4.9], [15.8, -4.6], [15.85, -2.4], [13.1, -2], [12.86, -1.9], [12.86, -0.65], [13.45, -0.65], [D3.x, -0.25], [D3.x, 1.5], [14.65, 2.86], [13.63, 2.86], [15.67, 2.86]);

  const nest = vipers({ THREE, c, F, K, V, mat, paper, own, room: vault, concrete, doorX: D3.x, player });
  const inVault = () => player.z > D3.z && player.x < 28, setBar3 = shut => { bar3.on = shut; bar3.x0 = shut ? D3.x - D3.w : 999; bar3.x1 = shut ? D3.x + D3.w : 999.1; };
  /** The door between kitchen and viper room. It lets nobody out who has not counted the snakes. */
  function viperDoor(dt) { const go = I.go[0], close = Math.abs(player.x - D3.x) < 0.7 && Math.abs(player.z - D3.z) < (I.three > 0 ? 1.45 : 0.85), face = -Math.cos(player.yaw) * (inVault() ? -1 : 1), was = inVault(); let want = go ? !!go.third : close && (I.three > 0 || face > 0.6);
    if (want && was && !go && I.three === 0 && !nest.safe) { want = false; if (!I.asked && Math.hypot(player.vx, player.vz) > 0.3) { I.asked = true; nest.leaving(); } } if (!close) I.asked = false; if (want && !nest.made) nest.build();
    const v = clamp(I.three + (want ? dt : -dt) / 0.6, 0, 1); if (v !== I.three) { if (I.three === 0) c.sound('click'); if (v === 0) c.sound('tap'); I.three = v; third.rotation.y = -1.6 * v * v * (3 - 2 * v); setBar3(v < 0.6); } const now = inVault(); if (now !== I.was) { I.was = now; if (now) nest.arrive(); } vault.visible = nest.made && (I.three > 0 || now); room.visible = !now || I.three > 0; if (nest.made) { const x = nest.T.cart.position.x; VS.cart.x0 = x - 0.32; VS.cart.x1 = x + 0.32; } }
  const toVipers = () => [{ x: D3.x, z: -0.28, yaw: Math.PI, third: true, when: () => true }, { x: D3.x, z: 1.5, yaw: Math.PI, third: true, when: () => I.three > 0.9 }, { third: false, get x() { return nest.view().x; }, z: 2.86, yaw: Math.PI, pitch: -0.31, when: () => true }], fromVipers = () => [{ x: D3.x, z: 1.6, yaw: 0, third: true, when: () => true }, { x: D3.x, z: -0.28, yaw: 0, third: true, when: () => I.three > 0.9 }, { ...POST, when: () => true }];

  /* ── Down to the basement, and up again ──────────────────────────── */
  const DARK = { t: 9, f: null }, veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#050607;opacity:0;pointer-events:none;z-index:1'; document.body.append(veil);
  /** A moment of darkness on the stairs, with footsteps. f runs while nothing can be seen. */
  function dark(f) { if (DARK.t < 1.3) return; DARK.t = 0; DARK.f = f; I.go = []; I.walk = null; c.hush(); }
  function darkStep(dt) { if (DARK.t > 1.3) return; const was = DARK.t; DARK.t += dt; const past = v => was < v && DARK.t >= v; if (past(0.12) || past(0.42) || past(0.72)) c.sound('tap'); if (DARK.f && DARK.t > 0.5) { const f = DARK.f; DARK.f = null; f(); } veil.style.opacity = DARK.t > 1.3 ? 0 : S(DARK.t, 0.05, 0.42) * (1 - S(DARK.t, 0.75, 1.25)); }
  const place = P => { Object.assign(player, { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch ?? -0.05, vx: 0, vz: 0 }); c.halt(); };
  /** Into the basement: from the kitchen (-1) or from the amphibian room (1). */
  function dive(from) { if (from > 0) { c.amph().leave(); cross(true); } if (!down.made) down.build(); else down.fresh(); I.at = 'cellar'; I.one = I.two = I.three = I.four = 0; room.visible = vault.visible = gate.visible = lock.visible = false; deep.visible = true; place(down.start(from)); }
  function rise(to) {
    const A = c.amph(); if (to > 0 && (!A?.ready || c.busy())) { if (clock - (I.told ?? -9) > 5) { I.told = clock; c.say(c.busy() ? 'This door is locked just now. The other stairs lead back to the kitchen.' : 'The amphibian room is still waking up. Try again in a moment!'); } return; }
    dark(() => {
      deep.visible = false; gate.visible = true; setBar(bar1, X0 + 0.06, true); setBar(bar2, X1 - 0.02, true); first.rotation.y = 0; if (second) second.rotation.y = 0;
      if (to < 0) { I.at = 'room'; room.visible = lock.visible = true; if (fourth) fourth.rotation.y = 0; place({ x: D4.x, z: R.z0 + 0.95, yaw: Math.PI }); return; }
      const gift = J.gift; J.gift = ''; cross(false); J.gift = gift; I.at = 'hall'; lock.visible = false; A.enter(); place({ x: AD.x, z: A.ZS - 1.15, yaw: 0 });
    });
  }
  const upstairs = s => { I.go = [{ x: 31.6, z: s * 4.95, yaw: s < 0 ? 0 : Math.PI, when: () => true, then: () => rise(s) }]; I.walk = null; c.hush(); };
  /** The kitchen's door to the stairs opens by itself close by, or for a tap. */
  function stairDoor(dt) {
    const near = z => player.z < R.z0 + z && Math.abs(player.x - D4.x) < 0.6 && !inVault(), face = Math.cos(player.yaw) > 0.5, led = I.go[0]?.stairs, v = clamp(I.four + (DARK.f || led || near(1) && face && !I.go.length ? dt : -dt) / 0.5, 0, 1);
    if (v !== I.four) { if (I.four === 0) c.sound('click'); if (v === 0) c.sound('tap'); I.four = v; fourth.rotation.y = 1.5 * v * v * (3 - 2 * v); }
    if (near(0.42) && face && !c.gliding() && v > 0.7 && c.held() || led && v > 0.95 && !c.gliding() && near(1)) dark(() => dive(-1));
  }
  /** The same kind of door in the amphibian room, on the wall it shares with the way in. */
  const AD = { x: 7.22, w: 0.4, G: null, m: [], k: 0, open: false };
  function amphDoor() {
    const A = c.amph(); if (AD.G || !A?.room) return; const z = A.ZS, G = AD.G = new THREE.Group(), { x, w } = AD, flat = color => { const m = new THREE.MeshBasicMaterial({ color }); m.userData.c = m.color.clone(); AD.m.push(m); return m; }, frame = flat('#8d949a'), leaf = flat('#7f868c'), edge = flat('#6b7278'), plate = flat('#b9c0c5'), hole = flat('#0b0c0d'), sign = stairSign('To the kitchen').m; sign.userData.c = sign.color.clone(); AD.m.push(sign);
    G.add(apart(() => { box(frame, x - w - 0.07, x - w, F, F + HD + 0.07, z - 0.07, z); box(frame, x + w, x + w + 0.07, F, F + HD + 0.07, z - 0.07, z); box(frame, x - w, x + w, F + HD, F + HD + 0.07, z - 0.07, z); box(hole, x - w, x + w, F, F + HD, z - 0.012, z - 0.008); }));
    const L = AD.leaf = new THREE.Group(), a = x + w - 0.006, b = x - w + 0.006, body = apart(() => { box(leaf, b, a, F + 0.01, F + HD - 0.01, z - 0.06, z - 0.02); box(edge, b, a, F + 0.01, F + HD - 0.01, z - 0.0205, z - 0.019); box(plate, b + 0.02, a - 0.02, F + 0.02, F + 0.22, z - 0.066, z - 0.058); box(plate, b + 0.05, b + 0.17, F + 1.01, F + 1.03, z - 0.1, z - 0.085); box(plate, b + 0.05, b + 0.07, F + 1.01, F + 1.03, z - 0.1, z - 0.05); });
    L.position.set(a, 0, z - 0.06); body.position.set(-a, 0, 0.06 - z); L.add(body); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), sign); m.rotation.y = Math.PI; m.position.set(-w, F + 1.55, -0.004); L.add(m); G.add(L); A.room.add(G);
  }
  function amphStep(dt) {
    const A = c.amph(); if (!A) return; amphDoor(); if (!AD.G) return; if (!A.away) { if (AD.k) { AD.k = 0; AD.leaf.rotation.y = 0; } AD.open = false; return; }
    const v = clamp(AD.k + (AD.open ? dt : -dt) / 0.5, 0, 1); if (v !== AD.k) { AD.k = v; AD.leaf.rotation.y = -1.45 * v * v * (3 - 2 * v); } const d = A.day.value; if (d !== AD.day) { AD.day = d; for (const m of AD.m) m.color.copy(m.userData.c).multiplyScalar(0.22 + 0.72 * d); } if (c.held() && !AD.open && DARK.t > 1.3 && A.I.at === 'room' && Math.abs(player.x - AD.x) < 0.45 && player.z > A.ZS - 0.7 && Math.cos(player.yaw) < -0.8 && !A.busy && !c.busy() && !c.paused()) { AD.open = true; c.sound('click'); } if (AD.open && v === 1) { AD.open = false; dark(() => dive(1)); }
  }
  /** A tap in the amphibian room. True when it was for this door. */
  function amphTap(cx, cy) {
    const A = c.amph(); if (!A?.away || A.I.at !== 'room' || c.paused() || !AD.G || A.EYE.k > 0.5) return false; c.aim(cx, cy); const r = c.ray(), t = (A.ZS - 0.05 - r.origin.z) / r.direction.z, x = r.origin.x + r.direction.x * t, y = r.origin.y + r.direction.y * t - F; if (r.direction.z < 0 || t < 0 || Math.abs(x - AD.x) > AD.w + 0.1 || y < 0 || y > HD + 0.1) return false;
    if (A.care?.JOB.tool && !A.care.busy) A.care.put(); if (A.busy || c.busy()) return false; c.stroll({ x: AD.x, z: A.ZS - 1.05, yaw: Math.PI, pitch: -0.05 }, () => { AD.open = true; c.sound('click'); }); return true;
  }

  /* ── In and out ──────────────────────────────────────────────────── */
  const I = { away: false, at: 'hall', one: 0, two: 0, three: 0, four: 0, was: false, asked: false, go: [], walk: null, turn: 0, tip: 0 }; let clock = 0;
  function swing(which, want, dt) { const v = clamp(I[which] + (want ? dt / 0.6 : -dt / 0.6), 0, 1); if (v === I[which]) return; if (I[which] === 0) c.sound('click'); if (v === 0) c.sound('tap'); I[which] = v; const k = v * v * (3 - 2 * v); if (which === 'one') { first.rotation.y = 1.5 * k; setBar(bar1, X0 + 0.06, v < 0.6); lock.visible = I.away || v > 0; } else { second.rotation.y = 1.62 * k; setBar(bar2, X1 - 0.02, v < 0.6); } }
  function cross(away) { if (I.away === away) return; I.away = away; (away ? stage : c.scene).add(gate, lock, c.footprint); lock.visible = true; if (away) { c.lower(); c.drop(); sun.value = c.evening() ? 0.12 : 1; if (!made) build(); else if (!J.now && J.i === 0) next(!c.meals().some(m => !m.done)); T.sky.material.color.set(c.evening() ? '#1a2440' : '#ffffff'); } else if (J.gift) { c.hand(J.gift); J.gift = ''; } c.calm(); }
  const near = (x, far) => Math.abs(player.z - ZD) < 0.75 && Math.abs(player.x - x) < far;
  function stepIn(dt) {
    const go = I.go[0], out = Math.sin(player.yaw) > 0.3; if (I.at === 'cellar') { if (!go && !c.gliding() && DARK.t > 1.3) for (const s of [-1, 1]) if (player.z * s > 4.95 && c.held() && Math.abs(player.x - 31.6) < 0.8 && -Math.cos(player.yaw) * s > 0.5) return rise(s); return lead(); }
    if (I.at === 'hall') { const want = !c.busy() && (go && go.x > 9 || I.one > 0 && near(X0, 1.5) && !go || !go && near(X0 - 0.3, 0.75) && Math.sin(player.yaw) < -0.6); swing('one', want, dt); if (player.x > X0 + 1.15) I.at = 'in'; }
    else if (I.at === 'in') { swing('one', false, dt); if (I.one === 0) { cross(true); I.at = 'pass'; I.free = 'room'; } if (player.x < X0 + 0.5) I.at = 'hall'; }
    else if (I.at === 'pass') { const room1 = I.free === 'room'; swing(room1 ? 'two' : 'one', true, dt); if (room1 && player.x > R.x0 + 0.35) I.at = 'room'; if (!room1 && player.x < X0 - 0.35) I.at = 'hall'; if (room1 && out && player.x < X1 - 0.9) I.at = 'out'; else if (!room1 && !out && player.x > X0 + 1.15 && !go) I.at = 'in'; }
    else if (I.at === 'room') { const want = go && go.x < X1 || !go && near(R.x0, I.two > 0 ? 1.5 : 0.95) && (out || I.two > 0); swing('two', !!want, dt); if (player.x < X1 - 0.75) I.at = 'out'; }
    else { swing('two', false, dt); if (player.x > X1 - 0.3) { I.at = 'room'; } else if (I.two === 0) { cross(false); I.at = 'pass'; I.free = 'hall'; } }
    if (I.at === 'in' || I.at === 'out' || I.at === 'pass') if (!c.gliding()) player.z += clamp(ZD - player.z, -1, 1) * Math.min(1, dt * 3);
    lead();
  }
  /** A tap on a door leads her all the way through. Any touch of her own takes over. */
  function lead() {
    if (!I.go.length) return; const g = I.go[0]; if (c.gliding()) { if (I.walk && c.glide() !== I.walk) I.go = []; return; }
    if (I.walk) { const at = Math.hypot(player.x - I.walk.P.x, player.z - I.walk.P.z) < 0.25; I.walk = null; if (!at) { I.go = []; return; } I.go.shift().then?.(); return; }
    if (c.held()) { I.go = []; return; } if (g.when()) { c.walk({ x: g.x, z: g.z, yaw: g.yaw, pitch: g.pitch ?? -0.05 }); I.walk = c.glide(); if (!I.walk) I.go = []; }
  }
  const E1 = -Math.PI / 2, through = () => [{ x: 8.05, z: ZD, yaw: E1, when: () => true }, { x: 10.6, z: ZD, yaw: E1, when: () => I.one > 0.9 }, { ...POST, when: () => I.away && I.two > 0.9 }], back = () => [{ x: 12.85, z: ZD, yaw: -E1, when: () => true }, { x: 10.3, z: ZD, yaw: -E1, when: () => I.two > 0.9 }, { x: 7.6, z: ZD, yaw: -E1, when: () => !I.away && I.one > 0.9 }];
  function doorTap() { if (c.busy()) return false; I.go = through(); I.walk = null; player.vx = player.vz = 0; c.hush(); return true; }
  function tick(dt) {
    clock += dt; const paused = c.paused(); darkStep(dt); amphStep(dt); if (!I.away) { if (!paused) stepIn(dt); return I.away; }
    if (!paused) { c.move(dt); stepIn(dt); } if (!I.away) return false;
    if (I.at === 'cellar') { if (!c.amph()?.ready) c.amph()?.prepare(); if (!paused) down.step(dt); } else if (made && !paused) { if (inVault() && nest.made) nest.step(dt); else work(dt); }
    // At the table her eyes follow the work a little, more on a narrow phone
    const s = step0(), a = AIM[s], on = I.at === 'room' && !inVault() && atWork() && !c.gliding() && a; let ty = 0, tp = 0; if (on) { const slim = camera.aspect < 1 ? 0.8 : 0.32, want = Math.atan2(-(a[0] - player.x), -(a[2] - player.z)), d = Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw)); if (Math.abs(d) < 0.9) ty = clamp(d, -0.75, 0.75) * slim; if (camera.aspect < 1) tp = 0.02; } if (inVault() && nest.made && !c.gliding() && Math.cos(player.yaw) < -0.9 && Math.abs(player.x - nest.view().x) < 0.4) tp = nest.tip();
    const q = 1 - Math.exp(-dt * 3); I.turn += (ty - I.turn) * q; I.tip += (tp - I.tip) * q; if (I.at === 'cellar') room.visible = vault.visible = false; else if (made && I.at === 'room') { viperDoor(dt); stairDoor(dt); } else { room.visible = I.two > 0; vault.visible = false; } c.viewStep(dt); camera.position.set(player.x, player.y + player.eye, player.z); camera.rotation.set(player.pitch + I.tip, player.yaw + I.turn, 0); c.steps(dt); return true;
  }
  const step0 = () => J.now ? 'pack' : J.r ? step1() : 'board', step1 = () => { const s = MIX[J.r.kind][1][J.i]; return s === 'weigh' && J.sum > J.r.hi ? 'bowl' : s; };

  /* ── Taps ────────────────────────────────────────────────────────── */
  const hit = V(0, 0, 0);
  function tap(cx, cy) {
    c.aim(cx, cy); const ray = c.ray(), touch = (p, r) => { const d = ray.distanceSqToPoint(hit.set(...p)); return d < r * r ? hit.distanceTo(ray.origin) : 99; }; if (I.at === 'cellar') { if (DARK.t > 1.3) down.tap(ray, upstairs); return; } if (!made || I.at !== 'room') return;
    if (DARK.t < 1.3) return;
    { const t = (R.z0 - ray.origin.z) / ray.direction.z, x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t - F; if (!inVault() && ray.direction.z < 0 && t > 0 && Math.abs(x - D4.x) < D4.w + 0.1 && y > 0 && y < HD + 0.1) { I.go = [{ x: D4.x, z: R.z0 + 0.72, yaw: 0, stairs: true, when: () => true, then: () => { I.go = [{ stairs: true, when: () => false }]; } }]; I.walk = null; player.vx = player.vz = 0; c.hush(); return; } }
    { const inside = inVault(), t = (D3.z - ray.origin.z) / ray.direction.z, x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t - F, door = t > 0 && Math.abs(x - D3.x) < D3.w + 0.12 && y > 0 && y < HD + 0.1; if (inside) { if (door) { c.hush(); if (nest.leaving()) { I.go = fromVipers(); I.walk = null; player.vx = player.vz = 0; } return; } if (nest.tap(ray)) return; const u = (F - ray.origin.y) / ray.direction.y; if (u > 0) { const X = ray.origin.x + ray.direction.x * u, Z = ray.origin.z + ray.direction.z * u; if (X > R.x0 + 0.3 && X < R.x1 - 0.3 && Z > 1 && Z < 4.2) c.stroll({ x: X, z: Math.min(Z, 3.3), pitch: -0.08 }); } return; } if (door) { if (!nest.made) nest.build(); I.go = toVipers(); I.walk = null; player.vx = player.vz = 0; c.hush(); return; } }
    const ty = F + TABLE.y, list = [['fridge', [R.x1 - 0.7, F + 1.45, -4.57], 0.5], ['fridge', [R.x1 - 0.7, F + 0.75, -4.57], 0.5], ['chop', [14.5, ty + 0.64, -3.78], 0.2], ['chop', [14.8, ty + 0.2, -3.78], 0.24], ['bowl', [14.67, ty + 0.1, -3], 0.2], ['warm', [14.72, ty + 0.12, -2.22], 0.27], ['dust', [14.6, ty + 0.4, -2.93], 0.17], ['dust', [14.95, ty + 0.06, -2.62], 0.1], ['board', [R.x1, F + 2.08, -3.4], 0.5], ['board', [R.x1, F + 2.08, -2.7], 0.5]];
    const k = J.r?.kind, s = J.r ? step() : ''; if (s === 'weigh') { if (k === 'snake') T.pack.forEach((G, i) => list.push(['pile', [G.position.x, G.position.y + 0.03, G.position.z], 0.085, i])); else if (k === 'egg') T.eggs.forEach((G, i) => G.visible && list.push(['pile', [G.position.x, G.position.y + 0.03, G.position.z], 0.065, i])); else list.push(['pile', [14.52, ty + 0.04, -3.42], 0.2], ['pile', [14.52, ty + 0.04, -3.6], 0.2]); }
    const wanted = { fetch: 'fridge', chop: 'chop', weigh: J.r && J.sum > J.r.hi ? 'bowl' : 'pile', warm: 'warm', dust: 'dust' }[s] || (J.r ? '' : 'board');
    let best = null, d = 99; for (const q of list) { const m = touch(q[1], q[2] * (q[0] === wanted ? 1.25 : 1)), v = m - (q[0] === wanted ? 0.6 : 0); if (m < 99 && v < d) { d = v; best = q; } }
    if (s === 'dust' && best?.[0] === 'bowl') best = ['dust'];
    if (best) { const act = () => { if (DO[best[0]](best[3])) { J.idle = 0; return true; } return false; }; if (!atWork()) { c.stroll(POST, act); return; } if (act()) return; if (best[0] === 'fridge' || best[0] === 'board') { if (J.idle > 2) c.sound('tap'); } else c.sound('tap'); return; }
    // The door back, then the floor
    const o = ray.origin, v = ray.direction, t = (R.x0 - o.x) / v.x; if (t > 0) { const y = o.y + v.y * t - F, z = o.z + v.z * t; if (y > 0 && y < HD + 0.1 && Math.abs(z - ZD) < W + 0.15) { I.go = back(); I.walk = null; player.vx = player.vz = 0; c.hush(); return; } }
    const u = (F - o.y) / v.y; if (u > 0) { const x = o.x + v.x * u, z = o.z + v.z * u; if (x > R.x0 + 0.3 && x < R.x1 - 0.3 && z > R.z0 + 0.3 && z < R.z1 - 0.3) c.stroll({ x, z, pitch: -0.08 }); }
  }
  return { c, nest, down, DARK, AD, amphTap, dive, rise, step: tick, tap, doorTap, I, J, T, DO, POST, stage, next, build: () => made || build(), get away() { return I.away; }, get mine() { return I.away; }, get busy() { return I.away; }, get scene() { return I.away ? stage : null; }, get ready() { return made; } };
}
