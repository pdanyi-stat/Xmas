/* ════════════════════════════════════════════════════════════════════
   THE FIERCE DRAGON'S WAYS AT THE GLASS (the middle Komodo yard)
   Each time a visitor comes up to its glass, the fierce one picks one of its ways, and now and then another
   while she stays. Real Komodo dragons do all of these: they follow a person along a fence, taste the air with
   long tongue flicks, stand tall side-on with the throat puffed and hiss, and now and then rush the barrier.
     watch    comes to the glass across from her and keeps its eyes on her, a hiss now and then
     shadow   follows her along the glass, nose to it, and will not let her be until she backs well away (about 3.5 m)
     display  stands tall, side-on, throat puffed, mouth open, a long hiss: the size of it
     taste    walks slowly along the glass, head low, tongue flicking fast, as if it were tracking her
     charge   about one visit in ten: turns away as if it lost interest, wheels round and rushes the glass,
              bites at it, shakes its head, then backs off puffed up and glaring (the run itself is in giants-animals.js)
     menace   after she has scooped its yard: comes straight to the glass where she stands, slow and low, stares, gapes, hisses
   At night: prowl (follows her silently in the dark, eyes shining) or, when she stands still close to the glass,
   bump (a sudden lunge at the glass, no warning). Nothing here ever passes the glass: every way ends its walk
   short of it, and stay() in giants-animals.js keeps nose and body out of the glass and the rocks as always.
   ════════════════════════════════════════════════════════════════════ */
