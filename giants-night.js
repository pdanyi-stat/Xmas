/* Goodnight in the Hall of Giants: after six a lantern glows by the doors. Every home has a golden moon, and its light goes
   out when she says goodnight, near or far. Where a light went out, fireflies wake up. When all is dark they come together
   over the pool, glow slowly in time with the sleeping giants, and drift up through the glass roof to the stars.
   She may leave at any point: everything stays as it is until she is back, on the same evening.
   Nothing here is saved except the evening of the last finished round. */
export function night(K, zoo, care, homes, I) {
  const { THREE, c, D, V, S, lerp, clamp, TAU, FL, AX, room, day } = K, { camera, player } = c, H = D.hall, PETS = care.PLACES, GOLD = [1, 0.86, 0.45], FLY = [0.82, 1, 0.36], now = { t: 0 }, p1 = V(), p2 = V();

  /* ── Glowing cards, one batch ── 0 a star, 3 a soft glow, 5 the moon */
  const N = 180, geo = new THREE.PlaneGeometry(2, 2), tint = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), cards = new THREE.InstancedMesh(geo, c.glow.material, N), m4 = new THREE.Matrix4(), size = V(); let n = 0;
  geo.setAttribute('tint', tint); cards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage); cards.frustumCulled = false; cards.renderOrder = 22; cards.count = 1; cards.visible = false; room.add(cards);
  function card(kind, p, s, [r, g, b], a) { if (a < 0.004 || n >= N) return; cards.setMatrixAt(n, m4.compose(p, camera.quaternion, size.set(s, s, 1))); tint.setXYZW(n, r * a, g * a, b * a, kind); n++; }

  /* ── Each home: where its moon hangs, where its fireflies live (middle, half width each way) and the shape of its window ── */
  const Y = D.yards, G = D.gray, A = D.apse, AT = {
    ko: q => [V(q.cx, 2.75, H.n + 0.4), V(q.cx, 1.7, H.n - 0.9), [2.1, 0.9, 0.5], Y], gray: () => [V(G.c, 2.75, H.n + 0.4), V(G.c, 1.9, H.n - 0.8), [1, 0.9, 0.4], G],
    gator: () => [V(H.x0 + 0.4, 2.9, AX), V(H.x0 - 0.9, 1.9, AX), [0.5, 0.9, 2.2], { r: A.half, sill: A.sill, spring: A.spring, rise: A.rise }], isle: () => [V(-24.6, 1.9, AX), V(-28.3, 1.6, AX), [3.8, 0.6, 0.8]],
    case: () => [V(H.x1 - 0.3, 2.35, (D.case.z0 + D.case.z1) / 2), V(H.x1 - 0.25, 1.6, (D.case.z0 + D.case.z1) / 2), [0.08, 0.5, 0.7]], tort: () => [V(-24.4, 2.6, H.s + 0.1), V(-26.5, 1.5, H.s + 1.6), [6, 0.8, 1]] };
  const HOME = {}, FLIES = [], PER = 8;
  PETS.forEach((p, i) => {
    const [moon, mid, wide, arch] = AT[p.kind](p.q), h = HOME[p.id] = { moon, k: 0, pane: null, lit: 0 }; moon.y += FL; mid.y += FL;
    if (arch) { const s = new THREE.Shape(), r = arch.r - 0.02; s.moveTo(-r, arch.sill); s.lineTo(r, arch.sill); s.lineTo(r, arch.spring); s.absellipse(0, arch.spring, r, arch.rise, 0, Math.PI, false); const m = h.pane = new THREE.Mesh(new THREE.ShapeGeometry(s, 20), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor })); m.position.set(p.kind === 'gator' ? H.x0 - 0.05 : moon.x, FL, p.kind === 'gator' ? AX : H.n - 0.05); if (p.kind === 'gator') m.rotation.y = Math.PI / 2; m.renderOrder = 19; m.visible = false; room.add(m); }
    for (let j = 0; j < PER; j++) { const u = k => (Math.sin((i * PER + j) * 12.9898 + k * 78.233) * 43758.5453) % 1; FLIES.push({ p, j, at: V(mid.x + u(1) * wide[0], mid.y + u(2) * wide[1], mid.z + u(3) * wide[2]), a: Math.abs(u(4)) * TAU, h: Math.abs(u(5)), s: 0.6 + Math.abs(u(6)) * 0.6, pos: V() }); }
  });

  /* ── The lantern by the doors ── */
  const LAMP = V(H.x1 - 0.2, FL + 1.72, AX - 1.6), brass = (pts, tone) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 20), q = g.attributes.normal, a = new Float32Array(q.count * 3), t = new THREE.Color(tone); for (let i = 0; i < q.count; i++) { const l = 0.72 + 0.34 * q.getY(i) - 0.22 * q.getX(i); a.set([t.r * l, t.g * l, t.b * l], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const metal = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.15, 16), new THREE.MeshBasicMaterial({ fog: false })); K.nightly.push(metal); core.position.copy(LAMP); room.add(core);
  for (const g of [brass([[0.001, -0.13], [0.055, -0.128], [0.088, -0.108], [0.092, -0.086], [0.001, -0.084]], '#b98a42'), brass([[0.096, 0.086], [0.098, 0.1], [0.062, 0.13], [0.028, 0.158], [0.016, 0.182], [0.001, 0.184]], '#b98a42'), new THREE.CylinderGeometry(0.01, 0.01, 0.26, 8).rotateZ(Math.PI / 2).translate(0.07, 0.21, 0), ...[0, 1, 2, 3, 4, 5].map(i => new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6).translate(0.072 * Math.cos(i * 1.047), 0, 0.072 * Math.sin(i * 1.047)))]) { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [0.16, 0.085, 0.03][i % 3]), 3)); const m = new THREE.Mesh(g, metal); m.position.copy(LAMP); room.add(m); }

  /* ── The round ── */
  const ROUND = { on: false, kept: false, night: '', done: {}, want: null, end: -1, still: 0, calm: false }, nightOf = () => new Date(Date.now() - 18e6).toDateString(), here = () => I.away && I.at === 'room', left = () => PETS.filter(p => !ROUND.done[p.id]), bar = () => c.nite(`Goodnight ${PETS.length - left().length} of ${PETS.length}`, stop), free = () => !care.busy && !K.out?.on && !K.visit?.on;
  const names = p => { const l = p.list.map(care.called).filter(Boolean); return l.length === p.list.length ? l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] : p.kind === 'ko' ? 'Komodo dragon' : p.kind === 'tort' ? 'giant tortoises' : p.short; };
  const finished = () => care.ST.x.nite && new Date(care.ST.x.nite - 18e6).toDateString() === nightOf();
  function begin() {
    if (ROUND.on || ROUND.kept || !free()) return; if (care.JOB.load) return c.say('First empty the scoop into the can!'); if (care.JOB.tool) care.put(); if (c.view.on) c.lower();
    Object.assign(ROUND, { on: true, kept: false, night: nightOf(), done: {}, want: null, end: -1, still: 0, calm: true }); I.on = true; I.dusk = 0.62; c.bell(523, 0.12); c.bell(784, 0.1, 2, 0.25); c.watch('Time for goodnight! Tap every golden moon, near or far.', 'moon', 7); bar();
  }
  function rest() { if (!ROUND.on) return; Object.assign(ROUND, { on: false, kept: true, want: null, still: 0 }); c.nite(null); }
  function resume() { ROUND.on = true; ROUND.kept = false; if (!c.evening() || ROUND.night !== nightOf()) return stop(); bar(); if (!left().length) { ROUND.end = Math.min(ROUND.end, -2); return; } c.watch('Everything is just as you left it.', 'moon', 4); }
  function stop(all = false) { if (!ROUND.on) return; ROUND.on = false; ROUND.want = null; I.dusk = null; c.nite(null); ROUND.calm = all === true; if (all === true) I.on = false; else ROUND.done = {}; }
  function goodnight(p) {
    if (!ROUND.on || ROUND.done[p.id]) return; ROUND.done[p.id] = 1; ROUND.still = 0; const m = PETS.length - left().length; I.dusk = 0.62 - 0.06 * m; c.sound('click'); c.bell([262, 294, 330, 392, 440, 523, 587, 659][m - 1], 0.1, 2.2, 0.15);
    const up = p.kind === 'gator' || p.kind === 'isle', who = names(p); c.watch(up ? `Good evening, ${who}! Enjoy the night.` : `Goodnight, ${who}! Sleep well.`, 'moon', 3.8); bar(); if (!left().length) ROUND.end = -4;
  }
  /* The last song: the lullaby already in the game, once through, slowly */
  const SONG = (() => { const q = [['E', .5], ['E', .5], ['G', 1.5], ['E', .5], ['E', 1], ['G', 2], ['E', .5], ['G', .5], ['H', 1], ['B', 1.5], ['A', .5], ['A', 1], ['G', 1], ['D', .5], ['E', .5], ['F', 1], ['D', 1], ['D', .5], ['E', .5], ['F', 2], ['D', .5], ['F', .5], ['B', .5], ['A', .5], ['G', 1], ['B', 1], ['H', 2], ['C', .5], ['C', .5], ['H', 2], ['A', .5], ['F', .5], ['G', 2], ['E', .5], ['C', .5], ['F', 1], ['G', 1], ['A', 1], ['G', 2], ['C', .5], ['C', .5], ['H', 2], ['A', .5], ['F', .5], ['G', 2], ['E', .5], ['C', .5], ['F', 1], ['E', 1], ['D', 1], ['C', 2]], hz = { C: 523.3, D: 587.3, E: 659.3, F: 698.5, G: 784, A: 880, B: 987.8, H: 1046.5 }; let t = 1; return q.map(([k, l]) => { const o = [t, hz[k], 0.9 + l * 0.7]; t += l * 0.72; return o; }); })();
  const BREATH = 5.2, UP = 25, LAST = 37, breath = t => (0.5 - 0.5 * Math.cos(t / BREATH * TAU)) ** 1.3, VIEW = { x: H.x1 - 2.4, z: AX, yaw: Math.PI / 2, pitch: 0.2 };
  function finale(dt) {
    const was = ROUND.end, t = ROUND.end += dt; if (was < -0.6 && t >= -0.6) { c.stroll({ ...VIEW }); c.nite('Look at the fireflies!', stop); I.dusk = 0; } if (t < 0) return;
    for (const [at, f, len] of SONG) if (was < at && t >= at) c.bell(f, 0.06, len); for (let i = 1; i < 5; i++) { const at = BREATH * (i + 0.15); if (was < at && t >= at) c.sound('breath', 0.5); }
    if (was < UP + 4 && t >= UP + 4) c.watch(`Goodnight, Keeper ${c.kid()}.`, 'moon', 8); if (t > LAST) { care.ST.x.nite = Date.now(); care.save(); stop(true); }
  }
  /** Alone each firefly blinks when it likes. In the last song they meet over the pool and glow as one. */
  function flies(dt) {
    const t = ROUND.end, meet = ROUND.on && t > 0;
    for (const [i, f] of FLIES.entries()) {
      const h = HOME[f.p.id]; if (h.lit < 0.01) continue; const w = now.t * 0.35 * f.s + f.a; f.pos.copy(f.at); f.pos.x += 0.35 * Math.sin(w) + 0.12 * Math.sin(w * 2.7); f.pos.y += 0.22 * Math.sin(w * 1.3 + 1) - 0.5 * (1 - h.lit); f.pos.z += 0.25 * Math.cos(w * 0.9);
      let a = (0.15 + 0.85 * Math.max(0, Math.sin(now.t * (0.9 + 0.5 * f.s) + f.a * 3)) ** 2) * h.lit, s = 1;
      if (meet) { const u = S(t - f.h * 3.5, 0.3, 8), ring = i / FLIES.length * TAU * 3 + now.t * 0.1, up = Math.max(0, t - UP - f.h * 3), rise = up * up * 0.09; p2.set(-24.6 + 6.4 * Math.cos(ring) * (0.55 + 0.45 * f.h), FL + 2.5 + 2 * f.h + 0.12 * Math.sin(w * 2), AX + (1.5 + 0.5 * f.h) * Math.sin(ring)); p2.y += rise; p2.z = AX + (p2.z - AX) * (1 - 0.3 * S(rise, 0, 3)); p1.copy(f.pos); f.pos.lerpVectors(p1, p2, u); f.pos.y += 0.5 * Math.sin(Math.PI * u); a = lerp(a, 0.2 + 0.8 * breath(t), S(t, 5, 10)); a = lerp(a, 0.75 + 0.25 * Math.sin(now.t * 2 + f.a * 5), S(rise, 1, 5)) * S(LAST - t, 0, 3); s = lerp(1, 1.5, S(rise, 2, 8)); }
      const d = f.pos.distanceTo(camera.position), z = clamp(0.0155 * d, 0.055, 0.18) * s; card(3, f.pos, z * 2.6, FLY, 0.42 * a); card(3, f.pos, z * 0.75, [1, 1, 0.7], a);
    }
  }
  const moonAt = (p, to) => { to.copy(HOME[p.id].moon); to.y += 0.05 * Math.sin(now.t * 1.5 + p.n); return to; };
  function update(dt) {
    now.t += dt; n = 0; const eve = c.evening() && !finished(), glow = eve || ROUND.on, f = 0.92 + 0.08 * Math.sin(now.t * 7.3) * Math.sin(now.t * 3.1), l = glow ? f : 0; core.material.color.setRGB(0.3 + l * 0.9, 0.28 + l * 0.55, 0.24 + l * 0.12);
    if (!here()) rest(); else if (ROUND.kept && free()) resume(); if (ROUND.calm && !ROUND.on && !ROUND.kept && (I.on || !here())) { ROUND.calm = false; ROUND.done = {}; }
    for (const p of PETS) { const h = HOME[p.id], go = ROUND.done[p.id] ? 1 : 0, wake = go && (ROUND.on || ROUND.kept) ? 1 : 0; h.k += (go - h.k) * (1 - Math.exp(-dt * 1.6)); h.lit += (wake - h.lit) * (1 - Math.exp(-dt * (wake ? 0.9 : 2))); if (h.k < 0.004) h.k = 0; if (h.pane) { h.pane.visible = h.k > 0; if (h.k) { const q = h.k * S(day.value, 0.02, 0.3); h.pane.material.color.setRGB(1 - 0.66 * q, 1 - 0.6 * q, 1 - 0.4 * q); } } }
    if (here()) {
      if (glow) { card(3, p1.copy(LAMP).add(p2.set(-0.07, 0, 0)), 0.46, [1, 0.66, 0.28], 0.42 * f); if (!ROUND.on) card(5, p1.copy(LAMP).add(p2.set(0, 0.42 + 0.02 * Math.sin(now.t * 1.6), 0)), 0.12, GOLD, 0.9); }
      if (ROUND.on) { for (const p of left()) { const s = clamp(0.05 * moonAt(p, p1).distanceTo(camera.position), 0.16, 0.6); card(3, p1, s * 2.1, GOLD, 0.3); card(5, p1, s, GOLD, 1); }
        if (ROUND.want && !c.gliding()) { const { p, at } = ROUND.want; ROUND.want = null; if (Math.hypot(player.x - at.x, player.z - at.z) < 0.9) goodnight(p); }
        if (!left().length) finale(dt); else if (!c.gliding() && (ROUND.still += dt) > 16) { ROUND.still = 0; c.watch(`Still to go: ${names(left()[0])}. Look for the golden moon.`, 'moon', 6); } }
      flies(dt);
    }
    cards.visible = n > 0; cards.count = Math.max(1, n); if (n) { cards.instanceMatrix.needsUpdate = true; tint.needsUpdate = true; }
  }

  /* ── Taps ── its moon works from any distance; the home itself leads her there first */
  const moonHit = r => { let best = null, low = 1; for (const p of left()) { const d = moonAt(p, p1).distanceTo(r.origin), q = Math.sqrt(r.distanceSqToPoint(p1)) / clamp(0.075 * d, 0.24, 0.95); if (q < low) { low = q; best = p; } } return best; };
  const homeOf = h => PETS.map(p => { const q = homes.standFor(p.list[0]), wide = { ko: 1.7, tort: 9, gator: 1.7, isle: 5 }[p.kind] || 0.8; return [Math.hypot(Math.max(0, Math.abs(h.x - (p.kind === 'tort' || p.kind === 'isle' ? -27 : p.q.stand.x)) - wide), h.z - q.z) + 3 * (1 - Math.cos(h.yaw - q.yaw)), p]; }).sort((a, b) => a[0] - b[0])[0][1];
  function tap(r) {
    if (care.JOB.tool || care.busy || c.view.on) return false;
    if (!ROUND.on) { if (Math.sqrt(r.distanceSqToPoint(LAMP)) > Math.max(0.24, 0.035 * LAMP.distanceTo(r.origin))) return false; if (!c.evening()) { c.say('This lantern lights up at six o’clock, to say goodnight.'); return true; } if (Math.hypot(player.x - LAMP.x, player.z - LAMP.z) > 3) c.stroll({ x: LAMP.x - 1.5, z: AX - 0.9, yaw: -Math.PI / 2, pitch: -0.05 }, begin); else begin(); return true; }
    const far = moonHit(r); if (far) { ROUND.want = null; goodnight(far); return true; }
    const A = zoo.touched(r); if (player.z > H.s + 0.3) { if (A?.den.kind === 'tort' && !ROUND.done[A.den.id]) { goodnight(A.den); return true; } return false; }
    const h = A ? homes.standFor(A) : homes.homeAt(r); if (!h) return false; const p = A ? A.den : homeOf(h); if (ROUND.done[p.id]) return false;
    if (Math.hypot(player.x - h.x, player.z - h.z) > 1.2) { ROUND.want = { p, at: h }; c.stroll(h); } else goodnight(p); return true;
  }
  return { update, tap, begin, stop, rest, goodnight, moonAt, ROUND, HOME, FLIES, LAMP, sleeps: A => !!ROUND.done[A.den?.id], get on() { return ROUND.on; }, get kept() { return ROUND.kept; }, get calm() { return ROUND.calm; }, get count() { return n; } };
}
