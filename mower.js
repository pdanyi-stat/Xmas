/* The riding mower that spreads the grass pile (Plaulu 2026-12-31 18:41Z: "What if a riding mower splays it out over the broader lawn? Riding could
   have a tinted cab on it, hence no people rule upheld, and then it'd spray a chunky but chopped brown and cream haze over the lawn in a pattern you'd
   expect from a mower?"; 19:00Z: "the animation and graphics need to be much better. And it should leave more of a sprayed haze of brown-ish materials
   as it mows. W sounds, fun but accurate.").

   A front-deck mower with a dark cab: nobody is seen and no hands are drawn. Its deck is out in front, so the pile is chopped before a wheel reaches it.
   It comes round the west wing of the building, drives along the plaza's curb, lowers its deck, mows once round the edge and then up and down the lawn
   in stripes, throwing the chopped pile out of the chute on its right. Then it lifts the deck and drives back the way it came.

   Nothing is fetched or built until a mow starts or a recent one has to be shown, and the machine is taken apart again when it has left.
   What is saved: one row in CARE.f.can, [time, 'mow', pieces mown so far, 1, pieces mown before this mow]. The biggest one counts, so it only grows.
   mower(k) -> { step(dt), start(force), finish(), due(), S, route, box } */
export function mower(k) {
  const { THREE, scene, camera, player, GRASS } = k, V = (x, y, z) => new THREE.Vector3(x, y, z);
  /* The lawn: its top, the first lane along the curb, the far lane, the lap's half width, the width of a stripe, the stripes inside the lap */
  const LY = -0.03, ZN = 30.15, ZF = 35.6, W = 1.1, NS = 8, XP = (NS + 1) * W / 2, RC = 0.9, TURN = 1.2, WEST = -21.6, AWAY = 6, SAFE = 28, START = 2.4, RG = 4, AG = 0.6;   /* the first bend begins wide (RG, for AG of a turn): the tail swings out toward the curb when the front turns away from it */
  /* The machine, from its front axle: deck front, tail, half widths (left is the door side, right has the chute) */
  const BODY = { front: 1.42, back: -1.74, left: -0.78, right: 1.07, base: 1.3, /* its outline near the ground: deck, chute, wheels, tub, hood, bumper */ low: [[1.56, -0.62], [1.56, 0.62], [1.44, -0.89], [1.44, 0.89], [1.12, 1.07], [0.66, 1.07], [0.32, 0.89], [0.32, -0.89], [0.3, 0.78], [0.3, -0.78], [-0.3, 0.78], [-0.3, -0.78], [-0.82, 0.57], [-0.82, -0.57], [-1.1, 0.51], [-1.1, -0.51], [-1.5, 0.51], [-1.5, -0.51], [-1.74, 0.47], [-1.74, -0.47]] }, DECK = { x0: 0.33, x1: 1.42, half: 0.87, cx: 0.875 }, CHUTE = { x: 0.875, z: 1.0, y: 0.13 };
  const FIELD = { x0: -7, x1: 7, z0: 29.05, z1: 37.7 }, DAY = 864e5, SHOW = 10 * DAY;
  const S = { phase: '', t: 0, i: 0, left: -1, cut: 0, done: 0, built: false, rest: null, x: 0, z: 0, a: 0, v: 0, blades: false, ticks: 0 };
  const rng = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; return () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const rows = () => (k.CARE.f.can || []).filter(q => q[1] === 'mow').sort((a, b) => b[2] - a[2]), total = () => { const g = (k.CARE.f.can || []).filter(q => q[1] === 'grass').sort((a, b) => b[2] - a[2])[0]; return g ? g[2] : (k.CARE.f.can || []).filter(q => q[1] === 'empty').length * 6; };
  /** Height of the ground under a point: the paved path west of the building lies 3 cm above the lawn. */
  const ground = (x, z) => LY + 0.03 * ease(x, -22.9, -22.5) * (1 - ease(x, -19.1, -18.9)) * (1 - ease(z, 14.6, 15.0));

  /* ── The way it drives ── a list of points 5 cm apart: place, heading (0 = east, a quarter turn = away from the plaza), bend, what it is doing there */
  function route() {
    const P = [], STEP = 0.05, marks = {}; let x = WEST, z = AWAY, a = Math.PI / 2;
    let stripe = 0; const put = (m, c) => P.push({ x, z, a, m, c, s: c ? 0 : stripe, v: 0, t: 0 }), fwd = (d, m) => { const n = Math.max(1, Math.ceil(d / STEP)), s = d / n; for (let i = 0; i < n; i++) { x += Math.cos(a) * s; z += Math.sin(a) * s; put(m, 0); } };
    const turn = (ang, r, m) => { const n = Math.ceil(Math.abs(ang) * r / STEP), da = ang / n, s = Math.abs(ang) * r / n; for (let i = 0; i < n; i++) { a += da / 2; x += Math.cos(a) * s; z += Math.sin(a) * s; a += da / 2; put(m, Math.sign(ang) / r); } };
    put('in', 0); fwd(ZN - 1.6 - AWAY, 'in'); turn(-Math.PI / 2, 1.6, 'in'); fwd(-XP - 1.6 - (WEST + 1.6), 'in'); marks.lower = P.length - 1;
    /* once round the edge, the chute throwing inward */ fwd(1.6 + 2 * XP - RG * Math.sin(AG) - RC * (1 - Math.sin(AG)), 'cut'); turn(AG, RG, 'cut'); turn(Math.PI / 2 - AG, RC, 'cut'); fwd(ZF - RC - z, 'cut'); turn(Math.PI / 2, RC, 'cut'); fwd(2 * XP - 2 * RC, 'cut'); turn(Math.PI / 2, RC, 'cut'); fwd(ZF - RC - (ZN + TURN), 'cut');
    /* then up and down in stripes */ for (let i = 1; i <= NS; i++) { turn(i % 2 ? Math.PI : -Math.PI, W / 2, 'cut'); stripe = i; fwd(ZF - ZN - 2 * TURN, 'cut'); stripe = 0; } marks.lift = P.length - 1;
    /* and home again, a little further from the curb because the chute is on that side now */ turn(-Math.PI / 2, W / 2, 'out'); fwd(x - (WEST + 1.6), 'out'); turn(Math.PI / 2, 1.6, 'out'); fwd(z - AWAY, 'out');
    /* how fast: quick on the way, steady while mowing, slow in the bends; it stands still while the deck goes down and up */
    const top = p => Math.min(p.m === 'cut' ? 3.4 : 7, p.c ? Math.sqrt((p.m === 'cut' ? 4.4 : 3) / Math.abs(p.c)) : 99); P.forEach(p => { p.v = top(p); }); P[0].v = 0.3; P[marks.lower].v = 0; P[marks.lift].v = 0;
    for (let i = 1; i < P.length; i++) P[i].v = Math.min(P[i].v, Math.sqrt(P[i - 1].v ** 2 + 2 * 3.4 * STEP)); for (let i = P.length - 2; i >= 0; i--) P[i].v = Math.min(P[i].v, Math.sqrt(P[i + 1].v ** 2 + 2 * 4 * STEP));
    let t = 0; for (let i = 1; i < P.length; i++) { t += STEP / Math.max(0.12, (P[i].v + P[i - 1].v) / 2); if (i === 1) t += START; if (i - 1 === marks.lower) t += 1.9; if (i - 1 === marks.lift) t += 1.9; P[i].t = t; }
    return { P, marks, time: t, STEP, lapEnd: P.findIndex(p => p.s === 1) - 40 };
  }
  const R = route();
  /** The four corners of the machine on the ground at one point of the way, for the checks. */
  const box = p => BODY.low.map(([f, r]) => [p.x + Math.cos(p.a) * f - Math.sin(p.a) * r, p.z + Math.sin(p.a) * f + Math.cos(p.a) * r]);

  /* ── What the mow leaves behind ── worked out from the saved row alone, so the lawn looks the same after a reload and on another device */
  /** The loads this mow chops: lobe k of the pile lies at grassSpot(k); from, to = pieces mown before and after. */
  function lobes(from, to) { const C = GRASS.C, L = []; for (let i = Math.floor(from / C); i * C < to; i++) { const n = Math.min(to, (i + 1) * C) - Math.max(from, i * C), p = k.grassSpot(i); if (n > 0 && L.length < 400) L.push({ x: p.x, z: p.z, r: 0.2 + 0.03 * n, n }); } return L; }
  /** How much chopped pile the deck carries at every point of the way (0 to 1), and where each chunk it throws out comes down. */
  function plan(from, to, N) {
    const L = lobes(from, to), P = R.P, load = new Float32Array(P.length), on = i => i > R.marks.lower && i <= R.marks.lift; let q = 0, top = 1e-6;
    for (let i = 0; i < P.length; i++) { if (on(i)) { const p = P[i], cx = p.x + Math.cos(p.a) * DECK.cx, cz = p.z + Math.sin(p.a) * DECK.cx; for (const b of L) { const d = Math.hypot(cx - b.x, cz - b.z) / (b.r + 0.6); if (d < 1) q += b.n * (1 - d * d) * R.STEP; } q *= Math.exp(-R.STEP / 16); } load[i] = q; top = Math.max(top, q); }
    for (let i = 0; i < P.length; i++) load[i] = Math.pow(load[i] / top, 0.45);
    /* chunks: more where the deck is full, a few clippings everywhere */ const dens = new Float32Array(P.length); let sum = 0; for (let i = 0; i < P.length; i++) { if (on(i)) sum += 0.22 + load[i]; dens[i] = sum; }
    const r = rng(to * 7 + 3), bits = []; let j = 0; for (let n = 0; n < N; n++) { const want = (n + r()) / N * sum; while (j < P.length - 1 && dens[j] < want) j++; const p = P[j], f = load[j], wide = r() < 0.34; let x, z, d, tries = 0;
      do { d = (wide ? 0.5 + 3.2 * Math.pow(r(), 1.4) : W - CHUTE.z + 0.2 + (r() + r() + r() - 1.5) * 0.42) * (tries > 3 ? 0.45 : 1); const along = (r() - 0.5) * 1.1 - 0.25 * d; x = p.x + Math.cos(p.a) * (CHUTE.x + along) - Math.sin(p.a) * (CHUTE.z + d); z = p.z + Math.sin(p.a) * (CHUTE.x + along) + Math.cos(p.a) * (CHUTE.z + d); } while (++tries < 8 && (x < FIELD.x0 + 0.1 || x > FIELD.x1 - 0.1 || z < FIELD.z0 + 0.12 || z > FIELD.z1 - 0.1));
      x = clamp(x, FIELD.x0 + 0.1, FIELD.x1 - 0.1); z = clamp(z, FIELD.z0 + 0.12, FIELD.z1 - 0.1); const w = r(), tone = w < 0.16 + 0.5 * (1 - f) * 0.5 ? 2 : w < 0.7 ? 0 : 1;   /* 0 brown, 1 cream, 2 clipping */
      bits.push({ i: j, x, z, d, tone, s: (tone === 2 ? 0.011 : 0.014) + 0.03 * r() * r(), yaw: r() * 6.28, tilt: (r() - 0.5) * 0.7, fl: 0.34 + 0.11 * d + 0.1 * r(), up: 0.22 + 0.13 * d + 0.25 * r(), spin: 5 + 9 * r(), t0: -1 }); }
    return { L, load, bits, from, to };
  }

  /* ── The lawn's picture: mowing stripes, and the brown and cream haze ── */
  const LAWN = { cv: null, stripe: null, haze: null, tex: null, mesh: null, at: 0, dirty: false, n: 0 }, CW = 384, CH = 256;
  const px = x => (x - FIELD.x0) / (FIELD.x1 - FIELD.x0) * CW, pz = z => (z - FIELD.z0) / (FIELD.z1 - FIELD.z0) * CH;
  function lawnMake() {
    if (LAWN.mesh) return; const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; }; LAWN.cv = mk(); LAWN.stripe = mk(); LAWN.haze = mk();
    const t = LAWN.tex = new THREE.CanvasTexture(LAWN.cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const g = new THREE.PlaneGeometry(FIELD.x1 - FIELD.x0, FIELD.z1 - FIELD.z0).rotateX(-Math.PI / 2); g.userData.far = null;
    const m = LAWN.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.position.set((FIELD.x0 + FIELD.x1) / 2, LY + 0.004, (FIELD.z0 + FIELD.z1) / 2); m.renderOrder = 1; m.receiveShadow = true; m.raycast = () => {}; scene.add(m);
  }
  function lawnClear() { for (const c of [LAWN.cv, LAWN.stripe, LAWN.haze]) c.getContext('2d').clearRect(0, 0, CW, CH); LAWN.at = R.marks.lower; LAWN.n = 0; LAWN.dirty = true; }
  /** Paint what the mower did between two points of its way: the strip it cut (grass bent away from the plaza looks light, bent toward it dark), and what it threw. */
  function lawnPaint(to, Q) {
    const P = R.P, end = Math.min(to, R.marks.lift); if (end <= LAWN.at) return; const c = LAWN.stripe.getContext('2d'), h = LAWN.haze.getContext('2d'), sx = CW / (FIELD.x1 - FIELD.x0), sz = CH / (FIELD.z1 - FIELD.z0);
    const Z0 = ZN + DECK.half, Z1 = ZF - DECK.half; for (let i = LAWN.at + 1; i <= end; i += 4) { const p = P[Math.min(end, i + 3)], q = P[Math.max(R.marks.lower, i - 6)], tone = 0.5 + 0.5 * Math.sin(p.a), v = Math.round(58 + 180 * tone);   /* tone 1: driving away from her */
      c.fillStyle = c.strokeStyle = `rgb(${v},${Math.round(v * 1.06)},${Math.round(v * 0.6)})`; if (p.s) { const a = Math.sin(p.a) > 0 ? Z0 : Math.max(Z0, p.z - DECK.x1), b = Math.sin(p.a) > 0 ? Math.min(Z1, p.z + DECK.x1) : Z1; c.fillRect(px(p.x - W / 2), pz(a), (W + 0.02) * sx, (b - a) * sz); continue; } if (p.c && i > R.lapEnd) continue;
      c.lineWidth = 2 * DECK.half * sx * 0.98; c.lineCap = 'butt'; c.beginPath(); c.moveTo(px(q.x + Math.cos(q.a) * DECK.cx), pz(q.z + Math.sin(q.a) * DECK.cx)); c.lineTo(px(p.x + Math.cos(p.a) * DECK.cx), pz(p.z + Math.sin(p.a) * DECK.cx)); c.stroke(); }
    for (let i = LAWN.at + 1; i <= end; i++) { if (i % 2) continue; const p = P[i], f = Q.load[i], r = rng(i * 13 + 5);   /* the haze: soft brown drifts on the chute side, with cream and dark flecks in them */
      for (let n = 0; n < 3; n++) { const row = n < 2, d = row ? W - CHUTE.z + 0.2 + (r() + r() - 1) * 0.45 : 0.5 + 3.1 * Math.pow(r(), 1.3), al = (r() - 0.5) * 0.9 - 0.2 * d, x = p.x + Math.cos(p.a) * (CHUTE.x + al) - Math.sin(p.a) * (CHUTE.z + d), z = p.z + Math.sin(p.a) * (CHUTE.x + al) + Math.cos(p.a) * (CHUTE.z + d); if (z < FIELD.z0 + 0.3 || z > FIELD.z1 - 0.3 || x < FIELD.x0 + 0.3 || x > FIELD.x1 - 0.3) continue;
        const rad = (row ? 0.2 + 0.22 * r() : 0.3 + 0.45 * r()) * sx, g = h.createRadialGradient(px(x), pz(z), 0, px(x), pz(z), rad), a = row ? 0.1 + 0.26 * f : (0.035 + 0.1 * f) * (1 - 0.25 * d / 3.6), br = r() < 0.3 ? '150,118,78' : '104,72,42'; g.addColorStop(0, `rgba(${br},${a.toFixed(3)})`); g.addColorStop(1, `rgba(${br},0)`); h.fillStyle = g; h.fillRect(px(x) - rad, pz(z) - rad, 2 * rad, 2 * rad);
        const fl = 1 + Math.round(4 * f + r()); for (let e = 0; e < fl; e++) { const w = r(); h.fillStyle = w < 0.5 ? `rgba(74,48,26,${0.5 + 0.3 * f})` : w < 0.85 ? `rgba(232,220,190,${0.45 + 0.3 * f})` : 'rgba(150,160,90,0.5)'; h.fillRect(px(x) + (r() - 0.5) * 2.4 * rad, pz(z) + (r() - 0.5) * 2.4 * rad, 1, 1); } } }
    LAWN.at = end; LAWN.dirty = true;
  }
  /** The stripes and the haze go onto the one picture the lawn wears. age: 0 fresh; the haze has soaked in after 5 days, the stripes have grown out after 10. */
  function lawnShow(age = 0) { const c = LAWN.cv.getContext('2d'); c.clearRect(0, 0, CW, CH); c.globalAlpha = 0.24 * clamp(1 - age / SHOW); c.drawImage(LAWN.stripe, 0, 0); c.globalAlpha = clamp(1 - age / (5 * DAY)); c.drawImage(LAWN.haze, 0, 0); c.globalAlpha = 1; LAWN.tex.needsUpdate = true; LAWN.dirty = false; }

  /* ── The chunks: small chopped bits, each flies out of the chute once and then lies on the grass ── */
  const BITS = { mesh: null, list: [], next: 0, air: [], N: k.lite ? 1000 : 1600 }, TONES = [['#5a3a1e', '#6d4827', '#4a2f17', '#7a5530'], ['#e9dcc0', '#d9caa6', '#f1e8d2'], ['#8c9a4e', '#a3ab62']];
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = V(0, 0, 0), S3 = V(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function bitsMake() {
    if (BITS.mesh) return; const g = new THREE.OctahedronGeometry(1, 0); g.userData.far = null; const m = BITS.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), BITS.N);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.raycast = () => {}; m.count = 0; scene.add(m);
  }
  function bitsSet(list) { const m = BITS.mesh, c = new THREE.Color(); BITS.list = list; BITS.next = 0; BITS.air.length = 0; m.count = list.length; list.forEach((b, i) => { m.setMatrixAt(i, ZERO); const T = TONES[b.tone]; m.setColorAt(i, c.set(T[i % T.length])); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  const bitLie = (b, i) => { M4.compose(P3.set(b.x, LY + b.s * 0.32, b.z), Q4.setFromEuler(E3.set(b.tilt, b.yaw, b.tilt * 0.6)), S3.set(b.s, b.s * 0.5, b.s * 0.8)); BITS.mesh.setMatrixAt(i, M4); };
  /** Every chunk whose turn has come leaves the chute; those in the air fly on. now: seconds since the mow began. */
  function bitsFly(to, now, o) {
    const L = BITS.list; while (BITS.next < L.length && L[BITS.next].i <= to) { const b = L[BITS.next]; b.t0 = now; b.ox = o.x; b.oy = o.y; b.oz = o.z; BITS.air.push(BITS.next++); } if (!BITS.air.length) return;
    for (let n = BITS.air.length - 1; n >= 0; n--) { const i = BITS.air[n], b = L[i], u = (now - b.t0) / b.fl; if (u >= 1) { bitLie(b, i); BITS.air.splice(n, 1); continue; }
      M4.compose(P3.set(b.ox + (b.x - b.ox) * u, b.oy + (LY + b.s * 0.32 - b.oy) * u + 4 * b.up * u * (1 - u), b.oz + (b.z - b.oz) * u), Q4.setFromEuler(E3.set(u * b.spin, b.yaw + u * b.spin * 0.7, b.tilt)), S3.set(b.s, b.s * 0.5, b.s * 0.8)); BITS.mesh.setMatrixAt(i, M4); }
    BITS.mesh.instanceMatrix.needsUpdate = true;
  }

  /* ── The brown cloud at the chute: soft puffs that drift out, grow and thin ── */
  const DUST = { pts: null, n: 60, at: 0, life: null, vel: null };
  function dustMake() {
    if (DUST.pts) return; const n = DUST.n, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(n), 1));
    for (const a of Object.values(g.attributes)) a.setUsage(THREE.DynamicDrawUsage); DUST.life = new Float32Array(n).fill(9); DUST.vel = new Float32Array(n * 4);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 600 }, uLight: { value: 1 } },
      vertexShader: 'attribute float aS; attribute float aA; attribute float aT; varying float vA; varying float vT; uniform float uPx; void main() { vA = aA; vT = aT; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(220.0, aS * uPx / max(0.2, -mv.z)); }',
      fragmentShader: 'varying float vA; varying float vT; uniform float uLight; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.15, d) * vA; if (a < 0.004) discard; vec3 c = mix(vec3(0.13, 0.075, 0.035), vec3(0.50, 0.40, 0.25), vT) * uLight; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}' });
    const p = DUST.pts = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; p.raycast = () => {}; scene.add(p);
  }
  function dustPuff(o, side, back, f, r) { const g = DUST.pts.geometry, i = DUST.at = (DUST.at + 1) % DUST.n, v = 1.1 + 1.6 * r(), u = 0.5 + 0.9 * r(); g.attributes.position.setXYZ(i, o.x + side.x * 0.15, o.y + 0.05, o.z + side.z * 0.15); DUST.vel[i * 4] = side.x * v + back.x * (0.5 + r()); DUST.vel[i * 4 + 1] = u; DUST.vel[i * 4 + 2] = side.z * v + back.z * (0.5 + r()); DUST.vel[i * 4 + 3] = 0.42 + 0.58 * f; DUST.life[i] = 0; g.attributes.aT.setX(i, 0.04 + 0.5 * r() * r()); }
  function dustStep(dt) {
    const g = DUST.pts.geometry, P = g.attributes.position, A = g.attributes.aA, Z = g.attributes.aS; let any = false;
    for (let i = 0; i < DUST.n; i++) { const l = DUST.life[i] += dt; if (l > 1.9) { if (A.getX(i)) { A.setX(i, 0); any = true; } continue; } any = true; const d = Math.exp(-dt * 2.2); DUST.vel[i * 4] *= d; DUST.vel[i * 4 + 2] *= d; DUST.vel[i * 4 + 1] = DUST.vel[i * 4 + 1] * d - 0.5 * dt;
      P.setXYZ(i, P.getX(i) + DUST.vel[i * 4] * dt, Math.max(LY + 0.1, P.getY(i) + DUST.vel[i * 4 + 1] * dt), P.getZ(i) + DUST.vel[i * 4 + 2] * dt); Z.setX(i, 0.3 + 1.15 * (1 - Math.exp(-l * 2.4))); A.setX(i, 0.8 * DUST.vel[i * 4 + 3] * ease(l, 0, 0.12) * (1 - ease(l, 0.5, 1.9))); }
    if (any) { P.needsUpdate = A.needsUpdate = Z.needsUpdate = g.attributes.aT.needsUpdate = true; } const m = DUST.pts.material.uniforms; m.uPx.value = k.renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); m.uLight.value = 1 - 0.8 * (k.dusk?.() || 0); DUST.pts.visible = any;
  }

  /* ── The machine ── */
  let T = null;
  function build() {
    const G = new THREE.Group(), mats = {}, own = [], M = (name, c, o = {}) => mats[name] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05, ...o });
    M('red', '#c5301f', { roughness: 0.34, metalness: 0.18 }); M('cream', '#efe5cb', { roughness: 0.5 }); M('black', '#17191b', { roughness: 0.8 }); M('tire', '#1b1c1e', { roughness: 0.95 }); M('dark', '#34383c', { roughness: 0.6, metalness: 0.3 }); M('steel', '#aeb4b9', { roughness: 0.3, metalness: 0.8 }); M('hub', '#f0c22e', { roughness: 0.42, metalness: 0.1 });
    M('lamp', '#fff4d0', { emissive: '#ffe6a0', emissiveIntensity: 0.7 }); M('tail', '#a01410', { emissive: '#ff2a1a', emissiveIntensity: 0.45 }); M('amber', '#ff9a1e', { emissive: '#ff7a00', emissiveIntensity: 1, roughness: 0.25 }); M('flag', '#ff6a1c', { side: THREE.DoubleSide, emissive: '#ff5a10', emissiveIntensity: 0.15 });
    /* the dark glass: a sky that is not there, painted on, so it looks like glass and never shows an inside */
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#0b1014'); g.addColorStop(0.55, '#18222a'); g.addColorStop(1, '#5a7186'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalAlpha = 0.2; x.fillStyle = '#dbeaf5'; for (const [a, w] of [[8, 7], [22, 3], [44, 10]]) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + w, 0); x.lineTo(a + w - 26, 64); x.lineTo(a - 26, 64); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; own.push(t); mats.glass = new THREE.MeshStandardMaterial({ map: t, color: '#ffffff', roughness: 0.08, metalness: 0.55 }); }
    const sign = (lines, w, h, bg, fg) => { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach(([s, size, y]) => { x.font = `bold ${size}px Arial, Helvetica, sans-serif`; x.fillText(s, 128, c.height * y); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; own.push(t); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); };
    /* every piece is poured into one shape per colour and moving part */
    const PAINT = { black: '#17191b', tire: '#1b1c1e', dark: '#34383c', cream: '#efe5cb', hub: '#f0c22e' }, tint = new THREE.Color(); mats.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.06 });   /* the plain colours share one drawing */
    const pool = new Map(), into = (grp, mat, g0) => { let a = pool.get(grp); if (!a) pool.set(grp, a = new Map()); const g = g0.index ? g0.toNonIndexed() : g0, plain = typeof mat === 'string' && PAINT[mat], m = plain ? mats.paint : typeof mat === 'string' ? mats[mat] : mat; if (plain) { tint.set(plain); const n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = tint.r; C[i * 3 + 1] = tint.g; C[i * 3 + 2] = tint.b; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); } if (!a.has(m)) a.set(m, []); a.get(m).push(g); return g; };
    const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
    const box = (grp, mat, x0, x1, y0, y1, z0, z1) => into(grp, mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    /** A box with rounded edges between two corners. */
    const soft = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.04) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, a = w / 2 - r, b = h / 2 - r, s = new THREE.Shape(); s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2); s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
      return into(grp, mat, new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.7, bevelSegments: 2, curveSegments: 4 }).translate((x0 + x1) / 2, (y0 + y1) / 2, z0 + r)); };
    /** A bar from one point to another. */
    const bar = (grp, mat, a, b, w = 0.03, d = w) => { const A = V(...a), B = V(...b), len = A.distanceTo(B), g = new THREE.BoxGeometry(w, len, d); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); return into(grp, mat, g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)); };
    const tube = (grp, mat, r0, r1, h, x, y, z, seg = 14, rx = 0, rz = 0) => into(grp, mat, at(new THREE.CylinderGeometry(r1, r0, h, seg), x, y, z, rx, 0, rz));
    const body = new THREE.Group(), deck = new THREE.Group(), flap = new THREE.Group(), cap = new THREE.Group(), flag = new THREE.Group(), beacon = new THREE.Group(); G.add(body); body.add(deck, cap, flag, beacon); deck.add(flap);
    /* frame, the tub under the cab, the engine hood at the back */
    box(body, 'dark', -1.6, 0.34, 0.24, 0.42, -0.3, 0.3); soft(body, 'red', -0.82, 0.34, 0.4, 0.97, -0.56, 0.56, 0.05); soft(body, 'red', -1.64, -0.8, 0.44, 1.02, -0.42, 0.42, 0.07); soft(body, 'black', -1.74, -1.6, 0.26, 0.5, -0.46, 0.46, 0.04);
    box(body, 'black', -1.655, -1.635, 0.52, 0.94, -0.33, 0.33); for (let i = 0; i < 7; i++) box(body, 'dark', -1.668, -1.65, 0.55 + i * 0.055, 0.575 + i * 0.055, -0.31, 0.31);                       // the grille at the back
    for (const z of [-0.37, 0.37]) { box(body, 'tail', -1.66, -1.63, 0.84, 0.94, z - 0.035, z + 0.035); box(body, 'cream', -1.2, -0.84, 1.021, 1.027, z * 0.6 - 0.02, z * 0.6 + 0.02); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(body, 'black', -1.52 + i * 0.13, -1.45 + i * 0.13, 0.62, 0.86, s * 0.421, s * 0.426);                                                        // vents in the hood's sides
    box(body, 'cream', -1.62, 0.33, 0.6, 0.64, -0.566, -0.56); box(body, 'cream', -1.62, 0.33, 0.6, 0.64, 0.56, 0.566);
    /* the exhaust with its little rain cap, which chatters while the engine runs */
    tube(body, 'steel', 0.03, 0.03, 0.5, -1.22, 1.25, 0.3, 12); tube(body, 'dark', 0.045, 0.045, 0.2, -1.22, 1.12, 0.3, 12); cap.position.set(-1.22 - 0.035, 1.502, 0.3); into(cap, 'steel', new THREE.CylinderGeometry(0.04, 0.04, 0.008, 12).translate(0.035, 0.004, 0));
    /* the cab: red posts, dark glass all round, a cream roof */
    { const y0 = 0.96, y1 = 1.86, xr0 = -0.79, xf0 = 0.31, xr1 = -0.75, xf1 = 0.1, zw = 0.53, s = new THREE.Shape(); s.moveTo(xr0, y0); s.lineTo(xf0, y0); s.lineTo(xf1, y1); s.lineTo(xr1, y1); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 2 * zw - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1 }).translate(0, 0, -zw + 0.02), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) * 0.6 + p.getZ(i) * 0.5 + 1) % 1, (p.getY(i) - y0) / (y1 - y0)); into(body, 'glass', g);
      for (const z of [-zw - 0.005, zw + 0.005]) { bar(body, 'red', [xf0, y0, z], [xf1, y1, z], 0.06, 0.05); bar(body, 'red', [xr0, y0, z], [xr1, y1, z], 0.06, 0.05); bar(body, 'red', [-0.2, y0, z], [-0.26, y1, z], 0.045, 0.045); bar(body, 'red', [xr1, y1 - 0.02, z], [xf1, y1 - 0.02, z], 0.05, 0.05); bar(body, 'red', [xr0, y0 + 0.01, z], [xf0, y0 + 0.01, z], 0.05, 0.05); }
      bar(body, 'red', [xf1, y1 - 0.02, -zw], [xf1, y1 - 0.02, zw], 0.05, 0.05); bar(body, 'red', [xr1, y1 - 0.02, -zw], [xr1, y1 - 0.02, zw], 0.05, 0.05);
      soft(body, 'cream', -0.88, 0.24, 1.86, 1.96, -0.61, 0.61, 0.04); box(body, 'dark', -0.8, 0.14, 1.845, 1.865, -0.57, 0.57);
      bar(body, 'black', [0.245, 1.06, -0.05], [0.16, 1.52, 0.2], 0.018, 0.012); bar(body, 'black', [0.165, 1.5, 0.08], [0.15, 1.56, 0.32], 0.03, 0.012);                                                 // the wiper
      for (const s2 of [-1, 1]) { bar(body, 'black', [0.2, 1.5, s2 * 0.54], [0.3, 1.52, s2 * 0.74], 0.02); box(body, 'black', 0.29, 0.31, 1.42, 1.64, s2 * 0.74 - 0.06, s2 * 0.74 + 0.06); box(body, 'steel', 0.286, 0.29, 1.435, 1.625, s2 * 0.74 - 0.05, s2 * 0.74 + 0.05); }   // mirrors
      box(body, 'steel', -0.34, -0.24, 1.0, 1.02, -0.56, -0.545); for (const s2 of [-1, 1]) { box(body, 'black', -0.62, -0.28, 0.3, 0.33, s2 * 0.58, s2 * 0.76); bar(body, 'black', [-0.45, 0.42, s2 * 0.5], [-0.45, 0.31, s2 * 0.66], 0.03); }                                 // door handle, steps
      for (const z of [-0.4, 0.4]) { soft(body, 'black', 0.2, 0.27, 1.76, 1.85, z - 0.07, z + 0.07, 0.015); box(body, 'lamp', 0.27, 0.276, 1.775, 1.835, z - 0.055, z + 0.055); soft(body, 'black', 0.33, 0.37, 0.72, 0.84, z * 1.05 - 0.08, z * 1.05 + 0.08, 0.015); box(body, 'lamp', 0.37, 0.376, 0.735, 0.825, z * 1.05 - 0.065, z * 1.05 + 0.065); }
      into(body, sign([['ZOO', 62, 0.3], ['LAWN CREW', 38, 0.72]], 0.5, 0.26, '#efe5cb', '#2f6b34'), at(new THREE.PlaneGeometry(0.5, 0.26), -0.5, 0.76, -0.563, 0, Math.PI));                         // on the door, the side she sees first
      into(body, sign([['ZOO', 62, 0.3], ['LAWN CREW', 38, 0.72]], 0.5, 0.26, '#efe5cb', '#2f6b34'), at(new THREE.PlaneGeometry(0.5, 0.26), -0.26, 0.76, 0.563));
      into(body, sign([['POO 1', 92, 0.54]], 0.3, 0.14, '#f4f1e4', '#1c2530'), at(new THREE.PlaneGeometry(0.3, 0.14), -1.742, 0.39, 0, 0, -Math.PI / 2)); }
    /* the beacon, and a whip with a little flag at the back of the roof */
    tube(body, 'black', 0.07, 0.065, 0.04, -0.34, 1.98, 0, 14); beacon.position.set(-0.34, 2.0, 0); into(beacon, 'amber', new THREE.SphereGeometry(0.062, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.5, 1)); into(beacon, 'steel', new THREE.BoxGeometry(0.02, 0.05, 0.085).translate(0, 0.03, 0));
    flag.position.set(-0.84, 1.95, 0.55); bar(flag, 'steel', [0, 0, 0], [0, 0.62, 0], 0.008); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.62, 0, 0, 0.5, 0, -0.2, 0.56, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0.5], 2)); g.computeVertexNormals(); into(flag, 'flag', g); }
    /* fenders over the big front wheels */
    { const f = new THREE.Shape(), a0 = 0.32, a1 = Math.PI - 0.5; f.absarc(0, 0, 0.4, a0, a1, false); f.absarc(0, 0, 0.365, a1, a0, true); f.closePath(); for (const s of [-1, 1]) into(body, 'red', new THREE.ExtrudeGeometry(f, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }).translate(0, 0.3, s * 0.66 - 0.15)); }
    /* the deck out in front: housing, skirt, three spindle covers, caster wheels, lift arms, and the chute on the right with its rubber flap */
    { const w = 1.09, d = 1.72, r = 0.26, s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.moveTo(-a, -d / 2); s.lineTo(a, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, d / 2, a, d / 2); s.lineTo(-a, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -d / 2, -a, -d / 2);
      into(deck, 'red', at(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 5 }), DECK.cx, 0.2, 0, Math.PI / 2)); into(deck, 'black', at(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 5 }), DECK.cx, 0.12, 0, Math.PI / 2));
      for (const z of [-0.54, 0, 0.54]) { tube(deck, 'black', 0.14, 0.12, 0.05, DECK.cx + (z ? 0.04 : -0.08), 0.25, z, 14); tube(deck, 'steel', 0.03, 0.03, 0.03, DECK.cx + (z ? 0.04 : -0.08), 0.285, z, 8); }
      box(deck, 'hub', DECK.cx + 0.5, DECK.cx + 0.525, 0.135, 0.2, -0.56, 0.56);                                                                                                                      // a yellow guard along the front lip
      for (const z of [-0.58, 0.58]) { bar(deck, 'dark', [DECK.cx + 0.34, 0.22, z], [DECK.cx + 0.62, 0.2, z], 0.04, 0.05); tube(deck, 'dark', 0.014, 0.014, 0.12, DECK.cx + 0.62, 0.15, z, 8); tube(deck, 'tire', 0.075, 0.075, 0.05, DECK.cx + 0.65, 0.075, z, 12, Math.PI / 2); tube(deck, 'hub', 0.035, 0.035, 0.054, DECK.cx + 0.65, 0.075, z, 8, Math.PI / 2); }
      for (const z of [-0.3, 0.3]) { bar(deck, 'dark', [0.3, 0.36, z], [DECK.cx - 0.3, 0.23, z], 0.05, 0.04); } tube(deck, 'steel', 0.022, 0.022, 0.5, 0.42, 0.3, 0, 8, 0, Math.PI / 2 - 0.2);
      box(deck, 'black', DECK.cx - 0.2, DECK.cx + 0.2, 0.08, 0.19, 0.84, 0.91); flap.position.set(DECK.cx, 0.2, 0.89); into(flap, 'black', new THREE.BoxGeometry(0.42, 0.016, 0.2).translate(0, -0.01, 0.1)); for (const x of [-0.2, 0.2]) into(flap, 'black', new THREE.BoxGeometry(0.016, 0.09, 0.18).translate(x, -0.05, 0.09)); }
    /* wheels: turf tyres with blocks of tread, so that the turning shows, and yellow hubs */
    const wheel = (r, w, big) => { const g = new THREE.Group(), prof = [[r * 0.52, -w / 2], [r * 0.86, -w / 2], [r * 0.97, -w * 0.4], [r, -w * 0.2], [r, w * 0.2], [r * 0.97, w * 0.4], [r * 0.86, w / 2], [r * 0.52, w / 2]].map(p => new THREE.Vector2(p[0], p[1]));
      into(g, 'tire', new THREE.LatheGeometry(prof, big ? 22 : 16).rotateX(Math.PI / 2)); const n = big ? 18 : 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; for (const s of [-1, 1]) into(g, 'tire', at(new THREE.BoxGeometry(r * 0.14, 0.012, w * 0.42), Math.cos(a + s * 0.09) * (r + 0.004), Math.sin(a + s * 0.09) * (r + 0.004), s * w * 0.24, 0, s * 0.35, a + Math.PI / 2)); }
      for (const s of [-1, 1]) { into(g, 'hub', at(new THREE.CylinderGeometry(r * 0.54, r * 0.5, 0.03, 16), 0, 0, s * (w / 2 - 0.035), Math.PI / 2)); into(g, 'dark', at(new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.05, 10), 0, 0, s * (w / 2 - 0.02), Math.PI / 2)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; into(g, 'steel', at(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, s * (w / 2 - 0.018), Math.PI / 2)); } }
      return g; };
    const wheels = [], steer = []; for (const s of [-1, 1]) { const f = wheel(0.3, 0.24, true); f.position.set(0, 0.3, s * 0.66); body.parent.add(f); wheels.push({ g: f, r: 0.3 }); const kn = new THREE.Group(), b = wheel(0.2, 0.17, false); kn.position.set(-BODY.base, 0.2, s * 0.42); kn.add(b); G.add(kn); steer.push(kn); wheels.push({ g: b, r: 0.2 }); }
    box(body, 'dark', -BODY.base - 0.04, -BODY.base + 0.04, 0.17, 0.25, -0.34, 0.34); tube(body, 'dark', 0.035, 0.035, 0.86, 0, 0.3, 0, 8, Math.PI / 2);
    /* pour */ const meshes = []; for (const [grp, a] of pool) for (const [m, list] of a) { let n = 0; for (const g of list) n += g.attributes.position.count; const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), Cc = m === mats.paint ? new Float32Array(n * 3) : null; let o = 0; for (const g of list) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); Nn.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); if (Cc) Cc.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (Cc) g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.userData.far = null; const mesh = new THREE.Mesh(g, m); mesh.raycast = () => {}; grp.add(mesh); meshes.push(mesh); }
    /* its shadow goes with it; after dark its lamps light the grass ahead */
    const disc = (stops, w, h) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); stops.forEach(([o, s]) => g.addColorStop(o, s)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); own.push(t); return t; };
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.9).rotateX(-Math.PI / 2).translate(-0.12, 0, 0.04), new THREE.MeshBasicMaterial({ map: disc([[0, 'rgba(0,0,0,0.62)'], [0.55, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); shade.renderOrder = 2; shade.raycast = () => {}; scene.add(shade);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6).rotateX(-Math.PI / 2).translate(3.3, 0, 0), new THREE.MeshBasicMaterial({ map: disc([[0, 'rgba(255,236,170,0.55)'], [0.5, 'rgba(255,230,160,0.22)'], [1, 'rgba(255,230,160,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); beam.position.y = 0.016; beam.renderOrder = 2; beam.raycast = () => {}; beam.visible = false; G.add(beam);
    G.traverse(o => { if (o.geometry) o.geometry.userData.far = null; }); scene.add(G);
    return { G, body, deck, flap, cap, flag, beacon, wheels, steer, shade, beam, mats, own, meshes, roll: 0, dip: 0, lift: 1, spin: 0, st: 0 };
  }
  function scrap() { if (!T) return; scene.remove(T.G, T.shade); T.shade.geometry.dispose(); T.shade.material.dispose(); T.G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material?.map && !T.own.includes(o.material.map)) o.material.map.dispose(); if (o.material) o.material.dispose(); }); for (const t of T.own) t.dispose(); for (const m of Object.values(T.mats)) m.dispose(); T = null; }

  /* ── What it sounds like: real recordings from mower-sounds.bin, fetched when a mow begins. Without the file it mows in silence. ── */
  const TAPE = { want: false, list: null, buf: {}, eng: null, bl: null, g: null, lp: null, pan: null, failed: false };
  async function tapes() {
    if (TAPE.want) return; TAPE.want = true; try { const r = await fetch('./mower-sounds.bin?v=1'); if (!r.ok) throw new Error(r.status); const d = await r.arrayBuffer(), h = new DataView(d).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, h))), room = new OfflineAudioContext(1, 1, 24000);
      for (const name in list.kinds) TAPE.buf[name] = (await Promise.all(list.kinds[name].c.map(n => { const [at, len] = list.clips[n]; return room.decodeAudioData(d.slice(4 + h + at, 4 + h + at + len)).catch(() => null); }))).filter(Boolean);
      for (const name of ['run', 'mow']) TAPE.buf[name] = TAPE.buf[name].map(b => round(room, b)); TAPE.list = list; } catch { TAPE.failed = true; }
  }
  /** A recording that can go round and round: without its first and last tenth of a second, and with its end melted into its beginning. */
  function round(room, b) { const r = b.sampleRate, d = b.getChannelData(0), a = Math.round(0.1 * r), n = d.length - 2 * a, X = Math.min(Math.round(0.4 * r), n >> 2), out = room.createBuffer(1, n - X, r), o = out.getChannelData(0); for (let i = 0; i < n - X; i++) o[i] = d[a + i]; for (let j = 0; j < X; j++) { const w = j / X; o[j] = d[a + j] * Math.sin(w * Math.PI / 2) + d[a + n - X + j] * Math.cos(w * Math.PI / 2); } return out; }
  const audio = () => { const c = k.SOUND?.ctx; return c && k.SOUND.on && c.state === 'running' && k.SOUND.out && TAPE.list ? c : null; };
  /** How it reaches her: quieter and duller with distance, from the side it is on. */
  function hear() {
    const c = audio(); if (!c) return null; if (!TAPE.g) { TAPE.g = c.createGain(); TAPE.g.gain.value = 0; TAPE.lp = c.createBiquadFilter(); TAPE.lp.type = 'lowpass'; TAPE.pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); TAPE.lp.connect(TAPE.g).connect(TAPE.pan).connect(k.SOUND.out); }
    const dx = S.x - player.x, dz = S.z - player.z, d = Math.hypot(dx, dz), t = c.currentTime, behind = player.z < 12.6 ? 0.35 : 1; TAPE.g.gain.setTargetAtTime(behind * Math.min(1, 1 / (1 + (d / 9) ** 2) + 0.05), t, 0.12); TAPE.lp.frequency.setTargetAtTime(900 + 9000 / (1 + (d / 10) ** 2), t, 0.15);
    if (TAPE.pan.pan) { const yaw = player.yaw, rx = Math.cos(yaw), rz = -Math.sin(yaw); TAPE.pan.pan.setTargetAtTime(clamp((dx * rx + dz * rz) / (d + 3), -0.8, 0.8), t, 0.15); } return c;
  }
  function play(name, loud = 1, rate = 1, loop = false, wait = 0, pick = -1) { const c = hear(), L = TAPE.buf[name]; if (!c || !L?.length) return null; const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[pick >= 0 ? pick % L.length : Math.random() * L.length | 0]; s.loop = loop; s.playbackRate.value = rate; g.gain.value = (TAPE.list.kinds[name]?.v ?? 0.2) * loud; s.connect(g).connect(TAPE.lp); s.start(c.currentTime + wait); return { s, g, v: g.gain.value }; }
  function hush(q, sec = 0.4) { if (!q) return; try { const c = k.SOUND.ctx; q.g.gain.setTargetAtTime(0, c.currentTime, sec / 3); q.s.stop(c.currentTime + sec + 0.1); } catch { /* it had not begun */ } }
  function quiet(ring) { hush(TAPE.eng, 0.3); hush(TAPE.bl, 0.3); TAPE.eng = TAPE.bl = null; const pan = TAPE.pan; TAPE.g = TAPE.lp = TAPE.pan = null; if (pan) setTimeout(() => { try { pan.disconnect(); } catch { /* gone */ } }, ring ? 4500 : 600); }

  /* ── The pile itself: what the deck's front edge reaches is chopped and gone ── */
  const PILE = { meshes: [], dirty: false, gone: 0 };
  function chew(p) {
    const ca = Math.cos(p.a), sa = Math.sin(p.a), ox = p.x - GRASS.x, oz = p.z - GRASS.z, inDeck = (x, z) => { const dx = x - ox, dz = z - oz, f = dx * ca + dz * sa, r = -dx * sa + dz * ca; return f > DECK.x0 && f < DECK.x1 + 0.03 && Math.abs(r) < DECK.half; }; let n = 0;
    for (const I of PILE.meshes) { const A = I.instanceMatrix.array; let hit = false; for (let i = 0; i < I.count; i++) { const o = i * 16; if (A[o + 15] === 1 && (A[o] || A[o + 1] || A[o + 2]) && inDeck(A[o + 12], A[o + 14])) { for (let q = 0; q < 15; q++) A[o + q] = 0; hit = true; n++; } } if (hit) I.instanceMatrix.needsUpdate = true; }
    const Pm = GRASS.mound?.geometry.attributes.position; if (Pm) { const A = Pm.array; for (let i = 0; i < Pm.count; i++) if (A[i * 3 + 1] > -0.055 && inDeck(A[i * 3], A[i * 3 + 2])) { A[i * 3 + 1] = -0.06; PILE.dirty = true; n++; } } return n;
  }
  const pileLeft = () => { let n = 0; for (const I of PILE.meshes) { const A = I.instanceMatrix.array; for (let i = 0; i < I.count; i++) if (A[i * 16] || A[i * 16 + 1] || A[i * 16 + 2]) n++; } return n; };

  /* ── A mow ── */
  /** Is the pile big enough? */
  const due = () => !S.phase && total() - (rows()[0]?.[2] || 0) >= (k.AT || 48);
  /** Show what an earlier mow left, if it is recent. */
  function rest() { const r = rows()[0]; if (!r || Date.now() - r[0] > SHOW || !(r[2] > (r[4] || 0))) return false; lawnMake(); bitsMake(); const Q = plan(r[4] || 0, r[2], BITS.N), age = Math.max(0, Date.now() - r[0]); lawnClear(); lawnPaint(R.marks.lift, Q); lawnShow(age); const keep = Math.round(Q.bits.length * clamp(1 - age / (4 * DAY))); bitsSet(Q.bits.slice(0, keep).length ? Q.bits.filter((b, i) => (i * 7919) % Q.bits.length < keep) : []); BITS.list.forEach(bitLie); BITS.next = BITS.list.length; BITS.mesh.instanceMatrix.needsUpdate = true; S.rest = r[0]; return true; }
  function start(force) {
    if (S.phase && !S.wait || k.away?.()) return false; const to = total(), from = Math.min(to, rows()[0]?.[2] || 0); if (!(to > from) || !force && !due()) return false;
    GRASS.hold = true; k.CARE.f.can = k.keepCan([...(k.CARE.f.can || []), [Date.now(), 'mow', to, 1, from]]); k.saveCare();          // saved at once: a reload in the middle shows the lawn as mown
    lawnMake(); bitsMake(); dustMake(); S.plan = plan(from, to, BITS.N); lawnClear(); lawnShow(0); bitsSet(S.plan.bits); const waited = S.wait; if (!waited) { T = build(); tapes(); }
    PILE.meshes = Object.values(GRASS.kinds || {}).flat(); PILE.dirty = false; S.left = pileLeft(); if (waited) { S.wait = false; return true; } Object.assign(S, { phase: 'in', t: 0, i: 0, cut: 0, done: 0, blades: false, said: 0, rest: null, puff: 0, chop: 0, honk: false, spun: 0, wait: false, clock: 0 }); place(R.P[0], 0, 0);
    k.watch?.('Listen! The mower is coming to spread the pile over the lawn.', 'can', 7); return true;
  }
  /** She carries the full can out (Plaulu 2026-12-31 21:44Z: "Mower should be heard when you go out to empty can when it's coming. Then seen. Once you dump it mows"):
      the engine starts behind the building, the machine drives round and waits beside the pile with its deck up. Nothing is saved yet; start() sends it on after the load is tipped out. */
  function come() {
    if (S.phase || k.away?.()) return false; dustMake(); T = build(); tapes();
    Object.assign(S, { phase: 'in', t: 0, i: 0, cut: 0, done: 0, blades: false, said: 0, rest: null, puff: 0, chop: 0, honk: false, spun: 0, wait: true, clock: 0 }); place(R.P[0], 0, 0);
    k.watch?.('Listen! The mower is coming to spread the pile over the lawn.', 'can', 7); return true;
  }
  /** Put the machine at one point of its way. u: how far to the next point; dt for what swings and turns. */
  function place(p, dt, v, q = p, u = 0) {
    let da = q.a - p.a; const x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, a = p.a + da * u, c = p.c + (q.c - p.c) * u, G = T.G, t = S.clock || 0; S.x = x; S.z = z; S.a = a; S.v = v;
    const run = 1, shake = run * (0.0016 + 0.0026 * (S.blades ? 1 : 0)), acc = dt > 0 ? (v - (T.v0 ?? v)) / dt : 0; T.v0 = v; T.roll += ((-c * v * v * 0.022) - T.roll) * (1 - Math.exp(-dt * 6)); T.dip += ((-acc * 0.012) - T.dip) * (1 - Math.exp(-dt * 5));
    G.position.set(x, ground(x, z) - LY + LY, z); G.rotation.set(0, -a, 0); T.body.position.y = shake * Math.sin(t * 163) + 0.004 * Math.sin(t * 7.3) * Math.min(1, v / 2); T.body.rotation.set(clamp(T.roll, -0.06, 0.06) + shake * 0.8 * Math.sin(t * 149), 0, clamp(T.dip, -0.05, 0.05) + 0.003 * Math.sin(t * 9.1) * Math.min(1, v / 2));
    T.spin += v * dt; for (const w of T.wheels) w.g.rotation.z = -T.spin / w.r; const st = Math.atan(BODY.base * c); T.st += (st - T.st) * (1 - Math.exp(-dt * 9)); for (const s of T.steer) s.rotation.y = T.st;
    T.deck.position.y = 0.13 * T.lift; T.deck.rotation.z = 0.05 * T.lift; T.flap.rotation.x = S.blades ? -0.25 - 0.3 * Math.abs(Math.sin(t * 31)) * (0.4 + 0.6 * (S.plan?.load[S.i] || 0)) : 0.08 * Math.sin(t * 6) * Math.min(1, v / 3);
    T.cap.rotation.z = 0.25 + 0.3 * Math.abs(Math.sin(t * 23)) + (v > 3 ? 0.3 : 0); T.flag.rotation.set(0.1 * Math.sin(t * 5.1) - T.dip * 4, 0, clamp(-0.06 * v, -0.4, 0) + 0.05 * Math.sin(t * 8.3)); T.beacon.rotation.y = t * 7; T.mats.amber.emissiveIntensity = 0.7 + 1.1 * Math.pow(Math.abs(Math.sin(t * 3.5)), 6);
    const dusk = k.dusk?.() || 0; T.mats.lamp.emissiveIntensity = 0.7 + 1.6 * dusk; T.mats.tail.emissiveIntensity = 0.45 + 0.9 * dusk; T.beam.visible = dusk > 0.05; T.beam.material.opacity = dusk; T.shade.material.opacity = 1 - 0.6 * dusk; T.shade.position.set(x - 0.5, ground(x, z) + 0.012, z - 0.32); T.shade.rotation.y = -a;   /* the sun stands in the south-east */
  }
  const side = V(0, 0, 0), back = V(0, 0, 0), out = V(0, 0, 0), puffRnd = rng(77);
  function step(dt) {
    if (!S.phase) { if (!S.built) { S.built = true; rest(); } return; } if (k.away?.() || S.wait && k.haul && !k.haul()) return finish();   // also when she took the can back without tipping it
    /* she keeps off the lawn while the machine works: the spot she strolls to moves back to the plaza, and she takes a few steps back herself (the lap passes 30 cm from the curb). No path search: from the grass it costs a fifth of a second */ if (!S.wait) { const p = k.player, sp = k.spot; if (sp && sp.z > SAFE) sp.z = SAFE; if (p && p.z > SAFE && Math.abs(p.x) < 14) p.z = Math.max(SAFE, p.z - 1.3 * dt); }
    const P = R.P, M = R.marks; S.t += dt; S.clock = (S.clock || 0) + dt; if (S.wait) S.t = Math.min(S.t, P[M.lower].t);   /* it waits where the deck will come down */ S.ticks++; let i = S.i; while (i < P.length - 2 && P[i + 1].t <= S.t) i++;
    /* everything the deck passed since the last picture */ for (let j = S.i + 1; j <= i; j++) { if (j > M.lower && j <= M.lift) S.chop += chew(P[j]); } const was = S.i; S.i = i;
    const p = P[i], q = P[i + 1], gap = q.t - p.t, u = clamp(gap > 0 ? (S.t - p.t) / gap : 0), still = i === M.lower || i === M.lift, v = still ? 0 : p.v + (q.v - p.v) * u;
    /* the deck comes down and the blades start; at the end they stop and it is lifted again */
    if (i === M.lower) { const w = S.t - p.t; T.lift = 1 - ease(w, 0.1, 0.8); if (!S.blades && w > 0.75) { S.blades = true; S.phase = 'cut'; S.spun = S.t; } }
    if (i === M.lift) { const w = S.t - p.t; if (S.blades && w > 0.15) { S.blades = false; S.phase = 'out'; S.spun = S.t; wrap(); } T.lift = ease(w, 0.5, 1.2); if (!S.honk && w > 1.3) { S.honk = true; play('horn', 1, 1, false, 0, 0); play('horn', 1, 1, false, 0.55, 1); } }
    place(p, dt, v, still ? p : q, still ? 0 : u);
    /* the engine: started behind the building, louder under load */ if (!TAPE.eng && TAPE.list && audio()) { const late = S.t > START - 1.2; if (!late) play('start', 1); TAPE.eng = play('run', 0, 0.9, true, late ? 0 : Math.max(0, START - 0.6 - S.t)); if (TAPE.eng) TAPE.eng.g.gain.setTargetAtTime(TAPE.eng.v || (TAPE.list.kinds.run.v), k.SOUND.ctx.currentTime + (late ? 0 : Math.max(0, START - 0.6 - S.t)), 0.2); }
    const c = hear(); if (c && TAPE.eng) TAPE.eng.s.playbackRate.setTargetAtTime(0.86 + 0.035 * v + (S.blades ? 0.06 + 0.1 * (S.plan.load[i] || 0) : 0), c.currentTime, 0.2);
    /* the blades: the mowing recording comes in over the engine while it speeds up, and goes the same way backwards */ if (c && S.blades && !TAPE.bl) { TAPE.bl = play('mow', 0, 0.7, true); }
    if (c && TAPE.bl) { const w = clamp((S.t - (S.spun || 0)) / 1.5), on = S.blades ? w : 1 - w; TAPE.bl.g.gain.setTargetAtTime(TAPE.list.kinds.mow.v * on, c.currentTime, 0.08); TAPE.bl.s.playbackRate.setTargetAtTime(0.7 + 0.3 * on, c.currentTime, 0.08); if (!S.blades && w >= 1) { hush(TAPE.bl, 0.2); TAPE.bl = null; } }
    if (S.blades) { const f = S.plan.load[i] || 0; side.set(-Math.sin(S.a), 0, Math.cos(S.a)); back.set(-Math.cos(S.a), 0, -Math.sin(S.a)); out.set(S.x + Math.cos(S.a) * CHUTE.x + side.x * CHUTE.z, LY + CHUTE.y, S.z + Math.sin(S.a) * CHUTE.x + side.z * CHUTE.z);
      bitsFly(i, S.t, out); lawnPaint(i, S.plan); S.puff -= dt * (7 + 24 * f) * Math.min(1, v + 0.3); while (S.puff < 0) { S.puff += 1; dustPuff(out, side, back, f, puffRnd); }
      if (S.chop > 2) { S.chop = 0; if (S.t - S.said > 0.22) { S.said = S.t; play('chop', 0.5 + 0.4 * f, 0.9 + 0.3 * Math.random()); } } }
    else if (BITS.air.length) bitsFly(-1, S.t, out);
    dustStep(dt); if (PILE.dirty && S.ticks % 2 === 0) { const g = GRASS.mound.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); PILE.dirty = false; } if (LAWN.dirty && S.ticks % 3 === 0) lawnShow(0);
    if (i >= P.length - 2) { S.phase = ''; play('stop', 1); quiet(true); scrap(); if (DUST.pts) DUST.pts.visible = false; S.done++; }
  }
  /** The mowing is over: the pile is rebuilt from the saved rows, which leaves only what was tipped out after the mower came. */
  function wrap() { S.left = pileLeft(); GRASS.hold = false; GRASS.n = -1; k.grassHeap(); k.watch?.('All spread! That will feed the whole lawn.', 'check', 6); }
  /** She went into another room: everything is as if the mower had finished and gone. */
  function finish() { if (!S.phase) return; if (S.wait) { S.wait = false; quiet(); scrap(); if (DUST.pts) DUST.pts.visible = false; S.phase = ''; return; } if (S.phase !== 'out') { lawnPaint(R.marks.lift, S.plan); GRASS.hold = false; GRASS.n = -1; k.grassHeap(); } BITS.list.forEach(bitLie); BITS.next = BITS.list.length; BITS.air.length = 0; BITS.mesh.instanceMatrix.needsUpdate = true; lawnShow(0); quiet(); scrap(); if (DUST.pts) DUST.pts.visible = false; S.phase = ''; S.blades = false; S.done++; }
  return { step, start, come, finish, due, rest, S, route: R, box, plan, BODY, DECK, FIELD, get T() { return T; }, LAWN, BITS, TAPE, pileLeft };
}
