/* ════════════════════════════════════════════════════════════════════
   WATER ON THE FLOOR, AND THE MOP
   Puddles for every room, and a very thirsty string mop with its yellow bucket.
   A tap on a puddle brings the mop. It goes where her finger rubs, or swabs by itself where she taps, and soaks the water
   up wherever it passes. Then the bucket's wringer squeezes it: the lever comes down, the plate presses, the water runs out.
     const M = mops(c)
     M.puddle('hall', x, z, r)       a puddle with a ragged edge; call it again to let it grow
     M.trail('hall', [[x, z, r], …]) many small wet spots at once, as behind a dripping snake
     M.step(dt)  M.tap(x, y)  M.grab(x, y)  M.drag(x, y)  M.drop()  M.wet(room)  M.stop()
   c.place(room) gives { group, y } once that room stands, c.here() the room she is in ('' if none of them).
   Nothing is saved: a new visit starts dry.
   ════════════════════════════════════════════════════════════════════ */
export function mops(c) {
  const { THREE, player, camera } = c, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp, smoothstep: S } = THREE.MathUtils, LIST = [], CELL = 0.045, REACH = 1.75, HEAD = 0.19;
  const time = { value: 0 };

  /* ── Puddles ── each lies on its own little map of how wet the floor is, 0 to 255 */
  const vert = 'varying vec3 w; varying vec2 u; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
  const frag = `uniform sampler2D map; uniform float t, fade; uniform vec2 px; uniform vec3 mud; varying vec3 w; varying vec2 u;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
    float at(vec2 q) { return texture2D(map, q).r + (n(w.xz * 9.) - .5) * .16 + (n(w.xz * 23.) - .5) * .07; }
    void main() { float m = at(u), a = smoothstep(.36, .43, m); if (a < .01) discard; float rim = a * (1. - smoothstep(.42, .62, m));
      vec2 g = vec2(texture2D(map, u + vec2(px.x, 0.)).r - texture2D(map, u - vec2(px.x, 0.)).r, texture2D(map, u + vec2(0., px.y)).r - texture2D(map, u - vec2(0., px.y)).r) * rim * 1.1 + (vec2(n(w.xz * 5. + t * .25), n(w.zx * 5. - t * .22 + 7.)) - .5) * .05;
      vec3 v = normalize(cameraPosition - w), N = normalize(vec3(-g.x, 1., g.y)), R = reflect(-v, N); float f = pow(1. - max(dot(v, N), 0.), 3.);
      vec2 q = (w.xz + R.xz / max(R.y, .15) * 3.) / 2.7; float lamp = smoothstep(.36, .1, length((fract(q) - .5) * vec2(1., 1.6))), sky = .45 + .55 * n(q * 1.3);
      vec3 col = mix(vec3(.05, .07, .08) + mud * .3, vec3(.86, .93, .96) * sky, clamp(.1 + f * .75, 0., .8)) + lamp * (.35 + f) * .6 + rim * vec3(.2, .24, .25);
      gl_FragColor = vec4(col, a * fade * clamp(.34 + f * .5 + lamp * .4 + rim * .1 + dot(mud, vec3(.4)), 0., .86));
      #include <colorspace_fragment>
    }`;
  /** A square of floor that can get wet: its middle, its side in metres. */
  function patch(room, x, z, side, o = {}) {
    const n = Math.min(256, Math.ceil(side / CELL / 4) * 4), d = new Uint8Array(n * n), t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(side, side).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -6, uniforms: { map: { value: t }, t: time, fade: { value: 0 }, px: { value: new THREE.Vector2(1 / n, 1 / n) }, mud: { value: new THREE.Color(o.mud || '#000') } }, vertexShader: vert, fragmentShader: frag })); m.renderOrder = 2;
    const P = { room, x, z, side, n, d, t, m, r: {}, sum: 0, dry: 0, told: 0, stale: true, ...o }; LIST.push(P); return P;
  }
  const cellOf = (P, x, z) => [(x - P.x + P.side / 2) / P.side * P.n - 0.5, (P.side / 2 - (z - P.z)) / P.side * P.n - 0.5], spotOf = (P, i, j) => [P.x - P.side / 2 + (i + 0.5) / P.n * P.side, P.z + P.side / 2 - (j + 0.5) / P.n * P.side];
  function around(P, x, z, r, f) { const [ci, cj] = cellOf(P, x, z), q = r / P.side * P.n; for (let j = Math.max(1, Math.floor(cj - q)); j <= Math.min(P.n - 2, Math.ceil(cj + q)); j++) for (let i = Math.max(1, Math.floor(ci - q)); i <= Math.min(P.n - 2, Math.ceil(ci + q)); i++) { const d = Math.hypot(i - ci, j - cj) / q; if (d < 1) f(j * P.n + i, d, i, j); } }
  function pour(P, x, z, r) { around(P, x, z, r * 1.25, (k, d, i, j) => { const [X, Z] = spotOf(P, i, j), a = Math.atan2(Z - z, X - x), e = d * 1.25 * (1 + 0.13 * Math.sin(a * 2 + x * 9) + 0.08 * Math.sin(a * 3 + z * 7) + 0.05 * Math.sin(a * 7)), v = 255 * clamp((1.42 - e) * 0.95, 0, 1); if (v > P.d[k]) P.d[k] = v; }); P.t.needsUpdate = P.stale = true; P.dry = 0; }
  function puddle(room, x, z, r, o = {}) { let P = LIST.find(p => p.room === room && !p.long && Math.abs(p.x - x) < p.side * 0.2 && Math.abs(p.z - z) < p.side * 0.2); if (!P) P = patch(room, x, z, o.side || 3, o); pour(P, x, z, Math.min(r, P.side / 2 - 0.15)); return P; }
  function trail(room, spots, o = {}) { if (!spots.length) return null; const X = spots.map(q => q[0]), Z = spots.map(q => q[1]), a = Math.min(...X), b = Math.max(...X), d = Math.min(...Z), e = Math.max(...Z), P = patch(room, (a + b) / 2, (d + e) / 2, Math.min(11, Math.max(b - a, e - d) + 1), { long: true, ...o }); for (const [x, z, r] of spots) pour(P, x, z, r); return P; }
  const deep = v => v > 96, wetAt = (P, x, z) => { const [i, j] = cellOf(P, x, z).map(Math.round); return i > 0 && j > 0 && i < P.n - 1 && j < P.n - 1 ? P.d[j * P.n + i] : 0; };
  function count(P) { if (!P.stale) return P.sum; P.stale = false; let s = 0; for (let k = 0; k < P.d.length; k++) if (deep(P.d[k])) s++; return P.sum = s * (P.side / P.n) ** 2; }              // square metres of water
  const wet = room => LIST.reduce((s, P) => s + (room && P.room !== room ? 0 : count(P)), 0);
  /** The wet spot closest to a place. */
  function near(P, x, z, far = 1e9) { let best = null, d0 = far; for (let j = 1; j < P.n - 1; j++) for (let i = 1; i < P.n - 1; i++) if (deep(P.d[j * P.n + i])) { const [a, b] = spotOf(P, i, j), d = Math.hypot(a - x, b - z); if (d < d0) { d0 = d; best = [a, b, d]; } } return best; }

  /* ── Drops that leap over a rim while too much water runs ── */
  const JETS = new Map(), DROPS = 34, M4 = new THREE.Matrix4();
  /** k: 0 none to 1 a real mess. from: [x, y, z] on the rim, to: [x, z, r] where it lands, y from the floor. */
  function splash(id, room, k, from, to, dt, mud) {
    let J = JETS.get(id); if (!J) { if (k <= 0) return; JETS.set(id, J = { room, k: 0, q: Array.from({ length: DROPS }, (_, i) => ({ t: Math.random(), i, on: false })), m: null, r: 0.1, n: 0 }); } J.k += (k - J.k) * (1 - Math.exp(-dt * 1.5)); if (k <= 0 && J.k < 0.02) { J.k = 0; if (J.m) J.m.visible = false; J.r = Math.max(0.1, J.r - dt * 0.01); return; }
    // the puddle grows for as long as it splashes, faster than nothing but slower than the mop
    J.n += dt * J.k; if (J.n > 0.5 && k > 0) { J.n = 0; const old = LIST.find(p => p.jet === id); J.r = old && count(old) > 0.02 ? Math.min(to[2], J.r + 0.02) : 0.16; const P = puddle(room, to[0], to[1], J.r, { side: to[2] * 2 + 0.6, mud, jet: id }); P.jet = id; P.live = 2; }
    const at = c.place(room); if (!at || c.here() !== room) { if (J.m) J.m.visible = false; return; }
    if (!J.m) { J.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: '#e4f3f7', transparent: true, opacity: 0.8, depthWrite: false }), DROPS); J.m.frustumCulled = false; J.m.renderOrder = 4; at.group.add(J.m); } J.m.visible = true;
    for (const d of J.q) { d.t += dt / (d.life || 0.7); if (d.t >= 1) { d.on = Math.random() < J.k; d.t = 0; d.x = from[0] + (Math.random() - 0.5) * (from[3] || 0.7); d.z = from[2] + (Math.random() - 0.5) * (from[4] || 0.1); d.X = to[0] + (Math.random() - 0.5) * to[2] * 1.5; d.Z = to[1] + (Math.random() - 0.5) * to[2] * 1.1; d.up = 0.2 + 0.4 * Math.random(); d.life = 0.55 + 0.25 * Math.random(); d.s = 0.007 + 0.011 * Math.random(); }
      const u = d.t, y = lerp(from[1], 0.01, u * u) + d.up * 4 * u * (1 - u) * 0.6, s = d.on ? d.s : 0; M4.makeScale(s, s * 1.4, s).setPosition(lerp(d.x, d.X, u), at.y + y, lerp(d.z, d.Z, u)); J.m.setMatrixAt(d.i, M4); } J.m.instanceMatrix.needsUpdate = true;
  }

  /* ── The mop and its bucket ── */
  const T = { made: false, on: false, k: 0, wetness: 0, at: V(), to: V(), was: V(), v: V(), P: null, idle: 0, hold: false, job: null, wring: -1, bucket: V(), side: 1, walk: false, home: false };
  const flowV = { value: new THREE.Vector2() }, soak = { value: 0 }, hang = { value: 0 }, press = { value: 0 }, turn = { value: 0 };
  function build() {
    if (T.made) return; T.made = true; const parts = [], C = new THREE.Color(), add = (g, tint, live = 0) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.normal, p = q.attributes.position, a = new Float32Array(p.count * 3), b = new Float32Array(p.count); C.set(tint); for (let i = 0; i < p.count; i++) { const l = 0.66 + 0.3 * n.getY(i) + 0.1 * n.getX(i) + 0.08 * n.getZ(i); a.set([C.r * l, C.g * l, C.b * l], i * 3); b[i] = live ? q.attributes.tip.getX(i) : 0; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setAttribute('tip', new THREE.BufferAttribute(b, 1)); parts.push(q); };
    const join = (mat, G) => { let n = 0; for (const g of parts) n += g.attributes.position.count; const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['tip', 1]]) { const a = new Float32Array(n * s); let i = 0; for (const q of parts) { a.set(q.attributes[k].array, i); i += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); } parts.length = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; G.add(m); return m; };
    const plain = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    // Strands: thick cotton cords that fall from the clamp, bend and lie on the floor all round it; the tips trail behind when it moves
    T.head = new THREE.Group(); T.stick = new THREE.Group(); T.tub = new THREE.Group(); T.root = new THREE.Group(); T.root.add(T.head, T.stick, T.tub); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 74; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 74), out = 0.07 + 0.145 * q + 0.02 * rnd(), bend = (rnd() - 0.5) * 0.7, pts = Array.from({ length: 7 }, (_, j) => { const t = j / 6, r = 0.02 + 0.03 * q + (out - 0.05 * q) * t ** 0.9, b = a + bend * t * t; return V(Math.cos(b) * r * 1.12, 0.012 + 0.012 * (1 - q) + 0.1 * Math.pow(1 - t, 2.1) * (1.1 - 0.35 * q), Math.sin(b) * r); }), cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, 8, 0.0095 + 0.003 * rnd(), 5), u = g.attributes.uv, tip = new Float32Array(u.count); for (let k = 0; k < u.count; k++) tip[k] = u.getX(k); g.setAttribute('tip', new THREE.BufferAttribute(tip, 1)); add(g, ['#f3efe2', '#e6e0cf', '#ece8da', '#d8d1bd'][i % 4], 1); }
    const cord = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); cord.onBeforeCompile = s => { Object.assign(s.uniforms, { uV: flowV, uW: soak, uH: hang, uP: press, uA: turn });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; varying float vT; varying vec3 vP; uniform vec2 uV; uniform float uH, uP, uA;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vT = tip; vP = position; { float q = tip * tip; vec2 d = -uV * q; float l = length(d); if (l > .13) d *= .13 / l; transformed.xz += d; transformed.xz *= 1. - .18 * min(1., l * 5.) * q; transformed.y += .006 * sin(position.x * 90. + position.z * 70.) * tip;
        // off the floor the cords hang down; in the wringer the plate presses them flat against the back
        transformed.xz *= 1. - .66 * uH * smoothstep(0., .5, tip); transformed.y -= .11 * uH * tip;
        float p = uP * smoothstep(.05, .35, tip), c = cos(uA), e = sin(uA); vec2 k = vec2(transformed.x * c + transformed.z * e, transformed.z * c - transformed.x * e); k.y = mix(k.y, k.y * .22 - .055, p); transformed.xz = vec2(k.x * c - k.y * e, k.x * e + k.y * c); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT; varying vec3 vP; uniform float uW;').replace('#include <color_fragment>', `#include <color_fragment>
        { float tw = .5 + .5 * sin(vT * 95. + vP.x * 40.), k = uW * smoothstep(-.1, .5, vT); diffuseColor.rgb *= (.8 + .2 * tw) * mix(.62, 1., smoothstep(.0, .06, vP.y + vT * .05)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.56, .6, .6), k) + k * .1 * pow(tw, 5.); }`); };
    join(cord, T.head);
    add(new THREE.CylinderGeometry(0.03, 0.052, 0.05, 20).scale(1.35, 1, 0.8).translate(0, 0.118, 0), '#3f7fb8'); add(new THREE.CylinderGeometry(0.02, 0.028, 0.06, 16).translate(0, 0.165, 0), '#b9c1c6'); add(new THREE.TorusGeometry(0.05, 0.006, 6, 24).rotateX(Math.PI / 2).scale(1.35, 1, 0.8).translate(0, 0.1, 0), '#cfd6da'); join(plain, T.head);
    add(new THREE.CylinderGeometry(0.0145, 0.0145, 1.5, 14).translate(0, 0.75, 0), '#c99c62'); add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.1, 14).translate(0, 1.5, 0), '#3f7fb8'); join(plain, T.stick);
    // The bucket: yellow, on four little wheels, half full, with a wringer to press the mop in
    { const y = '#f2bd25', d = '#c98f12', box = (w, h, l, X, Y, Z, c2, rx = 0) => add(new THREE.BoxGeometry(w, h, l).rotateX(rx).translate(X, Y, Z), c2); const g = new THREE.CylinderGeometry(0.2, 0.155, 0.3, 28, 1, true).scale(1.22, 1, 0.86).translate(0, 0.215, 0); add(g, y); const inn = g.clone().scale(0.95, 1, 0.95); { const ix = inn.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } inn.computeVertexNormals(); } add(inn, d); add(new THREE.TorusGeometry(0.2, 0.011, 8, 40).rotateX(Math.PI / 2).scale(1.22, 1, 0.86).translate(0, 0.365, 0), y); add(new THREE.CylinderGeometry(0.155, 0.15, 0.02, 24).scale(1.22, 1, 0.86).translate(0, 0.065, 0), d); add(new THREE.CircleGeometry(0.183, 28).rotateX(-Math.PI / 2).scale(1.2, 1, 0.84).translate(0, 0.26, 0), '#8fb4bd');
      for (const a of [-1, 1]) for (const b of [-1, 1]) { add(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 14).rotateZ(Math.PI / 2).translate(a * 0.14, 0.026, b * 0.1), '#2b3033'); add(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 8).translate(a * 0.14, 0.055, b * 0.1), '#aab2b7'); }
      box(0.2, 0.17, 0.012, -0.1, 0.45, -0.1, d); box(0.2, 0.035, 0.012, -0.1, 0.382, 0.106, y); for (const q of [-0.206, 0.006]) box(0.012, 0.19, 0.224, q, 0.45, 0, y); for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8).rotateZ(Math.PI / 2).translate(-0.1, 0.37, -0.07 + i * 0.035), '#8f9699'); add(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 14).rotateZ(Math.PI / 2).translate(0.022, 0.46, 0.05), '#8f9699'); join(plain, T.tub);
      // the plate that presses, with ribs to squeeze the cords, and the lever that drives it
      T.plate = new THREE.Group(); box(0.19, 0.145, 0.012, 0, 0, 0, '#e0a81a'); for (let i = 0; i < 6; i++) box(0.01, 0.13, 0.006, -0.075 + i * 0.03, 0, -0.008, d); for (const q of [-0.07, 0.07]) box(0.012, 0.012, 0.05, q, 0.02, 0.03, '#8f9699'); join(plain, T.plate); T.plate.position.set(-0.1, 0.455, 0.092);
      T.lever = new THREE.Group(); box(0.014, 0.27, 0.022, 0, 0.13, 0, '#aab2b7'); add(new THREE.CylinderGeometry(0.014, 0.014, 0.085, 14).rotateZ(Math.PI / 2).translate(0.03, 0.27, 0), '#c0392b'); add(new THREE.SphereGeometry(0.014, 12, 8).translate(0.0725, 0.27, 0), '#c0392b'); join(plain, T.lever); T.lever.position.set(0.034, 0.46, 0.05);
      T.rain = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: '#dceef2', transparent: true, opacity: 0.85, depthWrite: false }), 26); T.rain.frustumCulled = false; T.rain.visible = false; T.rain.renderOrder = 4; T.tub.add(T.plate, T.lever, T.rain); }
    const sh = new THREE.MeshBasicMaterial({ map: c.halo, color: '#000', transparent: true, opacity: 0.5, depthWrite: false }), flat = s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), sh); m.position.y = 0.004; m.renderOrder = 3; return m; }; T.tub.add(flat(0.8)); T.shade = flat(0.62); T.head.add(T.shade); T.root.visible = false;
  }
  const floorAt = (x, y) => { camera.updateMatrixWorld(); const b = c.canvas.getBoundingClientRect(), v = V((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2, 0.5).unproject(camera).sub(camera.position).normalize(), at = c.place(c.here()); if (!at || v.y > -0.03) return null; const t = (at.y - camera.position.y) / v.y; return t > 0 && t < 9 ? V(camera.position.x + v.x * t, at.y, camera.position.z + v.z * t) : null; };
  const free = (x, z, r) => c.free ? c.free(x, z, r) : true;
  /** Where to stand for a wet spot: an arm's length away, on the side she comes from if there is room. */
  function standFor(x, z) { const a0 = Math.atan2(player.x - x, player.z - z), d0 = Math.hypot(player.x - x, player.z - z); if (d0 > 0.95 && d0 < 1.6) return null; for (const d of [1.25, 1.05, 1.45]) for (const q of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1]) { const X = x + Math.sin(a0 + q) * d, Z = z + Math.cos(a0 + q) * d; if (free(X, Z, 0.34)) return { x: X, z: Z }; } return { x: player.x, z: player.z }; }
  const pitchFor = d => -Math.atan2(player.eye || 1.4, d + 0.1) * 0.86;
  function go(P, x, z, then) { const s = standFor(x, z), px = s?.x ?? player.x, pz = s?.z ?? player.z, yaw = Math.atan2(px - x, pz - z), d = Math.hypot(px - x, pz - z); T.walk = true; c.stroll({ x: px, z: pz, yaw, pitch: Math.max(-0.95, pitchFor(d)) }, () => { T.walk = false; then?.(); }); }
  function start(P, x, z) {
    build(); if (T.on) { T.home = false; if (T.P !== P) T.P = P; } else { Object.assign(T, { on: true, P, k: 0, idle: 0, job: null, wring: -1, home: false, tub0: false, room: P.room }); const at = c.place(P.room); at.group.add(T.root); T.root.visible = false; c.drop?.(); }
    T.want = [x, z]; T.idle = 0; go(P, x, z, () => { if (!T.on) return; if (!T.root.visible) arrive(); swab(x, z); });
  }
  function arrive() {
    const at = c.place(T.room), f = V(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), r = V(-f.z, 0, f.x); T.root.visible = true; T.y = at.y; let ok = null; for (const [a, b] of [[0.62, 1.15], [-0.62, 1.15], [0.8, 0.8], [-0.8, 0.8], [0.7, 1.7], [-0.7, 1.7]]) { const X = player.x + r.x * a + f.x * b, Z = player.z + r.z * a + f.z * b; if (free(X, Z, 0.2) && !deep(wetAt(T.P, X, Z))) { ok = [X, Z, Math.sign(a)]; break; } } ok ||= [player.x + r.x * 0.7 + f.x, player.z + r.z * 0.7 + f.z, 1];
    T.bucket.set(ok[0], at.y, ok[1]); T.side = ok[2]; T.tub.position.copy(T.bucket); T.tub.rotation.y = player.yaw; T.at.copy(player).setY(at.y).addScaledVector(f, 0.5).addScaledVector(r, T.side * 0.6); T.to.copy(T.at); T.k = 0; c.sound('swish'); if (!T.told) { T.told = true; c.say('Rub the mop over the water. It drinks it all up!', 'flow', 6); }
  }
  /** By itself, an S over the spot she tapped. */
  function swab(x, z) { T.job = { x, z, t: 0, yaw: player.yaw }; T.idle = 0; }
  const room = () => c.here();
  function tap(cx, cy) {
    if (!LIST.length && !T.on || c.busy()) return false; const f = floorAt(cx, cy); if (!f) return false; const P = LIST.filter(p => p.room === room()).find(p => { if (deep(wetAt(p, f.x, f.z))) return true; const n = near(p, f.x, f.z, 0.16); return !!n; });
    if (!P) { if (T.on && T.root.visible && Math.hypot(f.x - T.bucket.x, f.z - T.bucket.z) < 0.35) { finish(); return true; } return false; } if (!c.clear?.(f) && c.clear) return false;
    if (T.on && T.root.visible && Math.hypot(f.x - player.x, f.z - player.z) < REACH) swab(f.x, f.z); else start(P, f.x, f.z); return true;
  }
  function grab(cx, cy) { if (!T.on || !T.root.visible || T.walk || T.wring >= 0 || T.home) return false; const f = floorAt(cx, cy); if (!f || Math.hypot(f.x - player.x, f.z - player.z) > REACH + 0.5) return false; T.hold = true; T.held = 0; T.from = f; return true; }
  function drag(cx, cy) { if (!T.hold) return; const f = floorAt(cx, cy); if (!f) return; if (!T.held && f.distanceTo(T.from) < 0.05) return; T.held = 1; T.job = null; T.idle = 0; const d = Math.hypot(f.x - player.x, f.z - player.z), m = d > REACH ? REACH / d : 1; T.to.set(player.x + (f.x - player.x) * m, T.y, player.z + (f.z - player.z) * m); }
  function drop() { T.hold = false; }
  function finish() { if (T.on && !T.home) { T.home = true; T.job = null; T.hold = false; T.wring = 0; } }
  function stop() { T.on = T.hold = T.home = T.walk = false; T.job = null; T.wring = -1; if (T.root) { T.root.visible = false; T.root.removeFromParent(); } }
  const e1 = V(), e2 = V(), Q = new THREE.Quaternion(), UP = V(0, 1, 0);

  /** Plate, lever, hanging cords and the water that runs out into the bucket. */
  function wringer(dt) {
    const p = press.value; hang.value = S(T.up, 0.04, 0.24); turn.value = T.head.rotation.y - T.tub.rotation.y; T.plate.position.z = lerp(0.092, -0.022, p); T.lever.rotation.x = lerp(-0.3, 1.05, p);
    const D = T.drops ||= Array.from({ length: 26 }, (_, i) => ({ t: 1, i, x: 0, z: 0, s: 0 })), flow = p > 0.25 && T.wring < 2.12; if (!flow && !T.rain.visible) return; let any = false;
    for (const d of D) { if (d.t >= 1 && flow && Math.random() < dt * 14) { d.t = 0; d.x = -0.18 + 0.16 * Math.random(); d.out = d.i % 3 > 0; d.z = -0.085 + 0.07 * Math.random(); d.s = 0.005 + 0.005 * Math.random(); } d.t += dt / 0.2; const on = d.t < 1; any ||= on; const s = on ? d.s : 0; M4.makeScale(s, s * 2.2, s).setPosition(d.x, d.out ? 0.455 - 0.19 * d.t * d.t : 0.375 - 0.11 * d.t * d.t, d.out ? T.plate.position.z + 0.014 : d.z); T.rain.setMatrixAt(d.i, M4); } T.rain.instanceMatrix.needsUpdate = true; T.rain.visible = flow || any;
  }

  function step(dt) {
    time.value += dt; const here = room();
    for (let i = LIST.length - 1; i >= 0; i--) { const P = LIST[i], at = c.place(P.room); if (at && !P.up) { P.up = true; P.m.position.set(P.x, at.y + 0.012 + 0.0008 * (i % 4), P.z); at.group.add(P.m); } P.m.visible = P.room === here; const u = P.m.material.uniforms.fade; u.value = Math.min(1, u.value + dt / (P.long ? 6 : 1.2)); P.live = Math.max(0, (P.live || 0) - dt);
      // left alone, it dries up after some minutes, from the edges
      P.dry += dt; if (P.dry > 420 && (P.tick = (P.tick || 0) + dt) > 0.5) { P.tick = 0; for (let k = 0; k < P.d.length; k++) if (P.d[k]) P.d[k] = Math.max(0, P.d[k] - 1); P.t.needsUpdate = P.stale = true; }
      if (P.stale && T.P !== P && count(P) < 0.004 && !P.live) { P.m.removeFromParent(); P.m.geometry.dispose(); P.m.material.dispose(); P.t.dispose(); LIST.splice(i, 1); continue; }
      if (here === P.room && !T.on && !c.busy() && P.told < 1 && count(P) > 0.12 && (P.seen = (P.seen || 0) + (Math.hypot(player.x - P.x, player.z - P.z) < P.side / 2 + 3.5 ? dt : 0)) > (P.long ? 8 : 3)) { P.told = 1; c.say(P.live ? 'Water splashes on the floor! Close its valve a little in the basement. Tap the puddle to get the mop.' : 'The floor is wet! Tap the water to get the mop.', 'flow', 8); } }
    if (!T.on) return; if (c.busy() || here !== T.room || T.root.visible && Math.hypot(player.x - T.at.x, player.z - T.at.z) > 3.4 && !T.walk) return stop(); if (!T.root.visible) { if ((T.idle += dt) > 9) stop(); return; }
    const P = T.P; T.k = Math.min(1, T.k + dt / 0.45); T.idle += dt; const f = e1.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).clone(), r = V(-f.z, 0, f.x); let speed = 9, lift = 0;
    // she walks: the mop goes on ahead over the floor
    if ((c.held() || T.walk) && !T.hold) { T.job = T.walk ? T.job : null; T.to.set(player.x + f.x * 1.05, T.y, player.z + f.z * 1.05); T.idle = 0; }
    if (T.wring >= 0) { // over to the bucket, down into the wringer; the lever comes down, the plate squeezes, the water runs out, and up again
      const was = T.wring - 0.22, w = (T.wring += dt) - 0.22, X = T.tub.position.x - Math.cos(T.tub.rotation.y) * 0.1 * T.side, Z = T.tub.position.z + Math.sin(T.tub.rotation.y) * 0.1 * T.side; if (w < 0.06) T.to.copy(T.at); else if (w < 2.4) T.to.set(X, T.y, Z); else if (!T.home) T.to.set(player.x + f.x, T.y, player.z + f.z); speed = 11; lift = 0.72 * S(w, -0.22, 0.12) - 0.25 * S(w, 0.5, 0.8) * (1 - S(w, 2.1, 2.4)) - (T.home ? 0 : 0.72 * S(w, 2.65, 3));
      press.value = S(w, 0.95, 1.4) * (1 - S(w, 1.85, 2.1)); T.wetness *= Math.exp(-dt * 4 * press.value); const past = t => was < t && w >= t; if (past(1.1)) c.sound('splash'); if (past(1.4) || past(2.08)) c.sound('tap'); if (w > (T.home ? 2.45 : 3)) { T.wring = -1; press.value = 0; if (T.home) { T.gone = 0; } } }
    else if (T.job) { const j = T.job, was = j.t; j.t += dt; const u = j.t / 1.9, a = Math.sin(u * Math.PI * 5) * 0.3, b = lerp(0.3, -0.3, u), cs = Math.cos(j.yaw), sn = Math.sin(j.yaw); T.to.set(j.x + a * cs - b * sn * 1, T.y, j.z - a * sn - b * cs); speed = 14; T.idle = 0; if (Math.floor(was * 2.6) !== Math.floor(j.t * 2.6)) c.sound('swish'); if (u >= 1) T.job = null; }
    if (T.gone !== undefined) { T.gone += dt; T.to.copy(player).setY(T.y).addScaledVector(f, 0.2).addScaledVector(r, T.side * 1.3); T.tub.position.lerp(T.to, 1 - Math.exp(-dt * 4)); if (T.gone > 0.9) { T.gone = undefined; stop(); return; } }
    T.was.copy(T.at); T.at.lerp(T.to, 1 - Math.exp(-dt * speed)); T.v.subVectors(T.at, T.was).divideScalar(Math.max(dt, 1e-3)); flowV.value.lerp(new THREE.Vector2(T.v.x, T.v.z).multiplyScalar(0.14), 1 - Math.exp(-dt * 12)); T.up = lerp(T.up ?? 0.4, lift, 1 - Math.exp(-dt * 14)); if (T.k < 1) T.up = Math.max(T.up, 0.4 * (1 - S(T.k, 0.3, 1)));
    // it drinks: everything under the strands, all along the way since the last picture
    if (T.up < 0.05 && T.gone === undefined) { let got = 0; const d = T.at.distanceTo(T.was), n = Math.max(1, Math.ceil(d / 0.06)), full = 1 - 0.75 * S(T.wetness, 0.75, 1), rate = 255 * Math.min(1, dt * 7.5 * full / n + 0.05 * full * Math.min(1, d * 20)); for (let i = 1; i <= n; i++) { const x = lerp(T.was.x, T.at.x, i / n), z = lerp(T.was.z, T.at.z, i / n); for (const q of LIST) if (q.room === T.room && Math.abs(q.x - x) < q.side / 2 + 0.3 && Math.abs(q.z - z) < q.side / 2 + 0.3) around(q, x, z, HEAD, (k, e) => { const v = q.d[k]; if (v) { const w = Math.min(v, rate * (1.25 - e * 0.8)); q.d[k] = v - w; if (deep(v)) got += w; q.t.needsUpdate = q.stale = true; q.hit = true; } }); }
      if (got) { T.wetness = Math.min(1, T.wetness + got / 255 * CELL * CELL * 1.15); T.idle = 0; T.sip = (T.sip || 0) - dt; if (T.sip < 0) { T.sip = 0.55; c.sound('tap'); } } if (T.wetness > 0.97 && !T.hold && !T.job && T.wring < 0) T.wring = 0; }
    soak.value += (T.wetness - soak.value) * (1 - Math.exp(-dt * 5));
    T.head.position.set(T.at.x, T.y + T.up, T.at.z); T.shade.position.y = 0.004 - T.up; if (T.wring < 0) T.head.rotation.y = lerp(T.head.rotation.y, 0.5 * Math.sin(time.value * 0.7) + (T.at.x - player.x), 1 - Math.exp(-dt * 2)); T.stick.position.copy(T.head.position).setY(T.y + T.up + 0.18); e2.set(player.x + r.x * 0.34 * T.side - f.x * 0.05, T.y + 1.3 + T.up * 0.4, player.z + r.z * 0.34 * T.side - f.z * 0.05).sub(T.stick.position).normalize(); if (T.wring >= 0) e2.lerp(UP, 0.55).normalize(); T.stick.quaternion.slerp(Q.setFromUnitVectors(UP, e2), 1 - Math.exp(-dt * 14));
    { const s = T.gone === undefined ? S(T.k, 0, 1) : 1 - S(T.gone, 0.3, 0.9); T.tub.scale.setScalar(Math.max(0.01, 0.6 + 0.4 * s)); T.tub.scale.x *= T.side; if (T.k < 1) { T.tub.position.copy(T.bucket).addScaledVector(r, T.side * 0.9 * (1 - s)); } T.tub.visible = true; }
    wringer(dt);
    // done here? on to the next wet spot, or away with it
    if (!T.job && !T.hold && !T.walk && T.wring < 0 && !T.home && T.idle > 0.7 && !c.held()) { let best = null, bp = null; for (const q of LIST) if (q.room === T.room && (q === P || q.hit)) { const n = count(q) > 0.012 && near(q, player.x + f.x, player.z + f.z); if (n && (!best || n[2] < best[2])) { best = n; bp = q; } if (!n && q.sum <= 0.012 && q.sum > 0) { q.d.fill(0); q.t.needsUpdate = q.stale = true; } }
      if (!best) { const left = LIST.some(q => q.room === T.room && q.live); c.chime([523, 659, 784]); c.done?.(T.room); if (left) c.say('It still splashes over! Close the valve a little in the basement.', 'flow', 6); finish(); }
      else if (Math.hypot(best[0] - player.x, best[1] - player.z) > REACH - 0.1) { T.P = bp; go(bp, best[0], best[1], () => { swab(best[0], best[1]); T.tub.position.copy(T.bucket); }); { const fx = best[0] - player.x, fz = best[1] - player.z, l = Math.hypot(fx, fz); T.bucket.set(T.bucket.x + fx / l * Math.max(0, l - 1), T.y, T.bucket.z + fz / l * Math.max(0, l - 1)); if (!free(T.bucket.x, T.bucket.z, 0.2)) T.bucket.set(player.x + fx / l * (l - 0.6), T.y, player.z + fz / l * (l - 0.6)); } }
      else if (T.idle > 2.2) swab(best[0], best[1]); }
    if (T.walk) T.tub.position.lerp(T.bucket, 1 - Math.exp(-dt * 2.2));
  }
  return { step, tap, grab, drag, drop, stop, puddle, trail, splash, wet, near, LIST, T, get on() { return T.on; } };
}