export function fierceWays({ K, c, player, H, R, S, clamp, steer, eyeAt, lane, tmp }) {
  const DAY = [['watch', 0.36], ['shadow', 0.26], ['display', 0.14], ['taste', 0.14], ['charge', 0.1]], NIGHT = [['prowl', 0.6], ['watch', 0.25], ['bump', 0.15]];
  const roll = (L, skip) => { const l = L.filter(([k]) => !skip.includes(k)), sum = l.reduce((a, [, w]) => a + w, 0); let r = R() * sum; for (const [k, w] of l) if ((r -= w) <= 0) return k; return l[0][0]; };
  /** How far she stands back from the dragon's glass. */
  const back = () => player.z - H.n;
  /** Walk towards a spot at its own pace; true while still on the way. */
  /** The weighing pad lies by the glass: nobody strolls over it, so in front of it the dragon keeps behind it (the pad between them). */
  const offPad = (A, x, z) => { const P = A.home.scale, q = A.home; if (!P) return [x, z]; const [px, pz, a, b] = P, m = 0.85; if (Math.abs(x - px) >= a + m || z < pz - b - m || z > pz + b + 0.3) return [x, z]; const r = px + a + m, l = px - a - m, rOk = r < q.x1 - 0.7, lOk = l > q.x0 + 0.7; if (rOk && (!lOk || x > px)) return [r, z]; if (lOk) return [l, z]; return [x, Math.min(z, pz - b - m)]; };   /* beside the pad at the glass, glaring at her across it, never on it */
  /** Turning at the pad's corner its body would sweep over the plate: it edges off instead, no faster than it walks. */
  const clearPad = (A, dt) => { const P = A.home.scale; if (!P || A.home.z1 - P[1] > 1.2) return;   /* only a pad at the glass: pushed off the edge of a pad in the open, its body coiled into a knot */ const [px, pz, a, b] = P, e = 0.08, ix = a + e - Math.abs(A.x - px), iz = b + e - Math.abs(A.z - pz); if (ix <= 0 || iz <= 0) return; const k = Math.min(Math.min(ix, iz), 0.9 * A.speed * dt + 0.003); if (ix < iz) A.x += Math.sign(A.x - px || 1) * k; else A.z += (A.home.z1 - pz < 1.2 ? -1 : Math.sign(A.z - pz) || 1) * k; };   /* off the nearer long side; a pad at the glass only has the one */
  /** Pressed close, but the glass holds: no part of it reaches nearer than a few centimetres. */
  const offGlass = A => { if (!A.mesh.visible && !A.hold) return; let z = A.nose.z; for (const p of A.P) z = Math.max(z, p.z); const over = z - (A.home.z1 + 0.12); if (over > 0) A.z -= Math.min(over, 0.03); };   /* eased back, never shoved */
  const offPool = (A, x, z) => { const q = A.home, P = q.pool; if (!P || q.kind !== 'ko' || Math.abs(x - P.cx) > P.rx + 0.9 || z < P.cz - P.rz - 0.35) return [x, z]; const s = Math.sign(q.cx - P.cx) || 1; return [P.cx + s * (P.rx + 0.9), z]; };   /* at the glass it stands beside its pool, turned to her, never in it: following her across the pool it waded in on stiff straight legs and folded round in a hairpin (Plaulu 2027-01-01 23:36Z video: "even the normal komodo movement is like the old odd") */
  function walk(A, x0, z0, pace, near, dt, keen) { let [x, z] = offPad(A, x0, z0); [x, z] = offPool(A, x, z);  const d = Math.hypot(x - A.x, z - A.z), go = d > near; if (Math.cos(Math.atan2(x - A.x, z - A.z) - A.yaw) < 0 && A.home.pool && Math.abs(A.x - A.home.pool.cx) < A.home.pool.rx + 2.0) pace *= 0.45;   /* where it is going lies behind it and its pool is near: it turns round slowly and tightly (at a full walk the turn swung out through its pool) */ A.speed += ((go ? pace * (d > 1.4 || keen ? 1 : 0.65) * (keen ? Math.min(1, 0.35 + d) : 1) : 0) - A.speed) * (1 - Math.exp(-dt * (keen ? 5 : 3))); if (A.speed > 0.01) { steer(A, x, z, dt); A.go(A.speed * dt); clearPad(A, dt); offGlass(A); } return go; }
  function begin(A, act) { const F = A.F; F.act = act; F.t = 0; F.sx = null; F.said = 0; F.step = 0; F.next = 12 + 9 * R(); if (act === 'charge') { F.last = F.clock; Object.assign(A, { mood: 'charge', act: 'off', age: 0, stare: 0, said: false, ...lane(A) }); } if (act === 'bump') { F.still = 0; } }
  /** One step of the fierce one while she is at its glass (front) or just after. Returns true when it took the step. */
  function step(A, dt, front) {
    A.fierceDo ||= act => { A.F.seen = true; begin(A, act); };   // for tests and trial links
    const F = A.F ||= { act: null, t: 0, clock: 0, last: -99, menace: 0, seen: false, next: 0 }, dark = K.night(), W = A.want, q = A.home; F.clock += dt; A.menace = Math.max(0, (A.menace || 0) - dt);
    if (A.mood === 'charge') return false;   // the run, the bite and the backing off are in giants-animals.js
    if (!front) { if (F.seen && F.act === 'shadow' && F.t < 40) { finish(A); } F.seen = false; if (F.act && F.act !== 'cool') F.act = null; if (F.act === 'cool') return cool(A, dt); return false; }
    if (!F.seen) { F.seen = true; begin(A, A.menace > 0 && !dark ? 'menace' : roll(dark ? NIGHT : DAY, F.clock - F.last < 40 ? ['charge'] : [])); }
    if (A.mood !== 'fierce') { A.mood = 'fierce'; A.goal = null; } F.t += dt; W.lie = 0; W.keen = true; W.look = eyeAt(tmp).clone(); W.tilt = 0;
    const gx = clamp(player.x, q.x0 + 0.75, q.x1 - 0.75), gz = q.z1 - 0.42, side = Math.sign(player.x - A.x) || 1;
    if (F.act !== 'shadow' && F.act !== 'menace' && F.act !== 'cool' && (F.next -= dt) < 0) begin(A, dark ? roll(NIGHT, ['bump', F.act]) : back() < 1.6 && R() < 0.5 ? 'shadow' : roll(DAY, [F.act, ...(F.clock - F.last < 40 ? ['charge'] : [])]));
    switch (F.act) {
      case 'shadow': { const x0 = clamp(player.x, q.x0 + 0.75, q.x1 - 0.75); F.sx = F.sx ?? A.x; F.sx += clamp(x0 - F.sx, -0.55 * dt, 0.55 * dt); const x = F.sx, go = walk(A, x, q.z1 - 0.34, Math.min(0.7, A.pace * 1.1), A.still ? 0.6 : 0.35, dt);   /* 0.35, was 0.2: it cannot turn tightly enough to hit a spot that small, walked past it into the pad's edge and was pushed back out with its hindquarters swinging over the pool (kompool.sh seed 7) */   /* slow and heavy: its aim drifts after her at a walk, it never races or flips round (Plaulu: it jerked all over) */ A.still = !go; W.fast = true; W.puff = go ? 0.7 : 1; W.lash = 1; W.tilt = go ? -0.03 : 0.05; W.jaw = 0.1 + (F.gape > 0 ? 0.38 * S(F.gape, 0, 0.25) : 0); F.gape = Math.max(0, (F.gape || 0) - dt); if ((F.hiss = (F.hiss ?? 1.5) - dt) < 0 && !dark) { F.hiss = 3 + 3 * R(); F.gape = 1.2; c.sound('growl', 0.8); }   // it will not let her be until she backs off
        if (back() > 3.5) finish(A); return true; }
      case 'display': { const s = F.side ||= side, x0 = clamp(gx - 0.7 * s, q.x0 + 0.8, q.x1 - 0.8), x1 = clamp(gx + 0.3 * s, q.x0 + 0.8, q.x1 - 0.8); if (F.step === 0) { if (!walk(A, x0, q.z1 - 0.5, A.pace, 0.25, dt) || F.t > 9) F.step = 1; return true; } if (F.step === 1) { if (!walk(A, x1, q.z1 - 0.5, A.pace * 0.6, 0.12, dt) || F.t > 14) { F.step = 2; F.t2 = 0; } return true; }   // side-on to her, it stands up tall
        F.t2 += dt; A.speed = Math.max(0, A.speed - 3 * dt); W.puff = 1; W.lash = 1; W.tilt = 0.09; W.jaw = F.t2 > 0.6 && F.t2 < 3.4 ? 0.48 : 0.04; if (F.t2 > 0.6 && !F.said) { F.said = 1; c.sound('growl'); } if (F.t2 > 4.2) begin(A, 'watch'); return true; }
      case 'taste': { const s = F.side ||= -side, x = clamp(player.x + 1.1 * s * (F.step ? -1 : 1), q.x0 + 0.75, q.x1 - 0.75); if (!walk(A, x, q.z1 - 0.32, A.pace * 0.55, 0.15, dt)) { F.step = (F.step || 0) + 1; if (F.step > 2) begin(A, 'watch'); } W.tilt = -0.07; W.puff = 0.3; W.lash = 0.4; W.jaw = 0.03; if ((F.lick = (F.lick || 0) - dt) < 0) { F.lick = 0.7 + 0.5 * R(); A.flick = Math.min(A.flick ?? 9, 0.9); } return true; }
      case 'menace': { W.fast = false; W.tilt = -0.08; W.puff = 0.6; W.lash = 0.6; if (F.step === 0) { if ((F.lick = (F.lick || 0) - dt) < 0) { F.lick = 1.1; A.flick = Math.min(A.flick ?? 9, 0.9); } if (!walk(A, gx, q.z1 - 0.3, A.pace * 0.5, 0.3, dt) || F.t > 8) { F.step = 1; F.t2 = 0; } W.jaw = 0.03; return true; }   // slow and low, straight at her
        F.t2 += dt; A.speed = Math.max(0, A.speed - 3 * dt); W.tilt = 0.04; W.puff = 1; W.lash = 1; W.jaw = F.t2 > 2.2 && F.t2 < 3.6 ? 0.55 : 0.05; if (F.t2 > 2.2 && !F.said) { F.said = 1; c.sound('growl'); } if (F.t2 > 6.5) { A.menace = 0; begin(A, 'shadow'); } return true; }
      case 'prowl': { W.fast = false; W.puff = 0.2; W.lash = 0.5; W.jaw = 0.02; W.tilt = -0.05; const go = walk(A, gx, gz, A.pace * 0.45, A.still ? 0.7 : 0.25, dt); A.still = !go; if (go && A.speed > 0.08 && R() < dt * 0.22) c.sound('rustle', 0.4); if (!go && R() < dt * 0.06) c.sound('breath', 0.6); return true; }   // silent in the dark, only the eyes shine
      case 'bump': { W.puff = 0.3; W.lash = 0.3; W.jaw = 0.02; const go = walk(A, gx, q.z1 - 0.7, A.pace * 0.4, 0.3, dt), quiet = Math.hypot(player.vx || 0, player.vz || 0) < 0.05 && back() < 1.8; F.still = quiet ? F.still + dt : 0; if ((!go || F.t > 9) && F.still > 4) { A.mood = 'lunge'; A.age = 1.3; W.puff = 1; W.lash = 1; setTimeout(() => c.sound('tap', 0.9), 720); F.act = 'prowl'; F.t = 0; F.next = 15 + 10 * R(); } else if (F.t > 30) begin(A, 'prowl'); return true; }
      case 'cool': return cool(A, dt);
      default: { W.fast = true; W.lash = 1; const go = walk(A, gx, gz, A.pace * (dark ? 0.5 : 1), A.still ? 1.2 : 0.3, dt); A.still = !go; W.puff = go ? 0.35 : 0.9; if ((A.cry -= dt) < 0 && !go && !dark) { A.cry = 9 + 9 * R(); A.gape = 2.1; c.sound('growl'); } A.gape = Math.max(0, (A.gape || 0) - dt); W.jaw = A.gape > 0 ? 0.42 * S(A.gape, 0, 0.3) : 0.03; W.tilt = go ? -0.06 : 0; return true; }
    }
  }
  /** She backed away: one last hiss with the mouth wide, and it turns away to the back of its yard. */
  function finish(A) { const F = A.F; F.act = 'cool'; F.t = 0; F.said = 0; A.gape = 1.4; c.sound('growl', 0.9); }
  function cool(A, dt) { const F = A.F, W = A.want, q = A.home; F.t += dt; W.look = null; W.keen = false; W.puff = F.t < 1.4 ? 1 : 0.2; W.jaw = F.t < 1.2 ? 0.55 : 0.03; W.lash = 0.4; if (F.t < 1.4) { A.speed = Math.max(0, A.speed - 3 * dt); return true; } const x = F.cx ??= q.x0 + 0.9 + R() * (q.x1 - q.x0 - 1.8); if (!walk(A, x, q.z0 + 1.1, A.pace * 0.6, 0.4, dt) || F.t > 14) { F.act = null; F.cx = null; A.mood = 'rest'; A.wait = 10 + 10 * R(); W.lie = 1; return false; } return true; }
  return { clearPad, step, roll, begin };
}
