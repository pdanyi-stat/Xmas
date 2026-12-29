/* ════════════════════════════════════════════════════════════════════
   THE HOUSE TURTLE
   Once it has its wheels, the rescue turtle rolls through the halls. It stays indoors, gives
   way to whoever walks there, comes to say hello, rests by a wall, and is in its clinic log at
   night. It is only built when the story is finished, and only moves its body when it is near.
   ════════════════════════════════════════════════════════════════════ */
import { anatomy } from './clinic-bodies.js?v=1';
import { rescueTurtle } from './clinic-turtle.js?v=4';
export function houseTurtle({ c, F, made, colors, name }) {
  const { THREE, player, camera, solids } = c, { clamp } = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z), turn = (a, b, q) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * q, R = 0.17;
  // A little larger than life, to be found on a wide floor
  const t = rescueTurtle(THREE, anatomy(THREE), { texture: (k, color, repeat) => c.toTexture(k, color, repeat) }), G = t.G, S = { mode: 'roam', path: null, i: 0, wait: 2, v: 0, yaw: 0, hello: 25, aside: 0, met: false, stuck: 0 }; G.scale.setScalar(0.0185); G.visible = false; G.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); c.scene.add(G);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: c.halo, color: '#0a0806', transparent: true, opacity: 0.6, depthWrite: false })); dark.visible = false; c.scene.add(dark);
  /* The halls are dim, and it carries no lamp: its colors glow a little by themselves. */
  function lift() { G.traverse(o => { const m = o.material; if (m?.isMeshStandardMaterial && !m.userData.lit) { m.userData.lit = true; m.emissive.set(m.map ? '#ffffff' : m.color); m.emissiveMap = m.map; m.emissiveIntensity = 0.34; m.needsUpdate = true; } }); }
  function dress() { const [style, color] = made() || ['flower', 3]; t.wear('cart', style, colors[color]?.[1] || '#4aa8ea'); t.gear.cart.visible = true; t.gear.foot.visible = t.gear.tape.visible = false; t.G.traverse(o => { o.castShadow = false; }); lift(); }
  dress();
  /* Indoors is everything before the front doors: points outside are never picked, and no way that leads outside is taken. */
  const indoors = (x, z) => z < c.indoor - 0.9 && z > -9 && Math.abs(x) < 9, free = (x, z) => indoors(x, z) && !solids.some(s => x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R), spots = c.nodes.filter(([x, z]) => free(x, z)), p = G.position, away = () => Math.hypot(player.x - p.x, player.z - p.z);
  function seen(x, z) { const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz) || 1; return d < 16 && (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.35; }
  function go(x, z, mode) { const w = free(x, z) && c.route([p.x, p.z], [x, z]); if (!w || !w.every(q => indoors(...q))) return false; S.path = w.slice(1); S.i = 0; S.mode = mode; S.stuck = 0; return true; }
  function appear() { const l = spots.filter(q => !seen(...q)), q = (l.length ? l : spots).sort((a, b) => Math.hypot(a[0] - player.x, a[1] - player.z) - Math.hypot(b[0] - player.x, b[1] - player.z))[Math.min(1, spots.length - 1)]; if (!q) return false; p.set(q[0], F, q[1]); S.path = null; S.wait = 1; S.hello = 3; return true; }
  /** A place about a step in front of her, a little to the side. */
  function meet() { const a = Math.atan2(p.x - player.x, p.z - player.z); for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) if (go(player.x + 1.15 * Math.sin(a + o), player.z + 1.15 * Math.cos(a + o), 'hello')) return true; return false; }
  function step(dt, here) {
    const on = here && !c.dusky() && !c.busy(); if (!on) { G.visible = dark.visible = false; if (!here || c.dusky()) S.out = false; return; } if (!S.out) { if (!appear()) return; S.out = true; }
    const d = away(), show = d < 13; G.visible = dark.visible = show; S.hello -= dt; const T = t.T; T.speed = 0;
    if (S.path) {
      const q = S.path[S.i]; if (!q) { S.path = null; S.v = 0; if (S.mode === 'hello') { t.surprise(); S.hello = 55 + 60 * Math.random(); S.wait = 6; if (!S.met) { S.met = true; c.say(`${name()} came to say hello!`); } } else S.wait = 2 + 7 * Math.random(); if (S.mode === 'nap') { S.wait = 18; S.nap = 1; } }
      else {
        const dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz), off = Math.atan2(Math.sin(Math.atan2(dx, dz) - S.yaw), Math.cos(Math.atan2(dx, dz) - S.yaw)), front = ((player.x - p.x) * Math.sin(S.yaw) + (player.z - p.z) * Math.cos(S.yaw)) / (d || 1), stop = d < 0.95 && front > 0.25; S.stuck = stop ? S.stuck + dt : 0;
        const want = stop ? 0 : (S.mode === 'hello' ? 0.62 : 0.4) * (Math.abs(off) > 0.8 ? 0.12 : 1); S.v += (want - S.v) * (1 - Math.exp(-dt * 4)); if (!stop) S.yaw += clamp(off, -2.6 * dt, 2.6 * dt); p.x += Math.sin(S.yaw) * S.v * dt; p.z += Math.cos(S.yaw) * S.v * dt; T.speed = S.v / 0.0185 + (Math.abs(off) > 0.5 ? 1.5 : 0); if (l < (S.i === S.path.length - 1 ? 0.12 : 0.3)) S.i++; if (S.stuck > 3) { S.path = null; S.wait = 0.5; }
      }
    } else { S.v = 0; if ((S.wait -= dt) < 0 && (!t.T.act || !show)) { S.nap = 0; if (S.hello < 0 && d < 9 && meet()) { /* on its way to her */ } else { const q = spots[Math.random() * spots.length | 0]; if (q) go(q[0] + Math.random() - 0.5, q[1] + Math.random() - 0.5, Math.random() < 0.25 ? 'nap' : 'roam') || (S.wait = 0.6); } } }
    // She always has the right of way: it rolls aside when she comes too close
    if (d < 0.62) { const k = (0.62 - d) * 3.2 * dt, a = Math.atan2(p.x - player.x, p.z - player.z); for (const o of [0, 0.9, -0.9, 1.7, -1.7]) { const x = p.x + k * Math.sin(a + o), z = p.z + k * Math.cos(a + o); if (free(x, z)) { p.x = x; p.z = z; T.speed = Math.max(T.speed, 4); break; } } }
    T.sleep += ((S.nap ? 1 : 0) - T.sleep) * (1 - Math.exp(-dt * 1.5)); if (show) { T.hasLook = d < 5; T.look.set(player.x, player.y + player.eye, player.z); t.face(S.yaw); t.step(dt); dark.position.set(p.x, F + 0.006, p.z); dark.rotation.y = S.yaw; }
  }
  const at = V(0, 0, 0);
  /** A tap on it, from up to five metres away. */
  function tap(ray) { if (!G.visible || away() > 5 || c.busy()) return false; at.copy(p); at.y += 0.06; const far = at.distanceTo(camera.position); if (Math.sqrt(ray.distanceSqToPoint(at)) > Math.max(0.12, 0.035 * far)) return false; S.nap = 0; S.path = null; S.wait = 4; t.surprise(); c.sound('tap'); if (far > 2.2) { S.wait = 0.2; S.hello = -1; } return true; }
  return { G, S, T: t.T, t, step, tap, dress, free, spots, meet, go };
}
