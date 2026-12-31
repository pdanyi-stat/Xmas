/* ════════════════════════════════════════════════════════════════════
   THE IGUANA, THE PIG-NOSED TURTLE AND THE SOFTSHELLS AT THE VET
   The very animals from the big window and the pond, each in a tray of its own, and what is inside
   them for the scanners. The solid bodies follow the same measures as the animals she sees;
   drawn by hand from anatomy, no real scan is copied. Lengths inside: centimetres, x to its left, y up.
   ════════════════════════════════════════════════════════════════════ */
export function newcomers(THREE, A, c, folk) {
  const { V, tube, ball, spine, foot, mirror, Body, skull } = A, { clamp, lerp, smoothstep: S } = THREE.MathUtils, UP = V(0, 1, 0), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
  let lying = null, now = null;      // the one on the table
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), turn = (x = 0, y = 0, z = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  /** The painter of the big window's two guests, on a stage of its own: nothing here is in the amphibian room. */
  function painter() { const F = folk(); return c.amph().guestsOf({ room: new THREE.Group(), FL: 0, ZS: 0, F, day: { value: 1 }, time: { value: 0 }, night: () => !!now?.asleep, parts: {}, kinds: {}, add() {}, rnd: F.rnd }); }
  /** What all three can do. o.pose(dt, s) puts the body where it belongs. */
  function being(o) {
    const s = { t: 0, quiet: 0, act: null, yaw: 0, nod: 0, to: 0, dip: 0, next: 2, blink: 3, shut: 0, lean: 0, goal: 0, dry: false }, G = o.G, lamp = V(0, 0, 0);
    const api = { G, a: null, get asleep() { return s.quiet > 0.9; }, act() { if (s.quiet > 0.9) return; s.act = 0; }, nap(k) { s.quiet = k; }, shut() {}, at(p) { const u = o.mesh?.material.userData.u; if (u?.uLamp) u.uLamp.value.copy(lamp.set(p.x + 0.25, p.y + 1.6, p.z + 0.5)); }, lean(v, dry = s.dry) { s.goal = v; s.dry = dry; }, get tilt() { return s.lean; }, ...o.api,
      step(dt) {
        s.t += dt; if ((s.next -= dt) < 0) { s.next = 3 + Math.random() * 6; s.to = (Math.random() - 0.5) * 0.6; } if ((s.blink -= dt) < 0) { s.blink = 3 + Math.random() * 6; } let nod = 0; if (s.act !== null) { s.act += dt; nod = 0.16 * Math.sin(s.act * 8) * Math.max(0, 1 - s.act / 2.2); if (s.act > 2.2) s.act = null; }
        const still = s.quiet > 0.9, e = 1 - Math.exp(-dt * 3); s.yaw += ((still ? 0 : s.to) - s.yaw) * e; s.nod += ((still ? 0 : nod) - s.nod) * (1 - Math.exp(-dt * 14)); s.shut += ((still ? 1 : s.blink < 0.2 ? 1 : 0) - s.shut) * (1 - Math.exp(-dt * (still ? 3 : 26))); s.lean += (s.goal - s.lean) * (1 - Math.exp(-dt * 1.6)); o.pose(dt, s);
      } }; now = api; return api;
  }

  /* ── The Jamaican iguana ─────────────────────────────────────────── */
  const WAY = [[-0.05, 0.27], [-0.05, 0.1], [-0.05, -0.06], [-0.025, -0.19], [0.06, -0.262], [0.155, -0.225], [0.195, -0.11], [0.195, 0.04], [0.17, 0.2]], IS = 0.8;
  function iguana() {
    const W = painter(), I = W.iguana(), { iu, id, JOINTS, LONG } = W.form; I.scale = IS; I.mesh.removeFromParent(); const G = new THREE.Group(); G.add(I.mesh); I.mesh.material.userData.u.uLamp.value = V(0, 2, 0);
    const way = new THREE.CatmullRomCurve3(WAY.map(q => V(q[0], 0, q[1])), false, 'centripetal'), len = way.getLength(), at = s => { const p = way.getPointAt(clamp(s * IS / len, 0, 1)); return p.setY(id(Math.max(0.02, s)) * IS * (s < 0.45 ? 0.96 : 1) + 0.034 * (1 - S(s, 0.02, 0.2)) + 0.001); };
    I.P = JOINTS.map(at); I.dir = JOINTS.map(j => at(Math.max(0, j - 0.03)).sub(at(j + 0.03)).normalize()); I.look = 1e9; I.spot = 0;
    for (const L of I.legs) { const p = at(L.L.s), f = at(L.L.s - 0.03).sub(at(L.L.s + 0.03)).setY(0).normalize(), r = V(0, 0, 0).crossVectors(UP, f).multiplyScalar(L.o), reach = (L.L.up + L.L.low) * IS, [a, b] = L.L.f ? [0.5, 0.5] : [0.5, L.o > 0 ? 0.3 : -0.1]; L.hang = 0; L.foot.copy(p).addScaledVector(r, L.x0 * IS + reach * a).addScaledVector(f, reach * b).setY(L.L.r[2] * IS * 0.75); L.way = f.clone().addScaledVector(r, L.L.f ? 0.55 : 0.8).normalize(); }
    const bone = (n, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(I.bones[n].matrix), eyes = () => [1, -1].map(o => bone(I.sB[0], o * 0.0218 * 1, 0.0125, -0.0455 + JOINTS[0])), api = being({ G, mesh: I.mesh, pose(dt, s) { I.ty = s.yaw * 0.9; I.tp = s.nod; I.yaw = I.ty; I.pitch = I.tp; I.blink = 0; I.next = 9; I.shut = s.shut; W.poseIguana(dt); },
      api: { I, W, at1: at, iu, B: { mesh: I.mesh, size: 0.5 }, get eyes() { return eyes(); }, get nose() { return I.dir[0].clone().setY(0).normalize(); }, mouth: out => G.localToWorld(out.copy(bone(I.sB[0], 0, -0.004, 0.045))), arm() { const L = I.legs.find(L => L.L.f && L.o < 0), M = I.bones; return { knee: V(0, 0, 0).setFromMatrixPosition(M[L.b[1]].matrix), foot: V(0, 0, 0).setFromMatrixPosition(M[L.b[2]].matrix) }; } } });
    api.step(0.01); return api;
  }
  /** Inside the iguana: worked out from where every joint lies now. eggs: how many are on the way. */
  /** One that only lies there to be pictured, for the scan wall: it never takes the place of the animal on the table. */
  function apart() { const was = now, one = iguana(); now = was; return one; }
  function iguanaBody({ eggs = 0 } = {}) {
    const B = new Body(), pin = B.pins, { I, W, at1 } = now?.at1 ? now : lying ||= apart(), { iw, iu, id, LONG } = W.form, k = 100 * IS, on = (s, a = 0, b = 0) => { const p = at1(s), f = at1(Math.max(0, s - 0.02)).sub(at1(s + 0.02)).normalize(), x = V(0, 0, 0).crossVectors(UP, f).normalize(), y = V(0, 0, 0).crossVectors(f, x); return p.addScaledVector(x, a * iw(s) * IS).addScaledVector(y, (b > 0 ? b * iu(s) : b * id(s)) * IS).multiplyScalar(100); }, line = (s0, s1, n, a, b) => Array.from({ length: n + 1 }, (_, i) => on(lerp(s0, s1, i / n), a, b));
    B.add(tube(line(0.002, LONG - 0.01, 110, 0, 0.02), t => Math.max(0.12, iw(lerp(0.002, LONG - 0.01, t)) * k), 190, 22, 0.9), 'flesh');
    // Backbone from neck to tail tip, ribs, breastbone
    spine(B, line(0.1, 0.4, 24, 0, 0.42), 25, 0.27, { wing: 1.6, crest: 1.5 }); spine(B, line(0.4, LONG - 0.03, 60, 0, 0.12), 50, 0.23, { wing: 1.9, crest: 1.2, slim: t => 1 - 0.8 * t });
    for (let i = 0; i < 16; i++) { const s = lerp(0.18, 0.36, i / 15), q = 0.7 + 0.3 * Math.sin(Math.PI * i / 15), low = i < 7 ? -0.82 : -0.35 - 0.3 * (1 - (i - 7) / 9); mirror(o => B.bone([on(s, o * 0.1, 0.42), on(s + 0.004, o * 0.55 * q, 0.55), on(s + 0.012, o * 0.86 * q, 0.1), on(s + 0.02, o * 0.7 * q, low)], t => 0.115 * (1 - 0.45 * t), { seg: 10, rad: 6, wall: 1 })); }
    B.bone([on(0.185, 0, -0.82), on(0.215, 0, -0.9), on(0.25, 0, -0.84)], 0.3, { seg: 8, rad: 7, flat: 0.4 }); mirror(o => B.bone([on(0.175, o * 0.62, -0.1), on(0.17, o * 0.4, -0.6), on(0.182, 0, -0.82)], 0.16, { seg: 9, rad: 7, wall: 1 }));
    // Head: long and high, with a row of small teeth and a big throat fan of soft skin
    { const a = on(0.125, 0, 0.1), d = on(0.004, 0, 0.05).sub(a), L = d.length(), z = d.normalize(), x = V(0, 0, 0).crossVectors(UP, z).normalize(), y = V(0, 0, 0).crossVectors(z, x), M = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a), b = new Body(); skull(b, 0, 0.1, 0.12 * L, L * 0.84, { w: 0.33, tall: 0.33, beak: 0.2, orbit: 0.42, eye: 0.17 }); for (const q of b.list) { q.g.applyMatrix4(M); B.list.push(q); } pin.head = V(0, 0.1, L * 0.5).applyMatrix4(M).toArray(); }
    // Legs, joint by joint as she lies
    const pos = n => V(0, 0, 0).setFromMatrixPosition(I.bones[n].matrix).multiplyScalar(100); for (const L of I.legs) {
      const [H, K, F] = L.b.map(pos), r = L.L.r.map(v => v * k), f = L.L.f, d = L.way.clone(), ends = q => t => q * (1 + 0.8 * Math.pow(Math.abs(2 * t - 1), 3)), sd = V(0, 0, 0).crossVectors(F.clone().sub(K), UP).normalize(); B.bone([H, H.clone().lerp(K, 0.5).add(V(0, 0.12, 0)), K], ends(f ? 0.24 : 0.31), { seg: 14, rad: 9 }); mirror(o => B.bone([K.clone().addScaledVector(sd, o * 0.16), K.clone().lerp(F, 0.5).addScaledVector(sd, o * 0.3), F.clone().addScaledVector(sd, o * 0.17)], ends(o > 0 ? 0.17 : 0.12), { seg: 12, rad: 8 })); foot(B, F.toArray(), d.toArray(), 5, (f ? 2.5 : 3.6), 0.13, { spread: 0.3, down: -0.03 });
      B.add(tube([H.clone().lerp(K, -0.12), H.clone().lerp(K, 0.6), K, K.clone().lerp(F, 0.6), F, F.clone().addScaledVector(d, L.L.foot * k * 0.8)], t => t < 0.45 ? lerp(r[0] * 1.15, r[1], t / 0.45) : lerp(r[1], r[2] * 0.85, (t - 0.45) / 0.55), 24, 12), 'flesh');
      const s = L.L.s; if (f) B.bone([H, on(s + 0.004, L.o * 0.6, 0.5), on(s + 0.01, L.o * 0.4, 0.8)], t => 0.2 + 0.2 * t, { seg: 8, rad: 9, flat: 0.45 }); else { B.bone([H, on(s + 0.01, L.o * 0.4, 0.3), on(s + 0.026, L.o * 0.24, 0.5)], 0.22, { seg: 8, rad: 8 }); B.bone([H, on(s - 0.012, L.o * 0.4, -0.6), on(s - 0.022, L.o * 0.05, -0.75)], 0.18, { seg: 8, rad: 8, flat: 0.6 }); B.bone([H, on(s + 0.016, L.o * 0.4, -0.6), on(s + 0.03, L.o * 0.05, -0.7)], 0.18, { seg: 8, rad: 8, flat: 0.6 }); }
    }
    pin.view = [...on(0.23).toArray(), 21];      // the X-ray shows her from the nose to the hips
    // Soft parts
    pin.heart = on(0.2, 0, -0.4).toArray(); B.add(ball(...pin.heart, 0.85, 0.75, 1.05), 'heart', { part: 1 }); mirror(o => B.add(tube([on(0.19, o * 0.35, 0.2), on(0.23, o * 0.45, 0.3), on(0.275, o * 0.4, 0.35)], t => 0.4 + 1.0 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05, 0, 1)), 16, 12), 'lung')); B.add(ball(...on(0.245, 0.1, -0.35).toArray(), 2.7, 1.2, 1.9), 'liver'); pin.belly = on(0.315, 0, -0.1).toArray();
    if (!eggs) for (let i = 0; i < 8; i++) B.add(ball(...on(0.275 + 0.013 * i, i % 2 ? 0.35 : -0.35, -0.3 + 0.2 * (i % 3)).toArray(), 1.4, 1.2, 1.3, { n: 12, m: 8 }), 'gut'); else {
      const at = []; for (let i = 0; i < eggs; i++) { const row = Math.floor(i / 3), col = i % 3 - 1, p = on(0.268 + 0.03 * row + 0.008 * Math.sin(i * 5), col * 0.52 + 0.08 * Math.sin(i * 3.1), -0.24 + 0.2 * Math.cos(i * 2.3)), g = q => ball(0, 0, 0, 1.12 * q, 1.0 * q, 1.62 * q, { n: 22, m: 15, turn: [0.1 * Math.sin(i * 7), 0.35 * Math.sin(i * 4.7), 0] }).translate(p.x, p.y, p.z); B.add(g(1), null, { kind: 0, w: [3.0, -0.3, 0.9, 0.6] }); B.add(g(0.9), null, { kind: 0, w: [-2.4, 0.5, -1, -0.5] }); at.push(p.toArray()); } pin.spots = at; pin.hurt = at[eggs >> 1]; }
    return Object.assign(B, { k: 1 });
  }

  /* ── Two that live in the water ──────────────────────────────────── */
  const PS = 0.42, SS = 0.23;
  /** The pig-nosed turtle: it paddles slowly, even in a tray. */
  function pig() {
    const W = painter(), t = W.turtle(); t.mesh.removeFromParent(); const G = new THREE.Group(); G.add(t.mesh); const u = t.mesh.material.userData.u; u.uIn.value = 0; const M = new THREE.Matrix4(), H = new THREE.Matrix4(), set = (n, m) => t.bones[n].matrix.copy(m);
    const api = being({ G, mesh: t.mesh, pose(dt, s) {
      const amp = s.quiet > 0.9 ? 0 : s.act !== null ? 1 : 0.35, w = s.t * (s.act !== null ? 5 : 1.7); M.copy(T(0, (s.dry ? 0.027 : 0.047) + 0.02 * Math.abs(s.lean), -0.035)).multiply(turn(0, 0, s.lean)).multiply(M1.makeScale(PS, PS, PS)); set(t.shell, M);
      H.copy(M).multiply(M1.makeTranslation(0, 0.012, 0.16)); const y = s.yaw, x = -0.1 + s.nod; H.multiply(turn(x * 0.3, y * 0.4)); set(t.nk[0], H); H.multiply(M1.makeTranslation(0, 0, 0.065)).multiply(turn(x * 0.4, y * 0.6)); set(t.nk[1], H); H.multiply(M1.makeTranslation(0, 0, 0.06)).multiply(turn(x * 0.4, y * 0.5)); set(t.nk[2], H);
      t.lids.forEach((b, i) => { const e = t.hold[i].elements; M1.copy(H).multiply(M2.makeTranslation(e[12], e[13] - 0.012, e[14] - 0.285)).multiply(turn(0, 0, (i ? 1 : -1) * -1.25 * (-0.16 + 1.16 * s.shut))); t.bones[b].matrix.copy(M1); });
      for (const f of t.fins) { const ph = w + (f.front ? 0 : f.o * 1.57), up = (f.front ? 0.07 : 0.04) * Math.sin(ph) * amp - 0.05, back = (f.front ? 0.62 : 0.7) + 0.16 * Math.sin(ph - 1.3) * amp, q = new THREE.Matrix4().copy(M).multiply(T(f.at.x, f.at.y, f.at.z)).multiply(turn(0, f.o * back, f.o * up)); let last = V(0, 0, 0); f.b.forEach((b, j) => { const u2 = [0, 0.36, 0.7][j], p = V(f.o * f.len * u2, 0, f.sweep * u2 * u2), d = p.clone().sub(last); last = p; q.multiply(T(d.x, d.y, d.z)); if (j) q.multiply(turn(0, f.o * (f.front ? 0.14 : 0.1) * (1 + Math.sin(ph - j) * amp), f.o * up * 0.6)); t.bones[b].matrix.copy(q); }); }
    }, api: { t, B: { mesh: t.mesh, size: PS }, get nose() { return V(0, 0, 1); }, get eyes() { return [1, -1].map(o => V(o * 0.0365, 0.0135, 0.067).applyMatrix4(t.bones[t.nk[2]].matrix)); }, mouth: out => G.localToWorld(out.set(0, -0.013, 0.112).applyMatrix4(t.bones[t.nk[2]].matrix)) } });
    api.step(0.01); return api;
  }
  /** A softshell from the pond in the hall. */
  function soft() {
    const { G: g, t, fit } = c.guest('island', {}), G = new THREE.Group(); g.scale.setScalar(SS); G.add(g);
    const api = being({ G, pose(dt, s) { const amp = s.quiet > 0.9 ? 0 : s.act !== null ? 1 : 0.3; g.position.set(0, (s.dry ? 0.002 : 0.014) + 0.026 * Math.abs(s.lean), -0.035); g.rotation.set(0, 0, s.lean); t.head.position.z = 0.3 + 0.02 * Math.sin(s.t * 0.7) * amp; t.head.rotation.set(-0.1 + s.nod, s.yaw * 0.7, 0); t.feet.forEach((f, i) => { f.rotation.y = f.userData.rest + f.userData.q * 0.22 * amp * Math.sin(s.t * (s.act !== null ? 6 : 1.4) + i * 1.6); }); fit(); g.updateMatrixWorld(true); },
      api: { t, B: { mesh: g.children[0], size: SS }, get nose() { return V(0, 0, 1); }, get eyes() { return null; }, mouth: out => t.head.localToWorld(out.set(0, 0.045, 0.52)) } });
    api.step(0.01); return api;
  }
  /** Inside a swimming turtle. o.lung: one lung is gray and heavy; o.eggs: round eggs on the way. kind: 'pig' or 'soft'. */
  function swimmer(kind, { lung = 0, eggs = 0 } = {}) {
    const p = kind === 'pig', B = A.turtle({ form: p ? { a: 10.4, b: 8.5, h: 7.4, r: 2.3, back: 0.06 } : { a: 11.2, b: 9.3, h: 5.4, r: 1.5, flare: 0.1, back: 0.04 }, neck: p ? 0.75 : 1, well: true, lung, hinge: null, ...(p ? { bare: true, claws: 2, toes: [3, 3, 4, 4, 4] } : { bare: true, soft: true, claws: 3, toes: [3, 4, 4, 6, 5] }), swim: p ? 2.1 : 1.35 }), F = B.form, pin = B.pins;
    if (lung) { const [x, y, z] = pin.lung; B.add(ball(x, y - (p ? 0.4 : 0.15), z - 0.2, F.b * 0.34, F.h * 0.3, F.a * 0.5, { n: 26, m: 18, f: v => { v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 1.7 + 1) * Math.cos(v.z * 1.3)); } }), null, { kind: 1, w: [0.62, 0.8, -0.4, 0] }); for (const [a, b, r] of [[0, 0, 1], [0.5, -1.9, 0.8], [-0.4, 1.8, 0.75], [0.7, 0.9, 0.7]]) B.add(ball(x + a, y - (p ? 0.4 : 0.15), z + b, 1.5 * r, p ? 1.25 : 0.75, 1.7 * r, { n: 18, m: 13, f: v => { v.multiplyScalar(1 + 0.08 * Math.sin(v.x * 2 + a * 9) * Math.cos(v.z * 2.3)); } }), null, { kind: 1, w: [0.16, 0.2, -0.2, 0] }); pin.hurt = pin.lung; pin.spots = [[x, y, z], [x, y, z - 2], [x, y, z + 2]]; }
    if (eggs) { const at = []; for (let i = 0; i < eggs; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / eggs), q = [F.b * 0.56 * r * Math.cos(a), F.r + 0.25 + 0.75 * (i % 2), -F.a * 0.18 + F.a * 0.36 * r * Math.sin(a)]; B.add(ball(...q, 0.98, 0.98, 0.98, { n: 20, m: 14 }), null, { kind: 0, w: [3, -0.3, 0.9, 0.6] }); B.add(ball(...q, 0.86, 0.86, 0.86, { n: 18, m: 12 }), null, { kind: 0, w: [-2.6, 0.5, -1, -0.5] }); at.push(q); } pin.spots = at; pin.hurt = at[eggs >> 1]; }
    return B;
  }
  return { iguana, iguanaBody, pig, soft, swimmer, ready: () => !!c.amph?.()?.guestsOf };
}
