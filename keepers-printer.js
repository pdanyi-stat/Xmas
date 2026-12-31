/* ════════════════════════════════════════════════════════════════════
   THE WORKSHOP
   A 3D printer on the south wall of the treatment room. She picks what to make, its style
   and its color, watches it grow layer by layer, puts the pieces together with her finger,
   and tries it on the turtle. The pieces are the same ones the turtle then wears.
   ════════════════════════════════════════════════════════════════════ */
import { maker } from './clinic-maker.js?v=3';
export const PLASTICS = [['Orange', '#ff8a4c'], ['Yellow', '#ffd23f'], ['Green', '#7ccf5a'], ['Blue', '#4aa8ea'], ['Purple', '#a77bea'], ['Pink', '#ff7fb0'], ['Rainbow', 'rainbow', ['#ff6a6a', '#ffa64f', '#ffdf55', '#74d874', '#5ab8f5', '#ab88f2', '#ff8cc4']],
  /* Saved wheels know their colors by the place in this list: new ones only at the end, never in between. */
  ['Red', '#ee4444'], ['Mint', '#8ee8cb'], ['White', '#f8f6ef'], ['Black', '#30343d'], ['Gold', 'gold', ['#d99a1c', '#ffe08a', '#d99a1c']], ['Silver', 'silver', ['#98a4b0', '#f2f6fa', '#98a4b0']], ['Sunset', 'sunset', ['#ffd457', '#ff9646', '#ff6d7a', '#c86fc0']], ['Ocean', 'ocean', ['#2a86c8', '#38cfc9', '#d6fbf2', '#38cfc9', '#2a86c8']], ['Candy', 'candy', ['#ff6474', '#fff6f2', '#ff6474', '#fff6f2', '#ff6474']], ['Melon', 'melon', ['#3da34a', '#f4fbd8', '#ff7a88', '#ff7a88', '#f4fbd8', '#3da34a']], ['Tortoise', 'tortoise', ['#6a3a1a', '#d08a38', '#5a3018', '#c57a2a']],
  ['Glow green', 'glow', ['#8ff04a', '#e2ffb8', '#8ff04a']], ['Glow blue', 'moon', ['#4fd8f8', '#d4faff', '#4fd8f8']], ['Galaxy', 'galaxy', ['#1b1d5c', '#7a34ac', '#2a2a86', '#12487e']], ['Fairy', 'fairy', ['#ff86c8', '#ffd9f2', '#f3a5f5']], ['Ice', 'ice', ['#8fd3f7', '#f2fcff', '#a5dff9']], ['Mermaid', 'mermaid', ['#2ccbb9', '#5aa2ee', '#a184ee']]];
