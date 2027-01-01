/* ════════════════════════════════════════════════════════════════════
   THE SCAN WALL
   A big touch display on the south wall of the scan room. Tap it and it fills the view, like the
   records computer; the X in its corner leaves it again. It keeps every picture ever taken of her
   animals: X-rays, CT, MRI and ultrasound, to find by animal, by trouble or by date.
   Nothing is stored: each picture is made anew from the clinic's own list (who, when, what)
   and from the same solid bodies the scanners use (clinic-bodies.js, clinic-scans.js). So a
   picture can be made bigger with two fingers, a CT or MRI can be travelled through, and the
   wand of an ultrasound can be moved again with a finger.
   "How we spotted it" tells in two small steps what was wrong and how the picture shows it,
   and says it once more in a vet's words (scan-notes.js; the sources are listed there).
   While it is open the game stands still, and only one body is kept in memory.
   ════════════════════════════════════════════════════════════════════ */
import { readCharts, chartOf } from './keepers-records.js?v=13';
import { KIND, known } from './keepers-cases.js?v=9';
import { GIANTS } from './keepers-visits.js?v=14';
import { NOTES, KINDS, noteFor } from './scan-notes.js?v=2';

const SCAN = { xray: ['X-RAY', 'X-ray'], ct: ['CT', 'CT'], mri: ['MRI', 'MRI'], echo: ['ECHO', 'Ultrasound'] };
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const day = t => { const d = new Date(t); return t < 1e11 ? 'Today' : `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const hour = t => { if (t < 1e11) return ''; const d = new Date(t), h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/** Every visit in the clinic's list that the wall can show, the newest first. Pure: the same rows give the same list. */
export function history(rows, { named = () => '', scanOf = () => '' } = {}) {
  const R = readCharts(rows), out = [];
  for (const q of R.turtle.l) {
    const m = { xray: ['xray', 'break', 'hurt'], check: ['xray', 'healing', 'healing'], scan: ['ct', 'short', 'healed'] }[q.step]; if (!m) continue;
    out.push({ t: q.t, who: 'turtle', key: 'turtle', kind: 'Box turtle', name: R.turtle.name, scan: m[0], ail: 't:' + m[1], state: m[2] });
  }
  for (const v of R.all) {
    if (v.what === 'bath') continue;
    if (v.id === 'wagon') { const g = GIANTS[v.ail]; if (g) out.push({ t: v.t, who: 'wagon', key: 'g:' + g[0], kind: g[0], name: '', scan: KINDS.wagon[v.ail]?.scan || '', ail: 'w:' + v.ail, what: v.ail }); continue; }
    const ail = known(v.id, v.ail), C = chartOf(v.id, ail), back = v.what === 'back';
    out.push({ t: v.t, who: v.id, i: v.i, key: v.id + ':' + v.i, kind: C.kind || KIND[v.id]?.[1] || v.id, name: named(v.id, v.i), scan: scanOf(v.id, ail), ail, back });
  }
  return out.sort((a, b) => b.t - a.t);
}

export function scanWall(k) {
  const { THREE, c, F, V, K, I } = k, { clamp, lerp, smoothstep: S } = THREE.MathUtils, TAU = Math.PI * 2;
  const AT = { x: 16.71, y: F + 1.81, w: 2.3, h: 2.3 * 448 / 768 };                 // the glass, between the skeleton poster and the door
  const W = { on: false, rows: null, list: [], cur: null, tab: 'date', menu: true, tell: false, step: 0, vet: false, well: false, made: false, lite: false };
  const P = { geo: null, well: null, of: null, mode: '', modes: [], d: 0, v: 0, turn: [0.6, 0.35], dirty: true, stale: true, t: 0, lag: 0, reveal: 1, wide: 1, kind: '' };
  const Z = { x: 0.5, y: 0.5, k: 1, vx: 0, vy: 0, to: null }, R = { x: 0.5, y: 0.5, k: 1 };
  const G = {}, E = {}; let glass = null, idle = null, sig = '', last = 0, clock = 0, restT = 0, lay = null, shift = 0;
  const sc = () => k.sc(), ill = () => k.ill();

  /* ── What there is to show ───────────────────────────────────────── */
  const whoOf = (id, ail) => { const w = ill()?.of?.(id, ail); if (w && w.len && !w.pts) w.make(w); return w; };
  const scanOf = (id, ail) => { const s = whoOf(id, ail)?.scan; return SCAN[s] ? s : ''; };
  const named = (id, i) => { const key = KIND[id]?.[0]; return key && c.named?.({ k: key, i, c: '' }) || ''; };
  const rows = () => W.rows || k.rows();
  function read() {
    const l = history(rows(), { named, scanOf });
    if (!l.length) l.push({ t: 0, who: 'sample', key: 'sample', kind: 'Box turtle', name: 'A healthy one', scan: 'xray', ail: 't:well', state: 'well', sample: true });
    W.list = l; return l;
  }
  const title = e => e.name ? `${e.name}` : e.kind, under = e => e.name ? e.kind : '';
  const note = e => noteFor(e), chart = e => e.who === 'wagon' ? (GIANTS[e.what] ? chartOf('wagon', e.what) : null) : e.who === 'turtle' || e.who === 'sample' ? null : chartOf(e.who, e.ail), label = e => (e.back ? 'Check: ' : '') + (note(e)?.name || cap(chart(e)?.saw || 'A visit'));

  /* ── The display in the room ─────────────────────────────────────── */
  function build({ scan, group, box, soft }) {
    const z = I.z1, x0 = AT.x - AT.w / 2, x1 = AT.x + AT.w / 2, y0 = AT.y - AT.h / 2, y1 = AT.y + AT.h / 2, b = 0.03;
    group(() => {
      soft(K.black, x0 - b, x1 + b, y0 - b, y1 + b, z - 0.045, z, 0.012);                    // the thin dark case
      box(K.gray, AT.x - 0.3, AT.x + 0.3, y0 + 0.1, y1 - 0.2, z - 0.016, z);            // its wall mount
      soft(K.steel, x0 + 0.1, x1 - 0.1, y0 - b - 0.006, y0 - b, z - 0.04, z - 0.012, 0.002);   // a slim light bar below
    }, scan);
    const cv = document.createElement('canvas'); cv.width = 1344; cv.height = 784; idle = { cv, g: cv.getContext('2d'), t: c.toTexture(cv, true, false) };
    glass = new THREE.Mesh(new THREE.PlaneGeometry(AT.w, AT.h), new THREE.MeshBasicMaterial({ map: idle.t, toneMapped: false, fog: false }));
    glass.position.set(AT.x, AT.y, z - 0.0465); glass.rotation.y = Math.PI; scan.add(glass); W.made = true; face(true);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(AT.w * 0.5, AT.h * 0.016), new THREE.MeshBasicMaterial({ color: 0x6ff3ea, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); beam.rotation.y = Math.PI; scan.add(beam);
    glass.onBeforeRender = () => { const t = (performance.now() / 5200) % 1, u = t < 0.5 ? t * 2 : 2 - t * 2, e = u * u * (3 - 2 * u); beam.position.set(AT.x + (548 / 768 - 0.5) * -AT.w, AT.y + (0.5 - (44 + e * 352) / 448) * AT.h, z - 0.0472); };   // the picture sits right of the middle on the canvas; the glass faces north, so that is toward smaller x
    let tries = 0; const soon = () => { if (!scan.parent && tries) return; try { if (!first() && ++tries < 6 && !idle.pic) setTimeout(soon, 1500); } catch { /* later */ } }; setTimeout(soon, 900);
    document.fonts?.load?.('600 40px Fredoka').then(() => face(true));
  }
  /** Keeps a small copy of a developed picture for the idle glass. t: a render target of bytes. */
  function keep(t, title, tag) {
    try { const w = t.width, h = t.height, px = new Uint8Array(w * h * 4); c.renderer.readRenderTargetPixels(t, 0, 0, w, h, px); const big = document.createElement('canvas'); big.width = w; big.height = h; const id = new ImageData(new Uint8ClampedArray(px.buffer), w, h); big.getContext('2d').putImageData(id, 0, 0);
      const S = 640, cv = idle.pic || (idle.pic = document.createElement('canvas')); cv.width = Math.round(S * w / h); cv.height = S; const g = cv.getContext('2d'); g.setTransform(1, 0, 0, -1, 0, S); g.drawImage(big, 0, 0, cv.width, S); idle.of = [title, tag]; big.width = big.height = 1; } catch { /* the glass keeps what it had */ }
  }
  /** The first picture for the idle glass: a healthy box turtle, developed once and let go at once. */
  function first() {
    if (idle.pic || W.on || !glass?.parent?.parent || !sc() || !k.A()) return false; let g = null, a = null, b = null;
    try { const s = sc(); g = s.prepare(k.A().turtle(TURTLE.well)); const u = g.userData, m = u.mid, z = u.size, v = { from: V(0, 1, 0), up: V(0, 0, 1), at: m, half: Math.max(z.z / 2, z.x / 2 / WIDE.xray) * 1.06, wide: WIDE.xray }; a = s.target(602, 660); b = s.target(602, 660, { type: THREE.UnsignedByteType }); s.measure(g, v, a); s.develop(s.xray, a, b, { uK: u.k, uDose: s.dose(g, v), uShake: [0, 0] }); keep(b, '', 'xray'); } catch { /* no picture: the glass shows its drawing */ }
    rid(g); a?.dispose(); b?.dispose(); sig = ''; face(true); return true;
  }
  /** What the glass shows while nobody uses it: the last picture looked at, the newest visits, and how many pictures are kept. */
  function face(force) {
    if (!idle) return; const l = read(), real = l.filter(e => !e.sample), n = real.filter(e => e.scan).length, s = n + '|' + (l[0]?.t || 0) + '|' + (idle.of || ''); if (s === sig && !force) return; sig = s;
    const { g, cv } = idle, w = 768, h = 448, F1 = 'Fredoka, system-ui, sans-serif', q = g.createLinearGradient(0, 0, w, h); g.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0); q.addColorStop(0, '#07242f'); q.addColorStop(0.5, '#03121a'); q.addColorStop(1, '#06202a'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const X = 548, Y = 220, glow = g.createRadialGradient(X, Y, 20, X, Y, 330); glow.addColorStop(0, 'rgba(60,200,215,.26)'); glow.addColorStop(1, 'rgba(60,200,215,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.lineWidth = 1; for (let x = 0; x <= w; x += 24) { g.strokeStyle = `rgba(110,235,240,${x % 120 ? 0.05 : 0.12})`; g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); g.stroke(); } for (let y = 16; y <= h; y += 24) { g.strokeStyle = `rgba(110,235,240,${(y - 16) % 120 ? 0.05 : 0.12})`; g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
    // the picture, with a dial of light around it
    const ph = 352, pw = idle.pic ? Math.min(400, ph * idle.pic.width / idle.pic.height) : 330;
    g.strokeStyle = 'rgba(120,240,245,.3)'; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, 196, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(120,240,245,.5)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X, Y, 205, i * TAU / 4 + 0.35, i * TAU / 4 + 1.22); g.stroke(); }
    g.strokeStyle = 'rgba(120,240,245,.35)'; g.lineWidth = 2; for (let i = 0; i < 72; i++) { const a = i * TAU / 72, r0 = i % 6 ? 212 : 209, r1 = 217; g.beginPath(); g.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); g.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); g.stroke(); }
    if (idle.pic) { g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(idle.pic, X - pw / 2, Y - ph / 2, pw, ph); g.globalAlpha = 0.35; g.fillStyle = '#0e6f7c'; g.globalCompositeOperation = 'overlay'; g.fillRect(X - pw / 2, Y - ph / 2, pw, ph); g.restore(); }
    else { g.save(); g.translate(X, Y + 8); g.strokeStyle = 'rgba(150,245,250,.85)'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 92, 116, 0, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 66, 90, 0, 0, TAU); g.moveTo(0, -116); g.lineTo(0, 116); g.stroke(); g.restore(); }
    g.strokeStyle = '#9df6f4'; g.lineWidth = 4; g.lineCap = 'round'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = X + sx * (pw / 2 + 8), cy = Y + sy * (ph / 2 + 8); g.beginPath(); g.moveTo(cx - sx * 30, cy); g.lineTo(cx, cy); g.lineTo(cx, cy - sy * 30); g.stroke(); }
    // on the left: its name, the number of pictures kept, and the newest visits
    g.textBaseline = 'middle'; g.fillStyle = '#6ff3ea'; g.beginPath(); g.arc(36, 44, 7, 0, TAU); g.fill(); g.fillStyle = 'rgba(111,243,234,.25)'; g.beginPath(); g.arc(36, 44, 13, 0, TAU); g.fill();
    g.fillStyle = '#c8fbfa'; g.font = `600 34px ${F1}`; try { g.letterSpacing = '5px'; } catch { /* older browsers */ } g.fillText('SCAN WALL', 60, 46); try { g.letterSpacing = '0px'; } catch { /* same */ }
    g.fillStyle = '#ffffff'; g.font = `600 84px ${F1}`; g.fillText(String(n), 28, 128); const nw = g.measureText(String(n)).width; g.fillStyle = 'rgba(170,240,245,.85)'; g.font = `500 22px ${F1}`; g.fillText(n === 1 ? 'picture' : 'pictures', 40 + nw, 116); g.fillText('kept', 40 + nw, 142);
    const TAGC = { xray: ['#b4f8f6', '#62d6da'], ct: ['#ffe0a6', '#f3ac4d'], mri: ['#d9c9ff', '#a78bf0'], echo: ['#c5f7c0', '#6fd38a'] }, rowsL = real.filter(e => e.scan).slice(0, 3);
    rowsL.forEach((e, i) => { const y = 196 + i * 58; g.fillStyle = i ? 'rgba(90,220,230,.09)' : 'rgba(120,240,245,.2)'; g.beginPath(); g.roundRect(24, y, 264, 50, 13); g.fill(); if (!i) { g.strokeStyle = 'rgba(150,245,250,.55)'; g.lineWidth = 1.5; g.stroke(); }
      const tg = g.createLinearGradient(0, y + 10, 0, y + 40); tg.addColorStop(0, TAGC[e.scan][0]); tg.addColorStop(1, TAGC[e.scan][1]); g.fillStyle = tg; g.beginPath(); g.roundRect(34, y + 11, 50, 28, 8); g.fill(); g.fillStyle = '#03202a'; g.font = `600 12px ${F1}`; g.textAlign = 'center'; g.fillText(SCAN[e.scan][0], 59, y + 26); g.textAlign = 'left';
      g.fillStyle = '#f2ffff'; g.font = `600 18px ${F1}`; let name = title(e); while (name.length > 4 && g.measureText(name).width > 188) name = name.slice(0, -2).trimEnd() + '\u2026'; g.fillText(name, 94, y + 17); g.fillStyle = 'rgba(166,223,228,.9)'; g.font = `500 14px ${F1}`; let lb = label(e); while (lb.length > 4 && g.measureText(lb).width > 188) lb = lb.slice(0, -2).trimEnd() + '\u2026'; g.fillText(lb, 94, y + 36); });
    if (!rowsL.length) { g.fillStyle = 'rgba(170,240,245,.75)'; g.font = `500 19px ${F1}`; ['Every picture from the', 'clinic is kept here.', 'Help a patient to add', 'the first one!'].forEach((t, i) => g.fillText(t, 28, 212 + i * 27)); }
    const by = 384; const pill = g.createLinearGradient(0, by, 0, by + 44); pill.addColorStop(0, '#ffe3ae'); pill.addColorStop(1, '#f5b458'); g.fillStyle = 'rgba(255,190,90,.22)'; g.beginPath(); g.roundRect(20, by - 4, 272, 52, 26); g.fill(); g.fillStyle = pill; g.beginPath(); g.roundRect(24, by, 264, 44, 22); g.fill(); g.fillStyle = '#3a2204'; g.font = `600 23px ${F1}`; g.textAlign = 'center'; g.fillText('Tap to explore', 156, by + 23);
    if (idle.pic) { g.fillStyle = 'rgba(190,246,246,.9)'; g.font = `600 14px ${F1}`; try { g.letterSpacing = '2px'; } catch { /* older browsers */ } g.fillText((idle.of[0] ? idle.of[0] + '  \u00b7  ' : 'A HEALTHY BOX TURTLE  \u00b7  ').toUpperCase() + SCAN[idle.of[1]][1].toUpperCase(), X, 434); try { g.letterSpacing = '0px'; } catch { /* same */ } } g.textAlign = 'left';
    idle.t.needsUpdate = true;
  }
  const stand = () => { const at = { ...k.before(AT.x, AT.y, I.z1 - 0.05, Math.PI, AT.w * 1.1, AT.h * 1.1, 0.9) }; at.z = Math.max(at.z, I.z1 - 2.3); return at; };   // never farther back than the free floor, however narrow the screen
  const hit = ray => { if (!glass || ray.direction.z <= 0) return false; const t = (glass.position.z - ray.origin.z) / ray.direction.z, x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t; return t > 0 && Math.abs(x - AT.x) < AT.w / 2 + 0.03 && Math.abs(y - AT.y) < AT.h / 2 + 0.03; };
  /** A tap in the scan room: on the glass she walks up to it, and it opens. */
  function tap(ray) { if (!hit(ray)) return false; const at = stand(), { player } = c; if (Math.hypot(player.x - at.x, player.z - at.z) > 0.45) k.walkTo(at, open); else open(); return true; }

  /* ── Bodies and pictures ─────────────────────────────────────────── */
  const TURTLE = { well: { neck: 0.5, well: true }, hurt: { leg: 'gone', neck: 0.5, break: 1 }, healing: { leg: 'gone', neck: 0.5, break: 0.12, heal: 0.75 }, healed: { leg: 'gone', neck: 0.5, heal: 0.22 } };
  const hurtOf = g => g.userData.pins.hurt || g.userData.pins.spots?.[0] || null;
  const rid = g => { if (g) { g.userData.bones?.dispose(); g.dispose(); } };
  function raw(e, sick) {
    if (e.who === 'turtle' || e.who === 'sample') return k.A().turtle(TURTLE[sick ? e.state : 'well']);
    if (e.who === 'wagon') return KINDS.wagon[e.what].body(G.giants, sick);
    const w = whoOf(e.who, e.ail); return w.body(sick && !e.back, w, e.i || 0);
  }
  const body = () => W.well ? (P.well ||= sc().prepare(raw(W.cur, false))) : (P.geo ||= sc().prepare(raw(W.cur, true)));
  const flatOf = e => e.who !== 'turtle' && e.who !== 'sample' && e.who !== 'wagon' ? !!whoOf(e.who, e.ail)?.flat : !!KINDS.wagon[e.what]?.flat, longOf = e => e.who !== 'turtle' && e.who !== 'sample' && e.who !== 'wagon' && !!whoOf(e.who, e.ail)?.len;
  /** The ways to look at one visit's pictures: [id, words]. */
  function modesOf(e) {
    if (e.scan === 'xray') return e.who === 'wagon' ? [] : [['dv', 'From above'], ['lat', 'From the side']];
    if (e.scan === 'ct') return [['slice', 'Slices'], ['bones', 'Skeleton'], ...(longOf(e) || e.who === 'wagon' ? [] : [['shell', 'Shell']])];
    if (e.scan === 'mri') return [['dv', 'Top to bottom'], ['cc', 'Front to back'], ['lat', 'Side to side']];
    if (e.scan === 'echo') return Object.keys(body().userData.pins.echo || {}).map(m => [m, cap(m)]);
    return [];
  }
  const WIDE = { xray: 0.82 / 0.9, ct: 1.06 / 0.82, mri: 1.06 / 0.82, echo: 1.06 / 0.82 }, SIZE = { xray: [860, 944], ct: [996, 770], mri: [996, 770], echo: [664, 512] }, H = 0.12;
  const cut = () => P.kind === 'mri' ? P.mode : flatOf(W.cur) ? 'dv' : 'cc', solid = () => P.kind === 'ct' && P.mode !== 'slice';
  /** The whole view of the body for the picture in hand, before any zooming. */
  function view(g = body()) {
    const u = g.userData, m = u.mid, s = u.size, wide = P.wide;
    if (P.kind === 'xray' && W.cur.who === 'wagon') { const up = !!KINDS.wagon[W.cur.what].up, p = u.pins.view; return { from: up ? V(0, 1, 0) : V(0, 0, 1), up: up ? V(0, 0, 1) : V(0, 1, 0), at: V(p[0], p[1], p[2]), half: p[3], wide }; }
    if (P.kind === 'xray') { const near = u.pins.view, top = P.mode === 'dv'; if (near) return { from: top ? V(0, 1, 0) : V(1, 0, 0), up: top ? V(0, 0, 1) : V(0, 1, 0), at: V(near[0], top ? m.y : Math.max(m.y, 3), near[2]), half: near[3], wide }; return top ? { from: V(0, 1, 0), up: V(0, 0, 1), at: m, half: Math.max(s.z / 2, s.x / 2 / wide) * 1.1, wide } : { from: V(1, 0, 0), up: V(0, 1, 0), at: m, half: Math.max(s.y / 2, s.z / 2 / wide) * 1.08, wide }; }
    if (P.kind === 'echo') { const e = u.pins.echo[P.mode], n = V(1, 0, 0).applyAxisAngle(V(0, 0, 1), clamp(P.v, -1.2, 1.2) * 0.35); return { from: n, up: V(0, 1, 0), at: V(...e.at).add(V(0, 0, P.v * e.half * 0.4)), half: e.half, wide }; }
    const mode = cut(); return mode === 'cc' ? { from: V(0, 0, 1), up: V(0, 1, 0), at: m, half: s.x / 2 * 0.98, wide } : mode === 'dv' ? { from: V(0, 1, 0), up: V(1, 0, 0), at: m, half: Math.max(s.x / 2, s.z / 2 / wide) * 1.05, wide } : { from: V(1, 0, 0), up: V(0, 1, 0), at: m, half: s.z / 2 / wide * 1.05, wide };
  }
  const span = (g = body()) => { const s = g.userData.size, m = cut(); return (m === 'cc' ? s.z : m === 'dv' ? s.y : s.x) / 2 * 0.94; };
  /** How deep into the body the picture lies, along its beam. */
  const deep = (g = body()) => P.kind === 'echo' ? P.d * g.userData.pins.echo[P.mode].half * 0.7 : P.kind === 'xray' ? 0 : P.d * span(g);
  /** Where the wand of an ultrasound may go. */
  const FROG = { d: [-3.7, 3.7], z: [-6.4, 4.2] }, ends = () => { const e = body().userData.pins.echo[P.mode], b = e.back || W.well && P.geo?.userData.pins.echo[P.mode]?.back || FROG; return { d: [(e.at[0] - b.d[1]) / (0.7 * e.half), (e.at[0] - b.d[0]) / (0.7 * e.half)], v: [(b.z[0] - e.at[2]) / (0.4 * e.half), (b.z[1] - e.at[2]) / (0.4 * e.half)] }; };
  /** The part of a view that region r shows. */
  const part = (v, r) => { if (r.k === 1) return v; const o = sc().corners(v, 0); return { ...v, at: v.at.clone().addScaledVector(o.uX, 2 * r.x - 1).addScaledVector(o.uY, 2 * r.y - 1), half: v.half / r.k }; };
  function targets() {
    const [w, h] = SIZE[P.kind], key = w + 'x' + h; if (G.key === key) return; for (const t of [G.sum, G.pic, G.small, G.deep]) t?.dispose(); G.key = key;
    G.sum = sc().target(w, h); G.pic = sc().target(w, h, { type: THREE.UnsignedByteType }); G.small = sc().target(w >> 1, h >> 1, { type: THREE.UnsignedByteType }); G.deep = null;
  }
  /** Makes the picture for region r into target to. */
  function develop(r, to) {
    const s = sc(), g = body(), v0 = view(g), v = part(v0, r), u = g.userData;
    if (P.kind === 'xray') { s.measure(g, v, G.sum); s.develop(s.xray, G.sum, to, { uK: u.k, uDose: s.dose(g, v0), uShake: [0, 0] }); return; }
    const d = deep(g);
    if (P.kind === 'echo') { const beat = P.mode === 'heart' ? Math.pow(Math.max(0, Math.sin(clock * 3.4)), 3) : 0; s.measure(g, v0, G.sum, [d, H], beat); s.develop(s.echo, G.sum, to, { uK: u.k, uSlab: 2 * H, uTime: clock, uFan: 0.62, uView: V(r.x, r.y, r.k), ...s.corners(v0, d) }); return; }
    s.measure(g, v, G.sum, [d, H]); const film = P.kind === 'mri' ? s.mri : s.ct;
    s.develop(film, G.sum, to, { uK: u.k, uSlab: 2 * H, ...s.corners(v, d), ...(film === s.ct ? { uBed: cut() === 'cc' ? 0.19 : 9 } : {}) });
  }
  /** The CT's turning skeleton: drawn straight from the bones. */
  function skeleton(r) {
    const s = sc(), g = body(), [w, h] = SIZE.ct; if (!G.cam) { G.cam = new THREE.PerspectiveCamera(28, P.wide, 1, 900); G.world = new THREE.Scene(); G.world.background = new THREE.Color(0.012, 0.03, 0.036); G.a = new THREE.Mesh(g.userData.bones, s.bones.clone()); G.b = new THREE.Mesh(g.userData.bones, s.bones.clone()); G.b.material.uniforms.uRelief.value = s.relief; G.b.material.uniforms.uShell.value = 1; G.a.material.uniforms.uRelief.value = s.relief; G.a.material.uniforms.uShell.value = 0; G.world.add(G.a, G.b); }
    G.deep ||= new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: W.lite ? 0 : 4 });
    G.a.geometry = G.b.geometry = g.userData.bones; const [y, p] = P.turn, z = g.userData.size, far = Math.max(z.x, z.y, z.z) * 2.5, m = g.userData.mid; G.cam.position.set(m.x + far * Math.sin(y) * Math.cos(p), m.y + far * Math.sin(p), m.z + far * Math.cos(y) * Math.cos(p)); G.cam.lookAt(m); G.b.visible = P.mode === 'shell';
    const u = G.a.material.uniforms, pin = hurtOf(g); for (const q of [G.a, G.b]) q.material.uniforms.uScale.value = g.userData.k || 1; if (pin) u.uGlow.value.set(...pin); u.uGlowR.value = W.tell && !W.well && pin && P.mode === 'bones' ? Math.max(1.2, far * 0.045) : 0;
    if (r.k > 1) G.cam.setViewOffset(w, h, w * (r.x - 0.5 / r.k), h * (1 - r.y - 0.5 / r.k), w / r.k, h / r.k); s.run(G.world, G.cam, G.deep); if (r.k > 1) G.cam.clearViewOffset();
  }
  /** Draws the picture again where she looks: whole while her fingers move, sharp for just that part when they rest. */
  function paint(sharp) {
    if (!W.cur?.scan) return; targets(); const r = sharp ? region() : { x: 0.5, y: 0.5, k: 1 };
    if (solid()) { skeleton(r); Object.assign(R, r); E.pic.uniforms.tA.value = G.deep.texture; E.pic.uniforms.tB.value = G.deep.texture; E.pic.uniforms.uBase.value = 0; return; }
    develop(r, G.pic); Object.assign(R, r); const u = E.pic.uniforms; u.tA.value = G.pic.texture;
    if (r.k === 1) { u.uBase.value = 0; P.stale = true; } else if (P.stale) { develop({ x: 0.5, y: 0.5, k: 1 }, G.small); P.stale = false; u.tB.value = G.small.texture; u.uBase.value = 1; } else u.uBase.value = 1;
  }

  /* ── Where things are on the glass ───────────────────────────────── */
  function layout() {
    const w = innerWidth, h = innerHeight, wide = w > h * 1.05, mw = wide ? clamp(w * 0.3, 250, 350) : Math.min(w * 0.82, 340), top = 62, foot = wide ? 74 : 132;
    const x0 = wide ? shift * mw * 0.56 : 0, area = { x: x0, y: top, w: w - x0, h: h - top - foot }, a = P.wide || 1.3, fit = Math.min(area.w / a, area.h), fw = fit * a, fh = fit;
    lay = { w, h, wide, mw, area, cx: area.x + area.w / 2, cy: area.y + area.h / 2, fw, fh, map: wide ? { x: w - 172, y: top + 6, s: 160 } : { x: w - 126, y: top + 6, s: 116 } }; return lay;
  }
  /** Half of what the glass shows of the picture, in parts of the picture. */
  const halfSeen = () => [lay.area.w / 2 / (lay.fw * Z.k), lay.area.h / 2 / (lay.fh * Z.k)];
  function hold() { const [hx, hy] = halfSeen(); Z.x = hx >= 0.5 ? 0.5 : clamp(Z.x, hx, 1 - hx); Z.y = hy >= 0.5 ? 0.5 : clamp(Z.y, hy, 1 - hy); }
  /** The part of the picture that must be sharp: of the picture's own shape, and just large enough to fill the glass. */
  function region() { const [hx, hy] = halfSeen(), m = Math.max(Math.min(hx, 0.5), Math.min(hy, 0.5)); if (m >= 0.5) return { x: 0.5, y: 0.5, k: 1 }; const kk = 0.5 / m, e = 0.5 / kk; return { x: clamp(Z.x, e, 1 - e), y: clamp(Z.y, e, 1 - e), k: kk }; }
  /** From a place on the glass to a place in the picture, and back. */
  const toPic = (x, y) => [Z.x + (x - lay.cx) / (lay.fw * Z.k), Z.y - (y - lay.cy) / (lay.fh * Z.k)], toGlass = (u, v) => [lay.cx + (u - Z.x) * lay.fw * Z.k, lay.cy - (v - Z.y) * lay.fh * Z.k];
  /** Where a place inside the body shows on the picture: [u, v, how far from the picture's plane]. */
  function spot(pin, g = body()) {
    if (solid()) { G.cam.updateMatrixWorld(); const q = V(...pin).project(G.cam); return [q.x / 2 + 0.5, q.y / 2 + 0.5, 0]; }
    const v = view(g), d = deep(g), o = sc().corners(v, d), h = V(...pin), off = P.kind === 'xray' ? 0 : h.clone().sub(v.at).dot(v.from.clone().normalize().negate()) - d, p = h.sub(o.uO); return [p.dot(o.uX) / o.uX.lengthSq() / 2 + 0.5, p.dot(o.uY) / o.uY.lengthSq() / 2 + 0.5, off];
  }
  /** Brings the place that was wrong into the picture: the right slice, or the wand over it. */
  function showMe() {
    const g = body(), pin = hurtOf(g); if (!pin || W.well) return;
    if (solid()) { P.turn = [0.7, 0.75]; P.dirty = true; return; }
    if (P.kind !== 'xray') { const v = view(g), hd = V(...pin).sub(v.at).dot(v.from.clone().normalize().negate()); if (P.kind === 'echo') { const l = ends(); P.d = clamp(hd / (v.half * 0.7), ...l.d); } else P.d = clamp(hd / span(g), -1, 1); }
    P.dirty = true; const s = spot(pin, g); const kk = Math.max(Z.k, 1.8), side = lay.wide && W.tell ? Math.min(190, lay.area.w * 0.2) : 0, low = !lay.wide && W.tell ? lay.area.h * 0.2 : 0; Z.to = { x: clamp(s[0], 0, 1) + side / (lay.fw * kk), y: clamp(s[1], 0, 1) - low / (lay.fh * kk), k: kk };
  }

  /* ── The glass itself: one flat picture over a dark ground, drawn by the game's own renderer ─── */
  function stage() {
    if (E.scene) return; E.scene = new THREE.Scene(); E.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    const quad = () => new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0), vs = 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    E.back = new THREE.ShaderMaterial({ depthTest: false, uniforms: { uSize: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uC: { value: V(0.5, 0.5, 0.3) } }, vertexShader: vs, fragmentShader: `uniform vec2 uSize; uniform float uTime; uniform vec3 uC; varying vec2 vU;
      void main() { vec2 p = vU * uSize, d = p - uC.xy * uSize; float r = length(d) / uSize.y, R = uC.z; vec3 c = mix(vec3(.03, .105, .135), vec3(.006, .02, .03), smoothstep(0., .95, r));
        vec2 g = abs(fract(p / 44.) - .5) * 44.; float line = smoothstep(1.1, 0., min(g.x, g.y)); c += vec3(.1, .5, .55) * line * .06 * (1. - smoothstep(.2, 1., r));
        vec2 g2 = abs(fract(p / 220.) - .5) * 220.; c += vec3(.1, .5, .55) * smoothstep(1.3, 0., min(g2.x, g2.y)) * .05 * (1. - smoothstep(.2, 1., r));
        float px = 1. / uSize.y, a = atan(d.y, d.x);                                         // rings of light around the picture, the outer one ticked like a dial and turning slowly
        c += vec3(.16, .75, .8) * smoothstep(1.6 * px, 0., abs(r - R * 1.04)) * .16;
        c += vec3(.16, .75, .8) * smoothstep(1.3 * px, 0., abs(r - R * 1.16)) * .12 * step(.5, fract((a + uTime * .05) * 3.8197 ));
        float tick = step(.82, fract((a - uTime * .02) * 19.0986)); c += vec3(.16, .75, .8) * tick * .13 * step(abs(r - R * 1.105), 4. * px);
        c += vec3(.05, .28, .32) * exp(-pow(r / (R * 1.1), 2.) * 2.2) * .5;                   // a soft glow behind the picture
        c += vec3(.08, .4, .45) * .035 * smoothstep(.985, 1., sin(vU.y * 5. - uTime * .35)); gl_FragColor = vec4(c, 1.); }` });
    E.pic = new THREE.ShaderMaterial({ depthTest: false, transparent: true, uniforms: { tA: { value: null }, tB: { value: null }, uBase: { value: 0 }, uZ: { value: V(0.5, 0.5, 1) }, uR: { value: V(0.5, 0.5, 1) }, uFit: { value: new THREE.Vector2(1, 1) }, uArea: { value: new THREE.Vector2(1, 1) }, uReveal: { value: 1 }, uOn: { value: 0 }, uTime: { value: 0 } }, vertexShader: vs,
      fragmentShader: `uniform sampler2D tA, tB; uniform vec3 uZ, uR; uniform vec2 uFit, uArea; uniform float uBase, uReveal, uOn, uTime; varying vec2 vU;
      void main() { vec2 q = uZ.xy + (vU - .5) * uArea / (uFit * uZ.z); vec2 in1 = step(abs(q - .5), vec2(.5)); float a = in1.x * in1.y * uOn; if (a < .5) discard;
        vec2 t = (q - (uR.xy - .5 / uR.z)) * uR.z, in2 = step(abs(t - .5), vec2(.5)); vec3 c = in2.x * in2.y > .5 ? texture2D(tA, t).rgb : uBase > .5 ? texture2D(tB, q).rgb : vec3(.01, .02, .03);
        float up = 1. - q.y, seen = step(up, uReveal), l = dot(c, vec3(.3, .6, .1)); c *= vec3(.9, 1., 1.07);                     // a cool light, like a film on a light box
        float glow = exp(-abs(up - uReveal) * 70.) * step(uReveal, .999), trail = exp(-max(0., uReveal - up) * 9.) * step(up, uReveal) * step(uReveal, .999);
        c = c * seen * (1. + trail * .5) + glow * vec3(.3, .95, .9) + trail * vec3(.02, .1, .1);
        vec2 P = vU * uArea, lo = max(vec2(0.), .5 * uArea + (0. - uZ.xy) * uFit * uZ.z), hi = min(uArea, .5 * uArea + (1. - uZ.xy) * uFit * uZ.z), e = min(P - lo, hi - P);   // the part of the picture that is in view, in pixels
        float fe = smoothstep(0., 26., min(e.x, e.y));                                               // its edges melt into the glass
        float al = fe * mix(.62, 1., smoothstep(.0, .16, l)) * mix(1., seen, .85) + glow;
        float L = min(46., .16 * min(hi.x - lo.x, hi.y - lo.y)), th = 2.4; vec2 n = step(e, vec2(L));                           // four corners of light hold it
        float br = max(step(e.x, th) * n.y, step(e.y, th) * n.x) * step(0., min(e.x, e.y)); c = mix(c, vec3(.55, .98, .98), br); al = max(al, br * .95);
        gl_FragColor = vec4(c, clamp(al, 0., 1.)); }` });
    E.map = new THREE.ShaderMaterial({ depthTest: false, transparent: true, uniforms: { tA: { value: null }, uOn: { value: 0 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D tA; uniform float uOn; varying vec2 vU; void main() { float v = texture2D(tA, vU).r; vec2 d = abs(vU - .5); float f = smoothstep(.5, .44, max(d.x, d.y)); gl_FragColor = vec4(vec3(.25, .95, .95) * v * 1.25 + vec3(.01, .05, .06), uOn * f * .92); }' });
    E.mBack = new THREE.Mesh(quad(), E.back); E.mPic = new THREE.Mesh(quad(), E.pic); E.mMap = new THREE.Mesh(quad(), E.map); for (const m of [E.mBack, E.mPic, E.mMap]) { m.frustumCulled = false; E.scene.add(m); } E.mPic.renderOrder = 1; E.mMap.renderOrder = 2;
  }
  /** The little map of the whole body: seen from above, or from the side when the slices lie flat. */
  function bodyMap() {
    const use = !!W.cur?.scan && P.kind !== 'xray' && !solid(); E.map.uniforms.uOn.value = use ? 1 : 0; if (!use) return; const g = body(), side = P.kind !== 'echo' && cut() === 'dv', key = (W.well ? 'w' : 'h') + (side ? 's' : 't'); if (G.mapOf === key) return; G.mapOf = key;
    const s = sc(), u = g.userData, m = u.mid, z = u.size, v = side ? { from: V(1, 0, 0), up: V(0, 1, 0), at: m, half: Math.max(z.y, z.z) / 2 * 1.12, wide: 1 } : { from: V(0, 1, 0), up: V(0, 0, 1), at: m, half: Math.max(z.x, z.z) / 2 * 1.12, wide: 1 };
    G.mapSum ||= s.target(256, 256); G.mapPic ||= s.target(256, 256, { type: THREE.UnsignedByteType }); s.measure(g, v, G.mapSum); s.develop(s.xray, G.mapSum, G.mapPic, { uK: u.k, uDose: s.dose(g, v), uShake: [0, 0] }); E.map.uniforms.tA.value = G.mapPic.texture; G.mapView = v; G.mapSide = side;
  }
  /** From a place in the body to a place on the little map, 0 to 1. */
  const onMap = p => { const o = sc().corners(G.mapView, 0), q = p.clone().sub(o.uO); return [q.dot(o.uX) / o.uX.lengthSq() / 2 + 0.5, q.dot(o.uY) / o.uY.lengthSq() / 2 + 0.5]; };
  /** A finger on the little map moves the slice or the wand there. */
  function mapTo(x, y) {
    const M = lay.map, a = clamp((x - M.x) / M.s, 0, 1), b = clamp(1 - (y - M.y) / M.s, 0, 1), o = sc().corners(G.mapView, 0), p = o.uO.clone().addScaledVector(o.uX, 2 * a - 1).addScaledVector(o.uY, 2 * b - 1), g = body(), u = g.userData;
    if (P.kind === 'echo') { const e = u.pins.echo[P.mode], l = ends(); P.d = clamp((e.at[0] - p.x) / (0.7 * e.half), ...l.d); P.v = clamp((p.z - e.at[2]) / (0.4 * e.half), ...l.v); }
    else { const v = view(g), hd = p.sub(v.at).dot(v.from.clone().normalize().negate()); P.d = clamp(hd / span(g), -1, 1); }
    P.dirty = true;
  }

  /* ── Choosing ────────────────────────────────────────────────────── */
  async function choose(e, quiet) {
    if (!e) return; if (e.who === 'wagon' && e.scan && !G.giants) { try { const m = await import('./giants-inside.js?v=4'); G.giants = m.inside(THREE, k.A()); } catch { e = { ...e, scan: '' }; } if (!W.on) return; }
    rid(P.geo); rid(P.well); P.geo = P.well = null; G.mapOf = ''; W.cur = e; W.well = false; W.step = 0; W.vet = false;
    P.kind = e.scan; P.wide = WIDE[e.scan] || 1.3; P.d = 0; P.v = 0; P.turn = [0.6, 0.35]; P.t = 0; P.stale = true; Object.assign(Z, { x: 0.5, y: 0.5, k: 1, vx: 0, vy: 0, to: null });
    if (e.scan) { try { body(); P.modes = modesOf(e); P.mode = P.modes[0]?.[0] || ''; if (e.scan === 'ct' && !flatOf(e) && !longOf(e) && e.who !== 'wagon') P.mode = 'slice'; if (e.scan === 'echo') { P.mode = P.modes.find(m => m[0] === 'tummy')?.[0] || P.mode; const l = ends(); P.d = clamp(0.75, ...l.d); } if (e.scan !== 'xray' && hurtOf(body()) && !e.back) aimAtHurt(); } catch (err) { console.warn('scan wall', err); W.cur = e = { ...e, scan: '' }; P.kind = ''; } }
    if (!e.scan) { P.modes = []; P.mode = ''; }
    P.reveal = 0; P.dirty = true; E.pic.uniforms.uOn.value = e.scan ? 1 : 0; layout(); if (!quiet) c.sound?.('click'); ui(); if (!lay.wide && !quiet) setMenu(false);
  }
  /** A slice or a wand starts where the trouble lies, so that the first picture already shows it. */
  function aimAtHurt() { const g = body(), pin = hurtOf(g), v = view(g), hd = V(...pin).sub(v.at).dot(v.from.clone().normalize().negate()); if (P.kind === 'echo') { const l = ends(); P.d = clamp(hd / (v.half * 0.7), ...l.d); } else if (!solid()) P.d = clamp(hd / span(g), -1, 1); }
  function setMode(m) { if (m === P.mode) return; P.mode = m; P.d = 0; P.v = 0; G.mapOf = ''; P.stale = true; Object.assign(Z, { x: 0.5, y: 0.5, k: 1, vx: 0, vy: 0, to: null }); if (P.kind === 'echo') { const l = ends(); P.d = clamp(P.d, ...l.d); P.v = clamp(P.v, ...l.v); } if (P.kind !== 'xray' && !solid() && hurtOf(body()) && !W.cur.back && !W.well && m !== 'heart') aimAtHurt(); P.reveal = 0; P.dirty = true; c.sound?.('click'); ui(); }
  function setWell(on) { if (W.well === on) return; W.well = on; if (P.kind === 'echo') { if (on) { W.well = false; const a = body().userData.pins.echo[P.mode], x = a.at[0] - P.d * a.half * 0.7, z = a.at[2] + P.v * a.half * 0.4; W.well = true; const b = body().userData.pins.echo[P.mode]; P.keep = [P.d, P.v]; P.d = (b.at[0] - x) / (0.7 * b.half); P.v = (z - b.at[2]) / (0.4 * b.half); /* the wand rests on the same place of the healthy body */ } else if (P.keep) [P.d, P.v] = P.keep; } G.mapOf = ''; P.stale = true; P.dirty = true; P.reveal = 0; c.sound?.('click'); ui(); }
  function setMenu(on) { W.menu = on; D.root.classList.toggle('menu-off', !on); }

  /* ── The frame around it: a menu of glass, words and buttons ──────── */
  const D = {};
  const CSS = `
#scanwall{position:fixed;inset:0;z-index:40;color:#dffbfb;font:500 17px/1.3 Fredoka,"IBM Plex Sans",system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;opacity:0;transition:opacity .28s ease;-webkit-tap-highlight-color:transparent}
#scanwall.on{opacity:1}body.scanwall-open>:not(#scanwall):not(#view):not(script):not(style){visibility:hidden!important}#scanwall[hidden]{display:none}
#scanwall button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;touch-action:manipulation}
#scanwall .sw-touch{position:absolute;inset:0}
#scanwall .sw-glass{background:linear-gradient(160deg,rgba(30,78,94,.56),rgba(8,30,42,.5));border:1px solid rgba(130,235,245,.34);border-radius:20px;box-shadow:inset 0 1px 0 rgba(220,255,255,.12),inset 0 0 24px rgba(80,220,230,.06),0 12px 40px rgba(0,0,0,.4)}
html:not(.lite) #scanwall .sw-glass{-webkit-backdrop-filter:blur(9px) saturate(1.25);backdrop-filter:blur(9px) saturate(1.25)}
#scanwall .sw-cap{font-weight:600;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#8fe9ee}
#scanwall .sw-top{position:absolute;left:0;right:0;top:0;height:56px;display:flex;align-items:center;gap:12px;padding:0 10px 0 16px;pointer-events:none}
#scanwall .sw-top .sw-brand{font-weight:600;font-size:15px;letter-spacing:.2em;color:#8fe9ee;white-space:nowrap;display:flex;align-items:center;gap:9px}
#scanwall .sw-top .sw-brand i{width:9px;height:9px;border-radius:50%;background:#6ff3ea;box-shadow:0 0 10px #6ff3ea;animation:swbeat 2.4s ease-in-out infinite}
@keyframes swbeat{50%{opacity:.35}}
#scanwall .sw-top .sw-now{flex:1;min-width:0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:18px}
#scanwall .sw-top .sw-now b{font-weight:600;color:#fff}#scanwall .sw-top .sw-now span{color:#9fdfe4;margin-left:8px;font-size:15px}
#scanwall .sw-x{pointer-events:auto;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;flex:none}
#scanwall .sw-x svg{width:22px;height:22px;stroke:#eaffff;stroke-width:3;stroke-linecap:round;fill:none}
#scanwall .sw-x:active{transform:scale(.92)}
#scanwall .sw-menu.sw-glass{background:linear-gradient(160deg,rgba(24,66,82,.74),rgba(6,26,38,.7))}html.lite #scanwall .sw-menu.sw-glass{background:linear-gradient(160deg,rgba(22,60,75,.86),rgba(6,26,38,.84))}@media (orientation:portrait){#scanwall .sw-menu.sw-glass,html.lite #scanwall .sw-menu.sw-glass{background:linear-gradient(160deg,rgba(20,56,70,.95),rgba(6,24,34,.95))}}
#scanwall .sw-menu{position:absolute;left:10px;top:62px;bottom:10px;width:var(--mw);display:flex;flex-direction:column;transition:transform .34s cubic-bezier(.2,.85,.25,1),opacity .3s;will-change:transform}
#scanwall.menu-off .sw-menu{transform:translateX(calc(-100% - 14px));opacity:.2;visibility:hidden;transition:transform .34s cubic-bezier(.2,.85,.25,1),opacity .3s,visibility 0s .34s}
#scanwall .sw-tabs{display:flex;margin:10px 10px 6px;padding:4px;border-radius:14px;background:rgba(4,20,28,.45);position:relative;flex:none}
#scanwall .sw-tabs button{flex:1;height:40px;border-radius:11px;font-weight:600;font-size:15px;color:#a9e6ea;position:relative;z-index:1;transition:color .2s}
#scanwall .sw-tabs button[aria-pressed=true]{color:#04222b}
#scanwall .sw-tabs .sw-pill{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);border-radius:11px;background:linear-gradient(#a8f7f4,#5fd9dc);box-shadow:0 0 16px rgba(110,240,240,.45);transition:transform .3s cubic-bezier(.2,.85,.25,1)}
#scanwall .sw-list{flex:1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:2px 8px 14px;scrollbar-width:none;mask-image:linear-gradient(#0000,#000 14px,#000 calc(100% - 22px),#0000);-webkit-mask-image:linear-gradient(#0000,#000 14px,#000 calc(100% - 22px),#0000)}
#scanwall .sw-list::-webkit-scrollbar{display:none}
#scanwall .sw-sec{margin:12px 8px 5px;display:flex;align-items:center;gap:8px}#scanwall .sw-sec::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(130,235,245,.4),transparent)}
#scanwall .sw-grp{display:flex;width:100%;align-items:center;gap:10px;text-align:left;padding:10px 10px;margin-top:6px;border-radius:14px;background:rgba(90,220,230,.07);min-height:52px}
#scanwall .sw-grp .sw-n{margin-left:auto;font-weight:600;font-size:13px;color:#04222b;background:#8fe9ee;border-radius:10px;padding:1px 8px;flex:none}
#scanwall .sw-grp .sw-car{width:9px;height:9px;border-right:2.5px solid #8fe9ee;border-bottom:2.5px solid #8fe9ee;transform:rotate(-45deg);transition:transform .25s;flex:none;margin:0 3px}
#scanwall .sw-grp[aria-expanded=true] .sw-car{transform:rotate(45deg)}
#scanwall .sw-grp b{font-weight:600;display:block}#scanwall .sw-grp small{display:block;color:#9fdfe4;font-size:13.5px}
#scanwall .sw-kids{overflow:hidden;display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s cubic-bezier(.2,.85,.25,1)}#scanwall .sw-kids>div{min-height:0}
#scanwall .sw-grp[aria-expanded=true]+.sw-kids{grid-template-rows:1fr}
#scanwall .sw-it{display:flex;width:100%;align-items:center;gap:10px;text-align:left;padding:8px 10px;border-radius:14px;min-height:54px;position:relative;transition:background .2s,transform .12s}
#scanwall .sw-it:active{transform:scale(.975)}
#scanwall .sw-it[aria-current=true]{background:linear-gradient(90deg,rgba(120,240,245,.26),rgba(120,240,245,.06));box-shadow:inset 0 0 0 1px rgba(150,245,250,.5)}
#scanwall .sw-it[aria-current=true]::before{content:"";position:absolute;left:-2px;top:12px;bottom:12px;width:4px;border-radius:3px;background:#8ff7f4;box-shadow:0 0 12px #6ff3ea}
#scanwall .sw-it .sw-tag{flex:none;width:48px;height:30px;border-radius:9px;display:grid;place-items:center;font-weight:600;font-size:11.5px;letter-spacing:.06em;color:#03202a;background:linear-gradient(#b4f8f6,#62d6da)}
#scanwall .sw-it .sw-tag.ct{background:linear-gradient(#ffe0a6,#f3ac4d)}#scanwall .sw-it .sw-tag.mri{background:linear-gradient(#d9c9ff,#a78bf0)}#scanwall .sw-it .sw-tag.echo{background:linear-gradient(#c5f7c0,#6fd38a)}
#scanwall .sw-it .sw-tag.none{background:rgba(140,200,210,.16);color:#9fdfe4;font-size:16px}
#scanwall .sw-it b{font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#scanwall .sw-it small{display:block;color:#a6dfe4;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#scanwall .sw-it .sw-tx{min-width:0;flex:1}#scanwall .sw-it time{flex:none;font-size:12.5px;color:#86cfd6;text-align:right}
#scanwall .sw-it.dim b{color:#b7dfe3;font-weight:500}
#scanwall .sw-handle{position:absolute;left:calc(var(--mw) + 16px);top:50%;width:30px;height:84px;margin-top:-42px;border-radius:15px;display:grid;place-items:center;transition:left .34s cubic-bezier(.2,.85,.25,1)}
#scanwall.menu-off .sw-handle{left:8px}#scanwall .sw-handle i{width:9px;height:9px;border-left:3px solid #bff6f6;border-bottom:3px solid #bff6f6;transform:rotate(45deg);margin-left:4px;transition:transform .3s}
#scanwall.menu-off .sw-handle i{transform:rotate(225deg);margin-left:-4px}
#scanwall .sw-foot{position:absolute;right:12px;bottom:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100% - 24px);pointer-events:none}
#scanwall .sw-foot>*{pointer-events:auto}
#scanwall .sw-seg{display:flex;padding:4px;gap:2px;border-radius:16px}
#scanwall .sw-chip{height:46px;padding:0 15px;border-radius:13px;font-weight:600;font-size:15.5px;color:#c9f3f5;white-space:nowrap;transition:background .2s,color .2s,transform .12s}
#scanwall .sw-chip:active{transform:scale(.95)}
#scanwall .sw-chip[aria-pressed=true]{color:#04222b;background:linear-gradient(#a8f7f4,#5fd9dc);box-shadow:0 0 14px rgba(110,240,240,.4)}
#scanwall .sw-chip.sw-ask[aria-pressed=true]{background:linear-gradient(#ffe3ae,#f5b458);box-shadow:0 0 14px rgba(255,190,90,.45)}
#scanwall .sw-solo{border-radius:16px;padding:4px}
#scanwall .sw-map{position:absolute;width:var(--ms);height:var(--ms);border-radius:16px;border:1px solid rgba(130,235,245,.45);box-shadow:0 0 22px rgba(60,200,210,.18),inset 0 0 18px rgba(80,220,230,.08);overflow:hidden}
#scanwall .sw-map .sw-cap{position:absolute;left:8px;top:5px;font-size:10px;pointer-events:none}
#scanwall .sw-map .sw-ln{position:absolute;background:#ffc46b;box-shadow:0 0 10px #ffb454;border-radius:2px;pointer-events:none}
#scanwall .sw-map .sw-dot{position:absolute;width:18px;height:18px;margin:-9px;border-radius:50%;border:3px solid #ffc46b;box-shadow:0 0 12px #ffb454;pointer-events:none}
#scanwall .sw-ring{position:absolute;width:10px;height:10px;pointer-events:none;opacity:0;transition:opacity .3s}
#scanwall .sw-ring.on{opacity:1}
#scanwall .sw-ring i{position:absolute;left:50%;top:50%;width:var(--r);height:var(--r);margin:calc(var(--r)/-2);border-radius:50%;border:3px solid #ffc46b;box-shadow:0 0 14px rgba(255,180,84,.8),inset 0 0 10px rgba(255,180,84,.35);animation:swring 1.9s ease-in-out infinite}
#scanwall .sw-ring.more i{border-width:2px;border-style:dashed;animation:none;opacity:.8}
@keyframes swring{50%{transform:scale(1.09)}}
#scanwall .sw-away{position:absolute;min-height:46px;padding:9px 16px;border-radius:14px;font-weight:600;font-size:15px;color:#ffe3ae;transform:translate(-50%,-50%)}
#scanwall .sw-tell{position:absolute;right:12px;width:min(370px,calc(100% - 24px));padding:13px 15px 12px;transition:transform .32s cubic-bezier(.2,.85,.25,1),opacity .25s;transform-origin:100% 100%}
#scanwall .sw-tell[hidden]{display:block;transform:translateY(16px) scale(.96);opacity:0;pointer-events:none}
#scanwall .sw-tell h3{margin:0 0 7px;font:inherit;font-weight:600;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#ffd08a;display:flex;align-items:center;gap:8px}
#scanwall .sw-tell h3 em{margin-left:auto;font-style:normal;letter-spacing:.05em;color:#9fdfe4;text-transform:none;font-size:13px}
#scanwall .sw-tell p{margin:0;font-size:18px;line-height:1.34;color:#f2ffff}
#scanwall .sw-tell .sw-vet{margin-top:9px;padding:8px 10px;border-radius:12px;background:rgba(4,20,28,.5);font-size:14.5px;line-height:1.36;color:#bfeef2;display:none}
#scanwall .sw-tell.vet-on .sw-vet{display:block}
#scanwall .sw-tell .sw-vet b{display:block;font-size:10.5px;letter-spacing:.16em;color:#8fe9ee;font-weight:600;margin-bottom:2px}
#scanwall .sw-tell .sw-row{display:flex;gap:8px;margin-top:11px;align-items:center}
#scanwall .sw-tell .sw-row .sw-chip{height:42px;background:rgba(120,235,245,.12);font-size:15px;padding:0 13px}
#scanwall .sw-tell .sw-row .sw-chip.sw-go{margin-left:auto;color:#04222b;background:linear-gradient(#ffe3ae,#f5b458)}
#scanwall .sw-tell .sw-row .sw-chip[aria-pressed=true]{color:#04222b;background:linear-gradient(#a8f7f4,#5fd9dc)}
#scanwall .sw-card{position:absolute;padding:18px 20px;width:min(430px,calc(100% - 40px));transform:translate(-50%,-50%)}
#scanwall .sw-card h2{margin:0 0 3px;font:inherit;font-weight:600;font-size:21px;color:#fff}
#scanwall .sw-card dl{margin:10px 0 0;display:grid;grid-template-columns:auto 1fr;gap:5px 12px;font-size:16px}#scanwall .sw-card dt{color:#8fe9ee;font-weight:600;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;padding-top:4px}#scanwall .sw-card dd{margin:0;color:#eaffff}
#scanwall .sw-hint{position:absolute;left:50%;transform:translateX(-50%);padding:7px 14px;border-radius:13px;font-size:14.5px;color:#c9f3f5;white-space:nowrap;pointer-events:none;transition:opacity .5s}
@media (orientation:portrait){#scanwall .sw-top .sw-brand span{display:none}#scanwall .sw-chip{padding:0 12px;font-size:15px}#scanwall .sw-tell p{font-size:17px}}
@media (prefers-reduced-motion:reduce){#scanwall *{transition:none!important;animation:none!important}}`;
  function dom() {
    if (D.root) return; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const r = D.root = document.createElement('div'); r.id = 'scanwall'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Scan wall');
    r.innerHTML = `<div class="sw-touch"></div>
<div class="sw-map" hidden><span class="sw-cap">Body map</span><div class="sw-ln"></div><div class="sw-dot"></div></div>
<div class="sw-ring"><i></i></div>
<button class="sw-away sw-glass" hidden></button>
<div class="sw-card sw-glass" hidden></div>
<div class="sw-hint sw-glass" hidden></div>
<div class="sw-top"><div class="sw-brand"><i></i><span>SCAN WALL</span></div><div class="sw-now"></div><button class="sw-x sw-glass" aria-label="Close the scan wall"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
<div class="sw-tell sw-glass" hidden><h3><span class="sw-hd"></span><em></em></h3><p></p><div class="sw-vet"><b>The same, in vet words</b><span class="sw-vt"></span></div><div class="sw-row"><button class="sw-chip sw-nx"></button><button class="sw-chip sw-vw" aria-pressed="false">Vet words</button><button class="sw-chip sw-go">Show me</button></div></div>
<div class="sw-foot"><div class="sw-seg sw-glass sw-modes"></div><div class="sw-solo sw-glass"><button class="sw-chip sw-well" aria-pressed="false">A healthy one</button></div><div class="sw-solo sw-glass"><button class="sw-chip sw-ask sw-how" aria-pressed="false">How we spotted it</button></div></div>
<div class="sw-menu sw-glass"><div class="sw-tabs"><i class="sw-pill"></i><button data-tab="date">Dates</button><button data-tab="animal">Animals</button><button data-tab="ail">Troubles</button></div><div class="sw-list"></div></div>
<button class="sw-handle sw-glass" aria-label="Hide or show the menu"><i></i></button>`;
    document.body.appendChild(r); const $ = s => r.querySelector(s); Object.assign(D, { touch: $('.sw-touch'), now: $('.sw-now'), list: $('.sw-list'), tabs: $('.sw-tabs'), pill: $('.sw-pill'), modes: $('.sw-modes'), well: $('.sw-well'), how: $('.sw-how'), tell: $('.sw-tell'), map: $('.sw-map'), ln: $('.sw-ln'), dot: $('.sw-dot'), rings: [...r.querySelectorAll('.sw-ring')], away: $('.sw-away'), card: $('.sw-card'), hint: $('.sw-hint'), foot: $('.sw-foot') });
    $('.sw-x').addEventListener('click', close); $('.sw-handle').addEventListener('click', () => { setMenu(!W.menu); c.sound?.('click'); });
    D.tabs.addEventListener('click', e => { const t = e.target.dataset?.tab; if (t && t !== W.tab) { W.tab = t; W.open = null; c.sound?.('click'); menu(); } });
    D.list.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g != null) { W.open = W.open === b.dataset.g ? '' : b.dataset.g; c.sound?.('click'); for (const q of D.list.querySelectorAll('.sw-grp')) q.setAttribute('aria-expanded', q.dataset.g === W.open); if (W.open) setTimeout(() => { const kids = b.nextElementSibling, L = D.list, low = kids.offsetTop + kids.offsetHeight + 12 - L.clientHeight, high = b.offsetTop - 8; L.scrollTo({ top: Math.min(high, Math.max(L.scrollTop, low)), behavior: 'smooth' }); }, 330); return; } const en = W.list[+b.dataset.i]; if (en && en !== W.cur) choose(en); else if (en && !lay.wide) setMenu(false); });
    D.modes.addEventListener('click', e => { const m = e.target.dataset?.m; if (m) setMode(m); });
    D.well.addEventListener('click', () => setWell(!W.well)); D.how.addEventListener('click', () => { W.tell = !W.tell; W.step = 0; c.sound?.('click'); P.dirty = true; ui(); });
    D.tell.querySelector('.sw-nx').addEventListener('click', () => { W.step = 1 - W.step; c.sound?.('click'); ui(); }); D.tell.querySelector('.sw-vw').addEventListener('click', () => { W.vet = !W.vet; c.sound?.('click'); ui(); }); D.tell.querySelector('.sw-go').addEventListener('click', () => { showMe(); c.sound?.('click'); });
    D.away.addEventListener('click', () => { showMe(); c.sound?.('click'); });
    r.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }); addEventListener('resize', () => { if (W.on) { layout(); P.dirty = true; ui(); } });
    touch();
  }
  const itemHTML = (e, i, how) => `<button class="sw-it${e.scan ? '' : ' dim'}" data-i="${i}" aria-current="${e === W.cur}"><span class="sw-tag ${e.scan || 'none'}">${e.scan ? SCAN[e.scan][0] : '\u2013'}</span><span class="sw-tx"><b>${esc(how === 'animal' ? label(e) : title(e))}</b><small>${esc(how === 'animal' ? day(e.t) : how === 'ail' ? (under(e) ? under(e) + ' \u00b7 ' : '') + day(e.t) : (under(e) ? under(e) + ' \u00b7 ' : '') + label(e))}</small></span>${how === 'date' ? `<time>${hour(e.t)}</time>` : ''}</button>`;
  /** The list on the left: by date, by animal or by trouble. */
  function menu() {
    const l = W.list, t = W.tab; let h = ''; for (const b of D.tabs.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.tab === t); D.pill.style.transform = `translateX(${['date', 'animal', 'ail'].indexOf(t) * 100}%)`;
    if (t === 'date') { let was = ''; l.forEach((e, i) => { const d = e.sample ? 'A sample' : day(e.t); if (d !== was) { h += `<div class="sw-sec sw-cap">${d}</div>`; was = d; } h += itemHTML(e, i, 'date'); }); }
    else { const groups = new Map(); l.forEach((e, i) => { const key = t === 'animal' ? e.key : label(e).replace(/^Check: /, ''), g = groups.get(key) || groups.set(key, { key, l: [], e }).get(key); g.l.push([e, i]); }); const all = [...groups.values()].sort((a, b) => (t === 'ail' ? !!b.l.some(q => q[0].scan) - !!a.l.some(q => q[0].scan) : 0) || (t === 'animal' ? title(a.e) : a.key).localeCompare(t === 'animal' ? title(b.e) : b.key));
      if (W.open == null) W.open = all.find(g => g.l.some(q => q[0] === W.cur))?.key ?? all[0]?.key;
      for (const g of all) h += `<button class="sw-grp" data-g="${esc(g.key)}" aria-expanded="${g.key === W.open}"><i class="sw-car"></i><span><b>${esc(t === 'animal' ? title(g.e) : g.key)}</b>${t === 'animal' && under(g.e) ? `<small>${esc(under(g.e))}</small>` : ''}</span><span class="sw-n">${g.l.length}</span></button><div class="sw-kids"><div>${g.l.map(([e, i]) => itemHTML(e, i, t)).join('')}</div></div>`; }
    D.list.innerHTML = h; D.list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  }
  /** Everything but the list: the name on top, the buttons below, the words about what was wrong. */
  function ui() {
    const e = W.cur; if (!e || !D.root) return; const C = chart(e), n = note(e);
    D.now.innerHTML = `<b>${esc(title(e))}</b><span>${esc([under(e), e.sample ? '' : day(e.t), e.scan ? e.who === 'wagon' && KINDS.wagon[e.what]?.say || SCAN[e.scan][1] : ''].filter(Boolean).join(' \u00b7 '))}</span>`;
    for (const b of D.list.querySelectorAll('.sw-it')) b.setAttribute('aria-current', W.list[+b.dataset.i] === e);
    D.modes.hidden = P.modes.length < 2; D.modes.innerHTML = P.modes.map(([m, t]) => `<button class="sw-chip" data-m="${m}" aria-pressed="${m === P.mode}">${t}</button>`).join('');
    D.well.parentNode.hidden = !e.scan || e.sample || e.back || e.scan === 'echo' && longOf(e);   // a healthy snake's ultrasound shows too little to compare D.well.setAttribute('aria-pressed', W.well); 
    D.how.parentNode.hidden = !e.scan || !n; D.how.setAttribute('aria-pressed', W.tell);
    const show = W.tell && !!n && !!e.scan; D.tell.hidden = !show; if (show) { const s = W.step ? n.two : n.one; D.tell.querySelector('.sw-hd').textContent = W.step ? 'How we see it' : 'What was wrong'; D.tell.querySelector('h3 em').textContent = `${W.step + 1} of 2`; D.tell.querySelector('p').textContent = s[0]; D.tell.querySelector('.sw-vt').textContent = s[1]; D.tell.classList.toggle('vet-on', W.vet); D.tell.querySelector('.sw-vw').setAttribute('aria-pressed', W.vet); D.tell.querySelector('.sw-nx').textContent = W.step ? '\u2039 Step 1' : 'Step 2 \u203a'; D.tell.querySelector('.sw-go').hidden = !hurtOf(body()) || W.well || n.nowhere; }
    D.card.hidden = !!e.scan; if (!e.scan) { const rowsOf = C ? [['Why', C.why], ['Test', C.scan], ['Found', e.back ? C.back || 'all is well' : C.saw], ['Help', e.back ? '' : C.help], ['Next', e.back ? '' : C.next]].filter(q => q[1]) : []; D.card.innerHTML = `<div class="sw-cap">No picture for this visit</div><h2>${esc(title(e))}</h2><div style="color:#9fdfe4">${esc([under(e), day(e.t)].filter(Boolean).join(' \u00b7 '))}</div><dl>${rowsOf.map(([a, b]) => `<dt>${a}</dt><dd>${esc(cap(b))}</dd>`).join('')}</dl>`; }
    place();
  }
  /** Puts the loose pieces where the picture is now. */
  function place() {
    if (!lay || !D.root) return; const r = D.root.style; r.setProperty('--mw', lay.mw + 'px'); r.setProperty('--ms', lay.map.s + 'px'); D.map.style.left = lay.map.x + 'px'; D.map.style.top = lay.map.y + 'px';
    D.card.style.left = lay.cx + 'px'; D.card.style.top = lay.cy + 'px'; D.tell.style.bottom = (lay.wide ? 78 : 136) + 'px'; D.hint.style.top = (lay.area.y + lay.area.h - 44) + 'px'; D.hint.style.left = lay.cx + 'px';
  }
  /** The rings of light around what was wrong, the line or dot on the body map: moved every frame, never laid out anew. */
  function marks() {
    const e = W.cur, on = W.tell && e?.scan && !W.well && !e.back && !note(e)?.nowhere, g = e?.scan ? body() : null, pins = on ? [hurtOf(g)].filter(Boolean) : []; let far = null;
    D.rings.forEach((el, i) => { const p = pins[i]; if (!p) { el.classList.remove('on'); return; } const s = spot(p, g), near = Math.abs(s[2]) <= (P.kind === 'xray' || solid() ? 1e9 : view(g).half * 0.42), [x, y] = toGlass(s[0], s[1]), A = lay.area, inside = x > A.x + 8 && x < A.x + A.w - 8 && y > A.y + 8 && y < A.y + A.h - 8; if (!i && !near) far = s; el.classList.toggle('on', near && inside && P.reveal >= 1); el.style.transform = `translate3d(${x}px,${y}px,0)`; el.style.setProperty('--r', Math.round(clamp((i ? 0.07 : 0.11) * lay.fh * Z.k, 34, 260)) + 'px'); });
    const lost = !!far && on; if (D.away.hidden === lost) { D.away.hidden = !lost; if (lost) { D.away.textContent = P.kind === 'echo' ? 'Move the wand: show me where' : 'It is in another slice: show me'; D.away.style.left = lay.cx + 'px'; D.away.style.top = (lay.area.y + 76) + 'px'; } }
    const use = !!e?.scan && P.kind !== 'xray' && !solid() && G.mapView; if (D.map.hidden === !!use) D.map.hidden = !use; if (!use) return;
    const M = lay.map.s; if (P.kind === 'echo') { const en = g.userData.pins.echo[P.mode], q = onMap(V(en.at[0] - P.d * en.half * 0.7, g.userData.mid.y, en.at[2] + P.v * en.half * 0.4)); D.dot.style.display = ''; D.ln.style.display = 'none'; D.dot.style.transform = `translate3d(${q[0] * M}px,${(1 - q[1]) * M}px,0)`; }
    else { const v = view(g), p = v.at.clone().addScaledVector(v.from.clone().normalize(), -deep(g)), q = onMap(p), m = cut(), upright = G.mapSide ? false : m === 'lat'; D.dot.style.display = 'none'; D.ln.style.display = ''; Object.assign(D.ln.style, upright ? { left: '0', top: '6%', width: '3px', height: '88%', transform: `translate3d(${q[0] * M - 1.5}px,0,0)` } : { left: '6%', top: '0', width: '88%', height: '3px', transform: `translate3d(0,${(1 - q[1]) * M - 1.5}px,0)` }); }
  }

  /* ── Fingers ─────────────────────────────────────────────────────── */
  function touch() {
    const T = D.touch, at = new Map(); let g = null, tapAt = 0, tapXY = [0, 0];
    const two = () => { const [a, b] = [...at.values()]; return [Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    const zoomAt = (x, y, kk) => { const [u, v] = toPic(x, y); Z.k = clamp(kk, 1, 8); Z.x = u - (x - lay.cx) / (lay.fw * Z.k); Z.y = v + (y - lay.cy) / (lay.fh * Z.k); hold(); restT = 0; Z.to = null; };
    const inMap = (x, y) => !D.map.hidden && x >= lay.map.x && x <= lay.map.x + lay.map.s && y >= lay.map.y && y <= lay.map.y + lay.map.s;
    T.addEventListener('pointerdown', e => {
      try { T.setPointerCapture?.(e.pointerId); } catch { /* a finger that is already gone */ } at.set(e.pointerId, [e.clientX, e.clientY]); Z.vx = Z.vy = 0; Z.to = null; D.hint.style.opacity = 0;
      if (at.size === 2) { const [d, x, y] = two(); g = { two: true, d, x, y, k: Z.k, far: 99 }; return; }
      if (at.size > 2) return; g = { x: e.clientX, y: e.clientY, far: 0, t: performance.now(), map: inMap(e.clientX, e.clientY) }; if (g.map) mapTo(e.clientX, e.clientY);
    });
    T.addEventListener('pointermove', e => {
      if (!at.has(e.pointerId) || !g) return; at.set(e.pointerId, [e.clientX, e.clientY]);
      if (g.two) { if (at.size < 2) return; const [d, x, y] = two(); if (!solid()) { Z.x -= (x - g.x) / (lay.fw * Z.k); Z.y += (y - g.y) / (lay.fh * Z.k); } zoomAt(x, y, g.k * d / g.d); g.x = x; g.y = y; return; }
      const dx = e.clientX - g.x, dy = e.clientY - g.y; g.far += Math.hypot(dx, dy); g.x = e.clientX; g.y = e.clientY; if (g.map) return mapTo(g.x, g.y); if (g.far < 5 || !W.cur?.scan) return;
      const w = Math.min(lay.fh, lay.fw) * 0.5; restT = 0;
      if (solid()) { P.turn[0] -= dx / w * 1.6; P.turn[1] = clamp(P.turn[1] + dy / w * 1.2, -1.2, 1.35); P.dirty = true; }
      else if (Z.k > 1.02) { Z.x -= dx / (lay.fw * Z.k); Z.y += dy / (lay.fh * Z.k); hold(); const dt = Math.max(1, e.timeStamp - (g.ts || e.timeStamp - 16)); Z.vx = -dx / (lay.fw * Z.k) / dt * 1000; Z.vy = dy / (lay.fh * Z.k) / dt * 1000; g.ts = e.timeStamp; }
      else if (P.kind === 'echo') { const l = ends(); P.d = clamp(P.d + dx / w * 0.8, ...l.d); P.v = clamp(P.v + dy / w * 0.8, ...l.v); P.dirty = true; }
      else if (P.kind !== 'xray') { P.d = clamp(P.d + (dy + dx) / w * 0.85, -1, 1); P.dirty = true; }
    });
    const up = e => {
      if (!at.has(e.pointerId)) return; at.delete(e.pointerId); if (!g) return;
      if (g.two) { if (at.size === 1) { const [p] = [...at.values()]; g = { x: p[0], y: p[1], far: 99, t: 0 }; } else if (!at.size) g = null; restT = 0; return; }
      const now = performance.now(), quick = g.far < 9 && now - g.t < 320 && !g.map;
      if (quick && W.cur?.scan) { if (now - tapAt < 340 && Math.hypot(g.x - tapXY[0], g.y - tapXY[1]) < 40) { const [u, v] = toPic(g.x, g.y); Z.to = Z.k > 1.3 ? { x: 0.5, y: 0.5, k: 1 } : { x: clamp(u, 0, 1), y: clamp(v, 0, 1), k: 2.6 }; tapAt = 0; } else { tapAt = now; tapXY = [g.x, g.y]; } }
      if (g.ts && e.timeStamp - g.ts > 90) Z.vx = Z.vy = 0;                 // a finger that rested before it left throws nothing
      g = null;
    };
    T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up);
    T.addEventListener('wheel', e => { e.preventDefault(); if (!W.cur?.scan) return; zoomAt(e.clientX, e.clientY, Z.k * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
    W.fingers = () => at.size;
  }

  /* ── Opening, drawing, leaving ───────────────────────────────────── */
  function open() {
    if (W.on || !W.made) return; dom(); stage(); W.lite = document.documentElement.classList.contains('lite'); W.on = true; document.body.classList.add('scanwall-open'); c.pause?.(true); c.lower?.(); c.hush?.();
    const l = read(); layout(); W.menu = lay.wide; shift = W.menu ? 1 : 0; D.root.classList.toggle('menu-off', !W.menu); layout(); W.open = null; D.root.hidden = false; void D.root.offsetWidth; D.root.classList.add('on'); D.root.tabIndex = -1; D.root.focus({ preventScroll: true });
    last = 0; menu(); choose(l.find(e => e.scan) || l[0], true); D.hint.hidden = false; D.hint.style.opacity = 1; W.hintAt = clock; D.hint.textContent = 'Two fingers make it bigger. One finger travels through.'; c.chime?.([784, 1047]);
  }
  function close() {
    if (!W.on) return; W.on = false; document.body.classList.remove('scanwall-open'); D.root.classList.remove('on'); setTimeout(() => { if (!W.on) D.root.hidden = true; }, 300);
    if (W.cur?.scan && !solid() && G.pic && R.k === 1 && !W.cur.sample) keep(G.pic, W.well ? 'A healthy ' + W.cur.kind.toLowerCase() : title(W.cur), W.cur.scan);
    rid(P.geo); rid(P.well); P.geo = P.well = null; for (const key of ['sum', 'pic', 'small', 'deep', 'mapSum', 'mapPic']) { G[key]?.dispose(); G[key] = null; } G.key = G.mapOf = ''; G.mapView = null; W.cur = null; E.pic.uniforms.tA.value = E.pic.uniforms.tB.value = E.map.uniforms.tA.value = null;
    face(); c.pause?.(false); c.sound?.('click'); c.calm?.();
  }
  /** One frame of the open wall, in place of the room. now: the page's clock, in ms. */
  function draw(now) {
    if (!W.on) return; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; clock += dt; const e = W.cur, r = c.renderer;
    if (clock > W.hintAt + 5 && D.hint.style.opacity !== '0') D.hint.style.opacity = 0;
    shift += ((W.menu ? 1 : 0) - shift) * (1 - Math.exp(-dt * 12)); if (Math.abs((W.menu ? 1 : 0) - shift) < 0.002) shift = W.menu ? 1 : 0; layout();
    if (e?.scan) {
      const fingers = W.fingers?.() || 0;
      if (Z.to) { const q = 1 - Math.exp(-dt * 9); Z.k += (Z.to.k - Z.k) * q; Z.x += (Z.to.x - Z.x) * q; Z.y += (Z.to.y - Z.y) * q; hold(); restT = 0; if (Math.abs(Z.to.k - Z.k) < 0.01) { Z.k = Z.to.k; hold(); Z.to = null; } }
      else if (!fingers && (Math.abs(Z.vx) > 0.004 || Math.abs(Z.vy) > 0.004)) { Z.x += Z.vx * dt; Z.y += Z.vy * dt; const f = Math.exp(-dt * 5.5); Z.vx *= f; Z.vy *= f; const x = Z.x, y = Z.y; hold(); if (x !== Z.x) Z.vx = 0; if (y !== Z.y) Z.vy = 0; restT = 0; }
      else hold();
      P.reveal = Math.min(1, P.reveal + dt / 0.55); restT += dt; P.lag += dt;
      const want = region(), moved = Math.abs(want.k - R.k) > 1e-4 || Math.abs(want.x - R.x) > 1e-4 || Math.abs(want.y - R.y) > 1e-4, echo = P.kind === 'echo';
      if (P.dirty || (echo && P.lag > (W.lite ? 0.09 : 0.05)) || (moved && restT > 0.16)) { const sharp = restT > 0.16 || Z.k === 1 || P.dirty && !moved; if (P.dirty) P.stale = true; if (P.dirty || moved) bodyMap(); paint(sharp || echo || solid()); P.dirty = false; P.lag = 0; }
      const u = E.pic.uniforms; u.uZ.value.set(Z.x, Z.y, Z.k); u.uR.value.set(R.x, R.y, R.k); u.uFit.value.set(lay.fw, lay.fh); u.uArea.value.set(lay.area.w, lay.area.h); u.uReveal.value = P.reveal; u.uTime.value = clock;
    }
    E.back.uniforms.uSize.value.set(lay.w, lay.h); E.back.uniforms.uTime.value = clock; E.back.uniforms.uC.value.set(lay.cx / lay.w, 1 - lay.cy / lay.h, e?.scan ? Math.min(lay.fh, lay.fw, lay.area.h, lay.area.w) / 2 / lay.h : 0.28);
    E.cam.right = lay.w; E.cam.top = lay.h; E.cam.updateProjectionMatrix(); E.mBack.scale.set(lay.w, lay.h, 1); E.mPic.position.set(lay.area.x, lay.h - lay.area.y - lay.area.h, 0); E.mPic.scale.set(lay.area.w, lay.area.h, 1); E.mMap.position.set(lay.map.x, lay.h - lay.map.y - lay.map.s, 0); E.mMap.scale.set(lay.map.s, lay.map.s, 1);
    place(); marks(); const was = r.getRenderTarget(); r.setRenderTarget(null); r.render(E.scene, E.cam); r.setRenderTarget(was);
  }

  return { build, ui, tap, hit, open, close, draw, face, read, choose, setMode, setWell, setMenu, showMe, history, get on() { return W.on; }, W, P, Z, R, G, D, E, AT, stand, spot, toGlass, toPic, body, get lay() { return lay; } };
}
