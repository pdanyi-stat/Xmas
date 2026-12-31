/* ════════════════════════════════════════════════════════════════════
   PAPER TOWEL AND POOP BAG
   What a keeper has on hand for the house turtle's little accidents (Plaulu, 2026-12-31: "for house turtle pees and poos the
   keeper just has paper towels and poop bags, nicely drawn and animated, on-hand").
   Two small things, built the first time they are needed. Each is one mesh whose points are moved by hand every frame
   while it is in use (a few hundred points, for three seconds), so there is no cost while it is put away.
   The towel: a quilted sheet that flutters down from her hand, lies on the puddle, drinks it (a damp patch spreads from
   the middle), wipes twice round, is crumpled into a ball and goes back to her hand.
   The bag: a thin green bag that comes down over the dropping like a hand in a glove, closes round it, turns over with
   the dropping inside, is gathered and knotted, and goes back to her hand.
   Rule 1: neither passes through the floor, the turtle or the dropping. Rule 10: both come from her hand and go back to it.
   ════════════════════════════════════════════════════════════════════ */
export function tidyKit(THREE) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), E = u => { u = cl(u); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ── The towel ── */
  const N = 12, SIDE = 0.27;
  function towel() {
    const g = new THREE.PlaneGeometry(SIDE, SIDE, N, N).rotateX(-Math.PI / 2), pos = g.attributes.position, base = Float32Array.from(pos.array), col = new Float32Array(pos.count * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false;
    const dir = []; for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], a = Math.atan2(z, x) + 0.5 * (hash(i) - 0.5), b = Math.min(Math.PI, Math.hypot(x, z) / (SIDE * 0.5) * 2.5 + 0.3 * (hash(i + 77) - 0.5)); dir.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a), 0.8 + 0.34 * hash(i + 191)]);   /* gathered up by its edges: the middle is the top of the ball */ }
    /** wave: how much it flutters (1 in the air, 0 lying). wet: how far the damp patch has spread. ball: crumpled. press: pushed flat on the floor. */
    function shape({ wave = 0, wet = 0, ball = 0, time = 0 }) {
      for (let i = 0; i < pos.count; i++) {
        let x = base[i * 3], z = base[i * 3 + 2]; const r = Math.hypot(x, z) / (SIDE * 0.5), q = Math.sin(x * 150) * Math.sin(z * 150);
        let y = 0.0012 * q * (1 - 0.7 * wet) + wave * (0.016 * Math.sin(x * 19 + time * 9) + 0.012 * Math.sin(z * 16 - time * 7.3) + 0.028 * r * r);
        if (ball > 0) { const d = dir[i], R = 0.036 * d[3], k = E(ball), fold = Math.sin(k * Math.PI) * 0.02 * Math.sin(x * 40 + z * 31); x = mix(x, d[0] * R, k); y = mix(y, 0.036 + d[1] * R, k) + fold; z = mix(z, d[2] * R, k); }
        pos.setXYZ(i, x, y, z);
        // paper white with a faint quilt; damp from the middle out, a little darker and straw-coloured
        const edge = wet * 1.25 - r + 0.12 * (hash(i + 5) - 0.5), damp = cl(edge * 4) * (0.75 + 0.25 * wet), w = 0.95 + 0.035 * q;
        col[i * 3] = w * mix(1, 0.8, damp); col[i * 3 + 1] = w * mix(1, 0.77, damp); col[i * 3 + 2] = w * mix(0.97, 0.56, damp);
      }
      pos.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    }
    shape({});
    /** u: seconds since it left her hand. to: the middle of the puddle on the floor. r: the puddle's size. hand: where her hand is now. Gives back how hard it drinks just now (0 to 1), and done. */
    function run(u, { to, r, hand, yaw = 0, time = 0 }) {
      const down = E(u / 0.85), lie = E((u - 0.7) / 0.3), wet = E((u - 0.85) / 1.5), w = cl((u - 1.15) / 1.3), ball = cl((u - 2.5) / 0.45), back = E((u - 3.0) / 0.8);
      const ang = w * 7.2, rad = Math.min(0.11, r * 0.6) * Math.sin(Math.PI * w), x = to.x + Math.cos(ang + yaw) * rad, z = to.z + Math.sin(ang + yaw) * rad, y = to.y + 0.004 + 0.05 * E(ball) * (1 - back);
      m.visible = u < 3.8; m.position.set(mix(hand.x, x, down), mix(hand.y, y, down) + 0.14 * Math.sin(Math.PI * down) * (1 - down), mix(hand.z, z, down)); if (back > 0) m.position.lerp(hand, back);
      m.rotation.set(0, yaw + 0.5 * (1 - down) + w * 0.9, 0); m.scale.setScalar(mix(0.45, 1, down) * mix(1, 0.8, back)); shape({ wave: 1 - lie, wet, ball, time });
      return { drink: u > 0.85 && u < 2.5 ? 1 : 0, x, z, done: u >= 3.8, wipe: w > 0 && w < 1 };
    }
    return { m, run, shape, hide: () => { m.visible = false; } };
  }

  /* ── The bag ── rings from its mouth (v = 0) to its closed end (v = 1) */
  const RINGS = 11, SEG = 16;
  function bag() {
    const g = new THREE.BufferGeometry(), n = (RINGS + 1) * (SEG + 1), P = new Float32Array(n * 3), idx = []; for (let j = 0; j < RINGS; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + SEG + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(idx);
    const film = new THREE.MeshStandardMaterial({ color: '#58b06c', roughness: 0.42, metalness: 0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), m = new THREE.Mesh(g, film); m.frustumCulled = false; m.renderOrder = 3;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#4a9a5d', roughness: 0.5 })), ears = [0, 1].map(k => { const e = new THREE.Mesh(new THREE.ConeGeometry(1, 2.4, 7, 1, true), film); e.rotation.z = (k ? -1 : 1) * 2.45; return e; });
    const G = new THREE.Group(); G.add(m, knot, ...ears); G.visible = false;
    /** w, h: half width and height of what it holds. shut: its mouth drawn together. hang: a pear that hangs (after it is turned over) instead of a dome. slack: an empty bag in the hand. */
    function shape({ w, h, shut = 0, hang = 0, slack = 0, crinkle = 0.5, time = 0 }) {
      const R = w * 1.16 + 0.006, H = h * 1.12 + 0.008, neck = E(shut);
      for (let j = 0; j <= RINGS; j++) {
        const v = j / RINGS, dome = Math.pow(Math.cos(v * Math.PI / 2), 0.55), pear = Math.pow(Math.sin(Math.PI * Math.pow(0.12 + 0.88 * v, 0.85)), 0.8) * (v > 0.98 ? 0.35 : 1);
        let r = R * mix(dome, pear * 1.02, hang); let y0 = -h - (0.006 + 0.15 * h) * hang, y = y0 + (H - y0) * Math.sin(v * Math.PI / 2) * mix(1, 0.94, hang);   /* turned over, there is room in it beyond the dropping's flat side */
        const tight = cl(1 - v * 4.2) * neck; r = mix(r, 0.007, tight); y -= tight * 0.03 * neck * (1 - v * 4.2 > 0 ? 1 : 0);          // the mouth drawn in, and pulled out a little into a neck
        r *= 1 - 0.55 * slack * Math.sin(v * Math.PI);                                                                           // empty, it hangs thin
        for (let i = 0; i <= SEG; i++) { const a = i / SEG * Math.PI * 2, c2 = 1 + crinkle * (0.05 * Math.sin(a * 5 + v * 9 + time * 3) + 0.035 * Math.sin(a * 9 - v * 13)) * (0.4 + neck * 0.9 + slack), k = (j * (SEG + 1) + i) * 3; P[k] = Math.cos(a) * r * c2 * (1 - 0.35 * slack * Math.abs(Math.sin(a))); P[k + 1] = y + 0.004 * crinkle * Math.sin(a * 7 + v * 5); P[k + 2] = Math.sin(a) * r * c2; }
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      const s = 0.011 * neck; knot.visible = ears[0].visible = ears[1].visible = neck > 0.5; knot.scale.setScalar(Math.max(1e-4, s)); knot.position.set(0, -h - 0.03 * neck, 0); ears.forEach((e, k) => { e.scale.setScalar(Math.max(1e-4, s * 0.85)); e.position.set((k ? 1 : -1) * 0.014, -h - 0.03 * neck - 0.016, 0); });
    }
    /** u: seconds since it left her hand. to: the middle of the dropping, half way up. w, h: its half width and half height. Gives back: take (now the dropping belongs to the bag), flip (0 to 1), done. */
    function run(u, { to, w, h, hand, floor = -9, yaw = 0, time = 0 }) {
      const down = E(u / 0.85), on = E((u - 0.75) / 0.38), grip = E((u - 1.1) / 0.25), turn = E((u - 1.4) / 0.6), tie = E((u - 2.05) / 0.45), back = E((u - 2.6) / 1.0);
      const lift = 0.07 * Math.sin(Math.PI * Math.min(1, (u - 0.1) / 1.0)) * (1 - on) + (h + 0.075) * (1 - on) + 0.085 * turn;
      G.visible = u < 3.6; G.position.set(mix(hand.x, to.x, down), mix(hand.y, to.y + lift, down), mix(hand.z, to.z, down)); if (back > 0) G.position.lerp(hand, back);
      G.rotation.set(0, yaw, Math.PI * turn); G.scale.setScalar(mix(0.6, 1, down) * mix(1, 0.75, back));
      shape({ w: w * mix(1.12, 1, grip), h, shut: tie, hang: turn, slack: 1 - on, crinkle: 0.5 + 0.5 * grip, time });
      { const th = Math.PI * turn, sn = Math.sin(th), cs = Math.cos(th), sc = G.scale.x; let low = turn > 0 ? -(Math.abs(sn) * w + Math.abs(cs) * h) * 1.05 : 0; for (let k = 0; k < P.length; k += 3) low = Math.min(low, P[k] * sn + P[k + 1] * cs); const need = floor + 0.003 - (G.position.y + low * sc); if (need > 0) G.position.y += need; }   // rule 1: turning over, it rolls on the floor and never dips into it
      return { take: u >= 1.38, done: u >= 3.6, rustle: u >= 1.1 };
    }
    return { G, run, shape, hide: () => { G.visible = false; } };
  }
  return { towel, bag };
}
