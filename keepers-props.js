/* ════════════════════════════════════════════════════════════════════
   THINGS SHE CAN PICK UP
   The loose things in the keepers' rooms: rain jackets on their pegs, fire extinguishers, a hard hat, rubber boots,
   buckets, a toolbox, a wet-floor sign, cartons, spray bottles, hay bales, a first-aid kit.
   A tap on one: she steps up to it, it comes off its peg, shelf or the floor and floats low in her view, with no hand
   (as the tools in the hall do). She can walk about with it. A tap on a free peg, a shelf, a counter or the floor sets
   it down there, and there it stays. A tap anywhere else, or leaving the room, puts it back where it last stood.
   Nothing is saved: a new visit starts with everything in its own place.
     const P = props({ THREE, c, F, K, V, mat, paper, player })
     P.room(where, root, { floor: [x0, x1, z0, z1], keep(x, z), tops: [[x0, x1, z0, z1, y]], pegs: [[x, y, z, yaw, kind]] })
     P.put(where, kind, rest, options)      rest: { peg: i } | { top: i, x, z, yaw } | { x, z, yaw } (on the floor)
     P.tap(ray, where) -> true when the tap was for one of them      P.step(dt, where)      P.held
   Every thing is one shape with painted corners (one drawing call), plus a label where it has one.
   Rules kept: it rests on what is under it, it never passes through a wall while carried, it is never drawn in two places.
   ════════════════════════════════════════════════════════════════════ */
