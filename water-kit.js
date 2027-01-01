/* Where things meet water. Four cheap pieces, shared by every room:
     wet.bake(o)          one look straight down at the ground of a pond, once: how deep the water is at every spot and how far the nearest shore is
     wet.surface(m, s)    a water surface that thins out over shallows, darkens over deep water, laps at the shore and sends small rings away from it
     wet.band(m, o)       rock, sand or skin that is dark and shiny just above the water, with a fine bright line at the water's edge, and murky below
     wet.rings(o)         rings that spread from whatever breaks the surface, all drawn in one go
   Nothing here is worked out again from frame to frame except the ages of the rings. */
export function waterKit(THREE, renderer, time) {
  const W = { n: 0, pools: [] }, V4 = (a, b, c, d) => new THREE.Vector4(a, b, c, d);
  /** Add to a surface's own shader, after whatever it does already; a name of its own keeps two different surfaces from sharing one program. */
  const chain = (m, f) => {
    const was = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, id = ' wet' + (++W.n);
    m.onBeforeCompile = (s, r) => { if (was) was.call(m, s, r); f(s); }; m.customProgramCacheKey = () => (key ? key.call(m) : '') + id; m.userData.key = (m.userData.key || m.uuid) + id; m.needsUpdate = true; return m;
  };
  /** A small grey picture that repeats without a seam, two different ones in its red and green: the unevenness of every edge. Its dice are its own. */
  W.noise = (() => { const n = 64, px = new Uint8Array(n * n * 4); let seed = 20261231; const dice = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, S = t => t * t * (3 - 2 * t);
    for (let c = 0; c < 2; c++) { const lat = [8, 16].map(m => Float32Array.from({ length: m * m }, dice)), val = (x, y, o) => { const m = o ? 16 : 8, L = lat[o], fx = x * m / n, fy = y * m / n, i = Math.floor(fx), j = Math.floor(fy), u = S(fx - i), v = S(fy - j), g = (a, b) => L[(b % m) * m + a % m]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px[(y * n + x) * 4 + c] = Math.round(255 * Math.min(1, Math.max(0, (val(x, y, 0) * 0.65 + val(x, y, 1) * 0.35 - 0.2) / 0.6))); }
    for (let i = 3; i < px.length; i += 4) px[i] = 255; const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const WORLD = `vec4 wetW = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  wetW = instanceMatrix * wetW;
#endif
  vWetP = (modelMatrix * wetW).xyz;`;

  /** Look straight down at these shapes and note, for a grid over x0..x1 and z0..z1, the depth of the water (level y) and the way to the nearest shore.
      meshes: what the water lies on and against. walls: the rim of the grid counts as shore. ceil: nothing higher than this above the water is looked at (a ceiling). Returns what surface() needs. */
  W.bake = ({ meshes, x0, x1, z0, z1, y, n = 160, span = 0.6, reach = 0.36, deep = 0.6, walls = true, top = null, ceil = 6 }) => {
    const w = n, h = Math.max(8, Math.round(n * (z1 - z0) / (x1 - x0))), rel = new Float32Array(w * h), cell = (x1 - x0) / w;
    if (top) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) rel[j * w + i] = top(x0 + (i + 0.5) * cell, z1 - (j + 0.5) * (z1 - z0) / h) - y; }
    else {
      const rt = new THREE.WebGLRenderTarget(w, h), look = new THREE.Scene(), cam = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 0, ceil + span);
      const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { y0: { value: y - span }, k: { value: 0.5 / span } },
        vertexShader: `varying float h; void main() { vec4 p = vec4(position, 1.);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  p = modelMatrix * p; h = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`,
        fragmentShader: 'uniform float y0, k; varying float h; void main() { float v = clamp((h - y0) * k, 0., 1.) * 255.; gl_FragColor = vec4(floor(v) / 255., fract(v), 0., 1.); }' });
      cam.position.set((x0 + x1) / 2, y + ceil, (z0 + z1) / 2); cam.up.set(0, 0, -1); cam.lookAt((x0 + x1) / 2, y, (z0 + z1) / 2); cam.updateMatrixWorld(true);
      const ranges = [];
      for (const o of meshes) { if (!o?.geometry?.attributes?.position) continue; o.updateWorldMatrix(true, false); const s = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, mat, o.count) : new THREE.Mesh(o.geometry, mat); if (o.isInstancedMesh) s.instanceMatrix = o.instanceMatrix;
        s.matrixAutoUpdate = false; s.matrix.copy(o.matrixWorld); s.frustumCulled = false; look.add(s); const r = o.geometry.drawRange; ranges.push([o.geometry, r.start, r.count]); o.geometry.setDrawRange(0, Infinity); }
      const old = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(), buf = new Uint8Array(w * h * 4);
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(look, cam); renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
      renderer.setRenderTarget(old); renderer.setClearColor(col, a); for (const [g, s, c] of ranges) g.setDrawRange(s, c); rt.dispose(); mat.dispose(); for (const s of look.children) if (s.isInstancedMesh) s.dispose?.();
      for (let i = 0; i < w * h; i++) rel[i] = (buf[i * 4] + buf[i * 4 + 1] / 255) / 255 * 2 * span - span;
    }
    if (walls) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!i || !j || i === w - 1 || j === h - 1) rel[j * w + i] = Math.max(rel[j * w + i], 0.2);
    // How far to the shore: exact between a wet cell and a dry neighbour, then carried outward
    const far = reach * 1.5, d = new Float32Array(w * h).fill(far), at = (i, j) => rel[j * w + i];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = at(i, j); if (a >= 0) { d[j * w + i] = 0; continue; }
      for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + p, z = j + q; if (x < 0 || z < 0 || x >= w || z >= h) continue; const b = at(x, z); if (b >= 0) d[j * w + i] = Math.min(d[j * w + i], cell * Math.max(0.05, -a / (b - a))); } }
    const pass = (i, j, p, q, c) => { const x = i + p, z = j + q; if (x < 0 || z < 0 || x >= w || z >= h) return; const v = d[z * w + x] + c; if (v < d[j * w + i]) d[j * w + i] = v; }, s2 = cell * 1.4142;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { pass(i, j, -1, 0, cell); pass(i, j, 0, -1, cell); pass(i, j, -1, -1, s2); pass(i, j, 1, -1, s2); }
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { pass(i, j, 1, 0, cell); pass(i, j, 0, 1, cell); pass(i, j, 1, 1, s2); pass(i, j, -1, 1, s2); }
    const e = new Float32Array(w * h), C = (i, j) => d[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) e[j * w + i] = d[j * w + i] === 0 ? 0 : (C(i, j) * 4 + C(i - 1, j) + C(i + 1, j) + C(i, j - 1) + C(i, j + 1)) / 8;
    const E = (i, j) => e[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))], px = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; let gx = E(i + 1, j) - E(i - 1, j), gz = -(E(i, j + 1) - E(i, j - 1)); const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l;
      px[k] = Math.round(255 * Math.min(1, Math.max(0, -rel[j * w + i]) / deep)); px[k + 1] = Math.round(255 * Math.min(1, e[j * w + i] / reach)); px[k + 2] = Math.round(127.5 + 127.5 * gx); px[k + 3] = Math.round(127.5 + 127.5 * gz); }
    const tex = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const S = { tex, y, reach, deep, w, h, max: -Math.min(0, rel.reduce((a, b) => Math.min(a, b), 0)), box: V4(x0, z1, 1 / (x1 - x0), -1 / (z1 - z0)), rect: V4(x0, x1, z0, z1),
      /** Depth of the water and distance to the shore at a spot, for whoever wants to know (a swimmer, a test). */
      at: (x, z) => { const i = Math.min(w - 1, Math.max(0, Math.floor((x - x0) / (x1 - x0) * w))), j = Math.min(h - 1, Math.max(0, Math.floor((z1 - z) / (z1 - z0) * h))); return { deep: Math.max(0, -rel[j * w + i]), shore: e[j * w + i] }; } };
    W.pools.push(S); return S;
  };

  const SHORE = 'uniform sampler2D uShore, uShN; uniform vec4 uShoreBox, uShoreK; uniform vec3 uShoreC; uniform float uShT; varying vec3 vWetP;';
  /** A surface (the standard kind) over a baked pond. noise: any tiling grey picture. o.foam 0..1 how white the edge is, o.rings how strong the rings from the shore,
      o.clear how see-through the shallows stay, o.thick how much the deep water covers, o.tint the colour of the lapping edge, o.time a clock of the room's own. */
  W.surface = (m, S, noise, o = {}) => {
    const u = { uShore: { value: S.tex }, uShN: { value: noise }, uShoreBox: { value: S.box }, uShoreK: { value: V4(S.reach, S.deep, o.foam ?? 0.5, o.rings ?? 1) }, uShoreC: { value: new THREE.Color(o.tint || '#e9efe4') }, uShT: o.time || time };
    m.userData.shore = u; return chain(m, s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\n' + WORLD);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SHORE).replace('#include <emissivemap_fragment>', `{
        vec4 sh = texture2D(uShore, (vWetP.xz - uShoreBox.xy) * uShoreBox.zw); float dep = sh.r * uShoreK.y, dist = sh.g * uShoreK.x; vec2 dir = sh.ba * 2. - 1.;
        vec2 nn = texture2D(uShN, vWetP.xz * 1.9 + uShT * vec2(.021, .013)).xy; float n1 = nn.x, n2 = nn.y;
        float lap = .5 + .5 * sin(uShT * 1.15 + n1 * 6.283 + vWetP.x * 1.7 - vWetP.z * 1.1), edge = dist - .006 - .022 * lap * (.4 + n2);
        float wave = sin(dist * 64. - uShT * 2.7 + n1 * 4.) * exp(-dist * 8.) * smoothstep(0., .03, dist) * uShoreK.w;
        normal = normalize(normal + (viewMatrix * vec4(dir.x, 0., dir.y, 0.)).xyz * wave * .3);
        float film = smoothstep(.0, ${(o.film ?? 0.03).toFixed(3)}, dep), cover = 1. - exp(-dep * ${(o.fog ?? 4.5).toFixed(2)});
        diffuseColor.a = clamp(diffuseColor.a * mix(${(o.clear ?? 0.5).toFixed(2)}, ${(o.thick ?? 1.55).toFixed(2)}, cover), 0., .96) * film;
        float foam = (1. - smoothstep(0., .03, edge)) * smoothstep(.25, .75, n2 + .35 * lap) * uShoreK.z;
        float glint = (1. - smoothstep(.0, .012, abs(edge - .004))) * .5 * uShoreK.z;
        diffuseColor.rgb = mix(diffuseColor.rgb, uShoreC, clamp(foam + glint, 0., 1.)); diffuseColor.a = max(diffuseColor.a, clamp(foam * .5 + glint * .6, 0., .8) * smoothstep(-.004, .004, dep + .003));
      }
#include <emissivemap_fragment>`); });
  };
  /** Several baked ponds side by side in one picture, for one drawing that covers them all. Returns what W.glsl.uniforms takes, and uv(i, x, z): where pond i's spot lies in it
      (give that to every corner of the water as a number pair, and call wetRippleUv(uv, xz, n) in place of wetRipple). The ponds must share reach and deep. */
  W.atlas = list => { const w = list.reduce((a, S) => a + S.w + 2, 0), h = Math.max(...list.map(S => S.h)) + 2, px = new Uint8Array(w * h * 4), at = []; let ox = 1;
    for (const S of list) { const d = S.tex.image.data; for (let j = 0; j < S.h; j++) px.set(d.subarray(j * S.w * 4, (j + 1) * S.w * 4), ((j + 1) * w + ox) * 4); at.push(ox); ox += S.w + 2; S.tex.dispose(); }
    const tex = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; for (const S of list) S.tex = tex;
    return { tex, box: V4(0, 0, 1, 1), reach: list[0].reach, deep: list[0].deep, w, h, uv: (i, x, z) => { const S = list[i], r = S.rect; return [(at[i] + Math.min(S.w - 0.5, Math.max(0.5, (x - r.x) / (r.y - r.x) * S.w))) / w, (1 + Math.min(S.h - 0.5, Math.max(0.5, (r.w - z) / (r.w - r.z) * S.h))) / h]; } }; };
  /** The same for a hand-written water shader. Put wet.glsl.head before main(), give it wet.glsl.uniforms(S, noise, o), set wetLift when the water stands higher or lower than at the bake, then call wetRipple(xz, n) where the
      surface's tilt n is still being made, and wetEdge(xz, colour, alpha, lit) once colour and alpha are known. lit: the colour of white in this light. */
  W.glsl = { head: SHORE.replace(' varying vec3 vWetP;', '') + ` vec4 wetSh; vec2 wetNn; float wetLap, wetLift = 0.;
    void wetRippleUv(vec2 uv, vec2 xz, inout vec2 n) { wetSh = texture2D(uShore, uv); wetNn = texture2D(uShN, xz * 1.9 + uShT * vec2(.021, .013)).xy; float dist = wetSh.g * uShoreK.x;
      wetLap = .5 + .5 * sin(uShT * 1.15 + wetNn.x * 6.283 + xz.x * 1.7 - xz.y * 1.1); n += (wetSh.ba * 2. - 1.) * sin(dist * 64. - uShT * 2.7 + wetNn.x * 4.) * exp(-dist * 8.) * smoothstep(0., .03, dist) * uShoreK.w * .3; }
    void wetRipple(vec2 xz, inout vec2 n) { wetRippleUv((xz - uShoreBox.xy) * uShoreBox.zw, xz, n); }
    void wetEdge(vec2 xz, inout vec3 c, inout float a, vec3 lit) { float dep = wetSh.r * uShoreK.y + wetLift, still = 1. - smoothstep(.012, .05, abs(wetLift)), edge = wetSh.g * uShoreK.x - .006 - .022 * wetLap * (.4 + wetNn.y);
      float foam = (1. - smoothstep(0., .03, edge)) * smoothstep(.25, .75, wetNn.y + .35 * wetLap) * uShoreK.z * still, glint = (1. - smoothstep(.0, .012, abs(edge - .004))) * .5 * uShoreK.z * still;
      a *= smoothstep(0., .03, dep); c = mix(c, uShoreC * lit, clamp(foam + glint, 0., 1.)); a = max(a, clamp(foam * .5 + glint * .6, 0., .8) * smoothstep(-.004, .004, dep + .003)); }`,
    uniforms: (S, noise, o = {}) => ({ uShore: { value: S.tex }, uShN: { value: noise }, uShoreBox: { value: S.box }, uShoreK: { value: V4(S.reach, S.deep, o.foam ?? 0.5, o.rings ?? 1) }, uShoreC: { value: new THREE.Color(o.tint || '#e9efe4') }, uShT: o.time || time }) };

  /** Rock, sand, wood or skin at a pond. o.y: the water's height, a number or { value } that may move. o.rect: [x0, x1, z0, z1], only there (o.round: only in the oval that fits it). o.dark: how much darker when wet,
      o.rise: how high the wet climbs, o.murk: colour things take on under water and o.fog how soon, o.line: brightness of the fine line at the water's edge, o.bottom: nothing deeper than this is under water (the cut face of a floor behind glass).
      A surface that lies at several ponds is given slots the first time (how many ponds at most) and band() again for each further pond: there only o.y and o.rect count. */
  W.band = (m, o, slots = 1) => {
    const y = typeof o.y === 'number' ? { value: o.y } : o.y, r = o.rect || [-1e5, 1e5, -1e5, 1e5], had = m.userData.wet;
    if (had) { const i = had.n; if (i >= had.uWetBox.value.length) return m; had.uWetBox.value[i].set(...r); had.uWetO.value[i] = o.round ? 1 : 0; had.uWetB.value[i] = o.bottom ?? 99; had.ys[i] = y; had.n++; return m; }
    const u = { uWetY: { value: new Float32Array(slots).fill(-1e4) }, uWetBox: { value: Array.from({ length: slots }, (_, i) => i ? V4(1, -1, 1, -1) : V4(...r)) }, uWetO: { value: new Float32Array(slots).fill(o.round ? 1 : 0, 0, 1) }, uWetB: { value: new Float32Array(slots).fill(o.bottom ?? 99) }, uWetK: { value: V4(o.dark ?? 0.36, o.rise ?? 0.055, o.fog ?? 1.6, o.line ?? 0.1) }, uWetC: { value: new THREE.Color(o.murk || '#3a301e') }, uWetG: { value: o.gloss ?? 0.3 }, uShT: o.time || time, ys: [y], n: 1 };
    m.userData.wet = u; W.bands.push(u); return chain(m, s => { if (!s.vertexShader.includes('#include <project_vertex>') || !s.fragmentShader.includes('#include <color_fragment>')) return; for (const k of ['uWetY', 'uWetBox', 'uWetO', 'uWetB', 'uWetK', 'uWetC', 'uWetG', 'uShT']) s.uniforms[k] = u[k];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\n' + WORLD);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWetP; uniform float uWetY[${slots}], uWetO[${slots}], uWetB[${slots}], uWetG, uShT; uniform vec4 uWetBox[${slots}], uWetK; uniform vec3 uWetC; float wetK = 0., wetUp = 0.;`).replace('#include <color_fragment>', `#include <color_fragment>
      { float inb = 0., wy = 0., low = 99.; for (int i = 0; i < ${slots}; i++) { vec4 b = uWetBox[i]; vec2 q = (vWetP.xz - .5 * (b.xz + b.yw)) / (.5 * (b.yw - b.xz)); float k = step(max(abs(q.x), abs(q.y)), 1.) * step(dot(q, q) * uWetO[i], 1.); inb = max(inb, k); wy = mix(wy, uWetY[i], k); low = mix(low, uWetB[i], k); }
        float up = vWetP.y - wy - .004 * sin(uShT * 1.15 + vWetP.x * 6.1 + vWetP.z * 4.3);                                              // the water rises and falls a hair
        float ragged = .5 + .3 * sin(vWetP.x * 23. + vWetP.z * 17.) + .2 * sin(vWetP.x * 71. - vWetP.z * 53.);   // the wet climbs unevenly
        wetK = inb * (1. - smoothstep(.25, 1., up / (uWetK.y * (.45 + ragged)))); wetUp = step(-.01, up);
        float under = inb * clamp(-up * uWetK.z, 0., .82) * step(-up, low);
        diffuseColor.rgb *= 1. - uWetK.x * wetK; diffuseColor.rgb = mix(diffuseColor.rgb, uWetC, under);
        diffuseColor.rgb += inb * uWetK.w * (.6 + .4 * ragged) * exp(-pow((up - .003) / .0045, 2.)); }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, uWetG, wetK * wetUp);`); });
  };
  /** Water levels that move (a pool that fills, a tide) are copied into the surfaces once a frame; the others cost nothing. */
  W.bands = []; W.step = () => { for (const u of W.bands) for (let i = 0; i < u.n; i++) u.uWetY.value[i] = u.ys[i].value; };
  /** Rings on a surface. o.parent: where they are drawn, o.material: any plain surface (its colour is the crest's), o.max: how many at once.
      Returns { ring(x, y, z, rx, rz, yaw, strength, life, from), step(dt) }: rx, rz are how far a ring gets, from (0..1) where on that way it starts. */
  W.rings = ({ parent, material, max = 36, order = 2 }) => {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), age = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); age.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRing', age);
    material.transparent = true; material.depthWrite = false;
    chain(material, s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRing; varying vec3 vRa; varying vec2 vRg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRa = aRing; vRg = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRa; varying vec2 vRg;').replace('#include <color_fragment>', `#include <color_fragment>
      { float r = length(vRg - .5) * 2., R = mix(vRa.z, .88, 1. - (1. - vRa.x) * (1. - vRa.x)), w = (r - R) / mix(.05, .1, vRa.x), crest = exp(-w * w), dip = exp(-(w + 1.7) * (w + 1.7)), fade = (1. - vRa.x) * (1. - vRa.x) * smoothstep(0., .1, vRa.x);
        diffuseColor.rgb *= smoothstep(-.15, .15, crest - dip * .7); diffuseColor.a *= max(crest, dip * .45) * fade * vRa.y * (1. - smoothstep(.9, 1., r)); }`); });
    const m = new THREE.InstancedMesh(g, material, max), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Sc = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0), live = new Float32Array(max * 2);
    for (let i = 0; i < max; i++) m.setMatrixAt(i, none); m.frustumCulled = false; m.renderOrder = order; m.visible = false; m.matrixAutoUpdate = false; parent.add(m);
    const R = { mesh: m, n: 0, alive: 0,
      ring(x, y, z, rx = 0.3, rz = rx, yaw = 0, strength = 0.5, life = 1.6, from = 0.2) { const i = R.n++ % max; m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(up, yaw), Sc.set(rx * 2, 1, rz * 2))); m.instanceMatrix.needsUpdate = true; age.setXYZ(i, 0, strength, from); live[i * 2] = life; live[i * 2 + 1] = 1; },
      step(dt) { let n = 0; for (let i = 0; i < max; i++) { if (!live[i * 2 + 1]) continue; const a = age.getX(i) + dt / live[i * 2]; if (a >= 1) { live[i * 2 + 1] = 0; age.setXY(i, 1, 0); m.setMatrixAt(i, none); m.instanceMatrix.needsUpdate = true; } else { age.setX(i, a); n++; } } if (n || R.alive) age.needsUpdate = true; R.alive = n; m.visible = n > 0; } };
    return R;
  };
  return W;
}
