/* ════════════════════════════════════════════════════════════════════
   THE WORKSHOP
   A 3D printer on the south wall of the treatment room. She picks what to make, its style
   and its color, watches it grow layer by layer, puts the pieces together with her finger,
   and tries it on the turtle. The pieces are the same ones the turtle then wears.
   ════════════════════════════════════════════════════════════════════ */
export const PLASTICS = [['Orange', '#ff8a4c'], ['Yellow', '#ffd23f'], ['Green', '#7ccf5a'], ['Blue', '#4aa8ea'], ['Purple', '#a77bea'], ['Pink', '#ff7fb0']];
export function printer(k) {
  const { THREE, c, F, V, K, W, T, group, ward, screen, buttons, blob, walkTo, say, ride, turtle, box, soft, lathe, put, limb } = k, { clamp, lerp } = THREE.MathUtils, { player } = c, z1 = W.z1, TOP = F + 0.9, P = { x: 17.98, z: z1 - 0.33, bed: F + 1.0, w: 0.24 }, MAT = { x: 17.02, z: z1 - 0.34, y: TOP + 0.012 }, SOLID = [16.0, 18.5, z1 - 0.64, z1], ease = q => q * q * (3 - 2 * q);
  const COLORS = PLASTICS, S = { phase: 'pick', what: k.tale?.()?.S.done.has('foot') ? 'cart' : 'foot', style: { foot: 'paw', cart: 'flower' }, color: { foot: 0, cart: 3 }, t: 0, fast: false, parts: [], hold: null }, SIZE = { foot: 0.056, cart: 0.024 }, cut = { value: 1e3 };
  const stand = () => ({ x: 17.25, z: z1 - 1.72 - (c.camera.aspect < 1 ? 0.25 : 0), yaw: Math.PI, pitch: -0.2 }), here = () => Math.hypot(player.x - stand().x, player.z - stand().z) < 0.8 && Math.cos(player.yaw) < -0.6, color = () => COLORS[S.color[S.what]][1];
  const NAMES = { cup: 'cup', spring: 'spring', sole: 'sole', frame: 'frame', wheelL: 'wheel', wheelR: 'wheel', strap: 'strap' };
  const can = () => !k.tale() || k.tale().can(S.what);
  function rows(i) {
    if (S.phase === 'pick') return i === 0 ? [['foot', 'A foot', S.what === 'foot'], ['cart', 'Wheels', S.what === 'cart'], can() ? ['print', 'Print it!', false, true] : ['none', S.what === 'foot' ? 'After the X-rays' : 'Later', false]] : i === 1 ? turtle.STYLES[S.what].map(([id, t]) => ['s' + id, t, S.style[S.what] === id]) : COLORS.map(([t, h], j) => ['c' + j, t, S.color[S.what] === j, false, h]);
    if (i === 2) return [['none', S.phase === 'print' ? `${Math.round(clamp(S.t / S.long, 0, 1) * 100)}% done` : S.phase === 'build' ? 'Drag each piece to its glowing place' : 'Every piece fits!', false]];
    if (i === 1) return S.phase === 'print' ? [['fast', S.fast ? 'Printing fast' : 'Print faster', S.fast]] : [['again', 'Start over', false]];
    return S.phase === 'print' ? [['none', 'Printing, layer by layer', false]] : S.phase === 'build' ? [['none', `${S.parts.filter(p => p.set).length} of ${S.parts.length} pieces joined`, false]] : [['wear', S.phase === 'fit' ? 'Fitting...' : 'Try it on!', false, S.phase === 'done']];
  }
  function build() {
    group(() => {
      soft(K.wood, 16.05, 18.45, TOP - 0.045, TOP, z1 - 0.6, z1, 0.01); for (const x of [16.1, 17.1, 18.34]) soft(K.white, x, x + 0.06, F, TOP - 0.045, z1 - 0.56, z1 - 0.03, 0.01); soft(K.white, 16.1, 18.4, F + 0.3, F + 0.33, z1 - 0.52, z1 - 0.03, 0.006); for (let i = 0; i < 4; i++) soft([K.mint, K.orange, K.pad, K.mint][i], 16.24 + i * 0.2, 16.4 + i * 0.2, F + 0.33, F + 0.5, z1 - 0.42, z1 - 0.12, 0.012);
      // The printer: a base, two posts, a beam, a bed, a spool
      const { x, z } = P; soft(K.dark, x - 0.33, x + 0.33, TOP, TOP + 0.075, z - 0.22, z + 0.22, 0.014); soft(K.black, x - P.w, x + P.w, P.bed - 0.014, P.bed, z - 0.15, z + 0.15, 0.004); for (const s of [-1, 1]) { soft(K.steel, x + s * 0.3 - 0.018, x + s * 0.3 + 0.018, TOP + 0.07, TOP + 0.62, z + 0.06, z + 0.1, 0.004); put(K.steel, new THREE.CylinderGeometry(0.006, 0.006, 0.54, 8), x + s * 0.265, TOP + 0.34, z + 0.08); } soft(K.dark, x - 0.33, x + 0.33, TOP + 0.6, TOP + 0.65, z + 0.05, z + 0.11, 0.008); put(K.black, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10).rotateX(Math.PI / 2), x + 0.08, TOP + 0.74, z + 0.08); soft(K.dark, x + 0.06, x + 0.1, TOP + 0.64, TOP + 0.75, z + 0.07, z + 0.1, 0.004);
      soft(K.pad, MAT.x - 0.36, MAT.x + 0.36, TOP, MAT.y, MAT.z - 0.23, MAT.z + 0.23, 0.004); soft(K.mint, 16.18, 16.62, TOP, TOP + 0.014, z1 - 0.48, z1 - 0.16, 0.006);
    }); blob(17.25, z1 - 0.3, 2.7, 0.9, 0.5);
    // What moves: the beam, the head and the spool
    { const { x, z } = P, beam = T.beam3 = new THREE.Group(), head = T.head3 = new THREE.Group(); beam.add(k.group(() => soft(K.steel, x - 0.31, x + 0.31, -0.014, 0.014, z + 0.05, z + 0.075, 0.003))); head.add(k.group(() => { soft(K.shell, -0.035, 0.035, 0.018, 0.1, -0.03, 0.035, 0.01); lathe(K.gray, [[0.002, 0], [0.006, 0.008], [0.014, 0.014], [0.014, 0.024], [0.001, 0.024]], 0, 0, 0, 14); })); ward.add(beam, head); const spool = T.spool = new THREE.Group(), m = T.spoolMat = k.mat('#ff8a4c', { gloss: 0.35, grit: 0.2 }); spool.add(k.group(() => { lathe(K.black, [[0.012, -0.03], [0.09, -0.03], [0.09, -0.024], [0.03, -0.024], [0.03, 0.024], [0.09, 0.024], [0.09, 0.03], [0.012, 0.03]], 0, 0, 0, 30); lathe(m, [[0.03, -0.023], [0.076, -0.023], [0.076, 0.023], [0.03, 0.023]], 0, 0, 0, 30); })); spool.rotation.x = Math.PI / 2; spool.position.set(x + 0.08, TOP + 0.74, z + 0.03); ward.add(spool); }
    { const X = MAT.x; S.scr = screen(1.0, 0.62, X, F + 1.83, z1 - 0.05, Math.PI, ward, '#0d1d20'); S.scr.u.uOn.value = S.scr.u.uPad.value = 1; group(() => { soft(K.dark, X - 0.53, X + 0.53, F + 1.49, F + 2.17, z1 - 0.045, z1, 0.015); }); S.rows = [0, 1, 2].map(i => buttons(1.24, 0.115, X, F + 1.415 - i * 0.122, z1 - 0.03, Math.PI, ward, () => rows(i))); }
    k.clinic.PLACE.bench = { x: 16.4, z: z1 - 0.32, y: TOP + 0.018, yaw: Math.PI + 0.5, room: 0 }; model();
  }

  /* ── The turning picture of what she picks ───────────────────────── */
  const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1 / 0.62, 0.1, 100); world.background = new THREE.Color('#2b5a60'); { const d = new THREE.DirectionalLight('#fff6ea', 2.4); d.position.set(3, 5, 4); world.add(new THREE.HemisphereLight('#eafffb', '#456', 1.6), d); } let show = null, rt = null;
  /** The whole thing, joined, in the picked style and color. */
  function whole(what, m) { const G = new THREE.Group(); for (const q of turtle.PIECES[what]) { const p = turtle.piece(q, S.style[what], m); if (/^wheel/.test(q)) p.position.copy(turtle.HUB(q === 'wheelL' ? 1 : -1)); G.add(p); } return G; }
  function drop(G) { G.traverse(o => o.geometry?.dispose()); G.removeFromParent(); }
  function model() { if (show) drop(show); show = new THREE.Group(); const G = whole(S.what, turtle.plastic(color())), b = new THREE.Box3().setFromObject(G), m = b.getCenter(V(0, 0, 0)), s = b.getSize(V(0, 0, 0)).length(); G.position.copy(m).negate(); show.add(G); world.add(show); cam.position.set(0, s * 0.62, s * 1.75); cam.lookAt(0, 0, 0); T.spoolMat?.color.set(color()); }

  /* ── Printing ────────────────────────────────────────────────────── */
  const boxOf = G => { G.updateMatrixWorld(true); return new THREE.Box3().setFromObject(G); };
  function start() {
    clear(); S.phase = 'print'; S.t = 0; S.fast = false; S.long = 15; S.high = 0; const what = S.what, m = turtle.plastic(color(), cut), size = SIZE[what], list = turtle.PIECES[what], spots = what === 'foot' ? [[-0.15, 0], [0, 0.03], [0.15, 0]] : [[0, 0.07], [-0.1, -0.07], [0.1, -0.07], [0, 0]];
    list.forEach((q, i) => { const g = turtle.piece(q, S.style[what], m), G = new THREE.Group(); G.add(g); G.scale.setScalar(size); if (/^wheel/.test(q)) g.rotation.z = Math.PI / 2; const b = boxOf(G), mid = b.getCenter(V(0, 0, 0)); g.position.add(V(-mid.x, -b.min.y, -mid.z).divideScalar(size)); G.position.set(P.x + spots[i][0], P.bed, P.z + spots[i][1]); G.visible = q !== 'strap'; ward.add(G); if (G.visible) S.high = Math.max(S.high, b.max.y - b.min.y); S.parts.push({ q, G, g, set: false, k: 0 }); }); c.sound('click'); cut.value = P.bed; say('Melted plastic comes out in thin lines, and each layer sticks to the one below.');
  }
  function clear() { for (const p of S.parts) { drop(p.G); if (p.ghost) drop(p.ghost); } S.parts = []; S.hold = null; }
  const targetOf = p => { const s = SIZE[S.what] * 1.0, o = S.what === 'foot' ? V(0, 1.66 * s, 0) : V(0, 0.02 * s, 0.4 * 9 * s); return V(MAT.x, MAT.y, MAT.z).add(o).add(/^wheel/.test(p.q) ? turtle.HUB(p.q === 'wheelL' ? 1 : -1).multiplyScalar(s) : V(0, 0, 0)); };
  /** The pieces move over to the mat. The first one lies in the middle already, the others wait around it. */
  function lay() {
    S.phase = 'build'; cut.value = 1e3; const spots = S.what === 'foot' ? [null, [0.2, -0.1], [-0.2, -0.1]] : [null, [0.25, -0.15], [-0.25, -0.15], [0, -0.19]], glow = new THREE.MeshBasicMaterial({ color: '#7dffe0', transparent: true, opacity: 0.22, depthWrite: false });
    S.parts.forEach((p, i) => { p.G.visible = true; const at = targetOf(p); p.g.rotation.z = 0; p.g.position.set(0, 0, 0); const b = boxOf(p.g), mid = b.getCenter(V(0, 0, 0)).sub(p.G.position), low = b.min.y - p.G.position.y; p.mid = mid; p.at = at; if (i === 0) { p.set = true; p.to = at; } else { p.to = V(MAT.x + spots[i][0] - mid.x, MAT.y - low + 0.002, MAT.z + spots[i][1] - mid.z); if (S.what === 'cart' && p.q === 'strap') p.to.y = MAT.y - low; p.ghost = new THREE.Group(); const h = turtle.piece(p.q, S.style[S.what], glow, glow); h.traverse(o => { if (o.material) o.material = glow; }); p.ghost.add(h); p.ghost.scale.setScalar(SIZE[S.what]); p.ghost.position.copy(at); ward.add(p.ghost); } p.from = p.G.position.clone(); p.fly = 0; }); c.chime([523, 659, 784]); say(S.what === 'foot' ? 'All printed! Now build it: the spring goes on the sole, and the cup on top.' : 'All printed! Now build it: two wheels on the axle, and the soft strap over the top.');
  }
  function snap(p) { p.set = true; p.G.position.copy(p.at); if (p.ghost) p.ghost.visible = false; p.pop = 1; c.sound('click'); if (S.parts.every(q => q.set)) { S.phase = 'done'; c.chime([523, 659, 784, 1047]); say(S.what === 'foot' ? 'A springy new foot! Try it on.' : 'What a racing machine! Try it on.'); } else c.sound('tap'); }
  function wearIt() {
    if (S.phase !== 'done' || k.clinic.R.path || !can()) return; S.phase = 'fit'; const what = S.what; walkTo(stand()); ride('bench', () => { const t = turtle.gear; t.tape.visible = false; turtle.wear(what, S.style[what], color()); t[what].visible = true; if (what === 'cart') t.foot.visible = false; else t.cart.visible = false; clear(); k.tale().made(what, S.style[what], S.color[what]); S.phase = 'pick'; S.after = 7; S.dance = 0.9; turtle.T.calm = false; turtle.act('proud'); c.chime([659, 784, 988, 1319]); say(what === 'foot' ? 'It fits! The spring helps with every step.' : 'It fits! Now the wheels do the work of the missing foot.'); });
  }
  function press(id) {
    if (id === 'none' || S.phase === 'fit') return; if (!here()) walkTo(stand()); if (id === 'foot' || id === 'cart') S.what = id; else if (id[0] === 's' && S.phase === 'pick') S.style[S.what] = id.slice(1); else if (id[0] === 'c' && S.phase === 'pick') S.color[S.what] = +id.slice(1); else if (id === 'print') return start(); else if (id === 'fast') { S.fast = true; return void c.sound('click'); } else if (id === 'again') { clear(); S.phase = 'pick'; } else if (id === 'wear') return wearIt(); c.sound('click'); model();
  }

  /* ── Every picture ───────────────────────────────────────────────── */
  function step(dt, clock) {
    S.rows.forEach(r => r.draw()); const close = Math.hypot(player.x - 17.2, player.z - z1) < 3.6;
    if (close && Math.cos(player.yaw) < 0.3) { rt ||= new THREE.WebGLRenderTarget(800, 496, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.colorSpace = THREE.NoColorSpace; show.rotation.y += dt * 0.7; k.sc().run(world, cam, rt); S.scr.u.tA.value = rt.texture; }
    let hx = P.x + 0.2, hz = P.z + 0.06, y = P.bed + 0.09;
    if (S.phase === 'print') { S.t += dt * (S.fast ? 4 : 1); const u = clamp(S.t / S.long, 0, 1), layer = Math.floor(u * 60) / 60; cut.value = P.bed + layer * S.high + 0.0006; y = P.bed + layer * S.high + 0.002; hx = P.x + 0.19 * Math.sin(clock * (S.fast ? 17 : 8)); hz = P.z + 0.11 * Math.sin(clock * (S.fast ? 11 : 5.1)); T.spool.rotation.z -= dt * (S.fast ? 2.4 : 0.8); if (u === 1) lay(); }
    const e = 1 - Math.exp(-dt * 30); T.head3.position.lerp(tmp.set(hx, y, hz), T.head3.position.x ? e : 1); T.beam3.position.y = T.head3.position.y + 0.06;
    for (const p of S.parts) { if (p.fly < 1) { p.fly = Math.min(1, p.fly + dt / 1.1); const q = ease(p.fly); p.G.position.lerpVectors(p.from, p.to, q); p.G.position.y += 0.16 * Math.sin(Math.PI * p.fly); } if (p.pop > 0) { p.pop -= dt * 3; p.G.scale.setScalar(SIZE[S.what] * (1 + 0.12 * Math.max(0, Math.sin(p.pop * Math.PI)))); } if (p.ghost?.visible) p.ghost.children[0].children[0].material.opacity = 0.2 + 0.12 * Math.sin(clock * 4); if (S.hold?.p === p) p.G.position.lerp(S.hold.to, 1 - Math.exp(-dt * 24)); }
    if (S.dance > 0 && (S.dance -= dt) <= 0) turtle.act(turtle.gear.cart.visible ? 'wheelie' : 'dance'); if (S.after > 0 && (S.after -= dt) <= 0 && k.clinic.R.at === 'bench') k.tale().at() === 'ride' ? k.tale().firstRide() : ride(k.tale().free ? 'floor' : 'pen');
  }
  const tmp = V(0, 0, 0), m1 = V(0, 0, 0), plane = new THREE.Plane(V(0, 1, 0), 0), look = V(0, 0, 0);
  const midOf = p => m1.copy(p.G.position).add(p.mid);
  function grab(ray) { if (S.phase !== 'build' || !here()) return false; let best = null, d = 0.1; for (const p of S.parts) if (!p.set && p.fly === 1) { const q = Math.sqrt(ray.distanceSqToPoint(midOf(p))); if (q < d) { d = q; best = p; } } if (!best) return false; S.hold = { p: best, to: best.G.position.clone(), back: best.G.position.clone(), moved: 0 }; turn(ray, true); c.sound('rustle'); return true; }
  /** The piece follows her finger on a pane that faces her and goes through its place, so what she lines up by eye does line up. */
  function turn(ray, first) {
    const h = S.hold; if (!h) return; const p = h.p, goal = look.copy(p.at).add(p.mid); c.camera.getWorldDirection(plane.normal); plane.setFromNormalAndCoplanarPoint(plane.normal, goal); if (!ray.intersectPlane(plane, tmp)) return; if (!first) h.moved++;
    if (!first && tmp.distanceTo(goal) < 0.05) { S.hold = null; snap(p); return; } tmp.x = clamp(tmp.x, MAT.x - 0.5, MAT.x + 0.5); tmp.y = clamp(tmp.y, MAT.y + 0.03, MAT.y + 0.4); h.to.copy(tmp).sub(p.mid);
  }
  function release() { const h = S.hold; S.hold = null; if (!h) return; const p = h.p; if (h.moved < 2) { snapFly(p); return; } p.from = p.G.position.clone(); p.to = h.back.clone(); p.fly = 0; }
  /** A plain tap on a piece helps: it flies to its place by itself. */
  function snapFly(p) { p.from = p.G.position.clone(); p.to = p.at.clone(); p.fly = 0; setTimeout(() => { if (!p.set && S.parts.includes(p)) { p.fly = 1; snap(p); } }, 1150); }
  function tap(ray) { for (const r of S.rows) { const b = r.hit(ray); if (b) { press(b[0]); return true; } } const near = ray.distanceSqToPoint(tmp.set(P.x, P.bed + 0.15, P.z)) < 0.07 || S.scr.hit(ray); if (near) { if (!here()) walkTo(stand()); else if (S.phase === 'print') press('fast'); return true; } return false; }
  const lean = (x, y, z, d) => [x, y, z - d / Math.min(1, c.camera.aspect * 1.05)];
  const focus = () => !here() ? null : S.after > 0 && k.clinic.R.at === 'bench' && !k.clinic.R.path ? { x: 16.4, y: TOP + 0.07, z: z1 - 0.32, yaw: Math.PI, w: 0.4, h: 0.3, from: stand(), eye: lean(16.3, TOP + 0.24, z1 - 0.32, 0.5) } : S.phase === 'print' && S.t > 0.6 ? { x: P.x - 0.02, y: P.bed + 0.07, z: P.z, yaw: Math.PI, w: 0.72, h: 0.42, from: stand(), eye: lean(P.x - 0.16, P.bed + 0.3, P.z, 0.72) } : S.phase === 'build' || S.phase === 'done' ? { x: MAT.x, y: MAT.y + 0.07, z: MAT.z, yaw: Math.PI, w: 0.74, h: 0.5, from: stand(), eye: lean(MAT.x, MAT.y + 0.42, MAT.z, 0.7) } : null;
  return { COLORS, rows, build, step, tap, grab, turn, release, focus, SOLID, S, P, MAT, press, stand };
}
