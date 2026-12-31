// A scoop that is too full (Plaulu 2026-12-31 19:13Z): five droppings ride safely. From the sixth on,
// the top one can fall off while she walks, onto free floor in front of her. A tap on it and she
// tries to scoop it back up: the pan can miss and nudge it away. The next tap takes a paper towel,
// which always gets it and tips it back onto the scoop. Once one is back, nothing more falls until
// the scoop has been emptied. One of these for each room that has a scoop; the room says how its
// own scoop holds things (c). Nothing here is saved.
import { nogo, tall } from './floor-things.js?v=1';
import { tidyKit } from './house-tidy.js?v=1';

/** c: { THREE, player, camera, floor, work, pan, safeMax (5), parent(), tool(), pile(), pop(), seat(T), back(T, m), free(x, z, r), busy(), say(text, sec), sound(name, loud), rnd() }
    work: how big the scoop is while it works in a home (in her hand it is drawn small and near; what lies on it has its true size at this one). pan: the top of the pan, in the scoop's own measure. */
export function spills(c) {
  const { THREE, player, camera } = c, V = (x, y, z) => new THREE.Vector3(x, y, z), cl = v => Math.min(1, Math.max(0, v)), E = v => { v = cl(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, rnd = () => (c.rnd || Math.random)();
  const SAFE = c.safeMax ?? 5, F = () => c.floor, S = { fallen: [], safe: false, walked: 0, next: 0, n: -1, px: player.x, pz: player.z, fall: null, pick: null, said: {} };
  const box = new THREE.Box3(), w1 = V(0, 0, 0), w2 = V(0, 0, 0), SQ = new THREE.Quaternion(), SE = new THREE.Euler(0, 0, 0, 'YXZ'), SP = V(0, 0, 0), SN = V(0, 0, 0), UP = V(0, 1, 0), q1 = new THREE.Quaternion();
  const ok = (x, z, but) => c.free(x, z, 0.12) && !nogo(x, z) && !tall(x, z) && !S.fallen.some(f => f !== but && Math.hypot(f.x - x, f.z - z) < 0.12);
  /* A thing's place in the world, whatever holds it. */
  const put = (m, p) => { m.position.copy(p); m.parent.worldToLocal(m.position); }, where = (m, to = V(0, 0, 0)) => m.getWorldPosition(to);
  /** Lifts it so that its lowest point is on the floor, and tells how much that was. */
  const onFloor = m => { m.updateWorldMatrix(true, true); box.setFromObject(m, true); const up = F() + 0.0015 - box.min.y; if (up > 0) { where(m, w1); w1.y += up; put(m, w1); } return up; };
  /** Sets it down: its lowest point on the floor, its middle over (x, z). */
  const settle = (m, x, z) => { m.updateWorldMatrix(true, true); box.setFromObject(m, true); where(m, w1); w1.y += F() + 0.0015 - box.min.y; if (x !== undefined) { w1.x += x - (box.min.x + box.max.x) / 2; w1.z += z - (box.min.z + box.max.z) / 2; } put(m, w1); };
  const sizeOf = m => { m.updateWorldMatrix(true, true); box.setFromObject(m, true); return { r: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2, h: box.max.y - box.min.y }; };
  /* How far it must rise to lie on the pan and not in it, in metres. */
  const M4 = new THREE.Matrix4(), ptsOf = m => m.spillPts ||= (() => { const l = []; m.traverse(o => { const P = o.geometry?.attributes.position; if (P) { const st = Math.max(1, P.count / 60 | 0); for (let i = 0; i < P.count; i += st) l.push([o, V(0, 0, 0).fromBufferAttribute(P, i)]); } }); return l; })();
  const rest = (T, m) => { m.updateWorldMatrix(true, true); T.G.updateWorldMatrix(true, false); M4.copy(T.G.matrixWorld).invert(); let lo = 9; for (const [o, q] of ptsOf(m)) lo = Math.min(lo, w1.copy(q).applyMatrix4(o.matrixWorld).applyMatrix4(M4).y); return Math.max(0, (c.pan ?? -0.0232) - lo) * T.G.scale.x; };
  let kit = null; const towel = () => kit ||= tidyKit(THREE).towel(), hand = (to = V(0, 0, 0)) => to.set(0.17, -0.42, -0.46).applyMatrix4(camera.matrixWorld);

  /* ── It falls ── */
  function fallNow(T) {
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let to = null;
    for (const [d, s] of [[1.2, 0.12], [1.1, -0.14], [1.35, 0], [0.95, 0.1], [0.8, -0.1], [0.65, 0]]) { const x = player.x + fx * d - fz * s, z = player.z + fz * d + fx * s; if (ok(x, z) && ok((x + player.x) / 2, (z + player.z) / 2) && ok(player.x + (x - player.x) * 0.75, player.z + (z - player.z) * 0.75) && ok(x + fx * 0.06, z + fz * 0.06)) { to = [x, z]; break; } }
    if (!to) return false; const m = c.pop(); if (!m) return false; const local = m.scale.x; c.parent().attach(m); S.fall = { m, t: 0, p0: where(m).clone(), q0: m.quaternion.clone(), to, fx, fz, hit: false, axis: V(fz, 0, -fx), s0: m.scale.x, size: local * c.work, local }; return true;
  }
  function falling(dt) {
    const q = S.fall, m = q.m; q.t += dt; const t = q.t, slide = E(t / 0.22), air = cl((t - 0.2) / 0.5), roll = E((t - 0.7) / 0.33), x = mix(q.p0.x, q.to[0], 0.12 * slide + 0.88 * air) + q.fx * 0.045 * roll, z = mix(q.p0.z, q.to[1], 0.12 * slide + 0.88 * air) + q.fz * 0.045 * roll;
    const y = Math.max(F() - 0.2, q.p0.y + 0.012 * slide - (q.p0.y - F()) * air * air) + (air >= 1 ? 0.018 * Math.sin(Math.PI * cl((t - 0.7) / 0.2)) : 0);
    m.scale.setScalar(mix(q.s0, q.size, E(t / 0.6))); m.quaternion.copy(q0(q)).premultiply(q1.setFromAxisAngle(q.axis, 4.2 * air + 1.3 * roll)); put(m, w2.set(x, y, z)); const up = onFloor(m); if (up > 0 && !q.hit) { q.hit = true; c.sound('tap', 0.3); }
    /* She looks down at it, if it would land below what she sees. */
    { const dist = Math.hypot(q.to[0] - player.x, q.to[1] - player.z), want = Math.atan2(F() - camera.position.y, dist) + 0.3; if (player.pitch > want) player.pitch += (want - player.pitch) * (1 - Math.exp(-dt * 6)); }
    if (t >= 1.05) { S.fall = null; settle(m); box.getCenter(w1); S.fallen.push({ m, x: w1.x, z: w1.z, size: q.size, local: q.local, missed: false }); if (!S.said.fell) { S.said.fell = true; c.say('Oops! The scoop was too full and one fell off. Tap it to scoop it back up.', 7); } }
  }
  const q0 = q => q.q0;

  /* ── A tap on one that lies on the floor ── */
  function hit(ray) { let best = null; for (const f of S.fallen) { w1.set(f.x, F() + 0.02, f.z); const r = w1.distanceTo(camera.position); if (r < 7 && Math.sqrt(ray.distanceSqToPoint(w1)) <= Math.max(0.1, 0.035 * r)) best = f; } return best; }
  function tap(ray) {
    if (S.pick || S.fall) return !!hit(ray); const f = hit(ray); if (!f) return false; if (c.busy()) return true; const T = c.tool(); if (!T) { c.say('It fell off the scoop. Take the scoop, then tap it.', 5); return true; }
    const far = Math.hypot(player.x - f.x, player.z - f.z) || 1; if (far > 2.6) { c.say('Step a little closer to it, then tap it again.', 5); return true; }
    const a0 = Math.atan2(player.x - f.x, player.z - f.z), near = Math.min(0.72, Math.max(0.6, far)); let to = null; for (const o of [0, 0.5, -0.5, 1, -1]) { const x = f.x + Math.sin(a0 + o) * near, z = f.z + Math.cos(a0 + o) * near; if (c.free(x, z, 0.2)) { to = [x, z]; break; } } if (!to) { if (far > 1.1) { c.say('Step a little closer to it, then tap it again.', 5); return true; } to = [player.x, player.z]; }
    const l = Math.hypot(f.x - to[0], f.z - to[1]) || 1, fx = (f.x - to[0]) / l, fz = (f.z - to[1]) / l, size = sizeOf(f.m), push = 0.075 + size.r, canMiss = !f.missed && ok(f.x + fx * (push + size.r), f.z + fz * (push + size.r), f) && ok(f.x + fx * push * 0.5, f.z + fz * push * 0.5, f);
    S.pick = { f, T, t: 0, mode: f.missed ? 'towel' : canMiss && rnd() < 0.4 ? 'miss' : 'scoop', x0: player.x, z0: player.z, to, fx, fz, r: size.r, h: size.h, x: f.x, z: f.z, on: 0 }; c.sound('tap'); return true;
  }
  function picking(dt) {
    const q = S.pick, f = q.f, m = f.m, T = c.tool(); if (!T || T !== q.T) { if (q.held) { c.parent().attach(m); where(m, w1); w1.x = f.x; w1.z = f.z; put(m, w1); onFloor(m); } towel().hide(); S.pick = null; return; } q.t += dt; const u = q.t - 0.75;
    if (!q.began && (c.gliding?.() || q.t > 1 && Math.hypot(player.x - q.to[0], player.z - q.to[1]) > 0.3)) { towel().hide(); S.pick = null; return; }                    // she walks off before it has begun: it stays where it lies
    if (q.t < 1) { const e = E(q.t / 0.8); player.x = mix(q.x0, q.to[0], e); player.z = mix(q.z0, q.to[1], e); S.px = player.x; S.pz = player.z; }
    if (q.t < 1.4) { const k = 1 - Math.exp(-dt * 5), dx = f.x - player.x, dz = f.z - player.z, want = Math.atan2(-dx, -dz); player.yaw += Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw)) * k; player.pitch += (Math.atan2(F() + 0.05 - camera.position.y, Math.hypot(dx, dz)) - player.pitch) * k; }
    if (u < 0) return; q.began = true; const o = T.G;
    if (q.mode !== 'towel') {
      /* The pan comes down before it and slides along the floor. It goes under the dropping, or it pushes it along: never through it. */
      const miss = q.mode === 'miss', size = c.work, k = E(u / 0.55) * (1 - E((u - 1.95) / 0.6)), along = -0.12 - q.r + (0.19 + q.r) * E((u - 0.6) / 0.7), rise = 0.12 * E((u - 1.5) / 0.5), tilt = 0.32 - 0.26 * E((u - 0.35) / 0.4) + 0.1 * E((u - 1.5) / 0.4);
      SE.set(-tilt, Math.atan2(-q.fx, -q.fz), 0); SQ.setFromEuler(SE); SN.copy(T.nose).multiplyScalar(size).applyQuaternion(SQ); SP.set(q.x + q.fx * along, F() + (miss ? 0.012 : 0.004) + rise + 0.07 * (1 - E(u / 0.55)), q.z + q.fz * along).sub(SN);
      o.position.lerp(SP, k); o.quaternion.slerp(SQ, k); o.scale.setScalar(o.scale.x + (size - o.scale.x) * k); o.updateMatrixWorld(true);
      if (u > 0.6 && !q.scr) { q.scr = true; c.sound('swish', 0.6); }
      if (miss) { const d = Math.max(0, along + q.r + 0.006), was = Math.hypot(f.x - q.x, f.z - q.z); if (d > was) { f.x = q.x + q.fx * d; f.z = q.z + q.fz * d; m.rotateOnWorldAxis(w2.set(q.fz, 0, -q.fx), 0.5 * (d - was) / Math.max(0.01, q.r)); settle(m, f.x, f.z); } if (u > 2.6) { f.missed = true; S.pick = null; c.say('Almost! It rolled away. Tap it again: a paper towel always gets it.', 6); } return; }
      if (!q.on) { where(m, w1); w1.y = F(); put(m, w1); onFloor(m); { const under = cl((along + q.r) / (1.8 * q.r)), up = under > 0 ? rest(T, m) * under : 0; if (up > 0) { where(m, w1); w1.y += Math.min(up, 0.03); put(m, w1); } } if (u >= 1.32) { q.on = 1e-6; q.held = true; o.attach(m); q.from = m.position.clone(); q.turn = m.quaternion.clone(); q.seat = c.seat(T); q.n = c.pile().length; c.sound('rustle', 0.5); } }
      else if (!q.got) { q.on += dt; const e = E(q.on / 0.35); m.position.lerpVectors(q.from, q.seat, e); m.position.y += 0.012 * Math.sin(Math.PI * e); SQ.setFromAxisAngle(UP, q.n * 1.9); m.quaternion.slerpQuaternions(q.turn, SQ, e); m.position.y += rest(T, m) / o.scale.x; if (q.on > 0.42) backOn(q, T); }
      if (u > 2.6) S.pick = null; return;
    }
    /* The paper towel: it comes down round the dropping, gathers under it along the floor, carries it over the scoop and lets it out there. */
    const tw = towel(), tm = tw.m, big = Math.max(1, Math.hypot(q.r, q.h / 2) * 1.25 / 0.034, q.h * 1.15 / 0.07), R = 0.036 * big; if (tm.parent !== c.parent()) c.parent().add(tm); camera.updateMatrixWorld(); o.updateMatrixWorld(true);
    const down = E(u / 0.8), shut = E((u - 0.8) / 0.5), lift = E((u - 1.35) / 1.15), low = E((u - 2.5) / 0.3), open = E((u - 2.85) / 0.3), home = E((u - 3.4) / 0.55), ball = u < 2.85 ? mix(0.58, 1, shut) : mix(1, 0.66, open) + 0.34 * E((u - 3.25) / 0.2);
    const rho = o.scale.x / c.work, seatW = w2.copy(q.seatL ||= c.seat(T)).applyMatrix4(o.matrixWorld), H = hand(SN), over = SP.set(seatW.x, seatW.y + (0.03 + R) * rho, seatW.z);
    w1.set(q.x, F() + 0.002 + 2 * R * (1 - shut) * 0.55, q.z); if (down < 1) w1.set(mix(H.x, q.x, down), mix(H.y, w1.y, down) + 0.1 * Math.sin(Math.PI * down), mix(H.z, q.z, down));
    if (lift > 0) { w1.lerp(over.clone().setY(over.y + 0.05 * rho * (1 - low)), lift); w1.y += 0.07 * Math.sin(Math.PI * lift); } if (home > 0) w1.lerp(H, home);
    tm.visible = u < 3.95; put(tm, w1); tm.rotation.set(0, Math.atan2(q.fx, q.fz), 0); tm.scale.setScalar(big * mix(0.5, 1, down) * mix(1, rho, lift) * mix(1, 0.6, home)); tw.shape({ wave: 0.5 * (1 - down), ball, time: q.t });
    if (u > 0.85 && !q.scr) { q.scr = true; c.sound('rustle', 0.8); }
    if (u >= 1.3 && !q.held) { q.held = true; tm.attach(m); q.in0 = m.position.clone(); }                                                                            // it is inside now, and goes where the towel goes
    if (q.held && !q.got) { if (u < 2.85) { m.position.lerp(w2.set(0, Math.max(0.004, 0.036 - q.h / 2 / big), 0), 0.2); onFloor(m); } else if (!q.out) { q.out = true; o.attach(m); q.sc0 = m.scale.x; q.from = m.position.clone(); q.turn = m.quaternion.clone(); q.seat = c.seat(T); q.n = c.pile().length; c.sound('tap', 0.4); } }
    if (q.out && !q.got) { q.on += dt; const e = E(q.on / 0.3); m.position.lerpVectors(q.from, q.seat, e); SQ.setFromAxisAngle(UP, q.n * 1.9); m.quaternion.slerpQuaternions(q.turn, SQ, e); m.scale.setScalar(mix(q.sc0, f.local, e)); m.position.y += rest(T, m) / o.scale.x; if (q.on > 0.34) backOn(q, T); }
    if (u >= 3.95) { tw.hide(); S.pick = null; }
  }
  /** Onto the scoop, at the next seat, lying on the pan or on the others. */
  function load(T, m) { c.back(T, m); m.position.y += rest(T, m) / T.G.scale.x; }
  function backOn(q, T) { q.got = true; S.fallen.splice(S.fallen.indexOf(q.f), 1); q.f.m.scale.setScalar(q.f.local); load(T, q.f.m); S.safe = true; if (!S.said.back) { S.said.back = true; c.say('Back on the scoop! It is packed down now, nothing more will fall. Off to the can!', 6); } }

  /** Every frame, after the scoop has been put in her hand. */
  function step(dt) {
    const d = Math.hypot(player.x - S.px, player.z - S.pz); S.px = player.x; S.pz = player.z; const n = c.pile().length; if (!n && !S.fallen.length && !S.fall && !S.pick) S.safe = false;
    if (S.fall) return falling(dt); if (S.pick) return picking(dt);
    if (n !== S.n) { S.n = n; S.walked = 0; S.next = (3 + 6 * rnd()) / Math.max(1, n - SAFE) ** 0.7; }
    if (n <= SAFE || S.safe || S.fallen.length || d < 1e-4 || d > 0.5 || c.busy()) return; const T = c.tool(); if (!T) return; S.walked += d; if (S.walked >= S.next) { if (!fallNow(T)) S.walked = Math.max(0, S.next - 0.6); }
  }
  return { S, c, step, tap, load, get fallen() { return S.fallen; }, get busy() { return !!(S.fall || S.pick); }, towel };
}