export function props(k) {
  const { THREE, c, F, V, mat, paper, player, cart } = k, { put, limb, apart } = c.kit, { clamp, lerp, smoothstep: S } = THREE.MathUtils, FF = 'Fredoka, "IBM Plex Sans", system-ui, sans-serif';
  const camera = c.camera, PAINT = mat('#ffffff', { vertexColors: true, gloss: 0.34, grit: 0 }), CLOTH = mat('#ffffff', { vertexColors: true, gloss: 0.05, grit: 0.28 }), METAL = mat('#ffffff', { vertexColors: true, gloss: 0.95, grit: 0 }), ROUGH = mat('#ffffff', { vertexColors: true, gloss: 0, grit: 0.75 });
  const shade = new THREE.MeshBasicMaterial({ map: c.halo, color: '#000', transparent: true, opacity: 0.42, depthWrite: false });
  const col = new THREE.Color();
  /** Paints a shape one color, corner by corner, so that a whole thing can be a single mesh. */
  const tint = (g, hex) => { col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  /* A room in another light (the clinic) asks for the shared keepers' kit instead: there a whole thing is one mesh, and each piece only says how shiny it is. */
  PAINT.shine = 0.5; CLOTH.shine = 0.12; METAL.shine = 1.5; ROUGH.shine = 0.04; let ADD = null, KITLIT = false;
  const one = f => KITLIT && k.made ? k.made(add => { ADD = add; try { f(); } finally { ADD = null; } }) : apart(f);
  const P = (m, hex, g, x = 0, y = 0, z = 0) => ADD ? ADD(g.translate(x, y, z), hex, m.shine) : put(m, tint(g, hex), x, y, z);
  const bx = (m, hex, x0, x1, y0, y1, z0, z1) => P(m, hex, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rb = (m, hex, x0, x1, y0, y1, z0, z1, b = 0.01) => { const w = (x1 - x0) / 2 - b, h = (y1 - y0) / 2 - b, s = new THREE.Shape([[-w, -h], [w, -h], [w, h], [-w, h]].map(p => new THREE.Vector2(...p))); P(m, hex, new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }), (x0 + x1) / 2, (y0 + y1) / 2, z0 + b); };
  const lat = (m, hex, pts, x = 0, y = 0, z = 0, seg = 24) => P(m, hex, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), x, y, z);
  const cyl = (m, hex, r0, r1, h, x, y, z, seg = 16, turn = null) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); if (turn) g.rotateX(turn[0]).rotateY(turn[1] || 0).rotateZ(turn[2] || 0); P(m, hex, g, x, y, z); };
  const tube = (m, hex, pts, r, seg = 14, rad = 8) => P(m, hex, limb(pts, typeof r === 'function' ? r : () => r, seg, rad));
  /** A soft shape from rings one above the other: [y, half width, half depth, middle x, middle z]. power 2 is an ellipse, more is boxier; fold makes hanging cloth wavy toward the last ring. */
  function loft(rings, n = 22, power = 2.5, fold = 0, waves = 7, caps = true, inside = false) {
    const pos = [], idx = [], R = rings.length; for (let j = 0; j < R; j++) { const [y, rx, rz, cx = 0, cz = 0] = rings[j], f = fold * j / (R - 1); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), w = 1 + f * Math.sin(a * waves + j * 0.7); pos.push(cx + rx * w * Math.sign(ca) * Math.abs(ca) ** (2 / power), y, cz + rz * w * Math.sign(sa) * Math.abs(sa) ** (2 / power)); } }
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, d = a + n, e = b + n; idx.push(a, b, d, b, e, d); }
    if (caps) for (const j of [0, R - 1]) { const o = pos.length / 3, [y, , , cx = 0, cz = 0] = rings[j]; pos.push(cx, y, cz); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; j ? idx.push(o, b, a) : idx.push(o, a, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const q = g.attributes.position, nrm = g.attributes.normal; let flip = 0; for (let i = 0; i < n; i++) flip += (q.getX(i) - (rings[0][3] || 0)) * nrm.getX(i) + (q.getZ(i) - (rings[0][4] || 0)) * nrm.getZ(i); if (flip < 0 !== inside) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.computeVertexNormals(); } return g;
  }
  const words = (g, t, w, size, weight = 700) => { let q = size; do g.font = `${weight} ${q}px ${FF}`; while (g.measureText(t).width > w && --q > 9); return q; };
  const label = (G, pic, w, h, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pic.m); m.rotation.set(rx, ry, 0, 'YXZ'); m.position.set(x, y, z); G.add(m); return m; };
  const PICS = {}, pic = (id, w, h, f) => PICS[id] ||= paper(w, h, f);

  /* ── What they look like ── each is built once, standing on (0, 0, 0) with its front toward +z; a thing that hangs is built hanging from (0, 0, 0) */
  const jacket = (main, dark, band) => G => {
    G.add(one(() => {
      P(CLOTH, main, loft([[-0.035, 0.062, 0.05, 0, 0.055], [-0.07, 0.15, 0.062, 0, 0.06], [-0.1, 0.212, 0.074, 0, 0.064], [-0.17, 0.226, 0.086, 0, 0.068], [-0.36, 0.212, 0.092, 0, 0.07], [-0.6, 0.216, 0.09, 0, 0.07], [-0.8, 0.232, 0.092, 0, 0.072], [-0.9, 0.244, 0.094, 0, 0.074], [-0.905, 0.236, 0.086, 0, 0.074]], 26, 2.7, 0.035, 9));
      P(CLOTH, main, new THREE.SphereGeometry(0.105, 16, 12).scale(1.1, 0.95, 0.62), 0, -0.075, 0.03);                                   // the hood, folded down behind the collar
      for (const s of [-1, 1]) { tube(CLOTH, main, [[s * 0.19, -0.115, 0.066], [s * 0.245, -0.2, 0.07], [s * 0.262, -0.42, 0.078], [s * 0.262, -0.66, 0.09]], t => 0.062 - 0.012 * t, 14, 10); cyl(CLOTH, dark, 0.05, 0.052, 0.045, s * 0.262, -0.675, 0.091, 12);
        rb(CLOTH, dark, s * 0.11 - 0.06, s * 0.11 + 0.06, -0.66, -0.615, 0.156, 0.166, 0.004); bx(CLOTH, dark, s * 0.036 - 0.005, s * 0.036 + 0.005, -0.3, -0.288, 0.157, 0.164); }
      bx(PAINT, dark, -0.007, 0.007, -0.895, -0.1, 0.1595, 0.1655); for (let i = 0; i < 5; i++) cyl(METAL, '#d9dde0', 0.0075, 0.0075, 0.004, 0.022, -0.2 - i * 0.16, 0.166, 10, [Math.PI / 2]);        // the zip and its press studs
      if (band) { P(METAL, band, loft([[-0.5, 0.2175, 0.0935, 0, 0.07], [-0.455, 0.2165, 0.0945, 0, 0.07]], 26, 2.7, 0, 9, false)); for (const s of [-1, 1]) cyl(METAL, band, 0.0535, 0.0545, 0.04, s * 0.262, -0.52, 0.084, 12); }
      P(PAINT, dark, new THREE.TorusGeometry(0.016, 0.004, 6, 14), 0, -0.012, 0.03);                                                        // the loop it hangs by
      bx(PAINT, '#f4f1e6', 0.07, 0.13, -0.27, -0.235, 0.1575, 0.1605);
    }));
  };
  function extinguisher(G) {
    G.add(one(() => {
      lat(PAINT, '#c5271d', [[0.001, 0.004], [0.062, 0.004], [0.07, 0.016], [0.07, 0.33], [0.067, 0.356], [0.056, 0.384], [0.04, 0.402], [0.03, 0.408], [0.03, 0.416], [0.001, 0.416]], 0, 0, 0, 28);
      cyl(PAINT, '#1b1c1e', 0.073, 0.073, 0.02, 0, 0.01, 0, 28); cyl(METAL, '#b8bcc0', 0.0712, 0.0712, 0.014, 0, 0.23, 0, 28);
      cyl(METAL, '#b8bcc0', 0.024, 0.026, 0.03, 0, 0.43, 0, 16); rb(METAL, '#9ea3a8', -0.02, 0.02, 0.44, 0.472, -0.022, 0.03, 0.005);
      tube(PAINT, '#1b1c1e', [[0, 0.472, -0.03], [0, 0.492, 0.02], [0, 0.515, 0.075], [0, 0.522, 0.115]], 0.0085, 12, 8); tube(PAINT, '#1b1c1e', [[0, 0.452, 0.02], [0, 0.448, 0.07], [0, 0.456, 0.115]], 0.0085, 10, 8);
      P(PAINT, '#f2c230', new THREE.TorusGeometry(0.014, 0.003, 6, 16).rotateY(Math.PI / 2), 0.026, 0.487, -0.012);
      cyl(METAL, '#d7dadd', 0.019, 0.019, 0.012, -0.027, 0.452, 0.004, 16, [0, 0, Math.PI / 2]); cyl(PAINT, '#f6f6f0', 0.016, 0.016, 0.004, -0.0335, 0.452, 0.004, 16, [0, 0, Math.PI / 2]); bx(PAINT, '#2e9a57', -0.0362, -0.0352, 0.455, 0.463, -0.004, 0.012); bx(PAINT, '#1b1c1e', -0.0366, -0.0356, 0.45, 0.461, 0.003, 0.005);
      tube(PAINT, '#1b1c1e', [[0, 0.452, 0.03], [0.02, 0.45, 0.058], [0.058, 0.4, 0.056], [0.074, 0.3, 0.04], [0.078, 0.2, 0.03], [0.078, 0.15, 0.03]], 0.009, 20, 8); cyl(PAINT, '#1b1c1e', 0.012, 0.026, 0.1, 0.078, 0.1, 0.03, 14); cyl(METAL, '#b8bcc0', 0.0125, 0.0125, 0.012, 0.078, 0.152, 0.03, 12);
    }));
    const p = pic('fire', 256, 256, (g, w) => { g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, w, w); g.fillStyle = '#c5271d'; g.fillRect(0, 0, w, 64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 46px ${FF}`; g.fillText('FIRE', w / 2, 48);
      g.fillStyle = '#e2572b'; g.beginPath(); g.moveTo(64, 172); g.bezierCurveTo(20, 140, 52, 110, 60, 84); g.bezierCurveTo(74, 104, 108, 132, 64, 172); g.fill(); g.fillStyle = '#f7c23a'; g.beginPath(); g.moveTo(63, 168); g.bezierCurveTo(44, 150, 58, 136, 62, 122); g.bezierCurveTo(70, 134, 84, 150, 63, 168); g.fill();
      g.fillStyle = '#23302d'; g.font = `700 40px ${FF}`; g.fillText('A B C', 178, 142); g.font = `600 19px ${FF}`; ['1 Pull the pin', '2 Aim low', '3 Squeeze', '4 Sweep'].forEach((t, i) => { g.textAlign = 'left'; g.fillText(t, 20 + (i % 2) * 122, 206 + (i >> 1) * 28); }); });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0706, 0.0706, 0.15, 14, 1, true, -0.72, 1.44), p.m); m.position.y = 0.118; G.add(m);
  }
  const hat = color => G => { G.add(one(() => {
    lat(PAINT, color, [[0.134, 0.0], [0.132, 0.006], [0.112, 0.008], [0.11, 0.05], [0.1, 0.09], [0.078, 0.118], [0.045, 0.132], [0.001, 0.136], [0.001, 0.13], [0.044, 0.126], [0.074, 0.113], [0.095, 0.087], [0.104, 0.05], [0.106, 0.0]], 0, 0, 0, 26);
    rb(PAINT, color, -0.085, 0.085, 0.0, 0.009, 0.08, 0.17, 0.004); for (const x of [-0.036, 0, 0.036]) tube(PAINT, color, [[x, 0.05, -0.1 + Math.abs(x) * 0.3], [x, 0.108 - Math.abs(x) * 0.25, -0.06], [x, 0.138 - Math.abs(x) * 0.5, 0], [x, 0.108 - Math.abs(x) * 0.25, 0.06], [x, 0.05, 0.1 - Math.abs(x) * 0.3]], 0.0075, 14, 6);
    P(CLOTH, '#3a3f44', new THREE.TorusGeometry(0.094, 0.006, 6, 22).rotateX(Math.PI / 2), 0, 0.03, 0); bx(PAINT, '#f4f1e6', -0.03, 0.03, 0.045, 0.075, 0.1035, 0.1055); })); };
  const boots = (main, sole) => G => { G.add(one(() => { for (const s of [-1, 1]) { const x = s * 0.066, tw = s * 0.03;
    P(PAINT, main, loft([[0.345, 0.054, 0.062, x, -0.012], [0.33, 0.052, 0.06, x, -0.012], [0.2, 0.046, 0.054, x, -0.008], [0.12, 0.044, 0.056, x + tw * 0.2, 0], [0.085, 0.046, 0.082, x + tw * 0.5, 0.028], [0.05, 0.049, 0.118, x + tw, 0.058], [0.02, 0.05, 0.126, x + tw, 0.062], [0.014, 0.048, 0.122, x + tw, 0.062]], 18, 2.4));
    P(PAINT, sole, loft([[0.016, 0.053, 0.131, x + tw, 0.062], [0.0, 0.053, 0.131, x + tw, 0.062]], 18, 2.4)); P(PAINT, sole, loft([[0.352, 0.057, 0.065, x, -0.012], [0.332, 0.056, 0.064, x, -0.012]], 18, 2.4, 0, 7, false)); P(PAINT, '#1b1c1e', loft([[0.3445, 0.046, 0.054, x, -0.012], [0.3435, 0.046, 0.054, x, -0.012]], 18, 2.4)); } })); };
  const bucket = (color, metal) => G => { G.add(one(() => { const M = metal ? METAL : PAINT;
    lat(M, color, [[0.001, 0.012], [0.106, 0.012], [0.112, 0.004], [0.116, 0.0], [0.12, 0.006], [0.142, 0.25], [0.148, 0.254], [0.149, 0.262], [0.141, 0.264], [0.136, 0.256], [0.114, 0.02], [0.001, 0.02]], 0, 0, 0, 28);
    if (metal) for (const y of [0.09, 0.19]) P(M, color, new THREE.TorusGeometry(0.1215 + y * 0.086, 0.003, 5, 28).rotateX(Math.PI / 2), 0, y, 0);
    for (const s of [-1, 1]) rb(M, metal ? '#8d949a' : color, s * 0.146 - 0.012, s * 0.146 + 0.012, 0.215, 0.25, -0.014, 0.014, 0.004);
    tube(METAL, '#8d949a', [[-0.15, 0.235, 0], [-0.142, 0.21, 0.06], [-0.1, 0.19, 0.125], [0, 0.182, 0.156], [0.1, 0.19, 0.125], [0.142, 0.21, 0.06], [0.15, 0.235, 0]], 0.0042, 26, 6); cyl(ROUGH, '#a8793f', 0.011, 0.011, 0.085, 0, 0.182, 0.156, 10, [0, 0, Math.PI / 2]); })); };
  function toolbox(G) { G.add(one(() => {
    rb(PAINT, '#b5302a', -0.21, 0.21, 0.0, 0.132, -0.1, 0.1, 0.012); rb(PAINT, '#c2372f', -0.212, 0.212, 0.134, 0.19, -0.102, 0.102, 0.016); bx(PAINT, '#3a1512', -0.208, 0.208, 0.129, 0.136, -0.098, 0.098);
    for (const x of [-0.12, 0.12]) { rb(METAL, '#c9cdd0', x - 0.02, x + 0.02, 0.105, 0.16, 0.1, 0.108, 0.003); bx(METAL, '#8d949a', x - 0.012, x + 0.012, 0.118, 0.126, 0.108, 0.111); }
    tube(PAINT, '#1b1c1e', [[-0.08, 0.188, 0], [-0.074, 0.224, 0], [0, 0.232, 0], [0.074, 0.224, 0], [0.08, 0.188, 0]], 0.0095, 16, 8); for (const x of [-0.08, 0.08]) cyl(METAL, '#c9cdd0', 0.014, 0.014, 0.008, x, 0.192, 0, 10); bx(PAINT, '#f4f1e6', -0.07, 0.07, 0.04, 0.085, 0.1005, 0.1025); })); }
  function wetSign(G) {
    const p = pic('wet', 256, 512, (g, w, h) => { g.fillStyle = '#f4c400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1c1e'; g.textAlign = 'center'; g.font = `700 50px ${FF}`; g.fillText('CAUTION', w / 2, 112); g.beginPath(); g.moveTo(128, 150); g.lineTo(226, 330); g.lineTo(30, 330); g.closePath(); g.fill(); g.fillStyle = '#f4c400'; g.beginPath(); g.moveTo(128, 180); g.lineTo(200, 314); g.lineTo(56, 314); g.closePath(); g.fill();
      g.fillStyle = '#1b1c1e'; g.beginPath(); g.arc(146, 222, 11, 0, 7); g.fill(); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#1b1c1e'; g.beginPath(); g.moveTo(140, 238); g.lineTo(118, 268); g.lineTo(96, 296); g.moveTo(118, 268); g.lineTo(150, 286); g.moveTo(134, 246); g.lineTo(104, 244); g.moveTo(136, 248); g.lineTo(162, 262); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(84, 306); g.lineTo(172, 306); g.stroke();
      g.font = `700 44px ${FF}`; g.fillText('WET', w / 2, 398); g.fillText('FLOOR', w / 2, 446); g.fillRect(96, 30, 64, 20); });
    G.add(one(() => { for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.29, 0.62, 0.012).translate(0, -0.31, 0).rotateX(-s * 0.21); P(PAINT, '#f4c400', g, 0, 0.607, s * 0.004); cyl(PAINT, '#1b1c1e', 0.012, 0.012, 0.03, 0, 0.004, s * 0.132, 8, [0, 0, Math.PI / 2]); for (const x of [-0.13, 0.13]) bx(PAINT, '#1b1c1e', x - 0.012, x + 0.012, 0, 0.01, s * 0.124 - 0.012, s * 0.124 + 0.012); } cyl(PAINT, '#d9ae00', 0.012, 0.012, 0.29, 0, 0.607, 0, 10, [0, 0, Math.PI / 2]); }));
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.54).translate(0, -0.31, 0.0068 * 1).rotateX(-s * 0.21), p.m); if (s < 0) m.geometry.rotateY(Math.PI).rotateX(0.42); m.position.set(0, 0.607, s * 0.004); G.add(m); }
  }
  const carton = (w, h, d, text, sub) => G => {
    G.add(one(() => { rb(ROUGH, '#c69d68', -w / 2, w / 2, 0, h, -d / 2, d / 2, 0.005); bx(PAINT, '#dcc48e', -0.026, 0.026, h - 0.085, h + 0.0012, -d / 2 - 0.0012, d / 2 + 0.0012); bx(ROUGH, '#8a6638', 0.028, 0.03, h, h + 0.0008, -d / 2, d / 2); for (const s of [-1, 1]) rb(PAINT, '#6f5330', s * w / 2 - 0.002, s * w / 2 + 0.002, h * 0.58, h * 0.58 + 0.028, -0.045, 0.045, 0.001); }));
    const p = pic('box' + text, 256, 128, (g, W, H) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, W, H); g.strokeStyle = '#23302d'; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = '#23302d'; g.textAlign = 'center'; let q = words(g, text, 220, 44); g.fillText(text, W / 2, 56 + q * 0.2); q = words(g, sub, 220, 24, 600); g.fillText(sub, W / 2, 100); });
    const lw = Math.min(w * 0.62, 0.2); label(G, p, lw, lw / 2, -w * 0.08, h * 0.5, d / 2 + 0.0008);
    const a = pic('up', 128, 128, (g, W) => { g.fillStyle = '#c69d68'; g.fillRect(0, 0, W, W); g.fillStyle = '#5b4426'; for (const x of [38, 90]) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 24, 52); g.lineTo(x + 9, 52); g.lineTo(x + 9, 92); g.lineTo(x - 9, 92); g.lineTo(x - 9, 52); g.lineTo(x - 24, 52); g.closePath(); g.fill(); } g.fillRect(14, 102, 100, 8); });
    label(G, a, 0.07, 0.07, w * 0.33, h * 0.5, d / 2 + 0.0008);
  };
  const spray = (cap, text) => G => {
    G.add(one(() => { lat(PAINT, '#f1f0ea', [[0.001, 0.0], [0.04, 0.0], [0.044, 0.006], [0.044, 0.115], [0.04, 0.14], [0.02, 0.165], [0.017, 0.185], [0.001, 0.185]], 0, 0, 0, 20); cyl(PAINT, cap, 0.02, 0.02, 0.022, 0, 0.194, 0, 14); rb(PAINT, cap, -0.016, 0.016, 0.203, 0.235, -0.024, 0.05, 0.006); bx(PAINT, '#f1f0ea', -0.005, 0.005, 0.214, 0.224, 0.05, 0.058); tube(PAINT, cap, [[0, 0.206, 0.03], [0, 0.185, 0.045], [0, 0.165, 0.04]], 0.006, 8, 6); }));
    const p = pic('spray' + text, 128, 128, (g, W) => { g.fillStyle = cap; g.fillRect(0, 0, W, W); g.fillStyle = '#fff'; g.fillRect(8, 30, W - 16, 68); g.fillStyle = '#23302d'; g.textAlign = 'center'; const q = words(g, text, 104, 30); g.fillText(text, W / 2, 64 + q * 0.34); });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0446, 0.0446, 0.075, 14, 1, true, -0.8, 1.6), p.m); m.position.y = 0.065; G.add(m);
  };
  function bale(G) { G.add(one(() => { rb(ROUGH, '#d3bb5e', -0.085, 0.085, 0, 0.17, -0.14, 0.14, 0.014); for (const z of [-0.07, 0.07]) { bx(PAINT, '#7a5a2a', -0.0865, 0.0865, -0.0005, 0.1715, z - 0.004, z + 0.004); } let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const side = i % 3, a = R() - 0.5, b = R() - 0.5, l = 0.04 + R() * 0.05, g = new THREE.CylinderGeometry(0.0014, 0.0014, l, 3); if (side === 0) P(ROUGH, '#e6d27c', g.rotateX(Math.PI / 2 + b * 0.5).rotateY(a), a * 0.15, 0.1715, b * 0.25); else P(ROUGH, i % 2 ? '#e6d27c' : '#b79a4c', g.rotateZ(a * 1.2), (side === 1 ? 1 : -1) * 0.0862, 0.085 + b * 0.13, a * 0.24); } })); }
  function aidKit(G) { G.add(one(() => { rb(PAINT, '#f4f3ee', -0.15, 0.15, 0, 0.21, -0.045, 0.045, 0.014); bx(PAINT, '#c9c8c2', -0.151, 0.151, 0.1, 0.104, -0.046, 0.046); bx(PAINT, '#2e9a57', -0.018, 0.018, 0.05, 0.16, 0.0455, 0.0475); bx(PAINT, '#2e9a57', -0.055, 0.055, 0.087, 0.123, 0.0455, 0.0475); for (const x of [-0.1, 0.1]) rb(METAL, '#c9cdd0', x - 0.014, x + 0.014, 0.085, 0.12, 0.0445, 0.05, 0.003); tube(PAINT, '#2e9a57', [[-0.05, 0.208, 0], [-0.045, 0.232, 0], [0.045, 0.232, 0], [0.05, 0.208, 0]], 0.007, 12, 6); })); }
  /** A step bin: a tapered body on a foot ring, a domed lid on a steel hinge band, a pedal, and the edge of its bag. r0: foot, r1: rim. */
  const bin = (r0, r1, h, body = '#30363b', lid = '#3d444a') => G => { G.add(one(() => {
    lat(PAINT, body, [[0.001, 0.012], [r0 - 0.012, 0.012], [r0 - 0.004, 0.02], [r1 - 0.004, h - 0.1], [r1, h - 0.085], [r1, h - 0.07], [r1 - 0.012, h - 0.07], [0.001, h - 0.07]], 0, 0, 0, 30);
    lat(PAINT, '#1b1c1e', [[r0 - 0.03, 0], [r0 + 0.004, 0], [r0 + 0.006, 0.018], [r0 - 0.004, 0.026], [r0 - 0.03, 0.026]], 0, 0, 0, 30);
    lat(CLOTH, '#e8ebe6', [[r1 - 0.004, h - 0.075], [r1 + 0.006, h - 0.07], [r1 + 0.008, h - 0.1], [r1 + 0.002, h - 0.125], [r1 - 0.004, h - 0.11]], 0, 0, 0, 30);
    lat(PAINT, lid, [[r1 + 0.006, h - 0.07], [r1 + 0.008, h - 0.05], [r1 - 0.01, h - 0.03], [r1 * 0.72, h - 0.008], [r1 * 0.35, h], [0.001, h + 0.001]], 0, 0, 0, 30);
    lat(METAL, '#b8bcc0', [[r1 * 0.3, h - 0.0005], [r1 * 0.3, h + 0.004], [0.001, h + 0.005]], 0, 0, 0, 20);
    rb(METAL, '#9ea3a8', -0.07, 0.07, h - 0.11, h - 0.05, -r1 - 0.012, -r1 + 0.006, 0.004); tube(METAL, '#9ea3a8', [[0, h - 0.09, -r1 - 0.006], [0, 0.06, -r0 - 0.012], [0, 0.03, -r0 + 0.02]], 0.005, 10, 6);
    rb(METAL, '#b8bcc0', -0.06, 0.06, 0.014, 0.03, r0 - 0.03, r0 + 0.085, 0.006); for (const x of [-0.045, -0.015, 0.015, 0.045]) bx(PAINT, '#1b1c1e', x - 0.006, x + 0.006, 0.03, 0.033, r0 + 0.01, r0 + 0.075);
    for (const sgn of [-1, 1]) rb(PAINT, '#1b1c1e', sgn * (r1 - 0.012) - 0.012, sgn * (r1 - 0.012) + 0.012, h - 0.19, h - 0.15, -0.05, 0.05, 0.006);
  })); };
  /** A mop bucket on four little wheels, with its wringer and the mop standing in it. */
  function mopBucket(G) { G.add(one(() => {
    P(PAINT, '#e9b81c', loft([[0.05, 0.15, 0.2], [0.06, 0.158, 0.208], [0.33, 0.178, 0.228], [0.345, 0.186, 0.236], [0.35, 0.186, 0.236], [0.35, 0.17, 0.22]], 24, 4.5, 0, 7, false)); P(PAINT, '#e9b81c', loft([[0.05, 0.15, 0.2], [0.062, 0.15, 0.2]], 24, 4.5)); P(PAINT, '#b8900f', loft([[0.35, 0.17, 0.22], [0.07, 0.15, 0.2]], 24, 4.5, 0, 7, false, true)); P(PAINT, '#7d8f96', loft([[0.2, 0.163, 0.213], [0.203, 0.163, 0.213]], 24, 4.5));
    for (const x of [-0.13, 0.13]) for (const z of [-0.17, 0.17]) { cyl(PAINT, '#1b1c1e', 0.028, 0.028, 0.02, x, 0.028, z, 12, [0, 0, Math.PI / 2]); bx(METAL, '#9ea3a8', x - 0.014, x + 0.014, 0.03, 0.058, z - 0.012, z + 0.012); }
    for (const [x0, x1, z0, z1] of [[-0.15, 0.15, 0.03, 0.042], [-0.15, 0.15, 0.213, 0.225], [-0.15, -0.138, 0.03, 0.225], [0.138, 0.15, 0.03, 0.225]]) bx(PAINT, '#d1a416', x0, x1, 0.3, 0.44, z0, z1); bx(PAINT, '#8a6f0c', -0.14, 0.14, 0.3, 0.306, 0.04, 0.215); for (let i = 0; i < 6; i++) bx(PAINT, '#5e4b08', -0.12 + i * 0.045, -0.105 + i * 0.045, 0.306, 0.3065, 0.055, 0.2); for (let i = 0; i < 5; i++) bx(PAINT, '#8a6f0c', -0.11, 0.11, 0.33 + i * 0.02, 0.338 + i * 0.02, 0.0285, 0.0305);
    tube(METAL, '#9ea3a8', [[0.16, 0.4, 0.13], [0.185, 0.52, 0.1], [0.19, 0.66, 0.06]], 0.009, 10, 8); P(PAINT, '#c5271d', new THREE.SphereGeometry(0.02, 10, 8), 0.19, 0.675, 0.056);
    tube(METAL, '#8d949a', [[-0.186, 0.31, 0], [-0.215, 0.24, 0.09], [-0.2, 0.2, 0.19], [0, 0.185, 0.245], [0.2, 0.2, 0.19], [0.215, 0.24, 0.09], [0.186, 0.31, 0]], 0.005, 22, 6);
    tube(ROUGH, '#a8793f', [[0.02, 0.2, -0.1], [-0.05, 0.8, -0.17], [-0.115, 1.42, -0.235]], 0.013, 8, 8); cyl(PAINT, '#3f7fb5', 0.03, 0.036, 0.06, 0.025, 0.2, -0.097, 10);
    let q = 5; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = 0.045 + R() * 0.03; tube(CLOTH, i % 3 ? '#e8e3d2' : '#cfc8b2', [[0.025 + Math.cos(a) * 0.02, 0.19, -0.097 + Math.sin(a) * 0.02], [0.025 + Math.cos(a) * r, 0.13, -0.097 + Math.sin(a) * r], [0.025 + Math.cos(a) * (r + 0.01), 0.07 + R() * 0.03, -0.097 + Math.sin(a) * (r + 0.01)]], 0.009, 4, 5); }
  })); }
  const broom = (head, hair) => G => { G.add(one(() => {
    cyl(ROUGH, '#a8793f', 0.012, 0.012, 1.25, 0, -0.55, 0, 10); P(ROUGH, '#a8793f', new THREE.SphereGeometry(0.0125, 10, 6), 0, 0.075, 0); cyl(METAL, '#b8bcc0', 0.0135, 0.0135, 0.05, 0, -1.13, 0, 10);
    rb(PAINT, head, -0.15, 0.15, -1.21, -1.155, -0.032, 0.032, 0.012); P(PAINT, head, new THREE.CylinderGeometry(0.02, 0.026, 0.05, 10), 0, -1.14, 0);
    P(ROUGH, hair, loft([[-1.207, 0.142, 0.026], [-1.26, 0.15, 0.034], [-1.305, 0.158, 0.04], [-1.31, 0.154, 0.036]], 18, 4, 0.03, 16));
  })); };
  const KINDS = {
    jacketY: { name: 'rain jacket', make: jacket('#e9b81c', '#b8900f', '#d9dde0'), r: 0.26, h: 0.9, hangs: true, tell: 'A rain jacket. Keepers hose down floors and pools, so they get splashed a lot.', hold: [0.3, 0.42, 0.95] },
    jacketN: { name: 'rain jacket', make: jacket('#33404f', '#212a35', null), r: 0.26, h: 0.9, hangs: true, tell: 'A warm jacket for cold mornings. The reptiles stay cozy inside, the keepers do not always.', hold: [0.3, 0.42, 0.95] },
    jacketG: { name: 'keeper jacket', make: jacket('#3f7052', '#2a4d38', '#d9dde0'), r: 0.26, h: 0.9, hangs: true, tell: 'A keeper jacket. Green, so the animals see a calm color and not a bright one.', hold: [0.3, 0.42, 0.95] },
    jacketW: { name: 'vet coat', make: jacket('#e2e9e7', '#2f8f86', null), r: 0.26, h: 0.9, hangs: true, tell: 'A vet coat. White shows every speck of dirt, so it is easy to see when it needs a wash.', hold: [0.3, 0.42, 0.95] },
    fire: { name: 'fire extinguisher', make: extinguisher, r: 0.09, h: 0.53, bracket: true, tell: 'A fire extinguisher. Its little dial shows green: full and ready.', hold: [0.22, -0.3, 0.72] },
    hat: { name: 'hard hat', make: hat('#f4f1e6'), r: 0.14, h: 0.14, peg: [0.02, -0.15, 0.1, -1.15], tell: 'A hard hat, for working under the low pipes down here.', hold: [0.2, -0.2, 0.6] },
    boots: { name: 'rubber boots', make: boots('#3f6b4a', '#b9a583'), r: 0.14, h: 0.35, tell: 'Rubber boots. They are scrubbed at the door, so no germs ride along from room to room.', hold: [0.22, -0.34, 0.7] },
    bucket: { name: 'bucket', make: bucket('#aab1b6', true), r: 0.15, h: 0.27, tell: 'A steel bucket. It carries water, sand, or whatever needs mopping up.', hold: [0.22, -0.32, 0.72] },
    pail: { name: 'bucket', make: bucket('#3f7fb5', false), r: 0.15, h: 0.27, tell: 'A blue bucket: blue is only for clean water, never for dirty.', hold: [0.22, -0.32, 0.72] },
    toolbox: { name: 'toolbox', make: toolbox, r: 0.22, h: 0.24, tell: 'The toolbox: wrenches, pliers and spare washers for the pipes.', hold: [0.2, -0.3, 0.8] },
    wet: { name: 'wet floor sign', make: wetSign, r: 0.2, h: 0.62, floorOnly: true, tell: 'A wet floor sign. Stand it up wherever the floor was mopped.', hold: [0.26, -0.42, 0.95] },
    cartonA: { name: 'carton', make: carton(0.44, 0.34, 0.5, 'PIPE PARTS', 'elbows and washers'), r: 0.3, h: 0.34, tell: 'Spare pipe parts. Old pipes drip, so there are always some ready.', hold: [0.16, -0.36, 0.95] },
    cartonB: { name: 'carton', make: carton(0.3, 0.24, 0.3, 'LIGHT BULBS', 'handle with care'), r: 0.2, h: 0.24, tell: 'Spare bulbs. Heat lamps keep the reptiles warm, so one must never stay dark for long.', hold: [0.2, -0.3, 0.8] },
    sprayT: { name: 'spray bottle', make: spray('#2f8f86', 'WATER'), r: 0.05, h: 0.24, tell: 'A spray bottle of plain water, for misting leaves.', hold: [0.16, -0.2, 0.5] },
    sprayR: { name: 'spray bottle', make: spray('#b5302a', 'CLEANER'), r: 0.05, h: 0.24, tell: 'Cleaner for tables and bowls. It is rinsed off well, because animals lick everything.', hold: [0.16, -0.2, 0.5] },
    broomD: { name: 'broom', make: broom('#3a3f44', '#8d949a'), r: 0.22, h: 1.4, hangs: true, hook: true, tell: 'A soft broom. Spilled sand is swept up at once, so nobody slips near the vipers.', hold: [0.3, 0.6, 0.95] },
    broomR: { name: 'broom', make: broom('#b5302a', '#d3bb5e'), r: 0.22, h: 1.4, hangs: true, hook: true, tell: 'The red broom is only for this room. Each room has its own, so germs stay put.', hold: [0.3, 0.6, 0.95] },
    binK: { name: 'bin', make: bin(0.24, 0.3, 0.78), r: 0.32, h: 0.78, tell: '', hold: [0, 0, 1] },
    binV: { name: 'bin', make: bin(0.2, 0.245, 0.63), r: 0.26, h: 0.63, tell: '', hold: [0, 0, 1] },
    bootsB: { name: 'rubber boots', make: boots('#24282c', '#4a5157'), r: 0.14, h: 0.35, tell: '', hold: [0, 0, 1] },
    mop: { name: 'mop bucket', make: mopBucket, r: 0.26, h: 1.4, tell: '', hold: [0, 0, 1] },
    bale: { name: 'hay bale', make: bale, r: 0.15, h: 0.17, tell: 'A small bale of hay. It smells like summer, and tortoises love it.', hold: [0.2, -0.26, 0.66] },
    aid: { name: 'first-aid kit', make: aidKit, r: 0.16, h: 0.21, peg: [0, -0.2, 0.012, 0], wall: true, tell: 'The first-aid kit: plasters and bandages for people. The animals have their own vet.', hold: [0.2, -0.26, 0.66] },
  };

  /* ── Where they are ── */
  const ROOMS = {}, LIST = [], hit = V(), box3 = new THREE.Box3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = V(), v2 = V();
  let held = null, clock = 0;
  function room(where, root, o) { ROOMS[where] = { root, floor: o.floor, keep: o.keep || (() => true), tops: (o.tops || []).map(t => ({ x0: t[0], x1: t[1], z0: t[2], z1: t[3], y: t[4] })), pegs: (o.pegs || []).map(p => ({ x: p[0], y: p[1], z: p[2], yaw: p[3], kind: p[4] || 'peg', by: null, draw: p[5] })), kit: !!o.kit, mats: o.mats || [] }; KITLIT = !!o.kit; hardware(ROOMS[where], o.boards || [], o.boardColor || '#8a5a34'); KITLIT = false; }
  /** What the things hang on or stand in: a strap and a little shelf for an extinguisher, a green cradle for the first-aid kit, a board with pegs. Built looking out of the wall (the wall is 0.1 behind a bracket, 0.05 behind a cradle, 0.08 behind a peg). */
  function hardware(R, boards, wood) {
    const G = one(() => {
      for (const b of boards) rb(ROUGH, wood, ...b, 0.004);
      for (const g of R.pegs) { const A = (m, hex, geo, x = 0, y = 0, z = 0) => P(m, hex, geo.translate(x, y, z).rotateY(g.yaw), g.x, g.y, g.z);
        if (g.kind === 'bracket') { A(PAINT, '#c5271d', new THREE.BoxGeometry(0.1, 0.56, 0.012), 0, 0.26, -0.094); A(METAL, '#b8bcc0', new THREE.BoxGeometry(0.13, 0.012, 0.19), 0, -0.006, -0.005); A(METAL, '#b8bcc0', new THREE.BoxGeometry(0.13, 0.03, 0.008), 0, 0.009, 0.086); A(METAL, '#b8bcc0', new THREE.TorusGeometry(0.0765, 0.0045, 6, 26).rotateX(Math.PI / 2), 0, 0.3, 0); A(METAL, '#b8bcc0', new THREE.BoxGeometry(0.03, 0.012, 0.03), 0, 0.3, -0.085); }
        else if (g.kind === 'nail') { A(PAINT, '#2e9a57', new THREE.BoxGeometry(0.36, 0.3, 0.008), 0, 0.125, -0.046); A(PAINT, '#f4f3ee', new THREE.BoxGeometry(0.36, 0.014, 0.1), 0, -0.007, 0); A(PAINT, '#f4f3ee', new THREE.BoxGeometry(0.36, 0.035, 0.008), 0, 0.0105, 0.05); }
        else if (g.draw) { A(METAL, '#b8bcc0', new THREE.CylinderGeometry(0.008, 0.008, 0.085, 8).rotateX(Math.PI / 2), 0, 0, -0.0375); A(METAL, '#b8bcc0', new THREE.SphereGeometry(0.013, 10, 8), 0, 0, 0.006); } }
    }); R.root.add(G);
  }
  /** Where a thing's own (0, 0, 0) goes for a resting place, and how it is turned. */
  /** The floor under a spot: a mat lying there lifts whatever stands on it by its thickness, so nothing sinks into it. */
  const floorAt = (R, x, z) => { for (const m of R.mats) if (x > m[0] && x < m[1] && z > m[2] && z < m[3]) return F + m[4]; return F; };
  /* A wet floor sign that the house turtle has knocked over (Plaulu 2027-01-01): it tips over its feet (a from its middle) by `fall` and lies `mid` from where it stood. */
  const FLAT = { a: 0.14, fall: Math.PI / 2 + 0.21, mid: 0.45, r: 0.34 };
  function seat(p, rest, out = { pos: V(), rot: new THREE.Quaternion() }) {
    const R = ROOMS[p.where], D = p.def;
    if (rest.peg !== undefined) { const g = R.pegs[rest.peg], o = D.hangs || g.kind !== 'peg' ? [0, 0, 0, 0] : D.peg || [0, 0, 0, 0], s = Math.sin(g.yaw), q = Math.cos(g.yaw); out.pos.set(g.x + s * o[2], g.y + o[1], g.z + q * o[2]); out.rot.setFromEuler(e1.set(o[3], g.yaw, 0, 'YXZ')); }
    else if (rest.flat) { /* knocked over: it lies on one face; (x, z) is the middle of what lies there */ const y = rest.yaw || 0, f = rest.flat, b = -f * (FLAT.mid - FLAT.a * (1 - Math.cos(FLAT.fall))); out.pos.set(rest.x + b * Math.sin(y), floorAt(R, rest.x, rest.z) + FLAT.a * Math.sin(FLAT.fall) + 0.004, rest.z + b * Math.cos(y)); out.rot.setFromEuler(e1.set(f * FLAT.fall, y, 0, 'YXZ')); }
    else { out.pos.set(rest.x, rest.top !== undefined ? R.tops[rest.top].y : floorAt(R, rest.x, rest.z), rest.z); out.rot.setFromEuler(e1.set(0, rest.yaw || 0, 0, 'YXZ')); if (D.hangs) { out.pos.y += 0.02; out.rot.setFromEuler(e1.set(-Math.PI / 2, rest.yaw || 0, 0, 'YXZ')); } }
    return out;
  }
  function put1(where, kind, rest, o = {}) {
    const R = ROOMS[where], def = KINDS[kind], G = new THREE.Group(); KITLIT = R.kit; def.make(G); KITLIT = false; const blob = new THREE.Mesh(new THREE.PlaneGeometry(def.r * 3, def.r * 3).rotateX(-Math.PI / 2), shade); blob.position.y = 0.004; blob.renderOrder = 1; G.add(blob);
    G.updateWorldMatrix(false, true); const lb = new THREE.Box3(); for (const m of G.children) if (m !== blob) lb.expandByObject(m);
    G.userData.loose = true; const p = { where, kind, def, G, blob, lb, fixed: !!o.fixed, rest, state: 'rest', t: 0, a: null, told: -99, tell: o.tell || def.tell }; R.root.add(G); LIST.push(p); settle(p, rest); return p;
  }
  /** It stands in its place: the peg is taken, its shadow lies under it only on a floor or a shelf. */
  function settle(p, rest) { const R = ROOMS[p.where]; if (p.rest?.peg !== undefined && R.pegs[p.rest.peg].by === p) R.pegs[p.rest.peg].by = null; p.rest = rest; p.def = rest.flat ? (p.flatDef ||= { ...KINDS[p.kind], r: FLAT.r, h: 0.3 }) : KINDS[p.kind]; if (rest.peg !== undefined) R.pegs[rest.peg].by = p; const s = seat(p, rest); p.G.position.copy(s.pos); p.G.quaternion.copy(s.rot); p.blob.visible = rest.peg === undefined && !p.def.hangs && !rest.flat; p.state = 'rest'; p.G.scale.setScalar(1); p.far = undefined; }
  const fitsPeg = (def, g) => g.kind === 'hook' || def.hook ? g.kind === 'hook' && !!def.hook : g.kind === 'bracket' ? !!def.bracket : g.kind === 'nail' ? !!def.wall : !def.bracket && !def.wall && !!(def.hangs || def.peg);
  /** The food cart comes through: its outline is a middle (cx, cz), a way ahead (fx, fz) and half its length and width. A thing standing on the floor there slides off along the nearest side of it, no further than `most`, and with `go` it really does.
      False when one of them has nowhere to slide to: then the cart must stop. */
  const FEET = 0.8;   // of a thing's r: how near the cart may come to its middle
  const gap = (o, x, z) => { const a = x - o.cx, b = z - o.cz, u = Math.abs(a * o.fx + b * o.fz) - o.hl, v = Math.abs(b * o.fx - a * o.fz) - o.w; return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); };
  function shove(o, where, most, go = false) {
    const R = ROOMS[where]; if (!R?.floor) return true;
    for (const p of LIST) {
      if (p.where !== where || p === held) continue; const q = p.state === 'rest' ? p.rest : p.to; if (!q || q.peg !== undefined || q.top !== undefined) continue; const r = p.def.r + 0.01; if (gap(o, q.x, q.z) >= r - 1e-6) continue; if (p.fixed || p.state !== 'rest') return false;
      const a = q.x - o.cx, b = q.z - o.cz, u = a * o.fx + b * o.fz, v = b * o.fx - a * o.fz, [x0, x1, z0, z1] = R.floor, k = p.def.r * FEET;
      const to = [[1, v], [-1, v], [u, 1, 1], [u, -1, 1]].map(([s, t, side]) => side ? [u, t * (o.w + r)] : [s * (o.hl + r), v]).map(([s, t]) => [o.cx + o.fx * s - o.fz * t, o.cz + o.fz * s + o.fx * t, Math.hypot(s - u, t - v)]).filter(([x, z, d]) => d <= most && x > x0 + k && x < x1 - k && z > z0 + k && z < z1 - k && c.free(x, z, k) && R.keep(x, z, p.def.r) && !near(x, z, k, p)).sort((m, n) => m[2] - n[2])[0];
      if (!to) return false; if (go) { p.G.position.x += to[0] - p.rest.x; p.G.position.z += to[1] - p.rest.z; p.rest.x = to[0]; p.rest.z = to[1]; if (!(p.slide > 0)) p.slide = 0.1; if (clock - (nudge.t || -9) > 1.4) { nudge.t = clock; c.sound('swish'); } }
    } return true;
  }
  /** The cart is about to roll by itself over these outlines: a thing standing in its way slides to the nearest free spot beside them first, and never through the cart itself (the first outline). */
  function clearWay(outs, where) {
    const R = ROOMS[where]; if (!R?.floor) return;
    for (const p of LIST) { if (p.where !== where || p.state !== 'rest' || p.fixed || p.rest.peg !== undefined || p.rest.top !== undefined) continue; const r = p.def.r + 0.03, k = p.def.r * FEET, [x0, x1, z0, z1] = R.floor; if (outs.every(o => gap(o, p.rest.x, p.rest.z) >= r)) continue;
      let best = null, d = 9; for (let x = x0 + k; x < x1 - k; x += 0.08) for (let z = z0 + k; z < z1 - k; z += 0.08) { const m = Math.hypot(x - p.rest.x, z - p.rest.z); if (m >= d || !c.free(x, z, k) || !R.keep(x, z, p.def.r) || near(x, z, k, p) || Math.hypot(x - player.x, z - player.z) < player.r + k || outs.some(o => gap(o, x, z) < r) || [0.25, 0.5, 0.75].some(t => gap(outs[0], p.rest.x + (x - p.rest.x) * t, p.rest.z + (z - p.rest.z) * t) < p.def.r)) continue; d = m; best = [x, z]; }
      if (best) { p.rest.x = best[0]; p.rest.z = best[1]; p.slide = 1.4; p.soft = true; c.sound('swish'); } }
  }
  /** The house turtle rolls into a wet floor sign, going (dx, dz): over it goes, away from the turtle, if it faces that way and there is free floor to fall on. */
  const mopAt = (x, z, r) => { const t = globalThis.HERP?.MOP?.T; return !!(t?.on && t.root?.visible) && (t.gone !== undefined && Math.hypot(t.tub.position.x - x, t.tub.position.z - z) < 3.5 /* it is rolling off */ || [t.tub.position, t.bucket, t.at].some(q => Math.hypot(q.x - x, q.z - z) < r)); };   /* never onto the mop or its bucket */
  function tip(p, dx, dz, ask = false) {
    const R = ROOMS[p.where]; if (p.kind !== 'wet' || p.state !== 'rest' || p.fixed || p === held || p.rest.flat || p.rest.peg !== undefined || p.rest.top !== undefined || !R?.floor || p.slide > 0) return false;
    const y = p.rest.yaw || 0, sx = Math.sin(y), sz = Math.cos(y), l = Math.hypot(dx, dz) || 1, dot = (dx * sx + dz * sz) / l; if (Math.abs(dot) < 0.5) return false; const s = Math.sign(dot), [x0, x1, z0, z1] = R.floor;
    for (const d of [0.25, 0.45, 0.65, 0.8]) { const x = p.rest.x + s * sx * d, z = p.rest.z + s * sz * d; if (x < x0 + 0.16 || x > x1 - 0.16 || z < z0 + 0.16 || z > z1 - 0.16 || !c.free(x, z, 0.16) || !R.keep(x, z, 0.16) || near(x, z, 0.16, p) || Math.hypot(x - player.x, z - player.z) < player.r + 0.2 || cart?.(x, z) < 0.2 || mopAt(x, z, 0.42)) return false; }
    /* and lying there it must leave a way round it, on one side at least: in a narrow place it stays up and the turtle goes round or waits */
    { const mx = p.rest.x + s * sx * FLAT.mid, mz = p.rest.z + s * sz * FLAT.mid, w = FLAT.r + 0.32; if (![1, -1].some(sd => [-0.3, 0, 0.3].every(d => { const x = mx + sd * sz * w + s * sx * d, z = mz - sd * sx * w + s * sz * d; return x > x0 + 0.2 && x < x1 - 0.2 && z > z0 + 0.2 && z < z1 - 0.2 && c.free(x, z, 0.2) && !near(x, z, 0.2, p); }))) return false; }
    if (ask) return true; p.state = 'tip'; p.blob.visible = false; p.tip = { s, t: 0, x: p.rest.x, z: p.rest.z, y: p.G.position.y, yaw: y }; p.to = { x: p.rest.x + s * FLAT.mid * sx, z: p.rest.z + s * FLAT.mid * sz, yaw: y, flat: s }; return true;
  }
  /** What stands or lies loose on the floor near (x, z), for the house turtle: [x, z, radius, the thing, may it be knocked over]. */
  function things(x, z) { const l = []; for (const p of LIST) { if (p === held || p.state !== 'rest' && p.state !== 'tip' || !ROOMS[p.where]?.root.visible) continue; if (p.state === 'tip') { const q = p.tip; l.push([q.x + q.s * FLAT.mid * Math.sin(q.yaw), q.z + q.s * FLAT.mid * Math.cos(q.yaw), FLAT.r, p, false]); continue; } const q = p.rest; if (q.peg !== undefined || q.top !== undefined || Math.hypot(q.x - x, q.z - z) > 4) continue; l.push([q.x, q.z, q.flat ? FLAT.r : p.def.r * 0.9, p, p.kind === 'wet' && !q.flat && !p.fixed]); } return l; }
  const near = (x, z, r, me) => LIST.some(q => q !== me && q.state === 'rest' && q.rest.peg === undefined && Math.hypot(q.rest.x - x, q.rest.z - z) < r + q.def.r * 0.85);
  /** A place for the thing in her hand under this tap: a free peg that suits it, a shelf or counter, or the floor. */
  function placeAt(ray, p) {
    const R = ROOMS[p.where], D = p.def; let best = null, d = 99;
    R.pegs.forEach((g, i) => { if (g.by && g.by !== p || !fitsPeg(D, g)) return; hit.set(g.x, g.y - (D.hangs ? 0.3 : 0.08), g.z); const q = ray.distanceSqToPoint(hit), m = hit.distanceTo(ray.origin); if (q < (D.hangs ? 0.1 : 0.05) && m - 3 < d) { d = m - 3; best = { peg: i }; } });
    if (D.pegOnly || D.hangs) return best || (D.hangs ? { no: D.hook ? 'That hangs on the hooks. Tap a free pair of hooks.' : 'That hangs on a peg. Tap a free peg.' } : null);
    if (!D.floorOnly) R.tops.forEach((t, i) => { const u = (t.y - ray.origin.y) / ray.direction.y; if (u <= 0 || u > d + 3) return; const x = ray.origin.x + ray.direction.x * u, z = ray.origin.z + ray.direction.z * u, m = 0.03; if (x < t.x0 - m || x > t.x1 + m || z < t.z0 - m || z > t.z1 + m) return; const r = Math.min(D.r * 0.7, (t.x1 - t.x0) / 2 - 0.005, (t.z1 - t.z0) / 2 - 0.005), X = clamp(x, t.x0 + r, t.x1 - r), Z = clamp(z, t.z0 + r, t.z1 - r); if (near(X, Z, D.r * 0.85, p)) return; if (u - 1 < d) { d = u - 1; best = { top: i, x: X, z: Z }; } });
    const u = (F - ray.origin.y) / ray.direction.y; if (u > 0 && u < d && R.floor) { const [x0, x1, z0, z1] = R.floor, x = ray.origin.x + ray.direction.x * u, z = ray.origin.z + ray.direction.z * u, r = D.r; if (x > x0 && x < x1 && z > z0 && z < z1) { const X = clamp(x, x0 + r + 0.03, x1 - r - 0.03), Z = clamp(z, z0 + r + 0.03, z1 - r - 0.03); if (c.free(X, Z, r + 0.02) && R.keep(X, Z, r) && !near(X, Z, r, p) && !(cart?.(X, Z) < r + 0.02)) best = { x: X, z: Z }; else if (!best) best = { no: 'No room for it there.' }; } }
    return best;
  }
  /** Where she stands to reach a spot: a step short of it on her side, wherever the floor is free. */
  function standBy(x, z, far = 0.85) { const a = Math.atan2(player.x - x, player.z - z); for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) for (const f of [far, far + 0.25, far - 0.2]) { const X = x + Math.sin(a + q) * f, Z = z + Math.cos(a + q) * f; if (c.free(X, Z, player.r + 0.02)) return { x: X, z: Z, yaw: Math.atan2(X - x, Z - z) }; } return null; }
  const spotOf = (p, rest = p.rest) => rest.peg !== undefined ? ROOMS[p.where].pegs[rest.peg] : rest, highOf = (p, rest = p.rest) => rest.peg !== undefined ? ROOMS[p.where].pegs[rest.peg].y - (p.def.hangs ? 0.4 : 0.1) : (rest.top !== undefined ? ROOMS[p.where].tops[rest.top].y : floorAt(ROOMS[p.where], rest.x, rest.z)) + p.def.h / 2;
  const lookAt = (P, x, y, z) => ({ ...P, pitch: clamp(Math.atan2(y - (player.y + (player.eye || 1.2)), Math.hypot(x - P.x, z - P.z)), -0.95, 0.5) });
  /** She walks within reach of a place (if she is not there yet), then does the thing. */
  function reach(x, y, z, then, far) { if (Math.hypot(player.x - x, player.z - z) < 1.25 && c.inView(x, z)) return then(); const P = standBy(x, z, far); if (!P) return then(); let came = false; c.stroll(lookAt(P, x, y, z), () => { came = true; then(); }); if (!came && !c.glide()) then(); }
  function take(p) { const s = spotOf(p); reach(s.x, highOf(p), s.z, () => { if (held || p.state !== 'rest') return; const R = ROOMS[p.where]; if (p.rest.peg !== undefined) R.pegs[p.rest.peg].by = null; held = p; p.state = 'lift'; p.t = 0; p.fold = undefined; p.a = { pos: p.G.position.clone(), rot: p.G.quaternion.clone() }; p.blob.visible = false; c.sound(p.def.hangs ? 'rustle' : 'click'); if (clock - p.told > 90) { p.told = clock; c.say(p.tell); } }); }
  function setDown(p, rest) { const s = seat(p, rest), y = highOf(p, rest); const go = () => { if (held !== p) return; if (rest.peg !== undefined && ROOMS[p.where].pegs[rest.peg].by) return back(p); if (rest.peg === undefined && rest.yaw === undefined) rest.yaw = Math.atan2(player.x - rest.x, player.z - rest.z) + (p.def.turn || 0); held = null; p.state = 'down'; p.t = 0; p.a = { pos: p.G.position.clone(), rot: p.G.quaternion.clone() }; p.to = rest; if (rest.peg !== undefined) ROOMS[p.where].pegs[rest.peg].by = p; }; reach(s.pos.x, y, s.pos.z, go); }
  /** Back to where it last stood. */
  function back(p, now = false) { if (held === p) held = null; if (now) return settle(p, p.rest); p.state = 'down'; p.t = 0; p.a = { pos: p.G.position.clone(), rot: p.G.quaternion.clone() }; p.to = p.rest; if (p.rest.peg !== undefined) ROOMS[p.where].pegs[p.rest.peg].by = p; }
  /** The box around a thing, without its shadow. */
  const boxOf = p => { box3.makeEmpty(); p.G.updateWorldMatrix(true, false); for (const m of p.G.children) if (m !== p.blob) box3.expandByObject(m); return box3; };
  /** Where a ray meets a thing: tested in the thing's own frame, so a turned box is no bigger than it looks. Returns how far away, or 99. */
  const inv = new THREE.Matrix4(), ray2 = new THREE.Ray(), lb2 = new THREE.Box3();
  function touch(ray, p, pad) { p.G.updateWorldMatrix(true, false); ray2.copy(ray).applyMatrix4(inv.copy(p.G.matrixWorld).invert()); if (!ray2.intersectBox(lb2.copy(p.lb).expandByScalar(pad), hit)) return 99; return hit.applyMatrix4(p.G.matrixWorld).distanceTo(ray.origin); }
  /** A tap in a room. True when it was for one of the things, or for a place to put the one in her hand. */
  function tap(ray, where, far = 99) {
    if (!ROOMS[where]) return false;
    if (held) { const p = held; if (p.where !== where) { back(p, true); return false; } if (p.state !== 'held') return true; const rest = placeAt(ray, p); if (rest && rest.peg !== undefined) { setDown(p, rest); return true; }   /* a free peg behind the coat she holds: the tap means the peg, not the coat */ if (touch(ray, p, 0.012) < 99) { back(p); c.sound('tap'); return true; } if (rest?.no) { c.say(rest.no); return true; } if (rest) { setDown(p, rest); return true; } back(p); return false; }
    let best = null, d = far; for (const p of LIST) { if (p.where !== where || p.state !== 'rest' || p.fixed) continue; const m = touch(ray, p, 0.03); if (m < d) { d = m; best = p; } }
    if (!best) return false; take(best); return true;
  }
  /** Where the thing in her hand floats: low in her view, to the right, nearer when a wall is close. */
  /* ── What a carried thing may not pass through ──────────────────────
     Its whole box is measured, not its middle: against everything drawn in the room (walls, shelves, pipes, valves, tanks), kept as a grid of
     4 cm cells that is filled a little each frame after the first pick-up; against whatever has moved since (door leaves, the cart, a fridge
     door), each as its own box; and against the other loose things. Until the grid is ready the old test of the floor plan stands in. */
  const CELL = 0.04, SOLIDS = {}, mm1 = new THREE.Matrix4(), w1 = V(), w3 = V(), bb = new THREE.Box3();
  const isSolid = o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry?.attributes?.position) return false; const m = [].concat(o.material)[0]; return !(!m || m.visible === false || m.depthWrite === false || m.colorWrite === false || m.transparent && m.opacity < 0.85 || o.userData.soft); };
  function* bake(S) {
    const R = ROOMS[S.where], [fx0, fx1, fz0, fz1] = R.floor, x0 = fx0 - 1.2, z0 = fz0 - 1.2, y0 = F + 0.06, nx = Math.ceil((fx1 - fx0 + 2.4) / CELL), nz = Math.ceil((fz1 - fz0 + 2.4) / CELL), ny = Math.ceil(2.5 / CELL), bits = new Uint8Array(Math.ceil(nx * ny * nz / 8)), list = [], snap = [];
    let top = R.root; while (top.parent) top = top.parent; let t0 = performance.now(), n = 0;
    const walk = (o, f) => { if (!o.visible || o.userData.loose) return; f(o); for (const ch of o.children) walk(ch, f); }, all = []; walk(top, o => { if (isSolid(o)) all.push(o); });
    for (const o of all) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (bb.max.x < x0 || bb.min.x > x0 + nx * CELL || bb.max.z < z0 || bb.min.z > z0 + nz * CELL || bb.max.y < y0 || bb.min.y > y0 + ny * CELL) continue;
      list.push(o); snap.push(o.matrixWorld.elements.slice()); if (S.movers.has(o)) continue;
      const a = g.attributes.position, ix = g.index, e = o.matrixWorld.elements, d0 = g.drawRange.start || 0, cnt = Math.min(ix ? ix.count : a.count, d0 + (g.drawRange.count ?? Infinity)), P = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let t = d0; t + 2 < cnt; t += 3) { for (let c3 = 0; c3 < 3; c3++) { const i = ix ? ix.getX(t + c3) : t + c3, x = a.getX(i), y = a.getY(i), z = a.getZ(i); P[c3 * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[c3 * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[c3 * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
        if (Math.max(P[0], P[3], P[6]) < x0 || Math.min(P[0], P[3], P[6]) > x0 + nx * CELL || Math.max(P[2], P[5], P[8]) < z0 || Math.min(P[2], P[5], P[8]) > z0 + nz * CELL || Math.max(P[1], P[4], P[7]) < y0 || Math.min(P[1], P[4], P[7]) > y0 + ny * CELL) continue;
        const L = Math.max(Math.hypot(P[3] - P[0], P[4] - P[1], P[5] - P[2]), Math.hypot(P[6] - P[0], P[7] - P[1], P[8] - P[2]), Math.hypot(P[6] - P[3], P[7] - P[4], P[8] - P[5])), m = Math.max(1, Math.ceil(L / (CELL * 0.55)));
        for (let u = 0; u <= m; u++) { for (let v = 0; v <= m - u; v++) { const b = u / m, cc = v / m, aa = 1 - b - cc, X = Math.floor((aa * P[0] + b * P[3] + cc * P[6] - x0) / CELL), Y = Math.floor((aa * P[1] + b * P[4] + cc * P[7] - y0) / CELL), Z = Math.floor((aa * P[2] + b * P[5] + cc * P[8] - z0) / CELL); if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const id = (Y * nz + Z) * nx + X; bits[id >> 3] |= 1 << (id & 7); }
          if ((n += m - u + 1) > 4000) { n = 0; if (performance.now() - t0 > 3) { yield; t0 = performance.now(); } } }
      } }
    const anc = new Map(); for (const o of list) for (let a = o; a && a !== top; a = a.parent) { let r = anc.get(a); if (!r) anc.set(a, r = { p: a.position.clone(), q: a.quaternion.clone(), s: a.scale.x, kids: [] }); r.kids.push(o); }   // everything a drawn thing hangs on: when one of them turns or moves, what hangs on it has moved (known at once, not only after the next picture is drawn)
    Object.assign(S, { bits, x0, y0, z0, nx, ny, nz, list, snap, anc, ready: true, job: null, count: all.length, top });
  }
  /** Each frame while something is carried: fill the grid a little, and see what has moved. */
  function solidsStep(where) {
    const S = SOLIDS[where] ||= { where, movers: new Map(), ready: false, job: null, turn: 0, stamp: 0 }; if (!S.job && !S.ready) S.job = bake(S); if (S.job) { S.job.next(); }
    if (S.anc && (S.turn = (S.turn + 1) % 2) === 0) { let fresh = false; for (const [a, r] of S.anc) { if (r.p.equals(a.position) && r.q.equals(a.quaternion) && r.s === a.scale.x) continue; S.stamp++; r.p.copy(a.position); r.q.copy(a.quaternion); r.s = a.scale.x; for (const o of r.kids) if (!S.movers.has(o)) { S.movers.set(o, new THREE.Matrix4()); fresh = true; } }
      if (fresh && !S.job) S.job = bake(S); }                                                                    // a door has swung for the first time: the grid is filled again without it
    if (S.ready && !S.job && (S.tick = (S.tick || 0) + 1) % 90 === 0) { let n = 0; const walk = o => { if (!o.visible || o.userData.loose) return; if (isSolid(o)) n++; for (const ch of o.children) walk(ch); }; walk(S.top); if (n !== S.count) S.job = bake(S); }   // something new stands in the room (a tub on the table, a meal box): the grid is filled again
    return S;
  }
  /** The little dots of a thing's box that are tried, in its own frame. */
  function dotsOf(p) { if (p.dots) return p.dots; const b = p.lb, s = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], pad = s.map(() => -0.03);   /* a little bigger than the thing, so that it keeps a finger's width off everything */ let step = 0.034, n; /* closer than a cell, so that no thin wall slips between two dots */ do { n = s.map((w, i) => Math.max(2, Math.ceil((w - 2 * pad[i]) / step) + 1)); step *= 1.08; } while (n[0] * n[1] * n[2] > 9000);
    const out = new Float32Array(n[0] * n[1] * n[2] * 3); let o = 0; for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let l = 0; l < n[2]; l++) { out[o++] = b.min.x + pad[0] + (s[0] - 2 * pad[0]) * i / (n[0] - 1); out[o++] = b.min.y + pad[1] + (s[1] - 2 * pad[1]) * j / (n[1] - 1); out[o++] = b.min.z + pad[2] + (s[2] - 2 * pad[2]) * l / (n[2] - 1); } return p.dots = out; }
  /** Nothing stands between her eye and the middle of the thing: without this a thing wholly behind a wall would count as clear. */
  function seen(S, p, pos, rot, near) {
    const b = p.lb, { bits, x0, y0, z0, nx, ny, nz } = S, to = w1.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2).applyQuaternion(rot).add(pos), from = camera.position, L = from.distanceTo(to), n = Math.ceil(L / 0.02);
    for (let i = 3; i <= n; i++) { const u = i / n, wx = from.x + (to.x - from.x) * u, wy = from.y + (to.y - from.y) * u, wz = from.z + (to.z - from.z) * u, X = Math.floor((wx - x0) / CELL), Y = Math.floor((wy - y0) / CELL), Z = Math.floor((wz - z0) / CELL);
      if (X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz) { const id = (Y * nz + Z) * nx + X; if (bits[id >> 3] & 1 << (id & 7)) return false; }
      for (const [M, lo, hi] of near) { const f = M.elements, lx = f[0] * wx + f[4] * wy + f[8] * wz + f[12], ly = f[1] * wx + f[5] * wy + f[9] * wz + f[13], lz = f[2] * wx + f[6] * wy + f[10] * wz + f[14]; if (lx > lo.x && lx < hi.x && ly > lo.y && ly < hi.y && lz > lo.z && lz < hi.z) return false; } }
    return true;
  }
  /** Is the thing clear of everything when it floats at pos, turned by rot (both in the world)? */
  function clear(S, p, pos, rot, near) {
    const D = dotsOf(p), e = mm1.compose(pos, rot, w3.set(1, 1, 1)).elements, { bits, x0, y0, z0, nx, ny, nz } = S;
    for (let i = 0; i < D.length; i += 3) { const x = D[i], y = D[i + 1], z = D[i + 2], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14], X = Math.floor((wx - x0) / CELL), Y = Math.floor((wy - y0) / CELL), Z = Math.floor((wz - z0) / CELL);
      if (X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz) { const id = (Y * nz + Z) * nx + X; if (bits[id >> 3] & 1 << (id & 7)) return false; }
      for (const [M, lo, hi] of near) { const f = M.elements, lx = f[0] * wx + f[4] * wy + f[8] * wz + f[12], ly = f[1] * wx + f[5] * wy + f[9] * wz + f[13], lz = f[2] * wx + f[6] * wy + f[10] * wz + f[14]; if (lx > lo.x && lx < hi.x && ly > lo.y && ly < hi.y && lz > lo.z && lz < hi.z) return false; } }
    return true;
  }
  /** Where the thing in her hand floats: low in her view, to the right; nearer, more to the middle or a little lower when a wall, a shelf, a door leaf or another thing is in the way. */
  const clampS = v => Math.min(1, Math.max(0.02, v)), pm = new THREE.Matrix4(), pp = V(), pq = new THREE.Quaternion(), ps = V(), un1 = V().set(1, 1, 1);
  /** Is the thing clear where it is drawn right now, on its way (pos and rot as its room holds them)? While the room is still being measured the answer is yes. */
  function clearAt(p, pos, rot, look) { const S = SOLIDS[p.where]; if (!S?.ready) return true; pm.compose(pos, rot, un1).premultiply(ROOMS[p.where].root.matrixWorld).decompose(pp, pq, ps); return (!look || seen(S, p, pp, pq, NEAR)) && clear(S, p, pp, pq, NEAR); }
  /** Can it travel in a straight line from a to b (tried at a few places on the way, from e0 to e1)? If not it folds away and unfolds at the other end. */
  const wayP = V(), wayQ = new THREE.Quaternion();
  function wayClear(p, a, b, e0, e1, arc) { for (let i = 0; i < 5; i++) { const e = e0 + (e1 - e0) * i / 4; wayP.lerpVectors(a.pos, b.pos, e); wayP.y += arc * Math.sin(Math.PI * e); wayQ.slerpQuaternions(a.rot, b.rot, e); if (!clearAt(p, wayP, wayQ)) return false; } return true; }
  const sway0 = S => { let t = 0; for (const o of S.movers.keys()) { const e = o.matrixWorld.elements; t += e[0] * 3.1 + e[2] * 5.3 + e[5] * 1.7 + e[12] * 7.7 + e[13] * 2.3 + e[14] * 9.1; } return t.toFixed(3); };
  const HOLD = { key: '', d: 0, x: 0, y: 0, none: false }, NEAR = [];
  function handAt(p, out) {
    const [ox, oy, od] = p.def.hold, half = Math.tan(camera.fov * Math.PI / 360), fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw), r = p.def.r * 0.8, side = d => Math.min(ox, Math.max(0, d * half * camera.aspect - p.def.r * 0.85)), sway = Math.sin(clock * 1.6) * 0.006;
    const high = d => oy * (d / od) - (p.def.hangs ? 0 : d * half * 0.18), at = (d, x, dy) => out.pos.set(x, high(d) + dy, -d).applyQuaternion(camera.quaternion).add(camera.position);
    out.rot.setFromEuler(e1.set(p.def.hangs ? 0.12 : 0.1, player.yaw + (p.def.hangs ? 0 : 0.5), 0, 'YXZ')); const S = solidsStep(p.where);
    if (!S.ready) { HOLD.none = false; const ok = (d, x) => c.free(camera.position.x + fx * d + rx * x, camera.position.z + fz * d + rz * x, r); let d = Math.min(od, 0.5);   /* the room is still being measured: it is held close, where little can be in its way */ while (d > 0.3 && !ok(d, side(d))) d -= 0.05; at(d, ok(d, side(d)) ? side(d) : 0, sway); ROOMS[p.where].root.worldToLocal(out.pos); return out; }
    for (const [o, M] of S.movers) { o.updateWorldMatrix(true, false);   /* where the door leaf is now, not where it was last drawn */ const pv = M.pv ||= new THREE.Matrix4().copy(o.matrixWorld); M.mv = !pv.equals(o.matrixWorld); if (M.mv) { (M.dl ||= new THREE.Matrix4()).copy(pv).invert().premultiply(o.matrixWorld); pv.copy(o.matrixWorld); } }
    const cp = camera.position, cq = camera.quaternion, key = [cp.x.toFixed(3), cp.y.toFixed(3), cp.z.toFixed(3), cq.x.toFixed(4), cq.y.toFixed(4), cq.z.toFixed(4), cq.w.toFixed(4), player.yaw.toFixed(3), S.stamp, S.bits.length, p.kind, sway0(S)].join();   /* a door that swings while she stands still asks the question again */   /* the camera itself, which is what the places are worked out from: it follows her a frame late */
    if (key !== HOLD.key) { HOLD.key = key; NEAR.length = 0; HOLD.swing = false;
      for (const [o, M] of S.movers) { if (!o.visible || !o.parent) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (w1.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(cp) > g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() + 2.2) continue; let vis = true; for (let a = o.parent; a; a = a.parent) if (!a.visible) { vis = false; break; } if (!vis) continue; NEAR.push([M.copy(o.matrixWorld).invert(), g.boundingBox.min, g.boundingBox.max]); if (M.mv) { /* it is swinging right now: where it will be one and two frames on is kept free as well, so that a door leaf never catches the thing before it has got out of the way */ HOLD.swing = true; NEAR.push([(M.n1 ||= new THREE.Matrix4()).copy(o.matrixWorld).premultiply(M.dl).invert(), g.boundingBox.min, g.boundingBox.max], [(M.n2 ||= new THREE.Matrix4()).copy(o.matrixWorld).premultiply(M.dl).premultiply(M.dl).invert(), g.boundingBox.min, g.boundingBox.max]); } }
      for (const q of LIST) if (q !== p && q.where === p.where && q.state === 'rest' && q.G.position.distanceTo(w1.copy(cp)) < 4) { q.G.updateWorldMatrix(true, false); NEAR.push([(q.inv ||= new THREE.Matrix4()).copy(q.G.matrixWorld).invert(), q.lb.min, q.lb.max]); }
      let found = false; search: for (let d = od; d > 0.099; d -= 0.05) { const s = side(d); for (const x of [s, s * 0.5, 0, -s * 0.5]) for (const dy of [0, -0.1, 0.1, -0.2]) { at(d, x, dy); if (seen(S, p, out.pos, out.rot, NEAR) && clear(S, p, out.pos, out.rot, NEAR)) { HOLD.d = d; HOLD.x = x; HOLD.y = dy; found = true; break search; } } }
      HOLD.none = !found; if (!found) { HOLD.d = 0.1; HOLD.x = 0; HOLD.y = 0; } }   /* no room for it anywhere before her (she is pressed into a corner, or a door leaf swings where she stands): it folds away until there is */
    at(HOLD.d, HOLD.x, HOLD.y + sway); ROOMS[p.where].root.worldToLocal(out.pos); return out;
  }
  const H = { pos: V(), rot: new THREE.Quaternion() }, T2 = { pos: V(), rot: new THREE.Quaternion() };
  /** A thing on the floor slides ahead of her feet, or to one side, and never into a wall, a doorway or another thing. If there is nowhere to go, she steps over it. */
  function nudge(p, R) {
    const dx = p.rest.x - player.x, dz = p.rest.z - player.z, d = Math.hypot(dx, dz), need = player.r * 0.8 + p.def.r * 0.75; if (d >= need) return;
    const a0 = d > 0.02 ? Math.atan2(dx, dz) : player.yaw + Math.PI, [x0, x1, z0, z1] = R.floor, r = p.def.r * 0.75;
    for (const q of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const X = player.x + Math.sin(a0 + q) * (need + 0.012), Z = player.z + Math.cos(a0 + q) * (need + 0.012); if (X < x0 + r || X > x1 - r || Z < z0 + r || Z > z1 - r || !c.free(X, Z, r) || !R.keep(X, Z, p.def.r) || near(X, Z, p.def.r * 0.8, p) || cart?.(X, Z) < p.def.r + 0.01) continue;
      p.rest.x = X; p.rest.z = Z; p.slide = 0.5; if (clock - (nudge.t || -9) > 1.4) { nudge.t = clock; c.sound('swish'); } return; }
  }
  const PRE = { at: '', t: 0 };
  function step(dt, where) {
    clock += dt; if (held && held.where !== where) back(held, true);
    if (!held && ROOMS[where]?.floor && !SOLIDS[where]?.ready && (PRE.t = (PRE.at === where ? PRE.t : 0) + dt) > 1.5) solidsStep(where); PRE.at = where;   /* the room is measured a little each frame soon after she has come in, so that it is known by the time she first picks something up */
    const R0 = ROOMS[where]; if (R0?.floor) for (const p of LIST) { if (p.where !== where || p.state !== 'rest' || p.fixed || p.rest.peg !== undefined || p.rest.top !== undefined) continue; nudge(p, R0); if (p.slide > 0) { p.slide -= dt; const f = 1 - Math.exp(-dt * (p.soft ? 5 : 14)); seat(p, p.rest, H); p.G.position.x += (H.pos.x - p.G.position.x) * f; p.G.position.z += (H.pos.z - p.G.position.z) * f; if (R0.mats.length) p.G.position.y += (H.pos.y - p.G.position.y) * f; if (p.slide <= 0) { p.soft = false; p.G.position.set(H.pos.x, p.G.position.y, H.pos.z); } } }
    for (const p of LIST) { if (p.state === 'rest') continue;
      if (p.state === 'tip') { /* it goes over: slowly at first, then it falls, and rocks once as it lands */ const q = p.tip; q.t += p.where === where ? dt : 9; const u = Math.min(1, q.t / 0.55), ang = q.s * FLAT.fall * (u < 1 ? 0.45 * u + 0.55 * u * u : 1) - (q.t > 0.55 && q.t < 0.8 ? q.s * 0.05 * Math.sin(Math.PI * (q.t - 0.55) / 0.25) : 0), y = q.yaw, b = q.s * FLAT.a, oy = -b * Math.sin(ang), oz = b * (1 - Math.cos(ang)); p.G.position.set(q.x + oz * Math.sin(y), q.y - oy * 0 + Math.abs(FLAT.a * Math.sin(ang)) + 0.004 * u, q.z + oz * Math.cos(y)); p.G.quaternion.setFromEuler(e1.set(ang, y, 0, 'YXZ')); if (u >= 1 && !q.hit) { q.hit = true; if (p.where === where) c.sound('tap'); } if (q.t >= 0.8) { p.tip = null; settle(p, { x: q.x + q.s * FLAT.mid * Math.sin(y), z: q.z + q.s * FLAT.mid * Math.cos(y), yaw: y, flat: q.s }); } continue; }
      if (p.where !== where) { if (p.state === 'down') settle(p, p.to); continue; }
      if (p.state === 'lift') { p.t = Math.min(1, p.t + dt / 0.55); const e = S(p.t, 0, 1); handAt(p, H); if (p.fold === undefined) p.fold = !wayClear(p, p.a, H, 0.4, 1, 0.06);
        if (p.fold) { /* something is between its place and her hand (a shelf above it, a door leaf, a table edge): it folds away there and unfolds in her hand */ p.G.scale.setScalar(Math.max(0.02, Math.abs(1 - 2 * e))); if (e >= 0.5) { p.G.position.copy(H.pos); p.G.quaternion.copy(H.rot); } if (p.t >= 1) p.state = 'held'; continue; }
        p.G.position.lerpVectors(p.a.pos, H.pos, e); p.G.position.y += 0.06 * Math.sin(Math.PI * e); p.G.quaternion.slerpQuaternions(p.a.rot, H.rot, e); if (p.t >= 1) p.state = 'held'; }
      else if (p.state === 'held') { handAt(p, H); if (p.G.position.distanceTo(H.pos) > 0.7) { p.G.position.copy(H.pos); p.G.quaternion.copy(H.rot); } /* she was set somewhere else in one step (stairs, a door): it is in her hand there at once, not flying across the room */ const f = 1 - Math.exp(-dt * 16); const off = p.G.position.distanceToSquared(H.pos) > 1e-4; p.G.position.lerp(H.pos, f); p.G.quaternion.slerp(H.rot, 1 - Math.exp(-dt * 9)); if (off && !HOLD.none && !clearAt(p, p.G.position, p.G.quaternion, true)) { p.G.position.copy(H.pos); p.G.quaternion.copy(H.rot); } /* trailing behind her hand it would cut a corner through a wall or a door leaf: it is where her hand is at once */ p.G.scale.setScalar(HOLD.none && HOLD.swing ? 0.02 : clampS(p.G.scale.x + (HOLD.none ? -1 : 1) * dt * 7)); }
      else if (p.state === 'down') { seat(p, p.to, T2); p.t = Math.min(1, p.t + dt / 0.6); const e = S(p.t, 0, 1), peg = p.to.peg !== undefined; if (p.far === undefined) p.far = p.a.pos.distanceTo(T2.pos) > 1.1 || !wayClear(p, p.a, T2, 0.1, 0.6, 0);
        if (p.far) { /* its place is across the room: it does not fly there through shelves and tables, it folds away in her hand and unfolds in its place */ p.G.scale.setScalar(Math.max(0.02, Math.abs(1 - 2 * e))); if (e >= 0.5) { p.G.position.copy(T2.pos); p.G.quaternion.copy(T2.rot); } if (p.t >= 1) { settle(p, p.to); c.sound(peg || p.def.hangs ? 'rustle' : 'tap'); } continue; }
        p.G.scale.setScalar(clampS(p.G.scale.x + dt * 7)); p.G.position.lerpVectors(p.a.pos, T2.pos, e); if (peg) { const g = ROOMS[p.where].pegs[p.to.peg], out = 0.1 * Math.sin(Math.PI * Math.min(1, e * 1.15)); p.G.position.x += Math.sin(g.yaw) * out; p.G.position.z += Math.cos(g.yaw) * out; p.G.position.y += 0.03 * Math.sin(Math.PI * e); } else p.G.position.y += 0.05 * Math.sin(Math.PI * e) * (1 - e); p.G.quaternion.slerpQuaternions(p.a.rot, T2.rot, e); if (p.t >= 1) { settle(p, p.to); c.sound(peg || p.def.hangs ? 'rustle' : 'tap'); } }
    }
  }
  return { shove, clearWay, gap, tip, things, FLAT, room, put: put1, tap, step, back: () => { if (held) back(held, true); }, get held() { return held; }, LIST, ROOMS, KINDS, seat, boxOf, placeAt, PAINT, CLOTH, METAL, ROUGH, tools: { P, bx, rb, lat, cyl, tube, loft, pic, label, words } };
}
