/* Doors: moulded casings, dark bronze leaves with brass pulls, painted steel leaves for the keepers, and rails for the hallways.
   Every recipe takes add(geometry, role, colour) and stands in a doorway's own space: x across, y up from the floor, z towards whoever looks at it, the wall's face at z = 0.
     doors.mesh(f, skin)            one mesh from a recipe f(add), in the light of the keepers' kit
     doors.skin()                   a surface of its own, so that a room can dim it by its colour
     doors.at(add, x, y, z, turn)   the same add, but standing somewhere else
     doors.shade(o)                 the soft shadow a casing throws on its wall and floor
     doors.casing, plinths, cap, sill, glassLeaf, steelLeaf, rail, run    the recipes */
export function doorKit(THREE, KIT, limb) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
  const TONE = { cream: ['#d2c5a6', 0.3], bronze: ['#4b3927', 1.25], bead: ['#8f6a39', 1.5], brass: ['#b98a45', 1.8], sheen: ['#b98a45', 0.55], paint: ['#75808a', 0.5], rim: ['#646e77', 0.5], dark: ['#1b1712', 0.2], sill: ['#8d7f66', 1.2] };
  const skin = () => { const m = KIT.mat.clone(); m.onBeforeCompile = KIT.mat.onBeforeCompile; m.customProgramCacheKey = KIT.mat.customProgramCacheKey; return m; };
  const mesh = (f, m, tone = {}) => { const o = new THREE.Mesh(KIT.geometry(add => f((g, role, col) => { const [c, s] = tone[role] || TONE[role]; add(g, col ? col(c) : c, 0, s); })), m || KIT.mat); o.castShadow = o.receiveShadow = false; return o; };
  const at = (add, x, y, z, turn = 0) => (g, ...o) => { if (turn) g.rotateY(turn); add(g.translate(x, y, z), ...o); };
  const block = (x0, x1, y0, y1, z0, z1, r = 0.005) => KIT.soft(Math.abs(x1 - x0), y1 - y0, z1 - z0, r, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  /** A flat piece with bevelled edges, and with an opening in it if hole = [x0, x1, y0, y1] is given; its middle lies at z. */
  function sheet(x0, x1, y0, y1, z, t, b, hole, r = 0) {
    const s = new THREE.Shape(), ring = (S, a, c, d, e, q) => { if (!q) { S.moveTo(a, d); S.lineTo(c, d); S.lineTo(c, e); S.lineTo(a, e); return S.closePath(); } S.moveTo(a + q, d); S.lineTo(c - q, d); S.quadraticCurveTo(c, d, c, d + q); S.lineTo(c, e - q); S.quadraticCurveTo(c, e, c - q, e); S.lineTo(a + q, e); S.quadraticCurveTo(a, e, a, e - q); S.lineTo(a, d + q); S.quadraticCurveTo(a, d, a + q, d); };
    ring(s, x0 + b, x1 - b, y0 + b, y1 - b, r); if (hole) { const h = new THREE.Path(); ring(h, hole[0] - b, hole[1] + b, hole[2] - b, hole[3] + b, r && r * 0.6); s.holes.push(h); }
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0002, t - 2 * b), bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, z - t / 2 + b);
  }
  const arc = (u, d, r, a, b, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * PI / 180; return [u + r * Math.cos(t), d + r * Math.sin(t)]; });
  /* Outlines, as [away from the opening, out of the wall] for a band one unit wide */
  const GRAND = [[0, 0.028], ...arc(0.05, 0.03, 0.05, 180, 90).map(([u, d]) => [u, 0.03 + (d - 0.03) * 0.36]), [0.142, 0.048], [0.16, 0.04], ...arc(0.215, 0.036, 0.055, 180, 0, 8).map(([u, d]) => [u, 0.036 + (d - 0.036) * 0.4]), [0.29, 0.032], [0.7, 0.032], [0.725, 0.044], ...arc(0.81, 0.046, 0.075, 175, 15, 8).map(([u, d]) => [u, 0.046 + (d - 0.046) * 0.42]), [0.9, 0.056], ...arc(0.95, 0.056, 0.05, 110, 0).map(([u, d]) => [u, 0.056 + (d - 0.056) * 0.4]), [1, 0]];
  const STEEL = [[0, 0.02], ...arc(0.1, 0.024, 0.1, 180, 90, 4).map(([u, d]) => [u, 0.024 + (d - 0.024) * 0.1]), [0.4, 0.034], [0.45, 0.042], ...arc(0.6, 0.042, 0.14, 180, 60).map(([u, d]) => [u, 0.042 + (d - 0.042) * 0.09]), [0.8, 0.052], ...arc(0.9, 0.044, 0.1, 60, 0, 3).map(([u, d]) => [u, 0.044 + (d - 0.044) * 0.1]), [1, 0]];
  /** The moulding round three sides of a doorway, with mitred corners. w: half the opening, band: how wide it is, back: how far it lines the opening. */
  function casing(add, { w, h, band = 0.2, back = 0.1, foot = 0, style = 'grand', role = 'cream' }) {
    const P = [[0, -back], ...(style === 'grand' ? GRAND : STEEL).map(([u, d]) => [u * band, d])], pos = [], nor = [], I = [], dir = [[-1, 0], [0, 1], [1, 0]], path = u => [[-w - u, foot], [-w - u, h + u], [w + u, h + u], [w + u, foot]];
    const face = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, N = P.slice(1).map((q, i) => face(P[i], q)), mix = (a, b, own) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.72) return own; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    for (let k = 0; k < 3; k++) for (let i = 0; i < N.length; i++) { const n = [mix(N[i - 1], N[i], N[i]), mix(N[i], N[i + 1], N[i])], v = pos.length / 3; for (const j of [0, 1]) { const [u, d] = P[i + j], L = path(u); for (const e of [0, 1]) { pos.push(...L[k + e], d); nor.push(dir[k][0] * n[j][0], dir[k][1] * n[j][0], n[j][1]); } } I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(I); add(g, role);
  }
  /** Square blocks at the foot of a casing. */
  function plinths(add, { w, band = 0.2, top = 0.19, role = 'cream' }) { for (const s of [-1, 1]) { const a = s * (w - 0.002), b = s * (w + band + 0.008); add(block(Math.min(a, b), Math.max(a, b), 0, top, -0.01, 0.07, 0.007), role); add(block(Math.min(a, b) - 0.006, Math.max(a, b) + 0.006, 0, 0.035, -0.01, 0.078, 0.005), role); } }
  /** The shelf on top of a casing. */
  function cap(add, { w, y, role = 'cream', deep = 0.075 }) { add(block(-w - 0.02, w + 0.02, y, y + 0.026, -0.01, deep, 0.008), role); add(block(-w - 0.045, w + 0.045, y + 0.022, y + 0.052, -0.01, deep + 0.028, 0.009), role); }
  /* Mouldings along a wall, as [height, out of the wall], from the bottom up */
  const RUN = { base: [[0, 0.03], [0.108, 0.03], [0.114, 0.026], ...arc(0, 0, 1, 90, 0, 6).map(([a, b]) => [0.119 + 0.026 * a, 0.012 + 0.013 * b]), [0.152, 0.01], [0.158, 0]], chair: [[-0.05, 0], [-0.046, 0.013], ...arc(0, 0, 1, -90, -20, 4).map(([a, b]) => [-0.012 + 0.03 * b * 0.9, 0.018 + 0.02 * a]), ...arc(0.012, 0.03, 0.017, -80, 80, 6), [0.034, 0.02], [0.045, 0.014], [0.05, 0]], crown: [[-0.09, 0], [-0.086, 0.014], [-0.07, 0.018], ...arc(0, 0, 1, 180, 90, 6).map(([a, b]) => [-0.066 + 0.05 * b, 0.066 + 0.046 * a]), [-0.012, 0.072], [0, 0.076]] };
  /** A moulding along x from a to b: kind is base, chair or crown. */
  function run(add, { a, b, y = 0, kind = 'base', role = 'cream' }) {
    const P = RUN[kind], pos = [], nor = [], I = [], N = P.slice(1).map((q, i) => { const u = q[0] - P[i][0], d = q[1] - P[i][1], l = Math.hypot(u, d) || 1; return [-d / l, u / l]; }), mix = (n, m) => { if (!n || n[0] * m[0] + n[1] * m[1] < 0.7) return m; const u = n[0] + m[0], d = n[1] + m[1], l = Math.hypot(u, d); return [u / l, d / l]; };
    N.forEach((n, i) => { const v = pos.length / 3; [[i, mix(N[i - 1], n)], [i + 1, mix(N[i + 1], n)]].forEach(([j, m]) => { for (const x of [a, b]) { pos.push(x, y + P[j][0], P[j][1]); nor.push(0, ...m); } }); I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(I); add(g, role);
  }
  let dusk = null;
  /** Soft shadow round a casing: on the wall beside and above it, and on the floor before it. */
  function shade({ w, h, band = 0.2, reach = 0.11, k = 0.42, floor = 0.02 }) {
    dusk ||= new THREE.MeshBasicMaterial({ color: '#000', vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }); const P = [], C = [], n = 5, o = w + band - 0.01, t = h + band - 0.01, q = (a, b, c, d, ka, kb) => { for (const [v, l] of [[a, ka], [b, ka], [c, kb], [b, ka], [d, kb], [c, kb]]) { P.push(...v); C.push(1, 1, 1, l); } }, f = i => k * (1 - i / n) ** 2;
    for (let i = 0; i < n; i++) { const r = reach * i / n, e = reach * (i + 1) / n; for (const s of [-1, 1]) q([s * (o + r), floor, 0.004], [s * (o + r), t + r, 0.004], [s * (o + e), floor, 0.004], [s * (o + e), t + e, 0.004], f(i), f(i + 1)); q([-o - r, t + r, 0.004], [o + r, t + r, 0.004], [-o - e, t + e, 0.004], [o + e, t + e, 0.004], f(i), f(i + 1)); for (const s of [-1, 1]) q([s * (w - 0.02), floor, 0.05 + r], [s * (o + 0.02), floor, 0.05 + r], [s * (w - 0.02), floor, 0.05 + e], [s * (o + 0.02), floor, 0.05 + e], f(i) * 0.9, f(i + 1) * 0.9); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); const m = new THREE.Mesh(g, dusk); m.renderOrder = 1; return m;
  }
  /** The ribbed metal strip on the floor of a doorway, from z = a to z = b. */
  function sill(add, { w, a, b }) { add(block(-w, w, 0, 0.012, a, b, 0.004), 'sill'); const n = Math.max(2, Math.round((b - a - 0.05) / 0.03)); for (let i = 0; i < n; i++) add(new THREE.CylinderGeometry(0.0034, 0.0034, 2 * w - 0.03, 6).rotateZ(PI / 2).translate(0, 0.012, a + (i + 0.5) * (b - a) / n), 'sill'); }
  const turned = (l, x, y, z, seg = 20) => new THREE.LatheGeometry(l.map(q => new THREE.Vector2(...q)), seg).rotateX(PI / 2).translate(x, y, z), bent = (p, r, n = 18, m = 10) => limb(p, () => r, n, m);
  const screw = (add, x, y, z, r = 0.0055) => { add(turned([[r, 0], [r * 0.7, 0.0024], [0.0001, 0.003]], x, y, z, 10), 'brass'); add(new THREE.BoxGeometry(r * 1.4, 0.0014, 0.0008).rotateZ(0.6 + x * 9 + y * 5).translate(x, y, z + 0.0029), 'dark'); };
  const rose = (add, x, y, z, r) => add(turned([[r, 0], [r, 0.004], [r * 0.86, 0.0075], [r * 0.72, 0.009], [r * 0.55, 0.0115], [0.0001, 0.012]], x, y, z), 'brass');
  /** A bowed pull with collars, standing on two roses. */
  function pull(add, x, y0, y1, z, deep = 0.055) {
    const c = (y0 + y1) / 2, k = deep / 0.07; add(bent([[x, y0, z], [x, y0, z + 0.04 * k], [x, y0 + 0.035, z + 0.062 * k], [x, c, z + deep], [x, y1 - 0.035, z + 0.062 * k], [x, y1, z + 0.04 * k], [x, y1, z]], 0.0115, 30, 12), 'brass');
    for (const y of [y0, y1]) { rose(add, x, y, z, 0.026); add(new THREE.TorusGeometry(0.0135, 0.0038, 6, 14).translate(x, y, z + 0.022), 'brass'); } add(new THREE.CylinderGeometry(0.0142, 0.0142, (y1 - y0) * 0.42, 14, 1, true).translate(x, c, z + deep - 0.0008), 'brass'); for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.0145, 0.0034, 6, 14).rotateX(PI / 2).translate(x, c + s * (y1 - y0) * 0.21, z + deep - 0.001), 'brass');
  }
  /** A lever on a long plate with a keyhole. s: the way the lever points. */
  function lever(add, x, y, z, s) {
    add(sheet(x - 0.025, x + 0.025, y - 0.13, y + 0.055, z + 0.0035, 0.007, 0.002, null, 0.008), 'brass'); rose(add, x, y, z + 0.006, 0.021); add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.042, 12).rotateX(PI / 2).translate(x, y, z + 0.027), 'brass');
    add(bent([[x - s * 0.006, y, z + 0.047], [x + s * 0.03, y + 0.001, z + 0.05], [x + s * 0.08, y - 0.001, z + 0.049], [x + s * 0.112, y - 0.004, z + 0.045], [x + s * 0.124, y - 0.005, z + 0.033]], 0.0086, 14, 10), 'brass'); add(turned([[0.011, 0], [0.01, 0.004], [0.0001, 0.0046]], x, y - 0.085, z + 0.0065, 16), 'brass'); add(new THREE.BoxGeometry(0.0026, 0.0105, 0.001).translate(x, y - 0.085, z + 0.0114), 'dark'); for (const q of [0.044, -0.119]) screw(add, x, y + q, z + 0.0068, 0.0042);
  }
  /** A brushed plate: fine streaks and one broad sheen across it. */
  function kick(add, x0, x1, y0, y1, z) {
    add(sheet(x0, x1, y0, y1, z + 0.0017, 0.0035, 0.001), 'brass'); const n = 12, k = 14, g = new THREE.PlaneGeometry(x1 - x0 - 0.003, y1 - y0 - 0.003, n, k).translate((x0 + x1) / 2, (y0 + y1) / 2, z + 0.0039);
    add(g, 'sheen', c => { const t = new THREE.Color(); return (u, v) => { const j = Math.round(v * k), q = u * 0.8 + v * 0.35; return t.set(c).multiplyScalar((0.93 + 0.1 * Math.abs(Math.sin(j * 12.9898) * 43758.5453 % 1)) * (0.52 + 0.62 * Math.exp(-(((q - 0.36) / 0.17) ** 2)) + 0.3 * Math.exp(-(((q - 0.86) / 0.12) ** 2)) + 0.12 * v)); }; });
    for (const x of [x0 + 0.02, x1 - 0.02]) for (const y of [y0 + 0.018, y1 - 0.018]) screw(add, x, y, z + 0.0036, 0.005);
  }
  /** One half of a pair of glass doors, from x0 to x1; the pulls stand near x = grip. faces: which sides are finished. */
  function glassLeaf(add, { x0, x1, h, z = 0, t = 0.05, stile = 0.08, low = 0.23, high = 0.1, grip, faces = [1, -1], frame = 'bronze', deep = 0.055, y0 = 0.86, y1 = 1.36, gap = 0.004, plate = true }) {
    const a = x0 + stile, b = x1 - stile, y = h - high; add(sheet(x0 + 0.002, x1 - 0.002, gap, h - 0.003, z, t, 0.005, [a, b, low, y]), frame);
    for (const q of faces) { const to = q > 0 ? at(add, 0, 0, z) : at(add, 0, 0, z, PI), u0 = q > 0 ? a : -b, u1 = q > 0 ? b : -a, f = t / 2; to(sheet(u0 - 0.004, u1 + 0.004, low - 0.004, y + 0.004, f - 0.003, 0.014, 0.004, [u0 + 0.008, u1 - 0.008, low + 0.008, y - 0.008]), frame === 'bronze' ? 'bead' : frame); if (plate) kick(to, u0 + 0.012, u1 - 0.012, 0.04, low - 0.035, f); pull(to, q * grip, y0, y1, f, deep); }
  }
  /** A keepers' door: painted steel, pressed panels, a kick plate, a lever, hinges and a closer. It spans -w to w; hinge: -1 or 1, the side it turns on, seen from the front. pane = [x0, x1, y0, y1]. */
  function steelLeaf(add, { w, h, t = 0.045, z = 0, hinge = -1, pane = null, faces = [1, -1], paint = 'paint', sign = false }) {
    add(sheet(-w + 0.006, w - 0.006, 0.012, h - 0.006, z, t, 0.003, pane), paint);
    for (const q of faces) { const to = q > 0 ? at(add, 0, 0, z) : at(add, 0, 0, z, PI), f = t / 2, s = hinge * q, a = -w + 0.085, b = w - 0.085, press = (c, d) => { to(sheet(a, b, c, d, f + 0.001, 0.014, 0.0055, [a + 0.02, b - 0.02, c + 0.02, d - 0.02], 0.012), paint); to(sheet(a + 0.036, b - 0.036, c + 0.036, d - 0.036, f - 0.001, 0.009, 0.0042, null, 0.01), paint); };
      if (pane) { const [p0, p1, c, d] = pane, u0 = q > 0 ? p0 : -p1, u1 = q > 0 ? p1 : -p0; to(sheet(u0 - 0.03, u1 + 0.03, c - 0.03, d + 0.03, f + 0.002, 0.014, 0.005, [u0 - 0.002, u1 + 0.002, c - 0.002, d + 0.002], 0.008), paint); press(0.34, c - 0.12); } else { press(0.34, 0.88); press(1.17, h - 0.16); }
      kick(to, -w + 0.03, w - 0.03, 0.03, 0.25, f); lever(to, -s * (w - 0.055), 1.02, f, s);
      if (q > 0) { for (const y of [0.3, 1.05, h - 0.24]) { for (let i = 0; i < 3; i++) to(new THREE.CylinderGeometry(0.0088, 0.0088, 0.034, 10).translate(s * (w - 0.002), y + (i - 1) * 0.0355, f + 0.004), 'brass'); for (const e of [-1, 1]) to(new THREE.SphereGeometry(0.0078, 10, 6).translate(s * (w - 0.002), y + e * 0.056, f + 0.004), 'brass'); } to(block(Math.min(s * (w - 0.05), s * (w - 0.27)), Math.max(s * (w - 0.05), s * (w - 0.27)), h - 0.105, h - 0.05, f, f + 0.045, 0.007), 'bead'); to(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 12).translate(s * (w - 0.19), h - 0.043, f + 0.025), 'brass'); }
    }
  }
  /** A brass handrail along x from a to b, off (out) from the wall at z = 0, on turned brackets. */
  function rail(add, { a, b, y = 0.88, out = 0.085, r = 0.019, n = 3 }) {
    add(bent([[a, y, 0.004], [a, y, out - 0.03], [a + 0.012, y, out - 0.009], [a + 0.035, y, out], [(a + b) / 2, y, out], [b - 0.035, y, out], [b - 0.012, y, out - 0.009], [b, y, out - 0.03], [b, y, 0.004]], r, 40, 12), 'brass'); for (const x of [a, b]) rose(add, x, y, 0, 0.038);
    for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; add(bent([[x, y - 0.055, 0.004], [x, y - 0.055, out * 0.55], [x, y - 0.045, out * 0.88], [x, y - r * 0.7, out]], 0.0075, 10, 8), 'brass'); add(turned([[0.03, 0], [0.029, 0.005], [0.013, 0.011], [0.0001, 0.012]], x, y - 0.055, 0), 'brass'); add(new THREE.TorusGeometry(r + 0.0016, 0.003, 6, 16).rotateY(PI / 2).translate(x, y, out), 'brass'); }
  }
  return { TONE, skin, mesh, at, block, sheet, casing, plinths, cap, shade, run, sill, pull, lever, kick, glassLeaf, steelLeaf, rail, V };
}