/** The order on the buttons, six on a page: plain, more plain and shiny, many colors, glowing and glittering. */
const ORDER = [7, 0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 6, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], SHELF = [0, 1, 2, 3, 4, 5, 6, 18, 20];
export function printer(k) {
  const { THREE, c, F, V, K, W, T, group, ward, screen, buttons, blob, walkTo, say, ride, turtle, hands, box, soft, lathe, put, limb } = k, { clamp, lerp } = THREE.MathUtils, { player } = c, z1 = W.z1, TOP = F + 0.9, P = { x: 17.98, z: z1 - 0.33, bed: F + 1.0, w: 0.24 }, MAT = { x: 17.02, z: z1 - 0.34, y: TOP + 0.012 }, SOLID = [16.0, 18.5, z1 - 0.64, z1], ease = q => q * q * (3 - 2 * q); let B = null;
  const COLORS = PLASTICS, S = { phase: 'pick', what: k.tale?.()?.S.done.has('foot') ? 'cart' : 'foot', style: { foot: 'paw', cart: 'flower' }, color: { foot: [0], cart: [3, 3, 5] }, part: 0, page: { s: 0, c: 0 }, t: 0, fast: false, parts: [], hold: null, beads: [], lift: 0, bent: 0 }, SIZE = { foot: 0.056, cart: 0.024 }, cut = { value: 1e3 };
  const stand = () => ({ x: 17.25, z: z1 - 1.72 - (c.camera.aspect < 1 ? 0.25 : 0), yaw: Math.PI, pitch: -0.09 }), here = () => Math.hypot(player.x - stand().x, player.z - stand().z) < 0.8 && Math.cos(player.yaw) < -0.6, tint = q => COLORS[S.color[S.what][q === 'strap' ? 2 : q === 'frame' ? 1 : 0] ?? 0][1], two = () => S.what === 'cart' && tint('frame') !== tint('wheelL') ? tint('frame') : '', make = (q, m) => turtle.piece(q, S.style[S.what], m, undefined, tint(q)), later = () => !!k.tale()?.free, sick = () => k.sick?.();
  const NAMES = { cup: 'cup', spring: 'spring', sole: 'sole', frame: 'frame', wheelL: 'wheel', wheelR: 'wheel', strap: 'strap' };
  const can = () => !k.tale() || k.tale().can(S.what);
  /** The sets she has printed before, without the one the turtle wears. */
  const PARTS = ['Wheels', 'Brace', 'Strap'], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), others = () => later() ? k.tale().S.sets.filter(q => !same(q, k.tale().S.made.cart)) : [];
  const swatch = q => q[2] || q[1];
  /** A row with more choices than fit gets an arrow at each end. id: s for styles, c for colors. */
  function paged(id, l, per) { if (l.length <= per + 1) return l; const n = Math.ceil(l.length / per), p = ((S.page[id] % n) + n) % n; return [['<' + id, '\u2039', false], ...l.slice(p * per, p * per + per), ['>' + id, '\u203a', false]]; }
  /** Turns to the page with what is picked now. */
  function seek() { S.page.s = Math.max(0, turtle.STYLES[S.what].findIndex(q => q[0] === S.style[S.what])) / 4 | 0; S.page.c = Math.max(0, ORDER.indexOf(S.color[S.what][S.what === 'cart' ? S.part : 0])) / 6 | 0; }
  function rows(i) {
    if (i === 3) return S.phase === 'pick' && S.what === 'cart' ? paints() : [];
    if (S.phase === 'pick' && S.what === 'cart' && i === 2) return PARTS.map((t, j) => ['p' + j, t, S.part === j, false, swatch(COLORS[S.color.cart[j]])]);
    if (S.phase === 'pick' && later() && !i) return [['none', 'New wheels', true], others().length ? ['kept', 'My other wheels', false] : null, ['print', 'Print it!', false, true]];
    if (S.kept && S.phase === 'done' && i === 1) return [['again', 'Back', false], others().length > 1 ? ['kept', 'Another set', false] : null];
    if (S.phase === 'pick') return i === 0 ? [['foot', 'A foot', S.what === 'foot'], ['cart', 'Wheels', S.what === 'cart'], can() ? ['print', 'Print it!', false, true] : ['none', S.what === 'foot' ? 'After the X-rays' : 'Later', false]] : i === 1 ? paged('s', turtle.STYLES[S.what].map(([id, t]) => ['s' + id, t, S.style[S.what] === id]), 4) : paints();
    if (i === 2) return [['none', /load|peel/.test(S.phase) ? 'Use your finger' : S.phase === 'print' ? `${Math.round((S.done || 0) * 100)}% done` : S.phase === 'build' ? 'Join the pieces on the mat' : 'Every piece fits!', false]];
    if (i === 1) return S.phase === 'print' ? [['fast', S.fast ? 'Printing fast' : 'Print faster', S.fast]] : [/load|peel/.test(S.phase) ? ['none', 'Almost there', false] : ['again', 'Start over', false]];
    return S.phase === 'load' ? [['none', 'Load the plastic', false]] : S.phase === 'peel' ? [['none', 'Take off the pieces', false]] : S.phase === 'print' ? [['none', 'Printing, layer by layer', false]] : S.phase === 'build' ? [['none', `Step ${Math.min(S.n + 1, S.plan?.length || 1)} of ${S.plan?.length || 1}`, false]] : [['wear', S.phase === 'fit' ? 'Fitting...' : 'Try it on!', false, S.phase === 'done']];
  }
  function paints() { const l = S.color[S.what], n = S.what === 'cart' ? S.part : 0; return paged('c', ORDER.map(j => ['c' + j, COLORS[j][0], l[n] === j, false, swatch(COLORS[j])]), 6); }
  function* build() {
    group(() => {
      soft(K.wood, 16.05, 18.45, TOP - 0.045, TOP, z1 - 0.6, z1, 0.01); for (const x of [16.1, 17.1, 18.34]) soft(K.white, x, x + 0.06, F, TOP - 0.045, z1 - 0.56, z1 - 0.03, 0.01); soft(K.white, 16.1, 18.4, F + 0.3, F + 0.33, z1 - 0.52, z1 - 0.03, 0.006); for (let i = 0; i < 4; i++) soft([K.mint, K.orange, K.pad, K.mint][i], 16.24 + i * 0.2, 16.4 + i * 0.2, F + 0.33, F + 0.5, z1 - 0.42, z1 - 0.12, 0.012);
      soft(K.pad, MAT.x - 0.36, MAT.x + 0.36, TOP, MAT.y, MAT.z - 0.23, MAT.z + 0.23, 0.004); soft(K.mint, 16.18, 16.62, TOP, TOP + 0.014, z1 - 0.48, z1 - 0.16, 0.006);
    }); blob(17.25, z1 - 0.3, 2.7, 0.9, 0.5);
    yield;
    B = maker(k, P, TOP); yield; rest(); yield; B.stock(SHELF.map(j => COLORS[j][1]), 18.1, F + 0.33, z1 - 0.28);
    yield;
    { const X = MAT.x; S.scr = screen(1.0, 0.62, X, F + 1.83, z1 - 0.05, Math.PI, ward, '#0d1d20'); S.scr.u.uOn.value = S.scr.u.uPad.value = 1; group(() => { soft(K.dark, X - 0.53, X + 0.53, F + 1.49, F + 2.17, z1 - 0.045, z1, 0.015); }); S.rows = [0, 1, 2, 3].map(i => buttons(1.24, 0.115, X, F + 1.415 - i * 0.122, z1 - 0.03, Math.PI, ward, () => rows(i))); }
    yield;
    k.clinic.PLACE.bench = { x: 16.4, z: z1 - 0.32, y: TOP + 0.018, yaw: Math.PI + 0.5, room: 0 }; seek(); model();
  }

  /* ── The turning picture of what she picks ───────────────────────── */
  const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1 / 0.62, 0.1, 100); world.background = new THREE.Color('#2b5a60'); { const d = new THREE.DirectionalLight('#fff6ea', 2.4); d.position.set(3, 5, 4); world.add(new THREE.HemisphereLight('#eafffb', '#456', 1.6), d); } let show = null, rt = null;
  /** The whole thing, joined, in the picked style and color. */
  function whole(what, m) { const G = new THREE.Group(); for (const q of turtle.PIECES[what]) { const p = make(q, m); if (/^wheel/.test(q)) p.position.copy(turtle.HUB(q === 'wheelL' ? 1 : -1)); G.add(p); } return G; }
  function drop(G) { G.traverse(o => o.geometry?.dispose()); G.removeFromParent(); }
  /** Beside the wheels on their brace, one wheel is shown large, so that its look can be seen well. */
  let near = null;
  function model() { if (show) drop(show); if (near) drop(near); near = null; show = new THREE.Group(); const G = whole(S.what, turtle.plastic(null)), b = new THREE.Box3().setFromObject(G), m = b.getCenter(V(0, 0, 0)), s = b.getSize(V(0, 0, 0)).length(); G.position.copy(m).negate(); show.add(G); world.add(show); cam.position.set(0, s * 0.62, s * 1.75); cam.lookAt(0, 0, 0); if (S.what === 'cart') { near = new THREE.Group(); const w = make('wheelL', turtle.plastic(null)); near.add(w); near.scale.setScalar(s * 0.15); near.position.set(-s * 0.42, 0, 0); near.rotation.set(-0.34, -Math.PI / 2 + 0.3, 0, 'XYZ'); world.add(near); show.scale.setScalar(0.78); show.position.x = s * 0.36; } B?.load(tint('wheelL'), two()); }

  /* ── Printing ────────────────────────────────────────────────────── */
  const boxOf = G => { G.updateMatrixWorld(true); return new THREE.Box3().setFromObject(G); };
  /** First she pushes the end of the thread into the head. Then the printer warms up, draws a line around the pieces, and builds them layer by layer. */
  function start() {
    clear(); S.phase = 'load'; S.t = 0; S.fast = false; B.now.thread = B.now.second = 0; B.now.want = { x: 0, y: 0.2, z: 0 }; B.now.fan = false; B.tell('Load', 'Push in the thread', 0, 'Waiting for plastic'); c.sound('click'); walkTo(stand());
    const top = V(P.x, P.bed + 0.374, P.z + 0.002), from = V(P.x + 0.1, TOP + 0.43, P.z - 0.06), from2 = V(P.x - 0.1, TOP + 0.43, P.z - 0.06); hands.start([{ kind: 'pull', time: 1.5, at: q => from.clone().lerp(top, q), text: 'Push the plastic thread into the little hole on top.', set: q => { B.now.thread = q; }, sound: 'rustle', end: () => { B.now.thread = 1; B.now.from = 0; B.now.push = 1.2; c.sound('click'); } }, two() && { kind: 'pull', time: 1.5, at: q => from2.clone().lerp(top, q), text: 'Now the second color, for the brace.', set: q => { B.now.second = q; }, sound: 'rustle', end: () => { B.now.second = 1; B.now.from = 1; B.now.push = 1.2; c.sound('click'); } }], () => ({ x: P.x + 0.02, y: P.bed + 0.4, z: P.z, yaw: Math.PI, w: 0.5, h: 0.36, from: stand(), eye: lean(P.x - 0.16, P.bed + 0.52, P.z, 0.62), slow: true }), go);
  }
  const SAYS = ['This thread changes its color as it runs.', 'This plastic soaks up light, and then it glows in the dark!', 'Tiny bits of glitter are mixed into this plastic.', 'It shines like metal, but it is still plastic.'];
  function go() {
    const what = S.what, m = S.m = turtle.plastic(null, cut), size = SIZE[what], list = turtle.PIECES[what], spots = what === 'foot' ? [[-0.135, 0], [0, 0.0], [0.135, 0]] : [[0, 0.075], [-0.1, -0.075], [0.1, -0.075], [0, 0]]; cut.value = 0; S.phase = 'print'; S.t = 0; S.lay = -1; S.wait = 3.2; S.beads = []; S.path = null; S.soft = turtle.plastic(null); S.soft.side = THREE.DoubleSide; m.side = THREE.DoubleSide; B.now.z = B.now.want.z = 0; B.bend(0);
    list.forEach((q, i) => { const g = make(q, m), G = new THREE.Group(); G.add(g); G.scale.setScalar(size); if (/^wheel/.test(q)) g.rotation.z = Math.PI / 2; if (q === 'frame') g.rotation.x = -turtle.tipped; for (const o of g.children) if (o.material !== m) o.visible = false; const b = plain(G, m), mid = b.isEmpty() ? V(0, 0, 0) : b.getCenter(V(0, 0, 0)); if (!b.isEmpty()) g.position.set(-mid.x / size, what === 'foot' ? -g.userData.low : -b.min.y / size, -mid.z / size); G.userData.home = V(P.x + spots[i][0], P.bed, P.z + spots[i][1]); G.position.copy(G.userData.home); G.visible = q !== 'strap'; ward.add(G); S.parts.push({ q, G, g, set: false, k: 0, fly: 1, pop: 0, tilt: 0 }); });
    S.cutter = B.slicer(S.parts.filter(p => p.G.visible).map(p => p.G), m, turtle.LAYER[what] * size); const bed = new THREE.Matrix4().makeTranslation(P.x, P.bed, P.z + B.now.z); S.inks = S.parts.filter(p => p.G.visible).map(p => ({ q: p.q, m: p.g.matrixWorld.clone().invert().multiply(bed), f: turtle.tint(p.q, tint(p.q)) })); S.count = S.cutter.count; S.long = S.wait + 5 + S.count * 0.42; B.now.push = 0; say(two() ? 'Two threads, two colors! The printer takes turns with them.' : SAYS[turtle.MIX[tint(S.what === 'foot' ? 'sole' : 'wheelL')]?.fx || (turtle.MIX[tint('wheelL')] ? 0 : 9)] || 'Melted plastic comes out in thin lines, and each layer sticks to the one below.');
  }
  /** Only what the printer makes counts, not the rubber and the steel. */
  function plain(G, m) { G.updateMatrixWorld(true); const b = new THREE.Box3(), v = V(0, 0, 0); G.traverse(o => { if (o.material !== m) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); }); return b; }
  const rest = () => { B.now.want = { x: 0.17, y: 0.2, z: 0 }; B.now.push = 0; B.now.fan = false; B.tell('Ready', S.what === 'foot' ? 'A foot' : 'Wheels', -1, COLORS[S.color[S.what][0]][0] + (two() ? ' and ' + COLORS[S.color.cart[1]][0].toLowerCase() : ' plastic') + (two() ? ' are loaded' : ' is loaded')); };
  /** The color of a line, as the finished piece has it in that place. */
  const at3 = V(0, 0, 0), ink = (x, y, z, n = 0) => { const p = S.inks[n]; at3.set(x, y + TOP - P.bed, z).applyMatrix4(p.m); return p.f(at3.x, at3.y, at3.z); }, linesOf = q => [...q.lines, ...q.fill].map(l => Object.assign(l, { part: q.part }));
  /** Gets the lines of the next layer ready. On the first one the nozzle draws everything. Later it draws one piece, and the others are already there. */
  function layer(i) {
    S.lay = i; const L = S.cutter.layer(i), W = S.cutter.W, h = S.cutter.high, y = P.bed - TOP + i * h, hang = o => { B.bed.add(o.o); S.beads.push(o); return o; }, old = S.beads; cut.value = i + 0.02; while (old.length > 6) old.shift().end(); if (S.path) { S.path.to(1e9); }
    if (!i) { const b = plain0(L), e = 0.012, r = [[b[0] - e, b[2] - e], [b[1] + e, b[2] - e], [b[1] + e, b[3] + e], [b[0] - e, b[3] + e], [b[0] - e, b[2] - e]], first = Object.assign([[0.2, -0.143], [-0.2, -0.143]], { part: S.inks.findIndex(q => q.q !== 'frame') }); r.part = first.part; S.skirt = B.beads([first, r], W, h, y, S.soft, ink); B.bed.add(S.skirt.o); const all = L.flatMap(linesOf); S.path = hang(B.beads(all, W * 1.1, h, y, S.soft, ink)); S.path.to(0); S.run = 0; return; }
    const n = L.length ? i % L.length : 0, others = L.filter((q, j) => j !== n).flatMap(linesOf); if (others.length) hang(B.beads(others, W, h, y, S.soft, ink)); S.path = L.length ? hang(B.beads(linesOf(L[n]), W, h, y, S.soft, ink)) : null; B.now.from = L.length && S.inks[L[n].part].q === 'frame' ? 1 : 0; S.path?.to(0); S.run = 0;
  }
  const plain0 = L => { const b = [9, -9, 9, -9]; for (const q of L) for (const l of q.lines) for (const [x, z] of l) { b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); } return b; };
  /** One moment of printing. */
  function printing(dt) {
    const n = B.now, w = n.want, v = S.fast ? 3 : 1; S.t += dt * v; const warm = clamp(S.t / S.wait, 0, 1); n.fan = S.lay > 0;
    if (S.lay < 0) { w.x = 0.2; w.y = 0.03; w.z = 0.143; const f = Math.round(lerp(72, 419, 1 - (1 - warm) ** 2) / 1); B.tell('Warming up', `Nozzle ${f} \u00b0F`, warm, 'Bed ' + Math.round(lerp(72, 140, warm)) + ' \u00b0F'); if (warm === 1) { layer(0); S.stage = 0; } return; }
    const top = S.cutter.high * (S.lay + 1), first = S.lay === 0; if (first && S.stage === 0) { S.run += dt * v * 0.62; const p = S.skirt.to(S.run); w.x = p[0]; w.z = -p[1]; w.y = top; n.push = 1.4; B.tell('Printing', 'First a test line', 0, `Layer 1 of ${S.count}`); if (S.run >= S.skirt.far) { S.stage = 1; S.run = 0; } return; }
    const len = S.path?.far || 0, need = first ? 4.2 : 0.42, speed = first ? len / need : Math.min(0.95, len / need); S.run += dt * v * Math.max(speed, 0.05); S.spent = (S.spent || 0) + dt * v; const p = S.path?.to(S.run); if (p) { w.x = p[0]; w.z = -p[1]; } w.y = top; n.push = (first ? 0.9 : 0.6) * v; if (!first) S.path && S.spent > need * 0.96 && S.path.to(1e9);
    const done = clamp((S.lay + clamp(S.spent / need, 0, 1)) / S.count, 0, 1), left = Math.ceil((1 - done) * 164); S.done = done; B.tell('Printing', `Layer ${S.lay + 1} of ${S.count}`, done, left > 59 ? `${Math.floor(left / 60)} h ${left % 60} min left` : `${left} min left`);
    if (S.spent >= need) { S.spent = 0; if (S.lay + 1 >= S.count) return ready(); layer(S.lay + 1); }
  }
  /** Done: the head moves out of the way, the bed comes forward, and she lifts off the plate and bends it, so the pieces pop loose. */
  function ready() {
    S.phase = 'peel'; cut.value = 1e3; S.m.side = THREE.FrontSide; S.beads.forEach(b => b.end()); S.beads = []; const n = B.now; n.push = 0; n.fan = false; n.want = { x: 0.2, y: Math.max(0.17, S.cutter.top + 0.05), z: -0.1 }; B.tell('Done!', 'Take off the plate', 1, 'It is warm, not hot'); c.chime([659, 784, 988]); S.lift = S.bent = 0;
    const at = (dy, dx = 0) => V(P.x + dx, P.bed + dy, P.z - 0.24), eye = () => ({ x: P.x, y: P.bed + 0.05, z: P.z - 0.1, yaw: Math.PI, w: 0.62, h: 0.42, from: stand(), eye: lean(P.x, P.bed + 0.34, P.z - 0.1, 0.66), slow: true });
    hands.start([{ kind: 'pull', time: 1.4, at: q => at(0.004 + 0.1 * q), text: 'Magnets hold the steel plate. Lift it off!', set: q => { S.lift = q; }, sound: 'swish', end: () => c.sound('tap') }, { kind: 'pull', time: 1.6, at: q => at(0.1 - 0.09 * q, 0.19), text: 'Now bend it a little. Pop!', set: q => { S.bent = q; if (q > 0.55 && !S.loose) { S.loose = 1; for (const p of S.parts) p.jump = 0.35 + 0.25 * Math.random(); c.sound('click'); } }, end: () => { c.chime([784, 988]); } }], eye, () => { S.loose = 0; lay(); });
  }
  /** Whatever lies on the bed goes with the bed, and with the plate. */
  function carry(dt) {
    if (!/print|peel/.test(S.phase)) { if (S.lift > 0) { S.lift = Math.max(0, S.lift - dt * 1.3); S.bent = Math.max(0, S.bent - dt * 3); plateAt(); } return; } plateAt();
    for (const p of S.parts) { const h = p.G.userData.home; if (!h) continue; if (p.jump > 0) p.jump = Math.max(0, p.jump - dt * 0.9); const u = p.jump > 0 ? Math.sin(p.jump * Math.PI / 0.6) : 0; p.G.position.set(h.x, h.y + 0.1 * S.lift + 0.045 * Math.max(0, u) + B.sag(h.x - P.x, S.bent) * (S.loose ? 0.5 : 1), h.z + B.now.z - 0.02 * S.lift); }
  }
  function plateAt() { B.sheet.position.set(0, B.flatY + 0.1 * S.lift, -0.02 * S.lift); if (S.bent !== S.bentWas) { S.bentWas = S.bent; B.bend(S.bent); } if (S.skirt) S.skirt.o.visible = !S.lift; }
  function clear() { if (S.old) { drop(S.old); S.old = null; } S.kept = false; S.beads.forEach(b => b.end()); S.beads = []; S.skirt?.end(); S.skirt = S.path = null; S.lift = S.bent = 0; cut.value = 1e3; for (const p of S.parts) { drop(p.G); if (p.ghost) drop(p.ghost); } S.parts = []; S.hold = null; }
  const originOf = () => { const s = SIZE[S.what]; return V(MAT.x, MAT.y, MAT.z).add(S.what === 'foot' ? V(0, 1.66 * s, 0) : V(0, 0.02 * s, 0.4 * 9 * s)); }, side = q => q.endsWith('L') ? 1 : -1, part = q => S.parts.find(p => p.q === q);
  const targetOf = q => originOf().add(/^(wheel|nut)/.test(q) ? turtle.HUB(side(q)).multiplyScalar(SIZE[S.what]) : V(0, 0, 0));
  /* The building plan. Each line is one short job: pieces to slide in, something to tighten, something to try out. */
  const PLAN = { foot: [{ parts: ['spring'], text: 'Drag the spring onto the sole. A tap on it works too.' }, { parts: ['cup'], text: 'Now the cup, on top of the spring.' }, { twist: 'ring', text: 'Turn the gold ring to lock it. Go around and around.' }, { press: true, text: 'Push it down and let go. Does it bounce back?' }],
    cart: [{ parts: ['bearL', 'bearR'], text: 'Drop a steel bearing into each wheel. Its little balls make it roll.' }, { parts: ['wheelL', 'wheelR'], text: 'Drag both wheels onto the axle.' }, { twist: 'nutL', text: 'Turn the bolt until it is tight.' }, { twist: 'nutR', text: 'Now the bolt on the other side.' }, { parts: ['strap'], text: 'Drag the soft strap over the top.' }, { flick: true, text: 'Test time! Give the wheel a good spin.' }] };
  const glow = new THREE.MeshBasicMaterial({ color: '#7dffe0', transparent: true, opacity: 0.3, depthWrite: false });
  function add(q) { const g = make(q, turtle.plastic(null)), G = new THREE.Group(); G.add(g); G.scale.setScalar(SIZE[S.what]); G.visible = false; ward.add(G); const p = { q, G, g, set: false, k: 0, fly: 1, pop: 0, tilt: 0 }; S.parts.push(p); return p; }
  /** The pieces move over to the mat. The first one lies in the middle already, the others wait in front of it. */
  function lay() {
    S.phase = 'build'; S.n = -1; S.skirt?.end(); S.skirt = null; rest(); S.plan = PLAN[S.what]; cut.value = 1e3; for (const q of turtle.BITS[S.what]) add(q); const s = SIZE[S.what], wait = { spring: [0.16, -0.08], cup: [-0.16, -0.08], wheelL: [0.115, -0.12], wheelR: [-0.115, -0.12], bearL: [0.052, -0.185], bearR: [-0.052, -0.185], strap: [0, -0.16] };
    for (const [i, p] of S.parts.entries()) { p.g.rotation.set(0, 0, 0); p.g.position.set(0, 0, 0); for (const o of p.g.children) o.visible = true; p.G.userData.home = null; p.jump = 0; p.at = targetOf(p.q); p.tilt = /^(wheel|bear)/.test(p.q) ? side(p.q) * Math.PI / 2 : 0; const b = boxOf(p.g), mid = b.getCenter(V(0, 0, 0)).sub(p.G.position); p.mid = p.tilt ? V(0, 0, 0) : mid; const w = wait[p.q]; p.from = p.G.position.clone(); if (i === 0) { p.to = p.at; p.set = true; p.fly = 0; continue; } if (!w) continue; const low = p.tilt ? -(/^wheel/.test(p.q) ? 0.3 : -0.24) * s : b.min.y - p.G.position.y; p.to = V(MAT.x + w[0] - p.mid.x, MAT.y - low + 0.001, MAT.z + w[1] - p.mid.z); p.fly = 0; if (/^(bear|strap)/.test(p.q)) { p.G.position.copy(p.to); p.fly = 1; } }
    for (const q of ['bearL', 'bearR']) { const b = part(q); if (b) b.at = part('wheel' + q.at(-1)).to.clone(); } c.chime([523, 659, 784]); stage();
  }
  /** The next job of the plan. */
  function stage() {
    S.n++; const J = S.plan[S.n]; if (!J) { S.phase = 'done'; c.chime([523, 659, 784, 1047]); return; } S.t2 = 0;
    for (const q of J.parts || []) { const p = part(q); p.G.visible = true; p.pop = 1; p.ghost = new THREE.Group(); const h = turtle.piece(q, S.style[S.what], glow, glow); h.traverse(o => { if (o.material) o.material = glow; }); p.ghost.add(h); p.ghost.scale.setScalar(SIZE[S.what] * 1.02); p.ghost.position.copy(p.at); p.ghost.rotation.z = /^bear/.test(q) ? p.tilt : 0; ward.add(p.ghost); }
    if (J.twist) { const p = part(J.twist), s = SIZE[S.what], nut = /^nut/.test(p.q), d = nut ? side(p.q) : 0, mid = () => V(p.at.x + d * 0.6 * s, p.at.y + (nut ? 0 : -0.5 * s), p.at.z); p.G.visible = true; hands.start([{ kind: 'twist', turns: 1.25, at: mid, text: J.text, set: q => { if (nut) { p.G.rotation.x = -d * q * 7.9; p.G.position.set(p.at.x + d * (1 - q) * 0.8 * s, p.at.y, p.at.z); } else { p.G.rotation.y = -q * 7.9; p.G.position.set(p.at.x, p.at.y - (1 - q) * 0.32 * s, p.at.z); } const w = Math.floor(q * 9); if (w !== p.click) { p.click = w; if (w) c.sound('click'); } }, end: () => { p.set = true; c.chime([784]); } }], nut ? view(() => mid(), d * 0.2, 0.12, -0.25, 0.2, 0.15) : view(() => mid(), 0, 0.2, -0.34, 0.26, 0.2), stage); }
    if (J.press) { const top = V(MAT.x, MAT.y + 2.1 * SIZE.foot, MAT.z), low = top.clone().setY(top.y - 0.05); hands.start([{ kind: 'press', time: 0.5, at: q => q ? low : top, text: J.text, set: squash, sound: 'tap', end: () => { S.hop = 1; c.chime([523, 784]); } }], view(() => V(MAT.x, MAT.y + 0.06, MAT.z), 0.08, 0.22, -0.5, 0.36, 0.27), stage); }
    if (J.flick) { const w = part('wheelL'); hands.start([{ kind: 'flick', at: () => w.at, text: J.text, spin: a => { S.turned = (S.turned || 0) + a; for (const q of S.parts) if (/^(wheel|bear|nut)/.test(q.q)) q.G.rotation.x += a * (q.q.endsWith('L') ? 1 : 0.35); if (S.turned > 1.6) { S.turned = 0; c.sound('tap'); } }, end: () => c.chime([659, 784, 988]) }], view(() => w.at, 0.22, 0.13, -0.3, 0.3, 0.22), stage); }
  }
  const view = (p, dx, dy, dz, w, h) => () => { const q = p(); return { x: q.x, y: q.y, z: q.z, yaw: Math.PI, w, h, from: stand(), eye: [q.x + dx, q.y + dy, q.z + dz / Math.min(1, c.camera.aspect * 1.12)], slow: true }; };
  const squash = q => { for (const p of S.parts) { p.G.scale.y = SIZE.foot * (1 - 0.24 * q); p.G.position.y = MAT.y + (p.at.y - MAT.y) * (1 - 0.24 * q); } };
  function snap(p) { p.set = true; p.G.position.copy(p.at); p.G.rotation.z = p.ghost?.rotation.z || 0; if (p.ghost) { drop(p.ghost); p.ghost = null; } p.pop = 1; c.sound('click'); if (/^bear/.test(p.q)) { const w = part('wheel' + p.q.at(-1)); w.with = p; } if (/^wheel/.test(p.q) && p.with) { p.with.G.position.copy(p.at); p.with.G.rotation.z = 0; } if (S.plan[S.n].parts.every(q => part(q).set)) stage(); }
  function wearIt() {
    if (S.phase !== 'done' || k.clinic.R.path || !can()) return; const what = S.what, name = k.tale().name();
    if (sick()) return say('Your patient comes first. The new wheels can wait.'); if (later() && !k.near()) return say(`${name} is not in the clinic now. Go and call it, then come back.`);
    S.phase = 'fit'; walkTo(stand()); k.clinic.PLACE.bench.yaw = what === 'foot' ? -1.77 : 1.77;
    const put1 = () => { turtle.wear(what, S.style[what], what === 'foot' ? tint('') : [tint('wheelL'), tint('frame'), tint('strap')]); clear(); }, then = () => { const g = turtle.gear; g.tape.visible = false; if (what === 'cart') g.foot.visible = false; else g.cart.visible = false; const again = later(); k.tale().made(what, S.style[what], ...S.color[what]); S.phase = 'pick'; S.after = 6; S.dance = 0.9; turtle.T.calm = false; turtle.act('proud'); c.chime([659, 784, 988, 1319]); say(what === 'foot' ? 'It fits! The spring helps with every step.' : again ? `Look at ${name} now! The old wheels stay here for another day.` : 'It fits! Now the wheels do the work of the missing foot.'); };
    ride('bench', () => what === 'foot' ? hands.fitFoot(stand, put1, then) : hands.fitCart(stand, move(put1), then));
  }
  /** A set of wheels goes from the mat to the place behind the turtle, and the old set, if there is one, comes to the mat. The mat shows everything larger, so the size changes a little on the way. */
  function move(put1) {
    const g = turtle.gear.cart, off = turtle.T.cartOff, big = SIZE.cart / turtle.G.scale.x, A = V(0, 0, 0), E = V(0, 0, 0), q1 = V(0, 0, 0); let R = 0;
    const way = (q, lift, out) => { q1.lerpVectors(A, E, q); q1.y += lift * Math.sin(Math.PI * q); q1.z -= out * Math.sin(Math.PI * q); return q1; };
    return { begin() {
      const was = k.tale().S.made.cart; S.what = 'cart'; A.copy(originOf()); turtle.G.updateWorldMatrix(true, false); E.copy(turtle.G.localToWorld(V(0, 0, -9))); R = k.clinic.R.yaw; let old = null;
      if (g.visible && was) { const s = S.style.cart, l = S.color.cart; S.style.cart = was[0]; S.color.cart = full(was); old = whole('cart', turtle.plastic(null)); for (const q of turtle.BITS.cart) { const p = make(q, null); p.position.copy(turtle.HUB(side(q))); old.add(p); } S.style.cart = s; S.color.cart = l; }
      put1(); S.old = old; if (old) ward.add(old);
    }, set(q) {
      way(q, 0.2, 0.02); off.copy(turtle.G.worldToLocal(q1)); g.scale.setScalar(lerp(big, 1, q)); g.rotation.y = -R * (1 - q);
      if (S.old) { way(1 - q, 0.06, 0.17); S.old.position.copy(q1); S.old.scale.setScalar(SIZE.cart * lerp(1 / big, 1, q)); S.old.rotation.y = R * (1 - q); }
    }, end() { g.scale.setScalar(1); g.rotation.y = 0; off.set(0, 0, -9); }, at: q => { if (!A.x) { A.copy(originOf()); turtle.G.updateWorldMatrix(true, false); E.copy(turtle.G.localToWorld(V(0, 0, -9))); } return way(q, 0.2, 0.02).clone(); },
    view: () => ({ x: 16.68, y: TOP + 0.09, z: z1 - 0.34, yaw: Math.PI, w: 1.12, h: 0.55, from: stand(), eye: lean(16.68, TOP + 0.42, z1 - 0.34, 0.85), slow: true }) };
  }
  /** Colors of a set in full: older sets had one color for everything and a pink strap. */
  const full = q => q.length > 2 ? q.slice(1) : [q[1], q[1], 5];
  /** An older set comes out again: it stands on the mat, all joined, ready to try on. */
  function kept() {
    const l = others(); if (!l.length || !here()) return walkTo(stand()); S.turn = ((S.turn ?? -1) + 1) % l.length; const q = l[S.turn]; S.what = 'cart'; S.style.cart = q[0]; S.color.cart = [...full(q)]; seek(); clear(); S.kept = true; S.phase = 'done'; model();
    for (const w of [...turtle.PIECES.cart, ...turtle.BITS.cart]) { const p = add(w); p.set = true; p.at = targetOf(w); if (/^bear/.test(w)) p.at = targetOf('wheel' + w.at(-1)); p.mid = V(0, 0, 0); p.G.position.copy(p.at); p.G.visible = true; p.pop = 1; }
  }
  /** What the card says while she picks, prints and builds: words, button, what it does, whether it is the next thing. */
  function guide() { return S.phase === 'pick' ? S.after > 0 ? [`How does ${k.tale().name()} look?`] : [`New wheels for ${k.tale().name()}? The arrows show more looks and colors.`, 'Print it!', start, false] : S.phase === 'print' ? [S.lay < 0 ? 'The nozzle must get very hot, to melt the plastic.' : 'One thin layer on top of the other. A real one takes hours, so we speed it up!', S.fast ? null : 'Faster', () => press('fast'), false] : S.phase === 'build' ? [S.plan[S.n]?.text || ''] : S.phase === 'done' ? [S.what === 'foot' ? 'A springy new foot, ready to try on!' : S.kept ? 'You made these before. Shall they go back on?' : 'What a racing machine! Ready to try on.', 'Try it on', wearIt] : ['']; }
  function press(id) {
    if (id === 'none' || S.phase === 'fit') return; if (!here()) walkTo(stand()); const pick = S.phase === 'pick'; if (id === 'kept') { kept(); return void c.sound('click'); } if (/^[<>]/.test(id)) { if (pick) S.page[id[1]] += id[0] === '<' ? -1 : 1; return void c.sound('click'); } if (id === 'foot' || id === 'cart') { S.what = id; seek(); } else if (id[0] === 's' && pick) S.style[S.what] = id.slice(1); else if (/^p\d/.test(id) && pick) { S.part = +id[1]; seek(); } else if (/^c\d/.test(id) && pick) S.color[S.what][S.what === 'cart' ? S.part : 0] = +id.slice(1); else if (id === 'print') return start(); else if (id === 'fast') { S.fast = true; return void c.sound('click'); } else if (id === 'again') { clear(); S.phase = 'pick'; rest(); } else if (id === 'wear') return wearIt(); c.sound('click'); model(); if (S.phase === 'pick') rest();
  }

  /* ── Every picture ───────────────────────────────────────────────── */
  function step(dt, clock) {
    if (later() && !S.mine) { S.mine = true; const q = k.tale().S.made.cart; S.what = 'cart'; if (q) { S.style.cart = q[0]; S.color.cart = [...full(q)]; } seek(); if (S.phase === 'pick') { model(); rest(); } }
    if (later() && !S.told && k.tale().S.sets.length < 2 && k.quiet() && (S.idle = (S.idle || 0) + dt) > 7) { S.told = true; say(`The printer has new threads and new wheels. Would ${k.tale().name()} like new wheels?`, 7); }
    S.rows.forEach(r => r.draw()); const close = Math.hypot(player.x - 17.2, player.z - z1) < 3.6;
    if (close && Math.cos(player.yaw) < 0.3) { rt ||= new THREE.WebGLRenderTarget(800, 496, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.colorSpace = THREE.NoColorSpace; show.rotation.y += dt * 0.7; if (near) near.children[0].rotation.x += dt * 0.5; k.sc().run(world, cam, rt); S.scr.u.tA.value = rt.texture; }
    if (S.phase === 'print' && here()) printing(dt); B.step(dt, S.phase === 'print' && S.lay >= 0); carry(dt); if (S.phase === 'print' && S.lay >= 0 && here() && (S.hum = (S.hum || 0) - dt) < 0) { S.hum = 1.6; c.sound('whirr'); }
    for (const p of S.parts) { if (S.phase === 'build') { const h = S.hold?.p === p, flat = /^(wheel|bear)/.test(p.q) && !(p.set && /^wheel/.test(p.q)) && !(h && /^wheel/.test(p.q)) && !(p.auto && /^wheel/.test(p.q)); if (p.tilt && !p.set) p.G.rotation.z += ((flat ? p.tilt : 0) - p.G.rotation.z) * (1 - Math.exp(-dt * 9)); if (p.with && !p.set) { p.with.G.position.copy(p.G.position); p.with.G.rotation.z = p.G.rotation.z; } } if (p.fly < 1) { p.fly = Math.min(1, p.fly + dt / 1.1); const q = ease(p.fly); p.G.position.lerpVectors(p.from, p.to, q); p.G.position.y += (S.n < 0 ? 0.16 : 0.05) * Math.sin(Math.PI * p.fly); } if (p.pop > 0) { p.pop = Math.max(0, p.pop - dt * 3); p.G.scale.setScalar(SIZE[S.what] * (1 + 0.12 * Math.max(0, Math.sin(p.pop * Math.PI)))); }  if (S.hold?.p === p) p.G.position.lerp(S.hold.to, 1 - Math.exp(-dt * 24)); }
    glow.opacity = 0.3 + 0.16 * Math.sin(clock * 4); if (S.hop > 0) { S.hop = Math.max(0, S.hop - dt * 1.1); if (S.phase !== 'fit' && S.what === 'foot' && S.parts.length) squash(-0.5 * S.hop * S.hop * Math.sin((1 - S.hop) * 26)); }
    if (S.dance > 0 && (S.dance -= dt) <= 0) turtle.act(turtle.gear.cart.visible ? 'wheelie' : 'dance'); if (S.after > 0 && (S.after -= dt) <= 0 && k.clinic.R.at === 'bench') { const s = k.tale().at(); if (s === 'wrap') { ride('table'); walkTo(k.tale().atTable()); } else if (s === 'ride') k.tale().firstRide(); else ride(k.tale().free ? 'floor' : 'pen'); }
  }
  const tmp = V(0, 0, 0), m1 = V(0, 0, 0), plane = new THREE.Plane(V(0, 1, 0), 0), look = V(0, 0, 0);
  const midOf = p => m1.copy(p.G.position).add(p.mid);
  const free = () => S.phase === 'build' && S.plan[S.n]?.parts ? S.plan[S.n].parts.map(part).filter(p => !p.set && p.fly === 1 && !p.auto) : [];
  /** While she builds, every drag moves a piece: the one that is nearest. The view stays where it is. */
  function grab(ray) { if (!/build|done/.test(S.phase) || !here()) return false; let best = null, d = 9; for (const p of free()) { const q = Math.sqrt(ray.distanceSqToPoint(midOf(p))); if (q < d) { d = q; best = p; } } S.hold = best ? { p: best, to: best.G.position.clone(), back: best.G.position.clone(), moved: 0, near: d } : null; if (best) { turn(ray, true); if (d < 0.1) c.sound('rustle'); } return true; }
  /** The piece goes along with her finger on a pane that faces her and runs through its place, so what she lines up by eye does line up. */
  function turn(ray, first) {
    const h = S.hold; if (!h) return; const p = h.p, goal = look.copy(p.at).add(p.mid); c.camera.getWorldDirection(plane.normal); plane.setFromNormalAndCoplanarPoint(plane.normal, goal); if (!ray.intersectPlane(plane, tmp)) return; if (first) { const e = c.camera.position, m = midOf(p).clone().sub(e), l = plane.normal.dot(goal) - plane.normal.dot(e), q = m.multiplyScalar(l / plane.normal.dot(m)).add(e); h.off = q.sub(tmp); return; } h.moved++; tmp.add(h.off);
    if (tmp.distanceTo(goal) < (/^bear/.test(p.q) ? 0.036 : 0.05)) { S.hold = null; snap(p); return; } tmp.x = clamp(tmp.x, MAT.x - 0.5, MAT.x + 0.5); tmp.y = clamp(tmp.y, MAT.y + 0.008, MAT.y + 0.4); h.to.copy(tmp).sub(p.mid);
  }
  function release() { const h = S.hold; S.hold = null; if (!h) return; const p = h.p; if (h.moved < 2) { if (h.near < 0.07) snapFly(p); else p.pop = 1; return; } p.from = p.G.position.clone(); p.to = h.back.clone(); p.fly = 0; }
  /** A plain tap on a piece helps: it goes to its place by itself. */
  function snapFly(p) { p.auto = true; p.from = p.G.position.clone(); p.to = p.at.clone(); p.fly = 0; setTimeout(() => { if (!p.set && S.parts.includes(p)) { p.fly = 1; p.auto = false; snap(p); } }, 1150); }
  function tap(ray) { for (const r of S.rows) { const b = r.hit(ray); if (b) { press(b[0]); return true; } } const near = ray.distanceSqToPoint(tmp.set(P.x, P.bed + 0.15, P.z)) < 0.07 || S.scr.hit(ray); if (near) { if (!here()) walkTo(stand()); else if (S.phase === 'print') press('fast'); return true; } return false; }
  const lean = (x, y, z, d) => [x, y, z - d / Math.min(1, c.camera.aspect * 1.05)];
  const focus = () => !here() ? null : S.after > 0 && k.clinic.R.at === 'bench' && !k.clinic.R.path ? { x: 16.4, y: TOP + 0.07, z: z1 - 0.32, yaw: Math.PI, w: 0.4, h: 0.3, from: stand(), eye: lean(16.3, TOP + 0.24, z1 - 0.32, 0.5) } : S.phase === 'print' ? { x: P.x, y: P.bed + 0.045, z: P.z - 0.02, yaw: Math.PI, w: 0.56, h: 0.36, from: stand(), eye: lean(P.x - 0.17, P.bed + 0.27, P.z, 0.6) } : S.phase === 'build' && S.what === 'cart' && S.n === 0 ? { x: MAT.x, y: MAT.y + 0.01, z: MAT.z - 0.14, yaw: Math.PI, w: 0.34, h: 0.22, from: stand(), eye: lean(MAT.x, MAT.y + 0.36, MAT.z - 0.14, 0.3) } : /build|done/.test(S.phase) && S.what === 'foot' ? { x: MAT.x, y: MAT.y + 0.06, z: MAT.z - 0.02, yaw: Math.PI, w: 0.52, h: 0.33, from: stand(), eye: lean(MAT.x, MAT.y + 0.33, MAT.z, 0.52) } : S.phase === 'build' || S.phase === 'done' ? { x: MAT.x, y: MAT.y + 0.07, z: MAT.z, yaw: Math.PI, w: 0.74, h: 0.5, from: stand(), eye: lean(MAT.x, MAT.y + 0.42, MAT.z, 0.7) } : null;
  return { choose(w) { S.what = w; seek(); model(); }, guide, stage, COLORS, rows, build, step, tap, grab, turn, release, focus, SOLID, S, P, MAT, press, stand };
}
