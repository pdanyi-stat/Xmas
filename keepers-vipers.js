/* ════════════════════════════════════════════════════════════════════
   THE VIPER ROOM
   Behind the kitchen: a rack of small homes for young venomous snakes. One home is
   cleaned at a time, the way keepers do it. She looks for the snake first, lifts it
   with the hook under its middle, locks it in a box, cleans, and brings it back.
   Nobody leaves before every snake has been counted.
   A snake on the hook is a chain of points with weight, so it hangs and swings by itself.
   ════════════════════════════════════════════════════════════════════ */
export function vipers(k) {
  const { THREE, c, F, K, V, mat, paper, room, doorX, player } = k, { box, soft, lathe, put, limb } = c.kit, A = c.kit.snake, { clamp, smoothstep: S, lerp } = THREE.MathUtils, FF = 'Fredoka, "IBM Plex Sans", system-ui, sans-serif';
  /* Sizes in metres. She faces +z here, so her right hand side is toward smaller x. */
  const B = { x0: 12.1, x1: 17.2, z0: 0.7, z1: 5.1, h: 3 }, HF = F + 1, HOME = { w: 0.31, h: 0.42, z0: 4.36, z1: 4.86 }, XS = [15.67, 14.99, 14.31, 13.63], BOX = { z: 3.9, w: 0.27, l: 0.19, y: F + 0.34, top: F + 0.64 }, STAND = 2.86, REST = { x: -0.385, y: F + 0.93, z: 4.2 };
  const group = f => { const G = c.kit.apart(f); room.add(G); return G; }, view = i => ({ x: XS[i], z: STAND, yaw: Math.PI, pitch: -0.31 });

  /* ── The snakes ──────────────────────────────────────────────────── */
  const N = 46, KINDS = { rattler: ['Timber Rattlesnake', 1, 0.027, () => A.skin('bands', '#b59a72', '#2e2419', '#5a4630', '#d9c7a0')], armenian: ['Armenian Viper', 0.76, 0.021, () => A.skin('blotch', '#4a4540', '#c98a34', '#1f1b18', '#8c8375')], caucasus: ['Caucasus Viper', 0.9, 0.0255, () => A.skin('blotch', '#b9ab90', '#4a3324', '#7d634a', '#d9cfb8')] };
  const LIVE = [['rattler'], ['armenian', 'armenian'], ['caucasus'], ['rattler']];
  function snake(kind, home, n) {
    const [name, L, R, skin] = KINDS[kind], face = A.face(kind === 'caucasus' ? 'blunt' : name), tex = KINDS[kind].tex ||= skin(), body = A.geo([[0, 0, 0], [0, 0, L / 3], [0, 0, L * 2 / 3], [0, 0, L]], R, 0, face, 96), size = A.girth(R, L), h = Math.min(0.12, R * 5.2 / L);
    const on = (q, a, side, out = 1) => { const w = size(1 - q * h) * out; return V(-side * Math.cos(a) * w * A.wide(face, q), Math.sin(a) * w * A.high(face, q), L * (1 - q * h)); }, P = [], C = [], T = [], col = new THREE.Color();
    const add = (g, tint, tongue = 0) => { const u = g.attributes.uv, i = g.index, p = g.attributes.position; for (let j = 0; j < i.count; j++) { const v = i.getX(j), s = g.shade ? g.shade(u.getX(v), u.getY(v)) : 1; P.push(p.getX(v), p.getY(v), p.getZ(v)); col.set(tint); C.push(col.r * s, col.g * s, col.b * s); T.push(tongue); } };
    for (const q of [-1, 1]) { const at = Math.min(0.4, R * 1.35 / L / h), out = V(-q, 0.38, 0.16).normalize(); for (const [g, tint] of A.eyeball(on(at, 0.5, q, 0.9), out, V(0, 1, 0), R * 0.21, { iris: face[4], pupil: [0.17, 0.66], live: 1, shut: 0, glint: 0.2 })) add(g, tint); add(new THREE.SphereGeometry(R * 0.045, 6, 5).translate(...on(0.085, 0.42, q, 0.92).toArray()), '#120d09'); }
    for (const [g, tint] of A.forked(V(0, -R * 0.12, L - R * 0.1), V(0, 0, 1), R * 1.05)) add(g, tint, 1);
    if (kind === 'rattler') for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(1, 9, 7).scale(0.0092 - i * 0.0008, 0.0082 - i * 0.0008, 0.0058).translate(0, 0.002, 0.004 - i * 0.0078), i % 2 ? '#c9b083' : '#a98d62');
    const extra = new THREE.BufferGeometry(); extra.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); extra.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); extra.computeVertexNormals();
    const s = { kind, name, L, R, home, n, P: Array.from({ length: N }, () => V(0, 0, 0)), O: Array.from({ length: N }, () => V(0, 0, 0)), U: Array.from({ length: N }, () => V(0, 1, 0)), D: Array.from({ length: N }, () => V(0, 0, 1)), mid: N >> 1, sim: false, to: null, lick: 0, T, meshes: [new THREE.Mesh(body, mat('#fff', { map: tex })), new THREE.Mesh(extra, mat('#fff', { vertexColors: true }))] };
    s.base = s.meshes.map(m => ({ p: m.geometry.attributes.position.array.slice(), n: m.geometry.attributes.normal.array.slice() })); for (const m of s.meshes) { m.frustumCulled = false; room.add(m); }
    s.count = false; lay(s, homePath(s)); return s;
  }
  const spaced = pts => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal').getSpacedPoints(N - 1);
  /** Curled up around (x, z) on a floor. */
  const curl = (s, x, z, y, flip = 1) => spaced(A.rolled(0, 0, 0.032, [s.L, s.R], flip).map(p => [x + p[0], y + s.R * 0.88 + p[1], z - p[2]]));
  const homePath = s => { const two = LIVE[s.home].length > 1, f = (s.home + s.n) % 2 ? 1 : -1; return curl(s, XS[s.home] + (two ? (s.n ? 0.13 : -0.14) : f * 0.1), two ? 4.56 + s.n * 0.05 : 4.56, HF, f); };
  /** Stretched out along the floor in a few easy bends, with its middle a little off to one side. */
  function stretched(s, off) { let P; for (let a = 0.02; a < 0.19; a += 0.004) { P = Array.from({ length: 40 }, (_, i) => { const t = i / 39, x = -0.265 + 0.53 * t ** off; return [XS[s.home] + x, HF + s.R * 0.88, 4.54 + Math.sin(t * 15.7) * a * Math.min(1, 5 * (1 - t) + 0.3)]; }); const q = new THREE.CatmullRomCurve3(P.map(p => V(...p))); if (q.getLength() >= s.L) break; } return spaced(P); }
  function lay(s, Q) { Q.forEach((q, i) => { s.P[i].copy(q); s.O[i].copy(q); }); shape(s); }
  function crawl(s, Q, time = 1.2) { s.to = { Q, from: s.P.map(p => p.clone()), t: 0, time }; s.sim = false; }
  const t1 = V(0, 0, 0), t2 = V(0, 0, 0), t3 = V(0, 0, 0), t4 = V(0, 0, 0), side = V(0, 0, 0);
  /** Bends the straight snake along its chain of points. */
  function shape(s) {
    const { P, U, D } = s, L = s.L; for (let i = 0; i < N; i++) D[i].copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
    const flat = (i, from) => { U[i].copy(from).addScaledVector(D[i], -from.dot(D[i])); U[i].y += 0.22 * (1 - Math.abs(D[i].y)); U[i].addScaledVector(D[i], -U[i].dot(D[i])).normalize(); }; flat(s.mid, V(0, 1, 0)); for (let i = s.mid + 1; i < N; i++) flat(i, U[i - 1]); for (let i = s.mid - 1; i >= 0; i--) flat(i, U[i + 1]);
    s.meshes.forEach((m, which) => { const p = m.geometry.attributes.position, q = m.geometry.attributes.normal, b = s.base[which]; for (let j = 0, e = 0; j < p.count; j++, e += 3) { let z = b.p[e + 2]; if (which && s.T[j]) z = L - s.R * 0.1 + (z - L + s.R * 0.1) * s.lick - (s.lick < 0.03 ? s.R : 0); const f = clamp(z / L, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(f)), k = f - i, i0 = Math.max(0, i - 1), i3 = Math.min(N - 1, i + 2), k2 = k * k, k3 = k2 * k;
        const w0 = -0.5 * k3 + k2 - 0.5 * k, w1 = 1.5 * k3 - 2.5 * k2 + 1, w2 = -1.5 * k3 + 2 * k2 + 0.5 * k, w3 = 0.5 * k3 - 0.5 * k2; t1.set(0, 0, 0).addScaledVector(P[i0], w0).addScaledVector(P[i], w1).addScaledVector(P[i + 1], w2).addScaledVector(P[i3], w3); t2.copy(D[i]).lerp(D[i + 1], k).normalize(); t3.copy(U[i]).lerp(U[i + 1], k); t3.addScaledVector(t2, -t3.dot(t2)).normalize(); side.crossVectors(t3, t2);
        t1.addScaledVector(side, b.p[e]).addScaledVector(t3, b.p[e + 1]); if (z > L) t1.addScaledVector(t2, z - L); else if (z < 0) t1.addScaledVector(t2, z); p.setXYZ(j, t1.x, t1.y, t1.z); const a = b.n; t4.set(0, 0, 0).addScaledVector(side, a[e]).addScaledVector(t3, a[e + 1]).addScaledVector(t2, a[e + 2]); q.setXYZ(j, t4.x, t4.y, t4.z); } p.needsUpdate = q.needsUpdate = true; });
  }
  /** One small step of the hanging chain: weight, the hook, floors and walls. */
  function hang(s, dt) {
    const { P, O } = s, seg = s.L / (N - 1), m = s.mid, x = XS[s.home]; for (let i = 0; i < N; i++) { const p = P[i], o = O[i], vx = (p.x - o.x) * 0.975, vy = (p.y - o.y) * 0.975, vz = (p.z - o.z) * 0.95; o.copy(p); const head = i > N - 9 ? (i - N + 9) / 8 : 0; p.x += vx + head * 1.6 * Math.sin(clock * 2.3) * dt * dt; p.y += vy + (-7 + head * 10.5) * dt * dt; p.z += vz + head * 1.2 * Math.sin(clock * 1.7 + 1) * dt * dt; }
    for (let n = 0; n < 16; n++) {
      P[m].copy(H.p); for (const q of [-1, 1]) { P[m + q].set(H.p.x + q * s.way * seg * 0.93, H.p.y - 0.003, H.p.z); }
      for (let i = 0; i < N - 1; i++) { t1.subVectors(P[i + 1], P[i]); const d = t1.length() || 1e-5, f = (d - seg) / d * 0.5; P[i].addScaledVector(t1, f); P[i + 1].addScaledVector(t1, -f); }
      for (let i = 0; i < N - 3; i++) { t1.subVectors(P[i + 3], P[i]); const d = t1.length() || 1e-5; if (d < seg * 2.45) { const f = (d - seg * 2.45) / d * 0.35; P[i].addScaledVector(t1, f); P[i + 3].addScaledVector(t1, -f); } }
      for (let i = 0; i < N - 9; i++) { t1.subVectors(P[i + 9], P[i]); const d = t1.length() || 1e-5; if (d < seg * 6.6) { const f = (d - seg * 6.6) / d * 0.12; P[i].addScaledVector(t1, f); P[i + 9].addScaledVector(t1, -f); } }
      for (const p of P) { if (p.z > HOME.z0 - 0.02) { p.y = Math.max(p.y, HF + s.R * 0.88); p.x = clamp(p.x, x - HOME.w + 0.03, x + HOME.w - 0.03); p.z = Math.min(p.z, HOME.z1 - 0.03); } else if (p.z < BOX.z + BOX.l + 0.02 && p.y < BOX.top) { p.y = Math.max(p.y, BOX.y + s.R * 0.88); p.x = clamp(p.x, x - BOX.w + 0.025, x + BOX.w - 0.025); p.z = clamp(p.z, BOX.z - BOX.l + 0.025, BOX.z + BOX.l - 0.025); } }
    }
  }

  /* ── The room ────────────────────────────────────────────────────── */
  const T = { homes: [], snakes: [] }; let made = false, clock = 0;
  const words = (g, t, w, size, weight = 700) => { let q = size; do g.font = `${weight} ${q}px ${FF}`; while (g.measureText(t).width > w && --q > 14); return q; };
  function build() {
    const { x0, x1, z0, z1, h } = B, tan = K.tan ||= mat('#cfa877', { gloss: 0.03 }), bark = K.bark ||= mat('#fff', { map: c.tex.wood }), concrete = K.concrete ||= mat('#fff', { map: k.concrete(), tile: 2.6 }), blob = [];
    group(() => {
      box(concrete, x0, x1, F - 0.05, F, z0 - 0.1, z1); box(K.white, x0, x1, F + h, F + h + 0.05, z0, z1); box(K.wall, x0, x1, F, F + h, z1, z1 + 0.06); box(K.wall, x0 - 0.06, x0, F, F + h, z0, z1); box(K.wall, x1, x1 + 0.06, F, F + h, z0, z1); const a = doorX - 0.45, b = doorX + 0.45; box(K.wall, x0, a, F, F + h, z0 - 0.02, z0); box(K.wall, b, x1, F, F + h, z0 - 0.02, z0); box(K.wall, a, b, F + 2.14, F + h, z0 - 0.02, z0);
      // Pipes and wiring above
      for (const [p, q, r, s] of [[x0, x1, z1 - 0.02, z1], [x0, x0 + 0.02, z0, z1], [x1 - 0.02, x1, z0, z1]]) box(K.dark, p, q, F, F + 0.1, r, s);
      for (const [z, y, r, m] of [[4.72, 2.84, 0.06, K.pipe], [4.5, 2.9, 0.03, K.gray], [4.36, 2.88, 0.022, K.gray], [1.2, 2.86, 0.04, K.gray]]) put(m, new THREE.CylinderGeometry(r, r, x1 - x0, 10).rotateZ(Math.PI / 2), (x0 + x1) / 2, F + y, z); for (const x of [12.75, 16.75]) put(K.pipe, new THREE.CylinderGeometry(0.05, 0.05, h, 12), x, F + h / 2, 4.98);
      box(K.yellow, 13, 16.3, F + 0.001, F + 0.003, 3.3, 3.34);
      for (const z of [2.2]) box(K.white, 13, 16.2, F + h - 0.07, F + h - 0.02, z - 0.09, z + 0.09);
      // The rack: chrome posts and wire shelves
      const r0 = 13.25, r1 = 16.05; for (const x of [r0, (r0 + r1) / 2, r1]) for (const z of [4.31, 4.93]) if (x !== (r0 + r1) / 2 || z > 4.5) put(K.steel, new THREE.CylinderGeometry(0.014, 0.014, 2.12, 8), x, F + 1.06, z);
      for (const y of [0.13, 0.56, 0.955, 1.94]) { for (const z of [4.31, 4.93]) for (const d of [0, 0.03]) put(K.steel, new THREE.CylinderGeometry(0.0045, 0.0045, r1 - r0, 5).rotateZ(Math.PI / 2), (r0 + r1) / 2, F + y - d, z); for (let i = 0; i <= 46; i++) put(K.steel, new THREE.CylinderGeometry(0.0022, 0.0022, 0.62, 4).rotateX(Math.PI / 2), r0 + i * (r1 - r0) / 46, F + y, 4.62); }
      // Homes: black cases, warm inside, with a red label below
      XS.forEach((x, i) => { const w = HOME.w + 0.015, y = HF, t = y + HOME.h; box(K.black, x - w, x + w, y - 0.035, y - 0.012, HOME.z0 - 0.01, HOME.z1 + 0.01); box(tan, x - w, x + w, y - 0.012, y - 0.006, HOME.z0, HOME.z1); box(tan, x - w, x + w, y, t, HOME.z1, HOME.z1 + 0.01); for (const q of [-1, 1]) { box(tan, Math.min(x + q * w, x + q * (w - 0.006)), Math.max(x + q * w, x + q * (w - 0.006)), y, t, HOME.z0, HOME.z1); box(K.black, Math.min(x + q * w, x + q * (w + 0.012)), Math.max(x + q * w, x + q * (w + 0.012)), y - 0.035, t + 0.03, HOME.z0 - 0.012, HOME.z1 + 0.01); } box(K.black, x - w, x + w, t, t + 0.03, HOME.z0 - 0.012, HOME.z1 + 0.01); box(K.black, x - w, x + w, y - 0.035, y + 0.012, HOME.z0 - 0.024, HOME.z0 - 0.008); box(K.black, x - w, x + w, t - 0.012, t + 0.03, HOME.z0 - 0.024, HOME.z0 - 0.008);
        for (const q of [-0.16, 0.16]) { lathe(K.steel, [[0.02, 0.1], [0.03, 0.09], [0.085, 0.02], [0.092, 0], [0.086, 0.002], [0.026, 0.082]], x + q, t + 0.035, 4.66, 18); } });
      // The lower shelves: clean, empty tubs with their fronts to the room
      for (let i = 0; i < 8; i++) { const x = r0 + 0.19 + i * 0.346; soft(K.black, x - 0.15, x + 0.15, F + 0.145, F + 0.45, 4.36, 4.9, 0.016); soft(K.dark, x - 0.16, x + 0.16, F + 0.45, F + 0.472, 4.345, 4.91, 0.006); box(K.dark, x - 0.128, x + 0.128, F + 0.17, F + 0.44, 4.352, 4.36); box(K.tub, x - 0.05, x + 0.05, F + 0.475, F + 0.505, 4.36, 4.42); }
      for (const [x, w, m, y] of [[13.55, 0.4, K.tub, 0.22], [14.05, 0.34, K.blue, 0.2], [14.5, 0.4, K.tub, 0.25], [15.5, 0.36, K.cream, 0.24], [15.9, 0.24, K.tub, 0.18]]) m === K.cream ? k.carton(x - w / 2, x + w / 2, F + 1.95, F + 1.95 + y, 4.4, 4.86, 'z') : k.crate(m, m === K.blue ? K.tub : K.blue, x - w / 2, x + w / 2, F + 1.95, F + 1.95 + y, 4.4, 4.86); for (let i = 0; i < 5; i++) put(bark, new THREE.CylinderGeometry(0.03, 0.036, 0.4, 9).rotateX(Math.PI / 2), 14.86 + i * 0.07 - (i > 2 ? 0.17 : 0), F + 1.985 + (i > 2 ? 0.055 : 0), 4.62); for (const [x, w] of [[13.7, 0.5], [14.3, 0.4], [15, 0.52], [15.65, 0.42]]) k.crate(K.tub, K.tub, x - w / 2, x + w / 2, F + 0.575, F + 0.77, 4.42, 4.86);
      // Brooms, spare hooks and a sink corner along the side walls
      box(K.gray, x1 - 0.05, x1, F + 1.62, F + 1.68, 2, 3.5); for (let i = 0; i < 4; i++) { const z = 2.15 + i * 0.38; put(i < 2 ? bark : K.steel, new THREE.CylinderGeometry(i < 2 ? 0.012 : 0.007, i < 2 ? 0.012 : 0.007, 1.25, 10), x1 - 0.075, F + 1.1, z); for (const s of [-1, 1]) { put(K.steel, new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8).rotateZ(Math.PI / 2), x1 - 0.08, F + 1.65, z + s * (i < 2 ? 0.02 : 0.015)); put(K.red, new THREE.SphereGeometry(0.01, 10, 8), x1 - 0.115, F + 1.65, z + s * (i < 2 ? 0.02 : 0.015)); } if (i < 2) { soft(i ? K.red : K.dark, x1 - 0.125, x1 - 0.025, F + 0.44, F + 0.5, z - 0.14, z + 0.14, 0.012); for (let q = 0; q < 14; q++) for (const u of [-0.026, 0, 0.026]) put(i ? K.hay : K.gray, new THREE.CylinderGeometry(0.006, 0.0085, 0.1, 5).rotateX((q - 6.5) * 0.02), x1 - 0.075 + u, F + 0.4, z - 0.125 + q * 0.0192); } else { put(K.black, new THREE.CapsuleGeometry(0.011, 0.24, 4, 10), x1 - 0.075, F + 1.5, z); put(K.steel, limb([[x1 - 0.075, F + 0.5, z], [x1 - 0.075, F + 0.46, z], [x1 - 0.075, F + 0.44, z + 0.025], [x1 - 0.075, F + 0.46, z + 0.06], [x1 - 0.075, F + 0.49, z + 0.062]], () => 0.0068, 16, 8)); } }
      soft(K.gray, x0, x0 + 0.16, F + 1.1, F + 1.75, 2.2, 2.75, 0.015); soft(K.gray, x0, x0 + 0.14, F + 1.25, F + 1.7, 2.9, 3.25, 0.015); for (const z of [2.35, 2.5, 3.05]) { put(K.gray, new THREE.CylinderGeometry(0.016, 0.016, 1.32, 10), x0 + 0.06, F + 2.34, z); put(K.steel, new THREE.CylinderGeometry(0.023, 0.023, 0.03, 6), x0 + 0.06, F + (z > 3 ? 1.715 : 1.765), z); } for (const [p, a, b, y0, y1] of [[0.16, 2.23, 2.72, 1.13, 1.72], [0.14, 2.93, 3.22, 1.28, 1.67]]) { box(K.dark, x0 + p - 0.002, x0 + p + 0.001, F + y0 - 0.004, F + y1 + 0.004, a - 0.004, b + 0.004); soft(K.gray, x0 + p, x0 + p + 0.012, F + y0, F + y1, a, b, 0.005); soft(K.steel, x0 + p + 0.012, x0 + p + 0.026, F + (y0 + y1) / 2 - 0.035, F + (y0 + y1) / 2 + 0.035, a + 0.035, a + 0.055, 0.005); for (const q of [y0 + 0.08, y1 - 0.1]) put(K.steel, new THREE.CylinderGeometry(0.007, 0.007, 0.05, 8), x0 + p + 0.008, F + q, b + 0.004); }
      lathe(K.dark, [[0.001, 0], [0.2, 0], [0.235, 0.55], [0.25, 0.56], [0.25, 0.6], [0.001, 0.63]], 12.5, F, 1.35, 22); for (const [x, z] of [[16.75, 1.15], [16.95, 1.2]]) { soft(K.black, x - 0.055, x + 0.055, F, F + 0.34, z - 0.06, z + 0.06, 0.03); soft(K.black, x - 0.055, x + 0.055, F, F + 0.1, z - 0.06, z + 0.2, 0.03); }
    });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: '#fffdf4' })); lamp.position.set(14.6, F + h - 0.08, 2.2); room.add(lamp);
    { const p = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: c.halo, color: '#000', transparent: true, opacity: 0.6, depthWrite: false }), 4), M = new THREE.Matrix4(); [[14.65, 4.62, 3.6, 1.1], [12.5, 1.35, 0.8, 0.8], [16.85, 1.2, 0.6, 0.5], [12.2, 2.7, 0.3, 1]].forEach(([x, z, w, l], i) => p.setMatrixAt(i, M.makeScale(w, 1, l).setPosition(x, F + 0.006, z))); p.frustumCulled = false; room.add(p); }
    k.stickers([['Hide boxes', 13.55, F + 2.05, 4.397, Math.PI, 0.24], ['Paper', 14.05, F + 2.04, 4.397, Math.PI, 0.17], ['Heat lamps', 14.5, F + 2.06, 4.397, Math.PI, 0.24], ['Branches', 15.5, F + 2.06, 4.397, Math.PI, 0.21], ['Bowls', 15.9, F + 2.03, 4.397, Math.PI, 0.14], ['ELECTRICITY', x0 + 0.1735, F + 1.6, 2.475, Math.PI / 2, 0.3]], room);
    // What stands in each home
    XS.forEach((x, i) => {
      const e = { x, open: 0, want: 0, paper: 9, bowl: 9, bark: 0 }, single = LIVE[i].length < 2, f = i % 2 ? 1 : -1; e.f = f;
      const sheet = paper(256, 200, (g, w, q) => { g.fillStyle = '#b98d5a'; g.fillRect(0, 0, w, q); c.veil(g, 'cloud', '#8f6637', 0.5, 1); c.veil(g, 'grain', '#5d4122', 0.35, 2); for (let n = 0; n < 60; n++) { g.fillStyle = `rgba(${n % 2 ? '92,60,28' : '214,176,124'},.5)`; g.save(); g.translate((n * 53) % w, (n * 37) % q); g.rotate(n); g.fillRect(-6, -2, 12, 4); g.restore(); } }); const dirty = paper(256, 200, (g, w, q) => { g.drawImage(sheet.k, 0, 0); g.fillStyle = 'rgba(70,46,22,.35)'; for (const [a, b, r] of [[170, 60, 30], [60, 130, 24], [130, 150, 18]]) { g.beginPath(); g.ellipse(a, b, r, r * 0.7, 0.4, 0, 7); g.fill(); } g.fillStyle = '#4a3018'; for (const [a, b] of [[176, 62], [186, 70], [168, 74]]) { g.beginPath(); g.ellipse(a, b, 9, 5, 0.6, 0, 7); g.fill(); } g.fillStyle = '#f2eee2'; g.beginPath(); g.ellipse(196, 60, 6, 4, 0, 0, 7); g.fill(); });
      e.fresh = mat('#fff', { map: sheet.t }); e.old = mat('#fff', { map: dirty.t }); e.sheet = new THREE.Mesh(new THREE.PlaneGeometry(HOME.w * 2 - 0.02, 0.47).rotateX(-Math.PI / 2), single ? e.old : e.fresh); e.sheet.position.set(x, HF - 0.001, 4.61); room.add(e.sheet);
      e.dish = group(() => { lathe(K.dish ||= mat('#7d746a'), [[0.001, 0.004], [0.052, 0.004], [0.06, 0.03], [0.068, 0.031], [0.064, 0], [0.001, 0]], 0, 0, 0, 22); }); e.dish.position.set(x + (single ? f * 0.21 : 0), HF, 4.785); e.pool = new THREE.Mesh(new THREE.CircleGeometry(0.057, 22).rotateX(-Math.PI / 2), mat('#8fc4cf')); e.pool.position.y = 0.024; e.dish.add(e.pool); e.pool.material.color.set(single ? '#8a8a64' : '#9fd3de');
      e.hide = group(() => { const g = new THREE.CylinderGeometry(0.105, 0.115, 0.17, 18, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2); put(K.barkOut ||= mat('#a47f58', { map: K.concrete.map, side: THREE.DoubleSide }), g, 0, 0, 0); }); e.hide.position.set(x - f * 0.17, HF - 0.004, 4.765); e.hide.visible = single;
      e.twig = group(() => { put(bark, limb([[-0.17, 0.02, 0.02], [-0.05, 0.05, -0.03], [0.06, 0.12, 0.01], [0.18, 0.2, 0.03]], t => 0.013 - 0.005 * t, 14, 8)); }); e.twig.position.set(x + f * 0.06, HF, 4.82);
      e.pane = new THREE.Mesh(new THREE.PlaneGeometry(HOME.w * 2, HOME.h - 0.01).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: '#dff1f2', transparent: true, opacity: 0.13, depthWrite: false })); e.pane.position.set(x, HF + HOME.h / 2, HOME.z0 - 0.016); const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.36).rotateZ(-0.35).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.12, depthWrite: false })); shine.position.set(0.16, 0, -0.002); e.pane.add(shine); const grip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.09, 0.012), K.steel); grip.position.set(-HOME.w + 0.03, 0, -0.006); e.pane.add(grip); room.add(e.pane);
      const n = LIVE[i].length, tag = paper(512, 150, (g, w, q) => { g.fillStyle = '#a3202c'; g.fillRect(0, 0, w, q); g.fillStyle = '#fff'; g.fillRect(14, 14, w - 28, 80); g.textAlign = 'center'; g.fillStyle = '#23282c'; const z = words(g, KINDS[LIVE[i][0]][0], w - 60, 58); g.fillText(KINDS[LIVE[i][0]][0], w / 2, 54 + z * 0.35); g.fillStyle = '#fff'; words(g, 'x', w, 40); g.fillText(`${n} ${n > 1 ? 'snakes' : 'snake'}`, w / 2, 134); }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.1).rotateY(Math.PI), tag.m); m.position.set(x, HF - 0.095, 4.29); room.add(m);
      T.homes.push(e); LIVE[i].forEach((q, j) => T.snakes.push(snake(q, i, j)));
    });
    // The cart with the locked box, the hook and the card: they follow her from home to home
    T.cart = group(() => { const w = BOX.w, l = BOX.l, y = 0.34, t = 0.64; box(K.steel, -0.31, 0.31, F + 0.27, F + 0.29, -0.22, 0.22); box(K.steel, -0.31, 0.31, F + 0.12, F + 0.135, -0.22, 0.22); for (const p of [-0.29, 0.29]) for (const q of [-0.2, 0.2]) { put(K.steel, new THREE.CylinderGeometry(0.011, 0.011, 0.21, 8), p, F + 0.17, q); put(K.black, new THREE.CylinderGeometry(0.034, 0.034, 0.022, 14).rotateX(Math.PI / 2), p, F + 0.036, q); }
      const m = K.tub; box(m, -w - 0.012, w + 0.012, F + y - 0.05, F + y, -l - 0.012, l + 0.012); box(m, -w - 0.012, w + 0.012, F + y, F + t, l, l + 0.012); for (const q of [-1, 1]) box(m, Math.min(q * w, q * (w + 0.012)), Math.max(q * w, q * (w + 0.012)), F + y, F + t, -l - 0.012, l + 0.012); box(m, -w, w, F + y, F + y + 0.05, -l - 0.012, -l); box(m, -w, w, F + t - 0.035, F + t, -l - 0.012, -l); for (const q of [-1, 1]) box(m, Math.min(q * w, q * (w - 0.04)), Math.max(q * w, q * (w - 0.04)), F + y, F + t, -l - 0.012, -l); box(K.dark, -0.03, 0.03, F + t - 0.03, F + t - 0.005, -l - 0.02, -l - 0.012); });
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(BOX.w * 2 - 0.08, 0.22).rotateY(Math.PI), K.glass); p.position.set(0, F + 0.5, -BOX.l - 0.006); T.cart.add(p); } T.cart.position.z = BOX.z;
    T.lid = new THREE.Group(); T.lid.add(c.kit.apart(() => { soft(K.yellow, -BOX.w - 0.022, BOX.w + 0.022, 0, 0.022, -2 * BOX.l - 0.03, 0.006, 0.008); for (let i = 0; i < 5; i++) box(K.dark, -0.1 + i * 0.05 - 0.008, -0.1 + i * 0.05 + 0.008, 0.0215, 0.0232, -0.13, -0.05); box(K.steel, -0.022, 0.022, -0.03, 0.02, -2 * BOX.l - 0.036, -2 * BOX.l - 0.03); })); T.lid.position.set(0, BOX.top, BOX.l + 0.008); T.cart.add(T.lid);
    { const tag = paper(512, 128, (g, w, q) => { g.fillStyle = '#a3202c'; g.fillRect(0, 0, w, q); g.fillStyle = '#fff'; g.textAlign = 'center'; const z = words(g, 'SNAKE INSIDE', w - 50, 66); g.fillText('SNAKE INSIDE', w / 2, 64 + z * 0.35); }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075).rotateX(-Math.PI / 2).rotateY(Math.PI), tag.m); m.position.set(0, 0.0238, -0.25); T.lid.add(m); T.inside = m; }
    T.pad = new THREE.Group(); T.pad.add(c.kit.apart(() => { soft(K.brass ||= mat('#d9a93c'), -0.026, 0.026, -0.05, -0.004, -0.011, 0.011, 0.006); box(K.dark, -0.004, 0.004, -0.034, -0.02, -0.0125, -0.0105); })); T.bow = c.kit.apart(() => put(K.steel, limb([[-0.016, -0.012, 0], [-0.016, 0.014, 0], [0, 0.028, 0], [0.016, 0.014, 0], [0.016, -0.004, 0]], () => 0.0042, 16, 7))); T.pad.add(T.bow); T.cart.add(T.pad); T.pad.position.set(0, BOX.top - 0.03, -BOX.l - 0.036);
    T.rail = group(() => { put(K.steel, new THREE.CylinderGeometry(0.009, 0.009, 2.9, 8).rotateZ(Math.PI / 2), 14.65, F + 1.91, 4.235); for (const x of [13.3, 16]) box(K.steel, x - 0.008, x + 0.008, F + 1.9, F + 1.93, 4.235, 4.31); });
    T.card = paper(1024, 760, () => {}); T.sign = new THREE.Group(); T.sign.add(c.kit.apart(() => { soft(K.wood, -0.312, 0.312, F + 1.443, F + 1.9, 0, 0.012, 0.005); for (const q of [-0.22, 0.22]) box(K.steel, q - 0.012, q + 0.012, F + 1.87, F + 1.935, -0.005, 0.006); box(K.steel, REST.x - 0.02, REST.x + 0.02, F + 1.86, F + 1.925, -0.012, 0.006); })); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.592, 0.4394).rotateY(Math.PI), T.card.m); m.position.set(0, F + 1.671, -0.002); T.sign.add(m); } T.sign.position.z = 4.225; room.add(T.sign);
    T.hook = group(() => { put(K.steel, limb([[0, 0.02, 0.05], [0, 0.002, 0.034], [0, 0, 0.012], [0, 0.03, 0], [0, 0.12, 0], [0, 0.72, 0]], () => 0.0058, 40, 9)); put(K.black, new THREE.CapsuleGeometry(0.0095, 0.24, 4, 12), 0, 0.82, 0); put(K.red, new THREE.CylinderGeometry(0.0102, 0.0102, 0.02, 12), 0, 0.7, 0); });
    { const t = c.toTexture(k.own(128, 128, g => { g.strokeStyle = 'rgba(255,226,120,1)'; g.shadowColor = '#ffcf4a'; g.shadowBlur = 12; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); }), true, false); T.ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); T.ring.renderOrder = 9; T.ring.visible = false; room.add(T.ring); }
    T.pops = T.snakes.map((s, i) => { const t = c.toTexture(k.own(128, 128, g => { g.fillStyle = '#1f6f5c'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 78px ${FF}`; g.fillText(String(i + 1), 64, 92); }), true, false), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 8; m.visible = false; m.t = 9; room.add(m); return m; });
    hangUp(1); made = true; begin(turn()); T.sign.position.x = T.cart.position.x = XS[G.i]; hangUp(1);
  }

  /* ── The hook ────────────────────────────────────────────────────── */
  const H = { p: V(0, 0, 0), d: V(0, 1, 0), u: V(0, 0, -1), at: 'rest', k: 1, from: null }, HOLD = V(-0.26, 0.2, -1).normalize(), M = new THREE.Matrix4(), hx = V(0, 0, 0);
  /** Puts the hook where H says: p is where a snake would lie on it, d points along the handle. */
  function setHook() { hx.crossVectors(H.d, H.u).normalize(); t4.crossVectors(hx, H.d); M.makeBasis(hx, H.d, t4); T.hook.quaternion.setFromRotationMatrix(M); T.hook.position.copy(H.p).addScaledVector(t4, -0.012).addScaledVector(H.d, -0.035); }
  const restAt = () => V(XS[G.i] + REST.x, REST.y, REST.z);
  function hangUp(k) { const a = H.from || (H.from = { p: H.p.clone(), d: H.d.clone(), u: H.u.clone() }), q = S(k, 0, 1); H.p.lerpVectors(a.p, restAt(), q); H.p.z -= 0.12 * Math.sin(Math.PI * q); H.d.lerpVectors(a.d, V(0, 1, 0), q).normalize(); H.u.lerpVectors(a.u, V(0, 0, -1), q).normalize(); if (k >= 1) { H.at = 'rest'; H.from = null; } setHook(); }
  function reach(to, from, k) { const q = S(k, 0, 1); H.p.lerpVectors(from.p, to, q); H.d.lerpVectors(from.d, HOLD, S(k, 0, 0.7)).normalize(); H.u.lerpVectors(from.u, V(0, 1, 0), S(k, 0, 0.7)).normalize(); setHook(); }
  const held = () => ({ p: H.p.clone(), d: H.d.clone(), u: H.u.clone() });

  /* ── The work ────────────────────────────────────────────────────── */
  const STEPS = ['Find the snake', 'Take the hook', 'Lift it by the middle', 'Lock the box', 'Clean its home', 'Bring it back'], AT = { look: 0, hook: 1, aim: 2, carry: 2, lock: 3, clean: 4, back: 5, home: 5, done: 6 };
  const TELL = { look: 'Look first! Tap the snake', hook: 'Tap the hook', aim: 'Tap when the hook is in the ring', carry: 'Slow and steady...', lock: 'Tap the lock', clean: 'Tap the dirty paper', back: 'Tap the box', home: 'Slow and steady...', done: 'Tap here for the next home' };
  const G = { i: 0, phase: '', idle: 0, miss: 0, sweep: 0, did: false, n: 0, jobs: 0, told: false, play: [] }, singles = [0, 2, 3], turn = () => singles[Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % 3];
  const mine = () => T.snakes.find(s => s.home === G.i), say = () => G.phase === 'clean' && T.homes[G.i].paper > 1 && T.homes[G.i].old !== T.homes[G.i].sheet.material ? 'Tap the bowl: fresh water' : TELL[G.phase];
  function go(phase) { G.phase = phase; G.idle = 0; G.told = false; draw(); }
  function begin(i) { G.i = i; G.miss = 0; const e = T.homes[i]; e.sheet.material = e.old; e.pool.material.color.set('#8a8a64'); go('look'); }
  /** Plays a row of moves, each [seconds, what to do with 0 to 1, what to do once at its start]. */
  const play = (...l) => { G.play = l.map(([t, f, a]) => ({ t, f, a, k: 0 })); };
  function draw() {
    const { g, t } = T.card, w = 1024; g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, 760); const counting = /count/.test(G.phase); g.fillStyle = counting ? '#a3202c' : '#1f6f5c'; g.fillRect(0, 0, w, 138); g.textAlign = 'center'; g.fillStyle = '#fff'; const top = counting ? 'Count the snakes' : mine().name, q = words(g, top, 950, 82); g.fillText(top, w / 2, 70 + q * 0.34);
    if (counting) { const all = T.snakes.length; g.fillStyle = '#23302d'; words(g, 'x', 900, 250); g.fillText(`${G.n} of ${all}`, w / 2, 420); words(g, 'Keepers never leave before all are counted.', 920, 50, 600); g.fillText(G.phase === 'counted' ? 'Everybody is home and safe!' : 'Keepers never leave before all are counted.', w / 2, 560); g.fillStyle = G.phase === 'counted' ? '#1f6f5c' : '#a3202c'; g.fillRect(0, 676, w, 84); g.fillStyle = '#fff'; words(g, 'x', 960, 54); g.fillText(G.phase === 'counted' ? 'The door is open' : 'Tap each snake', w / 2, 737); t.needsUpdate = true; return; }
    g.textAlign = 'left'; g.fillStyle = '#7a4b22'; words(g, 'It has venom, so nobody ever touches it.', 910, 46, 600); g.fillText('It has venom, so nobody ever touches it.', 60, 200); const at = AT[G.phase]; STEPS.forEach((s, i) => { const y = 226 + i * 73; if (i === at) { g.fillStyle = '#ffe08a'; g.beginPath(); g.roundRect(44, y, 936, 68, 18); g.fill(); } g.beginPath(); g.arc(96, y + 34, 27, 0, 7); g.fillStyle = i < at ? '#2f9a5b' : i === at ? '#c2521f' : '#b9b196'; g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 36px ${FF}`; g.fillText(i < at ? '✓' : String(i + 1), 96, y + 47); g.textAlign = 'left'; g.fillStyle = i < at ? '#8d9a91' : '#23302d'; g.font = `${i === at ? 700 : 500} 48px ${FF}`; g.fillText(s, 148, y + 51); });
    g.fillStyle = '#1f6f5c'; g.fillRect(0, 676, w, 84); g.fillStyle = '#fff'; g.textAlign = 'center'; words(g, say(), 960, 54); g.fillText(say(), w / 2, 737); t.needsUpdate = true;
  }
  const at = (x, y, z) => V(XS[G.i] + x, y, z);
  const DO = {
    look() { c.sound(mine().kind === 'rattler' ? 'rattle' : 'hiss'); mine().lick = 1; G.jobs++; G.did = true; G.n = 0; go('hook'); },
    hook() { const s = mine(), e = T.homes[G.i], a = held(); H.at = 'hand'; H.from = null; c.sound('tap'); go('aim'); G.ready = false; G.sweep = 0; G.off = G.jobs % 2 ? 0.72 : 1.35; play([0.9, q => reach(at(0, HF + 0.02, 4.1), a, q), () => { e.want = 1; c.sound('swish'); crawl(s, stretched(s, G.off), 1.5); }], [0.9, q => H.p.z = lerp(4.1, 4.5, S(q, 0, 1)), null], [0.05, () => {}, () => { G.ready = true; }]); },
    /** The hook glides to and fro below the snake. Under the middle, it lifts. */
    aim() { if (!G.ready) return; const s = mine(), off = Math.abs(H.p.x - s.P[N >> 1].x); if (off > [0.075, 0.12, 9][Math.min(2, G.miss)]) { G.miss++; G.idle = 0; c.sound('tap'); c.say('Almost! Wait until the hook is inside the ring.'); return; } G.ready = false; lift(s); go('carry'); },
    lock() { G.play.length || play([0.35, q => { T.bow.position.y = lerp(0.014, 0, S(q, 0, 0.6)); T.pad.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * q)); }, () => c.sound('click')], [0.3, () => {}, () => { c.chime([784, 1047]); go('clean'); }]); },
    paper() { const e = T.homes[G.i]; if (e.sheet.material !== e.old || e.paper < 9) return; e.paper = 0; G.idle = 0; c.sound('rustle'); },
    bowl() { const e = T.homes[G.i]; if (e.bowl < 9 || e.wet) return; e.bowl = 0; G.idle = 0; c.sound('splash'); },
    back() { const s = mine(), e = T.homes[G.i]; let a; go('home'); s.mid = N >> 1; play([0.3, q => { T.bow.position.y = lerp(0, 0.014, q); }, () => c.sound('click')], [0.55, q => { lid(q); }, () => { a = held(); H.at = 'hand'; H.from = null; }], [0.9, q => reach(t3.copy(s.P[N >> 1]).setY(s.P[N >> 1].y - s.R).clone(), a, q)],
      [1.1, q => { H.p.y = lerp(a.y, F + 1.3, S(q, 0, 1)); H.p.x = lerp(a.x, XS[G.i], S(q, 0, 1)); H.p.z = lerp(a.z, BOX.z, S(q, 0, 1)); setHook(); }, () => { a = H.p.clone(); grab(s); }], [0.3, () => {}], [1.1, q => { H.p.z = lerp(BOX.z, 4.6, S(q, 0, 1)); setHook(); }], [0.8, q => { H.p.y = lerp(F + 1.3, HF + 0.02, S(q, 0, 1)); setHook(); }], [0.9, q => { lid(1 - S(q, 0, 0.6)); if (q > 0.25) hangUp((q - 0.25) / 0.75); }, () => { crawl(s, homePath(s), 1.4); H.from = held(); }], [0.8, () => {}, () => { e.want = 0; c.sound('swish'); }], [0.2, () => {}, () => { c.sound('click'); c.chime([659, 784, 1047]); go('done'); }]); },
    done() { c.sound('tap'); const i = singles[(singles.indexOf(G.i) + 1) % 3]; if (H.at === 'rest') { begin(i); c.stroll(view(i)); } },
  };
  const lid = q => { T.lid.rotation.x = 1.95 * S(q, 0, 1); };
  function grab(s) { s.sim = true; s.to = null; s.mid = clamp(s.mid, 3, N - 4); s.way = Math.sign(s.P[s.mid + 2].x - s.P[s.mid - 2].x) || 1; s.P.forEach((p, i) => s.O[i].copy(p)); s.acc = 0; }
  function lift(s) {
    let best = 9; s.P.forEach((p, i) => { const d = Math.abs(p.x - H.p.x); if (i > N * 0.3 && i < N * 0.7 && d < best) { best = d; s.mid = i; } }); const a = V(H.p.x, HF + 0.01, s.P[s.mid].z); let from; if (s.kind !== 'rattler' || G.jobs % 2) c.sound('hiss'); else c.sound('rattle');
    play([0.35, q => { H.p.lerpVectors(from, a, S(q, 0, 1)); setHook(); }, () => { from = H.p.clone(); }], [1, q => { H.p.set(a.x, lerp(a.y, HF + 0.27, S(q, 0, 1)), a.z); setHook(); }, () => grab(s)], [1.2, q => { H.p.set(lerp(a.x, XS[G.i], S(q, 0, 1)), lerp(HF + 0.27, F + 1.3, S(q, 0, 1)), lerp(a.z, BOX.z, S(q, 0, 1))); setHook(); lid(S(q, 0, 0.6)); }], [0.6, () => {}], [1.1, q => { H.p.y = lerp(F + 1.3, BOX.y + 0.03, S(q, 0, 1)); setHook(); }], [1.1, q => hangUp(q), () => { crawl(s, curl(s, XS[G.i], BOX.z, BOX.y, G.i % 2 ? 1 : -1), 1); H.from = held(); }], [0.6, q => { lid(1 - q); }], [0.1, () => {}, () => { c.sound('tap'); go('lock'); }]);
  }

  /* ── Counting ────────────────────────────────────────────────────── */
  const safe = () => !G.did || G.phase === 'counted', still = () => /look|done|count/.test(G.phase);
  /** The door asks for the count. In the middle of the work it waits for the snake. */
  function leaving() { if (safe()) return true; if (G.phase === 'count') { c.say('Tap each snake to count it. Then the door opens.'); return false; } if (!still()) { c.say('First bring the snake safely home!'); return false; } T.snakes.forEach(s => { s.count = false; }); G.n = 0; go('count'); c.say('Count the snakes before you go! Tap each one.'); G.i = 0; c.stroll(view(0)); return false; }
  function count(s) { if (s.count) return; const e = T.homes[s.home]; e.bark = 1; s.count = true; s.lick = 1; G.idle = 0; const p = T.pops[G.n++]; p.visible = true; p.t = 0; p.s = s; c.chime([523 + 80 * G.n, 659 + 80 * G.n]); draw(); if (T.snakes.every(q => q.count)) { G.phase = 'counted'; draw(); c.chime([523, 659, 784, 1047]); c.say(`All ${G.n} snakes are home. Now you can go!`); return; } const next = T.snakes.find(q => !q.count); if (next.home !== s.home) { G.i = next.home; c.stroll(view(G.i)); } }

  /* ── Every frame ─────────────────────────────────────────────────── */
  const heart = s => s.P[N >> 1];
  function step(dt) {
    clock += dt; G.idle += dt; dt = Math.min(dt, 0.1); const e0 = T.homes[G.i];
    if (G.play.length) { const p = G.play[0]; if (p.k === 0) p.a?.(); p.k += dt; p.f(Math.min(1, p.k / p.t)); if (p.k >= p.t && G.play[0] === p) G.play.shift(); }
    const x = XS[G.i], roll = 1 - Math.exp(-dt * 4); for (const o of [T.sign, T.cart]) o.position.x += (x - o.position.x) * roll; if (H.at === 'rest') { H.p.set(T.sign.position.x + REST.x, REST.y, REST.z); H.d.set(0, 1, 0); H.u.set(0, 0, -1); setHook(); }
    if (G.phase === 'aim' && G.ready) { G.sweep += dt; H.p.x = x + 0.22 * Math.sin(G.sweep * 1.45); H.p.y = HF + 0.012; H.p.z = 4.5; setHook(); }
    for (const e of T.homes) {
      if (e.open !== e.want) { e.open = clamp(e.open + (e.want ? dt : -dt) / 0.7, 0, 1); e.pane.position.x = e.x + 0.6 * S(e.open, 0, 1); }
      if (e.paper < 9) { const w = e.paper; e.paper += dt; const t = e.paper, up = S(t, 0, 0.25) * (1 - S(t, 1.35, 1.6)) * 0.07; for (const o of [e.dish, e.hide, e.twig]) o.position.y = HF + up; const out = S(t, 0.2, 0.75), into = S(t, 0.8, 1.35); if (w < 0.78 && t >= 0.78) { e.sheet.material = e.fresh; c.sound('rustle'); } const u = t < 0.78 ? out : 1 - into; e.sheet.position.set(e.x, HF - 0.001 - 0.5 * u * u, 4.61 - 0.75 * u); e.sheet.rotation.x = -0.7 * u; e.sheet.visible = u < 0.98; if (t > 1.7) { e.paper = 9; e.sheet.visible = true; if (e.wet) finish(e); else draw(); } }
      if (e.bowl < 9) { e.bowl += dt; const t = e.bowl; e.dish.position.y = HF + 0.08 * Math.sin(Math.PI * Math.min(1, t / 0.9)); e.dish.rotation.x = -0.9 * Math.sin(Math.PI * Math.min(1, t / 0.6)); if (t > 0.45) e.pool.material.color.set('#9fd3de'); if (t > 1) { e.bowl = 9; e.wet = true; e.dish.rotation.x = 0; if (e.sheet.material === e.fresh) finish(e); } }
      if (e.bark) { e.bark = e.bark === 1 ? 1.001 : e.bark + dt; const t = e.bark - 1, q = S(t, 0, 0.35) * (1 - S(t, 1.6, 2.1)); e.hide.position.y = HF - 0.004 + 0.09 * q; if (t > 2.2) e.bark = 0; }
    }
    T.snakes.forEach((s, i) => {
      if (s.sim) { s.acc = Math.min(0.06, s.acc + dt); while (s.acc > 1 / 100) { hang(s, 1 / 100); s.acc -= 1 / 100; } shape(s); }
      else if (s.to) { const q = s.to; q.t += dt; const lag = 0.012, all = q.time + lag * N; s.P.forEach((p, j) => p.lerpVectors(q.from[j], q.Q[j], S(q.t - (N - 1 - j) * lag, 0, q.time))); shape(s); if (q.t > all) s.to = null; }
      else if (Math.sin(clock * 0.9 + i * 2.1) > 0.8 || s.lick > 0) shape(s);
      const u = (clock * 0.45 + i * 0.37) % 1; s.lick = u > 0.86 ? Math.abs(Math.sin((u - 0.86) / 0.14 * Math.PI * 3)) : 0;
    });
    for (const p of T.pops) if (p.visible) { p.t += dt; const h = heart(p.s); p.position.set(h.x, h.y + 0.12 + 0.03 * S(p.t, 0, 0.4), 4.3); p.scale.setScalar(0.11 * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, p.t / 0.4)))); if (!/count/.test(G.phase)) p.visible = false; }
    // The ring shows what is next: at once for a tool, a little later where she has to look for herself
    T.inside.visible = /lock|clean|back/.test(G.phase);
    let to = null, r = 0.3; const P = G.phase, s = mine(); if (P === 'look' && G.idle > 6) to = heart(s); else if (P === 'hook') { to = t3.copy(H.p).setY(F + 1.42); r = 0.24; } else if (P === 'aim' && G.ready) { to = t3.copy(heart(s)); to.y += 0.02; r = [0.2, 0.28, 0.4][Math.min(2, G.miss)]; } else if (P === 'lock') { to = t3.set(x, BOX.top - 0.05, BOX.z - BOX.l - 0.04); r = 0.24; } else if (P === 'clean') { to = e0.sheet.material === e0.old ? e0.paper < 9 ? null : t3.set(x + e0.f * 0.02, HF + 0.02, 4.5) : e0.wet || e0.bowl < 9 || e0.paper < 9 ? null : t3.copy(e0.dish.position); r = 0.26; } else if (P === 'back') { to = t3.set(x, BOX.top + 0.02, BOX.z - 0.1); r = 0.5; } else if (P === 'done' && G.idle > 1.5) { to = t3.set(x, F + 1.5, 4.2); r = 0.24; } else if (P === 'count' && G.idle > 5) { const q = T.snakes.find(q => !q.count); if (q) to = heart(q); }
    T.ring.visible = !!to && !c.gliding(); if (to) { const u = 0.5 + 0.5 * Math.sin(clock * 3.4); T.ring.position.copy(to); T.ring.scale.setScalar(r * (P === 'aim' ? 1 : 0.92 + 0.16 * u)); T.ring.material.opacity = P === 'aim' ? 0.95 : 0.35 + 0.5 * u; }
    if (G.idle > 12 && T.ring.visible && !G.told) { G.told = true; c.say(P === 'count' ? 'Tap each snake to count it.' : say() + '.'); }
  }
  function finish(e) { e.wet = false; c.chime([784, 988]); go('back'); }

  /* ── Taps ────────────────────────────────────────────────────────── */
  const hit = V(0, 0, 0);
  function tap(ray) {
    const touch = (p, r) => { hit.copy(p); return ray.distanceSqToPoint(hit) < r * r ? hit.distanceTo(ray.origin) : 99; }, P = G.phase, s = mine(), x = XS[G.i], e = T.homes[G.i], here = Math.abs(player.x - x) < 0.35 && Math.abs(player.z - STAND) < 0.5, list = [], add = (p, r, f) => list.push([p, r, f]);
    const snakeAt = q => { let d = 99; for (let i = 0; i < N; i += 5) d = Math.min(d, touch(q.P[i], 0.07)); return d; };
    if (P === 'count') { let best = null, d = 99; for (const q of T.snakes) if (!q.count) { const v = snakeAt(q); if (v < d) { d = v; best = q; } } if (best) { count(best); return true; } }
    if (P === 'look') { if (snakeAt(s) < 99 || touch(e.hide.position, 0.1) < 99) { act(DO.look); return true; } }
    else if (P === 'hook') { add(at(REST.x, F + 1.1, 4.2), 0.13, DO.hook); add(at(REST.x, F + 1.4, 4.2), 0.13, DO.hook); add(at(REST.x, F + 1.65, 4.2), 0.13, DO.hook); add(at(0, HF + 0.2, 4.4), 0.3, () => c.say('Take the hook first. Never use your hands!')); }
    else if (P === 'aim') { add(at(0, HF + 0.15, 4.4), 0.42, DO.aim); add(at(0, BOX.top, BOX.z), 0.3, DO.aim); }
    else if (P === 'lock') { add(at(0, BOX.top - 0.05, BOX.z - 0.2), 0.22, DO.lock); add(at(0, BOX.y + 0.1, BOX.z), 0.3, DO.lock); }
    else if (P === 'clean') { add(e.dish.position, 0.09, e.sheet.material === e.old ? DO.paper : DO.bowl); add(at(0, HF + 0.02, 4.55), 0.32, e.sheet.material === e.old ? DO.paper : DO.bowl); }
    else if (P === 'back') { add(at(0, BOX.top, BOX.z), 0.32, DO.back); add(at(0, BOX.y, BOX.z), 0.3, DO.back); }
    else if (P === 'done') { add(at(0, F + 1.6, 4.2), 0.3, DO.done); }
    function act(f) { if (here) f(); else c.stroll(view(G.i), f); }
    let best = null, d = 99; for (const [p, r, f] of list) { const v = touch(p, r); if (v < d) { d = v; best = f; } } if (best) { act(best); return true; }
    if (/carry|home/.test(P)) return true;
    // Another home: she walks over, and if nothing has begun yet, that one is cleaned
    for (let i = 0; i < 4; i++) if (i !== G.i && touch(V(XS[i], HF + 0.2, 4.4), 0.27) < 99) { if (/look|done/.test(P) && singles.includes(i)) begin(i); else if (/look|done/.test(P) && i === 1) c.say('Two Armenian vipers live here. Their home is already clean.'); c.stroll(view(/look|done|count/.test(P) ? i : G.i)); return true; }
    if (!here && touch(V(x, HF + 0.2, 4.4), 0.35) < 99) { c.stroll(view(G.i)); return true; }
    return false;
  }
  return { build, step, tap, leaving, view: () => view(G.i), G, H, T, DO, B, XS, get safe() { return safe(); }, get made() { return made; }, tip: () => /lock|back/.test(G.phase) ? (c.camera.aspect > 1 ? -0.24 : -0.08) : /carry|home/.test(G.phase) ? (c.camera.aspect > 1 ? -0.13 : -0.05) : 0, arrive() { if (G.phase === 'counted') { G.did = false; G.n = 0; begin(singles[(singles.indexOf(G.i) + 1) % 3]); } } };
}
