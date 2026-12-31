/* ════════════════════════════════════════════════════════════════════
   THE SCANNERS
   All four read the same solid model (clinic-bodies.js). Every surface of every closed
   piece adds or takes away its depth along the beam, so what is left in each point of the
   picture is how much of each tissue the beam went through: that is an X-ray. Count only
   what lies between two planes and it is a slice, for CT and MRI. An ultrasound walks
   down that slice line by line. One draw call for the body, and only while something changes.
   ════════════════════════════════════════════════════════════════════ */
export function scanners(THREE, renderer, A) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), gl = renderer.getContext(), exact = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')), TYPE = exact ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: TYPE, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, ...o });
  const NOISE = `float h3(vec3 p) { p = fract(p * .3183099 + vec3(.71, .113, .419)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`;

  /* The relief of a shell: seams between the horny plates (red), between the bones (green), the grain of the bone (blue) */
  const relief = (() => {
    const n = 1024, k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d', { willReadFrequently: true }), { scute, bony } = A.seams(), at = ([x, z]) => [(0.5 + x / 2.3) * n, (0.5 - z / 2.3) * n]; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round';
    const lines = (list, color, w, blur) => { g.strokeStyle = color; g.lineWidth = w; g.shadowColor = color; g.shadowBlur = blur; g.beginPath(); for (const l of list) l.forEach((p, i) => { const q = at(p); if (i) g.lineTo(...q); else g.moveTo(...q); }); g.stroke(); g.shadowBlur = 0; }; lines(scute, 'rgb(255,0,0)', 3.4, 3); lines(bony, 'rgb(0,235,0)', 2, 1.5);
    const im = g.getImageData(0, 0, n, n), d = im.data; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, G = [8, 24, 70].map(c => ({ c, v: Float32Array.from({ length: (c + 1) * (c + 1) }, R) })), sum = new Float32Array(n);
    // Three layers of soft noise, worked out row by row: along a row only straight lines between a few points
    for (let y = 0; y < n; y++) { sum.fill(0); G.forEach((q, m) => { const v = y / n * q.c, j = v | 0, b = v - j, w = q.c + 1, k = m < 2 ? 0.3 : 0.4; let p = q.v[j * w] * (1 - b) + q.v[(j + 1) * w] * b; for (let i = 0; i < q.c; i++) { const e = q.v[j * w + i + 1] * (1 - b) + q.v[(j + 1) * w + i + 1] * b, x0 = Math.ceil(i * n / q.c), x1 = Math.min(n, Math.ceil((i + 1) * n / q.c)), st = (e - p) * q.c / n; let h = p + (x0 * q.c / n - i) * (e - p); for (let x = x0; x < x1; x++) { sum[x] += k * h; h += st; } p = e; } }); for (let x = 0, at = y * n * 4 + 2; x < n; x++, at += 4) d[at] = 255 * sum[x]; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(k); t.anisotropy = 4; return t;
  })();

  /* ── Adding up the body ──────────────────────────────────────────── */
  const sum = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, defines: { EXACT: exact ? 1 : 0 },
    uniforms: { uHalf: { value: 1e3 }, uAt: { value: 0 }, uBeat: { value: 0 }, uHeart: { value: V(0, 0, 0) }, uRelief: { value: relief }, uScale: { value: 1 }, uGrain: { value: 1 } },
    vertexShader: `attribute vec4 w; attribute vec2 tag; attribute vec3 core; uniform float uBeat; uniform vec3 uHeart; varying vec4 vW; varying vec3 vP, vN; varying vec2 vU, vT; varying float vZ, vC;
      void main() { vec3 p = position; if (tag.x > .5 && tag.x < 1.5) p = uHeart + (p - uHeart) * (1. - .2 * uBeat * vec3(1., .7, 1.)); vec4 q = modelViewMatrix * vec4(p, 1.); vZ = -q.z; vC = -(modelViewMatrix * vec4(core, 1.)).z; vW = w; vP = p; vN = normalMatrix * normal; vU = uv; vT = tag; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform float uHalf, uAt, uScale, uGrain; uniform sampler2D uRelief; varying vec4 vW; varying vec3 vP, vN; varying vec2 vU, vT; varying float vZ, vC; ${NOISE}
      void main() { float s = gl_FrontFacing ? -1. : 1., d = clamp(vZ - uAt, -uHalf, uHalf) - clamp(vC - uAt, -uHalf, uHalf), t = s * d, in1 = step(abs(vZ - uAt), uHalf), f = 1. / max(abs(normalize(vN).z), .3);
        if (vW.a > .3) t += in1 * uGrain * f * .045 * uScale * (n3(vP * 7. / uScale) + .7 * n3(vP * 17. / uScale) - .85);
        if (vT.y > .5 && vT.y < 1.5 && vU.y > -.5) { vec3 r = texture2D(uRelief, vU).rgb; if (vT.y > 1.1) r.r = 0.; t -= in1 * f * uScale * (.11 * r.r + .13 * r.g + .16 * (r.b - .5)); }
        gl_FragColor = vW * t; }` });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400), world = new THREE.Scene(), body = new THREE.Mesh(new THREE.BufferGeometry(), sum); body.frustumCulled = false; world.add(body);
  /** An ultrasound wand must touch the skin: lift or lower each place it looks at until the skin lies right under the wand, and look deep enough to see what matters. */
  function seat(B) { const p = B.list[0].g.attributes.position, done = new Set(); for (const e of Object.values(B.pins.echo)) { if (done.has(e) || e.fixed) continue; done.add(e); let top = -1e9; for (let r = 0.5; top < -1e8 && r < 4; r *= 1.5) for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - e.at[0]) < r && Math.abs(p.getZ(i) - e.at[2]) < r) top = Math.max(top, p.getY(i)); if (top < -1e8) continue; const half = Math.max(e.half, (top - e.at[1] + (e.low || 0)) / 1.35); B.pins.echo[Object.keys(B.pins.echo).find(k => B.pins.echo[k] === e)] = { ...e, half, at: [e.at[0], top - 0.87 * half, e.at[2]] }; } }
  /** Where the middle of each piece is, so that the sums stay small and exact. */
  function prepare(B) { const cores = []; if (B.pins.echo) seat(B); for (const q of B.list) { q.g.computeBoundingBox(); const c = q.g.boundingBox.getCenter(V(0, 0, 0)); cores.push([q.kind, c, q.g.attributes.position.count]); } const G = B.join(), C = new Float32Array(G.attributes.position.count * 3); let o = 0; for (const kind of [0, 1, 2]) for (const [k, c, n] of cores) if (k === kind) for (let i = 0; i < n; i++, o += 3) { C[o] = c.x; C[o + 1] = c.y; C[o + 2] = c.z; } G.setAttribute('core', new THREE.BufferAttribute(C, 3)); const X = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'tag', 'w']) X.setAttribute(k, G.attributes[k]); X.setIndex(G.index); X.setDrawRange(0, G.groups[0].count); X.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e3); G.userData = { bones: X,  pins: B.pins, k: B.k || 1, form: B.form, mid: G.boundingBox.getCenter(V(0, 0, 0)), size: G.boundingBox.getSize(V(0, 0, 0)) }; return G; }
  const eye = V(0, 0, 0), Z = V(0, 0, 0), UP = V(0, 1, 0);
  /** view: { from: a direction, up, at: the middle, half: half the picture's height, wide: its shape } */
  function aim(view) { cam.top = view.half; cam.bottom = -view.half; cam.right = view.half * (view.wide || 1); cam.left = -cam.right; cam.updateProjectionMatrix(); Z.copy(view.from).normalize(); eye.copy(view.at).addScaledVector(Z, 60); cam.position.copy(eye); cam.up.copy(view.up || UP); cam.lookAt(view.at); cam.updateMatrixWorld(true); }
  function run(scene, camera, to, clear = true) { const was = renderer.getRenderTarget(), auto = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), xr = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(to); renderer.autoClear = false; if (clear) { renderer.setClearColor(0, 0); renderer.clear(); } renderer.render(scene, camera); renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = xr; }
  /** slab: null for the whole body, or [where along the beam from the middle, half its thickness]. */
  /** How strong the X-ray must be for this view: more for a thick animal. */
  const dose = (geo, view) => { const s = geo.userData.size, d = view.from, t = Math.abs(d.x) * s.x + Math.abs(d.y) * s.y + Math.abs(d.z) * s.z; return clamp(7.6 / (t / geo.userData.k), 0.35, 1.6); }, clamp = THREE.MathUtils.clamp;
  function measure(geo, view, to, slab = null, beat = 0) { body.geometry = geo; aim(view); const u = sum.uniforms, k = geo.userData.k; u.uScale.value = k; u.uHalf.value = slab ? slab[1] : 1e3; u.uAt.value = 60 + (slab ? slab[0] : 0); u.uBeat.value = beat; u.uGrain.value = slab ? 0.5 : 1; if (geo.userData.pins.heart) u.uHeart.value.set(...geo.userData.pins.heart); run(world, cam, to); }

  /* ── Turning sums into pictures ──────────────────────────────────── */
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), pane = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; pane.add(quad);
  const film = (uniforms, code) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tSum: { value: null }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uK: { value: 1 }, ...uniforms }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D tSum; uniform vec2 uPx; uniform float uTime, uK; varying vec2 vU; ${NOISE} ${code}` });
  /* X-ray: dense things white. The local contrast is lifted the way a digital X-ray system does it, with a little scatter and grain. uShake blurs an animal that moved. */
  const xray = film({ uShake: { value: new THREE.Vector2() }, uDose: { value: 1 }, uNeg: { value: 0 } }, `uniform vec2 uShake; uniform float uDose, uNeg;
    float mu(vec2 u, float l) { vec4 s = textureLod(tSum, u, l); return max(s.r, 0.) / uK; }
    float tone(float m) { return pow(1. - exp(-m * .1 * uDose), .86); }
    void main() { float m = 0.; if (dot(uShake, uShake) > 0.) { for (int i = 0; i < 13; i++) { float t = float(i) / 6. - 1.; m += mu(vU + uShake * vec2(t, .6 * sin(t * 4.)), 0.); } m /= 13.; } else m = mu(vU, 0.);
      float a = tone(m), b = tone(mu(vU, 2.2)), c = tone(mu(vU, 4.2)), e = tone(mu(vU, 6.)), soft = length(uShake) * 80.;
      float v = a + (a - b) * 1.7 * exp(-soft) + (a - c) * 1.25 + (a - e) * .35; v = clamp(v, 0., 1.5); v = 1.06 * v / (1. + .2 * v * v);
      vec2 px = vU * uPx; float g = (n2(px * .8) + n2(px * .43 + 9.) - 1.); v += g * (.018 + .035 * sqrt(max(v, 0.)) * (1. - v * .6)); v += .022 + .012 * n2(vU * 3.);
      float d = max(abs(vU.x - .5), abs(vU.y - .5)); v *= smoothstep(.497, .488, d); v = clamp(v, 0., 1.); if (uNeg > .5) v = 1. - v; gl_FragColor = vec4(v * vec3(.965, .985, 1.), 1.); }` );
  const where = `uniform vec3 uO, uX, uY; uniform float uSlab; vec3 spot(vec2 u) { return uO + uX * (u.x * 2. - 1.) + uY * (u.y * 2. - 1.); }`, place = () => ({ uO: { value: V(0, 0, 0) }, uX: { value: V(0, 0, 0) }, uY: { value: V(0, 0, 0) }, uSlab: { value: 1 } });
  /* CT: a window of grays between air and bone */
  const ct = film({ ...place(), uWin: { value: 0 }, uBed: { value: -9 } }, `${where} uniform float uWin, uBed;
    void main() { vec4 s = texture2D(tSum, vU) / uSlab, q = textureLod(tSum, vU, 1.) / uSlab; float bone = clamp(s.a, 0., 1.4), h = s.r, soft = h - bone * 5.; vec3 p = spot(vU) / uK; vec2 px = vU * uPx;
      float in1 = smoothstep(.2, .7, h); h += in1 * (.10 * (n3(p * 2.6) - .5) + .07 * (n3(p * 7.) - .5)) * (1. - bone); h += bone * .9 * (n3(p * 9.) - .5); h += (h - q.r) * .22;
      float v = uWin < .5 ? (h < 1.5 ? mix(.03, .47, smoothstep(.02, 1.25, h)) : mix(.47, 1., smoothstep(1.5, 5.2, h))) : uWin < 1.5 ? smoothstep(.1, 7., h) : smoothstep(-.05, .75, h) * .9;
      float r = length(vU - .5); v += (n2(px * .7) + n2(px * .31 + 4.) - 1.) * (.05 + .02 * (1. - r)); v += .006 * sin(r * 380.) * in1;
      float bed = abs(length((vU - vec2(.5, uBed + 1.35)) * vec2(1., 1.)) - 1.35); v = max(v, .42 * smoothstep(.0045, .001, bed) * step(uBed, .9) * step(abs(vU.x - .5), .36)); v = max(v, .3 * smoothstep(.004, .001, abs(bed - .018)) * step(vU.y, .4) * step(abs(vU.x - .5), .35));
      v *= smoothstep(.5, .497, r); gl_FragColor = vec4(vec3(clamp(v, 0., 1.)) * vec3(.98, .99, 1.), 1.); }` );
  /* MRI: water and fat bright, bone and air black */
  const mri = film({ ...place(), uKind: { value: 0 } }, `${where} uniform float uKind;
    float sig(vec2 u, float l) { vec4 s = textureLod(tSum, u, l) / uSlab; return max(s.g, 0.); }
    void main() { vec3 p = spot(vU) / uK; vec2 px = vU * uPx; vec2 w = .0016 * vec2(n3(p * 1.7) - .5, n3(p * 1.7 + 7.) - .5) * 4.; float a = sig(vU + w, .4), b = sig(vU, 2.6), g = sig(vU + vec2(0., .055), 2.) * .05; float in1 = smoothstep(.12, .34, a);
      float m = n3(p * vec3(2.2, 5., 2.2)) * .5 + n3(p * 5.5) * .3 + n3(p * 12.) * .2; a += in1 * (.3 * (m - .5) + .05 * pow(1. - abs(2. * n3(p * vec3(1.6, 2.6, 1.1) + 3.) - 1.), 6.)); a += (a - b) * .5; a = mix(a, uKind > .5 ? pow(a, 1.7) * 1.35 : a, 1.); a = max(a, 0.) + g;
      a *= 1.12 - .5 * dot(vU - .5, vU - .5) * 2.; float n1 = n2(px * .55) - .5, n4 = n2(px * .55 + 31.) - .5; a = sqrt(a * a + .0025 + .03 * a * n1 + .004 * (n1 * n1 + n4 * n4)) + .06 * n1 * (.3 + a); a = a / (1. + .38 * a) * 1.18; gl_FragColor = vec4(vec3(clamp(a - .035, 0., 1.)), 1.); }` );
  /* Ultrasound: a fan of beams that walk down through the slice, bounce at edges and die behind bone and air */
  const echo = film({ ...place(), uFan: { value: 0.62 }, uDeep: { value: 0.94 }, uGain: { value: 1 }, uPress: { value: 1 }, uView: { value: V(0.5, 0.5, 1) } }, `${where} uniform vec3 uView; uniform float uFan, uDeep, uGain, uPress;
    void main() { vec2 w = uView.xy + (vU - .5) / uView.z, q = vec2((w.x - .5) * 1.0, 1.06 - w.y); float r = length(q), a = atan(q.x, q.y); if (abs(a) > uFan || r < .1 || r > 1.03) { gl_FragColor = vec4(.012, .014, .018, 1.); return; }
      float dep = (r - .1) / .93; vec2 dir = vec2(sin(a), -cos(a)); vec2 u0 = vec2(.5, 1.06), u = u0 + dir * (.1 + dep * .93 * uDeep); float loss = 0., st = (r - .1) / 26.; for (int i = 0; i < 26; i++) { vec4 s = textureLod(tSum, u0 + dir * (.1 + st * (float(i) + .5) * uDeep), 1.) / uSlab; loss += st * (max(s.a, 0.) * 24. + smoothstep(.55, .1, s.r) * step(.08, s.b) * 9. + .55); }
      vec4 s = textureLod(tSum, u, .6) / uSlab; vec2 e = dir * .009; vec4 s1 = textureLod(tSum, u - e, 1.) / uSlab, s2 = textureLod(tSum, u + e, 1.) / uSlab; float edge = abs(s2.b - s1.b) + .5 * abs(s2.r - s1.r); vec3 p = spot(u) / uK;
      float tis = max(s.b, 0.), j = uTime * .35, sp = n2(vec2(a * 74. + j, r * 120.)) * .55 + n2(vec2(a * 130. - j, r * 205. + 5.)) * .45; sp = pow(sp, 2.1) * 2.9; float v = tis * (.1 + .8 * sp) * (.35 + 1.3 * n3(p * vec3(1.6, 3.4, 1.6))) + edge * (.75 + .6 * sp) + .015 * sp;
      v *= exp(-loss * 1.05) * (1. + dep * 1.5) * uGain * uPress; v += .05 * sp * (1. - dep) * smoothstep(.12, 0., dep) * 6.; v = 1. - exp(-1.75 * v); v = pow(v, 1.12); v += .02 * (h2(floor(vU * uPx * .5) + fract(uTime) * 91.) - .5); v *= smoothstep(uFan, uFan - .02, abs(a)); gl_FragColor = vec4(vec3(clamp(v, 0., 1.)) * vec3(.93, .97, 1.), 1.); }` );
  function develop(m, from, to, set = {}) { const u = m.uniforms; if (u.uView && !set.uView) u.uView.value.set(0.5, 0.5, 1); u.tSum.value = from.texture; u.uPx.value.set(to ? to.width : 512, to ? to.height : 512); for (const k in set) { const v = u[k]; if (v.value?.isVector2) v.value.set(...set[k]); else if (v.value?.isVector3) v.value.copy(set[k]); else v.value = set[k]; } quad.material = m; run(pane, flat, to); }
  /** Where the corners of the picture lie in the body, for the grain of the tissue. */
  function corners(view, deep) { aim(view); const e = cam.matrixWorld.elements, X = V(e[0], e[1], e[2]), Y = V(e[4], e[5], e[6]), D = V(-e[8], -e[9], -e[10]); return { uO: view.at.clone().addScaledVector(D, deep), uX: X.multiplyScalar(view.half * (view.wide || 1)), uY: Y.multiplyScalar(view.half) }; }

  /* ── The turning 3D picture of the CT ────────────────────────────── */
  const bones = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uRelief: { value: relief }, uShell: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 1e3) }, uFade: { value: 1 }, uGlow: { value: V(0, 0, 0) }, uGlowR: { value: 0 }, uScale: { value: 1 } }, transparent: true,
    vertexShader: 'attribute vec2 tag; attribute vec4 w; varying vec3 vP, vN, vE; varying vec2 vU; varying float vT, vD; void main() { vP = position; vN = normalMatrix * normal; vU = uv; vT = tag.y; vD = w.x; vec4 q = modelViewMatrix * vec4(position, 1.); vE = q.xyz; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform mat3 normalMatrix; uniform sampler2D uRelief; uniform float uShell, uFade, uGlowR, uScale; uniform vec4 uCut; uniform vec3 uGlow; varying vec3 vP, vN, vE; varying vec2 vU; varying float vT, vD; ${NOISE}
      void main() { bool shell = vT > .5; if (dot(vP, uCut.xyz) > uCut.w) discard; if (shell != (uShell > .5)) discard; vec3 n = normalize(vN), e = normalize(-vE); if (!gl_FrontFacing) n = -n; vec3 P = vP / uScale; float g = n3(P * 5.) * .5 + n3(P * 13.) * .3 + n3(P * 31.) * .2, dip = 0.;
        if (shell && vT < 1.5 && vU.y > -.5) { vec3 r = texture2D(uRelief, vU).rgb; vec2 px = vec2(1. / 700.); vec3 r1 = texture2D(uRelief, vU + vec2(px.x, 0.)).rgb, r2 = texture2D(uRelief, vU + vec2(0., px.y)).rgb; if (vT > 1.1) r.r = r1.r = r2.r = 0.; float a = r.r + r.g * .8 - r.b * .7; vec2 d = vec2(r1.r + r1.g * .8 - r1.b * .7 - a, r2.r + r2.g * .8 - r2.b * .7 - a); n = normalize(n + (normalMatrix * vec3(d.x, 0., -d.y)) * .9); dip = r.r * .5 + r.g * .35; }
        vec3 q = vec3(n3(P * 6. + 1.) - .5, n3(P * 6. + 5.) - .5, n3(P * 6. + 9.) - .5); n = normalize(n + q * .28);
        float f = max(dot(n, e), 0.), k = max(dot(n, normalize(vec3(-.45, .75, .6))), 0.), b = max(dot(n, normalize(vec3(.8, -.1, .35))), 0.); vec3 ivory = mix(vec3(.86, .66, .46), vec3(1., .95, .84), smoothstep(.15, .85, g + .12)); if (vD < 0.) ivory = vec3(.2, .06, .04); else if (vD > 7.5) ivory = vec3(1., .98, .9); else if (vD < 4.4 && !shell) ivory *= vec3(.98, .84, .72);
        vec3 c = ivory * (.16 + .74 * k + .2 * b * vec3(.75, .85, 1.) + .26 * f); c *= mix(.42, 1., smoothstep(0., .5, f)); c *= 1. - dip * .62; c += pow(max(dot(reflect(-normalize(vec3(-.45, .75, .6)), n), e), 0.), 22.) * .22; if (!gl_FrontFacing) c *= .55;
        if (uGlowR > 0.) { float d = length(vP - uGlow) / uGlowR; c = mix(c, vec3(1., .42, .3), .55 * smoothstep(1., .55, d)); } gl_FragColor = vec4(pow(c, vec3(1.02)), uFade); }` });
    return { relief, target, prepare, dose, measure, develop, corners, xray, ct, mri, echo, bones, run, aim, exact, sum, view: cam, flat, NOISE };
}
