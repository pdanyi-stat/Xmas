/* ════════════════════════════════════════════════════════════════════
   ONE BRUSH STROKE ON A SHELL, for every room
   A keeper brushes a tortoise the way a person does: the brush lies flat on the shell, the
   bristles touch it and never sink in, the handle trails back, and the brush goes back and forth
   along the shell. Rooms share this so the strokes look the same everywhere (rule 23).
   How to use, while the animal holds still for its brush:
     const B = shellBrush(THREE);
     const S = B.bake([shellMesh], cx, cz, 0.8);     // once: the shell's top within 0.8 m of (cx, cz), skinned or not
     const r = B.at(S, centre, fwd, side, u, len, off);   // u from -1 to 1 along the stroke
     if (r) { const g = B.settle(S, brushGroup, tipLocal, r); brushGroup.quaternion.copy(g.q); brushGroup.position.copy(g.pos); }
   centre: a world point over the shell; fwd: the animal's flat forward; side: flat, towards her;
   len: half the stroke's length; off: how far to her side of the top.
   tipLocal: the middle of the bristle tips in the brush's own units (the kit's brush: 0, -0.0383, -0.026).
   bake() reads the shell once, so a stroke costs a few look-ups a frame, not a ray against the whole shell:
   fine on an older tablet. B.gap(targets, brushGroup) measures each bristle tip against the shell as it is
   drawn now (a real ray): the rules check uses it.
   ════════════════════════════════════════════════════════════════════ */
