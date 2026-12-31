// The house turtle's bedtime things: a cozy wrap with moons and stars that lies over the shell like
// pajamas, the same wrap folded on the exam table, and the gold rings that glow over the log in
// the evening. Shapes only; when what happens is told in keepers-story.js.
/** turtle: the clinic's turtle (clinic-turtle.js). Sizes in the turtle's own measure, centimetres. */
export function bedKit(THREE, turtle) {
  const { a, b, h } = turtle.size, at = turtle.shellAt, V = (x, y, z) => new THREE.Vector3(x, y, z), { lerp, smoothstep: S } = THREE.MathUtils, TAU = Math.PI * 2;
  /* How far down the shell the hem lies: scooped out over the neck, a little over the tail, in soft scallops. */
  const hem = t => { const c = Math.cos(t * TAU); return 0.83 - 0.3 * S(c, 0.45, 1) - 0.07 * S(-c, 0.8, 1) + 0.035 * Math.abs(Math.sin(t * TAU * 9)); };
  const NV = 18, NT = 90, n = (NV + 1) * (NT + 1), lie = [], up = [], flat = [], uv = new Float32Array(n * 2), pos = new Float32Array(n * 3), e = 0.004, HIGH = h + 3.4;
  for (let i = 0; i <= NV; i++) for (let j = 0; j <= NT; j++) {
    const t = j / NT, w = i / NV, v = Math.max(0.0005, w * hem(t)), p = at(v, t), du = at(Math.min(1, v + e), t).sub(at(Math.max(0, v - e), t)), dt = at(v, t + e).sub(at(v, t - e)), nn = du.cross(dt).normalize(); if (nn.y < 0) nn.negate(); if (v < 0.03) nn.set(0, 1, 0);
    const frill = 0.1 * S(w, 0.72, 1) * (0.5 + 0.5 * Math.cos(t * TAU * 18)), q = p.clone().addScaledVector(nn, 0.2 + frill); lie.push(q); up.push(w);
    flat.push(V(q.x * 1.12, HIGH + 0.12 * Math.sin(q.x * 0.9) * Math.cos(q.z * 0.7), q.z * 1.12)); uv[(i * (NT + 1) + j) * 2] = 0.5 + q.x / (b * 2.5); uv[(i * (NT + 1) + j) * 2 + 1] = 0.5 + q.z / (a * 2.5);
  }
  const idx = []; for (let i = 0; i < NV; i++) for (let j = 0; j < NT; j++) { const p = i * (NT + 1) + j, q = p + NT + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const paint = (() => {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), X = x => (0.5 + x / (b * 2.5)) * N, Z = z => (0.5 + z / (a * 2.5)) * N; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#9fb2ea'; g.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(70,90,170,.07)'; g.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 3, 1); }
    const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const A = i / 10 * TAU - Math.PI / 2, R = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(A) * R, y + Math.sin(A) * R); } g.closePath(); g.fill(); }, moon = (x, y, r, turn) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#9fb2ea'; g.beginPath(); g.arc(r * 0.42, -r * 0.12, r * 0.82, 0, TAU); g.fill(); g.restore(); };
    const spots = []; for (let i = 0; i < 400 && spots.length < 34; i++) { const x = 14 + rnd() * (N - 28), y = 14 + rnd() * (N - 28); if (spots.every(q => Math.hypot(q[0] - x, q[1] - y) > 30)) spots.push([x, y]); }
    spots.forEach(([x, y], i) => { if (i % 3 === 0) moon(x, y, 9.5, rnd() * 1.2 - 0.9); else star(x, y, i % 3 === 1 ? 7.5 : 5, i % 3 === 1 ? '#ffe28a' : '#fff3c4'); }); for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(rnd() * N, rnd() * N, 1.1, 0, TAU); g.fill(); }
    /* The hem: a cream band all along the edge, with one row of rosy stitches. */
    const edge = k => { g.beginPath(); for (let j = 0; j <= NT; j++) { const q = lie[NV * (NT + 1) + j], m = lie[(NV - 4) * (NT + 1) + j], x = lerp(q.x, m.x, k), z = lerp(q.z, m.z, k); j ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)); } g.closePath(); };
    g.lineJoin = 'round'; g.strokeStyle = '#fff4de'; g.lineWidth = 15; edge(0); g.stroke(); g.strokeStyle = '#f2a3b6'; g.lineWidth = 1.6; g.setLineDash([4, 4]); edge(0.62); g.stroke(); g.setLineDash([]);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  })();
  const cloth = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.96, metalness: 0, side: THREE.DoubleSide }), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const wrap = new THREE.Mesh(geo, cloth); wrap.castShadow = true; wrap.visible = false; wrap.frustumCulled = false; wrap.userData.own = true; turtle.body.add(wrap);
  const state = { k: -1, open: -1 };
  /** k: 0 the wrap floats flat above the shell, 1 it lies tucked round it. open: 0 still folded small, 1 spread out. The middle comes down first, the hem last, so no part ever goes through the shell. */
  function set(k, open = 1) {
    if (k === state.k && open === state.open) return; state.k = k; state.open = open; const wide = lerp(0.42, 1, open);
    for (let i = 0; i < n; i++) { const w = up[i], l = S(k, 0.02 * w, 0.4 + 0.6 * w), f = flat[i], q = lie[i], s = lerp(wide, 1, l); pos[i * 3] = lerp(f.x, q.x, l) * s; pos[i * 3 + 1] = lerp(f.y + (1 - open) * 0.5 * (1 - w), q.y, l * l * (3 - 2 * l)); pos[i * 3 + 2] = lerp(f.z, q.z, l) * s; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); const N = geo.attributes.normal; for (let i = 0; i <= NV; i++) { const p = i * (NT + 1), q = p + NT, x = N.getX(p) + N.getX(q), y = N.getY(p) + N.getY(q), z = N.getZ(p) + N.getZ(q), l = Math.hypot(x, y, z) || 1; N.setXYZ(p, x / l, y / l, z / l); N.setXYZ(q, x / l, y / l, z / l); } N.needsUpdate = true;
  }
  set(1);
  /* The same wrap folded: three soft layers, the hem showing along one side. In metres. */
  const pile = new THREE.Group(); {
    const sh = (w, d, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d); return s; };
    const layer = (w, d, y, t, m, turn) => { const g = new THREE.ExtrudeGeometry(sh(w, d, 0.9), { depth: t, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.16, bevelSegments: 3, curveSegments: 6 }).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / 14 + turn, 0.5 + p.getZ(i) / 14 + turn * 0.6); const q = new THREE.Mesh(g, m); q.position.y = y; q.castShadow = true; pile.add(q); };
    const cream = new THREE.MeshStandardMaterial({ color: '#fff4de', roughness: 0.96 }), plain = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.96 });
    layer(4.4, 3.3, 0.16, 0.5, plain, 0); layer(4.3, 3.2, 0.98, 0.5, plain, 0.21); layer(4.35, 3.25, 1.8, 0.5, plain, 0.43); layer(4.5, 0.42, 0.2, 2.05, cream, 0); pile.children[3].position.z = 3.1;
    pile.scale.setScalar(0.01); pile.userData.high = 0.0265;
  }
  /* Gold rings, as over the baby's bed in the hall: they call out the log in the evening. */
  const ringT = (() => { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), gr = g.createRadialGradient(N / 2, N / 2, N * 0.3, N / 2, N / 2, N * 0.5); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, N, N); return new THREE.CanvasTexture(cv); })();
  const rings = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringT, color: new THREE.Color(1, 0.66, 0.28), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); s.visible = false; s.renderOrder = 5; return s; });
  /** The rings at p (a Vector3), k from 0 (none) to 1. */
  function glow(p, clock, k) { rings.forEach((s, i) => { const u = (clock * 0.45 + i * 0.29) % 1; s.visible = k > 0.01; s.position.copy(p); s.scale.setScalar(0.2 + 0.36 * u); s.material.opacity = k * 0.9 * (1 - u) * Math.min(1, u * 6); }); }
  return { wrap, pile, rings, set, glow, hem, HIGH };
}
