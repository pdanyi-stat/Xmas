/* ════════════════════════════════════════════════════════════════════
   MANNERS IN THE HALL OF GIANTS: each animal its own way with a visitor, all true to the animal, nothing new drawn.
   The friendly old tortoise greets her one of several ways (comes straight over; looks up from grazing and comes after
   a while; comes and stretches its neck up high, the pose tortoises take to be scratched), loses interest after about
   half a minute of her standing still (grazes or lies down beside her) and looks up again when she moves.
   The quiet old one draws its head in a little when she comes close and relaxes slowly; the one with the saddle shell
   raises its neck high and watches from where it is; the biggest goes on eating, with a glance now and then.
   The youngest dragon is curious: comes up to the glass with quick tongue flicks, and backs off if she moves fast.
   The biggest dragon is lazy: only its head and tongue follow her. The Chinese alligator is shy: when she walks up
   fast it slips away to the far side. The big alligator turns slowly to face her, only eyes and nose out of the water.
   Shy ones grow bolder with each visit and with good care, if the manners kit of the other rooms is there
   (HERP.trustOf, read only). Nothing here is saved.
   ════════════════════════════════════════════════════════════════════ */
export function manners({ K, player, H, R, S, clamp, eyeAt, tmp, send, spot, D }) {
  const ME = { k: 0, px: player.x, pz: player.z, fast: 0 };
  const trust = id => { const f = window.HERP?.MANNER?.on && window.HERP?.trustOf; const v = f ? +f(id) : 0; return Number.isFinite(v) ? clamp(v, 0, 1) : 0; };
  const pick = a => a[Math.floor(R() * a.length) % a.length];
  /** Once a frame: how fast she is going, and how long she has stood still. */
  function tick(dt) { const v = Math.hypot(player.vx || 0, player.vz || 0), d = Math.hypot(player.x - ME.px, player.z - ME.pz); ME.fast = Math.max(v, dt > 0 ? d / dt : 0); ME.px = player.x; ME.pz = player.z; ME.moved = d; }
  const near = A => Math.hypot(player.x - A.x, player.z - A.z);
  const kind = A => /friendly old/.test(A.says) ? 'friend' : /quiet old/.test(A.says) ? 'quiet' : /saddle/.test(A.says) ? 'saddle' : /biggest tortoise/.test(A.says) ? 'big' : /youngest dragon/.test(A.says) ? 'young' : /biggest dragon/.test(A.says) ? 'lazy' : A.id === 'gi-chinese 0' ? 'shy' : A.id === 'gi-american 0' ? 'face' : '';

  /** The friendly tortoise, before its usual ways: true when it is busy with a greeting of its own or has lost interest. */
  function friend(A, dt, by) {
    const M = A.M ||= { on: false, greet: 'come', wait: 0, still: 0, bored: false, patience: 30, up: 0 }, W = A.want, night = K.night();
    const on = by && !night && !A.called && !A.hold && !A.goal?.keep;
    if (on && !M.on) { M.greet = pick(['come', 'late', 'reach', 'come']); M.wait = M.greet === 'late' ? 3 + 5 * R() : 0; M.still = 0; M.bored = false; M.patience = 25 + 12 * R(); M.up = 1.6; }
    M.on = on; if (!on) { A.reach = false; return false; }
    if (ME.moved > 0.02) { if (M.bored) { M.bored = false; M.up = 1.6; M.wait = 1.2 + 1.5 * R(); } M.still = 0; } else if (near(A) < 2.8) M.still += dt;
    if (!M.bored && M.still > M.patience) { M.bored = true; M.how = R() < 0.55 ? 'graze' : 'lie'; A.goal = null; A.speed = 0; }
    A.reach = M.greet === 'reach' && !M.bored;
    if (M.bored) { A.speed = 0; W.look = null; W.high = 0; if (M.how === 'graze') { W.stand = 1; A.graze = true; W.down = 0.85 * S(Math.sin(A.t * 0.35), -0.3, 0.4); W.out = 0.8; } else { W.stand = 0; A.graze = false; W.down = 0; W.out = 0.55; } return true; }
    if (M.wait > 0) { M.wait -= dt; M.up = Math.max(0, M.up - dt); A.speed = 0; W.stand = 1; W.look = M.up > 0 ? eyeAt(tmp).clone() : null; W.down = M.up > 0 ? 0 : 0.8; W.out = 0.85; A.graze = M.up <= 0; return true; }   // looks up first, then goes back to its food for a little
    return false;
  }

  /** The other tortoises, after their usual ways: each answers her a little differently. */
  function slowAfter(A, dt) { const by = player.z > H.s - 2.6 && player.x > D.tort.x0 && player.x < D.tort.x1;
    const k = kind(A), W = A.want, q = A.home, M = A.M ||= {}; if (k === 'friend' || A.hold || A.called || K.night() || A.goal || !by) { M.close = false; return; }
    const d = near(A);
    if (k === 'quiet') { const close = d < 1.9; if (close && !M.close) M.shy = 1 - 0.6 * trust(A.id); M.close = close; M.shy = Math.max(0, (M.shy || 0) - dt / 7); W.out = Math.min(W.out ?? 1, 0.85 - 0.55 * S(M.shy, 0, 0.4)); if (M.shy > 0.3) { W.look = null; W.down = 0; } }   // draws its head in a little, then slowly lets it out again
    else if (k === 'saddle') { if (d < 3.6) { const room = q.sd ? q.sd(A.head.x, A.head.z)[0] : 9; W.stand = 1; W.down = 0; A.graze = false; W.look = eyeAt(tmp).clone(); if (room > 0.45) { W.high = Math.max(W.high || 0, 0.8); W.out = 1; } } }   /* neck high only with room round its head: never up into a rock */   // up on its legs, neck high, watching from where it is
    else if (k === 'big') { if (d < 3.6) { W.stand = 1; A.graze = true; W.down = 0.85 * S(Math.sin(A.t * 0.35), -0.3, 0.4); M.glance = (M.glance ?? 8) - dt; if (M.glance < 0) { if (M.glance < -1.6) M.glance = 9 + 7 * R(); W.look = eyeAt(tmp).clone(); W.down = 0; } else W.look = null; } }   // goes on eating; a glance now and then
  }

  /** The dragons and alligators that are not the fierce one, after their usual ways. */
  function longAfter(A, dt, front) {
    const k = kind(A), W = A.want, q = A.home, M = A.M ||= { cool: kind(A) === 'shy' ? 0 : 6 * R() }; if (!k || A.fierce || A.hold || A.called || A.route || A.mood === 'charge' || A.mood === 'lunge') return;
    const night = K.night(), d = near(A); M.cool = Math.max(0, (M.cool || 0) - dt);
    if (k === 'young') { if (night) return; const here = player.z < H.n + 4.6 && Math.abs(player.x - q.cx) < 3.4;
      if (M.off > 0) { M.off -= dt; return; }
      if (here && ME.fast > 1.3 && d < 4.6 && (A.goal?.peek || A.nose.z > q.z1 - 1.2)) { M.off = 6; const g = spot(A); send(A, g[0], Math.min(g[1], q.z1 - 1.6), null, { pace: A.pace * 1.6 }); return; }   // she moved fast: it backs off
      if (here && !A.goal && M.cool <= 0 && A.mood === 'rest') { let x = clamp(player.x, q.x0 + 0.8, q.x1 - 0.8); const P = q.scale; if (P && Math.abs(x - P[0]) < P[2] + 0.7) x = P[0] + (x < P[0] && P[0] - P[2] - 0.7 > q.x0 + 0.8 ? -1 : 1) * (P[2] + 0.7); if (x > q.x1 - 0.8) x = P[0] - P[2] - 0.7; send(A, x, q.z1 - 0.55, () => { A.wait = 6 + 6 * R(); }, { pace: A.pace * 0.9 }); A.goal.peek = true; M.cool = 25 + 20 * R(); }
      if (here && d < 4.6) { W.look = eyeAt(tmp).clone(); if (A.flick > 1.6) A.flick = 0.9 + 0.7 * R(); }   // quick tongue, eyes on her
      return; }
    if (k === 'lazy') { if (night || d > 7) return; if (A.mood === 'rest') { A.wait = Math.max(A.wait, 4); W.look = eyeAt(tmp).clone(); if (A.flick > 3) A.flick = 1.5 + 2 * R(); } return; }   // stays where it lies; only the head and tongue follow her
    if (k === 'shy') { const bold = trust(A.id); if (A.goal?.shy) return; if (d < 4.5 && ME.fast > 1.1 + 0.8 * bold && M.cool <= 0) { let best = null, far = -1; for (let i = 0; i < 6; i++) { const g = spot(A), f = Math.hypot(g[0] - player.x, g[1] - player.z); if (f > far) { far = f; best = g; } } send(A, best[0], best[1], null, { pace: A.pace * 1.8 }); A.goal.shy = true; M.cool = 20; } return; }   // slips away to the far side
    if (k === 'face') { if (d > 5 || A.goal || A.mood !== 'rest') return; let a = Math.atan2(player.x - A.x, player.z - A.z) - A.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 0.3 && (A.swim || 0) > 0.4) { A.yaw += clamp(a, -0.15, 0.15) * dt; if (q.free(A.x + Math.sin(A.yaw) * 0.4, A.z + Math.cos(A.yaw) * 0.4, 0.3)) A.go(0.05 * dt); } W.look = eyeAt(tmp).clone(); A.wait = Math.max(A.wait, 3); }   // turns slowly round to face her, only eyes and nose out
  }
  return { tick, friend, slowAfter, longAfter, kind };
}
