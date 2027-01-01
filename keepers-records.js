/* ════════════════════════════════════════════════════════════════════
   THE MEDICAL RECORDS
   The same old green computer as in the hall, on a corner desk in the clinic. It knows every
   animal that was ever here: when, why it came, what the scan showed and what helped. Nothing
   new is saved: every page is read from the clinic's own list. A visit of today is typed in,
   key by key, the first time she opens the computer after it.
   ════════════════════════════════════════════════════════════════════ */
import { SIGNS, signOf, needs } from './keepers-needs.js?v=13';
import { KIND, PAGE } from './keepers-cases.js?v=9';
import { dueBack, GIANTS, waiting } from './keepers-visits.js?v=14';
/** What the page of a visit says. A later ailment of the same kind goes in as 'boa eyecap'; its row then ends with that word. */
export const CHART = {
  gila: { kind: 'Gila monster', why: 'limped on a front leg', scan: 'X-ray', saw: 'two thin arm bones broken', help: 'soft wrap and a splint', next: 'the splint stays on for months' },
  frog: { kind: 'Tomato frog', why: 'puffed up like a ball', scan: 'ultrasound', saw: 'too much water inside', help: 'salty bath and a drop of medicine', next: 'slim again, small meals' },
  tortoise: { kind: 'Spider tortoise', why: 'fell off a rock', scan: 'CT', saw: 'a crack in the shell', help: 'cleaned, then a patch', next: 'shells need many months to heal' },
  boa: { kind: 'Jamaican boa', why: 'wheezed', scan: 'MRI', saw: 'water in the long lung', help: 'warm mist and medicine', next: 'rest in a warm bed' },
  bull: { kind: 'Bullsnake', why: 'pushed and turned after laying eggs', scan: 'X-ray', saw: 'one last egg inside', help: 'medicine and a warm bath', next: 'the egg came out, now a quiet nest' },
  bender: { kind: 'Eastern hellbender', why: 'rubbed its skin on the rocks', scan: 'skin swab', saw: 'a tiny fungus on the skin', help: 'five little baths, one a day', next: 'a new swab after the baths', bath: 'clean and calm', back: 'the fungus is gone' },
  leaf: { kind: 'Leaf frog', why: 'missed its food', scan: 'slow-motion film', saw: 'the tongue stopped too short', help: 'vitamin A and better food', next: 'a new film in two days', back: 'the tongue is long and quick' },
  chicken: { kind: 'Mountain chicken', why: 'hopped less than before', scan: 'X-ray', saw: 'thin, soft leg bones', help: 'calcium and a sunshine lamp', next: 'a new X-ray later', back: 'the bones are bright and strong' },
  toad: { kind: 'Crested toad', why: 'held up one toe', scan: 'X-ray', saw: 'a tiny break in one toe', help: 'rest, and nothing else', next: 'a new X-ray later', back: 'new bone grew across the break' },
  pouch: { kind: 'Marsupial frog', why: 'round, with bumps on her back', scan: 'ultrasound', saw: 'eggs in her pouch. Not ill at all!', help: 'a damp, quiet home', next: 'a look at the eggs later', back: 'the eggs are doing well' } };
for (const id in KIND) CHART[id] ||= { kind: KIND[id][1] };
const WAGON = { limp: ['X-ray', 'a swollen wrist, nothing broken', 'cool wrap and rest', 'short walks for some weeks'], ball: ['tiny camera', 'a rubber ball in the stomach', 'sleepy medicine, then the ball came out', 'only balls too big to swallow'], joint: ['X-ray', 'a swollen elbow, good bones', 'medicine and a soft bed', 'soft ground to lie on'], nail: ['a close look at the foot', 'one toenail grown too long', 'washed, filed short, a soft boot', 'the boot stays on for two days'], stones: ['CT', 'smooth stones in the stomach', 'nothing! They belong there', 'a new checkup next year'],
  knees: ['X-ray', 'worn, rough knees', 'medicine and a warmer rock', 'the same medicine, again and again'], ear: ['CT', 'germs in one ear', 'medicine inside its meat', 'a treat like this every day until it is clear'], eye: ['ultrasound of the eye', 'a cloudy lens', 'an eye doctor took it out while it slept', 'eye drops for two weeks'], beak: ['a close look at the mouth', 'a beak grown too long', 'a gentle trim', 'tough plants to bite, and a check every few months'],
  eggs: ['X-ray from above', 'nine eggs in a row, no illness', 'a hollow log in its yard to lay them in', 'the keepers watch for eggs'], lay: ['X-ray through the hatch', 'about eight eggs, no illness', 'a flat stone to hide under', 'it guards its eggs itself, so leave it be'] };
