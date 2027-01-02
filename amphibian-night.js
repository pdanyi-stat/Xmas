/* After dark in the amphibian room: the frogs call and she finds who it was, the hellbender hunts, and in the evening
   everybody is told goodnight, or good evening. All the light in it is one batch of small glowing cards.
   Nothing here is saved except one line when a goodnight round is finished. */
export function night(k, K) {
  const { THREE, c, room, FL, L, I, ZS, ZN, ZC, A: SA, B: SB, H, WET, BED, homeAt, dark, nightly } = k, { clamp, smoothstep: S, lerp } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { camera, player } = c, R = Math.random, TAU = 6.28319;
  const place = id => K.PLACES.find(p => p.id === id), world = K.world, now = { t: 0 };

  /* ── Glowing cards ── kinds: 0 a star, 1 a line, 2 a ring, 3 a soft glow, 5 the moon, 7 a music note */
  const N = 110, geo = new THREE.PlaneGeometry(2, 2), tint = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), cards = new THREE.InstancedMesh(geo, c.glow.material, N), m4 = new THREE.Matrix4(), size = V(); let n = 0;
  geo.setAttribute('tint', tint); cards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage); cards.frustumCulled = false; cards.renderOrder = 22; cards.count = 1; cards.visible = false; room.add(cards);
  function card(kind, p, turn, w, h, [r, g, b], a) { if (a < 0.004 || n >= N) return; cards.setMatrixAt(n, m4.compose(p, turn, size.set(w, h, 1))); tint.setXYZW(n, r * a, g * a, b * a, kind); n++; }
  const GOLD = [1, 0.86, 0.45], MINT = [0.5, 1, 0.72], BLUE = [0.55, 0.75, 1], p1 = V(), p2 = V(), p3 = V(), ax = V(), ay = V(), az = V(), qt = new THREE.Quaternion();

  /* ── Voices ── worked out once, a little sound for each kind; louder nearby, and from the side where it sits */
  const VOICES = {
    'am-green': [2.4, t => 0.2 * S(t, 0, 0.5) * S(2.4 - t, 0, 0.3) * Math.max(0, Math.sin(TAU * 21 * t)) ** 1.5 * Math.sin(TAU * (1330 * t + 22 * t * t))],                                   // a long, even trill
    'am-chicken': [1.5, t => { const u = t % 0.8; return u < 0.24 ? 0.4 * Math.sin(Math.PI * u / 0.24) * Math.sin(TAU * (380 * u + 1150 * u * u)) : 0; }],                                   // two loud whoops
    'am-marsupial': [1.1, t => { const f = Math.sin(TAU * 950 * t) + 0.5 * Math.sin(TAU * 1900 * t); if (t < 0.4) return 0.15 * Math.sin(Math.PI * t / 0.4) * f * Math.max(0, Math.sin(TAU * 44 * t)); const u = (t - 0.52) % 0.2; return t > 0.52 && u < 0.05 ? 0.17 * Math.sin(Math.PI * u / 0.05) * f : 0; }],   // a rattle, then clucks
    'am-leaf': [0.95, t => { const u = t % 0.5; return u < 0.17 ? 0.25 * Math.sin(Math.PI * u / 0.17) * (Math.sin(TAU * (520 * u - 420 * u * u)) + 0.4 * Math.sin(TAU * 2 * (520 * u - 420 * u * u))) : 0; }],   // soft and low
    'am-crested': [1.5, t => { const u = t % 0.75; return u < 0.55 ? 0.2 * Math.sin(Math.PI * u / 0.55) * (0.35 + 0.65 * Math.max(0, Math.sin(TAU * 32 * u))) * (Math.sin(TAU * 290 * u) + 0.6 * Math.sin(TAU * 580 * u) + 0.25 * Math.sin(TAU * 870 * u)) : 0; }],   // a creaky groan
  }, made = {};
  function voice(p, loud = 1) {
    for (const A of p.list) if (!A.act && !A.hold) { L.start(A, 'call'); break; } const s = c.audio(); if (!s) return; const x = s.ctx, b = made[p.id] ||= (() => { const [len, f] = VOICES[p.id], q = x.createBuffer(1, len * 24000 | 0, 24000), d = q.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / 24000); return q; })();
    world(p, p1.set(0, 0.5, -0.6), p2); const dx = p2.x - player.x, dz = p2.z - player.z, d = Math.hypot(dx, dz) || 1, src = x.createBufferSource(), g = x.createGain(), pan = x.createStereoPanner?.(); src.buffer = b; src.playbackRate.value = 0.97 + 0.06 * R(); g.gain.value = loud * clamp(3.4 / (d + 1.2), 0.3, 1.1); src.connect(g); if (pan) { pan.pan.value = clamp((dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / d, -0.85, 0.85); g.connect(pan).connect(s.out); } else g.connect(s.out); src.start();
  }

  /* ── The frog of stars ── on the glass of the skylight, for someone who looks up from the side of the doors */
  const PIC = c.glow.frog, SKY = { mid: V(0, FL + H + 0.3, ZC), size: 1.75, turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0))), view: () => ({ x: 0, z: ZC + SB + 1.35, yaw: 0, pitch: 0.86 }), lit: [], join: null };
  const onSky = (i, to) => { const [x, y] = PIC.at[i], [a, b] = SKY.join > PIC.join.length * 0.2 + 1 ? PIC.live(x, y, now.t) : [0, 0]; return to.set((x + a) * SKY.size, SKY.mid.y, ZC + (y + b) * SKY.size); };
  function drawSky(dt) {
    if (!SKY.lit.length) return; if (!dark() && I.dusk === null) { for (let i = 0; i < SKY.lit.length; i++) if (SKY.lit[i] !== undefined) SKY.lit[i] -= dt * 2.2; if (SKY.lit.every(v => !(v > 0))) { SKY.lit = []; SKY.join = null; return; } } const fade = i => clamp(SKY.lit[i] ?? 0, 0, 1);
    for (let i = 0; i < PIC.at.length; i++) { if (SKY.lit[i] === undefined) continue; if (dark() || I.dusk !== null) SKY.lit[i] = Math.min(1, SKY.lit[i] + dt * 1.4); const a = fade(i), tw = 0.86 + 0.14 * Math.sin(now.t * 1.7 + i * 2.1); onSky(i, p1); card(3, p1, SKY.turn, 0.42 * a, 0.42 * a, BLUE, 0.3 * a * tw); card(0, p1, SKY.turn, 0.17 * (1.6 - 0.6 * a), 0.17 * (1.6 - 0.6 * a), GOLD, a * tw); }
    if (SKY.join === null || (SKY.join += dt) < 0) return; PIC.join.forEach(([a, b], i) => { const e = clamp((SKY.join - i * 0.2) / 0.35, 0, 1); if (e <= 0) return; onSky(a, p1); onSky(b, p2); p2.lerpVectors(p1, p2, e); p3.addVectors(p1, p2).multiplyScalar(0.5); ax.subVectors(p2, p1); const l = ax.length(); if (l < 0.02) return; ax.divideScalar(l); az.set(0, -1, 0); ay.crossVectors(az, ax); qt.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); card(1, p3, qt, l / 2, 0.035, BLUE, 0.8 * fade(a) * fade(b)); });
  }

  /* ── Who is calling? ── one after another they call in the dark; she taps the home it comes from */
  const G = { on: false, done: false, left: [], p: null, t: 0, calls: 0, wait: 5, rings: [], notes: [], choir: -1 };
  function ring(p, k2 = 1) { G.rings.push({ p, t: 0, k: k2 }); if (G.rings.length > 14) G.rings.shift(); }
  function nextCaller() { G.p = G.left.shift(); G.t = 1.2; G.calls = 0; if (!G.p) { G.on = false; G.done = true; G.choir = 0; for (let i = 0; i < PIC.at.length; i++) SKY.lit[i] ??= -0.12 * i; SKY.join = -1.5; c.watch('The whole frog choir sings for you. Look up!', 'dark', 6); if (!K.busy) c.stroll(SKY.view()); } }
  function found(p) {
    G.p = null; G.t = -2.6; voice(p); for (let i = 0; i < 3; i++) setTimeout(() => ring(p, 1.4), i * 180); const seat = 4 - G.left.length; for (let i = 0; i < 4; i++) G.notes.push({ p: world(p, p1.set(-0.5 + i * 0.35, 1.0 + 0.2 * (i % 2), 0.15), V()), t: -i * 0.16, seat, last: i === 3 }); c.chime([523, 659, 784].map(f => f * (1 + 0.06 * seat))); c.watch(`You found ${p.list.length > 1 || K.called(p.list[0]) ? (K.theirs(p) === K.called(p.list[0]) ? K.theirs(p) : 'the ' + K.plural(p)) : 'the ' + K.short(p)}!`, 'check', 3); c.did?.('caller ' + p.id);
  }
  function callers(dt, free) {
    if (G.choir >= 0) { const was = G.choir; G.choir += dt; [['am-green', 0.4, 3.6], ['am-leaf', 1.4, 2], ['am-chicken', 2.3, 4], ['am-crested', 3.1, 3], ['am-marsupial', 2.8, 2.6]].forEach(([id, a, gap]) => { if (Math.floor((G.choir - a) / gap) !== Math.floor((was - a) / gap) && G.choir > a) { voice(place(id), 0.55); ring(place(id), 0.7); } }); if (G.choir > 16) G.choir = -1; }
    if (!dark()) { G.on = false; G.done = false; G.p = null; G.wait = 5; G.choir = -1; return; } if (G.done || ROUND.on) return;
    if (!G.on) { if (!free || HUNT.busy) return; if ((G.wait -= dt) > 0) return; G.on = true; G.left = Object.keys(VOICES).map(q => [R(), place(q)]).sort((a, b) => a[0] - b[0]).map(q => q[1]); c.watch('Listen! Somebody is calling in the dark. Tap who it is!', 'dark', 6); nextCaller(); return; }
    if (!G.p) { if ((G.t += dt) >= 0) nextCaller(); return; } if (!free) return; if ((G.t -= dt) < 0) { G.t = 3.7; G.calls++; voice(G.p); for (let i = 0; i < 3; i++) G.rings.push({ p: G.p, t: -0.22 * i, k: clamp(0.35 + 0.22 * G.calls, 0, 1.3) }); }
  }
  function drawCalls(dt) {
    for (const r of G.rings) { r.t += dt; if (r.t < 0 || r.t > 1.7) continue; const u = r.t / 1.7, a = r.k * 0.75 * (1 - u) * S(u, 0, 0.12); world(r.p, p1.set(0, 1.0, 0.07), p2); const far = S(p2.distanceTo(camera.position), 1.9, 3); if (far > 0) { qt.setFromRotationMatrix(r.p.M); card(2, p2, qt, 0.25 + 1.35 * u, 0.25 + 1.1 * u, MINT, a * far); } if (far < 1) { const A = r.p.list[0], s = A.size * (0.5 + 2.1 * u); world(r.p, p1.copy(A.pos).setY(A.pos.y + 0.3 * A.size), p2); card(2, p2, camera.quaternion, s, s, MINT, a * 0.3 * (1 - far)); } } G.rings = G.rings.filter(r => r.t < 1.7);
    for (const q of G.notes) { q.t += dt; if (q.t < 0) continue; const u = S(q.t / 2.3, 0, 1), end = onSky(q.seat % PIC.at.length, p2); p3.copy(q.p).lerp(end, u); p3.y += 0.5 * Math.sin(Math.PI * u); p3.x += 0.18 * Math.sin(q.t * 5 + q.p.x) * (1 - u); card(7, p3, camera.quaternion, 0.13, 0.13, MINT, 1 - S(u, 0.8, 1)); card(3, p3, camera.quaternion, 0.24, 0.24, MINT, 0.35 * (1 - S(u, 0.8, 1))); if (q.t > 2.3 && q.last) { SKY.lit[q.seat] ??= 0; c.bell(784, 0.08, 2); } } G.notes = G.notes.filter(q => q.t < 2.4);
  }

  /* ── The hellbender's night hunt ── three bits of crayfish lie in the stream; a tap on the water shows it the way */
  const HUNT = { bits: [], on: false, done: false, t: 0, busy: false, told: false }, SEATS = [[-1.3, 0.45], [1.45, 0.62], [0.95, -0.85], [-0.85, -0.95], [-0.8, 1.05]], hb = () => place('am-ozark').list[0];
  /* Each bit is a crayfish tail in two halves that lie together until she bites: m is the thick half, tail the fan half.
     Both are small enough to go into her flat head whole, so nothing has to shrink or vanish outside the mouth. */
  const CS = 1.3, JOIN = V(0, -0.0105 * CS, 0.0235 * CS), CURL = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.764), BITE = { b: null, t: 0, k: 0 }, MEAL = { type: 'eat', t: 0, nod: 0, look: 0, gape: 0 }, hm = new THREE.Matrix4(), hq = new THREE.Quaternion(), hp = V(), hs = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  const half = n => { const m = K.made(add => K.shapeOf.cray(add, n)); n === 1 ? m.geometry.translate(0, 0.002, 0.008) : m.geometry.translate(0, 0.0125, -0.0135).rotateX(-0.764); m.scale.setScalar(CS); m.geometry.computeBoundingSphere(); return m; };
  const bedY = (x, z) => FL + BED.ground(x, z) + 0.011;
  /** Lays the fan half against the thick half, as one tail. */
  function join(b) { b.tail.position.copy(JOIN).applyQuaternion(b.m.quaternion).add(b.m.position); b.tail.quaternion.copy(b.m.quaternion).multiply(CURL); }
  function spread() { const at = SEATS.map(q => [R(), q]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]); for (const [i, [x, z]] of at.entries()) { const q = HUNT.bits[i] ||= { m: half(1), tail: half(2), eaten: 0 }; q.m.position.set(x, bedY(x, z) + 0.004, ZC + z); q.m.rotation.set(0, i * 2, 0); join(q); q.m.visible = q.tail.visible = true; q.eaten = 0; q.joined = true; q.x = x; q.z = z; } HUNT.on = true; HUNT.done = false; BITE.b = null; }
  /** A place in the hellbender's head, in the room's measures: x across, y up, z metres ahead of the tip of the nose (so minus is inside). Leaves the head's turn in hq. */
  function inHead(A, out, x, y, z) { const s = A.size, B = A.mesh.skeleton.bones, f = clamp(1 + z / s, 0, 1) * 17, i = Math.min(16, f | 0), e = hm.copy(B[i].matrix).elements, e2 = B[i + 1].matrix.elements; for (let j = 0; j < 16; j++) e[j] += (e2[j] - e[j]) * (f - i); hm.premultiply(A.mesh.matrix); out.set(x / s, y / s, 0.5 + z / s).applyMatrix4(hm); A.mesh.parent.localToWorld(out); room.worldToLocal(out); hm.decompose(hp, hq, hs); return out; }
  const crumbs = (p, n, sp = 0.16) => { for (let i = 0; i < n; i++) K.puff(p, V((R() - 0.5) * sp, 0.06 * R(), (R() - 0.5) * sp), { life: 0.8, col: [0.96, 0.82, 0.7], g: 0.06, a: 0.4 }); };
  /** The strike: the mouth snaps open and the bit is sucked to the lips, she clamps and shakes until the fan half breaks off and sinks, gulps the thick half down in two swallows, then takes the fan half the same way. A half is only put away once it is down her throat. */
  function strike(A, dt) {
    const b = BITE.b, k = BITE.k, m = k ? b.tail : b.m, t = BITE.t += dt, first = BITE.first; MEAL.t = 0; A.act = MEAL; A.visit = false; HUNT.busy = true;
    const T0 = first ? 0.55 : 0, g1 = t - 0.5 - T0, g2 = g1 - 0.55, wave = u => Math.sin(clamp(u, 0, 1) * Math.PI);            // g1, g2: time into the first and second swallow
    const snap = S(t, 0, 0.16), back = g1 < 0 ? -0.006 : lerp(lerp(-0.006, -0.06, S(g1, 0.08, 0.4)), -0.132, S(g2, 0.08, 0.38));
    MEAL.gape = g1 < 0 ? lerp(0.95, 0.6, S(t, 0.3, 0.44)) * snap : g2 < 0 ? lerp(0.6, 0.4, S(g1, 0, 0.5)) + 0.35 * wave(g1 / 0.4) : 0.4 * (1 - S(g2, 0.25, 0.5)) + 0.3 * wave(g2 / 0.4);
    MEAL.nod = g1 < 0 ? 0.16 * (1 - S(t, 0.3, 0.5)) * snap : -0.2 * (wave(g1 / 0.5) + wave(g2 / 0.5)); MEAL.look = first && t > 0.5 && t < 1.05 ? 0.3 * Math.sin((t - 0.5) * 17) * wave((t - 0.5) / 0.55) : 0;
    if (m.visible) { const u = S(t, 0.06, 0.3), to = inHead(A, p2, 0, lerp(-0.011, 0.0005, S(-back, 0.02, 0.06)), back + (k ? 0.004 : 0)); m.position.lerpVectors(b.from, to, u); m.quaternion.slerpQuaternions(b.turn, hq, u); if (b.joined) join(b); if (g2 > 0.5) m.visible = false; }
    if (first && b.joined && t > 0.78) { b.joined = false; b.fall = 0.02; b.spin = (R() - 0.5) * 3; crumbs(b.tail.position, 7); c.sound('click', 0.5); }
    if (!b.joined && !k && b.fall != null) { const p = b.tail.position, y = bedY(p.x, p.z - ZC); b.fall = Math.min(0.16, b.fall + dt * 0.5); p.y = Math.max(y, p.y - b.fall * dt); if (p.y > y) { inHead(A, p3, 0, 0, 0); p.x += (p.x - p3.x) * dt * 0.8; p.z += (p.z - p3.z) * dt * 0.8; b.tail.quaternion.rotateTowards(q0.setFromAxisAngle(ay.set(0, 1, 0), b.spin), dt * 1.6); } else b.fall = null; }
    if (g2 > 0.62 && b.fall == null) {
      if (!k && b.tail.visible) { BITE.k = 1; BITE.t = 0; BITE.first = false; b.from.copy(b.tail.position); b.turn.copy(b.tail.quaternion); c.sound('splash', 0.5); return; }
      b.eaten = 1; BITE.b = null; A.act = null; A.pause = 1.6; HUNT.busy = false; A.sink = 0; const left = HUNT.bits.filter(q => !q.eaten).length; c.bell([659, 587, 523][left], 0.12, 1.4); if (!left) { HUNT.on = false; HUNT.done = true; c.chime([523, 659, 784]); K.note(A.id, 'cray'); c.watch(`${K.called(A) || 'The hellbender'} ate every bit. Good hunting!`, 'check', 5); } }
  }
  /** She was lifted or it turned day in the middle of a bite: what is left of the bit sinks back to the bed and waits. */
  function letGo(A) { const b = BITE.b; BITE.b = null; if (A.act === MEAL) A.act = null; if (!b) return; for (const m of [b.m, b.tail]) if (m.visible) { m.position.y = bedY(m.position.x, m.position.z - ZC); m.quaternion.setFromAxisAngle(ay.set(0, 1, 0), m.position.x * 9); } const m = b.m.visible ? b.m : b.tail; b.joined = false; b.x = m.position.x; b.z = m.position.z - ZC; }
  /** She touched the water: the hellbender feels it and comes to look. */
  function water(x, z) { const A = hb(); if (!HUNT.on || !A.out || A.hold) return false; const q = HUNT.bits.filter(b => !b.eaten).map(b => [Math.hypot(b.x - x, b.z - (z - ZC)), b]).sort((a, b) => a[0] - b[0])[0]; const [gx, gz] = q && q[0] < 0.75 ? [q[1].x, q[1].z] : [x, z - ZC]; if (L.visit(A, gx, gz)) { HUNT.busy = true; HUNT.told = true; return true; } return false; }
  function hunting(dt, free) {
    const A = hb(), d = Math.hypot(player.x / (SA + 0.8), (player.z - ZC) / (SB + 0.8)); if (!dark() || ROUND.on) { if (HUNT.on || HUNT.done) { letGo(A); for (const b of HUNT.bits) b.m.visible = b.tail.visible = false; HUNT.on = HUNT.done = HUNT.busy = HUNT.told = false; } return; }
    if (!HUNT.on && !HUNT.done && A.out && free) spread(); if (!HUNT.on) return; const nose = A.line[0]; if (BITE.b && (A.hold || !A.out)) letGo(A); if (BITE.b) strike(A, dt); else if (A.act?.type !== 'go') HUNT.busy = false;
    for (const b of HUNT.bits) { if (b.eaten) continue; const glint = 0.35 + 0.3 * Math.sin(now.t * 2.2 + b.x * 3); p1.copy(b.m.position); p1.y = FL + WET + 0.02; card(3, p1, camera.quaternion, 0.2, 0.2, GOLD, 0.35 * glint * S(2.2 - d, 0, 0.7)); card(0, p1, camera.quaternion, 0.05, 0.05, GOLD, glint * S(2.2 - d, 0, 0.7));
      if (!BITE.b && A.out && !A.hold && (A.visit || !b.m.visible || !b.joined) && Math.hypot(nose.x - b.x, nose.z - b.z) < 0.105) { if (A.act?.type === 'go' && A.act.v > 0.02) { A.act.v *= Math.exp(-dt * 5); continue; }      /* she brakes first: no dead stop out of a walk */ BITE.b = b; BITE.t = 0; BITE.k = b.m.visible ? 0 : 1; BITE.first = !BITE.k && b.joined; b.fall = null; const m = BITE.k ? b.tail : b.m; b.from = m.position.clone(); b.turn = m.quaternion.clone(); c.sound('splash'); k.ripple(b.x, ZC + b.z); crumbs(m.position, 5, 0.1); } }
    if (HUNT.on && !HUNT.told && free && d < 1.35 && player.pitch < -0.2 && (HUNT.t += dt) > 2) { HUNT.told = true; c.watch('The hellbender is hungry. Tap the water by a glowing bit of crayfish!', 'dark', 7); }
  }

  /* ── Goodnight ── a lantern by the doors, after six in the evening. The day animals go to sleep, the night animals wake up. */
  const ROUND = { on: false, kept: false, night: '', done: {}, want: null, end: -1, tune: 0, still: 0 }, SLEEPS = new Set(['am-kiki', 'am-stubfoot', 'am-titicaca']), PETS = K.PLACES, LAMP = V(-2.08, FL + 1.62, ZS - 0.17);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.14, 16), new THREE.MeshBasicMaterial({ color: '#8a8172', fog: false })), hang = K.made(add => { const T = (l, g = 24) => K.turned(l, g); add(T([[0.001, -0.12], [0.05, -0.118], [0.08, -0.1], [0.083, -0.082], [0.001, -0.08]]), '#a87a35'); add(T([[0.088, 0.08], [0.09, 0.092], [0.058, 0.12], [0.026, 0.145], [0.016, 0.165], [0.001, 0.167]]), '#a87a35'); for (let i = 0; i < 6; i++) add(K.tube([[0.066 * Math.cos(i * 1.047), -0.09, 0.066 * Math.sin(i * 1.047)], [0.066 * Math.cos(i * 1.047), 0.09, 0.066 * Math.sin(i * 1.047)]], 0.006, 2, 6), '#6b4d28'); add(new THREE.TorusGeometry(0.03, 0.006, 8, 20).translate(0, 0.19, 0), '#6b4d28'); add(K.tube([[0, 0.215, 0], [0, 0.27, 0.02], [0, 0.29, 0.09], [0, 0.24, 0.165]], 0.009, 12, 8), '#6b4d28'); add(K.ball(0.03, 0, 0.23, 0.165, 1, 1.4, 0.4), '#a87a35'); });
  core.position.copy(LAMP); hang.position.copy(LAMP); room.add(core); const evening = () => c.evening();
  // One dim pane before every window: it takes the light away and leaves some moonshine
  const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.46, 2.26), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor }), PETS.length - 1), TONE = new THREE.Color(0.3, 0.36, 0.56), col = new THREE.Color(), PK = PETS.map(() => 0); panes.frustumCulled = false; panes.renderOrder = 19; panes.visible = false;
  PETS.forEach((p, i) => { if (i) { panes.setMatrixAt(i - 1, m4.copy(p.M).multiply(new THREE.Matrix4().makeTranslation(0, 1.15, 0.02))); panes.setColorAt(i - 1, col.set('#fff')); } }); room.add(panes);
  const left = () => PETS.filter(p => !ROUND.done[p.id]), bar = () => c.nite(`Goodnight ${PETS.length - left().length} of ${PETS.length}`, stop);
  const names = p => { const l = p.list.map(K.called).filter(Boolean); return l.length === p.list.length ? l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] : K.plural(p); };
  function begin() {
    if (ROUND.on || ROUND.kept || K.busy) return; if (K.JOB.load) { c.say('First empty the scoop into the can!'); return; } if (K.JOB.tool) K.put(); G.on = false; G.p = null; G.choir = -1; G.notes = []; SKY.lit = []; SKY.join = null; k.lights(true, true); Object.assign(ROUND, { on: true, kept: false, night: nightOf(), done: {}, want: null, end: -1, tune: 0, still: 0 }); I.dusk = 0.8; K.quiet(true); c.bell(523, 0.12); c.bell(784, 0.1, 2, 0.25); c.watch('Time for goodnight! Tap every golden moon, near or far.', 'moon', 7); bar();
  }
  /* She may leave at any point: the round is laid aside just as it is, and goes on when she is back in this room, on the same evening. */
  const nightOf = () => new Date(Date.now() - 18e6).toDateString(), here = () => I.at === 'room' && !c.elsewhere?.();
  function rest() { if (!ROUND.on) return; Object.assign(ROUND, { on: false, kept: true, want: null, still: 0, off: 0 }); K.quiet(false); c.nite(null); }
  function resume() { if (K.busy || K.VET.on) return; ROUND.on = true; ROUND.kept = false; if (!evening() || ROUND.night !== nightOf()) return stop(); if (K.JOB.tool) K.put(); k.lights(true, true); K.quiet(true); bar(); if (!left().length) { if (ROUND.end > -2) { ROUND.end = -2; SKY.lit = []; SKY.join = null; } return; } c.watch('Everything is just as you left it.', 'moon', 4); }
  function stop(finished = false) { if (!ROUND.on) return; ROUND.on = false; I.dusk = null; for (const p of PETS) p.h.hush = undefined; K.quiet(false); c.nite(null); if (finished === true) { k.lights(false, true); G.done = true; } else { k.lights(true, true); SKY.lit = []; SKY.join = null; } }
  function goodnight(p) {
    if (ROUND.done[p.id]) return; ROUND.done[p.id] = 1; ROUND.still = 0; p.h.hush = true; const m = PETS.length - left().length, up = !SLEEPS.has(p.id); I.dusk = 0.8 - 0.058 * m; c.sound('click'); c.bell([262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047][m - 1], 0.1, 2.2, 0.15); const who = names(p); c.watch(up ? `Good evening, ${who}! Time to wake up and play.` : `Goodnight, ${who}! Sleep well.`, 'moon', 3.8);
    for (const A of p.list) { if (A.eel || A.act || A.hold) continue; if (up) setTimeout(() => { if (!A.act && !A.hold) L.start(A, VOICES[p.id] && A.i === 0 ? 'look' : 'stretch'); }, 900 + A.i * 600); } if (up && VOICES[p.id]) setTimeout(() => ROUND.on && voice(p, 0.6), 1500); bar(); if (!left().length) ROUND.end = -4;
  }
  const TWINKLE = [262, 262, 392, 392, 440, 440, 392, 349, 349, 330, 330, 294, 294, 262, 392, 392, 349, 349, 330, 330, 294, 392, 392, 349, 349, 330, 330, 294, 262, 262, 392, 392, 440, 440, 392, 349, 349, 330, 330, 294, 294, 262], AT = TWINKLE.map((_, i) => (i + Math.floor(i / 7)) * 0.62);
  function round(dt) {
    PETS.forEach((p, i) => { const go = (ROUND.on || ROUND.kept) && ROUND.done[p.id] ? 1 : 0; PK[i] += (go - PK[i]) * (1 - Math.exp(-dt * 1.6)); if (PK[i] < 0.004) PK[i] = 0; }); const any = PK.some((v, i) => i && v); panes.visible = any; if (any) { const day = k.day.value; for (let i = 1; i < PK.length; i++) panes.setColorAt(i - 1, col.setRGB(1, 1, 1).lerp(TONE, PK[i] * S(day, 0.02, 0.3))); panes.instanceColor.needsUpdate = true; }
    const eve = evening() && !(K.ST.x.nite && new Date(K.ST.x.nite).toDateString() === new Date().toDateString()), lit = eve || ROUND.on ? 1 : 0, f = 0.92 + 0.08 * Math.sin(now.t * 7.3) * Math.sin(now.t * 3.1); core.material.color.setRGB(0.3 + lit * 0.9 * f, 0.28 + lit * 0.55 * f, 0.24 + lit * 0.12 * f); if (lit) { card(3, p1.copy(LAMP).add(V(0, 0, -0.06)), camera.quaternion, 0.42, 0.42, [1, 0.66, 0.28], 0.4 * f); if (!ROUND.on && eve) card(5, p1.copy(LAMP).add(V(0, 0.42 + 0.02 * Math.sin(now.t * 1.6), 0)), camera.quaternion, 0.11, 0.11, GOLD, 0.9); }
    if (!here()) return rest(); if (ROUND.kept) resume(); if (!ROUND.on) return;
    for (const p of left()) { const y = p.sea ? 1.25 : 2.02, bob = 0.04 * Math.sin(now.t * 1.5 + p.n), d = world(p, p1.set(p.sea ? 0 : 0, y + bob, p.sea ? 0.6 : 0.22), p2).distanceTo(camera.position), s = clamp(0.05 * d, 0.14, 0.42); card(3, p2, camera.quaternion, s * 2, s * 2, GOLD, 0.28); card(5, p2, camera.quaternion, s, s, GOLD, 1); }
    if (ROUND.want && !c.gliding()) { const p = ROUND.want; ROUND.want = null; const q = K.standAt(p, p.list[0]); if (Math.hypot(player.x - q.x, player.z - q.z) < 0.9) goodnight(p); }
    if (left().length) { if (!c.gliding() && (ROUND.still += dt) > 14) { ROUND.still = 0; c.watch(`Still to go: ${names(left()[0])}. Look for the golden moon.`, 'moon', 6); } return; }
    const was = ROUND.end; ROUND.end += dt; if (was < -0.6 && ROUND.end >= -0.6) { c.stroll(SKY.view()); c.nite('Look up!', stop); I.dusk = 0; } if (ROUND.end < 0) return;
    { const q = SKY.view(), off = !c.gliding() && !c.held() && (Math.hypot(player.x - q.x, player.z - q.z) > 0.5 || Math.abs(player.pitch - q.pitch) > 0.5 || Math.cos(player.yaw - q.yaw) < 0.85); ROUND.off = off && Math.hypot(player.x - q.x, player.z - q.z) < 2 ? (ROUND.off || 0) + dt : 0; if (ROUND.off > 1.5) { ROUND.off = 0; c.stroll(q); } }   // a touch turned her away from the stars: back she goes, unless she walks off
    const t0 = ROUND.end - 1.6, t1 = was - 1.6;
    AT.forEach((t, i) => { if (t1 < t && t0 >= t) { c.bell(TWINKLE[i], 0.085, 1.9); c.bell(TWINKLE[i] * 2, 0.03, 1.6); if (i < PIC.at.length) SKY.lit[i] = 0; if (i === PIC.at.length) SKY.join = 0; if (i % 14 === 13) voice(place(['am-green', 'am-leaf', 'am-chicken'][i / 14 | 0]), 0.35); } });
    if (t1 < 18.5 && t0 >= 18.5) c.watch(`Goodnight, Keeper ${c.kid()}.`, 'moon', 9); if (t0 > AT.at(-1) + 2.5) { K.ST.x.nite = Date.now(); K.note('room', 'night'); stop(true); c.watch('The night animals will keep watch until morning.', 'moon', 6); }
  }

  /* ── Taps ── */
  const atMoon = r => { let best = null, low = 1; for (const p of left()) { world(p, p1.set(0, p.sea ? 1.25 : 2.02, p.sea ? 0.6 : 0.22), p2); const d = Math.sqrt(r.distanceSqToPoint(p2)) / clamp(0.075 * p2.distanceTo(camera.position), 0.22, 0.6); if (d < low) { low = d; best = p; } } return best; };
  function tap(r) {
    if (Math.sqrt(r.distanceSqToPoint(LAMP)) < Math.max(0.2, 0.035 * LAMP.distanceTo(r.origin)) && !ROUND.on) { if (Math.hypot(player.x - LAMP.x, player.z - LAMP.z) > 3) { c.stroll({ x: LAMP.x, z: ZS - 1.5, yaw: Math.PI, pitch: -0.05 }, () => { if (evening() && !ROUND.on) begin(); }); return true; } if (!evening()) c.say('This lantern lights up at six o’clock, to say goodnight.'); else begin(); return true; }
    if (ROUND.on) { if (ROUND.end > -4 && !left().length) return !k.doorAt(); const w = L.touched(r, 12), h = homeAt(r), far = atMoon(r), p = far || w?.P || h && PETS.find(q => q.h === h); if (!p) return false; if (far) { if (ROUND.want === p) ROUND.want = null; goodnight(p); return true; }   /* its moon works from any distance; the window itself leads her there first */ if (ROUND.done[p.id]) { if (w) L.poke(w); return !!w; } const q = K.standAt(p, p.list[0]); if (Math.hypot(player.x - q.x, player.z - q.z) > (p.sea ? 3 : 1.7)) { ROUND.want = p; c.stroll(q); } else goodnight(p); return true; }
    if (G.p && !K.busy && !(K.JOB.tool && K.JOB.tool !== 'camera')) { const w = L.touched(r, 9), h = homeAt(r), p = w?.P || h && PETS.find(q => q.h === h); if (p === G.p) { found(p); const q = K.standAt(p, p.list[0]); if (Math.hypot(player.x - q.x, player.z - q.z) > 1.7) c.stroll(q); return true; } }
    return false;
  }
  function update(dt) {
    now.t += dt; n = 0; const free = I.at === 'room' && !K.busy && !K.VET.on && !c.view.on && !ROUND.on; callers(dt, free); drawCalls(dt); hunting(dt, free); round(dt); drawSky(dt);
    cards.visible = n > 0; cards.count = Math.max(1, n); if (n) { cards.instanceMatrix.needsUpdate = true; tint.needsUpdate = true; }
  }
  return { update, tap, water, begin, stop, rest, goodnight, voice, G, HUNT, ROUND, SKY, get on() { return ROUND.on; }, get count() { return n; } };
}
