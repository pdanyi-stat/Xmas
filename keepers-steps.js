/* ════════════════════════════════════════════════════════════════════
   STUCK ON THE STEPS
   A rare little rescue. Wheels and steps don't mix: once in a while the house turtle rolls after
   her when she goes down to the basement, and hangs on the first step until she is back. It is
   never hurt. She calms it, frees its wheels, turns it round, brings it up, tries the wheels, and
   closes the little gate that keeps it off the steps from then on.
   What is kept: one row in the clinic's own list, "stairs rescued".
   ════════════════════════════════════════════════════════════════════ */
export function steps(k) {
  const { THREE, c, F, K, box, soft, put, group, gates, house, name, note, say, hands, calmNow, soften } = k, { clamp, lerp } = THREE.MathUtils, { player, camera } = c, V = (x, y, z) => new THREE.Vector3(x, y, z), ease = q => q * q * (3 - 2 * q);
  // The way down begins behind the kitchen wall. The first tread lies 2 cm below the floor and ends at EDGE; the next one is 18 cm lower and 28 cm deep
  const X = 12.98, Z0 = -6.56, WALL = -6.4, EDGE = -6.84, WHEEL = 1.9, HANG = { z: EDGE + 0.006, tip: 0.6 }, TOP = { z: -6.02, y: 0 }, STAND = { x: X, z: -5.42, yaw: 0, pitch: -0.7 };
  const S = { at: HANG.z, on: false, plan: false, told: 0, done: !!k.rows().some(q => q[1] === 'stairs rescued'), last: -1, p: V(X, F, HANG.z), yaw: Math.PI, tip: HANG.tip, roll: 0, spin: 0, open: 0, t: 0, wait: 0 }, force = c.trial === 'clinic' && +new URLSearchParams(location.search).get('day') === 11;
  let gate = null, shade = null;
  /** The little gate at the top of the steps. It opens by itself for her, whichever way she comes. */
  function build() {
    if (gate) return; gate = new THREE.Group(); gate.position.set(X + 0.41, F, WALL + 0.055); const G = k.pack(() => { for (const y of [0.05, 0.4]) soft(K.white, -0.8, -0.02, y, y + 0.035, -0.014, 0.014, 0.005); for (let i = 0; i < 9; i++) soft(K.white, -0.785 + i * 0.092, -0.767 + i * 0.092, 0.08, 0.405, -0.008, 0.008, 0.004); soft(K.mint, -0.6, -0.22, 0.17, 0.33, 0.009, 0.015, 0.004); put(K.orange, new THREE.SphereGeometry(0.019, 16, 12), -0.755, 0.455, 0); put(K.steel, new THREE.CylinderGeometry(0.01, 0.01, 0.44, 12), 0, 0.22, 0); }); gate.add(G); gates.add(gate);
    const p = k.paper(320, 134, g => { g.fillStyle = '#eafaf6'; g.beginPath(); g.roundRect(3, 3, 314, 128, 26); g.fill(); g.fillStyle = '#1f6e59'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 54px Fredoka, "IBM Plex Sans", sans-serif'; g.fillText('No wheels', 160, 46); g.fillText('on steps!', 160, 96); }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), new THREE.MeshBasicMaterial({ map: p.t, transparent: true })); m.position.set(-0.41, 0.25, 0.0165); gate.add(m);
    gates.add(k.pack(() => soft(K.steel, X - 0.43, X + 0.43, F - 0.19, F + 0.002, -6.5, WALL + 0.004, 0.003)));   // the sill, so that no gap shows when she leans over it
    shade = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.38).rotateX(-Math.PI / 2), soften(0.6)); shade.visible = false; gates.add(shade); swing(0);
  }
  function swing(open) { S.open = open; gate.rotation.y = 1.72 * ease(open); }
  if (S.done) build();
  const near = () => Math.abs(player.x - X) < 1 && player.z < -4 && player.z > -9 && player.x > 12;
  function place() { const h = house(), G = h.G; h.S.held = true; h.S.at = 'keep'; if (G.parent !== k.stage) h.into('keep'); G.visible = true; G.position.copy(S.p); h.S.yaw = S.yaw; h.t.face(S.yaw); G.rotation.order = 'YXZ'; G.rotation.x = S.tip; G.rotation.z = S.roll; shade.visible = S.tip < 0.1; shade.position.set(S.p.x, S.p.y + 0.005, S.p.z); }
  /* It rolls on its two wheels. s: where they stand, tip: how far its nose points down. The rest follows from that, so the wheels never leave the stone or sink into it. */
  const rung = z => { const q = Z0 - z, r = WHEEL * house().G.scale.x; return q <= 0 ? 0 : q < Math.sqrt(r * r - (r - 0.02) ** 2) ? Math.sqrt(r * r - q * q) - r : z < EDGE + 0.04 ? -0.0165 : -0.02; };
  function roll(s, tip) { const k = house().G.scale.x, hub = house().t.HUB(1), y = hub.y * Math.cos(tip) - hub.z * Math.sin(tip), z = hub.y * Math.sin(tip) + hub.z * Math.cos(tip); S.at = s; S.tip = tip; S.p.set(X, F + rung(s) + (WHEEL - y) * k, s + z * k); }
  const flat = () => TOP.z - house().t.HUB(1).z * house().G.scale.x;
  /** Back up over the edge: its belly slides on the edge first, then the front comes up, over the edge and over the sill. */
  const tipAt = s => { const d = s - EDGE; return d < 0.055 ? Math.min(HANG.tip, Math.atan(0.0055 / Math.max(0.004, d - 0.006))) : lerp(0.16, -0.07, ease(clamp((d - 0.055) / 0.09, 0, 1))) + 0.07 * ease(clamp((d - 0.58) / 0.14, 0, 1)); };
  function begin() {
    const h = house(); build(); Object.assign(S, { on: true, plan: false, t: 0, wait: 0, yaw: Math.PI, roll: 0, spin: 5, aside: false }); roll(HANG.z, HANG.tip); h.t.T.calm = true; h.t.T.sleep = 0; h.S.nap = 0; swing(1); place(); c.sound('tap'); setTimeout(() => S.on && c.sound('clatter'), 350); say(`Clatter! What was that? ${name()} tried to come down after you!`, 6);
  }
  function finish() { const h = house(); S.on = false; S.shut = true; S.tail = 1.5; S.done = true; S.last = Date.now(); note('stairs rescued'); h.t.T.calm = false; h.G.rotation.set(0, S.yaw, 0); shade.visible = false; h.S.held = false; h.put(S.p.x, S.p.z, S.yaw); h.S.trail = [[player.x, player.z]]; h.S.out = true; h.t.act('dance'); c.chime([523, 659, 784, 1047]); say(`Not a scratch! From now on the little gate keeps ${name()} safe. It opens by itself for you.`, 8); }
  // Where she leans for each part: the eye's height and place, what it looks at, and how much must fit
  const LEAN = [[0.9, -6.22, -0.1, -6.8, 0.6, 0.42], [1.12, -5.62, -0.02, -6.4, 0.7, 0.86], [0.74, -5.3, 0.06, -6.02, 0.56, 0.4], [1.3, -4.7, 0.16, -5.98, 1.25, 0.86]], view = () => { const [ey, ez, y, z, w, h] = LEAN[hands().H.list?.[hands().H.i]?.lean || 0], k = Math.max(0, 1 / Math.min(1, camera.aspect) - 1); return { x: X, y: F + y, z, yaw: 0, w, h, from: STAND, eye: [X + 0.04, F + ey + k * 0.3, ez + k * 0.25] }; };
  function help() {
    const h = house(), T = h.t.T, wheel = s => h.G.localToWorld(h.t.HUB(s)); hands().start([
      { kind: 'hold', time: 1.8, at: () => V(X + 0.2, F - 0.02, EDGE + 0.05), text: () => `It is only a bit scared. Rest a finger beside ${name()}.`, sound: 0, end: () => { S.spin = 0; c.sound('tap'); h.t.act('tilt'); } },
      { kind: 'pull', lean: 1, soft: true, time: 3, at: q => V(X, F + 0.12, lerp(HANG.z, flat(), q)), text: 'Its front slipped off the edge. Roll it back up, slowly.', set: q => { const s = lerp(HANG.z, flat(), q); roll(s, tipAt(s)); }, end: () => { roll(flat(), 0); S.p.set(X, F, TOP.z); c.sound('tap'); } },
      { kind: 'twist', lean: 2, turns: 0.9, at: () => V(X, F + 0.1, TOP.z), text: 'Now turn it around, so that it looks up at you.', set: q => { S.yaw = Math.PI * (1 - q); S.tip = 0; }, end: () => h.t.act('wiggle') },
      { kind: 'flick', lean: 2, at: () => wheel(1), text: 'Safe! Give its wheel a spin. Does it still run?', spin: a => { S.turn = (S.turn || 0) + a; T.speed = 0; h.t.gear.cart.children.forEach(q => { if (q.position.x > 1 && q.position.z < 0) q.rotation.x += a; }); if (S.turn > 1.6) { S.turn = 0; c.sound('tap'); } }, end: () => { c.chime([659, 784, 988]); h.t.act('proud'); S.aside = true; } },
      { kind: 'pull', lean: 3, time: 1.6, at: q => { const a = 1.72 * (1 - q); return V(X + 0.41 - 0.755 * Math.cos(a), F + 0.455, WALL + 0.055 + 0.755 * Math.sin(a)); }, text: 'Good wheels! Now close the little gate.', set: q => { gate.rotation.y = 1.72 * (1 - q); }, end: () => { S.open = 0; } },
    ], view, finish);
  }
  /** Every picture. where: the place she is in ('keep', 'stairs' and so on). */
  function step(dt, where) {
    const h = house(); if (gate && !S.on) { if (S.shut && (player.z > -4.9 || player.z < -5.6 || c.climbing() || k.led())) S.shut = false; const want = !S.shut && near() && (c.climbing() || Math.cos(player.yaw) > 0.5 && player.z < -5.2 || player.z < WALL || k.led()) && !S.shut ? 1 : 0, v = clamp(S.open + (want ? dt : -dt) / 0.45, 0, 1); if (v !== S.open) { if (!S.open || !v) c.sound('click'); swing(v); } }
    if (!h) return; if (where === 'off') { if (S.on) stop(); S.plan = false; return; }
    // Down in the basement: does it try to follow this time?
    if (where === 'stairs' && S.was === 'keep' && player.x < 14) { const today = new Date().toDateString() === new Date(k.rows().filter(q => q[1] === 'stairs rescued').at(-1)?.[0] ?? 0).toDateString(); S.plan = h.S.at === 'keep' && h.S.out && !h.S.stay && !h.S.held && (force && !S.done || !today && Math.random() < (S.done ? 0.02 : 0.25)); }
    S.was = where; if (S.plan && player.x > 28) { if (!calmNow(true)) S.plan = false; else { h.S.gone = true; k.ready(); } } if (!S.plan && !S.on) h.S.gone = false;
    if (S.plan && where !== 'stairs' && where !== 'keep') { S.plan = false; return; }
    if (S.plan && where === 'keep' && h.S.gone) { S.wait += dt; if (c.climbing() || c.gliding() || player.z < -5.7) S.wait = 0; if (S.wait > 0.5 && !hands()) k.ready(); else if (S.wait > 0.5) { S.wait = 0; h.S.gone = false; if (calmNow()) begin(); else S.plan = false; } }
    if (S.tail > 0 && !S.on) { S.tail -= dt; hands().H.step(dt); } if (!S.on) return; if (!calmNow(true)) return stop(); S.t += dt; const H = hands(); if (S.spin) { h.t.T.speed = S.spin * (0.6 + 0.4 * Math.sin(S.t * 9)); S.roll = 0.012 * Math.sin(S.t * 11); if (!h.t.T.act && Math.random() < dt / 5) h.t.act('sniff'); } else { const v = (S.at - (S.from ?? S.at)) / Math.max(dt, 0.001); h.t.T.speed = clamp(-v * 33, -9, 0); } S.from = S.at; if (S.aside) { const dx = X - 0.74 - S.p.x, to = dx < -0.02 ? -1.45 : 0.5; S.yaw += clamp(to - S.yaw, -2.6 * dt, 2.6 * dt); if (dx < -0.02 && S.yaw < -0.9) { S.p.x += Math.max(dx, -0.42 * dt); h.t.T.speed = 14; } }   // out of the little gate's way
    h.t.T.hasLook = true; h.t.T.look.set(player.x, player.y + player.eye, player.z); h.t.step(dt); place(); S.left = where === 'keep' ? 0 : (S.left || 0) + dt; if (where !== 'keep') H.card.show(null); if (S.left > 4 || S.t > 300 && !H.busy) return stop();   // she has other plans: it frees itself, and the way down is open again
    if (where === 'keep' && player.z > -6.6 && !k.inWard()) { H.H.step(dt); H.card.show(c.paused?.() || c.gliding() && !H.busy ? null : guide()); }
  }
  /** Something else needs her: it is simply back on the floor. */
  function stop() { const h = house(); S.on = false; hands().stop(); hands().card.show(null); shade.visible = false; h.G.rotation.set(0, 0, 0); h.t.T.calm = false; h.S.held = false; h.put(X, -5.8, 0); h.S.lost = true; swing(0); }
  function guide() { const n = name(), H = hands(), is = (text, w, f) => ({ head: 'Stuck on the steps', text, go: w && [w, f, true] }); if (H.busy) return H.here() ? { ...is(H.H.text), steps: 5, n: H.H.i } : is(`${n} is waiting on the steps.`, 'Go back', () => c.stroll(STAND)); return is(`${n} is stuck on the basement steps! It isn\u2019t hurt.`, 'Help it up', () => { c.stroll(STAND, help); }); }
  /** A tap on the open doorway while it hangs there: she comes to help instead of walking down. */
  function tap(ray) { if (!S.on) return false; const t = (WALL - ray.origin.z) / ray.direction.z, x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t - F; if (!(ray.direction.z < 0 && t > 0 && Math.abs(x - X) < 0.55 && y > -0.6 && y < 2.2)) return false; if (!hands().busy) c.stroll(STAND, help); return true; }
  return { S, step, tap, view: () => hands().busy && hands().here() ? view() : null, begin, help, guide, STAND, get on() { return S.on; }, get gate() { return gate; } };
}