export function shellBrush(THREE) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ray = new THREE.Raycaster(), DOWN = V(0, -1, 0), UP = V(0, 1, 0), m = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), o = V(), q = new THREE.Quaternion(), w = V(), v = V(), CELL = 0.04;
  /** The tops of the shell's triangles near (cx, cz), in world space, sorted into small cells. */
  function bake(objs, cx, cz, rad) {
    const T = [], cells = new Map(), key = (i, j) => i * 4099 + j; let ref = null; const M0 = new THREE.Matrix4(), D = new THREE.Matrix4(), Di = new THREE.Matrix4(), qp = V();
    for (const root of objs) root?.traverse(mesh => { if (!mesh.isMesh || !mesh.visible || !mesh.geometry) return; mesh.updateMatrixWorld(true); if (mesh.isSkinnedMesh) mesh.skeleton.update(); if (!ref) { ref = mesh.isSkinnedMesh && mesh.skeleton.bones.length === 1 ? mesh.skeleton.bones[0] : mesh; M0.copy(ref.matrixWorld).invert(); } const g = mesh.geometry, P = g.attributes.position, I = g.index, n = P.count, W = new Float32Array(n * 3); for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
      const tris = I ? I.count / 3 : n / 3; for (let t = 0; t < tris; t++) { const a = I ? I.getX(t * 3) : t * 3, b = I ? I.getX(t * 3 + 1) : t * 3 + 1, c = I ? I.getX(t * 3 + 2) : t * 3 + 2, ax = W[a * 3], az = W[a * 3 + 2], bx = W[b * 3], bz = W[b * 3 + 2], qx = W[c * 3], qz = W[c * 3 + 2], x0 = Math.min(ax, bx, qx), x1 = Math.max(ax, bx, qx), z0 = Math.min(az, bz, qz), z1 = Math.max(az, bz, qz); if (x1 < cx - rad || x0 > cx + rad || z1 < cz - rad || z0 > cz + rad) continue; const id = T.length; T.push([ax, W[a * 3 + 1], az, bx, W[b * 3 + 1], bz, qx, W[c * 3 + 1], qz]); for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(id); } } });
    /** The shell moves as one piece (a rigid shell, or one bone): follow it as it breathes or shifts, without reading it again. */
    let y0 = 0; function sync() { if (!ref) return; ref.updateWorldMatrix(true, false); D.multiplyMatrices(ref.matrixWorld, M0); Di.copy(D).invert(); y0 = ref.getWorldPosition(qp).y; }
    sync();
    function surface(x, z) { qp.set(x, y0, z).applyMatrix4(Di); const p = flat(qp.x, qp.z); return p ? p.applyMatrix4(D) : null; }
    /** The highest point of the shell straight under (x, z), as it was read, or null. */
    function flat(x, z) { const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return null; let best = -1e9; for (const id of l) { const [ax, ay, az, bx, by, bz, qx, qy, qz] = T[id], d = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz); if (Math.abs(d) < 1e-12) continue; const l1 = ((bz - qz) * (x - qx) + (qx - bx) * (z - qz)) / d, l2 = ((qz - az) * (x - qx) + (ax - qx) * (z - qz)) / d, l3 = 1 - l1 - l2; if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue; const y = l1 * ay + l2 * by + l3 * qy; if (y > best) best = y; } return best > -1e8 ? V(x, best, z) : null; }
    return { surface, sync, n: T.length };
  }
  /** The point where the bristles touch at u, with the shell's outward normal n and the stroke's way t (along the surface). */
  function at(S, c, f, s, u, len, off) {
    const x = c.x + f.x * u * len + s.x * off, z = c.z + f.z * u * len + s.z * off, p = S.surface(x, z); if (!p) return null;
    const e = 0.06, a0 = S.surface(x - f.x * e, z - f.z * e) || p, a1 = S.surface(x + f.x * e, z + f.z * e) || p, b0 = S.surface(x - s.x * e, z - s.z * e) || p, b1 = S.surface(x + s.x * e, z + s.z * e) || p;   // wide differences: the shell's own shape, not every groove between its plates
    const t = a1.clone().sub(a0), n = V().crossVectors(t, b1.clone().sub(b0)); if (t.lengthSq() < 1e-6 || n.lengthSq() < 1e-8) return { p, n: UP.clone(), t: V(f.x, 0, f.z).normalize() }; t.normalize(); if (n.y < 0) n.negate(); n.normalize(); t.addScaledVector(n, -t.dot(n)).normalize(); return { p, n, t };
  }
  /** The pose that lays the brush flat at p: bristles along -n, the head leading along t. */
  function target(G, tip, p, n, t, lift = 0.0015) { Y.copy(n); Z.copy(t).negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); q.setFromRotationMatrix(m); const pos = V().copy(p).addScaledVector(n, lift).sub(w.copy(tip).multiplyScalar(G.scale.x).applyQuaternion(q)); return { q: q.clone(), pos }; }
  /** The kit brush's bristle tips: the middle and the four corners (front left, front right, back left, back right). */
  const TIPS = [V(0, -0.0386, -0.026), V(-0.027, -0.0386, -0.078), V(0.027, -0.0386, -0.078), V(-0.027, -0.0386, 0.026), V(0.027, -0.0386, 0.026)], tw = TIPS.map(() => V());
  const tipsAt = (g, s) => TIPS.map((l, i) => tw[i].copy(l).multiplyScalar(s).applyQuaternion(g.q).add(g.pos));
  /** The brush in the plane of the shell under its four corners, then lowered or lifted so the lowest bristle tip just touches: none goes in, none floats. */
  function settle(S, G, tip, r) {
    let g = target(G, tip, r.p, r.n, r.t), n = r.n; const s = G.scale.x;
    for (let k = 0; k < 2; k++) { const C = tipsAt(g, s).slice(1).map(p => S.surface(p.x, p.z)); if (C.some(p => !p)) break; const n2 = V().crossVectors(V().subVectors(C[3], C[0]), V().subVectors(C[2], C[1])); if (n2.y < 0) n2.negate(); if (n2.lengthSq() < 1e-10) break; n = n2.normalize(); const t = V().addVectors(C[0], C[1]).sub(C[2]).sub(C[3]); t.addScaledVector(n, -t.dot(n)).normalize(); g = target(G, tip, V().addVectors(C[0], C[1]).add(C[2]).add(C[3]).multiplyScalar(0.25), n, t); }
    let low = 1e9; for (const p of tipsAt(g, s)) { const h = S.surface(p.x, p.z); if (h) low = Math.min(low, p.y - h.y); } if (low < 1e8) g.pos.addScaledVector(n, (0.0012 - low) / Math.max(0.3, n.y)); return g;
  }
  function pose(G, tip, p, n, t, lift) { const g = target(G, tip, p, n, t, lift); G.quaternion.copy(g.q); G.position.copy(g.pos); return g; }
  /** For each bristle tip: its height over the shell as drawn right now (a real ray), in metres. */
  function gap(targets, G, tips = TIPS) { G.updateMatrixWorld(true); for (const s of targets) s?.traverse?.(k => { if (k.isSkinnedMesh) { k.skeleton.update(); k.computeBoundingSphere(); } }); return tips.map(l => { const t = V().copy(l).applyMatrix4(G.matrixWorld); ray.set(o.set(t.x, t.y + 0.5, t.z), DOWN); ray.far = 3; const h = ray.intersectObjects(targets, true)[0]; return h ? t.y - h.point.y : null; }); }
  return { bake, at, target, settle, pose, gap, TIPS };
}
