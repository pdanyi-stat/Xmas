/* The first big surprise: the marsupial frog's back begins to wiggle, and ten tadpoles come out of her pouch into the still water.
   They grow with the days: a tail, then back legs, then front legs, and in the end tiny frogs that stay at the edge of the pool.
   Remembered as one moment (ST.t.born) and as meals in the list of everything that was done. On the trial link every meal is one day. */
export function tadpoles(k, K) {
  const { THREE, c, room, L, I, EYE, nightly } = k, { clamp, smoothstep: S, lerp } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, TAU = 6.28319, { ST } = K, day = 864e5;
  const p = K.PLACES.find(q => q.id === 'am-marsupial'), mum = p.list[0], [CX, CZ, RX, RZ, WY] = p.h.pools[0], N = 10, M = { step: '', t: 0, out: 0, swell: 1, told: false, open: 0, jobs: 0, wait: 40 };
  const home = L.places.find(q => q.h === p.h), born = () => +ST.t.born || 0, meals = () => Object.values(ST.e).filter(q => q[1] === 'tads').length, age = () => !born() ? -1 : c.trial ? meals() : (Date.now() - born()) / day, stageOf = a => a < 0 ? -1 : a < 1 ? 0 : a < 2 ? 1 : a < 3 ? 2 : 3;
  const G = new THREE.Group(); G.matrixAutoUpdate = false; G.matrix.copy(p.M); room.add(G); const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); nightly.push(mat);

  /* ── What a tadpole looks like ── nose towards +z, one unit long; the tail swings in the drawing itself */
  function shape(stage) {
    const P = [], K2 = [], add = (g, col, belly) => { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, m = q.attributes.normal, t = new THREE.Color(col), u = new THREE.Color(belly || col); for (let i = 0; i < a.count; i++) { const l = 0.72 + 0.34 * m.getY(i) + 0.08 * m.getZ(i), b = S(-m.getY(i), 0, 0.7); P.push(a.getX(i), a.getY(i), a.getZ(i)); K2.push(lerp(t.r, u.r, b) * l, lerp(t.g, u.g, b) * l, lerp(t.b, u.b, b) * l); } };
    const skin = ['#54412f', '#5a4733', '#66523c', '#7a654d'][stage], pale = '#a8916f', limb = (l, r = 0.018) => add(K.tube(l, t => r * (1 - 0.35 * t), 8, 5), skin);
    if (stage < 3) { const slim = [1, 1, 0.92][stage], tail = [0.62, 0.6, 0.4][stage]; add(K.ball(1, 0, 0, 0.2, 0.17 * slim, 0.14, 0.25), skin, pale);
      const n = 12, fin = (y0, y1, col) => { const at = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n, z = 0.02 - u * tail, h = Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * u)) ** 0.8; at.push(0, y0 * h, z, 0, y1 * h, z); if (i < n) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o, o + 2, o + 1, o + 1, o + 2, o + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 0.55 : 0), 3)); g.setIndex(ix); add(g, col); };
      fin(-0.1, 0.12, '#5f4b37'); const core = new THREE.ConeGeometry(0.055, tail * 0.95, 7).rotateX(-Math.PI / 2).translate(0, 0, 0.03 - tail / 2); add(core, skin); }
    else { add(K.ball(1, 0, 0.13, -0.06, 0.19, 0.14, 0.27).rotateX(-0.22), skin, pale); add(K.ball(1, 0, 0.2, 0.2, 0.17, 0.1, 0.16), skin, pale); }
    const eye = stage < 3 ? [0.105, 0.075, 0.33, 0.034] : [0.12, 0.285, 0.22, 0.05]; for (const q of [-1, 1]) { add(K.ball(eye[3], q * eye[0], eye[1], eye[2]), '#17100c'); add(K.ball(eye[3] * 0.3, q * (eye[0] + 0.016), eye[1] + eye[3] * 0.7, eye[2] + eye[3] * 0.55), '#ffffff'); }
    if (stage === 1 || stage === 2) for (const q of [-1, 1]) limb([[q * 0.09, -0.03, 0.02], [q * 0.2, 0, 0.07], [q * 0.2, -0.05, -0.05], [q * 0.27, -0.07, -0.08]], 0.022); if (stage === 2) for (const q of [-1, 1]) limb([[q * 0.12, -0.03, 0.27], [q * 0.22, -0.02, 0.24], [q * 0.24, -0.09, 0.33]], 0.018);
    if (stage === 3) for (const q of [-1, 1]) { limb([[q * 0.12, 0.11, -0.2], [q * 0.27, 0.15, 0.02], [q * 0.27, 0.04, -0.17], [q * 0.36, 0.015, -0.02]], 0.036); limb([[q * 0.13, 0.12, 0.09], [q * 0.24, 0.09, 0.06], [q * 0.22, 0.012, 0.2]], 0.026); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3)); return g;
  }
  const swim = mat.clone(); nightly.push(swim); swim.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 beat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tl = clamp(-position.z + .06, 0., 1.); transformed.x += tl * beat.y * sin(beat.x + position.z * 9.);'); };
  const beat = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); let crowd = null, crowdStage = -1; const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), sz = V(), at = V();
  const T = Array.from({ length: N }, (_, i) => ({ a: R() * TAU, x: 0, z: 0, y: 0, v: 0.03, ph: R() * 9, want: 0, rest: R() * 3, size: 0.088 * (0.86 + 0.28 * ((i * 0.37) % 1)), in: false, drop: -1, dart: 0 }));
  function build(stage) {
    if (crowd) { G.remove(crowd); crowd.geometry.dispose(); crowd.dispose(); crowd = null; } crowdStage = stage; if (stage < 0) return; const g = shape(stage); g.setAttribute('beat', beat); crowd = new THREE.InstancedMesh(g, stage < 3 ? swim : mat, N); crowd.frustumCulled = false; crowd.renderOrder = 1; beat.setUsage(THREE.DynamicDrawUsage); crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(crowd);
    if (stage === 3) T.forEach((t, i) => { const a = Math.PI + 0.1 + i / (N - 1) * (Math.PI - 0.2), r = 0.98 + 0.13 * (i * 2 % 3); t.x = CX + Math.cos(a) * RX * r; t.z = Math.min(-0.09, CZ + Math.sin(a) * RZ * r * 1.05); t.y = p.h.top(t.x, t.z); t.a = Math.atan2(-Math.cos(a) * RX, -Math.sin(a) * RZ) + (R() - 0.5) * 2.2; t.in = true; t.rest = 2 + R() * 9; }); else for (const t of T) if (!t.in && M.step !== 'birth') { const a = R() * TAU, r = Math.sqrt(R()) * 0.8; t.x = CX + Math.cos(a) * RX * r; t.z = CZ + Math.sin(a) * RZ * r; t.in = true; }
  }
  const crumbs = { t: 9, at: [] };
  /** Tadpoles: glide, wander, turn at the edge, dart when there is food. Tiny frogs: sit, and now and then a hop. */
  function live(dt) {
    if (!crowd) return; const small = crowdStage === 3; crumbs.t += dt;
    T.forEach((t, i) => {
      if (!t.in) { m4.makeScale(0, 0, 0); crowd.setMatrixAt(i, m4); return; } let y = WY - 0.019 - 0.004 * (i % 3), pitch = 0;
      if (small) { t.rest -= dt; if (t.rest < 0) { t.rest = 5 + R() * 12; t.hop = 0; t.from = [t.x, t.z, t.y]; const a = t.a + (R() - 0.5) * 1.8, x = t.x + Math.sin(a) * 0.08, z = t.z + Math.cos(a) * 0.08, e = ((x - CX) / RX) ** 2 + ((z - CZ) / RZ) ** 2, h = p.h.top(x, z), ok = e > 1.05 && e < 2.6 && z < -0.08 && Math.abs(h - t.y) < 0.03 && T.every(q => q === t || Math.hypot(q.x - x, q.z - z) > 0.06); t.goal = ok ? [x, z, h, a] : [t.x, t.z, t.y, a]; }
        y = t.y; if (t.hop >= 0) { t.hop += dt / 0.34; const u = Math.min(1, t.hop); t.x = lerp(t.from[0], t.goal[0], u); t.z = lerp(t.from[1], t.goal[1], u); t.y = lerp(t.from[2], t.goal[2], u); t.a += Math.atan2(Math.sin(t.goal[3] - t.a), Math.cos(t.goal[3] - t.a)) * Math.min(1, dt * 14); y = t.y + 0.035 * Math.sin(Math.PI * u); pitch = -0.4 * Math.cos(Math.PI * u) * (u < 1 ? 1 : 0); if (u >= 1) t.hop = -1; } }
      else {
        const e = Math.hypot((t.x - CX) / RX, (t.z - CZ) / RZ), food = crumbs.t < 7 && crumbs.at[i % crumbs.at.length]; let turn; if (t.drop >= 0) turn = 0; else if (food) { const d = Math.hypot(food[0] - t.x, food[1] - t.z); t.want = Math.atan2(food[0] - t.x, food[1] - t.z); turn = 1; t.v += ((d > 0.035 ? 0.13 : 0.008) - t.v) * Math.min(1, dt * 5); } else { if ((t.rest -= dt) < 0) { t.rest = 0.8 + R() * 3.4; t.want = t.a + (R() - 0.5) * 2.4; t.dart = R() < 0.3 ? 0.1 : R() < 0.45 ? 0.006 : 0.035; } turn = 1; t.v += (t.dart - t.v) * Math.min(1, dt * 2.5); }
        if (e > 0.8) t.want = Math.atan2(CX - t.x, CZ - t.z) + 0.6 * Math.sin(i); t.a += Math.atan2(Math.sin(t.want - t.a), Math.cos(t.want - t.a)) * turn * Math.min(1, dt * (e > 0.8 ? 4 : 2.2)); t.x += Math.sin(t.a) * t.v * dt; t.z += Math.cos(t.a) * t.v * dt; const e2 = Math.hypot((t.x - CX) / RX, (t.z - CZ) / RZ); if (e2 > 0.87) { t.x = CX + (t.x - CX) * 0.87 / e2; t.z = CZ + (t.z - CZ) * 0.87 / e2; }
        t.ph += dt * (5 + t.v * 210); beat.setXY(i, t.ph, 0.1 + Math.min(0.24, t.v * 2.2));
      }
      if (t.drop >= 0) { t.drop += dt; const u = Math.min(1, t.drop / 0.75); at.lerpVectors(t.p0, t.p1, u); y = at.y + 0.05 * Math.sin(Math.PI * u) - 0.03 * u * u; t.x = at.x; t.z = at.z; pitch = lerp(0.2, 0.9, u); t.ph += dt * 22; beat.setXY(i, t.ph, 0.2); if (u >= 1) { t.drop = -1; t.v = 0.14; t.dart = 0.09; t.want = t.a; t.rest = 0.7; c.sound('splash'); splash(t.x, t.z); c.bell([523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760][i], 0.09, 1.2); } }
      const s = t.size * (small ? 0.8 : [0.95, 1.1, 1.05][crowdStage]) * (t.drop >= 0 ? 0.55 + 0.45 * Math.min(1, t.drop / 0.3) : 1); eu.set(pitch, t.a, 0); m4.compose(at.set(t.x, y, t.z), qt.setFromEuler(eu), sz.setScalar(s)); crowd.setMatrixAt(i, m4);
    }); crowd.instanceMatrix.needsUpdate = true; beat.needsUpdate = true;
  }
  const splash = (x, z) => { for (let i = 0; i < 6; i++) { const a = i * 1.05; K.puff(K.world(p, at.set(x, WY + 0.005, z)), V(Math.cos(a) * 0.12, 0.25 + 0.1 * R(), Math.sin(a) * 0.12), { life: 0.45, col: [0.8, 0.95, 1], g: 1.4, a: 0.6 }); } };

  /* ── Her back ── full of tadpoles: rounder than usual, with little pushes moving about under the skin */
  const geo = mum.mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, base = pos.array.slice(), si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, back = []; for (let i = 0; i < pos.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (si.array[i * 4 + j] === 0) w += sw.array[i * 4 + j]; const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], up = S(nor.getY(i), -0.1, 0.55); if (w > 0.4 && up > 0 && z > -0.42 && z < 0.12) back.push([i, up * w * S(z, -0.42, -0.24) * (1 - S(z, -0.06, 0.12)), x, z]); }
  pos.setUsage(THREE.DynamicDrawUsage); let beatT = 0, flat = false;
  function skin(dt, wiggle) {
    if (M.swell < 0.004 && M.open < 0.01) { if (!flat) { pos.array.set(base); pos.needsUpdate = true; flat = true; } return; } flat = false; beatT += dt;
    for (const [i, w, x, z] of back) { let h = 0.05 * M.swell; for (let j = 0; j < 4; j++) { const bx = 0.12 * Math.sin(beatT * (0.7 + j * 0.23) + j * 2.1), bz = -0.17 + 0.12 * Math.sin(beatT * (0.9 + j * 0.17) + j * 4), d = ((x - bx) ** 2 + (z - bz) ** 2) / 0.0032; if (d < 6) h += 0.05 * M.swell * wiggle * Math.exp(-d) * (0.55 + 0.45 * Math.sin(beatT * 6 + j * 1.7)); } h *= w; pos.array[i * 3] = base[i * 3] + nor.array[i * 3] * h; pos.array[i * 3 + 1] = base[i * 3 + 1] + nor.array[i * 3 + 1] * h; pos.array[i * 3 + 2] = base[i * 3 + 2] + nor.array[i * 3 + 2] * h; } pos.needsUpdate = true;
  }
  // The opening of the pouch, low on her back
  let slitAt = null; const slit = K.made(add => { add(K.ball(1, 0, 0, 0, 0.05, 0.012, 0.026), '#4a2f2a'); add(new THREE.TorusGeometry(0.044, 0.009, 6, 18).rotateX(Math.PI / 2).scale(1.1, 1, 0.62), '#a08c7c'); }, mat, G); slit.visible = false; slit.matrixAutoUpdate = false;
  { let best = -1; for (const [i, , x, z] of back) if (Math.abs(x) < 0.03 && nor.getY(i) > 0.3) { const d = Math.abs(z + 0.3); if (best < 0 || d < Math.abs(base[best * 3 + 2] + 0.3)) best = i; } slitAt = { i: best, p: V(0, base[best * 3 + 1], base[best * 3 + 2]), n: V(0, nor.getY(best), nor.getZ(best)).normalize() }; }
  const up = V(0, 1, 0), hole = to => to.copy(slitAt.p).addScaledVector(slitAt.n, 0.05 * M.swell * 0.6 + 0.004).applyMatrix4(mum.mesh.skeleton.bones[0].matrix).multiplyScalar(mum.size).applyQuaternion(mum.quat).add(mum.pos);
  function drawSlit() { slit.visible = M.open > 0.02; if (!slit.visible) return; hole(at); const s = mum.size; qt.setFromUnitVectors(up, slitAt.n).premultiply(mum.quat); slit.matrix.compose(at, qt, sz.set(s * lerp(0.6, 1.25, M.open), s, s * lerp(0.15, 1.2, M.open))); slit.matrixWorldNeedsUpdate = true; }

  /* ── The surprise ── */
  const due = () => !born() && !M.step && I.at === 'room' && I.on && I.dusk === null, facing = () => K.world(p, at.set(0, 0.5, -0.5), at).distanceTo(c.camera.position) < 5 && at.sub(c.camera.position).normalize().dot(c.camera.getWorldDirection(V())) > 0.3;
  const SEAT = { x: CX + 0.2, z: CZ - RZ - 0.055, yaw: Math.PI + 0.45 };
  function ready() { M.step = 'ready'; M.t = 0; home.still = true; L.sit(mum, SEAT); const other = p.list[1]; other.act = null; if (Math.hypot(other.pos.x - SEAT.x, other.pos.z - SEAT.z) < 0.35 || Math.hypot((other.pos.x - CX) / RX, (other.pos.z - CZ) / RZ) < 1.3) { const s = other.spots.find(q => q.leaf != null); if (s) L.sit(other, s); } mum.next = 1e9; mum.wake = true; c.watch(`${K.called(mum) ? `${K.called(mum)}’s` : 'The marsupial frog’s'} back is wiggling! Go and look.`, 'frog', 7); c.chime([659, 784]); }
  const spy = (x, z, half) => { K.look(p, V(x, WY + 0.03, z), half); EYE.look.steep = 0.72; };
  function birth() { M.step = 'birth'; M.t = 0; M.out = 0; for (const t of T) { t.in = false; t.drop = -1; } K.calm(mum); build(0); }
  function step(dt) {
    if (M.step === 'ready') { M.t += dt; if (mum.act) mum.act = null; return; }
    if (M.step !== 'birth') return; M.t += dt; const t = M.t, last = 1.6 + N * 0.85; { const w = S(t, 1.7, 3); spy(lerp(SEAT.x, CX + 0.12, w), lerp(SEAT.z, CZ - 0.14, w), lerp(0.062, 0.15, w)); } M.open = S(t, 0.7, 1.5) * (1 - S(t, last + 0.3, last + 1.1)); mum.tilt.x = 0.1 * M.open; mum.body.y = 0.012 * Math.sin(t * 7) * M.open; M.swell = 1 - 0.95 * S(t, 1.5, last + 0.6);
    while (M.out < N && t > 1.7 + M.out * 0.85) { const q = T[M.out], a = 0.9 * Math.sin(M.out * 2.4); hole(at); q.p0 = at.clone(); q.p1 = V(CX + 0.14 + a * 0.12, WY - 0.01, CZ - RZ * 0.55 + 0.05 * R()); q.a = a * 0.9 - 0.3; q.in = true; q.drop = 0; q.x = at.x; q.z = at.z; c.sound('tap'); M.out++; }
    if (t > last + 2.6) { M.step = ''; home.still = false; EYE.look = null; mum.hold = null; mum.wake = false; mum.tilt.set(0, 0, 0); mum.body.set(0, 0, 0); mum.next = 12; ST.t.born = Date.now(); K.note(p.id, 'born'); jar.visible = tag.visible = true; M.tip = 9; c.chime([523, 659, 784, 1047]); c.watch(`Ten tadpoles! ${K.called(mum) || 'The mother frog'} carried them in a pouch on her back.`, 'frog', 8); }
  }

  /* ── Their food ── a little shaker on the sill of their window */
  const jar = K.made(add => { add(K.turned([[0.001, 0], [0.036, 0], [0.04, 0.006], [0.04, 0.085], [0.034, 0.096], [0.001, 0.096]], 20), '#8fbf6a'); add(K.turned([[0.0405, 0.02], [0.0405, 0.066]], 20), '#fdf6e3'); add(K.turned([[0.036, 0.094], [0.038, 0.1], [0.036, 0.122], [0.001, 0.124]], 20), '#2f6a5b'); add(K.ball(0.013, 0, 0.044, 0.0375, 1, 1, 0.35), '#6d5c49'); add(K.tube([[0.008, 0.044, 0.041], [0.02, 0.05, 0.038], [0.03, 0.04, 0.03]], t => 0.004 * (1 - 0.7 * t), 8, 5), '#6d5c49'); }, mat, G), HOME = V(0.62, 0.002, 0.1); jar.position.copy(HOME);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 48; const map = c.toTexture(cv, true, false), tag = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.036), new THREE.MeshBasicMaterial({ map, fog: false })); nightly.push(tag.material); tag.position.set(HOME.x, 0.012, HOME.z + 0.09); tag.rotation.x = -0.9; G.add(tag); const draw = () => { const g = cv.getContext('2d'); g.fillStyle = '#b3261e'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#fff6ee'; g.font = '700 30px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TADPOLE FOOD', 128, 26, 240); map.needsUpdate = true; }; draw(); document.fonts?.load('700 30px "IBM Plex Sans"').finally(draw);
  const FEED = { t: -1 }, OVER = V(CX + 0.03, WY + 0.33, CZ + 0.02);
  function feed(dt) {
    if (FEED.t < 0) return; const was = FEED.t, t = FEED.t += dt, a = S(t, 0, 0.8), b = S(t, 3, 3.8), u = a - b; spy(CX, CZ, 0.17); jar.position.lerpVectors(HOME, OVER, u); jar.position.y += 0.3 * Math.sin(Math.PI * u) * (1 - u * 0.4); jar.rotation.z = 2.35 * S(t, 0.7, 1.1) * (1 - S(t, 2.6, 3)); const shake = t > 1.1 && t < 2.6; if (shake) { jar.position.y += 0.018 * Math.sin(t * 24); if (Math.floor(t * 8) !== Math.floor(was * 8)) { c.sound('tap'); for (let i = 0; i < 3; i++) K.puff(K.world(p, at.set(CX - 0.05 + 0.12 * (R() - 0.5), WY + 0.26, CZ + 0.08 * (R() - 0.5))), V((R() - 0.5) * 0.12, -0.1, (R() - 0.5) * 0.06), { life: 0.62, col: [0.45, 0.68, 0.25], g: 0.9, a: 0.95 }); } }
    if (was < 1.5 && t >= 1.5) { crumbs.t = 0; crumbs.at = Array.from({ length: 5 }, (_, i) => [CX + 0.3 * RX * Math.cos(i * 1.257), CZ + 0.4 * RZ * Math.sin(i * 1.257)]); } if (t > 7.4) { FEED.t = -1; EYE.look = null; jar.position.copy(HOME); jar.rotation.z = 0; const old = stageOf(age()); K.note(p.id, 'tads'); const s = stageOf(age()); c.chime([659, 784]); if (s !== old && s >= 0) grown(s); else c.say('Yum! The tadpoles nibble it all up.'); }
  }
  const NEWS = ['', 'Look! The tadpoles have back legs now.', 'Front legs too! Their tails are getting shorter.', 'They are tiny frogs now! They live by the pool with their mother.'];
  function grown(s) { build(s); c.watch(NEWS[s], 'frog', 6); if (s === 3) { for (const t of T) K.puff(K.world(p, at.set(t.x, t.y + 0.05, t.z)), V(0, 0.15, 0), { life: 1, col: [1, 0.9, 0.5], g: 0, a: 0.7 }); } }

  /* ── Every moment ── */
  const away = () => { K.world(p, at.set(0, 0, 0), at); return Math.hypot(at.x - c.player.x, at.z - c.player.z); };
  let lookT = 0, done0 = Object.keys(ST.e).length;
  function update(dt) {
    dt = Math.min(dt, 0.06); if (M.tip > 0 && (M.tip -= dt) <= 0) c.say('Are the tadpoles hungry? Tap the water to feed them.'); const d = away(), near = d < 6.5, st = M.step === 'birth' ? 0 : stageOf(age()); if (st !== crowdStage) { const news = crowdStage >= 0 && st > crowdStage && near; build(st); if (news) c.watch(NEWS[st], 'frog', 6); } M.swell = born() && !M.step ? 0 : M.swell; jar.visible = tag.visible = st >= 0 && st < 3 && M.step !== 'birth'; G.visible = near;
    if (due() && !K.busy && !K.VET.on && !k.busy?.()) { M.wait -= dt; const n = Object.keys(ST.e).length - done0; if ((c.trial ? n >= 1 || M.wait < 0 : Object.keys(ST.e).length >= 4 && M.wait < 20) && !facing() && !c.gliding()) ready(); }
    if (!near && M.step !== 'birth') return; step(dt); feed(dt); live(dt); if ((lookT += dt) > 0.03) { skin(lookT, M.step ? 1 : 0.35); lookT = 0; } drawSlit();
  }
  const inv = p.M.clone().invert();
  /** Her taps: the mother while her back wiggles, the shaker on the sill, a finger on the water. */
  function tap(r) {
    if (M.step === 'birth' || FEED.t >= 0) return true; const near = away() < 3.4; if (K.JOB.tool) return false;
    if (M.step === 'ready') { const w = L.touched(r, 9); if (w?.P === p) { if (near) birth(); else c.stroll(K.standAt(p, mum), () => { if (M.step === 'ready') birth(); }); return true; } return false; }
    if (jar.visible) { K.world(p, at.copy(HOME).setY(0.06), at); if (Math.sqrt(r.distanceSqToPoint(at)) < Math.max(0.09, 0.045 * at.distanceTo(r.origin))) { if (!near) { c.stroll(K.standAt(p, mum), () => { FEED.t = 0; }); return true; } FEED.t = 0; return true; }
      if (near && !L.touched(r, 3.9)) { const o = r.origin.clone().applyMatrix4(inv), d = r.direction.clone().transformDirection(inv), t = (WY - o.y) / d.y; if (t > 0 && Math.hypot((o.x + d.x * t - CX) / RX, (o.z + d.z * t - CZ) / RZ) < 1) { FEED.t = 0; return true; } } }
    return false;
  }
  return { update, tap, M, T, FEED, feed: () => { FEED.t = 0; }, ready, birth, age, build, get stage() { return crowdStage; }, SEAT, get busy() { return M.step === 'birth' || FEED.t >= 0; } };
}