CHART.wagon = { kind: 'Giants, at the vet wagon' };
export const chartOf = (id, what = '') => id === 'wagon' ? { kind: GIANTS[what][0], why: GIANTS[what][2], scan: WAGON[what][0], saw: WAGON[what][1], help: WAGON[what][2], next: WAGON[what][3] } : !(id === 'bender' && what === 'fungus') && PAGE[what] ? { kind: CHART[id].kind, ...PAGE[what] } : CHART[id];
const TALE = { name: n => `Came in a crate. Named ${n}`, xray: () => 'X-ray: a break in a back leg', tape: () => 'Leg taped to hold it still', check: () => 'New X-ray: the leg heals', foot: () => 'New foot printed and put on', walk: () => 'First walk on the new foot', wrap: () => 'Soft band, so the foot will not rub', scan: () => 'CT: healed, but too short for the shell', measure: () => 'Measured for wheels', wheels: () => 'Wheels printed and built', ride: () => 'First ride! House turtle now' };
const TRICK = { twirl: 'the twirl', wheelie: 'the wheelie', donut: 'the donut', back: 'going backward', slide: 'the power slide', wall: 'one wheel up the wall' };

/** Reads the clinic's list: { turtle: { name, l }, kinds: Map(id -> visits), all }. A row it does not know changes nothing. */
export function readCharts(rows) {
  const T = { name: '', l: [] }, V = [], kinds = new Map(); let sets = 0;
  for (const q of [...rows || []].filter(q => Array.isArray(q) && q[0] > 0).sort((a, b) => a[0] - b[0])) {
    const t = q[0], [w, a, b, ...r] = String(q[1] ?? '').split(' ');
    if (w === 'turtle' && a === 'named') T.name = [b, ...r].join(' ').slice(0, 14); else if (w === 'turtle' && a === 'did' && TALE[b]) T.l.push({ t, text: TALE[b](T.name || 'a turtle'), step: b }); else if (w === 'turtle' && a === 'made' && b === 'cart') { if (sets++) T.l.push({ t, text: 'New set of wheels' }); }
    else if (w === 'stairs') T.l.push({ t, text: 'Saved from the basement steps. Not hurt' }); else if (w === 'house' && a === 'learned' && TRICK[b]) T.l.push({ t, text: `Learned ${TRICK[b]}` });
    else if (w === 'wagon' && GIANTS[a] && b === 'done') V.push({ t, id: 'wagon', i: 0, what: b, ail: a });
    else if (w === 'patient' && SIGNS[a] && CHART[a] && /^(done|bath|back)$/.test(b)) { const last = V.findLast(v => v.id === a && v.what === 'done'); V.push(b === 'done' ? { t, id: a, i: +r[0] || 0, what: b, ail: r[1] || '' } : { t, id: a, i: last?.i || 0, what: b, n: +r[0] || 0, ail: last?.ail || '' }); }
  }
  for (const v of V) kinds.set(v.id, [...kinds.get(v.id) || [], v]); return { turtle: T, kinds, all: V };
}

