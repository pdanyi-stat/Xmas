/* ════════════════════════════════════════════════════════════════════
   THE IMAGING ROOM
   A CT ring, a small MRI and an ultrasound table. Each has its own big screen, and each
   picture is worked out from the same solid body, so what she finds in one shows in all.
   Drag on a screen to travel through the animal or to turn its skeleton.
   ════════════════════════════════════════════════════════════════════ */
export function imaging(k) {
  const { THREE, c, F, V, K, I, A, T, mat, group, scan, screen, buttons, blob, label, picture, before, walkTo, say, ride, turtle, box, soft, lathe, put, limb } = k, { clamp, smoothstep: S, lerp } = THREE.MathUtils, { player } = c, TAU = Math.PI * 2, api = k.clinic;
  const CT = { id: 'ct', x: 15.45, z: -15.72, mode: 'slice' }, MR = { id: 'mri', x: 17.75, z: -15.72, mode: 'cc' }, US = { id: 'echo', x: 18.62, z: -12.95, mode: 'heart' }, ALL = [CT, MR, US], H = 0.12, SLIDE = 0.98;
  for (const s of ALL) Object.assign(s, { phase: 'idle', t: 0, d: 0, v: 0, bed: 0, dirty: true, spin: 0, turn: [0.6, 0.35], idle: 9 });
  const SOLID = [[CT.x - 0.72, CT.x + 0.72, I.z0, -14.62], [MR.x - 0.78, MR.x + 0.78, I.z0, -14.62], [18.2, I.x1, -13.5, -12.4]], look = s => s === US ? before(I.x1 - 0.06, F + 1.75, US.z, -Math.PI / 2, 1.02, 0.95, 1.5) : before(s.x, F + 1.9, s.z + 0.04, 0, 1.05, 1.0, 1.5);

  function gantry(s, w, top, r, deep, m) {
    const z1 = s.z, z0 = z1 - deep, cy = 0.99, q = new THREE.Shape(), R = 0.16, x0 = -w / 2, x1 = w / 2, y0 = 0.02, y1 = top; q.moveTo(x0 + R, y0); q.lineTo(x1 - R, y0); q.quadraticCurveTo(x1, y0, x1, y0 + R); q.lineTo(x1, y1 - R); q.quadraticCurveTo(x1, y1, x1 - R, y1); q.lineTo(x0 + R, y1); q.quadraticCurveTo(x0, y1, x0, y1 - R); q.lineTo(x0, y0 + R); q.quadraticCurveTo(x0, y0, x0 + R, y0); const h = new THREE.Path(); h.absarc(0, cy, r + 0.05, 0, TAU, true); q.holes.push(h);
    put(m, new THREE.ExtrudeGeometry(q, { depth: deep - 0.08, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 40 }), s.x, F, z0 + 0.04);
    // The bore: a flared lip and a smooth inside
    const lip = new THREE.LatheGeometry([[r + 0.075, 0.045], [r + 0.045, 0.03], [r + 0.012, 0], [r, -0.05], [r, -deep + 0.02]].reverse().map(p => new THREE.Vector2(...p)), 48).rotateX(Math.PI / 2); put(s === CT ? K.gray : K.inner ||= mat('#dfe8ea', { side: THREE.DoubleSide, gloss: 0.3 }), lip, s.x, F + cy, z1); s.cy = cy; s.r = r;
    box(K.dark, s.x - w / 2 + 0.05, s.x + w / 2 - 0.05, F, F + 0.03, z0 + 0.05, z1 - 0.05); blob(s.x, z0 + deep / 2 + 0.1, w * 1.1, deep * 1.5, 0.55);
  }
  function build() {
    K.inner = mat('#dfe8ea', { side: THREE.DoubleSide, gloss: 0.3 }); group(() => {
      gantry(CT, 1.32, 1.6, 0.27, 0.72, K.shell); gantry(MR, 1.44, 1.6, 0.25, 1.2, K.white);
      for (const s of [CT, MR]) { box(s === CT ? K.deep : K.pad, s.x - 0.5, s.x + 0.5, F + 0.3, F + 0.325, s.z + 0.036, s.z + 0.042); soft(K.gray, s.x - 0.2, s.x + 0.2, F, F + 0.05, -15.62, -14.72, 0.02); soft(K.shell, s.x - 0.11, s.x + 0.11, F + 0.05, F + 0.76, -15.56, -14.95, 0.04); soft(K.gray, s.x - 0.16, s.x + 0.16, F + 0.76, F + 0.8, -15.6, -14.72, 0.012); }
      // Screens stand on the machines
      for (const s of [CT, MR]) { soft(K.dark, s.x - 0.56, s.x + 0.56, F + 1.62, F + 2.5, s.z - 0.03, s.z + 0.03, 0.02); put(K.gray, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), s.x, F + 1.62, s.z - 0.1); }
      { const X = I.x1; soft(K.dark, X - 0.075, X - 0.02, F + 1.32, F + 2.2, US.z - 0.56, US.z + 0.56, 0.02); soft(K.shell, X - 0.8, X - 0.06, F + 0.1, F + 0.7, US.z - 0.5, US.z + 0.5, 0.03); box(K.dark, X - 0.76, X - 0.1, F, F + 0.1, US.z - 0.46, US.z + 0.46); soft(K.gray, X - 0.84, X - 0.04, F + 0.7, F + 0.75, US.z - 0.55, US.z + 0.55, 0.012); soft(K.pad, X - 0.72, X - 0.14, F + 0.75, F + 0.79, US.z - 0.42, US.z + 0.42, 0.016); for (let i = 0; i < 3; i++) lathe([K.mint, K.white, K.pad][i], [[0.001, 0], [0.028, 0], [0.028, 0.11], [0.012, 0.13], [0.008, 0.17], [0.001, 0.17]], X - 0.12, F + 0.75, US.z - 0.44 + i * 0.075, 16); put(K.gray, limb([[X - 0.1, F + 1.34, US.z + 0.46], [X - 0.16, F + 1.18, US.z + 0.44], [X - 0.3, F + 1.24, US.z + 0.36], [X - 0.4, F + 1.12, US.z + 0.26]], () => 0.011, 26, 8)); blob(X - 0.42, US.z, 1.1, 1.3, 0.5); }
      // Cable channel, a warning lamp over the door, a stool
      box(K.gray, I.x0, I.x0 + 0.06, F + 2.3, F + 2.38, I.z0, I.z1); lathe(K.gray, [[0.001, 0], [0.2, 0], [0.2, 0.02], [0.03, 0.05], [0.03, 0.4], [0.17, 0.42], [0.18, 0.47], [0.15, 0.5], [0.001, 0.5]], 14.5, F, -13.9, 26); blob(14.5, -13.9, 0.6, 0.6, 0.5);
    }, scan);
    // The beds slide by themselves
    for (const s of [CT, MR]) { const B = s.bedG = new THREE.Group(); B.add(k.group(() => { soft(K.shell, s.x - 0.15, s.x + 0.15, F + 0.8, F + 0.83, -15.75, -14.68, 0.012); soft(s === CT ? K.pad : K.deep, s.x - 0.13, s.x + 0.13, F + 0.83, F + 0.85, -15.72, -14.7, 0.009); }, scan)); scan.add(B); api.PLACE[s.id] = { x: s.x, z: -15.05, y: F + 0.852, yaw: 0, room: 1 }; }
    api.PLACE.echo = { x: US.x - 0.1, z: US.z, y: F + 0.792, yaw: -Math.PI / 2, room: 1 };
    // The spinning ring inside the CT, behind smoked glass
    { const ring = CT.ring = new THREE.Group(); ring.add(k.group(() => { put(K.steel, new THREE.TorusGeometry(0.42, 0.022, 10, 48), 0, 0, 0); for (let i = 0; i < 3; i++) put([K.orange, K.gray, K.gray][i], new THREE.BoxGeometry(0.16, 0.09, 0.05).rotateZ(-i * TAU / 3), 0.42 * Math.sin(i * TAU / 3), 0.42 * Math.cos(i * TAU / 3), 0); }, scan)); ring.position.set(CT.x, F + CT.cy, CT.z + 0.052); scan.add(ring); const g = new THREE.Mesh(new THREE.RingGeometry(0.345, 0.51, 60), new THREE.MeshBasicMaterial({ color: '#0f2226', transparent: true, opacity: 0.62, depthWrite: false })); g.position.set(CT.x, F + CT.cy, CT.z + 0.108); scan.add(g); const back = new THREE.Mesh(new THREE.RingGeometry(0.345, 0.51, 60), new THREE.MeshBasicMaterial({ color: '#122a2e' })); back.position.set(CT.x, F + CT.cy, CT.z + 0.042); scan.add(back); }
    // The probe on its arm: a small rounded wand
    { const P = US.probe = new THREE.Group(); P.add(k.group(() => { lathe(K.shell, [[0.001, 0.11], [0.013, 0.108], [0.016, 0.06], [0.022, 0.03], [0.024, 0.01], [0.001, 0.008]], 0, 0, 0, 20); lathe(K.black, [[0.024, 0.01], [0.022, 0.002], [0.012, -0.002], [0.001, -0.003]], 0, 0, 0, 20); }, scan)); P.position.set(US.x - 0.27, F + 0.89, US.z + 0.02); P.rotation.z = 1.1; scan.add(P); }
    for (const s of [CT, MR]) { s.scr = screen(1.06, 0.82, s.x, F + 2.06, s.z + 0.034, 0, scan, '#0b171b'); s.btn = buttons(1.06, 0.14, s.x, F + 1.5, s.z + 0.05, 0, scan, () => words(s)); }
    US.scr = screen(1.06, 0.82, I.x1 - 0.078, F + 1.76, US.z, -Math.PI / 2, scan, '#0b171b'); US.btn = buttons(1.06, 0.14, I.x1 - 0.08, F + 1.22, US.z, -Math.PI / 2, scan, () => words(US));
    const at = (t, s) => { const p = k.paper(512, 80, (g, w, h) => { g.fillStyle = '#2f7f6d'; g.beginPath(); g.roundRect(0, 0, w, h, 24); g.fill(); g.fillStyle = '#fff'; g.font = '600 48px Fredoka, "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 3); }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.097), new THREE.MeshBasicMaterial({ map: p.t, transparent: true })); m.position.set(s === US ? I.x1 - 0.03 : s.x, F + (s === US ? 2.3 : 2.6), s === US ? US.z : s.z); m.rotation.y = s === US ? -Math.PI / 2 : 0; scan.add(m); }; at('CT', CT); at('MRI', MR); at('ULTRASOUND', US);
    label('TREATMENT', { x: 14.85, w: 0.45, h: 2.1 }, I.z1 - 0.03, Math.PI, scan);
  }
  const words = s => s.phase === 'scan' ? [['none', 'Scanning...', false]] : s.phase !== 'see' ? [['start', s === US ? 'Start the ultrasound' : 'Start the ' + (s === CT ? 'CT' : 'MRI'), false, true]] : s === CT ? [['slice', 'Slices', s.mode === 'slice'], ['bones', 'Skeleton', s.mode === 'bones'], ['shell', 'Shell', s.mode === 'shell']] : s === MR ? [['cc', 'Front to back', s.mode === 'cc'], ['dv', 'Top to bottom', s.mode === 'dv'], ['lat', 'Side to side', s.mode === 'lat']] : [['heart', 'Heart', s.mode === 'heart'], ['tummy', 'Tummy', s.mode === 'tummy']];

  /* ── Pictures ────────────────────────────────────────────────────── */
  const wide = 1.06 / 0.82, G = () => api.body('hurt'), span = m => { const s = G().userData.size; return (m === 'cc' ? s.z : m === 'dv' ? s.y : s.x) / 2 * 0.94; };
  function plane(m) { const g = G().userData, s = g.size; return m === 'cc' ? { from: V(0, 0, 1), up: V(0, 1, 0), at: g.mid, half: s.x / 2 * 0.98, wide } : m === 'dv' ? { from: V(0, 1, 0), up: V(1, 0, 0), at: g.mid, half: Math.max(s.x / 2, s.z / 2 / wide) * 1.05, wide } : { from: V(1, 0, 0), up: V(0, 1, 0), at: g.mid, half: s.z / 2 / wide * 1.05, wide }; }
  function slice(s, film, m) { const sc = k.sc(), g = G(), v = plane(m), d = s.d * span(m); s.sum ||= sc.target(664, 512); s.pic ||= picture(664, 512); sc.measure(g, v, s.sum, [d, H]); sc.develop(film, s.sum, s.pic, { uK: g.userData.k, uSlab: 2 * H, ...sc.corners(v, d), ...(film === sc.ct ? { uBed: m === 'cc' ? 0.19 : 9 } : {}) }); s.scr.u.tA.value = s.pic.texture; }
  function solid3(s) {
    const sc = k.sc(), g = G(); if (!s.cam) { s.cam = new THREE.PerspectiveCamera(28, wide, 1, 300); s.world = new THREE.Scene(); s.world.background = new THREE.Color(0.012, 0.03, 0.036); s.a = new THREE.Mesh(g.userData.bones, sc.bones); s.b = new THREE.Mesh(g.userData.bones, sc.bones.clone()); s.b.material.uniforms.uRelief.value = sc.relief; s.b.material.uniforms.uShell.value = 1; sc.bones.uniforms.uShell.value = 0; s.world.add(s.a, s.b); s.deep = new THREE.WebGLRenderTarget(996, 770, { type: THREE.UnsignedByteType, samples: 4 }); }
    const [y, p] = s.turn, R = 46; s.cam.position.set(R * Math.sin(y) * Math.cos(p), 3.4 + R * Math.sin(p), R * Math.cos(y) * Math.cos(p)); s.cam.lookAt(0, 3.4, 0.4); s.b.visible = s.mode === 'shell'; const u = sc.bones.uniforms; u.uGlow.value.set(...g.userData.pins.hurt); u.uGlowR.value = s.mode === 'bones' ? 1.5 : 0; sc.run(s.world, s.cam, s.deep); u.uGlowR.value = 0; s.scr.u.tA.value = s.deep.texture;
  }
  function sound(s, t) { const sc = k.sc(), g = G(), p = g.userData.pins, u = g.userData.k, heart = s.mode === 'heart', at = heart ? V(s.v * 1.5 * u, p.heart[1] + 1.4 * u, 3 * u) : V(s.v * 1.5 * u, p.bladder[1] + 1.2 * u, -4.6 * u), v = { from: V(1, 0, 0).applyAxisAngle(V(0, 0, 1), s.v * 0.35), up: V(0, 0, heart ? 1 : -1), at, half: 4.6 * u, wide }, d = s.d * 3.2 * u, beat = Math.pow(Math.max(0, Math.sin(t * 3.4)), 3); s.sum ||= sc.target(664, 512); s.pic ||= picture(664, 512); sc.measure(g, v, s.sum, [d, H], beat); sc.develop(sc.echo, s.sum, s.pic, { uK: u, uSlab: 2 * H, uTime: t, uFan: 0.62, ...sc.corners(v, d) }); s.scr.u.tA.value = s.pic.texture; }
  function paint(s, t) { if (s === US) return sound(s, t); if (s === MR) return slice(s, k.sc().mri, s.mode); return s.mode === 'slice' ? slice(s, k.sc().ct, 'cc') : solid3(s); }

  /* ── What happens at each machine ────────────────────────────────── */
  function put1(s, id) {
    if (id === 'none') return; if (id === 'start') { if (ALL.some(q => q.phase === 'scan') || api.R.path) return; for (const q of ALL) if (q !== s) { q.phase = 'idle'; q.scr.u.uOn.value = 0; } s.phase = 'load'; walkTo(look(s)); ride(s.id, () => { s.phase = 'scan'; s.t = 0; s.d = 1; s.dirty = true; s.mode = s === CT ? 'slice' : s === MR ? 'cc' : 'heart'; s.scr.u.uOn.value = 1; c.sound('click'); if (s === US) { s.phase = 'see'; s.d = -0.25; s.v = 0; s.idle = 0; turtle.act('giggle'); say('That gel tickles! Drag on the screen to move the probe. Can you find the beating heart?'); } else say(s === CT ? 'The ring turns around and takes a picture at every step.' : 'The MRI uses a strong magnet. It knocks and hums, but it does not hurt.'); }); return; }
    if (s.mode === id) return; s.mode = id; s.d = 0; s.dirty = true; s.idle = 0; c.sound('click'); if (id === 'bones' || id === 'shell') say(id === 'bones' ? 'Drag to turn it. The orange glow shows the broken bone.' : 'The shell is made of about sixty bones, all grown together.'); if (id === 'tummy') { s.d = 0; say('The dark, round shape is the bladder. It is full of water, so sound goes right through.'); }
  }
  let clock = 0, hold = null, lag = 0;
  function step(dt, t) {
    clock = t; lag += dt; const near = s => { const P = look(s); return Math.hypot(player.x - P.x, player.z - P.z) < 2.2; };
    for (const s of ALL) {
      s.btn.draw(); s.t += dt; s.idle += dt; s.scr.u.uBar.value = 0;
      if (s !== US) { const in1 = s.phase === 'scan' ? S(s.t, 0, 1.2) * (1 - S(s.t, 6.2, 7.4)) : 0, travel = s.phase === 'scan' ? S(s.t, 0, 1.1) * 0.52 + clamp((s.t - 1.1) / 4.9, 0, 1) * 0.26 : 0, want = s.phase === 'scan' ? s.t < 6.1 ? travel : 0.78 * (1 - S(s.t, 6.1, 7.3)) : 0; s.bed = want; void in1; s.bedG.position.z = -s.bed * SLIDE; if (api.R.at === s.id && !api.R.path) T.G.position.z = api.PLACE[s.id].z - s.bed * SLIDE; }
      if (s.phase === 'scan') { const u = clamp((s.t - 1.1) / 4.9, 0, 1); s.scr.u.uBar.value = Math.max(0.001, u); s.scr.u.uReveal.value = 1; turtle.T.calm = true; if (s.t > 1.1 && u < 1) { s.d = 1 - 2 * u; s.dirty = true; if (s === MR && Math.floor(s.t * 3) !== s.knock) { s.knock = Math.floor(s.t * 3); if (s.knock % 7 < 4) c.sound('tap'); } } if (s.t > 7.4) { s.phase = 'see'; s.d = 0; s.v = 0; s.idle = 0; s.dirty = true; c.chime([659, 784, 988]); say(s === CT ? 'Done! Drag up and down to travel through the turtle. Then look at the skeleton.' : 'Done! Water shines on an MRI, so soft parts show up best. Drag to look around.'); } }
      if (s === CT) { s.spin += ((s.phase === 'scan' && s.t > 0.6 && s.t < 6.6 ? 7.5 : 0) - s.spin) * (1 - Math.exp(-dt * 1.4)); if (s.spin > 0.01) s.ring.rotation.z -= s.spin * dt; }
      if (s.phase !== 'see' && s.phase !== 'scan') continue; if (!near(s)) continue;
      if (s.phase === 'see' && s.idle > 3.5 && !hold && s !== US) { if (s === CT && s.mode !== 'slice') s.turn[0] += dt * 0.35; else s.d = 0.92 * Math.sin((s.idle - 3.5) * 0.45); s.dirty = true; }
      if (s === US ? lag > 0.045 : s.dirty) { paint(s, t); s.dirty = false; if (s === US) lag = 0; }
      if (s === US) { const p = turtle.head.getWorldPosition(V(0, 0, 0)), heart = s.mode === 'heart'; s.probe.position.set(lerp(s.probe.position.x, T.G.position.x + (heart ? -0.128 : 0.118), 0.2), F + 0.855, T.G.position.z + 0.05 + 0.03 * s.d); s.probe.rotation.set(s.v * 0.3, 0, heart ? 0.95 : -0.95); void p; }
    }
  }
  const active = () => ALL.find(s => s.phase === 'see' && Math.hypot(player.x - look(s).x, player.z - look(s).z) < 1.3);
  function grab(ray, x, y) { const s = active(); if (!s || !s.scr.hit(ray) || s.btn.hit(ray)) return false; hold = { s, x, y, far: 0 }; return true; }
  function turn(x, y) { if (!hold) return; const { s } = hold, w = Math.min(innerHeight, innerWidth * 1.2) * 0.5, dx = (x - hold.x) / w, dy = (y - hold.y) / w; hold.x = x; hold.y = y; s.idle = 0; s.dirty = true; if (s === CT && s.mode !== 'slice') { s.turn[0] -= dx * 3.2; s.turn[1] = clamp(s.turn[1] + dy * 2.4, -1.2, 1.35); } else if (s === US) { s.d = clamp(s.d + dx * 1.6, -1, 1); s.v = clamp(s.v + dy * 1.6, -1, 1); } else s.d = clamp(s.d + (dy + dx) * 1.7, -1, 1); }
  function release() { hold = null; }
  function tap(ray) { for (const s of ALL) { const b = s.btn.hit(ray); if (b) { put1(s, b[0]); return true; } } for (const s of ALL) if (s.scr.hit(ray) || s !== US && Math.abs(ray.origin.x + ray.direction.x * (s.z - ray.origin.z) / ray.direction.z - s.x) < 0.7 && ray.direction.z < -0.2 && ray.origin.y + ray.direction.y * (s.z - ray.origin.z) / ray.direction.z - F > 0.5) { const P = look(s); if (Math.hypot(player.x - P.x, player.z - P.z) > 0.4) walkTo(P); else if (s.phase === 'idle') put1(s, 'start'); return true; }
    if (ray.distanceSqToPoint(T.G.position) < 0.03) { turtle.surprise(); c.sound('tap'); return true; } return false; }
  return { build, step, tap, grab, turn, release, SOLID, CT, MR, US, start: put1, look, busy: () => ALL.some(s => (s.phase === 'scan' || s.phase === 'see') && Math.hypot(player.x - look(s).x, player.z - look(s).z) < 1.6), paint };
}
