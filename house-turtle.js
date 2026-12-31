/* ════════════════════════════════════════════════════════════════════
   THE HOUSE TURTLE
   Once it has its wheels, the rescue turtle comes along. It rolls the very way she walked, so it
   can never get lost or stuck, and gives way to her: into every room and through every airlock.
   With time it learns to guess where she is going and speeds ahead down the halls, and it learns six tricks on its wheels.
   While she stands and waits it keeps itself busy: thirty little things it does on its wheels (see IDLE).
   A tap lets it stay, the next tap calls it along again. Only steps and the snowy outside are not
   for it, nor the viper room while a viper is out of its home: there it waits by the door. At night it sleeps in its clinic log.
   With a shell brush in her hand, a tap brushes its shell instead (see THE BRUSH).
   Now and then, when it stops, it leaves a small puddle or a dropping behind (see LITTLE ACCIDENTS).
   ════════════════════════════════════════════════════════════════════ */
import { anatomy } from './clinic-bodies.js?v=2';
import { rescueTurtle } from './clinic-turtle.js?v=9';
export function houseTurtle({ c, F, rooms, made, colors, name, lit, others, rows = () => [], note }) {
  // the mop's bucket is in the way like anybody else: the turtle rolls clear of it and waits with its fun until it is gone
  const guests = others; others = () => { const t = mopOf()?.T; return t?.on && t.root?.visible && t.room === S.at ? [...guests(), [t.bucket.x, t.bucket.z, 0.24]] : guests(); };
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
  const indoors = (x, z) => z < c.indoor - 0.9 && z > -9 && Math.abs(x) < 9, passage = (x, z) => x > 8.6 && x < 12.4 && Math.abs(z - ZD) < 0.55, behind = (x, z) => x > 12 && x < 19.1 && z > -17 && z < 4.4 && !(x < 14 && z < -6.05) || x >= 19.1 && x < 24.4 && z > -17 && z < -11.72, lock = (x, z) => Math.abs(x) < 0.95 && z < -6.6 && z > -11.7, clear = (x, z) => !solids.some(s => s.on !== false && x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R);
  const free = (x, z) => indoors(x, z) && clear(x, z), good = (at, x, z) => passage(x, z) || lock(x, z) || (at === 'hall' ? indoors(x, z) : at === 'keep' ? behind(x, z) : !!rooms[at].free(x, z, R)), spots = spotsAll.filter(([x, z]) => free(x, z));
  /* Outside the hall there are no lamps for its kind of colors, so it brings two. */
  const lamps = new THREE.Group(); { const h = new THREE.HemisphereLight('#fff8ec', '#a8927a', 1.5), d = new THREE.DirectionalLight('#fff3e0', 1.5); d.position.set(0.5, 5, 2); lamps.add(h, d, d.target); lamps.visible = false; lamps.userData = [h, d]; }
  const WHY = { stairs: n => `Wheels and steps don\u2019t mix. ${n} waits up here for you.`, vault: n => `A viper is out of its home. ${n} waits by the door until it is safely back.`, out: n => `${n} is an indoor turtle. It waits inside, where it is warm.` };
  function seen(x, z) { const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz) || 1; return d < 16 && (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.35; }
  function go(x, z, mode) { const w = free(x, z) && c.route([p.x, p.z], [x, z]); if (!w || !w.every(q => indoors(...q))) return false; S.path = w.slice(1); S.i = 0; S.mode = mode; S.stuck = 0; return true; }
  /** Into the room she is in: from now on it is drawn there. In the hall it is a little larger than life, to be found on the wide floor. */
  function into(at) { S.at = at; const to = rooms[at].scene(); to.add(G, dark); if (at !== 'hall') to.add(lamps); S.size = at === 'keep' ? 0.0142 : 0.0185; G.scale.setScalar(S.size); }
  function put(x, z, yaw = S.yaw) { S.trick = S.lead = null; G.rotation.order = 'XYZ'; p.set(x, F, z); G.rotation.x = G.rotation.z = 0; S.yaw = yaw; S.path = null; S.v = 0; S.by = 0; }
  /** Somewhere near her where she isn't looking, with a free way to her. */
  function appear() {
    const at = S.zone, l = [], a0 = player.yaw; into(at); for (const r of [1.5, 2.2, 3]) for (const o of [0, 0.5, -0.5, 1, -1]) { const x = player.x + r * Math.sin(a0 + o), z = player.z + r * Math.cos(a0 + o); if (good(at, x, z) && clear(x, z) && straight(x, z, player.x, player.z)) l.push([x, z]); }
    if (!l.length) l.push(...S.trail.filter(q => far(q, [player.x, player.z]) > 0.7).slice(-1)); if (!l.length) for (const a of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = player.x + 0.8 * Math.sin(a0 + a), z = player.z + 0.8 * Math.cos(a0 + a); if (good(at, x, z) && clear(x, z)) { l.push([x, z]); break; } } if (!l.length) return false;
    put(...l[0], Math.atan2(player.x - l[0][0], player.z - l[0][1])); S.trail = [[player.x, player.z]]; return true;
  }
  function straight(x, z, X, Z) { const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.1); for (let i = 1; i < n; i++) { const a = x + (X - x) * i / n, b = z + (Z - z) * i / n; if (!clear(a, b)) return false; } return true; }
  const DOORS = [[14.1, 0.69], [14.95, -6.48], [14.85, -11.66], [19.05, -14.08], [-14.6, -15.85], [-11, -15.85]];      // it stays close through these, so that no door shuts between them
  /** A place about a step from her where she can see it. */
  function meet() { const a = Math.atan2(-Math.sin(player.yaw), -Math.cos(player.yaw)), l = [0.62, -0.62, 0.95, -0.95, 1.35, -1.35].map(o => [player.x + 1.12 * Math.sin(a + o), player.z + 1.12 * Math.cos(a + o)]).filter(q => good(S.at, ...q) && clear(...q) && !blocked(...q)); for (const q of l.sort((u, v) => far(u, [p.x, p.z]) - far(v, [p.x, p.z]))) { if (straight(p.x, p.z, ...q) && apart(p.x, p.z, ...q)) return [q]; const m = Math.atan2(p.x - player.x, p.z - player.z), e = Math.atan2(q[0] - player.x, q[1] - player.z), d = Math.atan2(Math.sin(e - m), Math.cos(e - m)), arc = []; let ok = true; for (let i = 1; i < 5; i++) { const w = m + d * i / 5, x = player.x + 1.05 * Math.sin(w), z = player.z + 1.05 * Math.cos(w); if (!good(S.at, x, z) || !clear(x, z)) ok = false; arc.push([x, z]); } if (ok) return [...arc, q]; } return null; }
  const apart = (x, z, X, Z) => { const n = 8; for (let i = 0; i <= n; i++) if (Math.hypot(x + (X - x) * i / n - player.x, z + (Z - z) * i / n - player.z) < 0.7) return false; return true; }, blocked = (x, z) => others().some(([a, b, r]) => Math.hypot(x - a, z - b) < r + R);
  /** The nearest place where it is in nobody's way: not on the little cart's road, and not at her feet. */
  function refuge() { let best = null, low = 9; for (const r of [0.25, 0.4, 0.6, 0.85, 1.15, 1.5]) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = p.x + r * Math.sin(a), z = p.z + r * Math.cos(a), w = r + Math.max(0, 0.8 - Math.hypot(x - player.x, z - player.z)) * 2; if (w < low && good(S.at, x, z) && clear(x, z) && !blocked(x, z) && straight(p.x, p.z, x, z)) { low = w; best = [x, z]; } } return best; }
  /** Rolls towards a point. Gives back how far it still is. */
  function roll(q, want, dt) { const T = t.T, dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz), off = Math.atan2(Math.sin(Math.atan2(dx, dz) - S.yaw), Math.cos(Math.atan2(dx, dz) - S.yaw)); S.v += (want * (Math.abs(off) > 0.8 ? 0.12 : 1) - S.v) * (1 - Math.exp(-dt * 5)); S.yaw += clamp(off, -4.2 * dt, 4.2 * dt); const v = Math.min(S.v * dt, l); p.x += Math.sin(S.yaw) * v; p.z += Math.cos(S.yaw) * v; T.speed = S.v / 0.0185 + (Math.abs(off) > 0.5 ? 1.5 : 0); if ((S.heard = (S.heard || 0) + v) > 0.42 && S.v > 0.04) { const far = Math.hypot(p.x - player.x, p.z - player.z); S.heard = 0; if (far < 5) { c.sound('roll', 1 - far / 6); if (S.paws = !S.paws) c.sound('claws', 1 - far / 6); } } return l; }
  const hush = {}; function tell(why) { if (hush[why]) return; hush[why] = true; c.say(WHY[why](name())); }

  /** zone: where she is. The names in rooms are places it may come along to; stairs, vault and out are not. */
  function step(dt, zone) {
    const on = zone !== 'off'; crouch(dt); if (MESS.lift) lifting(dt); if (S.scrub && (!on || S.held || S.gone || S.at !== zone)) quit(); if (!on) { G.visible = dark.visible = lamps.visible = false; S.out = false; S.zone = zone; return; } const was = S.zone; S.zone = zone; const home = zone in rooms, at = home ? zone : S.at, T = t.T;
    lamps.visible = S.at !== 'hall' && !(S.at === 'keep' && lit()); if (lamps.visible) { const k = 0.3 + 1.2 * rooms[S.at].day(); lamps.userData[0].intensity = lamps.userData[1].intensity = k; } if (S.gone) { G.visible = dark.visible = false; return; } if (S.held) { G.visible = !S.twin; dark.visible = false; return; } if (!S.out) { if (!home || !appear()) { G.visible = dark.visible = false; return; } S.out = true; S.idle = 0; if (!hush.hi && !S.stay) { hush.hi = true; c.say(`${name()} comes along with you! Tap it if it should stay.`, 7); } }
    // Her steps are its way
    const now = [player.x, player.z], L = S.trail, last = L.at(-1); if (!home && was !== zone && !S.stay && away() < 9) tell(zone); if (home && good(at, ...now)) { if (!last || far(last, now) > 0.18) { if (!last || far(last, now) > 1.3 || at !== S.at && far(now, [p.x, p.z]) > 4) S.lost = true; L.push(now); if (L.length > 160) L.shift(); } }
    if (home && at !== S.at && !S.stay) { if (S.lost || away() > 3) S.lost = true; else { into(at); const q = away(); if (q > 0.62) put(player.x + (p.x - player.x) / q * 0.62, player.z + (p.z - player.z) / q * 0.62); S.trail = [now]; } }   // while the doors are shut it is right behind her
    if (S.lost) { S.lost = false; if (!S.stay) { if (at === S.at && away() < 7 && straight(p.x, p.z, ...now)) S.trail = [now]; else { const w = at === S.at && away() < 14 && c.route([p.x, p.z], now); if (w && w.every(q => good(at, ...q)) && !(seen(p.x, p.z) && away() > 6)) S.trail = w.slice(1); else { S.trail = [now]; if (!appear()) { S.out = false; return; } } } } else S.trail = [now]; }
    const d = away(), show = d < 16 && (home ? S.at === zone : zone === 'out' ? S.at === 'hall' : zone === 'vault' ? S.at === 'keep' : player.x < 28); G.visible = dark.visible = show; T.speed = 0; if (S.scrub) { scrub(dt, now); } else if (S.trick && (!show || !home || c.busy() && S.trick.k < 0.1)) stop(); if (S.scrub) S.idle = 0; else if (S.trick) play(dt); else if (accident(dt, home, d)) S.idle = 0; else if (!S.stay) along(dt, home, now, d); else if (S.at === 'hall') { S.hello -= dt; explore(dt, d, show); } else { S.idle += dt; if (!S.trick) S.nap = S.idle > 20 ? 1 : 0; if (!S.nap && S.idle > 4 && home && S.at === zone) idle(dt, d); }
    // She always has the right of way, and so does the little cart
    for (const [x0, z0, r] of [[player.x, player.z, 0.6], ...others().map(q => [q[0], q[1], q[2] + R])]) { const e = Math.hypot(p.x - x0, p.z - z0); if (e < r && !S.trick && !S.scrub && !(S.mode === 'through')) { const k = Math.min(0.05, (r - e) * 3.4 * dt + 0.002), a = Math.atan2(p.x - x0, p.z - z0); for (const o of [0, 0.9, -0.9, 1.7, -1.7]) { const x = p.x + k * Math.sin(a + o), z = p.z + k * Math.cos(a + o); if (good(S.at, x, z) && clear(x, z)) { p.x = x; p.z = z; T.speed = Math.max(T.speed, 3); break; } } } }
    T.sleep += ((S.nap ? 1 : 0) - T.sleep) * (1 - Math.exp(-dt * 1.5)); if (show) { T.hasLook = d < 5; T.look.set(player.x, player.y + player.eye, player.z); if (S.trick?.up) { T.hasLook = true; T.look.y += S.trick.up; } t.face(S.yaw); t.step(dt); pose(dt); if (S.scrub && dt) sweep(dt); dark.position.set(p.x, F + 0.006, p.z); dark.rotation.y = S.yaw; dark.scale.setScalar(S.size / 0.0185); }
  }
  /** Behind her, on the line of her own steps. When she stands still it rolls up beside her. */
  function along(dt, home, now, d) {
    const L = S.trail; S.nap = 0; S.mode = 'along';
    // The little cart is coming: out of its road first, and wait there until it is past
    if (!S.away && home && blocked(p.x, p.z) && (S.look -= dt) < 0) { S.look = 0.15; S.away = refuge(); S.awt = 0; if (S.away) { S.path = null; S.trail = [now]; } }
    if (S.away) { if (roll(S.away, 1.1, dt) < 0.06 || (S.awt += dt) > 3) { S.away = null; S.v = 0; S.by = far(now, [p.x, p.z]) < 2.2 ? 1 : 0; S.stood = now; } return; } if (L.length && others().length && !S.by) { const q = L.find(q => far(q, [p.x, p.z]) > 0.2) || L[0], l = far(q, [p.x, p.z]) || 1, e = Math.min(l, 0.3) / l; if (blocked(p.x + (q[0] - p.x) * e, p.z + (q[1] - p.z) * e) && !blocked(p.x, p.z)) { S.v = 0; S.idle += dt; return; } }
    if (S.path) { const q = S.path[0]; if (home && far(now, S.stood) > 0.55) { S.path = null; S.by = 0; S.trail = straight(p.x, p.z, ...now) ? [now] : (c.route([p.x, p.z], now) || [0, now]).slice(1); } else if (!q) { S.path = null; S.by = 1; if (!S.met) { S.met = true; t.surprise(); } } else if (roll(q, 0.55, dt) < 0.08) S.path.shift(); return; }
    if (S.lead) { S.trail = [now]; S.idle = 0; S.stood = now; if (lead(dt, home, now, d, false)) return; }
    let len = 0, a = [p.x, p.z]; for (const q of S.trail) { len += far(a, q); a = q; } const narrow = (x, z) => passage(x, z) || lock(x, z) || S.at !== 'hall' && DOORS.some(q => Math.hypot(x - q[0], z - q[1]) < 1.15), tight = narrow(...now) || narrow(p.x, p.z), gap = !home ? S.zone === 'stairs' ? 0.55 : 0.8 : tight ? 0.66 : 0.95; if (tight) S.mode = 'through';
    if (len > 5 && !seen(p.x, p.z) && home) { while (L.length > 2 && len > 2.6) { len -= far([p.x, p.z], L[0]); const q = L.shift(); put(q[0], q[1], Math.atan2(L[0][0] - q[0], L[0][1] - q[1])); } }   // too far behind, and nobody sees it hurry
    const moved = S.stood ? far(S.stood, now) : 9; if (moved > 0.12) { S.idle = 0; S.stood = now; } else S.idle += dt; if (!S.by) S.base = null; else if (far(S.base ||= now, now) > 0.5 || d > 1.7 && S.idle < 0.1) { S.by = 0; S.base = null; if (straight(p.x, p.z, ...now)) S.trail = [now]; return; }      // she walks on, however slowly: along it comes
    if (lead(dt, home, now, d, tight)) return; if (home && !tight && S.idle > 1.5 && maybe(dt, d)) return;
    if (S.by) { S.v = 0; const want = Math.atan2(player.x - p.x, player.z - p.z), off = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)); if (Math.abs(off) > 0.35) { S.yaw += clamp(off, -1.6 * dt, 1.6 * dt); t.T.speed = 1.4; } if (home && S.idle > 3.5 && idle(dt, d)) return; if (S.idle > 26 && !t.T.act && Math.random() < dt / 14) t.act(['sniff', 'tilt', 'giggle'][Math.random() * 3 | 0]); return; }
    if (len > gap + (S.v > 0.05 ? 0 : 0.18)) { while (L.length > 1 && far([p.x, p.z], L[0]) < 0.16) L.shift(); if (L.length) roll(L[0], clamp((len - gap) * 1.9, 0.12, 2.9), dt); } else { S.v = 0; if (home && S.idle > 1.1 && !tight && d < 3 && !c.busy() && !(seen(p.x, p.z) && d < 1.7 && d > 0.75)) { const w = meet(); if (w) { S.path = w; S.stood = now; } else S.by = 1; } else if (home && S.idle > 1.1 && seen(p.x, p.z)) S.by = 1; }
  }
  /** On its own: it rolls from place to place, rests by a wall, and comes to say hello now and then. */
  function explore(dt, d, show) {
    const T = t.T; if (S.path) {
      const q = S.path[S.i]; if (!q) { S.path = null; S.v = 0; if (S.mode === 'hello') { t.surprise(); S.hello = 55 + 60 * Math.random(); S.wait = 6; } else S.wait = 2 + 7 * Math.random(); if (S.mode === 'nap') { S.wait = 18; S.nap = 1; } }
      else { const front = ((player.x - p.x) * Math.sin(S.yaw) + (player.z - p.z) * Math.cos(S.yaw)) / (d || 1), stop = d < 0.95 && front > 0.25; S.stuck = stop ? S.stuck + dt : 0; if (stop) S.v *= Math.exp(-dt * 6); else if (roll(q, S.mode === 'hello' ? 0.62 : 0.4, dt) < (S.i === S.path.length - 1 ? 0.12 : 0.3)) S.i++; if (S.stuck > 3) { S.path = null; S.wait = 0.5; } }
    } else { S.v = 0; if (show && S.wait > 0.5 && !S.nap && (maybe(dt, d) || idle(dt, d))) return; if ((S.wait -= dt) < 0 && (!T.act || !show)) { S.nap = 0; const m = S.hello < 0 && d < 9 && meet(); if (m && go(...m.at(-1), 'hello')) return; const q = spots[Math.random() * spots.length | 0]; if (q) go(q[0] + Math.random() - 0.5, q[1] + Math.random() - 0.5, Math.random() < 0.25 ? 'nap' : 'roam') || (S.wait = 0.6); } }
  }

  /* ── What it learns ── One trick after another, the longer they go around together. The first tries are wobbly. Kept as rows like "house learned donut". */
  const LEARN = ['twirl', 'wheelie', 'donut', 'back', 'slide', 'wall'], SAID = { twirl: 'a twirl', wheelie: 'a wheelie', donut: 'donuts', back: 'to roll backwards', slide: 'a power slide', wall: 'to put a wheel up the wall' }, KNOWS = new Set(); let read = false, play1 = 0, next = 20, tries = 0;
  const known = () => { if (!read) { read = true; for (const q of rows()) { const [a, b, w] = String(q?.[1] ?? '').split(' '); if (a === 'house' && b === 'learned' && LEARN.includes(w)) KNOWS.add(w); } } return KNOWS; }, skill = () => known().size / LEARN.length;
  const E = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }, hump = (k, a, b, c1, d) => E((k - a) / (b - a)) * (1 - E((k - c1) / (d - c1))), HX = Math.abs(t.HUB(1).x), HY = t.HUB(1).y, HZ = t.HUB(1).z, TAU = Math.PI * 2;
  /* For each: seconds, and for k from 0 to 1 how far it is [ahead, to its side], how far it has turned, how high the nose is and how far it leans. Lengths in metres; s is 1 or -1. */
  const TRICKS = {
    twirl: [1.5, (k, s) => [0, 0, s * TAU * 2 * E(k), 0, s * 0.1 * hump(k, 0, 0.3, 0.7, 1)]],
    wheelie: [2.3, k => [0.75 * E((k - 0.12) / 0.8), 0, 0, 0.62 * hump(k, 0.12, 0.3, 0.68, 0.84) + 0.05 * Math.sin(k * 40) * hump(k, 0.25, 0.35, 0.6, 0.75), 0]],
    donut: [2.8, (k, s) => { const a = TAU * 2 * E(k); return [0.27 * Math.sin(a), s * 0.27 * (1 - Math.cos(a)), s * (a + 0.55 * hump(k, 0.05, 0.3, 0.75, 1)), 0, s * 0.14 * hump(k, 0.05, 0.3, 0.75, 0.95)]; }],
    back: [2.9, (k, s) => { const a = -0.62 * E(k / 0.6); return [a, s * 0.07 * Math.sin(E(k / 0.6) * TAU), s * 0.25 * Math.sin(E(k / 0.6) * TAU) * (1 - E((k - 0.55) / 0.1)) + s * TAU * E((k - 0.62) / 0.3), 0, 0]; }],
    slide: [1.5, (k, s) => { const q = 1 - (1 - clamp(k / 0.86, 0, 1)) ** 2.2; return [0.85 * q, s * 0.12 * E((k - 0.35) / 0.5), -s * 1.75 * E((k - 0.28) / 0.42), 0, s * 0.24 * hump(k, 0.28, 0.5, 0.68, 0.92)]; }],
    wall: [2.2, (k, s) => [0.7 * E(k), s * (S.gap || 0) * hump(k, 0.05, 0.32, 0.62, 0.92), s * 0.3 * (hump(k, 0, 0.12, 0.2, 0.34) - hump(k, 0.62, 0.72, 0.84, 1)), 0, s * 0.55 * hump(k, 0.3, 0.46, 0.56, 0.72)]],
  };
  /* ── While she waits ── Thirty little things it does on its wheels when she stands still: it fidgets, looks around, rolls about and comes back.
     Every way is rolled the way wheels roll: forward or back along where it faces, turning as it goes, never sideways. Nothing is saved.
     Each: seconds, the way as pieces [share of the time, metres rolled (minus is backwards), turn], and what else happens: the nose up (tip), a lean onto one wheel, which head move at which moment (cue),
     how far the neck is out (want), a doze (nap), a look up (up), legs paddling (legs). 'home' rolls back to where it began, facing the same way. */
  const ROUND = TAU, idleOf = (segs, more = {}) => { const tot = segs.reduce((n, q) => n + (q[0] === 'home' ? q[1] : q[0]), 0), A = [], Lf = [], Hd = []; let a = 0, l = 0, h = 0, k0 = 0;
      const run = (share, d, tn) => { const n = Math.max(2, Math.ceil(share / tot * 240)); for (let i = 1; i <= n; i++) { const e0 = E((i - 1) / n), e1 = E(i / n), hm = h + tn * (e0 + e1) / 2; a += Math.cos(hm) * d * (e1 - e0); l += Math.sin(hm) * d * (e1 - e0); A.push([k0 + share / tot * i / n, a, l, h + tn * e1]); } h += tn; k0 += share / tot; };
      A.push([0, 0, 0, 0]); for (const q of segs) { if (q[0] !== 'home') { run(...q); continue; } const D = Math.hypot(a, l), wrap = x => Math.atan2(Math.sin(x), Math.cos(x)); let f = Math.atan2(-l, -a), d = D; if (D > 0.005 && Math.abs(wrap(f + Math.PI - h)) < 1.2) { f += Math.PI; d = -D; } const t1 = D > 0.005 ? wrap(f - h) : 0, h2 = h + t1, t2 = -h2 + ROUND * Math.round(h2 / ROUND), w = [Math.abs(t1) * 0.14 + 0.05, D + 0.05, Math.abs(t2) * 0.14 + 0.05], W = w[0] + w[1] + w[2]; run(q[1] * w[0] / W, 0, t1); run(q[1] * w[1] / W, d, 0); run(q[1] * w[2] / W, 0, t2); }
      const at = k => { let i = 1; while (i < A.length - 1 && A[i][0] < k) i++; const p0 = A[i - 1], p1 = A[i], u = clamp((k - p0[0]) / ((p1[0] - p0[0]) || 1), 0, 1); return [p0[1] + (p1[1] - p0[1]) * u, p0[2] + (p1[2] - p0[2]) * u, p0[3] + (p1[3] - p0[3]) * u]; };
      return [segs.long, (k, s) => { const [x, y, z] = at(k); return [x, s * y, s * z, more.tip ? more.tip(k) : 0, more.lean ? s * more.lean(k) : 0, more.legs ? more.legs(k) : 0]; }, more]; };
  const I1 = (long, segs, more) => { segs.long = long; return idleOf(segs, more); }, wob = (k, n) => Math.sin(k * TAU * n) * hump(k, 0, 0.12, 0.88, 1);
  const IDLE = {
    rock: I1(2.4, [[1, 0.05, 0], [1, -0.08, 0], [1, 0.03, 0]]),                                                         // rocks to and fro on its wheels
    scoot: I1(4.2, [[1, 0.07, 0], [0.6, 0, 0], [1, 0.07, 0], [0.6, 0, 0], [1, 0.07, 0], [0.6, 0, 0], ['home', 2]], { cue: [[0.86, 'nod']] }),   // three little pushes, then back
    peek: I1(5, [[1, 0, 0.9], [1.4, 0, 0], [1.6, 0, -1.8], [1.4, 0, 0], [1, 0, 0.9]], { cue: [[0.2, 'tilt'], [0.62, 'tilt']], want: 1.6 }),       // looks one way, then the other
    sniff: I1(4.6, [[0.6, 0, 0], [3, 0.6, TAU], [0.6, 0, 0]], { cue: [[0.06, 'sniff'], [0.55, 'sniff']], want: 1.5 }),                     // a small sniffing circle
    eight: I1(5.4, [[1, 0.5, TAU], [1, 0.5, -TAU]]),                                                                     // a figure eight
    pendulum: I1(3.2, [[1, 0, 0.45], [1, 0, -0.9], [1, 0, 0.9], [1, 0, -0.45]], { lean: k => 0.06 * wob(k, 2) }),                         // swings to and fro on the spot
    balance: I1(3.4, [[0.5, 0, 0], [1, -0.02, 0], [1, 0.035, 0], [1, -0.025, 0], [1, 0.01, 0]], { tip: k => 0.3 * hump(k, 0.08, 0.25, 0.75, 0.92) + 0.04 * Math.sin(k * 31) * hump(k, 0.25, 0.35, 0.65, 0.75), cue: [[0.93, 'proud']] }),   // balances with its front feet up
    dance: I1(3.6, [[1, 0, 0.25], [1, 0, -0.5], [1, 0, 0.5], [1, 0, -0.25]], { lean: k => 0.16 * wob(k, 4), cue: [[0, 'dance']] }),          // dances from wheel to wheel
    zigzag: I1(5.2, [[1, 0.11, 0.6], [1, 0.11, -1.2], [1, 0.11, 1.2], [1, 0.11, -0.6], ['home', 3]]),
    park: I1(5.6, [[1, -0.14, 0], [1, -0.12, 0.9], [0.5, 0, 0], [1, 0.1, -0.9], ['home', 2]], { cue: [[0.5, 'nod']] }),                   // backs into a parking place, and out again
    threepoint: I1(6, [[1, 0.1, 1], [1, -0.09, 1.1], [1, 0.1, 1.04], [0.6, 0, 0], ['home', 2.5]]),                                         // turns round in three moves
    doze: I1(7, [[2.5, 0, 0], [1.8, 0.035, 0.15], [0.4, 0, 0], [0.6, -0.035, -0.15], [0.7, 0, 0]], { nap: [0.08, 0.68], cue: [[0.72, 'tilt']], want: 0.9 }),   // nods off, drifts a little, wakes with a start
    stretch: I1(3.6, [[1, 0.04, 0], [1.6, 0, 0], [1, -0.04, 0]], { cue: [[0.15, 'stretch']] }),
    yawn: I1(3.2, [[1, 0, 0], [1, -0.03, 0], [1, 0.03, 0]], { cue: [[0.05, 'yawn']] }),
    nod: I1(2.6, [[1, 0.025, 0], [1, -0.025, 0], [1, 0.025, 0], [1, -0.025, 0]], { cue: [[0.05, 'nod'], [0.55, 'nod']] }),                 // nods along as it rocks
    around: I1(6.5, [[1, 0, TAU]], { cue: [[0.5, 'sniff']], want: 1.6 }),                                                  // turns slowly once round, to see the whole room
    curious: I1(4.2, [[1, 0.16, 0], [1.3, 0, 0], [1, -0.16, 0]], { cue: [[0.4, 'tilt']], want: k => 1.3 + 0.5 * hump(k, 0.15, 0.35, 0.6, 0.8) }),   // rolls a little closer, tilts its head, rolls back
    onewheel: I1(3, [[1, 0, 0.2], [1, 0, -0.4], [1, 0, 0.2]], { lean: k => 0.22 * wob(k, 1), cue: [[0.9, 'giggle']] }),                    // up on one wheel, then the other
    shimmy: I1(1.8, [[1, 0, 0.16], [1, 0, -0.32], [1, 0, 0.32], [1, 0, -0.32], [1, 0, 0.32], [1, 0, -0.16]], { cue: [[0, 'wiggle']] }),
    sway: I1(5, [[1, 0.18, 0.5], [1, 0.18, -1], [1, 0.18, 0.5], ['home', 2.5]]),                                          // an S-shaped stroll
    shy: I1(4.4, [[1, -0.08, 0], [1.5, 0, 0], [1, 0.08, 0]], { cue: [[0, 'shy'], [0.62, 'peekaboo']] }),                                  // hides and backs off, then peeks and comes again
    boop: I1(2.4, [[1, 0.06, 0], [1, 0, 0], [1, -0.06, 0]], { cue: [[0.2, 'boop']] }),
    bounce: I1(2.2, [[1, 0.03, 0], [1, -0.03, 0]], { tip: k => 0.16 * Math.abs(Math.sin(k * Math.PI * 4)) * hump(k, 0, 0.1, 0.9, 1), cue: [[0.1, 'giggle']] }),   // bounces its front up and down
    slalom: I1(5.6, [[1, 0.12, 0.7], [1, 0.13, -1.4], [1, 0.13, 1.4], [1, 0.12, -0.7], ['home', 3]]),
    dash: I1(3.4, [[0.8, 0, 0], [1, 0.26, 0], [0.5, 0, 0], ['home', 1.7]], { legs: k => 6 * hump(k, 0, 0.04, 0.17, 0.22), tip: k => 0.12 * hump(k, 0.2, 0.28, 0.36, 0.46) }),   // paddles hard, then a quick dash
    sneeze: I1(2.8, [[1.1, 0, 0], [0.35, -0.05, 0], [0.9, 0, 0], [0.6, 0.05, 0]], { cue: [[0.02, 'sneeze']] }),                          // a sneeze that rolls it back
    stargaze: I1(4.4, [[1, 0, 0]], { tip: k => 0.22 * hump(k, 0.1, 0.3, 0.75, 0.95), up: k => 3 * hump(k, 0.1, 0.3, 0.75, 0.95), want: 1.5 }),   // looks up at the ceiling
    giggle: I1(1.8, [[1, 0.02, 0], [1, -0.02, 0], [1, 0.02, 0], [1, -0.02, 0]], { cue: [[0, 'giggle']] }),
    square: I1(7, [[1, 0.13, 0], [0.6, 0, Math.PI / 2], [1, 0.13, 0], [0.6, 0, Math.PI / 2], [1, 0.13, 0], [0.6, 0, Math.PI / 2], [1, 0.13, 0], [0.6, 0, Math.PI / 2]]),
    pace: I1(7, [[1, 0.24, 0], [0.7, 0, Math.PI], [1, 0.24, 0], [0.7, 0, Math.PI]]),                                       // paces to and fro, waiting
  };
  /* ── LITTLE ACCIDENTS ── Now and then, when it has stopped somewhere, it leaves a small puddle behind it, and more rarely a dropping (Plaulu 2026-12-31).
     It holds still, the puddle spreads or the dropping comes out under the back rim of its shell, then it rolls a little way on and we see what is there.
     The puddle is the mop's kind of water (mop.js), in every room that has a mop. A dropping lies only in the main hall, where the scoop and the can are:
     with the scoop in her hand a tap on it kneels her down, the pan slides under it, and it rides to the can like any other. Kept as a row "house poo" once it is on the scoop. */
  const MESS = { pee: 200 + 200 * Math.random(), poo: 480 + 420 * Math.random(), still: 0, wait: 0, poos: [], lift: null, said: {}, back: 0.9, side: 0 }, DROP = c.droppings, mopOf = () => c.mop?.() || globalThis.HERP?.MOP || null, tailAt = (yaw = S.yaw, back = 0.9, side = 0) => { const l = t.size.a * S.size * back, w = S.size * side; return [p.x - Math.sin(yaw) * l + Math.cos(yaw) * w, p.z - Math.cos(yaw) * l - Math.sin(yaw) * w]; }, pooSize = () => (DROP?.size ?? 0.34) * S.size / 0.0185;
  function wee(q, e) { const M = mopOf(); if (!M) return; q.spot ||= tailAt(q.yaw); if (e - (q.wet ?? -1) < 0.07 && e < 1) return; q.wet = e; M.puddle(S.at, q.spot[0], q.spot[1], (0.035 + 0.05 * E(e)) * S.size / 0.0185, { mud: '#3a3408', side: 1.5 }); }
  function plop(q, e) { if (!DROP) return; if (!q.heap) { const [x, z] = q.spot = tailAt(q.yaw, MESS.back, MESS.side), size = pooSize(), m = DROP.make(size); m.position.set(x, F, z); m.rotation.set(0, Math.random() * TAU, 0); q.heap = { m, x, z, size }; MESS.poos.push(q.heap); } q.heap.m.scale.setScalar(q.heap.size * (0.3 + 0.7 * E(e))); }
  const OOPS = {
    tinkle: I1(4.8, [[3, 0, 0], [1.5, 0.17, 0]], { cue: [[0.05, 'tilt'], [0.84, 'wiggle']], want: 1.15, mess: (k, q) => wee(q, clamp((k - 0.06) / 0.5, 0, 1)), word: n => `Oops! ${n} left a little puddle. Tap it, and the mop soaks it up.` }),
    plop: I1(5.4, [[3.4, 0, 0], [1.6, 0.21, 0]], { cue: [[0.04, 'stretch'], [0.86, 'nod']], want: k => 1.2 + 0.35 * hump(k, 0.05, 0.2, 0.45, 0.6), mess: (k, q) => plop(q, clamp((k - 0.12) / 0.42, 0, 1)), word: n => `Oops! ${n} left a dropping. The scoop can pick it up.` }),
  };
  /** Is this a place for it: open floor under its tail and ahead, away from doors, nobody in the way? */
  function oops(name1) { const [x, z] = tailAt(); if (!good(S.at, x, z) || !clear(x, z) || blocked(x, z) || Math.hypot(x - player.x, z - player.z) < 0.5 || !fits(name1, 1) || MESS.poos.some(d => Math.hypot(d.x - x, d.z - z) < 0.3)) return false; return start(name1, 1); }
  /** Counts down while it is about, and waits for a quiet moment in which it stands still. */
  function accident(dt, home, d) {
    MESS.pee -= dt; MESS.poo -= dt; MESS.still = S.v < 0.02 && !S.path && !S.lead && !S.away ? MESS.still + dt : 0; if ((MESS.wait -= dt) > 0 || MESS.still < 1.2 || !home || S.nap || S.held || MESS.lift || t.T.act || c.busy() || others().length || d > 14) return false; MESS.wait = 2.5;
    if (MESS.poo < 0 && S.at === 'hall' && DROP && MESS.poos.length < 2 && oops('plop')) { MESS.poo = 700 + 700 * Math.random(); MESS.pee = Math.max(MESS.pee, 120); return true; }
    if (MESS.pee < 0 && S.at !== 'keep' && mopOf() && oops('tinkle')) { MESS.pee = 300 + 360 * Math.random(); MESS.poo = Math.max(MESS.poo, 120); return true; } return false;
  }
  /** All of it is there, also when something cut it short. One line the first time. */
  function messDone(q) { const m = q.more; if (q.name === 'plop' && !q.heap) return; m.mess(1, q); if (!MESS.said[q.name] && away() < 9) { MESS.said[q.name] = true; c.say(m.word(name()), 7); } }
  const kind = n => TRICKS[n] || IDLE[n] || OOPS[n];
  const spotOf = (q, r) => { const [a, l] = r, i = Math.sin(q.yaw), j = Math.cos(q.yaw); return [q.x + i * a + j * l, q.z + j * a - i * l]; };
  /** Is there room for all of it, away from her, the furniture and every door? */
  const isle1 = () => S.at === 'hall' && Math.abs(p.x) < 7 && Math.abs(p.z) < 5;
  function fits(name1, s, yaw = S.yaw) {
    const f = kind(name1)[1], q = { x: p.x, z: p.z, yaw }, N = IDLE[name1] ? 40 : 14; if (DOORS.some(o => Math.hypot(p.x - o[0], p.z - o[1]) < 1.15) || passage(p.x, p.z) || lock(p.x, p.z)) return false;
    if (name1 === 'wall') { const isle = isle1(); if (isle && Math.abs(p.x) > 4.9 && Math.abs(p.z) < 2.4) return false; /* the benches */ S.gap = 0; for (let l = 0.02; l < 0.4; l += 0.02) { const [x, z] = spotOf(q, [0.35, s * l]); if (!clear(x, z)) { S.gap = l; break; } } if (!S.gap) return false; for (let l = S.gap; l < S.gap + 1.2; l += 0.1) { const [x, z] = spotOf(q, [0.35, s * l]); if (good(S.at, x, z) && clear(x, z)) return false; }   /* a table has free floor behind it, a wall has not */ for (const a of [0, 0.7]) { const o = [0.1, 0.02].map(e => clear(...spotOf(q, [a, s * (S.gap + e - 0.06)]))); if (o[0]) return false; } S.gap = Math.max(0, S.gap - 0.02) + (isle ? 0.11 : 0.035); }      // the same wall all along
    for (let i = 0; i <= N; i++) { const r = f(i / N, s); if (name1 === 'wall') r[1] = Math.min(s * r[1], Math.max(0, S.gap - (isle1() ? 0.13 : 0.055))) * s; const [x, z] = spotOf(q, r); if (!good(S.at, x, z) || !clear(x, z) || blocked(x, z) || Math.hypot(x - player.x, z - player.z) < 0.55) return false; } return true;
  }
  /** It may turn first, to where there is room. Gives back [side, way to face]. */
  function room(name1) { const side = Math.random() < 0.5 ? 1 : -1; for (const o of name1 === 'twirl' || name1 === 'donut' ? [0, 1.6, 3.1] : [0, 0.8, 1.5, 2.2, 3.1]) for (const e of o ? [side, -side] : [1]) for (const s of [side, -side]) if (fits(name1, s, S.yaw + e * o)) return [s, S.yaw + e * o]; return null; }
  function start(name1, s, yaw = S.yaw) { const idle = !!(IDLE[name1] || OOPS[name1]); S.trick = { name: name1, s, k: 0, x: p.x, z: p.z, yaw, long: kind(name1)[0], shy: idle || known().has(name1) ? 0 : 1, a: 0, idle, more: idle ? kind(name1)[2] : null, cued: 0 }; S.v = 0; S.path = null; t.T.act = ''; return true; }
  function any(ok = () => true) { if (S.trick || S.held) return false; const l = LEARN.filter(q => known().has(q) && ok(q) && (q !== S.did || known().size === 1)).sort(() => Math.random() - 0.5); for (const q of l) { const r = room(q); if (r) return start(q, ...r); } return false; }
  /** Now and then, when nothing else is going on and she can see it: a trick that suits the place, or a try at a new one. */
  function maybe(dt, d) {
    if ((next -= dt) > 0 || t.T.act || S.trick) return false; next = 1.5; if (c.busy() || others().length || d > 4.5 || !seen(p.x, p.z)) return false; const n = known().size, new1 = LEARN.find(q => !known().has(q));
    if (new1 && play1 > 45 + 150 * n) { const r = room(new1); if (r) return start(new1, ...r); if (tries++ % 3 < 2) return false; }
    const ok = any(q => q === 'wall') || any(q => d < 1.4 && q === 'back') || any(); if (ok) next = 22 + 40 * Math.random() * (1.4 - skill()); return ok;
  }
  function stop() { const q = S.trick; S.trick = null; if (!q) return; if (q.idle) { S.nap = 0; t.T.want = 1.3; if (q.more.mess && q.k > 0.12) messDone(q); } G.rotation.order = 'XYZ'; G.rotation.x = G.rotation.z = 0; p.y = F; S.yaw = Math.atan2(Math.sin(S.yaw), Math.cos(S.yaw)); if (!good(S.at, p.x, p.z) || !clear(p.x, p.z)) { p.x = q.x; p.z = q.z; } S.trail = [[player.x, player.z]]; S.idle = Math.min(S.idle, 1); }
  function play(dt) {
    const q = S.trick, T = t.T, f = kind(q.name)[1]; if (!q.k) { const off = Math.atan2(Math.sin(q.yaw - S.yaw), Math.cos(q.yaw - S.yaw)); if (Math.abs(off) > 0.02) { S.yaw += clamp(off, -3.2 * dt, 3.2 * dt); T.speed = 1.6; return; } S.yaw = q.yaw; } q.k = Math.min(1, q.k + dt / q.long * (q.shy ? 0.85 : 1)); const w = q.shy ? 0.62 + 0.38 * E((q.k - 0.7) / 0.3) : 1, r = f(q.k, q.s), [x, z] = spotOf(q, r), v = Math.hypot(x - p.x, z - p.z) / Math.max(dt, 1e-3), was = S.yaw;
    if (Math.hypot(x - player.x, z - player.z) < 0.42 || blocked(x, z)) return stop(); S.yaw = q.yaw + r[2]; const fwd = (x - p.x) * Math.sin(S.yaw) + (z - p.z) * Math.cos(S.yaw); p.x = x; p.z = z; T.speed = v / 0.0185 * 0.7 + Math.abs(S.yaw - was) / Math.max(dt, 1e-3) * 1.2; q.back = fwd < 0 && (q.name === 'back' || q.idle); q.tip = r[3] * w + (q.shy ? 0.05 * Math.sin(q.k * 34) * (1 - q.k) : 0) * (q.name === 'wheelie' ? 1 : 0); q.lean = r[4] * w + (q.shy ? 0.07 * Math.sin(q.k * 27) * Math.sin(q.k * 3.14) : 0); T.want = 1.7; if (q.idle) idling(q, T);
    if (q.k >= 1 && q.idle) { stop(); IDL.wait = 8 + 10 * Math.random(); return; }
    if (q.k >= 1) { const nm = q.name, first = q.shy; stop(); T.want = 1.3; S.did = nm; t.act(['proud', 'giggle', 'nod', 'wiggle'][Math.random() * 4 | 0]); if (first) { KNOWS.add(nm); note?.('house learned ' + nm); c.say(`${name()} learned ${SAID[nm]}!`, 6); next = 14; } }
  }
  /** Its neck, head moves, doze and look up, for the little things it does while she waits. */
  function idling(q, T) { const m = q.more, k = q.k, r = kind(q.name)[1](k, q.s); T.want = typeof m.want === 'function' ? m.want(k) : m.want ?? 1.3; T.speed += r[5] || 0; if (m.cue) while (q.cued < m.cue.length && k >= m.cue[q.cued][0]) { if (!T.act || k > 0.02) t.act(m.cue[q.cued][1]); q.cued++; } m.mess?.(k, q); if (m.nap) S.nap = k > m.nap[0] && k < m.nap[1] ? 1 : 0; q.up = m.up ? m.up(k) : 0; }
  /* Which one next: all thirty in turn, shuffled, before any comes again. One about every 8 to 18 seconds, only while she is near, sees it and nothing else is going on. */
  const IDL = { bag: [], wait: 3 }, IDLES = Object.keys(IDLE);
  function idle(dt, d) {
    if ((IDL.wait -= dt) > 0 || S.trick || S.held || S.lead || S.path || t.T.act) return false; IDL.wait = 1.2; if (c.busy() || others().length || d > 6 || !seen(p.x, p.z)) return false;
    if (!IDL.bag.length) IDL.bag = IDLES.slice().sort(() => Math.random() - 0.5); for (let i = 0; i < Math.min(5, IDL.bag.length); i++) { const nm = IDL.bag.shift(), r = room(nm); if (r) return start(nm, ...r); IDL.bag.push(nm); } return false;
  }
  const Q1 = V(0, 0, 0), Q2 = V(0, 0, 0);
  /** Tips it over its own wheels: up in front over the axle, or to one side over the wheel that stays down. */
  function pose(dt) { const q = S.trick; if (!q) return; if (q.back) for (const w of t.gear.cart.children) if (/^wheel/.test(w.name)) w.rotation.x -= 2 * dt * t.T.speed / 1.9; const tip = q.tip || 0, lean = q.lean || 0; G.rotation.order = 'YXZ'; G.rotation.x = -tip; G.rotation.z = lean; Q1.set(lean ? -Math.sign(lean) * HX : 0, tip ? HY : 0, tip ? HZ : 0).multiplyScalar(S.size); Q2.copy(Q1).applyEuler(G.rotation); p.y = F + Q1.y - Q2.y; }

  /* ── Ahead of her ── Down a hall it guesses where she is going, zooms past her and waits there. Never through a door: a new room is hers to enter first. */
  const V0 = { x: 0, z: 0, X: null, Z: 0, far: 0, wait: 12 };
  function lead(dt, home, now, d, tight) {
    if (V0.X !== null && dt > 0) { const e = 1 - Math.exp(-dt * 2.2), a = (now[0] - V0.X) / dt, b = (now[1] - V0.Z) / dt; if (Math.hypot(a, b) < 4) { V0.x += (a - V0.x) * e; V0.z += (b - V0.z) * e; play1 += dt; } } V0.X = now[0]; V0.Z = now[1]; const v = Math.hypot(V0.x, V0.z);
    if (S.lead) {
      const L = S.lead; L.t += dt; const q = L.path[0]; if (!home || c.busy() || L.t > 9 || others().length || d > 5) return unlead(now);
      if (q) { const l = roll(q, L.wait ? 0.3 : 2.5, dt); if (l < (L.path.length > 1 ? 0.3 : 0.1)) { L.path.shift(); if (!L.path.length) { L.at = L.t; if (known().has('slide') && Math.random() < 0.55 && fits('slide', L.s)) { unlead(now); S.by = 1; S.stood = now; return start('slide', L.s); } } } return true; }
      S.v = 0; const want = Math.atan2(player.x - p.x, player.z - p.z), off = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)); if (Math.abs(off) > 0.2) { S.yaw += clamp(off, -3.4 * dt, 3.4 * dt); t.T.speed = 1.6; } else if (!L.hey) { L.hey = true; t.act(['nod', 'wave', 'giggle', 'proud'][Math.random() * 4 | 0]); }
      if (d < 1.15 || L.t - L.at > 3.5 && v < 0.2 || (p.x - now[0]) * V0.x + (p.z - now[1]) * V0.z < -0.1) return unlead(now); return true;
    }
    if (!home || tight || S.path || v < 0.55 || (V0.wait -= dt) > 0) return false; V0.wait = 1.2; if (Math.random() > 0.15 + 0.7 * skill() || c.busy() || others().length || d > 2.6) return false;
    const i = V0.x / v, j = V0.z / v; for (const far1 of [3.2, 2.5, 1.9]) for (const s of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
      const pass = [now[0] + i * 0.25 + j * 0.78 * s, now[1] + j * 0.25 - i * 0.78 * s], end = [now[0] + i * far1 + j * 0.4 * s, now[1] + j * far1 - i * 0.4 * s], ok = q => good(S.at, ...q) && clear(...q) && !blocked(...q) && !passage(...q) && !lock(...q) && !DOORS.some(o => Math.hypot(q[0] - o[0], q[1] - o[1]) < 1.3); if (!ok(pass) || !ok(end) || !straight(p.x, p.z, ...pass) || !straight(...pass, ...end) || !within(pass, end)) continue;
      S.lead = { path: [pass, end], t: 0, at: 0, s }; S.by = 0; S.mode = 'ahead'; V0.wait = 9 + 16 * (1 - skill()) + 10 * Math.random(); return true; } return false;
  }
  const within = (a, b) => { for (let i = 1; i < 10; i++) if (!good(S.at, a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10)) return false; return true; };
  function unlead(now) { S.lead = null; if (straight(p.x, p.z, ...now)) S.trail = [now]; else { const w = c.route?.([p.x, p.z], now); if (S.at === 'hall' && w) S.trail = w.slice(1); else S.trail = S.trail.filter(q => straight(p.x, p.z, ...q)).slice(-1).concat([now]); } return true; }
  /* ── THE BRUSH ── Tapped with a shell brush in her hand, she kneels down by it and scrubs its shell, back and forth, one lane beside the other. It pushes its shell up into the brush.
     The shell is measured once as a map of heights, strap and all. The brush lies on that map: the lowest of its forty tufts always GAP above the shell, none of them ever inside. Everything here is in the shell's own measures (centimetres). */
  const body = t.body, GAP = 0.07, BR = 0.8, SKIN = { x: 5.6, z: 7.8, d: 0.3, h: null, for: '' }, TUFTS = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) TUFTS.push([(i - 2) * 0.0128, -0.0382, -0.026 + (j - 3.5) * 0.0146]);
  const W1 = new THREE.Matrix4(), W2 = new THREE.Matrix4(), va = V(0, 0, 0), vb = V(0, 0, 0), vc = V(0, 0, 0), UP = V(0, 1, 0), BX = V(1, 0, 0), BY = V(0, 1, 0), BZ = V(0, 0, 1), BO = V(0, 0, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), HAND = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: 1 };
  function measure() {
    const key = JSON.stringify(made()); if (SKIN.h && SKIN.for === key) return; SKIN.for = key; const { d } = SKIN, NX = SKIN.nx = Math.round(2 * SKIN.x / d) + 1, NZ = SKIN.nz = Math.round(2 * SKIN.z / d) + 1, H = SKIN.h = new Float32Array(NX * NZ).fill(1); G.updateMatrixWorld(true); W1.copy(body.matrixWorld).invert();
    const see = o => { if (!o.visible || o === t.head) return; if (o.isMesh) { const g = o.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count; W2.multiplyMatrices(W1, o.matrixWorld); for (let i = 0; i < n; i += 3) { [va, vb, vc].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(W2)); const x0 = Math.max(0, Math.ceil((Math.min(va.x, vb.x, vc.x) + SKIN.x) / d)), x1 = Math.min(NX - 1, Math.floor((Math.max(va.x, vb.x, vc.x) + SKIN.x) / d)), z0 = Math.max(0, Math.ceil((Math.min(va.z, vb.z, vc.z) + SKIN.z) / d)), z1 = Math.min(NZ - 1, Math.floor((Math.max(va.z, vb.z, vc.z) + SKIN.z) / d)), D = (vb.z - vc.z) * (va.x - vc.x) + (vc.x - vb.x) * (va.z - vc.z); if (Math.abs(D) < 1e-9) continue;
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const x = ix * d - SKIN.x - vc.x, z = iz * d - SKIN.z - vc.z, a = ((vb.z - vc.z) * x + (vc.x - vb.x) * z) / D, b = ((vc.z - va.z) * x + (va.x - vc.x) * z) / D; if (a < -1e-6 || b < -1e-6 || a + b > 1 + 1e-6) continue; const y = a * va.y + b * vb.y + (1 - a - b) * vc.y, k = ix * NZ + iz; if (y > H[k]) H[k] = y; } } } for (const q of o.children) see(q); }; see(G);
  }
  const high = (x, z) => { const { d, nz, nx, h } = SKIN, u = clamp((x + SKIN.x) / d, 0, nx - 1.001), w = clamp((z + SKIN.z) / d, 0, nz - 1.001), i = u | 0, j = w | 0, a = u - i, b = w - j; return (h[i * nz + j] * (1 - a) + h[(i + 1) * nz + j] * a) * (1 - b) + (h[i * nz + j + 1] * (1 - a) + h[(i + 1) * nz + j + 1] * a) * b; };
  /** The brush flat on the shell with the middle of its tufts at x, z and the handle towards way, gap above it. Sets BX, BY, BZ and BO. */
  function lay(x, z, way, gap) {
    const k = BR / S.size, L = 0.051 * k, B = 0.026 * k, i = Math.sin(way), j = Math.cos(way); let gl = 0, gb = 0; for (const o of [-1, 0, 1]) { gl += (high(x + i * L + j * B * o, z + j * L - i * B * o) - high(x - i * L + j * B * o, z - j * L - i * B * o)) / (6 * L); gb += (high(x + j * B + i * L * o, z - i * B + j * L * o) - high(x - j * B + i * L * o, z + i * B + j * L * o)) / (6 * B); }
    BY.set(-(gl * i + gb * j), 1, -(gl * j - gb * i)).normalize(); BZ.set(i, 0, j); BZ.addScaledVector(BY, -BZ.dot(BY)).normalize(); BX.crossVectors(BY, BZ); BO.set(x, high(x, z), z).addScaledVector(BY, 0.0382 * k).addScaledVector(BZ, 0.026 * k);
    for (let n = 0; n < 4; n++) { let low = 99; for (const [a, b, e] of TUFTS) { va.copy(BO).addScaledVector(BX, a * k).addScaledVector(BY, b * k).addScaledVector(BZ, e * k); low = Math.min(low, (va.y - high(va.x, va.z)) * BY.y); } BO.addScaledVector(BY, gap - low); if (Math.abs(gap - low) < 0.004) break; }
  }
  const LOW = 0.86, eye0 = player.eye, DOWN = { k: 0 }; function crouch(dt) { const to = S.scrub && !S.scrub.end || MESS.lift && !MESS.lift.up ? 1 : 0; if (!DOWN.k && !to) return; DOWN.k = clamp(DOWN.k + (to ? dt : -dt) / 0.8, 0, 1); player.eye = eye0 - LOW * E(DOWN.k); }
  const LANE = 1.7, REACH = 0.85;
  function brushIt(b) {
    if (S.trick) stop(); measure(); const d = away() || 1, near = clamp(d, 0.68, 0.8), x = p.x + (player.x - p.x) / d * near, z = p.z + (player.z - p.z) / d * near; if (!stand(x, z)) { if (d > 1.7) { S.stay = false; S.trail = [[player.x, player.z]]; S.lost = true; c.say(`${name()} comes to you for its brushing. Tap it again!`); return; } }
    const a = Math.atan2(player.x - p.x, player.z - p.z) - S.yaw, w = Math.atan2(Math.sin(a), Math.cos(a)), way = Math.abs(w) < 1.25 ? (w < -0.3 ? -1.25 : 1.25) : w; // the handle never lies over its head
    Object.assign(S, { path: null, lead: null, away: null, nap: 0, idle: 0, v: 0 }); t.T.act = ''; S.scrub = { t: 0, k: 0, way, lanes: 3, end: 0, x0: player.x, z0: player.z, to: stand(x, z) ? [x, z] : [player.x, player.z], side: Math.random() < 0.5 ? 1 : -1, tool: b.G, beat: 0 }; c.hush?.(); c.sound('tap');
  }
  function stand(x, z) { const n = 10, r = 0.33; for (let i = 0; i <= n; i++) { const a = player.x + (x - player.x) * i / n, b = player.z + (z - player.z) * i / n; if (!(i ? good(S.at, a, b) : true) || solids.some(s => s.on !== false && a > s.x0 - r && a < s.x1 + r && b > s.z0 - r && b < s.z1 + r) && S.at === 'hall') return false; } return true; }
  function quit() { const T = t.T; S.scrub = null; T.soothe = T.rise = 0; T.push = [0, 0]; S.trail = [[player.x, player.z]]; S.stood = [player.x, player.z]; S.base = null; S.by = away() < 1.7 ? 1 : 0; S.idle = 0; S.wait = 3; }
  /** She steps up to it and looks at its shell; any step of her own ends it. */
  function scrub(dt, now) {
    const q = S.scrub, b = c.shellBrush?.(); if (!b || b.G !== q.tool) return quit(); q.t += dt; if (q.end) return; if (Math.hypot(player.vx || 0, player.vz || 0) > 0.35 || c.gliding?.() || q.t > 1 && far(now, q.to) > 0.3) { q.end = q.t; return; }
    if (q.t < 1) { const e = E(q.t / 0.8); player.x = q.x0 + (q.to[0] - q.x0) * e; player.z = q.z0 + (q.to[1] - q.z0) * e; } if (q.t < 1.3) { const k = 1 - Math.exp(-dt * 5), dx = p.x - player.x, dz = p.z - player.z; player.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - player.yaw), Math.cos(Math.atan2(-dx, -dz) - player.yaw)) * k; player.pitch += (Math.atan2(F + 0.12 - (player.y + eye0 - LOW), Math.hypot(dx, dz)) - player.pitch) * k; }
    if (q.t > REACH + q.lanes * LANE) q.end = q.t;
  }
  /** Where the brush is this moment: from her hand to the shell, over it, and back. */
  function sweep(dt) {
    const q = S.scrub, T = t.T; if (!q) return; const u = Math.max(0, (q.end || q.t) - REACH), lane = Math.min(q.lanes - 1, Math.floor(u / LANE)), v = u - lane * LANE, i = Math.sin(q.way), j = Math.cos(q.way), order = n => [-1, 0.05, 1, 0][n % 4] * q.side, turn1 = lane + 1 < q.lanes ? E((v - LANE + 0.34) / 0.34) : 0, off = order(lane) + (order(lane + 1) - order(lane)) * turn1;
    // Two and a half rubs in a lane, no two quite alike; the brush comes off the shell between the lanes
    const ph = u * TAU * 1.45, soft = E(u / 0.25), amp = (1.9 - 0.5 * Math.abs(i)) * soft * (1 + 0.14 * Math.sin(ph * 0.37 + 1) + 0.08 * Math.sin(ph * 0.71)), s = amp * Math.sin(ph - 0.4 * Math.sin(ph) * 0.5), l = off * 2.1 + 0.16 * Math.sin(ph * 0.5 + 0.6), hop = turn1 > 0 && turn1 < 1 ? Math.sin(Math.PI * turn1) * 0.9 : 0, on = E((q.t - REACH + 0.22) / 0.22) * (q.end ? 1 - E((q.t - q.end) / 0.2) : 1), gap = GAP + hop + (1 - on) * 4;
    lay(i * s + j * l, 0.7 + j * s - i * l, q.way + 0.1 * Math.sin(ph * 0.5), gap); q.x = i * s + j * l; q.z = 0.7 + j * s - i * l; q.gap = gap;
    q.k = q.end ? clamp(1 - (q.t - q.end - 0.12) / 0.55, 0, 1) : clamp(q.t / (REACH - 0.15), 0, 1); const o = q.tool, k = E(q.k); body.updateWorldMatrix(true, false); W1.makeBasis(BX, BY, BZ); qa.setFromRotationMatrix(W1); body.getWorldQuaternion(qb); qb.multiply(qa); va.copy(BO).applyMatrix4(body.matrixWorld);
    HAND.p.copy(o.position); HAND.q.copy(o.quaternion); HAND.s = o.scale.x; o.position.lerpVectors(HAND.p, va, k); o.position.y += 0.06 * Math.sin(Math.PI * k); o.quaternion.slerpQuaternions(HAND.q, qb, k); o.scale.setScalar(HAND.s + (BR - HAND.s) * k); o.updateMatrixWorld(true);
    // It leans into the brush, a little late, eyes half shut
    const press = on * (q.end ? 0 : 1), e = 1 - Math.exp(-dt * 4.5); T.soothe += (press - T.soothe) * e; T.rise = 0.45 * press; T.push[0] += (press * -0.011 * q.z - T.push[0]) * e; T.push[1] += (press * 0.03 * q.x - T.push[1]) * e; T.gaze = 4; T.want += (1.3 + 0.35 * press - T.want) * e;
    const b = Math.floor(ph / Math.PI); if (press > 0.9 && b !== q.beat && !hop) { q.beat = b; if (b % 2) c.sound('swish', 0.7); }
    if (q.end && q.k <= 0) { const full = q.end > REACH + LANE; quit(); T.want = 1.3; if (full) { t.act(['proud', 'giggle', 'wiggle', 'nod'][Math.random() * 4 | 0]); c.say([`${name()} pushes its shell up into the brush. It can feel every stroke!`, `All clean! ${name()} loves a good scrub.`, `A shell can feel. ${name()} likes it soft and slow.`][Math.random() * 3 | 0]); } }
  }

  const at = V(0, 0, 0);
  /* ── THE SCOOP ── for a dropping on the hall floor. The pan comes down in front of it, slides under it along the floor and lifts it; the dropping never passes through the pan. */
  const SQ = new THREE.Quaternion(), SE = new THREE.Euler(0, 0, 0, 'YXZ'), SP = V(0, 0, 0), SN = V(0, 0, 0);
  function nearPoo(ray) { let best = null; for (const d of MESS.poos) { if (d.gone || d.m.scale.x < d.size * 0.99) continue; at.set(d.x, F + 0.02, d.z); const r = at.distanceTo(camera.position); if (r < 7 && Math.sqrt(ray.distanceSqToPoint(at)) <= Math.max(0.1, 0.035 * r)) best = d; } return best; }
  function scoopUp(d) {
    const why = DROP.why(); if (why === 'wait') return false; if (why) { c.say({ none: `A dropping from ${name()}! The scoop under the light switch picks it up.`, scoop: 'The scoop is full! Empty it into the can under the light switch.', can: 'The can is full! It must be emptied on the grass first.' }[why], 6); return true; }
    const far1 = Math.hypot(player.x - d.x, player.z - d.z) || 1, near = clamp(far1, 0.6, 0.72), x = d.x + (player.x - d.x) / far1 * near, z = d.z + (player.z - d.z) / far1 * near; if (far1 > 2.6 || !stand(x, z) && far1 > 0.9) { c.say('Step a little closer to it, then tap it again.', 5); return true; }
    const to = stand(x, z) ? [x, z] : [player.x, player.z], l = Math.hypot(d.x - to[0], d.z - to[1]) || 1; MESS.lift = { d, t: 0, tool: DROP.scoop(), x0: player.x, z0: player.z, to, fx: (d.x - to[0]) / l, fz: (d.z - to[1]) / l, on: 0, got: false, up: false }; c.hush?.(); c.sound('tap'); return true;
  }
  /** Runs every frame after the scoop has been put in her hand: from there to the floor, under the dropping, and back with it. */
  function lifting(dt) {
    const q = MESS.lift; if (!q) return; const T = DROP.scoop(), d = q.d; if (!T || T !== q.tool) { if (q.on && !q.got) { q.tool.G.remove(d.m); DROP.drop(d.m); MESS.poos.splice(MESS.poos.indexOf(d), 1); } MESS.lift = null; return; } q.t += dt; const u = q.t - 0.75;
    if (!q.on && (Math.hypot(player.vx || 0, player.vz || 0) > 0.35 || c.gliding?.() || q.t > 1 && far([player.x, player.z], q.to) > 0.3)) { d.m.position.y = F; MESS.lift = null; return; }                      // she walks off before it is on the pan: it stays where it lies
    if (q.t < 1) { const e = E(q.t / 0.8); player.x = q.x0 + (q.to[0] - q.x0) * e; player.z = q.z0 + (q.to[1] - q.z0) * e; } if (q.t < 1.4) { const k = 1 - Math.exp(-dt * 5), dx = d.x - player.x, dz = d.z - player.z; player.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - player.yaw), Math.cos(Math.atan2(-dx, -dz) - player.yaw)) * k; player.pitch += (Math.atan2(F + 0.05 - (player.y + eye0 - LOW), Math.hypot(dx, dz)) - player.pitch) * k; }
    const o = T.G, size = 0.9, k = E(u / 0.55) * (1 - E((u - 1.95) / 0.6)), along = -0.12 + 0.19 * E((u - 0.6) / 0.7), rise = 0.12 * E((u - 1.5) / 0.5), tilt = 0.32 - 0.26 * E((u - 0.35) / 0.4) + 0.1 * E((u - 1.5) / 0.4);
    SE.set(-tilt, Math.atan2(-q.fx, -q.fz), 0); SQ.setFromEuler(SE); SN.copy(T.nose).multiplyScalar(size).applyQuaternion(SQ); SP.set(d.x + q.fx * along, F + 0.004 + rise + 0.07 * (1 - E(u / 0.55)), d.z + q.fz * along).sub(SN);
    o.position.lerp(SP, k); o.quaternion.slerp(SQ, k); o.scale.setScalar(o.scale.x + (size - o.scale.x) * k); o.updateMatrixWorld(true);
    if (!q.on) { d.m.position.y = F; if (u > 0.5) d.m.position.y += DROP.rest(T, d.m); if (u > 0.6 && !q.scr) { q.scr = true; c.sound('swish', 0.6); } if (u >= 1.32) { q.on = 1e-6; o.attach(d.m); q.from = d.m.position.clone(); q.turn = d.m.quaternion.clone(); q.seat = DROP.seat(T); q.n = DROP.n(); c.sound('rustle'); } }
    else if (!q.got) { q.on += dt; const e = E(q.on / 0.35); d.m.position.lerpVectors(q.from, q.seat, e); d.m.position.y = Math.max(d.m.position.y, q.seat.y); SQ.setFromAxisAngle(UP, q.n * 1.9); d.m.quaternion.slerpQuaternions(q.turn, SQ, e); d.m.position.y += DROP.rest(T, d.m) / o.scale.x; if (q.on > 0.42) { q.got = true; d.gone = true; MESS.poos.splice(MESS.poos.indexOf(d), 1); DROP.take(T, d.m, d.size); note?.('house poo'); } }
    if (u > 1.9) q.up = true; if (u > 2.6) { MESS.lift = null; if (!MESS.said.got) { MESS.said.got = true; c.say('Got it! Now empty the scoop into the can under the light switch.', 6); } }
  }
  /** A tap on it: it is happy, and changes between coming along and staying. With a shell brush in her hand, it gets brushed. */
  function tap(ray) { if (MESS.lift) return true; if (DROP && MESS.poos.length && S.zone === 'hall') { const d = nearPoo(ray); if (d && scoopUp(d)) return true; } if (!G.visible || S.held) return false; at.copy(p); at.y += 0.06; const r = at.distanceTo(camera.position), hit = Math.sqrt(ray.distanceSqToPoint(at)) <= Math.max(0.12, 0.035 * r); if (S.scrub) { const q = S.scrub; if (!hit) q.end ||= q.t; else if (!q.end && q.lanes < 9 && q.t > REACH) q.lanes = Math.max(q.lanes, Math.ceil((q.t - REACH) / LANE) + 2); return true; } if (away() > 5 || c.busy() || !hit) return false; { const b = c.shellBrush?.(); if (b) { brushIt(b); return true; } } if (S.trick) stop(); S.nap = 0; S.path = null; S.lead = null; S.wait = 4; S.idle = 0; S.by = 0; S.stay = !S.stay; if (!S.stay) { S.trail = [[player.x, player.z]]; S.lost = true; } if (!(Math.random() < 0.5 && any(d => d !== 'wall' && d !== 'slide'))) t.surprise(); c.sound('tap'); c.say(S.stay ? `${name()} stays here${S.at === 'hall' ? ' and explores' : ''}. Tap it again to go together.` : `${name()} comes along!`); return true; }
  return { SKIN, lay, high, measure, quit, TUFTS, BR, TRICKS, IDLE, OOPS, MESS, oops, idle, fits, start, known, lead: V0, learn: n => { play1 = n; next = 0; }, G, S, T: t.T, t, dark, step, tap, dress, free, good, spots, meet, go, put, into };
}
