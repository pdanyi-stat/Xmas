/* ════════════════════════════════════════════════════════════════════
   THE INSIDE BOOK
   A wall of little light boxes in the scan room: one picture from inside each kind of animal
   she has helped, and a game, "Whose bones are these?". Nothing new is saved: the wall reads
   the clinic's own list. The pictures are made by this clinic's own scanners (clinic-book.jpg).
   ════════════════════════════════════════════════════════════════════ */
const SHEET = './clinic-book.jpg?v=1', CELL = [300, 328], COLS = 7;
/** Their places in the picture file and on the wall. The turtle is there from the start. */
export const PAGES = [['turtle', 'Box turtle'], ['gila', 'Gila monster'], ['frog', 'Tomato frog'], ['tortoise', 'Spider tortoise'], ['boa', 'Jamaican boa'], ['bull', 'Bullsnake'], ['bender', 'Hellbender'], ['leaf', 'Leaf frog'], ['chicken', 'Mountain chicken'], ['toad', 'Crested toad'], ['pouch', 'Marsupial frog']], KINDS = 34;
const HINT = { turtle: 'Look at the round shell all around it.', gila: 'Look at the four short legs and the wide head.', frog: 'Look at the round body and the folded legs.', tortoise: 'Look at the long shell, like a loaf of bread.', boa: 'So many ribs, and no legs at all!', bull: 'So many ribs, and no legs at all!', bender: 'Look at the long tail and the tiny legs.', leaf: 'Look at the very long, thin toes.', chicken: 'Look at the thick, strong leg bones.', toad: 'Look at the pointed nose.', pouch: 'Those round balls are eggs!' };
export function book(k) {
  const { THREE, c, F, V, K, I, scan, paper, soft, group, before, walkTo, say, rows, FONT } = k, W = 2.5, H = 1.5, PX = [1400, 840], AT = { x: I.x0 + 0.05, y: F + 1.6, z: -13.35 }, G = { on: false, q: null, sheet: null, sure: '', close: false, wrong: [], right: false, n: 0 }; let board = null;
  const have = () => { const s = new Set(rows().map(q => String(q?.[1] ?? '').split(' ')).filter(q => q[0] === 'patient' && q[2] === 'done').map(q => q[1])); return PAGES.filter(([id]) => id === 'turtle' || s.has(id)); };
  const X0 = 24, Y0 = 92, CW = 121, CH = 138, GAP = 8, BIG = { x: 972, y: 92, w: 404, h: 420 }, PLATE = i => ({ x: 972, y: 528 + i * 74, w: 404, h: 64 });
  function build() {
    group(() => { soft(K.shell, AT.x - 0.05, AT.x + 0.02, AT.y - H / 2 - 0.05, AT.y + H / 2 + 0.05, AT.z - W / 2 - 0.05, AT.z + W / 2 + 0.05, 0.02); soft(K.deep, AT.x - 0.05, AT.x + 0.03, AT.y - H / 2 - 0.075, AT.y - H / 2 - 0.05, AT.z - W / 2 - 0.05, AT.z + W / 2 + 0.05, 0.008); }, scan);
    board = paper(...PX, () => {}); board.t.anisotropy = 4; const m = G.m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: board.t })); m.position.set(AT.x + 0.024, AT.y, AT.z); scan.add(m); draw();
  }
  /** The picture file is fetched the first time she comes close, and let go again when all is painted. */
  function fetchSheet() { if (G.sheet || G.busy) return; G.busy = true; const i = new Image(); i.onload = () => { G.sheet = i; G.busy = false; G.sure = ''; }; i.onerror = () => { G.busy = false; G.sheet = null; G.lost = true; }; i.src = SHEET; }
  const cell = (g, n, x, y, w, h) => { if (!G.sheet) return; const s = Math.max(w / CELL[0], h / CELL[1]), sw = w / s, sh = h / s; g.drawImage(G.sheet, (n % COLS) * CELL[0] + (CELL[0] - sw) / 2, Math.floor(n / COLS) * CELL[1] + (CELL[1] - sh) / 2, sw, sh, x, y, w, h); };
  const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  function draw() {
    const l = have(), key = [l.length, !!G.sheet, G.q?.id, G.wrong.join(), G.right, G.pick].join('|'); if (key === G.sure) return; G.sure = key; const g = board.g; g.fillStyle = '#eef5f3'; g.fillRect(0, 0, ...PX); g.textBaseline = 'middle'; g.fillStyle = '#28564b'; g.textAlign = 'left'; g.font = `600 44px ${FONT}`; g.fillText('The Inside Book', 26, 48); g.textAlign = 'right'; g.font = `500 28px ${FONT}`; g.fillStyle = '#4a8577'; g.fillText(`${l.length - 1} of ${KINDS} kinds found`, X0 + 7 * (CW + GAP) - GAP, 50);
    for (let i = 0; i < 35; i++) { const x = X0 + (i % 7) * (CW + GAP), y = Y0 + Math.floor(i / 7) * (CH + GAP), p = PAGES[i], got = p && l.includes(p); g.save(); round(g, x, y, CW, CH, 12); g.fillStyle = got ? '#0b1a1e' : '#bcd4ce'; g.fill(); g.clip(); if (got) { cell(g, i, x, y, CW, CH - 28); g.fillStyle = '#f7fbfa'; g.fillRect(x, y + CH - 30, CW, 30); g.fillStyle = '#28564b'; g.textAlign = 'center'; g.font = `600 ${p[1].length > 13 ? 17 : 19}px ${FONT}`; g.fillText(p[1], x + CW / 2, y + CH - 14, CW - 8); } else { g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.font = `600 46px ${FONT}`; g.fillText('?', x + CW / 2, y + CH / 2); } g.restore(); g.lineWidth = 3; g.strokeStyle = got ? '#2f9a86' : 'rgba(47,127,109,.25)'; round(g, x, y, CW, CH, 12); g.stroke(); }
    g.textAlign = 'center'; g.fillStyle = '#28564b'; g.font = `600 30px ${FONT}`; g.fillText(G.q ? 'Whose bones are these?' : G.pick !== undefined ? PAGES[G.pick][1] : 'Tap a picture', BIG.x + BIG.w / 2, 50); g.save(); round(g, BIG.x, BIG.y, BIG.w, BIG.h, 18); g.fillStyle = '#081418'; g.fill(); g.clip(); const n = G.q ? PAGES.findIndex(p => p[0] === G.q.id) : G.pick ?? 0; cell(g, n, BIG.x, BIG.y, BIG.w, BIG.h); g.restore();
    const plate = (i, t, fill, ink, line) => { const b = PLATE(i); round(g, b.x, b.y, b.w, b.h, 18); g.fillStyle = fill; g.fill(); g.lineWidth = 3; g.strokeStyle = line; g.stroke(); g.fillStyle = ink; g.font = `600 30px ${FONT}`; g.fillText(t, b.x + b.w / 2, b.y + b.h / 2 + 2, b.w - 24); };
    if (G.q) G.q.names.forEach((id, i) => { const good = G.right && id === G.q.id, bad = G.wrong.includes(id); plate(i, PAGES.find(p => p[0] === id)[1], good ? '#2f9a86' : bad ? '#dfe7e5' : '#ffffff', good ? '#fff' : bad ? '#9db2ad' : '#1d5b51', good ? '#1d6f60' : '#8fc4b8'); }); else plate(2, l.length > 2 ? 'Play: whose bones?' : 'Help 2 animals to play', l.length > 2 ? '#1a8f9b' : '#dfe7e5', l.length > 2 ? '#fff' : '#7c9691', l.length > 2 ? '#0d6675' : '#b9cbc6');
    board.t.needsUpdate = true;
  }
  /** A new riddle: never the same one twice in a row. */
  function ask() { const l = have().map(p => p[0]), same = (a, b) => [['boa', 'bull'], ['turtle', 'tortoise']].some(q => q.includes(a) && q.includes(b)), pool = l.filter(id => id !== G.last && id !== 'pouch'), id = pool[Math.random() * pool.length | 0], others = l.filter(q => q !== id && !same(q, id)).sort(() => Math.random() - 0.5).slice(0, 2); G.last = id; G.q = { id, names: [id, ...others].sort(() => Math.random() - 0.5) }; G.wrong = []; G.right = false; }
  const look = () => ({ ...before(AT.x, AT.y, AT.z, Math.PI / 2, W + 0.15, H + 0.35, 1.5), pitch: -0.02 }), near = () => { const p = look(); return Math.hypot(c.player.x - p.x, c.player.z - p.z) < 0.6; };
  function tap(ray) {
    const h = new THREE.Raycaster(ray.origin, ray.direction).intersectObject(G.m)[0]; if (!h) return false; if (!near()) { walkTo(look(), () => { G.close = true; }); G.close = true; c.sound('tap'); return true; } G.close = true; const x = h.uv.x * PX[0], y = (1 - h.uv.y) * PX[1], hit = b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
    if (G.q) { const i = [0, 1, 2].findIndex(j => hit(PLATE(j))); if (G.right) { if (i >= 0 || hit(BIG)) { ask(); c.sound('click'); } else { G.q = null; c.sound('tap'); } draw(); return true; } if (i >= 0 && G.q.names[i]) { const id = G.q.names[i]; if (id === G.q.id) { G.right = true; G.n++; c.chime([523, 659, 784, 1047]); say(`Yes! ${HINT[id]} Tap for another one.`, 5); } else if (!G.wrong.includes(id)) { G.wrong.push(id); c.sound('tap'); say(`Not quite. ${HINT[G.q.id]}`, 5); } draw(); return true; } }
    else if (hit(PLATE(2)) && have().length > 2) { ask(); c.sound('click'); draw(); return true; }
    const a = Math.floor((x - X0) / (CW + GAP)), b = Math.floor((y - Y0) / (CH + GAP)), i = b * 7 + a; if (a >= 0 && a < 7 && b >= 0 && b < 5) { if (PAGES[i] && have().includes(PAGES[i])) { G.pick = i; G.q = null; c.sound('click'); draw(); } else { c.sound('tap'); say('Still empty. Help more animals to fill the book!', 4); } } return true;
  }
  function step(here) { if (!board) return; if (here && !G.lost) fetchSheet(); draw(); if (!near() && !c.gliding()) G.close = false; }
  const focus = () => G.close && near() ? { x: AT.x, y: AT.y - (c.camera.aspect > 1.2 ? 0.1 : 0), z: AT.z, yaw: Math.PI / 2, w: W + 0.06, h: H + 0.26, from: look() } : null;
  return { build, tap, step, focus, look, G, have, draw };
}
