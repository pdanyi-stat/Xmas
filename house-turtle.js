/* ════════════════════════════════════════════════════════════════════
   THE HOUSE TURTLE
   Once it has its wheels, the rescue turtle comes along. It rolls the very way she walked, so it
   can never get lost or stuck, and gives way to her: into every room and through every airlock.
   A tap lets it stay, the next tap calls it along again. Only steps and the snowy outside are not
   for it, nor the viper room while a viper is out of its home: there it waits by the door. At night it sleeps in its clinic log.
   ════════════════════════════════════════════════════════════════════ */
import { anatomy } from './clinic-bodies.js?v=1';
import { rescueTurtle } from './clinic-turtle.js?v=7';
export function houseTurtle({ c, F, rooms, made, colors, name, lit, others }) {
  const { THREE, player, camera, solids } = c, { clamp } = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z), turn = (a, b, q) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * q, R = 0.17;
  // A little larger than life, to be found on a wide floor
  const t = rescueTurtle(THREE, anatomy(THREE), { texture: (k, color, repeat) => c.toTexture(k, color, repeat) }), G = t.G, S = { stay: false, zone: '', at: 'hall', trail: [], told: {}, idle: 0, by: 0, size: 0.0185, mode: 'roam', path: null, away: null, look: 0, i: 0, wait: 2, v: 0, yaw: 0, hello: 25, aside: 0, met: false, stuck: 0 }; G.scale.setScalar(0.0185); G.visible = false; G.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); c.scene.add(G);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: c.halo, color: '#0a0806', transparent: true, opacity: 0.6, depthWrite: false })); dark.visible = false; c.scene.add(dark);
  /* The halls are dim, and it carries no lamp: its colors glow a little by themselves. */
  function lift() { G.traverse(o => { const m = o.material; if (m?.isMeshStandardMaterial && !m.userData.lit) { m.userData.lit = true; m.emissive.set(m.map ? '#ffffff' : m.color); m.emissiveMap = m.map; m.emissiveIntensity = 0.34; m.needsUpdate = true; } }); }
  function dress() { const [style, ...l] = made() || ['flower', 3]; t.wear('cart', style, l.map(i => colors[i]?.[1] || '#4aa8ea')); t.gear.cart.visible = true; t.gear.foot.visible = t.gear.tape.visible = false; t.G.traverse(o => { o.castShadow = false; }); lift(); }
  dress();
  const ZD = -2.98, spotsAll = c.nodes, p = G.position, away = () => Math.hypot(player.x - p.x, player.z - p.z), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Where it may go. Hall: everything before the front doors. Keepers' side: the passage, the kitchen and the clinic, but not the opening to the stairs. */
  const indoors = (x, z) => z < c.indoor - 0.9 && z > -9 && Math.abs(x) < 9, passage = (x, z) => x > 8.6 && x < 12.4 && Math.abs(z - ZD) < 0.55, behind = (x, z) => x > 12 && x < 19.1 && z > -17 && z < 4.4 && !(x < 14 && z < -6.05), lock = (x, z) => Math.abs(x) < 0.95 && z < -6.6 && z > -11.7, clear = (x, z) => !solids.some(s => s.on !== false && x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R);
  const free = (x, z) => indoors(x, z) && clear(x, z), good = (at, x, z) => passage(x, z) || lock(x, z) || (at === 'hall' ? indoors(x, z) : at === 'keep' ? behind(x, z) : !!rooms[at].free(x, z, R)), spots = spotsAll.filter(([x, z]) => free(x, z));
  /* Outside the hall there are no lamps for its kind of colors, so it brings two. */
  const lamps = new THREE.Group(); { const h = new THREE.HemisphereLight('#fff8ec', '#a8927a', 1.5), d = new THREE.DirectionalLight('#fff3e0', 1.5); d.position.set(0.5, 5, 2); lamps.add(h, d, d.target); lamps.visible = false; lamps.userData = [h, d]; }
  const WHY = { stairs: n => `Wheels and steps don\u2019t mix. ${n} waits up here for you.`, vault: n => `A viper is out of its home. ${n} waits by the door until it is safely back.`, out: n => `${n} is an indoor turtle. It waits inside, where it is warm.` };
  function seen(x, z) { const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz) || 1; return d < 16 && (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.35; }
  function go(x, z, mode) { const w = free(x, z) && c.route([p.x, p.z], [x, z]); if (!w || !w.every(q => indoors(...q))) return false; S.path = w.slice(1); S.i = 0; S.mode = mode; S.stuck = 0; return true; }
  /** Into the room she is in: from now on it is drawn there. In the hall it is a little larger than life, to be found on the wide floor. */
  function into(at) { S.at = at; const to = rooms[at].scene(); to.add(G, dark); if (at !== 'hall') to.add(lamps); S.size = at === 'keep' ? 0.0142 : 0.0185; G.scale.setScalar(S.size); }
  function put(x, z, yaw = S.yaw) { p.set(x, F, z); G.rotation.x = G.rotation.z = 0; S.yaw = yaw; S.path = null; S.v = 0; S.by = 0; }
  /** Somewhere near her where she isn't looking, with a free way to her. */
  function appear() {
    const at = S.zone, l = [], a0 = player.yaw; into(at); for (const r of [1.5, 2.2, 3]) for (const o of [0, 0.5, -0.5, 1, -1]) { const x = player.x + r * Math.sin(a0 + o), z = player.z + r * Math.cos(a0 + o); if (good(at, x, z) && clear(x, z) && straight(x, z, player.x, player.z)) l.push([x, z]); }
    if (!l.length) l.push(...S.trail.filter(q => far(q, [player.x, player.z]) > 0.7).slice(-1)); if (!l.length) for (const a of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = player.x + 0.8 * Math.sin(a0 + a), z = player.z + 0.8 * Math.cos(a0 + a); if (good(at, x, z) && clear(x, z)) { l.push([x, z]); break; } } if (!l.length) return false;
    put(...l[0], Math.atan2(player.x - l[0][0], player.z - l[0][1])); S.trail = [[player.x, player.z]]; return true;
  }
  function straight(x, z, X, Z) { const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.1); for (let i = 1; i < n; i++) { const a = x + (X - x) * i / n, b = z + (Z - z) * i / n; if (!clear(a, b)) return false; } return true; }
  const DOORS = [[14.1, 0.69], [14.95, -6.48], [14.85, -11.66], [-14.6, -15.85], [-11, -15.85]];      // it stays close through these, so that no door shuts between them
  /** A place about a step from her where she can see it. */
  function meet() { const a = Math.atan2(-Math.sin(player.yaw), -Math.cos(player.yaw)), l = [0.62, -0.62, 0.95, -0.95, 1.35, -1.35].map(o => [player.x + 1.12 * Math.sin(a + o), player.z + 1.12 * Math.cos(a + o)]).filter(q => good(S.at, ...q) && clear(...q) && !blocked(...q)); for (const q of l.sort((u, v) => far(u, [p.x, p.z]) - far(v, [p.x, p.z]))) { if (straight(p.x, p.z, ...q) && apart(p.x, p.z, ...q)) return [q]; const m = Math.atan2(p.x - player.x, p.z - player.z), e = Math.atan2(q[0] - player.x, q[1] - player.z), d = Math.atan2(Math.sin(e - m), Math.cos(e - m)), arc = []; let ok = true; for (let i = 1; i < 5; i++) { const w = m + d * i / 5, x = player.x + 1.05 * Math.sin(w), z = player.z + 1.05 * Math.cos(w); if (!good(S.at, x, z) || !clear(x, z)) ok = false; arc.push([x, z]); } if (ok) return [...arc, q]; } return null; }
  const apart = (x, z, X, Z) => { const n = 8; for (let i = 0; i <= n; i++) if (Math.hypot(x + (X - x) * i / n - player.x, z + (Z - z) * i / n - player.z) < 0.7) return false; return true; }, blocked = (x, z) => others().some(([a, b, r]) => Math.hypot(x - a, z - b) < r + R);
  /** The nearest place where it is in nobody's way: not on the little cart's road, and not at her feet. */
  function refuge() { let best = null, low = 9; for (const r of [0.25, 0.4, 0.6, 0.85, 1.15, 1.5]) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = p.x + r * Math.sin(a), z = p.z + r * Math.cos(a), w = r + Math.max(0, 0.8 - Math.hypot(x - player.x, z - player.z)) * 2; if (w < low && good(S.at, x, z) && clear(x, z) && !blocked(x, z) && straight(p.x, p.z, x, z)) { low = w; best = [x, z]; } } return best; }
  /** Rolls towards a point. Gives back how far it still is. */
  function roll(q, want, dt) { const T = t.T, dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz), off = Math.atan2(Math.sin(Math.atan2(dx, dz) - S.yaw), Math.cos(Math.atan2(dx, dz) - S.yaw)); S.v += (want * (Math.abs(off) > 0.8 ? 0.12 : 1) - S.v) * (1 - Math.exp(-dt * 5)); S.yaw += clamp(off, -4.2 * dt, 4.2 * dt); const v = Math.min(S.v * dt, l); p.x += Math.sin(S.yaw) * v; p.z += Math.cos(S.yaw) * v; T.speed = S.v / 0.0185 + (Math.abs(off) > 0.5 ? 1.5 : 0); return l; }
  const hush = {}; function tell(why) { if (hush[why]) return; hush[why] = true; c.say(WHY[why](name())); }

  /** zone: where she is. The names in rooms are places it may come along to; stairs, vault and out are not. */
  function step(dt, zone) {
    const on = zone !== 'off'; if (!on) { G.visible = dark.visible = lamps.visible = false; S.out = false; S.zone = zone; return; } const was = S.zone; S.zone = zone; const home = zone in rooms, at = home ? zone : S.at, T = t.T;
    lamps.visible = S.at !== 'hall' && !(S.at === 'keep' && lit()); if (lamps.visible) { const k = 0.3 + 1.2 * rooms[S.at].day(); lamps.userData[0].intensity = lamps.userData[1].intensity = k; } if (S.gone) { G.visible = dark.visible = false; return; } if (S.held) { G.visible = !S.twin; dark.visible = false; return; } if (!S.out) { if (!home || !appear()) { G.visible = dark.visible = false; return; } S.out = true; S.idle = 0; if (!hush.hi && !S.stay) { hush.hi = true; c.say(`${name()} comes along with you! Tap it if it should stay.`, 7); } }
    // Her steps are its way
    const now = [player.x, player.z], L = S.trail, last = L.at(-1); if (!home && was !== zone && !S.stay && away() < 9) tell(zone); if (home && good(at, ...now)) { if (!last || far(last, now) > 0.18) { if (!last || far(last, now) > 1.3 || at !== S.at && far(now, [p.x, p.z]) > 4) S.lost = true; L.push(now); if (L.length > 160) L.shift(); } }
    if (home && at !== S.at && !S.stay) { if (S.lost || away() > 3) S.lost = true; else { into(at); const q = away(); if (q > 0.62) put(player.x + (p.x - player.x) / q * 0.62, player.z + (p.z - player.z) / q * 0.62); S.trail = [now]; } }   // while the doors are shut it is right behind her
    if (S.lost) { S.lost = false; if (!S.stay) { if (at === S.at && away() < 7 && straight(p.x, p.z, ...now)) S.trail = [now]; else { const w = at === S.at && away() < 14 && c.route([p.x, p.z], now); if (w && w.every(q => good(at, ...q)) && !(seen(p.x, p.z) && away() > 6)) S.trail = w.slice(1); else { S.trail = [now]; if (!appear()) { S.out = false; return; } } } } else S.trail = [now]; }
    const d = away(), show = d < 16 && (home ? S.at === zone : zone === 'out' ? S.at === 'hall' : zone === 'vault' ? S.at === 'keep' : player.x < 28); G.visible = dark.visible = show; T.speed = 0; if (!S.stay) along(dt, home, now, d); else if (S.at === 'hall') { S.hello -= dt; explore(dt, d, show); } else { S.nap = (S.idle += dt) > 20 ? 1 : 0; }
    // She always has the right of way, and so does the little cart
    for (const [x0, z0, r] of [[player.x, player.z, 0.6], ...others().map(q => [q[0], q[1], q[2] + R])]) { const e = Math.hypot(p.x - x0, p.z - z0); if (e < r && !(S.mode === 'through')) { const k = Math.min(0.05, (r - e) * 3.4 * dt + 0.002), a = Math.atan2(p.x - x0, p.z - z0); for (const o of [0, 0.9, -0.9, 1.7, -1.7]) { const x = p.x + k * Math.sin(a + o), z = p.z + k * Math.cos(a + o); if (good(S.at, x, z) && clear(x, z)) { p.x = x; p.z = z; T.speed = Math.max(T.speed, 3); break; } } } }
    T.sleep += ((S.nap ? 1 : 0) - T.sleep) * (1 - Math.exp(-dt * 1.5)); if (show) { T.hasLook = d < 5; T.look.set(player.x, player.y + player.eye, player.z); t.face(S.yaw); t.step(dt); dark.position.set(p.x, F + 0.006, p.z); dark.rotation.y = S.yaw; dark.scale.setScalar(S.size / 0.0185); }
  }
  /** Behind her, on the line of her own steps. When she stands still it rolls up beside her. */
  function along(dt, home, now, d) {
    const L = S.trail; S.nap = 0; S.mode = 'along';
    // The little cart is coming: out of its road first, and wait there until it is past
    if (!S.away && home && blocked(p.x, p.z) && (S.look -= dt) < 0) { S.look = 0.15; S.away = refuge(); S.awt = 0; if (S.away) { S.path = null; S.trail = [now]; } }
    if (S.away) { if (roll(S.away, 1.1, dt) < 0.06 || (S.awt += dt) > 3) { S.away = null; S.v = 0; S.by = far(now, [p.x, p.z]) < 2.2 ? 1 : 0; S.stood = now; } return; } if (L.length && others().length && !S.by) { const q = L.find(q => far(q, [p.x, p.z]) > 0.2) || L[0], l = far(q, [p.x, p.z]) || 1, e = Math.min(l, 0.3) / l; if (blocked(p.x + (q[0] - p.x) * e, p.z + (q[1] - p.z) * e) && !blocked(p.x, p.z)) { S.v = 0; S.idle += dt; return; } }
    if (S.path) { const q = S.path[0]; if (home && far(now, S.stood) > 0.55) { S.path = null; S.by = 0; S.trail = straight(p.x, p.z, ...now) ? [now] : (c.route([p.x, p.z], now) || [0, now]).slice(1); } else if (!q) { S.path = null; S.by = 1; if (!S.met) { S.met = true; t.surprise(); } } else if (roll(q, 0.55, dt) < 0.08) S.path.shift(); return; }
    let len = 0, a = [p.x, p.z]; for (const q of L) { len += far(a, q); a = q; } const narrow = (x, z) => passage(x, z) || lock(x, z) || S.at !== 'hall' && DOORS.some(q => Math.hypot(x - q[0], z - q[1]) < 1.15), tight = narrow(...now) || narrow(p.x, p.z), gap = !home ? S.zone === 'stairs' ? 0.55 : 0.8 : tight ? 0.66 : 0.95; if (tight) S.mode = 'through';
    if (len > 5 && !seen(p.x, p.z) && home) { while (L.length > 2 && len > 2.6) { len -= far([p.x, p.z], L[0]); const q = L.shift(); put(q[0], q[1], Math.atan2(L[0][0] - q[0], L[0][1] - q[1])); } }   // too far behind, and nobody sees it hurry
    const moved = S.stood ? far(S.stood, now) : 9; if (moved > 0.12) { S.idle = 0; if (moved > 0.5) S.by = 0; S.stood = now; } else S.idle += dt;
    if (S.by) { S.v = 0; const want = Math.atan2(player.x - p.x, player.z - p.z), off = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)); if (Math.abs(off) > 0.35) { S.yaw += clamp(off, -1.6 * dt, 1.6 * dt); t.T.speed = 1.4; } if (S.idle > 26 && !t.T.act && Math.random() < dt / 14) t.act(['sniff', 'tilt', 'giggle'][Math.random() * 3 | 0]); return; }
    if (len > gap + (S.v > 0.05 ? 0 : 0.18)) { while (L.length > 1 && far([p.x, p.z], L[0]) < 0.16) L.shift(); if (L.length) roll(L[0], clamp((len - gap) * 1.9, 0.12, 2.9), dt); } else { S.v = 0; if (home && S.idle > 1.1 && !tight && d < 3 && !c.busy() && !(seen(p.x, p.z) && d < 1.7 && d > 0.75)) { const w = meet(); if (w) { S.path = w; S.stood = now; } else S.by = 1; } else if (home && S.idle > 1.1 && seen(p.x, p.z)) S.by = 1; }
  }
  /** On its own: it rolls from place to place, rests by a wall, and comes to say hello now and then. */
  function explore(dt, d, show) {
    const T = t.T; if (S.path) {
      const q = S.path[S.i]; if (!q) { S.path = null; S.v = 0; if (S.mode === 'hello') { t.surprise(); S.hello = 55 + 60 * Math.random(); S.wait = 6; } else S.wait = 2 + 7 * Math.random(); if (S.mode === 'nap') { S.wait = 18; S.nap = 1; } }
      else { const front = ((player.x - p.x) * Math.sin(S.yaw) + (player.z - p.z) * Math.cos(S.yaw)) / (d || 1), stop = d < 0.95 && front > 0.25; S.stuck = stop ? S.stuck + dt : 0; if (stop) S.v *= Math.exp(-dt * 6); else if (roll(q, S.mode === 'hello' ? 0.62 : 0.4, dt) < (S.i === S.path.length - 1 ? 0.12 : 0.3)) S.i++; if (S.stuck > 3) { S.path = null; S.wait = 0.5; } }
    } else { S.v = 0; if ((S.wait -= dt) < 0 && (!T.act || !show)) { S.nap = 0; const m = S.hello < 0 && d < 9 && meet(); if (m && go(...m.at(-1), 'hello')) return; const q = spots[Math.random() * spots.length | 0]; if (q) go(q[0] + Math.random() - 0.5, q[1] + Math.random() - 0.5, Math.random() < 0.25 ? 'nap' : 'roam') || (S.wait = 0.6); } }
  }
  const at = V(0, 0, 0);
  /** A tap on it: it is happy, and changes between coming along and staying. */
  function tap(ray) { if (!G.visible || S.held || away() > 5 || c.busy()) return false; at.copy(p); at.y += 0.06; const r = at.distanceTo(camera.position); if (Math.sqrt(ray.distanceSqToPoint(at)) > Math.max(0.12, 0.035 * r)) return false; S.nap = 0; S.path = null; S.wait = 4; S.idle = 0; S.by = 0; S.stay = !S.stay; if (!S.stay) { S.trail = [[player.x, player.z]]; S.lost = true; } t.surprise(); c.sound('tap'); c.say(S.stay ? `${name()} stays here${S.at === 'hall' ? ' and explores' : ''}. Tap it again to go together.` : `${name()} comes along!`); return true; }
  return { G, S, T: t.T, t, dark, step, tap, dress, free, good, spots, meet, go, put, into };
}