export function records({ c, rows }) {
  const from = Date.now(), typed = new Set(), read = () => readCharts(rows()), S = { map: null, sig: '' };
  const named = (id, i) => id !== 'wagon' && c.named?.({ k: SIGNS[id][0], i, c: '' }) || '', who = v => { const n = named(v.id, v.i); return chartOf(v.id, v.ail).kind + (n ? ': ' + n : ''); };
  const fresh = () => read().all.filter(v => v.t >= from && !typed.has(v.t));
  const lines = v => { const C = chartOf(v.id, v.ail); return v.what === 'bath' ? [`BATH    ${v.n} of 5`, `AFTER   ${C.bath || 'clean and calm'}`] : v.what === 'back' ? [`CHECK   ${C.scan}`, `FOUND   ${C.back || 'all is well'}`] : [`WHY     ${C.why}`, `TEST    ${C.scan}`, `FOUND   ${C.saw}`, `HELP    ${C.help}`, `NEXT    ${C.next}`]; }, brief = v => { const C = chartOf(v.id, v.ail); return v.what === 'bath' ? `bath ${v.n} of 5` : v.what === 'back' ? C.back || 'all is well' : C.saw; };
  /** The little screen on the desk. */
  function draw() { if (!S.map) return; const R = read(), n = fresh().length, m = R.all.length + R.turtle.l.length, sig = n + '|' + m; if (sig === S.sig) return; S.sig = sig; c.tube(S.map, 'MEDICAL RECORDS', n, m, true); }
  async function terminal(T) {
    const { line, live, nap, stamp } = T, L = 'ABCDEFGHIJKLMNOPQRSTUVWXY123456789';
    const start = title => { T.clear(); line(title, 'hot'); };
    async function typeUp(l) {
      start('MEDICAL RECORDS'); line(); await nap(450); const slow = l.length > 3 ? 0.35 : l.length > 1 ? 0.6 : 0.8;
      for (const v of l) { if (!live()) return; await T.type(who(v), 'hot', slow); await T.type(stamp(v.t), 'dim', slow * 0.6); for (const t of lines(v)) { if (!live()) return; await T.type(t, '', slow); } if (!live()) return; typed.add(v.t); draw(); line(); }
      c.chime([784, 1047]); line('ALL WRITTEN DOWN', 'hot'); await nap(1900); if (live()) menu();
    }
    function menu() {
      start('MEDICAL RECORDS'); const R = read(), ill = needs(rows()).filter(o => o.state !== 'quiet'), ids = Object.keys(CHART).filter(id => R.kinds.has(id) || ill.some(o => o.id === id)), l = [], due = dueBack(rows());
      if (R.turtle.l.length) l.push([`Box turtle: ${R.turtle.name || 'no name yet'} (${R.turtle.l.length})`, turtle]);
      for (const id of ids) { const v = R.kinds.get(id) || [], n = [...new Set([...v, ...ill.filter(o => o.id === id)].map(q => named(id, q.i)).filter(Boolean))]; l.push([CHART[id].kind + (n.length ? ': ' + n.join(', ') : '') + (ill.some(o => o.id === id) ? ' !' : '') + (v.length ? ` (${v.length})` : ''), () => page(id)]); }
      line(l.length ? 'Press a letter' : 'No patients yet. Help one, and its page starts here.', 'dim'); for (const o of ill) line(`${who(o)} NEEDS YOU!`, 'hot'); if (due) line(`${who(due)}: ${due.back} is next`); { const g = waiting(rows()); if (g) line(`${GIANTS[g][0]} WAITS AT THE VET WAGON!`, 'hot'); }
      T.pick([...l.map(([t, f], i) => [L[i], t, f]), ...(R.all.length ? [['Z', 'Newest', newest]] : [])], T.wide()); line(); T.under(['0', 'Animal records', T.hall]); T.top();
    }
    function newest() { start('NEWEST'); for (const v of read().all.slice(-12).reverse()) { line(stamp(v.t), 'dim'); line(`${who(v)}: ${brief(v)}`); } line(); T.pick([['0', 'Menu', menu]]); T.top(); }
    async function turtle() { const { name, l } = read().turtle; start(`Box turtle: ${name || 'no name yet'}`); for (const q of l.slice(-40).reverse()) { line(stamp(q.t), 'dim'); line(q.text); } line(); T.pick([['0', 'Menu', menu]]); T.more(k => { if (k === 'SPACE') T.down(); }, []); T.top(); await T.roll(); }
    async function page(id) {
      const l = (read().kinds.get(id) || []).slice(-20).reverse(), ill = needs(rows()).find(o => o.id === id && o.state !== 'quiet'), many = new Set(l.map(v => v.i)).size > 1; start(many || !l.length || id === 'wagon' ? CHART[id].kind : who(l[0])); if (ill) { line(`${named(id, ill.i) || 'It'} NEEDS YOU!`, 'hot'); line(signOf(ill)[1]); }
      for (const v of l) { line(); line(stamp(v.t), 'dim'); if (id === 'wagon') line(who(v), 'hot'); else if (many) line(named(id, v.i) || `Number ${v.i + 1}`, 'hot'); for (const t of lines(v)) line(t); } line(); T.pick([['0', 'Menu', menu]]); T.more(k => { if (k === 'SPACE') T.down(); }, []); T.top(); await T.roll();
    }
    const l = fresh(); if (l.length) typeUp(l); else menu();
  }

  /* ── The desk ── in the free corner between the window seat and the workbench, looking into the room */
  function build({ THREE, F, V, K, W, mat, group, ward, soft, paper, blob, solid, FONT }) {
    const x1 = W.x1, z1 = W.z1, TOP = F + 0.9, X0 = 18.47, Z0 = z1 - 0.62, half = -Math.PI * 0.75, at = new THREE.Matrix4().makeRotationY(half).setPosition(x1 - 0.165, TOP, z1 - 0.165);
    group(() => { soft(K.wood, X0, x1, TOP - 0.045, TOP, Z0, z1, 0.01); for (const [x, z] of [[X0 + 0.02, Z0 + 0.03], [x1 - 0.09, Z0 + 0.03]]) soft(K.white, x, x + 0.06, F, TOP - 0.045, z, z + 0.06, 0.01); soft(K.white, X0 + 0.02, x1 - 0.02, F + 0.3, F + 0.33, Z0 + 0.03, z1 - 0.03, 0.006); [K.mint, K.orange, K.pad].forEach((m, i) => soft(m, X0 + 0.06 + i * 0.16, X0 + 0.19 + i * 0.16, F + 0.33, F + 0.6, Z0 + 0.09, z1 - 0.12, 0.008)); });
    // The computer itself, with the light once painted on it taken off again
    const P = [], N = [], C = [], v = V(0, 0, 0), M3 = new THREE.Matrix3(), walk = (o, M) => { if (o.isMesh) { const { position: p, normal: n, color: k0, kC } = o.geometry.attributes, k = kC || k0, ix = o.geometry.index; if (n && k) { M3.getNormalMatrix(M); for (let i = 0; i < (ix ? ix.count : p.count); i++) { const j = ix ? ix.getX(i) : i, a = kC ? 1 : 0.62 + 0.3 * n.getY(j) + 0.1 * n.getZ(j); v.fromBufferAttribute(p, j).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, j).applyMatrix3(M3).normalize(); N.push(v.x, v.y, v.z); C.push(Math.min(1.4, k.getX(j) / a / (kC ? 1 : 1.04)), Math.min(1.4, k.getY(j) / a / (kC ? 1 : 0.97)), Math.min(1.4, k.getZ(j) / a / (kC ? 1 : 0.88))); } } } for (const q of o.children) walk(q, new THREE.Matrix4().compose(q.position, q.quaternion, q.scale).premultiply(M)); };
    if (c.computer) walk(c.computer, at); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (P.length) ward.add(new THREE.Mesh(g, mat('#fff', { vertexColors: true, gloss: 0.3 }))); }
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; S.map = c.toTexture(cv, true, false); const g = new THREE.PlaneGeometry(0.245, 0.182, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.008 * (1 - (p.getX(i) / 0.123) ** 2) * (1 - (p.getY(i) / 0.092) ** 2)); ward.add(S.glass = new THREE.Mesh(g.translate(0, 0.2, 0.2455).applyMatrix4(at), new THREE.MeshBasicMaterial({ map: S.map, toneMapped: false, fog: false }))); draw(); document.fonts?.load('400 40px Tube').finally(() => { S.sig = ''; draw(); });
    const sign = paper(512, 96, (g, w, h) => { g.fillStyle = '#2f7f6d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#eaf7f1'; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 48px ${FONT}`; g.fillText('MEDICAL RECORDS', w / 2, h / 2 + 3); }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.094), new THREE.MeshBasicMaterial({ map: sign.t })); m.position.set(x1 - 0.012, F + 1.66, z1 - 0.34); m.rotation.y = -Math.PI / 2; ward.add(m);
    blob((X0 + x1) / 2, (Z0 + z1) / 2, 0.8, 0.8, 0.5); solid(X0, x1, Z0, z1); S.box = new THREE.Box3(V(X0 + 0.02, TOP - 0.02, Z0), V(x1, TOP + 0.4, z1)); const q = V(-0.1, 0, 1.12).applyMatrix4(at); S.from = { x: q.x, z: q.z, yaw: half, pitch: -0.3 };
  }
  return { build, draw, terminal, S, read };
}
