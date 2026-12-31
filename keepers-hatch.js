/* ════════════════════════════════════════════════════════════════════
   THE INCUBATOR ROOM
   Behind the scan room's east wall. Racks of incubators keep eggs warm; a nursery rack holds
   tubs of young. Everything here comes from the vet clinic: eggs and live-born babies that a
   clinic visit found. Little work: read the temperature, mark the calendar, watch eggs hatch,
   take the young to the nursery, and send them off to new zoos.
   It is built with the clinic and lives under the clinic's own group, so it leaves the graphics
   chip together with the clinic when she is elsewhere (one room at a time).
   Saving: rows [time, 'hatch …', 1, 1] in CARE.f.hatch (inside herp-care, already saved and
   synced, every row its own time). The clinic's rows are only read.
   ════════════════════════════════════════════════════════════════════ */
import { keeperKit } from './keeper-kit.js?v=1';

/* Egg and baby kinds. Days and clutch sizes are real (sources in herpetarium-incubator.md); here
   one day counts as SPEED egg days, so even long eggs hatch within days. */
export const SPEED = 20;
export const KINDS = {
  bull: { name: 'Bullsnake', lc: 'bullsnake', young: 'baby bullsnakes', n: 8, days: 55, range: '50 to 60', temp: 84, egg: [0.062, 0.034], leather: true, body: 'snake', len: 0.36, r: 0.0085, look: 'bull', g: 25, food: 'pinky', sheds: true },
  gila: { name: 'Gila monster', lc: 'Gila monster', young: 'baby Gila monsters', n: 5, days: 140, range: '120 to 150', temp: 84, egg: [0.068, 0.04], leather: true, body: 'lizard', len: 0.16, r: 0.011, look: 'gila', g: 35, food: 'quail', sheds: true },
  tortoise: { name: 'Spider tortoise', lc: 'spider tortoise', young: 'baby spider tortoise', n: 1, days: 235, range: '220 to 250', temp: 86, egg: [0.036, 0.031], leather: false, body: 'turtle', len: 0.034, look: 'spider', g: 12, food: 'greens', sheds: false },
  iguana: { name: 'Jamaican iguana', lc: 'Jamaican iguana', young: 'baby Jamaican iguanas', n: 6, days: 85, range: 'about 85', temp: 86, egg: [0.05, 0.032], leather: true, body: 'lizard', len: 0.22, r: 0.008, look: 'iguana', g: 22, food: 'greens', sheds: true },
  soft: { name: 'Softshell turtle', lc: 'softshell turtle', young: 'baby softshell turtles', n: 9, days: 68, range: '56 to 80', temp: 84, egg: [0.028, 0.028], leather: false, body: 'soft', len: 0.034, look: 'soft', g: 8, food: 'worms', sheds: false },
  monitor: { name: 'Gray’s monitor', lc: 'Gray’s monitor', young: 'baby Gray’s monitors', n: 6, days: 220, range: 'more than 219', temp: 86, egg: [0.064, 0.036], leather: true, body: 'lizard', len: 0.28, r: 0.0085, look: 'monitor', g: 40, food: 'crickets', sheds: true },
  boa: { name: 'Jamaican boa', lc: 'Jamaican boa', young: 'baby Jamaican boas', n: 6, born: true, body: 'snake', len: 0.42, r: 0.008, look: 'boa', g: 22, food: 'pinky', sheds: true },
  armen: { name: 'Armenian viper', lc: 'Armenian viper', young: 'baby Armenian vipers', n: 5, born: true, venom: true, body: 'snake', len: 0.19, r: 0.0065, look: 'armen', g: 6, food: 'pinky', sheds: true },
  timber: { name: 'Timber rattlesnake', lc: 'timber rattlesnake', young: 'baby timber rattlesnakes', n: 7, born: true, venom: true, body: 'snake', len: 0.3, r: 0.0095, look: 'timber', g: 22, food: 'pinky', sheds: true },
  diamond: { name: 'Eastern diamondback', lc: 'eastern diamondback', young: 'baby eastern diamondbacks', n: 8, born: true, venom: true, body: 'snake', len: 0.33, r: 0.0105, look: 'diamond', g: 45, food: 'pinky', sheds: true },
  gaboon: { name: 'Gaboon viper', lc: 'Gaboon viper', young: 'baby Gaboon vipers', n: 9, born: true, venom: true, body: 'snake', len: 0.3, r: 0.0115, look: 'gaboon', g: 35, food: 'pinky', sheds: true } };
/** Which finished clinic visit brings what. An older row without its trouble means the first one in the clinic's list. */
const FROM = { bull: ['egg', 'egg'], gila: ['clutch', 'arm'], tortoise: ['oneegg', 'crack'], iguana: ['nest', 'nest'], soft: ['nest', 'tilt'], boa: ['babies', 'lung'], armen: ['babies', 'mites'], timber: ['babies', 'babies'], diamond: ['babies', 'worms'], gaboon: ['babies', 'babies'] };
/** Where the young go: places only, never a made-up zoo. */
const PLACES = ['Texas', 'Ohio', 'Florida', 'Colorado', 'Kentucky', 'Arizona', 'Nebraska', 'Tennessee', 'Oklahoma', 'Michigan', 'Kansas', 'Georgia', 'Iowa', 'Minnesota', 'Virginia', 'Oregon'];
const DAY = 864e5, NURSE = 20, SHED = 6;                       // young stay in the nursery 20 egg days and until weighed and fed; snakes and lizards shed first, at 6
const dayNo = t => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 6e4) / DAY); };
const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1e6) / 1e6; };

/** Reads the clinic's rows and this room's own rows into a list of clutches and litters. Pure, so tests can call it. */
export function ledger(src, own, now = Date.now()) {
  const L = [], by = {}, rows = a => (Array.isArray(a) ? a : []).filter(q => Array.isArray(q) && Number.isFinite(q[0])); src = rows(src); own = rows(own);
  const add = (id, kind, t) => { if (by[id] || !KINDS[kind]) return; const k = KINDS[kind]; by[id] = { id, kind, k, t, n: k.n, at: now, live: !!k.born }; L.push(by[id]); };
  for (const q of src || []) { const t = q?.[0], s = String(q?.[1] ?? ''); let m = /^patient (\w+) done (-?\d+)(?: (\w+))?/.exec(s); if (m && FROM[m[1]] && (m[3] || FROM[m[1]][1]) === FROM[m[1]][0]) add(String(t), m[1], t); else if (/^wagon eggs done$/.test(s)) add(String(t), 'monitor', t); }
  for (const q of own || []) { const m = /^hatch seen (\S+) (\w+)/.exec(String(q?.[1] ?? '')); if (m) add(m[1], m[2], +m[1] || q[0]); }
  for (const q of [...(own || [])].sort((a, b) => a[0] - b[0])) {
    const w = String(q?.[1] ?? '').split(' '); if (w[0] !== 'hatch') continue; const c = by[w[2]]; if (!c) continue;
    if (w[1] === 'set' && !c.set) { c.set = q[0]; c.slot = +w[3]; } else if (w[1] === 'temp') (c.temps ||= new Set()).add(+w[3]); else if (w[1] === 'out') c.out ||= q[0]; else if (w[1] === 'tub' && !c.tub) { c.tub = q[0]; c.bed = +w[3]; } else if (w[1] === 'sent' && !c.sent) { c.sent = q[0]; c.to = w.slice(3).join(' '); } else if (w[1] === 'mist') (c.mists ||= new Set()).add(+w[3]); else if (w[1] === 'weigh') c.weighed = +w[3] || 1; else if (w[1] === 'fed') c.fed = true; else if (w[1] === 'emerge') c.emerged = true; else if (w[1] === 'told') c.told = true; else if (w[1] === 'clean') c.clean = true;
  }
  for (const c of L) {
    c.comes = (dayNo(c.t) + 1) * DAY + new Date(c.t).getTimezoneOffset() * 6e4;        // laid or born the next day
    c.eggDays = c.set ? Math.max(0, (now - c.set) / DAY * SPEED) : 0; c.nurse = c.tub ? (now - c.tub) / DAY * SPEED : 0;
    c.shed = !c.k.sheds || c.nurse >= SHED; c.state = c.sent ? 'sent' : c.tub ? (c.nurse >= NURSE && c.weighed && c.fed ? 'ready' : 'nursery') : c.out ? 'hatched' : c.set ? (c.eggDays >= c.k.days ? 'due' : 'in') : now >= c.comes ? 'waiting' : 'coming';
  }
  return L.sort((a, b) => a.t - b.t);
}

export function hatchery(o) {
  const { THREE, c, F, all, solid, walkTo, lead, say, scanRoom: I } = o, { player } = c, V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, smoothstep: S, lerp } = THREE.MathUtils, TAU = Math.PI * 2, FF = 'Fredoka, "IBM Plex Sans", system-ui, sans-serif', ease = k => k * k * (3 - 2 * k);
  const H = { x0: 19.05, x1: 24.4, z0: -17, z1: -11.72, h: 3 }, D = { x: 19.05, z: -14.08, w: 0.43, h: 2.1 }, E = -Math.PI / 2;
  const trial = c.trial === 'clinic', tday = +new URLSearchParams(location.search).get('day') || 0, LOG = [];
  const G = new THREE.Group(); G.visible = false; all.add(G);
  const KIT = keeperKit(THREE, { limb: c.kit.limb, rock: null });
  let made = false, clock = 0, rowsKey = '', list = [];

  /* ── Rows ── */
  /* Trial links (?try=clinic&day=75 to 79) start with made-up rows, kept only in memory. 75: eggs and newborns wait. 76: eggs hatch, one incubator wants its check. 77: young ready to travel. 78: a full room. 79: lizard and turtle hatchlings wait to climb out. */
  const SEED = (() => { if (!trial || tday < 75 || tday > 79) return null; const t0 = Date.now(), d = DAY, S = [], O = [], v = (ago, s) => { const t = t0 - ago * d; S.push([t, s, 1, 1]); return t; }, w = (ago, s) => O.push([t0 - ago * d, s, 1, 1]);
    if (tday === 75) { v(1.2, 'patient bull done 0 egg'); v(1.1, 'patient boa done 0 babies'); }
    if (tday === 79) { for (const [ago, row, slot, tub] of [[4, 'patient gila done 0 clutch', 4, 0], [3, 'patient iguana done 0 nest', 7, 1], [2.5, 'wagon eggs done', 10, 2], [3.1, 'patient tortoise done 0 oneegg', 13, 3], [6, 'patient soft done 0 nest', 2, 4]]) { const e = v(ago, row); w(ago - 0.2, `hatch set ${e} ${slot}`); w(0.3, `hatch out ${e}`); w(0.2, `hatch tub ${e} ${tub}`); } LOG.push(...O); return S; }
    if (tday >= 76) { const b = v(5, 'patient bull done 0 egg'), g = v(4, 'patient gila done 0 clutch'); w(4, `hatch set ${b} 1`); w(1, `hatch set ${g} 4`); }
    if (tday >= 77) { const t = v(4.05, 'patient timber done 0 babies'); w(2, `hatch tub ${t} 0`); }
    if (tday === 78) { const i = v(3, 'patient iguana done 0 nest'), m = v(2.5, 'wagon eggs done'), x = v(3.1, 'patient tortoise done 0 oneegg'), dd = v(0.3, 'patient diamond done 0 babies'), sf = v(6, 'patient soft done 0 nest'); w(2, `hatch set ${i} 7`); w(1.5, `hatch set ${m} 10`); w(2.2, `hatch set ${x} 13`); w(6, `hatch set ${sf} 2`); w(2.4, `hatch out ${sf}`); w(2.3, `hatch tub ${sf} 3`); w(2.2, `hatch clean ${sf}`); w(2.1, `hatch weigh ${sf} 8`); w(2.0, `hatch fed ${sf}`); const g2 = v(9, 'patient gaboon done 0 babies'); w(8, `hatch tub ${g2} 4`); w(6, `hatch sent ${g2} Ohio`); }
    LOG.push(...O); return S; })();
  const src = () => SEED || (trial ? o.trialRows?.() || [] : c.clinicRows?.() || []), own = () => trial ? LOG : c.hatchRows?.() || [];
  const note = t => { if (trial) { let at = Date.now(); while (LOG.some(q => q[0] === at)) at++; LOG.push([at, t, 1, 1]); } else c.hatchNote?.(t); dirty(); };
  let stale = true; const dirty = () => { stale = true; }, now = () => Date.now() + (trial ? T.skip : 0);
  function refresh() {
    const s = src(), w = own(), key = s.length + ':' + (s.at(-1)?.[0] || 0) + ':' + w.length + ':' + (w.at(-1)?.[0] || 0);
    if (!stale && key === rowsKey && clock - T.read < 2) return; T.read = clock; rowsKey = key; stale = false; list = ledger(s, w, now());
    for (const q of list) if (!w.some(r => r[1].startsWith(`hatch seen ${q.id} `))) { note(`hatch seen ${q.id} ${q.kind}`); return refresh(); }   // the clinic keeps only its newest rows: copy each one here once
    used(); boards();
  }
  const T = { read: -9, skip: 0, job: null, card: null, told: 0 };

  /* ── Places ── */
  const SLOTS = [];                       // incubators: 18, in three racks
  { const rows = [0.08, 0.68, 1.28]; for (const [x0, z0, turn] of [[20.33, -16.96, 0], [21.98, -16.96, 0], [23.86, -16.38, 1]]) for (let col = 0; col < 2; col++) for (let r = 0; r < 3; r++) { const u = 0.38 + col * 0.68; SLOTS.push(turn ? { x: 24.36 - 0.26, z: z0 + u, y: F + rows[r], turn: E, r, face: V(-1, 0, 0) } : { x: x0 + u - 0.03, z: z0 + 0.26, y: F + rows[r], turn: 0, r, face: V(0, 0, 1) }); } }
  const ORDER = [1, 4, 7, 10, 13, 16, 2, 5, 8, 11, 14, 17, 0, 3, 6, 9, 12, 15];
  const BEDS = []; for (const y of [0.42, 0.98]) for (const z of [-14.12, -13.42, -12.72]) BEDS.push({ x: 24.14, z, y: F + y });
  const BOX = { x: 19.36, z: -12.6, y: F + 0.9 }, CRATE = { x: 20.6, z: -12.06, y: F + 0.36 };
  const CART = { x: 20.4, z: -13.0, yaw: 0, lift: 0.62, G: null, solid: null };
  const front = s => s.turn ? { x: s.x - 0.72, z: s.z } : { x: s.x, z: s.z + 0.72 };
  const watchAt = (s, side = 1) => s.turn ? { x: 22.65, z: clamp(s.z + 0.5 * side, -16.1, -12.4), yaw: Math.atan2(-(s.x - 22.65), -(s.z - clamp(s.z + 0.5 * side, -16.1, -12.4))) } : { x: clamp(s.x + 0.62 * side, 19.9, 23.3), z: -15.15, yaw: Math.atan2(-(s.x - clamp(s.x + 0.62 * side, 19.9, 23.3)), -(s.z + 15.15)) };
  /** Walks her to a view; if something stands on that spot just now, a little further back along the same view. */
  const stand = P => { const r = (player.r || 0.3) + 0.04, bx = Math.sin(P.yaw ?? 0), bz = Math.cos(P.yaw ?? 0); for (let d = 0; d < 1.2; d += 0.08) { const x = P.x + bx * d, z = P.z + bz * d; if (x > H.x0 + r && x < H.x1 - r && z > H.z0 + r && z < H.z1 - r && c.free(x, z, r)) return walkTo({ ...P, x, z }); } return walkTo(P); };
  const pitchFor = y => clamp(Math.atan2(y - F - 1.45, 1.4), -0.62, 0.1);
  /** A place to stand that keeps every point in view at once (a tub's whole trip, or a tool and its tub), away from walls, as near as that allows. */
  function frame(pts, keep = 0.8) {
    const cam = c.camera, vf = (cam?.fov || 60) * Math.PI / 360, hf = Math.atan(Math.tan(vf) * (cam?.aspect || innerWidth / innerHeight)), eye = F + 1.45, r = (player.r || 0.3) + 0.04;
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cz = pts.reduce((s, p) => s + p.z, 0) / pts.length; let best = null;
    for (let x = H.x0 + 0.55; x <= H.x1 - 0.55; x += 0.1) for (let z = H.z0 + 0.55; z <= H.z1 - 0.55; z += 0.1) {
      if (!c.free(x, z, r)) continue; const yaw = Math.atan2(-(cx - x), -(cz - z)), fx = -Math.sin(yaw), fz = -Math.cos(yaw); let lo = 9, hi = -9, ok = true, near = 9, sum = 0;
      for (const p of pts) { const dx = p.x - x, dz = p.z - z, f = dx * fx + dz * fz, side = dx * -fz + dz * fx; if (f < 0.5) { ok = false; break; } if (Math.abs(Math.atan2(side, f)) > hf * keep) { ok = false; break; } const v = Math.atan2((p.y ?? F + 0.9) - eye, f); lo = Math.min(lo, v); hi = Math.max(hi, v); near = Math.min(near, Math.hypot(dx, dz)); sum += Math.hypot(dx, dz); }
      if (!ok || hi - lo > 2 * vf * keep || near < 0.75) continue; let clear = true; for (let i = 1; i < pts.length && clear; i++) { const a = pts[i - 1], b = pts[i], ux = b.x - a.x, uz = b.z - a.z, L2 = ux * ux + uz * uz || 1, t = clamp(((x - a.x) * ux + (z - a.z) * uz) / L2, 0, 1); if (Math.hypot(a.x + ux * t - x, a.z + uz * t - z) < 0.85) clear = false; } if (!clear) continue; { const ux = x - player.x, uz = z - player.z, L2 = ux * ux + uz * uz || 1, t = clamp(((CART.x - player.x) * ux + (CART.z - player.z) * uz) / L2, 0, 1); if (Math.hypot(player.x + ux * t - CART.x, player.z + uz * t - CART.z) < 0.62) continue; } const pitch = clamp((lo + hi) / 2, -0.85, 0.15); if (hi - pitch > vf * keep || pitch - lo > vf * keep) continue;
      const score = sum / pts.length + 0.3 * Math.hypot(x - player.x, z - player.z); if (!best || score < best.score) best = { x, z, yaw, pitch, score }; }
    return best;
  }
  /** Stands where frame() says, or else at the fallback. */
  const look = (pts, fb, keep) => { const f = frame(pts, keep) || frame(pts, 0.95); if (!f && !fb) return null; stand(f ? { x: f.x, z: f.z, yaw: f.yaw, pitch: f.pitch } : fb); return f; };

  /* ── Surfaces: baked light on plain colour pictures, no lamps added ── */
  const own2 = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d'), w, h); return k; };
  let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LAMPS = [[20.85, -14.36], [22.95, -14.36]];
  /** Floor patches that the furniture shades: [x0, x1, z0, z1, how dark]. Painted into the floor's colours once. */
  const UNDER = [[20.3, 21.75, -17, -16.38, 0.5], [21.95, 23.4, -17, -16.38, 0.5], [23.8, 24.4, -16.42, -14.96, 0.5], [23.86, 24.4, -14.6, -12.24, 0.42], [19.05, 19.68, -13.25, -11.95, 0.45], [20.2, 21.0, -12.4, -11.72, 0.4], [19.05, 19.7, -16.95, -15.55, 0.45]];
  /** How much light a point gets: two ceiling panels, darker in corners, low on the walls and under furniture. */
  function light(x, y, z) {
    let a = 0.42; for (const [lx, lz] of LAMPS) { const d2 = (x - lx) ** 2 + (z - lz) ** 2 + (F + H.h - y) ** 2; a += 0.9 / (1 + 0.55 * d2); }
    const e = Math.min(x - H.x0, H.x1 - x, z - H.z0, H.z1 - z); a *= lerp(0.66, 1, S(e, 0, 1.2));
    if (e < 0.5 && y < F + 2.05 && SLOTS.some(q => Math.hypot(x - q.x, z - q.z) < 0.66)) a *= lerp(0.72, 1, S(e, 0.04, 0.55));      // the wall behind the racks
    a *= lerp(0.8, 1, S(y - F, 0, 0.6)) * lerp(0.84, 1, S(F + H.h - y, 0, 0.5));
    if (y < F + 0.02) for (const [x0, x1, z0, z1, k] of UNDER) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1); a *= 1 - k * (1 - S(d, -0.06, 0.16)); }
    return Math.min(a, 1.1);
  }
  const BUCK = new Map();
  /** A flat piece of room with its light painted on. Pieces with the same look are joined into one mesh by flush(). */
  function plane(w, h, nx, ny, map, at, uv) {
    const g = new THREE.PlaneGeometry(w, h, nx, ny); at(g); const p = g.attributes.position, col = [], u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const l = light(p.getX(i), p.getY(i), p.getZ(i)); col.push(l, l, l * 0.985); if (uv) { const [a, b] = uv(p.getX(i), p.getY(i), p.getZ(i)); u.setXY(i, a, b); } }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.deleteAttribute('normal'); if (!BUCK.has(map)) BUCK.set(map, []); BUCK.get(map).push(g); return g;
  }
  /** Joins geometries with the same attributes into one (fewer draws for the tablet). */
  function join(L) {
    const out = {}, names = Object.keys((L[0].index ? L[0].toNonIndexed() : L[0]).attributes);
    for (const g0 of L) { const g = g0.index ? g0.toNonIndexed() : g0; for (const n of names) { const a = g.attributes[n]; (out[n] ||= { s: a.itemSize, l: [], norm: a.normalized, T: a.array.constructor }).l.push(a.array); } if (g !== g0) g.dispose(); g0.dispose(); }
    const g = new THREE.BufferGeometry(); for (const n of names) { const q = out[n], len = q.l.reduce((s, a) => s + a.length, 0), arr = new q.T(len); let o2 = 0; for (const a of q.l) { arr.set(a, o2); o2 += a.length; } g.setAttribute(n, new THREE.BufferAttribute(arr, q.s, q.norm)); } g.computeBoundingSphere(); return g;
  }
  function flush(to = G) { for (const [m, L] of BUCK) { const mesh = new THREE.Mesh(join(L), m); mesh.matrixAutoUpdate = false; to.add(mesh); } BUCK.clear(); }
  /** Every keeper-kit mesh under root, joined into one, in root's own space. Moving parts must be taken out first. */
  function fuseIn(root) {
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = V(0, 0, 0), P = [], C = [], N = [], L = [];
    root.traverse(m => { if (!m.isMesh || m.material !== KIT.mat) return; for (let o = m; o && o !== root; o = o.parent) if (!o.visible) return; L.push(m); }); if (L.length < 2) return L[0];
    for (const m of L) { M.multiplyMatrices(inv, m.matrixWorld); N3.getNormalMatrix(M); const g0 = m.geometry, g = g0.index ? g0.toNonIndexed() : g0, { position: p, color: k, aN } = g.attributes;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); C.push(k.getX(i), k.getY(i), k.getZ(i)); v.set(aN.getX(i), aN.getY(i), aN.getZ(i)).applyMatrix3(N3).normalize().multiplyScalar(127); N.push(v.x, v.y, v.z, Math.round(aN.getW(i) * 127)); }
      if (g !== g0) g.dispose(); m.removeFromParent(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, KIT.mat); root.add(mesh); return mesh;
  }
  const tex = (k, rep = true) => { const t = c.toTexture(k, true, rep); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const live = k => { const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /** Fine speckle: n dots of the given colours. */
  const speck = (g, w, h, n, cols, r0 = 0.6, r1 = 1.8) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r0 + rnd() * (r1 - r0), r0 + rnd() * (r1 - r0) * 0.7, rnd() * 3, 0, TAU); g.fill(); } };
  function shell() {
    // Floor: grey epoxy with coloured flakes and soft mottling, like a clean animal room
    const floor = tex(own2(512, 512, (g, w) => { g.fillStyle = '#c4cbc9'; g.fillRect(0, 0, w, w); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '150,160,158' : '222,228,224'},0.10)`; g.beginPath(); g.arc(rnd() * w, rnd() * w, 30 + rnd() * 90, 0, TAU); g.fill(); }
      speck(g, w, w, 7000, ['rgba(96,110,108,.55)', 'rgba(246,248,244,.75)', 'rgba(128,150,166,.5)', 'rgba(170,150,120,.45)', 'rgba(60,70,72,.5)'], 0.5, 1.9); }));
    // Walls: painted concrete block, 40 by 20 cm, with mortar lines and roller stipple
    const wall = tex(own2(512, 512, (g, w) => { g.fillStyle = '#e9e5d8'; g.fillRect(0, 0, w, w); const bw = w / 2, bh = w / 4;
      for (let r = 0; r < 4; r++) for (let k = -1; k < 2; k++) { const x = k * bw + (r % 2) * bw / 2, y = r * bh, q = rnd(); g.fillStyle = `rgba(${q < 0.5 ? '120,112,96' : '255,255,248'},${0.03 + 0.05 * rnd()})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6); }
      speck(g, w, w, 5200, ['rgba(150,142,124,.32)', 'rgba(255,255,250,.5)', 'rgba(120,114,100,.22)'], 0.5, 1.6);
      for (let r = 0; r <= 4; r++) { g.fillStyle = 'rgba(150,140,120,.55)'; g.fillRect(0, r * bh - 2, w, 3); g.fillStyle = 'rgba(255,255,250,.6)'; g.fillRect(0, r * bh + 1, w, 2); }
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const x = k * bw + (r % 2) * bw / 2; g.fillStyle = 'rgba(150,140,120,.5)'; g.fillRect((x - 2 + w) % w, r * bh, 3, bh); g.fillStyle = 'rgba(255,255,250,.45)'; g.fillRect((x + 1 + w) % w, r * bh, 2, bh); } }));
    // Glazed tiles with grout
    const tiles = tex(own2(512, 256, (g, w, h) => { g.fillStyle = '#c9d6cf'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const q = rnd(); g.fillStyle = `rgb(${148 + q * 14 | 0},${194 + q * 10 | 0},${178 + q * 10 | 0})`; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); const s = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); s.addColorStop(0, 'rgba(255,255,255,.22)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,30,20,.08)'); g.fillStyle = s; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x * 64 + 6, y * 64 + 5, 40 * (0.5 + q), 3); }
      speck(g, w, h, 900, ['rgba(60,90,80,.12)', 'rgba(255,255,255,.18)'], 0.4, 1.2); }));
    // Ceiling: 60 cm acoustic tiles in a white grid
    const ceil = tex(own2(256, 256, (g, w) => { g.fillStyle = '#eeeee8'; g.fillRect(0, 0, w, w); speck(g, w, w, 2600, ['rgba(120,120,112,.35)', 'rgba(170,168,160,.3)'], 0.4, 1.1); g.fillStyle = '#f8f8f4'; g.fillRect(0, 0, w, 7); g.fillRect(0, 0, 7, w); g.fillStyle = 'rgba(120,120,110,.35)'; g.fillRect(0, 7, w, 2); g.fillRect(7, 0, 2, w); }));
    const base = tex(own2(256, 32, (g, w, h) => { g.fillStyle = '#4f726b'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 2, w, 3); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 4, w, 4); speck(g, w, h, 160, ['rgba(255,255,255,.1)', 'rgba(0,0,0,.12)'], 0.4, 1); }));
    const M = { floor: new THREE.MeshBasicMaterial({ map: floor, vertexColors: true }), wall: new THREE.MeshBasicMaterial({ map: wall, vertexColors: true }), tiles: new THREE.MeshBasicMaterial({ map: tiles, vertexColors: true }), ceil: new THREE.MeshBasicMaterial({ map: ceil, vertexColors: true }), white: new THREE.MeshBasicMaterial({ color: '#f1f2ee', vertexColors: true }), base: new THREE.MeshBasicMaterial({ map: base, vertexColors: true }), lamp: new THREE.MeshBasicMaterial({ color: '#fffdf2' }) };
    const W = H.x1 - H.x0, L = H.z1 - H.z0, y0 = F;
    plane(W, L, 54, 54, M.floor, g => g.rotateX(-Math.PI / 2).translate((H.x0 + H.x1) / 2, y0 + 0.001, (H.z0 + H.z1) / 2), (x, y, z) => [x * 0.7, z * 0.7]);
    plane(W, L, 12, 12, M.ceil, g => g.rotateX(Math.PI / 2).translate((H.x0 + H.x1) / 2, y0 + H.h, (H.z0 + H.z1) / 2), (x, y, z) => [x / 0.6, z / 0.6]);
    // Walls: block above, a band of tiles, a cap strip, a dark cove base. Each wall is a list of runs so the door can be left open.
    const runs = [[H.x0, H.z0, H.x1, H.z0, 0], [H.x1, H.z0, H.x1, H.z1, -Math.PI / 2], [H.x1, H.z1, H.x0, H.z1, Math.PI], [H.x0 + 0.02, H.z1, H.x0 + 0.02, D.z + D.w + 0.03, Math.PI / 2], [H.x0 + 0.02, D.z - D.w - 0.03, H.x0 + 0.02, H.z0, Math.PI / 2]];
    for (const [ax, az, bx, bz, turn] of runs) {
      const len = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, n = Math.max(2, Math.round(len * 6)), along = (x, z) => Math.abs(turn) === Math.PI / 2 ? z : x;
      const band = (y0b, y1b, m, uvx, ny) => plane(len, y1b - y0b, n, ny || Math.max(1, Math.round((y1b - y0b) * 5)), m, g => g.rotateY(turn).translate(mx, F + (y0b + y1b) / 2, mz), uvx);
      band(1.1, H.h, M.wall, (x, y, z) => [along(x, z) / 0.8, (y - F) / 0.8]); band(0.12, 1.06, M.tiles, (x, y, z) => [along(x, z) / 0.98 * 2, (y - F - 0.12) / 0.47]); band(1.06, 1.1, M.white, null, 1); band(0, 0.12, M.base, (x, y, z) => [along(x, z) / 1.2, (y - F) / 0.12], 2);
    }
    // Above the door, inside: wall over the opening
    plane(D.w * 2 + 0.06, H.h - D.h, 2, 3, M.wall, g => g.rotateY(Math.PI / 2).translate(H.x0 + 0.02, F + (H.h + D.h) / 2, D.z), (x, y, z) => [z / 0.8, (y - F) / 0.8]);
    for (const [x, z] of LAMPS) plane(1.2, 0.6, 1, 1, M.lamp, g => g.rotateX(Math.PI / 2).translate(x, F + H.h - 0.012, z));
    flush();
    G.add(KIT.made(add => { for (const [x, z] of LAMPS) { add(KIT.soft(1.3, 0.04, 0.7, 0.01, x, F + H.h - 0.01, z), '#e9ebe6', 0, 0.4); for (let i = 1; i < 6; i++) add(KIT.box(0.004, 0.006, 0.6, x - 0.6 + i * 0.2, F + H.h - 0.016, z), '#d9dcd6', 0, 1); }
      add(KIT.box(H.x1 - H.x0 - 0.04, 0.05, 0.05, (H.x0 + H.x1) / 2, F + 2.5, H.z0 + 0.03), '#c9d1d3', 0, 1.4);
      // a floor drain, a vent, and the sprinkler head
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.006, 24).translate(21.9, F + 0.003, -14.1), '#8e979a', 0, 1.6); for (let i = -3; i <= 3; i++) add(KIT.box(0.17 - Math.abs(i) * 0.015, 0.003, 0.012, 21.9, F + 0.0065, -14.1 + i * 0.026), '#3c4446', 0, 0.8);
      add(KIT.box(0.5, 0.012, 0.3, 23.6, F + H.h - 0.008, -12.4), '#e4e6e2', 0, 0.6); for (let i = 0; i < 7; i++) add(KIT.box(0.46, 0.006, 0.012, 23.6, F + H.h - 0.016, -12.52 + i * 0.04), '#9aa0a0', 0, 0.8);
      add(KIT.rod(0.012, 0, 0.05, 0, 0).rotateX(Math.PI / 2).translate(21.9, F + H.h - 0.05, -14.1), '#c8ccc8', 0, 1.6); add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 14).translate(21.9, F + H.h - 0.055, -14.1), '#d8b04a', 0, 1.6);
    }));
  }

  /* ── The racks and the incubators ── */
  const IN = { w: 0.62, h: 0.5, d: 0.52 };
  const doorsG = [], GLOW = { m: null };
  const LW = IN.w - 0.02, LH = IN.h - 0.1, DS = { a: null, b: null, key: '' };
  const leafRecipe = add => { for (const [a, b, d, x, y] of [[LW, 0.03, 0.02, LW / 2, 0.015], [LW, 0.03, 0.02, LW / 2, LH - 0.015], [0.03, LH, 0.02, 0.015, LH / 2], [0.03, LH, 0.02, LW - 0.015, LH / 2]]) add(KIT.soft(a, b, d, 0.006, x, y, 0), '#e9ece8', 0, 0.55); add(KIT.soft(0.018, 0.12, 0.022, 0.008, LW - 0.045, LH / 2, 0.02), '#8a9295', 0, 1.4); add(KIT.box(LW - 0.07, 0.004, 0.004, LW / 2, 0.034, 0.008), '#5e6a6c', 0, 0.4); };
  const paneRecipe = add => { add(new THREE.PlaneGeometry(LW - 0.05, LH - 0.05).translate(LW / 2, LH / 2, 0), '#cfe6ee'); for (const [x, wd] of [[0.16, 0.05], [0.25, 0.018]]) { const g = new THREE.BufferGeometry(), y0 = 0.05, y1 = LH - 0.05, P = [x, y0, 0.001, x + 0.12, y1, 0.001, x + wd, y0, 0.001, x + wd, y0, 0.001, x + 0.12, y1, 0.001, x + wd + 0.12, y1, 0.001]; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); add(g, '#ffffff'); } };
  /** Moves a keeper-kit geometry, its light-normals (aN) too. */
  function kitMove(g, M) { const N3 = new THREE.Matrix3().getNormalMatrix(M), a = g.attributes.aN, v = V(0, 0, 0); g.attributes.position.applyMatrix4(M); for (let i = 0; i < a.count; i++) { v.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix3(N3).normalize(); a.setXYZ(i, v.x, v.y, v.z); } g.computeBoundingSphere(); return g; }
  /** The shut glass doors, all in one mesh of frames and one of glass. Built again only when a door starts or stops moving. */
  function doorsShut() {
    const key = doorsG.map(d => d.k > 0 || d.to ? 1 : 0).join(''); if (key === DS.key) return; DS.key = key;
    for (const m of [DS.a, DS.b]) if (m) { m.removeFromParent(); m.geometry.dispose(); }
    const A = [], B = [], M = new THREE.Matrix4(), R = new THREE.Matrix4(), T0 = new THREE.Matrix4();
    doorsG.forEach((d, i) => { d.leaf.visible = key[i] === '1'; if (d.leaf.visible) return; /* the hinge stays and only its leaf shows, so nothing pops in */ const s = d.s; M.makeTranslation(s.x, 0, s.z).multiply(R.makeRotationY(s.turn)).multiply(T0.makeTranslation(-IN.w / 2 + 0.01, s.y + 0.01, IN.d / 2 + 0.012)); A.push(kitMove(KIT.geometry(leafRecipe), M)); B.push(kitMove(KIT.geometry(paneRecipe), M)); });
    if (A.length) { DS.a = new THREE.Mesh(join(A), KIT.mat); DS.b = new THREE.Mesh(join(B), KIT.clear); DS.b.renderOrder = 2; for (const m of [DS.a, DS.b]) { m.matrixAutoUpdate = false; G.add(m); } } else DS.a = DS.b = null;
  }
  function racks() {
    const STEEL = '#9aa5a9', WHITE = '#eceae2', DARK = '#23292b';
    G.add(KIT.made(add => {
      for (const [x0, z0, turn] of [[20.33, -16.96, 0], [21.98, -16.96, 0], [23.86, -16.38, 1]]) {
        const at = (g, u, y, v) => { if (turn) g.rotateY(E); add(turn ? g.translate(24.36 - v, y, z0 + u) : g.translate(x0 + u, y, z0 + v), STEEL, 0, 1.3); };
        for (const u of [0.02, 1.4]) for (const v of [0.02, 0.5]) at(KIT.box(0.035, 1.95, 0.035), u, F + 0.975, v);
        for (const y of [0.06, 0.66, 1.26, 1.86]) { at(KIT.box(1.42, 0.02, 0.54), 0.71, F + y, 0.26); at(KIT.box(1.42, 0.03, 0.02), 0.71, F + y - 0.01, 0.52); }
        for (const u of [0.02, 1.4]) for (const v of [0.02, 0.5]) at(KIT.rod(0.025, -0.01, 0.01).rotateX(Math.PI / 2), u, F + 0.01, v);
      }
      for (const s of SLOTS) {
        const put = (g, col, glow = 0, shine = 0.5) => { if (s.turn) g.rotateY(E); add(g.translate(s.x, 0, s.z), col, glow, shine); }, h = IN.h, y = s.y;
        // body: a white case open at the front, a dark inside, a control strip on top
        put(KIT.soft(IN.w, 0.03, IN.d, 0.008, 0, y + 0.015, 0), WHITE); put(KIT.soft(IN.w, 0.03, IN.d, 0.008, 0, y + h - 0.015, 0), WHITE);
        for (const sx of [-1, 1]) put(KIT.soft(0.03, h, IN.d, 0.008, sx * (IN.w / 2 - 0.015), y + h / 2, 0), WHITE);
        put(KIT.box(IN.w - 0.05, h - 0.05, 0.02, 0, y + h / 2, -IN.d / 2 + 0.012), '#8f9795', 0, 0.3); for (const sx of [-1, 1]) put(KIT.box(0.004, h - 0.06, IN.d - 0.05, sx * (IN.w / 2 - 0.032), y + h / 2, 0), '#c3c7c4', 0, 0.3); put(KIT.box(IN.w - 0.06, 0.004, IN.d - 0.05, 0, y + h - 0.034, 0), '#bfc3c0', 0, 0.3); put(new THREE.RingGeometry(0.035, 0.06, 20).translate(0, y + h - 0.12, -IN.d / 2 + 0.023), '#7d8584', 0, 0.6); for (let i = 0; i < 4; i++) put(KIT.box(0.11, 0.004, 0.003, 0, y + h - 0.15 + i * 0.02, -IN.d / 2 + 0.024), '#6c7372', 0, 0.6);
        put(KIT.box(IN.w - 0.06, 0.01, IN.d - 0.06, 0, y + 0.15, 0.0), '#b9c1c3', 0, 1.2);         // the wire shelf
        for (let i = -5; i <= 5; i++) put(KIT.box(0.004, 0.006, IN.d - 0.08, i * 0.05, y + 0.157, 0), '#aab3b6', 0, 1.3);
        put(KIT.soft(IN.w + 0.006, 0.09, 0.03, 0.006, 0, y + h + 0.045 - 0.1, IN.d / 2 - 0.012), DARK, 0, 0.6);     // the strip over the door
        for (const sx of [-1, 1]) put(KIT.rod(0.008, -0.01, 0.01, 0, 0).rotateX(0).translate(sx * 0.22 + 0.06, 0, 0), '#6d7476', 0, 1);
        put(KIT.ball(0.008, 0.2, y + h - 0.055, IN.d / 2 + 0.005), '#3a3f41', 0, 0.8); put(KIT.ball(0.008, 0.25, y + h - 0.055, IN.d / 2 + 0.005), '#3a3f41', 0, 0.8);
        for (const sx of [-1, 1]) put(KIT.soft(0.05, 0.02, 0.05, 0.006, sx * 0.24, y - 0.008, 0.18), '#3b4144', 0, 0.3);
      }
    }));
    // Inside every incubator: a heating panel with fins on the back wall, a water tray for damp air, the probe on its cable; vents in the sides
    G.add(KIT.made(add => { for (const s of SLOTS) {
      const put = (g, col, glow = 0, shine = 0.5) => { if (s.turn) g.rotateY(E); add(g.translate(s.x, 0, s.z), col, glow, shine); }, h = IN.h, y = s.y;
      put(KIT.box(IN.w - 0.14, h - 0.2, 0.008, 0, y + h / 2 + 0.02, -IN.d / 2 + 0.026), '#4a5153', 0, 1.1); for (let i = 0; i < 12; i++) put(KIT.box(0.006, h - 0.22, 0.012, -IN.w / 2 + 0.1 + i * 0.037, y + h / 2 + 0.02, -IN.d / 2 + 0.034), '#6b7376', 0, 1.4);
      put(KIT.box(0.26, 0.022, 0.12, 0.13, y + 0.036, -0.12), '#b9c2c4', 0, 1.6); put(KIT.box(0.24, 0.004, 0.1, 0.13, y + 0.042, -0.12), '#7fa8b8', 0, 1.4);
      put(KIT.rod(0.004, y + 0.2, y + h - 0.04, IN.w / 2 - 0.06, -IN.d / 2 + 0.05), '#2a2f31', 0, 0.5); put(KIT.rod(0.007, y + 0.18, y + 0.21, IN.w / 2 - 0.06, -IN.d / 2 + 0.05), '#c9ced0', 0, 1.6);
      for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) put(KIT.box(0.004, 0.012, 0.12, sx * (IN.w / 2 + 0.001), y + h - 0.1 - i * 0.025, -0.12), '#9aa2a4', 0, 0.6);
      put(KIT.box(0.06, 0.014, 0.003, 0.125, y + h - 0.055, IN.d / 2 + 0.003), '#c9ced0', 0, 1.6);       // a little badge
    } }));
    // Warm light inside, when it holds eggs: one mesh for all, its colours change
    { const L = []; for (const s of SLOTS) { const g = new THREE.PlaneGeometry(IN.w - 0.06, IN.h - 0.08); g.translate(0, s.y + IN.h / 2, -IN.d / 2 + 0.04); if (s.turn) g.rotateY(E); g.translate(s.x, 0, s.z); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(4 * 4).fill(0), 4)); L.push(g); }
      const m = new THREE.Mesh(join(L), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); m.matrixAutoUpdate = false; G.add(m); GLOW.m = m; }
    // The glass doors, hinged at the left. Shut doors are drawn as one mesh (doorsShut); a door that moves gets its own.
    for (const s of SLOTS) { const P = new THREE.Group(); P.position.set(s.x, 0, s.z); P.rotation.y = s.turn; G.add(P);
      const leaf = new THREE.Group(); leaf.add(KIT.made(add => leafRecipe(add)), new THREE.Mesh(KIT.geometry(add => paneRecipe(add)), KIT.clear));
      const hinge = new THREE.Group(); hinge.position.set(-IN.w / 2 + 0.01, s.y + 0.01, IN.d / 2 + 0.012); hinge.add(leaf); P.add(hinge); leaf.visible = false; doorsG.push({ hinge, leaf, k: 0, to: 0, s }); }
    doorsShut();
    // Readouts: one picture for all of them, one mesh
    DISP.k = own2(1024, 1024, () => {}); DISP.t = live(DISP.k);
    { const L = []; SLOTS.forEach((s, i) => { const cx = i % 2, cy = i / 2 | 0, g = new THREE.PlaneGeometry(0.36, 0.072), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (cx + uv.getX(j)) / 2, 1 - (cy + 1 - uv.getY(j)) / 10); g.translate(-0.07, s.y + IN.h - 0.055, IN.d / 2 + 0.004); if (s.turn) g.rotateY(E); g.translate(s.x, 0, s.z); g.deleteAttribute('normal'); L.push(g); });
      const m = new THREE.Mesh(join(L), new THREE.MeshBasicMaterial({ map: DISP.t })); m.matrixAutoUpdate = false; G.add(m); }
    // The nursery rack and its six beds, and the counter with the warm box, and the crate bench
    G.add(KIT.made(add => {
      for (const y of [0.36, 0.92, 1.5]) add(KIT.box(0.5, 0.02, 2.3, 24.15, F + y, -13.42), STEEL, 0, 1.3);
      for (const z of [-14.55, -12.29]) for (const x of [23.92, 24.38]) add(KIT.box(0.035, 1.55, 0.035, x, F + 0.775, z), STEEL, 0, 1.3);
      add(KIT.soft(0.62, 0.05, 1.26, 0.012, 19.37, F + 0.875, -12.6), '#dfe4e0', 0, 0.7); add(KIT.box(0.56, 0.85, 1.2, 19.35, F + 0.425, -12.6), '#cfd8d3', 0, 0.35); add(KIT.box(0.02, 0.8, 0.56, 19.64, F + 0.44, -12.9), '#bcc7c1', 0, 0.4); add(KIT.box(0.02, 0.8, 0.56, 19.64, F + 0.44, -12.3), '#bcc7c1', 0, 0.4); for (const z of [-12.9, -12.3]) add(KIT.rod(0.008, -0.06, 0.06, 19.66, F + 0.72).rotateY(0).translate(0, 0, z), '#8a9295', 0, 1.4);
      add(KIT.soft(0.74, 0.05, 0.6, 0.01, CRATE.x, F + 0.3, CRATE.z), '#b98f5c', 0, 0.25); for (const x of [-0.32, 0.32]) for (const z of [-0.24, 0.24]) add(KIT.box(0.05, 0.28, 0.05, CRATE.x + x, F + 0.14, CRATE.z + z), '#a47c4e', 0, 0.25);
    }));
  }
  const DISP = { k: null, t: null, key: '' };

  /* ── Tubs: clear boxes of damp vermiculite, with eggs, or young ── */
  const TUB = { w: 0.46, d: 0.36, h: 0.12 };
  function tubOf(q) {
    const g = new THREE.Group(), k = q.k; g.userData.q = q;
    g.add(KIT.made(add => { add(KIT.soft(TUB.w, 0.012, TUB.d, 0.006, 0, 0.006, 0), '#e7ecea', 0, 0.9); for (const [a, b, x, z] of [[TUB.w + 0.012, 0.012, 0, TUB.d / 2], [TUB.w + 0.012, 0.012, 0, -TUB.d / 2], [0.012, TUB.d, TUB.w / 2, 0], [0.012, TUB.d, -TUB.w / 2, 0]]) add(KIT.soft(a, 0.014, b, 0.004, x, TUB.h, z), '#f4f6f4', 0, 1);
      // damp vermiculite: a tan bed covered in small shiny flakes of gold, tan and brown
      add(new THREE.PlaneGeometry(TUB.w - 0.012, TUB.d - 0.012).rotateX(-Math.PI / 2).translate(0, 0.032, 0), '#a8895a', 0, 0.1);
      const FL = ['#d4bb85', '#c4a56e', '#9c7c4a', '#cdb07b', '#b8995f', '#e3d1a1'];
      FL.forEach((col, ci) => { const P = []; for (let f = 0; f < 300; f++) { const n = ci * 300 + f, x = (hash(q.id, 'fx', n) - 0.5) * (TUB.w - 0.02), z = (hash(q.id, 'fz', n) - 0.5) * (TUB.d - 0.02), y = 0.033 + hash(q.id, 'fy', n) * 0.003, a = hash(q.id, 'fa', n) * TAU, r0 = 0.0018 + hash(q.id, 'fr', n) * 0.0026;
          const tri = []; for (let t = 0; t < 3; t++) { const b = a + t * TAU / 3 + (hash(n, t) - 0.5); tri.push([x + Math.cos(b) * r0, y + (t === 1 ? 0.0012 : 0), z + Math.sin(b) * r0]); } P.push(...tri[0], ...tri[1], ...tri[2], ...tri[0], ...tri[2], ...tri[1]); }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, k2) => k2 % 3 === 1 ? 1 : 0), 3)); add(g2, col, 0, ci === 5 ? 1.1 : 0.45); });
      add(KIT.box(TUB.w - 0.012, 0.03, 0.002, 0, 0.017, TUB.d / 2 - 0.007), '#9c7c4c', 0, 0.2); add(KIT.box(TUB.w - 0.012, 0.03, 0.002, 0, 0.017, -TUB.d / 2 + 0.007), '#9c7c4c', 0, 0.2); add(KIT.box(0.002, 0.03, TUB.d - 0.012, TUB.w / 2 - 0.007, 0.017, 0), '#9c7c4c', 0, 0.2); add(KIT.box(0.002, 0.03, TUB.d - 0.012, -TUB.w / 2 + 0.007, 0.017, 0), '#9c7c4c', 0, 0.2);
      for (const x of [-0.12, 0, 0.12]) add(new THREE.CircleGeometry(0.004, 8).translate(x, TUB.h - 0.02, TUB.d / 2 + 0.0012), '#5f6c70', 0, 0.2); }));
    const sides = new THREE.Mesh(KIT.geometry(add => { for (const [w, x, z, r] of [[TUB.w, 0, TUB.d / 2, 0], [TUB.w, 0, -TUB.d / 2, Math.PI], [TUB.d, TUB.w / 2, 0, Math.PI / 2], [TUB.d, -TUB.w / 2, 0, -Math.PI / 2]]) add(new THREE.PlaneGeometry(w, TUB.h).rotateY(r).translate(x, TUB.h / 2, z), '#d8ecf2'); }), KIT.clear); sides.renderOrder = 2; g.add(sides);
    // A label on the front
    const lab = own2(256, 64, (x, w, h) => { x.fillStyle = '#fffdf4'; x.fillRect(0, 0, w, h); x.fillStyle = q.k.venom ? '#c4372b' : '#2f7f6d'; x.fillRect(0, 0, 12, h); x.fillStyle = '#26332f'; x.font = `600 25px ${FF}`; x.textBaseline = 'middle'; x.fillText(k.name, 20, 22, 230); x.font = `500 19px ${FF}`; x.fillText(`${q.n} ${k.born ? 'young' : q.n === 1 ? 'egg' : 'eggs'}${k.venom ? ' · venomous' : ''}`, 20, 47, 230); });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.0375), new THREE.MeshBasicMaterial({ map: tex(lab, false) })); l.position.set(-0.1, 0.075, TUB.d / 2 + 0.003); g.add(l);
    const inner = new THREE.Group(); inner.position.y = 0.035; g.add(inner); g.userData.inner = inner;
    fill(g); return g;
  }
  /** Spots in the tub for n things, in rows, front to back. */
  function spots(n, w = TUB.w - 0.09, d = TUB.d - 0.08) { const cols = n <= 1 ? 1 : n <= 4 ? Math.min(n, 2) : n <= 6 ? 3 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), l = []; for (let i = 0; i < n; i++) { const r = i / cols | 0, cc = i % cols, inRow = Math.min(cols, n - r * cols); l.push([(cc - (inRow - 1) / 2) * w / cols, (r - (rows - 1) / 2) * d / Math.max(rows, 1)]); } return l; }
  /** What lies in a tub: eggs (with heads peeking out once hatching started) or the young themselves. */
  /** Where the eggs lie: a snake's clutch sticks together in a clump, lizard and turtle eggs lie in rows, half buried, as keepers set them. */
  function eggSpots(k, q, n) {
    const [L, R] = k.egg; if (n === 1) return [[0, 0, 0]];
    if (k.body === 'snake') { const out = [], per = 3; for (let i = 0; i < n; i++) { const r = i / per | 0, cc = i % per; out.push([(cc - 1) * R * 1.02 + (r % 2) * R * 0.45 + (hash(q.id, 'cx', i) - 0.5) * R * 0.2, (r - (Math.ceil(n / per) - 1) / 2) * L * 0.78, (hash(q.id, 'cy', i) - 0.5) * 0.5]); } return out.map(([a, b, y]) => [b, a, y]); }
    return spots(n, Math.min(TUB.w - 0.09, (L + 0.02) * Math.min(n, 4)), Math.min(TUB.d - 0.08, (R + 0.025) * Math.ceil(n / 4) * 1.3)).map(([x, z]) => [x, z, 0]);
  }
  /** One egg: long axis along x, the blunter end at +x where the baby comes out. Leathery eggs are a little dented and flat below. */
  function eggOf(k, q, i, late) {
    const [L, R] = k.egg, leather = k.leather, round = Math.abs(L - R) < 0.002, col = leather ? '#efe7d1' : round ? '#fbfaf5' : '#f6f2e6', shine = leather ? 0.22 : 0.55, seed = hash(q.id, 'egg', i) * 40;
    const shape = g => { g.rotateZ(-Math.PI / 2).scale(L / 2, R / 2, R / 2); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { let x = p.getX(j), y = p.getY(j), z = p.getZ(j); const u = x / (L / 2), bulge = round ? 1 : 1 + 0.07 * u; y *= bulge; z *= bulge;
        if (leather) { const d = 0.05 * Math.sin(u * 5 + seed) * Math.sin(Math.atan2(z, y) * 3 + seed * 0.7) + (late ? 0.06 * Math.max(0, Math.sin(Math.atan2(z, y) * 2 + seed)) : 0); y *= 1 - d; z *= 1 - d; if (y < -R * 0.32) y = -R * 0.32 + (y + R * 0.32) * 0.4; }
        p.setXYZ(j, x, y, z); } g.computeVertexNormals(); return g; };
    const tex1 = (u, v, y, ny, x, z) => { const h0 = Math.sin(x * 2100 + seed) * Math.sin(z * 1900 - seed) * Math.sin(y * 1700); return leather ? (h0 > 0.55 ? '#e4dabf' : '#efe7d1') : (h0 > 0.7 ? '#efe9da' : col); };
    const e = new THREE.Group(), cut = 0.62, hx = L / 2 * Math.cos(cut), hy = R / 2 * Math.sin(cut);
    const shell = KIT.made(add => { add(shape(new THREE.SphereGeometry(1, 26, 16, 0, TAU, cut, Math.PI - cut)), tex1, 0, shine); add(KIT.box(L * 0.22, 0.0009, 0.0014, -L * 0.05, R / 2 * (leather ? 0.97 : 1.0) + 0.0003, 0), '#4b4f55', 0, 0.2); });
    const cap = new THREE.Group(), capM = KIT.made(add => add(shape(new THREE.SphereGeometry(1, 26, 6, 0, TAU, 0, cut)), tex1, 0, shine)); cap.position.set(hx, hy, 0); capM.position.set(-hx, -hy, 0); cap.add(capM); e.add(shell, cap);
    // slits that a snake's or lizard's egg tooth cuts near the top of the blunt end
    const slit = new THREE.Group(); if (leather) { slit.add(KIT.made(add => { for (const [x, z, a, l] of [[0.24, 0.0, 0.15, 0.16], [0.28, R * 0.12, -0.5, 0.1], [0.2, -R * 0.12, 0.6, 0.09]]) { const yy = R / 2 * Math.sqrt(Math.max(0.05, 1 - (2 * x) ** 2 - (2 * z / R) ** 2)) * 1.04; add(KIT.box(L * l, 0.0014, 0.0011).rotateY(a).rotateZ(-x * 1.6).translate(L * x, yy, z), '#2b2520', 0, 0.1); } })); slit.visible = false; e.add(slit); }
    return { G: e, cap, slit, L, R };
  }
  /** After the first shed each baby leaves its old skin behind: thin, pale and crinkled, inside out from the nose. */
  const skinOn = q => !!(q.shed && q.k.sheds && q.tub && !q.fed);
  function skins(q, at) { const k = q.k, L = k.body === 'lizard' ? k.len * 0.6 : k.len * 0.62, r = (k.r || 0.008) * 1.08;
    return KIT.made(add => { for (let i = 0; i < Math.min(q.n, 9); i++) { const a0 = hash(q.id, 'sk', i) * TAU, x0 = at[i][0] + Math.cos(a0) * 0.05, z0 = at[i][1] + Math.sin(a0) * 0.05, P = [];
      for (let j = 0; j <= 10; j++) { const t = j / 10, w = Math.sin(t * 7 + i) * 0.025 * (1 - t * 0.3); P.push([clamp(x0 + Math.cos(a0 + 1.6) * (t - 0.5) * L * 0.55 + Math.cos(a0) * w, 0.02 - TUB.w / 2, TUB.w / 2 - 0.02), 0.003 + r * 0.4, clamp(z0 + Math.sin(a0 + 1.6) * (t - 0.5) * L * 0.55 + Math.sin(a0) * w, 0.02 - TUB.d / 2, TUB.d / 2 - 0.02)]); }
      add(KIT.tube(P, t => r * (0.5 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.6))) * (1 - 0.6 * t) * (0.75 + 0.25 * Math.sin(t * 47 + i)), 36, 7).scale(1, 0.4, 1), (u, v, y, ny, x, z) => Math.sin(x * 1500 + z * 900) * Math.sin(z * 1500 - x * 700) > 0.3 ? '#a99f86' : '#cfc6ad', 0, 0.45); } }); }
  /** Where each egg or young one lies in its tub, so that none lie inside another or through the wall: each is a set of
      round points (a young one's body path, an egg's long axis and the head peeking from it), pushed apart until they only touch. */
  const LAY = new Map();
  function layout(q, phase) {
    const k = q.k, n = q.n, key = q.id + (q.kind || k.name) + phase + n; if (LAY.has(key)) return LAY.get(key);
    const egg = phase !== 'young', [EL, ER] = k.egg || [0, 0], liz = k.body === 'lizard', start = egg ? eggSpots(k, q, n) : liz ? Array.from({ length: n }, (_, i) => [(i % 2 - 0.5) * (TUB.w - 0.2), ((i >> 1) - (Math.ceil(n / 2) - 1) / 2) * (TUB.d - 0.08) / Math.ceil(n / 2)]) : spots(n), shapes = [];
    for (let i = 0; i < n; i++) { let pts;
      if (egg) { pts = []; for (let s = -1; s <= 1.001; s += 0.5) pts.push([s * (EL - ER) / 2, 0, ER / 2]); if (phase === 'pipped') pts.push([EL / 2, 0, (k.r || 0.006) * 2.2], [EL / 2 + 0.012, 0, (k.r || 0.006) * 2.2], [EL / 2 + 0.022, 0, (k.r || 0.006) * 1.8]); }
      else if (k.body === 'turtle' || k.body === 'soft') pts = [[0, 0, k.len * 0.5], [k.len * 0.62, 0, k.len * 0.16], [-k.len * 0.3, 0, k.len * 0.2]];
      else { const P = restPath(k, i, 'rest'), liz = k.body === 'lizard', fat = (k.look === 'gaboon' ? 1.15 : 1) * 1.18; pts = P.filter((_, j) => j % 2 === 0 || j === P.length - 1).map((p, j, A) => { const u = j / (A.length - 1); return [p[0], p[2], k.r * (liz ? (u > 0.56 ? 2.3 : 1.2) : fat * (u > 0.86 ? 1.5 : 1))]; }); }
      const ry = egg ? (k.body === 'snake' ? (hash(q.id, 'e', i) - 0.5) * 1.2 : (hash(q.id, 'e', i) - 0.5) * 0.5) : liz ? (i % 2 ? Math.PI : 0) + (hash(q.id, i) - 0.5) * 0.3 : hash(q.id, i) * TAU, c0 = Math.cos(ry), s0 = Math.sin(ry);
      shapes.push({ x: start[i][0], z: start[i][1], ry, tilt: start[i][2] || 0, P: pts.map(([x, z, r]) => [x * c0 + z * s0, -x * s0 + z * c0, r]) }); shapes[i].R = Math.max(...shapes[i].P.map(p => Math.hypot(p[0], p[1]) + p[2])); }
    const X = TUB.w / 2 - 0.013, Z = TUB.d / 2 - 0.013, gap = 0.0015, fixed = [];
    if (!egg && k.egg && !k.born) for (const [i, e] of layout(q, 'pipped').entries()) { const c0 = Math.cos(e.ry), s0 = Math.sin(e.ry); void i; fixed.push({ x: e.x, z: e.z, P: [-1, -0.5, 0, 0.5, 1].map(u => { const x = u * (EL - ER) / 2; return [x * c0, -x * s0, ER / 2 + 0.002]; }) }); }       // the young first lie around the shells they climb out of
    for (let it = 0; it < 260; it++) { let moved = 0;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = shapes[a], B = shapes[b]; let worst = 0, nx = 0, nz = 0;
        if (Math.hypot(A.x - B.x, A.z - B.z) > A.R + B.R) continue;
        for (const p of A.P) for (const r of B.P) { const dx = A.x + p[0] - B.x - r[0], dz = A.z + p[1] - B.z - r[1], d = Math.hypot(dx, dz), o = p[2] + r[2] + gap - d; if (o > worst) { worst = o; nx = d > 1e-6 ? dx / d : 1; nz = d > 1e-6 ? dz / d : 0; } }
        if (worst > 0) { const m = worst * 0.5 + 0.0002; A.x += nx * m; A.z += nz * m; B.x -= nx * m; B.z -= nz * m; moved++; } }
      for (const A of shapes) for (const B of fixed) { let worst = 0, nx = 0, nz = 0; for (const p of A.P) for (const r of B.P) { const dx = A.x + p[0] - B.x - r[0], dz = A.z + p[1] - B.z - r[1], d = Math.hypot(dx, dz), o = p[2] + r[2] + gap - d; if (o > worst) { worst = o; nx = d > 1e-6 ? dx / d : 1; nz = d > 1e-6 ? dz / d : 0; } } if (worst > 0) { A.x += nx * (worst + 0.0002); A.z += nz * (worst + 0.0002); moved++; } }
      for (const A of shapes) { let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const p of A.P) { x0 = Math.min(x0, A.x + p[0] - p[2]); x1 = Math.max(x1, A.x + p[0] + p[2]); z0 = Math.min(z0, A.z + p[1] - p[2]); z1 = Math.max(z1, A.z + p[1] + p[2]); } if (x1 > X) A.x -= x1 - X; if (x0 < -X) A.x += -X - x0; if (z1 > Z) A.z -= z1 - Z; if (z0 < -Z) A.z += -Z - z0; }
      if (!moved && it > 4) break; }
    const out = shapes.map(A => ({ x: A.x, z: A.z, ry: A.ry, tilt: A.tilt, R: Math.max(...A.P.map(p => Math.hypot(p[0], p[1]) + p[2])) })); LAY.set(key, out); return out;
  }
  function fill(g, phase, live) {
    const q = g.userData.q, k = q.k, inner = g.userData.inner; for (const o of [...inner.children]) { inner.remove(o); o.traverse(m => m.geometry?.dispose()); }
    phase ||= q.live || q.clean || q.emerged ? 'young' : q.out ? 'pipped' : 'eggs'; g.userData.phase = phase; g.userData.eggs = [];
    const n = q.n, Ly = phase === 'young' ? layout(q, 'young') : null;
    g.userData.skin = phase === 'young' && skinOn(q);
    if (phase === 'young') { for (let i = 0; i < n; i++) { const b = baby(k, i, 'rest'); b.position.set(Ly[i].x, 0, Ly[i].z); b.rotation.y = Ly[i].ry; b.userData.R = Ly[i].R; inner.add(b); } if (g.userData.skin) inner.add(skins(q, Ly.map(a => [a.x, a.z]))); if (!live) fuseIn(inner); return; }
    const E2 = layout(q, 'pipped'), sunk = k.body === 'snake' ? 0.72 : k.leather ? 0.45 : 0.55;
    for (let i = 0; i < n; i++) {
      const p = eggOf(k, q, i, q.state === 'due' || phase === 'pipped'), e = p.G; e.position.set(E2[i].x, p.R / 2 * sunk, E2[i].z); e.rotation.y = E2[i].ry; e.rotation.x = E2[i].tilt * 0.6; inner.add(e);
      const E0 = { G: e, cap: p.cap, slit: p.slit, open: phase === 'pipped' ? 1 : 0, peek: phase === 'pipped' ? 1 : 0, head: null, wob: 0, i, delay: 0.6 + i * 0.9 + hash(q.id, i) * 0.6 }; g.userData.eggs.push(E0);
      if (phase === 'pipped') { E0.head = peeker(k, q, i); e.add(E0.head.G); E0.head.set(1, 0); openEgg(k, E0, 1); }
    }
    if (!live && phase === 'eggs') { fuseIn(inner); g.userData.eggs = []; }
  }
  /** How far an egg has opened: slits for leathery eggs (they sag a little), a lifted cap for hard ones. */
  function openEgg(k, E0, o) { if (k.leather) { E0.slit.visible = o > 0.02; E0.slit.scale.x = Math.max(0.01, o); E0.G.scale.y = 1 - 0.1 * o; } else E0.cap.rotation.z = 0.9 * ease(o); }

  /* ── The young: a soft tube along a path, with legs for lizards; small shells for turtles ── */
  const LOOK = {
    bull: (u, a) => { const b = Math.sin(u * 46 + Math.cos(a) * 0.6) > 0.3 && Math.cos(a) > -0.5; return b ? '#5a3d1e' : u > 0.93 ? '#b89558' : '#c8a96c'; },
    boa: (u, a) => (Math.sin(u * 60 + Math.sin(u * 13) * 1.5) > 0.45 && Math.cos(a) > -0.4 ? '#3a2716' : u > 0.6 ? '#a0703c' : '#b58a4c'),
    armen: (u, a) => (Math.abs(Math.sin(u * 70 + Math.cos(a) * 1.6)) > 0.8 && Math.cos(a) > -0.2 ? '#2e2a27' : '#a8a296'),
    timber: (u, a) => (u < 0.06 ? '#26211d' : Math.sin(u * 52 + Math.abs(Math.sin(a)) * 1.4) > 0.55 && Math.cos(a) > -0.3 ? '#3c2f24' : '#8b8275'),
    diamond: (u, a) => { const s = Math.abs(((u * 18) % 1) - 0.5) * 2, d = Math.abs(Math.sin(a)); return Math.abs(s - d) < 0.14 ? '#efe4c0' : s > d ? '#4a3a28' : '#7c6a4c'; },
    gaboon: (u, a) => { const s = Math.sin(u * 34), b = Math.cos(a); return b > 0.72 && s > 0.1 ? '#d2c29a' : s > 0.55 ? '#4a2f22' : Math.abs(Math.sin(a * 2 + u * 20)) > 0.72 ? '#6f5a72' : '#8a6a46'; },
    gila: (u, a) => (u > 0.82 || Math.sin(u * 30 + Math.sin(a * 3) * 0.8) > 0.2 ? '#1f1a17' : '#e77a4e'),
    iguana: (u, a) => (Math.sin(u * 40) > 0.6 && Math.cos(a) > 0 ? '#45513a' : u > 0.85 ? '#6d8458' : '#7e9867'),
    monitor: (u, a) => (Math.sin(u * 70) * Math.sin(a * 3) > 0.45 ? '#c9b65a' : Math.sin(u * 23) > 0.6 ? '#20231d' : '#3b4034') };
  const darker = (h, k) => { const q = new THREE.Color(h); q.multiplyScalar(k); return q; };
  /** A tube along points P (tail first) with radius r(u): geometry whose points can be moved every picture. */
  function tubeBody(k, N = 44, M = 10) {
    const pos = new Float32Array(N * M * 3), col = [], aN = new Int8Array(N * M * 4), idx = [], look = LOOK[k.look] || (() => '#999'), C = new THREE.Color(), lizard = k.body === 'lizard';
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u = i / (N - 1), a = j / M * TAU; C.set(look(u, a)); const belly = Math.cos(a) < -0.45; if (belly) C.lerp(new THREE.Color(lizard ? '#d9cfb8' : '#e6dcc3'), 0.6); col.push(C.r, C.g, C.b); aN[(i * M + j) * 4 + 3] = 17; }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c2 = a + M, d = b + M; idx.push(a, b, c2, b, d, c2); }       // wound so the outside faces out
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aN', new THREE.BufferAttribute(aN, 4, true)); g.setIndex(idx);
    const radius = u => { const L = k.len, r = k.r; if (lizard) return r * (u > 0.88 ? 0.55 + 0.45 * Math.sin((1 - u) / 0.12 * Math.PI / 2 + 0.3) : u > 0.4 ? 1.08 : lerp(0.18, 1, u / 0.4)); const tail = u < 0.12 ? lerp(0.22, 1, u / 0.12) : 1, head = u > 0.9 ? lerp(0.92, 0.72, (u - 0.9) / 0.1) : 1; return r * tail * head * (k.look === 'gaboon' ? 1.15 : 1); };
    const mesh = new THREE.Mesh(g, KIT.mat); mesh.frustumCulled = false;
    const t0 = V(0, 0, 0), n0 = V(0, 0, 0), b0 = V(0, 0, 0), up = V(0, 1, 0), p = V(0, 0, 0), nn = V(0, 0, 0);
    /** P: N points tail to head. flat: how much the body is pressed down (snakes lie flatter than round). */
    function set(P, flat = 0.72) {
      for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)]; t0.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); b0.crossVectors(t0, up); if (b0.lengthSq() < 1e-6) b0.set(1, 0, 0); b0.normalize(); n0.crossVectors(b0, t0).normalize(); const u = i / (N - 1), r = radius(u);
        for (let j = 0; j < M; j++) { const ang = j / M * TAU, cs = Math.cos(ang), sn = Math.sin(ang); nn.copy(n0).multiplyScalar(cs).addScaledVector(b0, sn); p.set(P[i][0], P[i][1] + r * flat, P[i][2]).addScaledVector(n0, cs * r * flat).addScaledVector(b0, sn * r * (lizard && u > 0.88 ? 1.15 : 1)); const q = (i * M + j); pos[q * 3] = p.x; pos[q * 3 + 1] = p.y; pos[q * 3 + 2] = p.z; aN[q * 4] = nn.x * 127; aN[q * 4 + 1] = nn.y * 127; aN[q * 4 + 2] = nn.z * 127; } }
      g.attributes.position.needsUpdate = true; g.attributes.aN.needsUpdate = true; g.computeBoundingSphere();
    }
    return { mesh, set, radius, N };
  }
  /** Eyes and, for lizards, four legs that follow the body's points. */
  const VIPER = { armen: 1, timber: 1, diamond: 1, gaboon: 1 };
  /** Head, eyes, a tongue for snakes and, for lizards, four legs that follow the body's points. */
  function extras(k, B, G2) {
    const r = k.r, lizard = k.body === 'lizard' || !!k.lizardHead, wide = VIPER[k.look] ? 1.18 : lizard ? 0.85 : 0.88, hl = lizard ? 1.25 : 1.35, hh = lizard ? 0.66 : 0.58, top = LOOK[k.look] || (() => '#888'), belly = lizard ? '#d9cfb8' : '#e6dcc3';
    const head = KIT.made(add => { const g = new THREE.SphereGeometry(1, 16, 10), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), taper = x > 0 ? 1 - 0.38 * x * x : 1 - 0.12 * x * x; p.setXYZ(j, x * hl * r, (y < 0 ? y * 0.75 : y) * hh * r * taper, z * wide * r * taper * (VIPER[k.look] && x < 0.2 ? 1 + 0.15 * (0.2 - x) : 1)); } g.computeVertexNormals();
      add(g, (u, v, y, ny, x, z) => ny < -0.4 ? belly : Math.abs(z) > wide * r * 0.62 && x < 0.1 && x > -hl * r * 0.7 && k.look !== 'gila' ? new THREE.Color(top(0.97, 0)).multiplyScalar(0.62).getStyle() : top(0.985, Math.atan2(z, y)), 0, lizard ? 0.22 : 0.32); });
    const eye = new THREE.SphereGeometry(1, 12, 9), em = KIT.made(add => { add(eye.clone(), '#16130f', 0, 1.7); add(eye.clone().scale(0.5, 0.5, 0.5).translate(0.55, 0.45, 0.62), '#8f7a42', 0, 0.8); }); const eyes = [em, em.clone()]; for (const e of eyes) { G2.add(e); e.scale.setScalar(r * 0.3); }
    G2.add(head); let tongue = null; if (!lizard || k.look === 'monitor') { tongue = KIT.made(add => { add(KIT.box(r * 1.4, r * 0.08, r * 0.1, r * 0.7, 0, 0), '#b4232d', 0, 0.7); for (const q of [-1, 1]) add(KIT.box(r * 0.55, r * 0.07, r * 0.08).rotateY(q * 0.45).translate(r * 1.6, 0, q * r * 0.11), '#b4232d', 0, 0.7); }); tongue.visible = false; G2.add(tongue); }
    const legs = k.body === 'lizard' ? [0, 1, 2, 3].map(() => { const m = KIT.made(add => { add(new THREE.CapsuleGeometry(r * 0.32, r * 2.2, 3, 6).rotateZ(Math.PI / 2).translate(r * 1.3, 0, 0), top(0.6, 0), 0, 0.3); for (let f = 0; f < 4; f++) add(KIT.box(r * 0.7, r * 0.12, r * 0.12).rotateY(-0.6 + f * 0.4).translate(r * 2.85, -r * 0.1, (f - 1.5) * r * 0.18), top(0.6, 0), 0, 0.3); }); G2.add(m); return m; }) : [];
    const t = V(0, 0, 0), s = V(0, 0, 0), X = V(1, 0, 0), c0 = V(0, 0, 0);
    return function place(P, flat = 0.72, tg = 0, step) {
      const N = P.length, h = P[N - 1], h2 = P[N - 4]; t.set(h[0] - h2[0], h[1] - h2[1], h[2] - h2[2]).normalize(); s.set(-t.z, 0, t.x).normalize();
      c0.set(h[0], h[1] + r * flat * (lizard ? 1.05 : 0.95), h[2]).addScaledVector(t, r * 0.55); head.position.copy(c0); head.quaternion.setFromUnitVectors(X, t);
      eyes.forEach((e, i) => e.position.copy(c0).addScaledVector(t, r * 0.42).addScaledVector(s, (i ? 1 : -1) * wide * r * 0.72).add(V(0, hh * r * 0.42, 0)));
      if (tongue) { tongue.visible = tg > 0.02; tongue.position.copy(c0).addScaledVector(t, hl * r * 0.92).add(V(0, -hh * r * 0.2, 0)); tongue.quaternion.copy(head.quaternion); tongue.scale.set(Math.max(0.01, tg), 1, 1); }
      legs.forEach((m, i) => { const a = P[Math.round((i < 2 ? 0.8 : 0.48) * (N - 1))], b = P[Math.round((i < 2 ? 0.76 : 0.44) * (N - 1))], side = i % 2 ? 1 : -1, dx = a[0] - b[0], dz = a[2] - b[2], yaw = Math.atan2(dz, dx); m.position.set(a[0], a[1] + r * 0.35, a[2]); const ph = step === undefined ? null : step + (i === 0 || i === 3 ? 0 : Math.PI), sw = ph === null ? 0 : Math.sin(ph) * 0.55; m.rotation.set(0, -yaw + side * (Math.PI / 2 - sw), -0.35 + (ph === null ? 0 : 0.3 * Math.max(0, Math.cos(ph)))); });
    };
  }
  /** A whole baby at rest: snakes coiled, lizards in a lazy S, turtles on their feet. */
  function baby(k, i, how) {
    const g = new THREE.Group();
    if (k.body === 'turtle' || k.body === 'soft') { g.add(KIT.made(add => {
      const L = k.len, spider = k.body === 'turtle', dome = new THREE.SphereGeometry(L / 2, 18, 10, 0, TAU, 0, Math.PI / 2).scale(1, spider ? 0.75 : 0.22, 0.86), p = dome.attributes.position;
      add(dome.translate(0, L * 0.06, 0), (u, v, y, ny, x, z) => { if (!spider) return Math.sin(x * 900) * Math.sin(z * 900) > 0.6 ? '#4f5a3c' : '#7c875c'; const a = Math.atan2(z, x), r = Math.hypot(x, z) / (L / 2), star = Math.abs(Math.sin(a * 3 + r * 2)) > 0.82 || Math.abs(r - 0.5) < 0.06; return star ? '#e8c55a' : '#2b2a24'; }, 0, 0.55); void p;
      add(KIT.ball(L * 0.15, L * 0.55, L * 0.1, 0, 1.2, 0.8, 0.9), spider ? '#6c6045' : '#6f7854', 0, 0.3); if (!spider) add(KIT.rod(L * 0.03, 0, L * 0.12, 0, 0).rotateY(Math.PI / 2).translate(L * 0.7, L * 0.1, 0), '#5e6648', 0, 0.3);
      for (const [x, z] of [[0.32, 0.33], [0.32, -0.33], [-0.3, 0.3], [-0.3, -0.3]]) add(KIT.ball(L * 0.09, x * L, L * 0.04, z * L, 1.4, 0.6, 1), spider ? '#6c6045' : '#6f7854', 0, 0.3);
      add(KIT.ball(L * 0.025, L * 0.66, L * 0.15, L * 0.06), '#111', 0, 1.6); add(KIT.ball(L * 0.025, L * 0.66, L * 0.15, -L * 0.06), '#111', 0, 1.6); })); g.userData.turtle = true; return g; }
    const B = tubeBody(k), P = restPath(k, i, how); B.set(P); g.add(B.mesh); const ex = extras(k, B, g); ex(P); Object.assign(g.userData, { B, P, ex }); return g;
  }
  function restPath(k, i, how) {
    const N = 44, L = k.len, out = [];
    if (k.body === 'lizard') {          // body and head fairly straight, the long tail curled round beside it, all inside a small tub corner
      const body = 0.42, R0 = L * 0.12, side = hash(i, 'side') < 0.5 ? 1 : -1, P0 = [];
      for (let j = 0; j < N; j++) { const u = j / (N - 1); if (u >= 1 - body) { const s = (u - (1 - body)) * L; P0.push([s, 0, Math.sin(s / L * 7 + i) * L * 0.02]); } else { const a = (1 - body - u) / (1 - body) * Math.PI * 1.45, rr = R0 * (1 - 0.35 * (1 - body - u) / (1 - body)); P0.push([-Math.sin(a) * rr, 0, side * (rr - Math.cos(a) * rr)]); } }
      const cx = P0.reduce((s, p) => s + p[0], 0) / N, cz = P0.reduce((s, p) => s + p[2], 0) / N; return P0.map(p => [p[0] - cx, 0, p[2] - cz]); }
    // a snake lies in a flat spiral, head on top in the middle
    const tight = 1, r1 = Math.max(k.r * 2.4, Math.min(0.05, Math.sqrt(L * k.r * 2.1 / Math.PI)) * tight), lap = 2.05 * k.r, floor = tight < 1 ? Math.max(k.r * 1.2, r1 - lap * 1.2) : k.r * 1.2; let a = 0, r = r1, s = 0, y = 0; const pts = [];
    while (s < L) { pts.push([Math.cos(a) * r, y, Math.sin(a) * r, s]); const da = 0.08; const ds = r * da; a -= da; s += ds; const want = r1 - lap * (-a) / TAU; if (tight < 1 && want < floor) y += lap * 0.98 * da / TAU; r = Math.max(floor, want); }       // laps that do not fit inside lie on top
    for (let j = 0; j < N; j++) { const u = j / (N - 1), at = u * (pts.length - 1), q = pts[Math.min(pts.length - 1, Math.round(at))]; const lift = u > 0.82 ? (u - 0.82) / 0.18 * k.r * 2.2 : 0; out.push([q[0], q[1] + lift, q[2]]); }
    return out;
  }
  /** A head that pushes out of a slit in its egg and looks about: a short piece of body, or a little turtle head. */
  function peeker(k, q, i) {
    const g = new THREE.Group(), [Le, Re] = k.egg;
    if (k.body === 'turtle' || k.body === 'soft') { const L = k.len, soft = k.body === 'soft', m = KIT.made(add => { add(KIT.ball(L * 0.2, 0, 0, 0, 1.25, 0.8, 0.95), soft ? '#6f7854' : '#5d5240', 0, 0.3); if (soft) add(KIT.rod(L * 0.045, 0, L * 0.16, 0, 0).rotateZ(-Math.PI / 2).translate(L * 0.2, 0, 0), '#5e6648', 0, 0.3); add(KIT.ball(L * 0.04, L * 0.13, L * 0.07, L * 0.085), '#111', 0, 1.6); add(KIT.ball(L * 0.04, L * 0.13, L * 0.07, -L * 0.085), '#111', 0, 1.6); }); g.add(m); return { G: g, set(k1, t) { m.position.set(Le * 0.36 + L * 0.16 * k1, Re * 0.18 * k1, 0); m.rotation.y = Math.sin(t * 1.3 + i) * 0.35 * k1; m.visible = k1 > 0.02; } }; }
    const kk = { ...k, len: Math.min(k.len * 0.4, 0.09), body: k.body === 'lizard' ? 'snake' : k.body, lizardHead: k.body === 'lizard' }, B = tubeBody(kk, 18, 8), ex = extras(kk, B, g); g.add(B.mesh); const P = Array.from({ length: 18 }, () => [0, 0, 0]);
    return { G: g, set(k1, t) {          // k1: how far out, 0 inside the egg, 1 neck out; the start stays inside
      const Lr = kk.len, out = Math.min(Lr * 0.5, Le * 0.55), back = -Le * 0.3; for (let j = 0; j < 18; j++) { const u = j / 17, s = (u - 1) * Lr + k1 * out, x = Math.max(back, s), sway = Math.max(0, s) / out; P[j][0] = Math.min(x, Le * 0.25) + Math.max(0, x - Le * 0.25) * Math.cos(sway * 0.55); P[j][1] = -kk.r * 0.7 + Math.max(0, x - Le * 0.25) * Math.sin(sway * 0.55) * 0.8;          /* the rest of the body stays folded inside the shell; only head and a little neck look out, low over the egg */ P[j][2] = Math.sin(t * 1.7 + i + u * 2) * 0.006 * sway; }
      B.set(P, 1); ex(P, 1, k1 > 0.9 ? clamp((Math.sin(t * 1.3 + i * 2.1) - 0.8) / 0.2, 0, 1) * (0.6 + 0.4 * Math.sin(t * 40)) : 0); g.visible = k1 > 0.02; } };
  }

  /* ── The trolley with a top that rises, so trays move level from shelf to shelf ── */
  function trolley() {
    const g = new THREE.Group(), base = KIT.made(add => { add(KIT.soft(0.5, 0.04, 0.66, 0.012, 0, 0.16, 0), '#c3cbce', 0, 1.2); for (const x of [-0.2, 0.2]) for (const z of [-0.28, 0.28]) { add(KIT.rod(0.04, -0.015, 0.015, 0, 0.045).rotateY(Math.PI / 2).translate(x, 0, z), '#2a2f31', 0, 0.4);   /* each wheel under its own leg */ add(KIT.box(0.03, 0.1, 0.03, x, 0.1, z), '#9aa3a6', 0, 1.3); } add(KIT.box(0.06, 0.5, 0.06, 0, 0.4, 0.27), '#9aa3a6', 0, 1.3); add(KIT.rod(0.012, -0.22, 0.22, 0, 0.98).rotateY(Math.PI / 2).translate(0, 0, 0.33), '#2f8f86', 0, 0.6); for (const x of [-0.22, 0.22]) add(KIT.box(0.025, 0.85, 0.025, x, 0.6, 0.33), '#c3cbce', 0, 1.3); });
    const post = KIT.made(add => add(KIT.box(0.045, 1, 0.045, 0, 0.5, 0), '#dfe5e6', 0, 1.6)), top = new THREE.Group(); top.add(KIT.made(add => { add(KIT.soft(0.5, 0.03, 0.42, 0.01, 0, 0, 0), '#e7ece9', 0, 0.8); for (const [a, b, x, z] of [[0.5, 0.012, 0, 0.21], [0.5, 0.012, 0, -0.21]]) add(KIT.box(a, 0.03, b, x, 0.02, z), '#2f8f86', 0, 0.6); }));
    g.add(base, post, top); post.position.set(0, 0.18, 0); G.add(g); CART.G = g; CART.top = top; CART.post = post; CART.solid = solid(0, 0, 0, 0); placeCart();
  }
  function placeCart() { const g = CART.G; if (!g) return; g.position.set(CART.x, F, CART.z); g.rotation.y = CART.yaw; const h = CART.lift; CART.top.position.y = h; CART.post.scale.y = Math.max(0.05, h - 0.18); const c0 = Math.abs(Math.cos(CART.yaw)), s0 = Math.abs(Math.sin(CART.yaw)), hx = 0.25 * c0 + 0.33 * s0, hz = 0.33 * c0 + 0.25 * s0; Object.assign(CART.solid, { x0: CART.x - hx, x1: CART.x + hx, z0: CART.z - hz, z1: CART.z + hz, on: made && G.visible }); }

  /* ── Warm box, crate, boards ── */
  const BOXL = { lid: null, k: 0, to: 0 }, CR = { flap: null, k: 0, to: 0, tag: null, G: null };
  function boxAndCrate() {
    G.add(KIT.made(add => { add(KIT.soft(0.52, 0.2, 0.6, 0.02, BOX.x, BOX.y + 0.1, BOX.z), '#f3ede0', 0, 0.15); add(KIT.box(0.4, 0.17, 0.5, BOX.x, BOX.y + 0.12, BOX.z), '#e7dfcc', 0, 0.1); }));
    const lid = new THREE.Group(); lid.position.set(BOX.x - 0.26, BOX.y + 0.2, BOX.z); lid.add(KIT.made(add => { add(KIT.soft(0.54, 0.05, 0.62, 0.02, 0.27, 0.025, 0), '#f6f1e6', 0, 0.15); add(KIT.soft(0.04, 0.03, 0.16, 0.01, 0.52, 0.04, 0), '#2f8f86', 0, 0.5); })); G.add(lid); BOXL.lid = lid;
    const sign = own2(256, 64, (g, w, h) => { g.fillStyle = '#2f8f86'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `600 30px ${FF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WARM BOX', w / 2, h / 2 + 2); }); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.055), new THREE.MeshBasicMaterial({ map: tex(sign, false) })); m.position.set(BOX.x + 0.262, BOX.y + 0.1, BOX.z); m.rotation.y = Math.PI / 2; G.add(m); }
    // The travel crate: plywood with air holes, a flap at the front
    const cg = new THREE.Group(); cg.position.set(CRATE.x, CRATE.y, CRATE.z); CR.G = cg; G.add(cg);
    const ply = '#d6b483', edge = '#b48d57'; cg.add(KIT.made(add => { add(KIT.box(0.6, 0.015, 0.46, 0, 0.0075, 0), ply, 0, 0.2); add(KIT.box(0.6, 0.015, 0.46, 0, 0.255, 0), ply, 0, 0.2); add(KIT.box(0.015, 0.26, 0.46, -0.3, 0.13, 0), ply, 0, 0.2); add(KIT.box(0.015, 0.26, 0.46, 0.3, 0.13, 0), ply, 0, 0.2); add(KIT.box(0.6, 0.26, 0.015, 0, 0.13, 0.23), ply, 0, 0.2); for (const x of [-0.3, 0.3]) for (const z of [-0.23, 0.23]) add(KIT.box(0.03, 0.27, 0.03, x, 0.135, z), edge, 0, 0.25); for (const x of [-0.31, 0.31]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) add(new THREE.CircleGeometry(0.012, 10).rotateY(x > 0 ? Math.PI / 2 : -Math.PI / 2).translate(x * 1.003, 0.08 + i * 0.1, -0.13 + j * 0.09), '#3a2c1c', 0, 0); }));
    const flap = new THREE.Group(); flap.position.set(0, 0.0, -0.23); flap.add(KIT.made(add => { add(KIT.box(0.57, 0.24, 0.015, 0, 0.13, 0), ply, 0, 0.2); add(KIT.soft(0.08, 0.02, 0.02, 0.006, 0, 0.22, -0.012), '#8a9295', 0, 1.4); for (let i = 0; i < 5; i++) add(new THREE.CircleGeometry(0.012, 10).rotateY(Math.PI).translate(-0.2 + i * 0.1, 0.16, -0.009), '#3a2c1c', 0, 0); })); cg.add(flap); CR.flap = flap;
    CR.tagK = own2(256, 128, () => {}); CR.tagT = live(CR.tagK); const tg = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: CR.tagT })); tg.position.set(0, 0.13, -0.248); tg.rotation.y = Math.PI; flap.add(tg); CR.tag = tg; tagCrate(null);
  }
  function tagCrate(q) { const g = CR.tagK.getContext('2d'), w = 256, h = 128; g.fillStyle = '#fff8e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4372b'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#c4372b'; g.font = `700 24px ${FF}`; g.textAlign = 'center'; g.fillText('LIVE ANIMALS', w / 2, 34); g.fillStyle = '#26332f'; g.font = `600 22px ${FF}`; g.fillText(q ? q.k.young.replace(/^baby /, 'Baby ') : 'This side up', w / 2, 70, 236); g.font = `500 20px ${FF}`; g.fillText(q ? `To a zoo in ${q.to || q.place}` : '↑ ↑ ↑', w / 2, 102, 236); CR.tagT.needsUpdate = true; }
  const CAL = { k: null, t: null, key: '' }, HOME = { k: null, t: null, key: '' };
  function walls() {
    CAL.k = own2(1280, 800, () => {}); CAL.t = live(CAL.k); HOME.k = own2(640, 720, () => {}); HOME.t = live(HOME.k);
    const frame = (x, w, y0, y1) => G.add(KIT.made(add => { add(KIT.soft(w + 0.06, y1 - y0 + 0.06, 0.03, 0.01, x, F + (y0 + y1) / 2, H.z1 - 0.016), '#2f8f86', 0, 0.4); }));
    frame(22.05, 1.6, 1.02, 2.02); { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: CAL.t })); m.position.set(22.05, F + 1.52, H.z1 - 0.033); m.rotation.y = Math.PI; G.add(m); CAL.m = m; }
    frame(23.42, 0.72, 1.12, 1.93); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.81), new THREE.MeshBasicMaterial({ map: HOME.t })); m.position.set(23.42, F + 1.525, H.z1 - 0.033); m.rotation.y = Math.PI; G.add(m); HOME.m = m; }
    // A sign over the door, on both sides
    const sign = own2(512, 128, (g, w, h) => { g.fillStyle = '#2f7f6d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#eaf7f1'; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 58px ${FF}`; g.fillText('INCUBATORS', w / 2, h / 2 + 4); }), st = tex(sign, false);
    for (const [x, yaw] of [[H.x0 - 0.006, -Math.PI / 2], [H.x0 + 0.006, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshBasicMaterial({ map: st })); m.position.set(x, F + D.h + 0.2, D.z); m.rotation.y = yaw; (yaw < 0 ? o.scanGroup : G).add(m); }
  }

  /* ── Things that make it a working room: supplies, cords, a sink, a dial, a clock, a poster ── */
  const CLK = { h: null, m: null };
  function dress() {
    const P = new THREE.Group(); G.add(P);
    const thing = (f, x, y, z, yaw = 0, s = 1) => { const m = KIT.made(f); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(s); P.add(m); return m; };
    // nursery rack, top shelf: two misters, gloves, cups for first meals, a bag of vermiculite, the gram scale
    const top = F + 1.51; thing(KIT.THING.mister, 24.2, top, -14.22, -0.3); thing(KIT.THING.gloves, 24.12, top, -13.9, E);
    P.add(KIT.made(add => { for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.052, 0.046, 0.05, 20, 1, true).translate(24.15, top + 0.025 + i * 0.014, -13.55), '#e8f1f2', 0, 0.9); add(new THREE.CylinderGeometry(0.054, 0.054, 0.006, 20).translate(24.15, top + 0.098, -13.55), '#dfe9ea', 0, 0.7);
      add(KIT.soft(0.26, 0.3, 0.14, 0.04, 24.16, top + 0.15, -13.1), (u, v, y) => y > top + 0.2 && y < top + 0.26 ? '#2f8f86' : '#efe6d2', 0, 0.2); add(KIT.soft(0.2, 0.03, 0.13, 0.01, 24.16, top + 0.315, -13.1), '#e4dac4', 0, 0.2);
      // cords: every incubator on the north racks plugs into the conduit up the wall
      for (const s of SLOTS) if (!s.turn) add(KIT.rod(0.0035, s.y + IN.h - 0.02, F + 2.48, s.x + 0.24, H.z0 + 0.05), '#24292b', 0, 0.5); for (const s of SLOTS) if (s.turn) add(KIT.rod(0.0035, s.y + IN.h - 0.02, F + 1.98, H.x1 - 0.05, s.z - 0.24), '#24292b', 0, 0.5);
      add(KIT.box(0.05, 0.05, 0.05, H.x1 - 0.03, F + 2.0, -16.2), '#c9d1d3', 0, 1.2); add(KIT.rod(0.012, F + 2.0, F + 2.5, H.x1 - 0.03, -16.2), '#c9d1d3', 0, 1.4); add(KIT.box(0.05, 0.05, 0.6, H.x1 - 0.03, F + 2.5, -16.7), '#c9d1d3', 0, 1.4);
      // the dial: temperature and humidity of the room, between the racks
      const dx = 21.86, dy = F + 1.58, dz = H.z0 + 0.012; add(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 32).rotateX(Math.PI / 2).translate(dx, dy, dz + 0.011), '#c9ced0', 0, 1.7); add(new THREE.CircleGeometry(0.072, 32).translate(dx, dy, dz + 0.0225), '#fbfaf4', 0, 0.3);
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.25 - i * 0.15); add(KIT.box(0.0025, 0.012, 0.001, 0, 0.058, 0).rotateZ(a - Math.PI / 2).translate(dx, dy, dz + 0.0235), i % 5 ? '#5a6466' : '#c4372b', 0, 0.3); }
      add(KIT.box(0.004, 0.058, 0.002, 0, 0.026, 0).rotateZ(-0.5).translate(dx, dy, dz + 0.025), '#c4372b', 0, 0.5); add(KIT.box(0.003, 0.045, 0.002, 0, 0.02, 0).rotateZ(1.1).translate(dx, dy, dz + 0.026), '#2a3133', 0, 0.5); add(KIT.ball(0.006, dx, dy, dz + 0.027), '#2a3133', 0, 1);
      // a hand sink by the south wall, with a soap pump
      const sx = 23.25, sz = -12.02; add(KIT.box(0.5, 0.78, 0.5, sx, F + 0.39, sz), '#dfe4e0', 0, 0.35); add(KIT.box(0.004, 0.66, 0.44, sx - 0.002, F + 0.42, sz + 0.0), '#cfd6d2', 0, 0.35); add(KIT.soft(0.54, 0.04, 0.54, 0.01, sx, F + 0.8, sz + 0.01), '#cfd6d8', 0, 1.7);
      add(KIT.box(0.38, 0.012, 0.3, sx, F + 0.802, sz - 0.02), '#8f989b', 0, 1.8); add(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 14).translate(sx, F + 0.81, sz - 0.02), '#4e5658', 0, 1.6);
      add(KIT.rod(0.011, F + 0.82, F + 1.0, sx, sz + 0.2), '#dfe5e6', 0, 1.9); add(KIT.rod(0.01, 0, 0.13, 0, 0).rotateX(-Math.PI / 2).translate(sx, F + 1.0, sz + 0.2), '#dfe5e6', 0, 1.9); add(KIT.rod(0.008, F + 0.96, F + 1.0, sx, sz + 0.07), '#dfe5e6', 0, 1.9);
      for (const q of [-1, 1]) add(KIT.soft(0.05, 0.018, 0.02, 0.006, sx + q * 0.07, F + 0.84, sz + 0.2), '#dfe5e6', 0, 1.9);
      add(new THREE.CylinderGeometry(0.028, 0.03, 0.12, 16).translate(sx + 0.19, F + 0.88, sz + 0.18), '#e7a24a', 0, 0.9); add(KIT.rod(0.006, F + 0.94, F + 0.98, sx + 0.19, sz + 0.18), '#f2f2ee', 0, 0.8); add(KIT.box(0.012, 0.012, 0.04, sx + 0.19, F + 0.98, sz + 0.165), '#f2f2ee', 0, 0.8);
      // backup power: a red outlet box by the door
      add(KIT.soft(0.012, 0.16, 0.12, 0.004, H.x0 + 0.028, F + 0.42, -15.9), '#c4372b', 0, 0.6); for (const z of [-15.93, -15.87]) add(KIT.box(0.004, 0.02, 0.008, H.x0 + 0.036, F + 0.42, z), '#2a2f31', 0, 0.4);
      // the clock's face on the east wall
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 40).rotateZ(Math.PI / 2).translate(H.x1 - 0.016, F + 2.35, -13.42), '#2f3638', 0, 1.1); add(new THREE.CircleGeometry(0.145, 40).rotateY(-Math.PI / 2).translate(H.x1 - 0.032, F + 2.35, -13.42), '#fbfaf4', 0, 0.3);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; add(KIT.box(0.001, i % 3 ? 0.012 : 0.024, 0.004, H.x1 - 0.033, F + 2.35 + Math.cos(a) * 0.125, -13.42 + Math.sin(a) * 0.125).rotateX(0), '#2a3133', 0, 0.3); }
    }));
    fuseIn(P);
    const hand = (l, w) => { const m = KIT.made(add => add(KIT.box(0.002, l, w, 0, l / 2 - 0.015, 0), '#1e2426', 0, 0.4)); m.position.set(H.x1 - 0.036, F + 2.35, -13.42); G.add(m); return m; }; CLK.h = hand(0.085, 0.008); CLK.m = hand(0.12, 0.005);
    // a poster over the racks: how keepers treat eggs
    const k = own2(640, 400, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7f6d'; g.fillRect(0, 0, w, 74); g.fillStyle = '#fff'; g.font = `700 42px ${FF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('How we care for eggs', w / 2, 39);
      const rows = [['✎', 'Mark the top of every egg with a pencil.'], ['↻', 'Never turn an egg over. The baby inside could drown.'], ['🌡', 'Same warmth every day. Check it and tick the calendar.'], ['💧', 'Damp vermiculite, never wet. A water tray keeps the air moist.']];
      rows.forEach(([i, t], n) => { const y = 120 + n * 72; g.fillStyle = '#e9f4ef'; g.beginPath(); g.arc(56, y, 28, 0, TAU); g.fill(); g.fillStyle = '#2f7f6d'; g.font = `600 30px ${FF}`; g.fillText(i, 56, y + 2); g.textAlign = 'left'; g.fillStyle = '#26332f'; g.font = `500 26px ${FF}`; g.fillText(t, 100, y, 520); g.textAlign = 'center'; }); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.6), new THREE.MeshBasicMaterial({ map: tex(k, false) })); pm.position.set(21.86, F + 2.36, H.z0 + 0.01); G.add(pm);
    solid(22.98, 23.52, -12.3, H.z1);
  }
  function clockStep() { if (!CLK.h) return; const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60; CLK.h.rotation.x = -h / 12 * TAU; CLK.m.rotation.x = -m / 60 * TAU; }
  /* ── The door in the scan room's east wall: a casing on each side and a mint steel leaf that swings into this room ── */
  const DR = { k: 0, leaf: null, bar: null };
  function door() {
    const tone = { rim: ['#5e8c80', 0.5], paint: ['#93cbb9', 0.5] };
    for (const [x, turn, to] of [[H.x0 - 0.004, -Math.PI / 2, o.scanGroup], [H.x0 + 0.004, Math.PI / 2, G]]) to.add(c.doors.mesh(add => c.doors.casing(c.doors.at(add, x, F, D.z, turn), { w: D.w - 0.002, h: D.h - 0.002, band: 0.07, back: 0.03, style: 'steel', role: 'rim' }), null, tone));
    const hinge = new THREE.Group(); hinge.position.set(H.x0 + 0.03, 0, D.z - D.w); const leaf = c.doors.mesh(add => c.doors.steelLeaf(c.doors.at(add, 0, F, 0), { w: D.w - 0.004, h: D.h - 0.006, t: 0.045, hinge: 1, pane: [0.17 - D.w, D.w - 0.17, 1.15, 1.8] }), null, tone);
    leaf.rotation.y = Math.PI / 2; leaf.position.set(0, 0, D.w); const holder = new THREE.Group(); holder.add(leaf); hinge.add(holder); o.scanGroup.parent.add(hinge); DR.leaf = hinge;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(D.w * 2 - 0.34, 0.65), new THREE.MeshBasicMaterial({ color: '#cfeae4', transparent: true, opacity: 0.35, side: THREE.DoubleSide })); pane.rotation.y = Math.PI / 2; pane.position.set(0, F + 1.475, D.w); holder.add(pane);
    DR.floor = new THREE.Mesh(new THREE.PlaneGeometry(0.14, D.w * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9aa39f' })); DR.floor.position.set(H.x0, F + 0.002, D.z); o.scanGroup.parent.add(DR.floor);
  }
  DR.bar = solid(H.x0 - 0.06, H.x0 + 0.06, D.z - D.w, D.z + D.w);
  /** Walls and furniture for walking. The west wall leaves the doorway open. */
  function solidsOut() {
    solid(H.x0 - 0.05, H.x0 + 0.08, H.z0 - 0.5, D.z - D.w); solid(H.x0 - 0.05, H.x0 + 0.08, D.z + D.w, H.z1 + 0.05); solid(19.9, H.x1 + 1, H.z0 - 2, H.z0); solid(H.x1, H.x1 + 1, H.z0 - 1, H.z1 + 1); solid(19.9, H.x1 + 1, H.z1, -6.6);
  }
  solidsOut();
  function solidsIn() {
    solid(20.3, 21.75, H.z0, -16.38); solid(21.95, 23.4, H.z0, -16.38); solid(23.8, H.x1, -16.42, -14.96); solid(23.86, H.x1, -14.6, -12.24); solid(H.x0, 19.68, -12.95, H.z1); solid(20.2, 21.0, -12.4, H.z1); solid(19.12, 19.9, -15.42, -14.55);     // the open door leaf rests here
  }
  c.nodes?.push([18.6, D.z], [19.7, D.z], [21.6, -14.3], [22.6, -13.2], [20.9, -15.4]);

  const here = () => player.x > H.x0 + 0.02 && player.z < H.z1 && player.z > H.z0, near = () => Math.abs(player.z - D.z) < 0.75 && player.x > 17.9 && player.x < 20.3;
  /** Which way leads through the door: from the scan room in, or back out. */
  const inWay = (then) => [{ x: 18.55, z: D.z, yaw: E, pitch: -0.05, hatch: true, when: () => true }, { x: 19.75, z: D.z, yaw: E, pitch: -0.05, hatch: true, when: () => DR.k > 0.9 }, { ...(then || { x: 20.6, z: -14.3, yaw: Math.atan2(-1.4, 1.5), pitch: -0.12 }), when: () => true }];
  const outWay = () => [{ x: 19.75, z: D.z, yaw: -E, pitch: -0.05, hatch: true, when: () => true }, { x: 18.5, z: D.z, yaw: -E, pitch: -0.05, hatch: true, when: () => DR.k > 0.9 }, { x: 17.4, z: -13.9, yaw: 0.4, pitch: -0.05, when: () => true }];
  function doorStep(dt) {
    const g = o.go()[0], face = -Math.sin(player.yaw) * (here() ? -1 : 1), want = g ? !!g.hatch : near() && (DR.k > 0 || face > 0.6) || T.job?.door;
    const v = clamp(DR.k + (want ? dt : -dt) / 0.55, 0, 1); if (v !== DR.k) { if (DR.k === 0) c.sound('click'); if (v === 0) c.sound('tap'); DR.k = v; } if (DR.leaf) DR.leaf.rotation.y = -1.5 * ease(DR.k);
    DR.bar.on = DR.k < 0.6; DR.bar.x0 = DR.bar.on ? H.x0 - 0.06 : 999; DR.bar.x1 = DR.bar.on ? H.x0 + 0.06 : 999.1;
  }
  const doorHit = ray => { const t = (H.x0 - ray.origin.x) / ray.direction.x, z = ray.origin.z + ray.direction.z * t, y = ray.origin.y + ray.direction.y * t - F; return t > 0 && Math.abs(z - D.z) < D.w + 0.1 && y > 0 && y < D.h + 0.35 ? t : 0; };

  /* ── Boards ── */
  function used() { const S = new Set(), B = new Set(); for (const q of list) { if (/in|due|hatched/.test(q.state) && q.slot >= 0) S.add(q.slot); if (/nursery|ready/.test(q.state) && q.bed >= 0) B.add(q.bed); } T.slots = S; T.beds = B; }
  function drift(q, d) { const r = hash(q.id, d); if (r < 0.45) return 0; return r < 0.8 ? -(1 + Math.floor(hash(q.id, d, 'a') * 3)) : 1 + Math.floor(hash(q.id, d, 'b') * 2); }
  const today = () => dayNo(now()), kids = (q, w = 'young') => `${w} ${q.k.lc}${q.n === 1 ? '' : 's'}`;
  /** What the incubator shows now. */
  function reading(q) { const d = today(), off = q.temps?.has(d) ? 0 : drift(q, d), v = q.k.temp + off + (T.fix?.q === q ? T.fix.v : 0); return Math.round(v * 10) / 10; }
  function boards(force) {
    if (!made) return; records(force); usMap(force); const d = today(), act = list.filter(q => /in|due|hatched/.test(q.state));
    const key = JSON.stringify([d, act.map(q => [q.id, q.slot, q.state, Math.floor(q.eggDays), reading(q), q.temps?.has(d)]), T.fix?.v]);
    if (force || key !== DISP.key) { DISP.key = key; const g = DISP.k.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
      SLOTS.forEach((s, i) => { const x = (i % 2) * 512, y = (i / 2 | 0) * 102.4, q = act.find(a => a.slot === i); g.fillStyle = '#0d1011'; g.fillRect(x, y, 512, 102); g.fillStyle = '#161b1c'; g.fillRect(x + 8, y + 8, 496, 86);
        if (!q) { g.fillStyle = '#3b2522'; g.font = `700 60px "IBM Plex Mono", ui-monospace, monospace`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('--.-°', x + 24, y + 54); g.fillStyle = '#4a5653'; g.font = `600 26px ${FF}`; g.textAlign = 'right'; g.fillText('EMPTY', x + 496, y + 54); return; }
        const r = reading(q), ok = Math.abs(r - q.k.temp) < 0.5; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = q.state === 'due' || q.state === 'hatched' ? '#7ee07a' : ok ? '#ff5a3c' : '#ffb13c'; g.font = `700 70px "IBM Plex Mono", ui-monospace, monospace`; g.fillText(`${r.toFixed(1)}°F`, x + 20, y + 54);
        g.font = `600 28px ${FF}`; g.fillStyle = '#a9c2bb'; g.textAlign = 'right'; g.fillText(q.state === 'due' ? 'HATCHING!' : q.state === 'hatched' ? 'HATCHED' : `DAY ${Math.min(q.k.days, Math.floor(q.eggDays) + 1)} OF ${q.k.days}`, x + 496, y + 34); const done = q.temps?.has(d) || q.state !== 'in'; g.fillStyle = done ? '#7ee07a' : '#ffb13c'; g.fillText(q.state !== 'in' ? 'TAP TO WATCH' : done ? '✓ CHECKED' : 'CHECK ME', x + 496, y + 72); });
      DISP.t.needsUpdate = true; { const C = GLOW.m.geometry.attributes.color; SLOTS.forEach((_, i) => { const q = act.find(a => a.slot === i); for (let j = 0; j < 6; j++) C.setXYZW(i * 6 + j, ...(q ? [1, 0.72, 0.42, 0.5] : [0.4, 0.43, 0.42, 0.2])); }); C.needsUpdate = true; } }
    const keyC = JSON.stringify([d, list.map(q => [q.id, q.state, Math.floor(q.eggDays), q.temps?.has(d), Math.floor(q.nurse), q.shed, q.fed, q.mists?.has(d) || q.mists?.has(d - 1)])]); if (force || keyC !== CAL.key) { CAL.key = keyC; drawCal(); drawHomes(); }
  }
  const fmt = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  function drawCal() {
    const g = CAL.k.getContext('2d'), w = 1280, h = 800, d = today(); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7f6d'; g.fillRect(0, 0, w, 104); g.fillStyle = '#fff'; g.font = `700 58px ${FF}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('Egg and baby calendar', 30, 54); g.font = `500 30px ${FF}`; g.textAlign = 'right'; g.fillText(`1 day here = ${SPEED} egg days`, w - 30, 54);
    const rows = list.filter(q => q.state !== 'sent' && q.state !== 'coming').concat(list.filter(q => q.state === 'coming')).slice(0, 5); g.textAlign = 'left';
    if (!rows.length) { g.fillStyle = '#5b6b66'; g.font = `500 46px ${FF}`; g.textAlign = 'center'; g.fillText('No eggs yet.', w / 2, h / 2 - 40); g.font = `400 38px ${FF}`; g.fillText('The vet clinic sends eggs and newborns here.', w / 2, h / 2 + 30); }
    rows.forEach((q, i) => { const y = 120 + i * 135; g.fillStyle = i % 2 ? '#f4f0e4' : '#fbf8ee'; g.fillRect(16, y, w - 32, 128); g.fillStyle = q.k.venom ? '#c4372b' : '#2f7f6d'; g.fillRect(16, y, 14, 128);
      g.fillStyle = '#26332f'; g.font = `600 46px ${FF}`; g.fillText(`${q.k.name}: ${q.n} ${q.k.born || q.out || q.tub ? 'young' : q.n === 1 ? 'egg' : 'eggs'}`, 50, y + 40, 620); g.font = `400 32px ${FF}`; g.fillStyle = '#4f5f5a';
      const t = { coming: q.k.born ? 'Being born. Here tomorrow!' : 'Being laid. Here tomorrow!', waiting: 'In the warm box by the door', in: `Incubator ${q.slot + 1}, ${q.k.temp}°F`, due: `Hatching in incubator ${q.slot + 1}!`, hatched: 'Hatched! Next: the nursery', nursery: 'Resting in the nursery', ready: 'Ready for a new zoo!' }[q.state] || '';
      g.fillText(t, 50, y + 96, 620); const x0 = 690, W = 420;
      if (!q.k.born && (q.state === 'in' || q.state === 'due')) { const k = Math.min(1, q.eggDays / q.k.days); g.fillStyle = '#e2ddcf'; g.fillRect(x0, y + 22, W, 36); g.fillStyle = q.state === 'due' ? '#5bb35a' : '#e7a34a'; g.fillRect(x0, y + 22, W * k, 36); g.fillStyle = '#26332f'; g.font = `600 32px ${FF}`; g.fillText(q.state === 'due' ? 'Hatching day!' : `Day ${Math.floor(q.eggDays) + 1} of ${q.k.days}`, x0, y + 96, W);
        const box = 1150; g.strokeStyle = '#2f7f6d'; g.lineWidth = 5; g.strokeRect(box, y + 18, 70, 70); if (q.temps?.has(d)) { g.strokeStyle = '#2f9a4f'; g.lineWidth = 11; g.beginPath(); g.moveTo(box + 14, y + 54); g.lineTo(box + 30, y + 74); g.lineTo(box + 60, y + 28); g.stroke(); } g.fillStyle = '#4f5f5a'; g.font = `500 24px ${FF}`; g.textAlign = 'center'; g.fillText('today', box + 35, y + 110); g.textAlign = 'left'; }
      else if (q.state === 'nursery' || q.state === 'ready') { const k = Math.min(1, q.nurse / NURSE); g.fillStyle = '#e2ddcf'; g.fillRect(x0, y + 22, W, 36); g.fillStyle = q.state === 'ready' ? '#5bb35a' : '#7aa7d9'; g.fillRect(x0, y + 22, W * k, 36); g.fillStyle = '#26332f'; g.font = `600 32px ${FF}`; g.fillText(q.state === 'ready' ? 'Weighed and fed!' : !q.shed ? 'Waiting for the first shed' : !q.fed ? (q.k.sheds ? 'Shed done! First meal next' : 'First meal next') : 'Fed. Resting and growing', x0, y + 96, W);
        if (q.state === 'nursery') { const box = 1150, ok = q.mists?.has(d) || q.mists?.has(d - 1); g.strokeStyle = '#3a7fc4'; g.lineWidth = 5; g.strokeRect(box, y + 18, 70, 70); if (ok) { g.strokeStyle = '#3a7fc4'; g.lineWidth = 11; g.beginPath(); g.moveTo(box + 14, y + 54); g.lineTo(box + 30, y + 74); g.lineTo(box + 60, y + 28); g.stroke(); } g.fillStyle = '#4f5f5a'; g.font = `500 24px ${FF}`; g.textAlign = 'center'; g.fillText('misted', box + 35, y + 110); g.textAlign = 'left'; } } });
    const more = list.filter(q => q.state !== 'sent').length - rows.length; if (more > 0) { g.fillStyle = '#2f7f6d'; g.fillRect(w - 470, 0, 470, 104); g.fillStyle = '#fff'; g.font = `500 30px ${FF}`; g.textAlign = 'right'; g.fillText(`${more} more on the computer`, w - 30, 54); }
    CAL.t.needsUpdate = true;
  }
  function drawHomes() {
    const g = HOME.k.getContext('2d'), w = 640, h = 720; g.fillStyle = '#fbf6e9'; g.fillRect(0, 0, w, h); g.fillStyle = '#e07a4f'; g.fillRect(0, 0, w, 92); g.fillStyle = '#fff'; g.font = `700 44px ${FF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Off to new zoos', w / 2, 48);
    const sent = list.filter(q => q.state === 'sent').sort((a, b) => b.sent - a.sent); g.textAlign = 'left';
    if (!sent.length) { g.fillStyle = '#6a6153'; g.font = `500 40px ${FF}`; g.textAlign = 'center'; g.fillText('No young have', w / 2, 290); g.fillText('moved yet.', w / 2, 344); g.font = `400 32px ${FF}`; g.fillText('Zoos share their young', w / 2, 450); g.fillText('to keep animals healthy.', w / 2, 494); }
    sent.slice(0, 5).forEach((q, i) => { const y = 112 + i * 108; g.fillStyle = '#26332f'; g.font = `600 38px ${FF}`; g.fillText(`${q.n} ${q.k.young.replace(/^baby /, '')}`, 26, y + 28, 590); g.fillStyle = '#6a6153'; g.font = `400 30px ${FF}`; g.fillText(`to a zoo in ${q.to}, ${fmt(q.sent)}`, 26, y + 70, 590); });
    const total = sent.reduce((s, q) => s + q.n, 0); if (total) { g.fillStyle = '#2f7f6d'; g.font = `600 34px ${FF}`; g.textAlign = 'center'; g.fillText(`${total} young sent so far`, w / 2, h - 36); }
    HOME.t.needsUpdate = true;
  }

  /* ── Things in their places ── */
  const TUBS = new Map();                 // id -> tub group
  function tubPlace(q) {
    if (q.state === 'coming' || q.state === 'sent' && !T.crate?.includes(q.id)) return null;
    if (q.state === 'waiting') return 'box'; if (/in|due|hatched/.test(q.state)) return 'slot'; if (/nursery|ready/.test(q.state)) return 'bed'; return 'crate';
  }
  function slotPose(s, out = 0) { const d = s.turn ? V(-1, 0, 0) : V(0, 0, 1), p = V(s.x, s.y + 0.165, s.z).addScaledVector(d, out); return { p, yaw: s.turn }; }
  function bedPose(b) { return { p: V(b.x, b.y + 0.012, b.z), yaw: E }; }
  const boxPose = () => ({ p: V(BOX.x, BOX.y + 0.045, BOX.z), yaw: E }), cratePose = () => ({ p: V(CRATE.x, CRATE.y + 0.02, CRATE.z), yaw: 0 });
  function sync() {
    if (!made) return; const want = new Set();
    // only the first waiting one sits in the warm box; the others wait in the clinic's warm room until there is space
    const waiting = list.filter(q => q.state === 'waiting'), first = waiting[0];
    for (const q of list) { let where = tubPlace(q); if (where === 'box' && q !== first) where = null; if (where === 'slot' && !(q.slot >= 0)) where = null; if (where === 'bed' && !(q.bed >= 0)) where = null; if (!where) continue; want.add(q.id);
      let g = TUBS.get(q.id); if (!g) { g = tubOf(q); TUBS.set(q.id, g); G.add(g); } else g.userData.q = q; if (T.job?.q?.id === q.id) continue;
      const P = where === 'box' ? boxPose() : where === 'slot' ? slotPose(SLOTS[q.slot]) : where === 'bed' ? bedPose(BEDS[q.bed]) : cratePose(); g.position.copy(P.p); g.rotation.y = P.yaw;
      const ph = q.live || q.clean || q.emerged ? 'young' : q.out ? 'pipped' : 'eggs'; if ((g.userData.phase !== ph && !(ph === 'young' && here() && g.userData.phase === 'pipped')) || (ph === 'young' && g.userData.skin !== skinOn(q))) fill(g, ph); }
    for (const [id, g] of TUBS) if (!want.has(id) && T.job?.q?.id !== id) { G.remove(g); g.traverse(m => m.geometry?.dispose()); TUBS.delete(id); }
  }

  /* ── Jobs: one at a time, each a little play of moves ── */
  function* wait(s, f) { let t = 0; while (t < s) { const dt = yield; t += dt; f?.(Math.min(1, t / s), dt); } }
  /** Waits until she has finished walking to where a job put her (at most a few seconds). */
  /** Turns her to keep a moving cup or tool and what it holds in view: pts are places in the trolley's own space. */
  function* eye(pts) { const W2 = pts.map(p => FC.G.parent.localToWorld(p.clone())); if (look(W2, null, 0.8)) yield* settle(); }
  function* settle(max = 4) { let t = 0; yield; while (t < max && c.gliding?.()) t += yield; }
  function* roll(to, yaw, lift, via) {          // the trolley rolls, turning as it goes, and raises or lowers its top on the way
    const from = V(CART.x, 0, CART.z), hub = V(21.65, 0, -14.1), path = []; const clear = (a, b) => !list || Math.hypot(a.x - b.x, a.z - b.z) < 2.6;
    if (clear(from, to)) path.push(to); else path.push(hub, to); const fr = V(-Math.sin(yaw), 0, -Math.cos(yaw)), pre = via || to.clone().addScaledVector(fr, -0.45), last = path.length > 1 ? path[path.length - 2] : from, park = Math.hypot(to.x - 20.4, to.z + 13.0) < 0.01; if (!park && (Math.hypot(last.x - to.x, last.z - to.z) > 0.5 || Math.abs(Math.atan2(Math.sin(yaw - CART.yaw), Math.cos(yaw - CART.yaw))) > 0.3)) path.splice(path.length - 1, 0, pre);
    const watch = !!((T.carry || T.ride) && T.job); let framed = false; if (watch) { const y = F + Math.max(CART.lift, lift) + 0.1, out = V(to.x, y, to.z).addScaledVector(V(-Math.sin(yaw), 0, -Math.cos(yaw)), -0.5), low = T.ride ? [V(CART.x, F + 0.2, CART.z), ...path.map(p => V(p.x, F + 0.2, p.z))] : []; if (look([V(CART.x, y, CART.z), ...path.map(p => V(p.x, y, p.z)), out, ...low])) { framed = true; yield* settle(); } }
    for (const p of path) { if (p === to && path.length > 1 && path[path.length - 2] === pre) { const y1 = CART.yaw, dy = Math.atan2(Math.sin(yaw - y1), Math.cos(yaw - y1)); if (Math.abs(dy) > 0.05) yield* wait(0.25 + Math.abs(dy) * 0.3, k => { CART.yaw = y1 + dy * ease(k); placeCart(); T.ride?.(); }); }
      const sx = CART.x, sz = CART.z, len = Math.hypot(p.x - sx, p.z - sz); if (len < 0.01) continue; const yaw0 = CART.yaw, head = Math.atan2(-(p.x - sx), -(p.z - sz)); let yawT = head; const turn = a => Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(turn(yawT - yaw0)) > Math.PI / 2) yawT = turn(yawT + Math.PI); if (p === to && path.length > 1 && path[path.length - 2] === pre) yawT = yaw;
      { const ux = p.x - sx, uz = p.z - sz, L2 = ux * ux + uz * uz || 1, t = clamp(((player.x - sx) * ux + (player.z - sz) * uz) / L2, 0, 1), qx = sx + ux * t, qz = sz + uz * t, d = Math.hypot(player.x - qx, player.z - qz);
        if (d < 0.75 && !(watch)) { const L = Math.sqrt(L2), sg0 = Math.sign((player.x - qx) * -uz + (player.z - qz) * ux) || 1, nx = -uz / L * sg0, nz = ux / L * sg0;   /* straight out to the side of the trolley's way */ for (const sg of [1, -1]) { const x = qx + nx * sg * 0.95, z = qz + nz * sg * 0.95; if (x > H.x0 + 0.4 && x < H.x1 - 0.4 && z > H.z0 + 0.4 && z < H.z1 - 0.4 && c.free(x, z, 0.34) && Math.hypot(x - to.x, z - to.z) > 0.9) { walkTo({ x, z, yaw: player.yaw, pitch: player.pitch }); yield* settle(); break; } } } }
      const l0 = CART.lift; yield* wait(Math.max(0.6, len / 0.7), k => { const e = ease(k); CART.x = lerp(sx, p.x, e); CART.z = lerp(sz, p.z, e); placeCart(); if (watch && !framed && !c.gliding?.()) { const ty = Math.atan2(-(CART.x - player.x), -(CART.z - player.z)), d = Math.atan2(Math.sin(ty - player.yaw), Math.cos(ty - player.yaw)); player.yaw += d * Math.min(1, k * 0 + 0.25); player.pitch = lerp(player.pitch, clamp(Math.atan2((T.ride ? 0.22 : CART.lift) - 1.45, Math.hypot(CART.x - player.x, CART.z - player.z)), -1.15, 0.1), 0.35); } CART.yaw = yaw0 + turn(yawT - yaw0) * ease(Math.min(1, k * 1.6)); if (p === to) CART.lift = lerp(l0, lift, S(k, 0.3, 1)); placeCart(); T.ride?.(); }); }
    const y0 = CART.yaw, l0 = CART.lift; yield* wait(0.6, k => { CART.yaw = y0 + Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)) * ease(k); CART.lift = lerp(l0, lift, ease(k)); placeCart(); T.ride?.(); }); c.sound('tap', 0.4);
  }
  /** Slides a tub along a straight line, level, from where it is to P. */
  function* slide(g, P, yaw, s = 0.9) { const a = g.position.clone(), y0 = g.rotation.y; yield* wait(s, k => { g.position.lerpVectors(a, P, ease(k)); g.rotation.y = y0 + Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)) * ease(k); }); }
  const onCart = () => V(CART.x, F + CART.lift + 0.016, CART.z), HUB = () => V(21.65, F + 0.8, -14.1);
  /** The trolley's stop in front of a place: the top's edge meets the shelf. */
  const stopAt = (p, out, yaw) => ({ v: V(p.x + out.x * 0.5, 0, p.z + out.z * 0.5), yaw });
  function* toSlot(g, s, inward, lift) {      // the trolley waits clear of the door while it opens, rolls in, the tub moves, the trolley backs out, then the door shuts
    const d = doorsG[SLOTS.indexOf(s)], out = s.turn ? V(-1, 0, 0) : V(0, 0, 1), P = slotPose(s), st = cartStop(s), back = st.v.clone().addScaledVector(out, 0.45);
    yield* roll(back, st.yaw, lift); d.to = 1; yield* wait(0.6); c.sound('click', 0.5); yield* roll(st.v, st.yaw, lift);
    if (inward) { T.carry = null; yield* slide(g, P.p.clone().addScaledVector(out, 0.5).setY(P.p.y), P.yaw, 0.35); yield* slide(g, P.p, P.yaw, 0.9); } else { yield* slide(g, P.p.clone().addScaledVector(out, 0.5), P.yaw, 0.9); yield* slide(g, onCart(), CART.yaw, 0.35); T.carry = g; }
    yield* roll(back, st.yaw, lift); d.to = 0; yield* wait(0.6);
  }

  const cartStop = s => { const out = s.turn ? V(-1, 0, 0) : V(0, 0, 1), side = s.turn ? V(0, 0, 1) : V(1, 0, 0); return { v: V(s.x, 0, s.z).addScaledVector(out, IN.d / 2 + 0.42).addScaledVector(side, 0.06), yaw: s.turn ? E : 0 }; };   // a little off the door's hinge side, clear of the open door
  function job(q, kind) {
    if (T.job) return; const f = { set: setJob, hatch: hatchJob, nurse: nurseJob, pack: packJob, check: checkJob, mist: mistJob, weigh: weighJob, feed: feedJob, emerge: emergeJob }[kind]; T.job = { q, kind, it: f(q), text: '', door: false }; T.job.it.next();
  }
  function* setJob(q) {
    const g = TUBS.get(q.id), slot = ORDER.find(i => !T.slots.has(i)); if (!g || slot === undefined) return; const s = SLOTS[slot], st = cartStop(s);
    T.job.text = `The ${q.k.lc} eggs go in incubator ${slot + 1}.`; look([V(BOX.x, BOX.y + 0.1, BOX.z), HUB(), V(st.v.x, s.y + 0.1, st.v.z), V(s.x, s.y + 0.15, s.z)], { ...watchAt(s, -1), pitch: pitchFor(s.y + IN.h) }); yield* settle();
    yield* roll(V(BOX.x + 0.76, 0, BOX.z - 0.1), -E, BOX.y - F + 0.04, V(BOX.x + 1.1, 0, BOX.z - 0.36));
    BOXL.to = 1; yield* wait(0.7); yield* slide(g, onCart(), CART.yaw, 0.9); BOXL.to = 0;
    T.job.text = 'Gently does it. Eggs must not be turned over.'; T.carry = g; yield* toSlot(g, s, true, s.y - F + 0.15);
    note(`hatch set ${q.id} ${slot}`); note(`hatch temp ${q.id} ${today()}`); refresh(); c.chime?.([523, 659, 784]); T.job.text = q.n === 1 ? `In it goes! A ${q.k.lc} egg takes ${q.k.range} days. The calendar counts them.` : `In they go! ${q.k.name} eggs take ${q.k.range} days. The calendar counts them.`; yield* wait(2.4);
    yield* roll(V(20.4, 0, -13.0), 0, 0.62);
  }
  function* checkJob(q) {
    const s = SLOTS[q.slot], d = today(), r = reading(q), off = Math.round((q.k.temp - r) * 10) / 10; stand({ ...watchAt(s, 1), pitch: pitchFor(s.y + IN.h) }); { const p = slotFront(s, s.y + IN.h - 0.07, 0.01); T.watch = { x: p.x, y: p.y, z: p.z, w: 0.62, h: 0.36 }; }
    if (Math.abs(off) < 0.5) { T.job.text = `${r.toFixed(1)}°F. Just right for ${q.k.lc} eggs!`; yield* wait(1.2); note(`hatch temp ${q.id} ${d}`); c.sound('click', 0.5); T.job.text = 'A tick on the calendar for today.'; yield* wait(1.8); T.watch = null; return; }
    T.job.text = `It reads ${r.toFixed(1)}°F. These eggs like ${q.k.temp}°F. Setting it ${off > 0 ? 'warmer' : 'cooler'}...`; T.fix = { q, v: 0 }; yield* wait(1.4);
    yield* wait(Math.abs(off) * 0.9 + 0.8, k => { T.fix.v = off * ease(k); boards(); }); note(`hatch temp ${q.id} ${d}`); T.fix = null; refresh(); boards(true); c.sound('click', 0.6); T.job.text = `${q.k.temp}°F. Just right. A tick on the calendar for today.`; yield* wait(2); T.watch = null;
  }
  function* hatchJob(q) {         // out onto the trolley, where she can see it, and the eggs hatch
    const s = SLOTS[q.slot], st = cartStop(s), g = TUBS.get(q.id); if (!g) return; T.job.text = 'Hatching day! The trolley brings the eggs out to watch.'; stand({ x: 21.65, z: -13.55, yaw: 0.5, pitch: -0.3 });
    yield* toSlot(g, s, false, s.y - F + 0.15); T.carry = g; yield* roll(V(21.2, 0, -14.4), 0, 0.92); T.carry = null; stand({ x: 21.2, z: -13.62, yaw: 0, pitch: -0.7 }); T.watch = { x: CART.x, y: F + CART.lift + 0.06, z: CART.z, w: 0.36, h: 0.24 };
    fill(g, 'eggs', true); T.job.text = q.k.body === 'snake' ? 'Look! A tiny egg tooth cuts a slit in the shell...' : 'Look! The eggs wiggle...'; const eggs = g.userData.eggs; let t = 0;
    const heads = eggs.map(e => { e.head = peeker(q.k, q, e.i); e.G.add(e.head.G); e.head.set(0, 0); return e.head; }); void heads;
    const all0 = Math.max(...eggs.map(e => e.delay)) + 6.5;
    yield* wait(all0, (k, dt) => { t += dt; for (const e of eggs) { const a = t - e.delay; e.G.rotation.z = a > 0 && a < 1.6 ? Math.sin(a * 22) * 0.06 * (1 - a / 1.6) : 0; e.open = clamp((a - 1.4) / 1.2, 0, 1); openEgg(q.k, e, e.open); e.peek = clamp((a - 2.2) / 2.4, 0, 1); e.head.set(ease(e.peek), t); } if (k > 0.55) T.job.text = `${q.n === 1 ? 'A head peeks out' : 'Heads peek out'}! ${q.k.body === 'snake' ? 'Baby snakes stay in the egg a while and look around.' : 'They rest a while before they climb out.'}`; });
    note(`hatch out ${q.id}`); refresh(); c.chime?.([523, 659, 784, 1047]); T.job.text = `Hello, ${q.k.young}!`; g.userData.phase = 'pipped'; yield* wait(3, (k, dt) => { t += dt; for (const e of eggs) e.head.set(1, t); });
    T.job.text = q.n === 1 ? 'Next it goes to the nursery, to rest and grow.' : 'Next they go to the nursery, to rest and grow.'; yield* wait(1.4); T.watch = null; yield* nurseMove(q, g);
  }
  function* nurseJob(q) { const g = TUBS.get(q.id); if (!g) return; if (q.live) { T.job.text = `Newborn ${q.k.young}! They go to the nursery.`; look([V(CART.x, F + CART.lift, CART.z), V(BOX.x + 0.76, BOX.y, BOX.z - 0.1), V(BOX.x, BOX.y + 0.1, BOX.z)], { x: 21.8, z: -13.3, yaw: 1.2, pitch: -0.3 }); yield* settle(); yield* roll(V(BOX.x + 0.76, 0, BOX.z - 0.1), -E, BOX.y - F + 0.04, V(BOX.x + 1.1, 0, BOX.z - 0.36)); BOXL.to = 1; yield* wait(0.7); yield* slide(g, onCart(), CART.yaw, 0.9); BOXL.to = 0; } else { const s = SLOTS[q.slot]; yield* roll(cartStop(s).v, cartStop(s).yaw, s.y - F + 0.15); yield* toSlot(g, s, false); } yield* nurseMove(q, g); }
  function* nurseMove(q, g) {
    const bed = [0, 1, 2, 3, 4, 5].find(i => !T.beds.has(i)); if (bed === undefined) { T.job.text = `The nursery is full. ${q.n === 1 ? 'It waits' : 'They wait'} here until young go to new zoos.`; yield* wait(2.5); return; }
    const b = BEDS[bed]; T.carry = g; look([V(CART.x, F + CART.lift, CART.z), HUB(), V(b.x - 0.59, b.y, b.z), V(b.x, b.y + 0.1, b.z)], { x: 22.75, z: b.z + 0.62, yaw: Math.atan2(-(b.x - 22.75), -(b.z - b.z - 0.62)), pitch: pitchFor(b.y + 0.2) }); yield* settle(); yield* roll(V(b.x - 0.59, 0, b.z), E, b.y - F + 0.012); T.carry = null; yield* slide(g, bedPose(b).p, E, 1);
    note(`hatch tub ${q.id} ${bed}`); refresh(); c.sound('tap', 0.5); const one = q.n === 1, they = one ? 'It' : 'They'; T.job.text = q.k.venom ? `Safe in the nursery. Baby ${q.k.lc}s are venomous from birth, so only keepers open this tub.` : q.k.sheds ? `Safe in the nursery. ${they} will shed ${one ? 'its' : 'their'} skin soon, then eat ${one ? 'its' : 'their'} first meal.` : `Safe in the nursery. ${they} will rest a few days, then eat ${one ? 'its' : 'their'} first meal.`; yield* wait(3.2);
    yield* roll(V(20.4, 0, -13.0), 0, 0.62);
  }
  function* packJob(q) {
    const g = TUBS.get(q.id), b = BEDS[q.bed]; if (!g) return; const place = PLACES[Math.floor(hash(q.id, 'zoo') * PLACES.length)]; q.place = place; T.job.text = `The ${kids(q)} ${q.n === 1 ? 'is' : 'are'} big enough to travel.`; look([V(CART.x, F + CART.lift, CART.z), V(b.x, b.y + 0.1, b.z), HUB(), V(CRATE.x, CRATE.y + 0.3, CRATE.z)], { x: 21.9, z: -13.3, yaw: Math.PI * 0.55, pitch: -0.3 }); yield* settle();
    yield* roll(V(b.x - 0.59, 0, b.z), E, b.y - F + 0.012); yield* slide(g, onCart(), CART.yaw, 1); T.carry = g;
    T.job.text = `They are going to a zoo in ${place}!`; yield* roll(V(CRATE.x, 0, CRATE.z - 0.69), Math.PI, CRATE.y - F + 0.02); CR.to = 1; yield* wait(0.8); T.carry = null; yield* slide(g, cratePose().p, 0, 1); CR.to = 0; yield* wait(0.7); c.sound('click', 0.6);
    (T.crate ||= []).push(q.id); note(`hatch sent ${q.id} ${place}`); refresh(); tagCrate({ ...q, to: place }); form({ ...q, to: place }); c.sound('rustle', 0.4);
    { const w = { x: 21.45, z: -12.95, yaw: Math.atan2(-(CRATE.x + 0.08 - 21.45), -(CRATE.z + 0.02 - -12.95)) }; stand({ ...w, pitch: -0.6 }); T.watch = { x: CRATE.x + 0.08, y: CRATE.y + 0.27, z: CRATE.z + 0.02, w: 0.42, h: 0.32 }; }
    T.job.text = 'Travel papers go with them: what they are, how many, their weight and where they go.'; yield* wait(4.2); T.watch = null;
    c.chime?.([659, 784, 1047]); T.job.text = `All packed! A new pin goes on the map by the computer. Zoos share young like these to keep each kind healthy.`; yield* wait(3.6);
    yield* roll(V(20.4, 0, -13.0), 0, 0.62);
  }

  /* ── Every picture ── */
  function step(dt, show) {
    clock += dt; doorStep(dt); if (!made) return; if (SEED && !T.led && player.z < -7.2 && !here() && !o.go().length && !c.gliding()) { T.led = true; lead([...(o.toScans?.() || []).slice(0, 2), ...inWay()]); } G.visible = show || here() || DR.k > 0; if (!G.visible) return; refresh(); if (!T.job) sync();
    if (T.job) { const r = T.job.it.next(dt); if (r.done) { T.job = null; T.fix = null; T.ride = null; refresh(); sync(); } }
    if (T.carry) { T.carry.position.copy(onCart()); T.carry.rotation.y = CART.yaw; }
    for (const d of doorsG) { d.k = clamp(d.k + (d.to ? dt : -dt) / 0.55, 0, 1); d.hinge.rotation.y = -1.7 * ease(d.k); } doorsShut();
    BOXL.k = clamp(BOXL.k + (BOXL.to ? dt : -dt) / 0.5, 0, 1); BOXL.lid.rotation.z = 1.75 * ease(BOXL.k); CR.k = clamp(CR.k + (CR.to ? dt : -dt) / 0.5, 0, 1); CR.flap.rotation.x = -1.6 * ease(CR.k);
    if (!here() && T.crate?.length && !T.job) { T.crate = []; tagCrate(null); if (PAP.G) form(null); }       // the van came while she was away
    for (const [, g] of TUBS) if (g.userData.phase === 'young') g.userData.inner.scale.y = 1 + 0.025 * Math.sin(clock * 1.6 + g.id);
      else if (g.userData.phase === 'pipped' && !T.job) for (const e of g.userData.eggs) e.head?.set(1, clock);
    if ((T.bk = (T.bk || 0) - dt) < 0) { T.bk = 0.5; boards(); clockStep(); }
    if (!here() && !T.job) { for (const q of list) if (q.live && q.state === 'nursery' && !q.clean) {} }
    // a tub whose young climbed out while she was away is tidied: shells out, young in the shavings
    if (!here() && tday !== 79) for (const q of list) if (q.out && q.tub && !q.clean && !q.emerged && !T.job) { note(`hatch clean ${q.id}`); break; }
  }
  /** Tells the watch once when eggs are hatching or babies arrive, while she is somewhere else. */
  function tell(dt) {
    if ((T.told -= dt) > 0 || here()) return; T.told = 30; refresh(); const q = list.find(a => !a.told && (a.state === 'due' || a.live && a.state === 'waiting')); if (!q) return;
    if (c.news?.(q.live ? `New ${q.k.young} were born! They wait in the warm box in the incubator room.` : `${q.k.name} eggs are hatching! Go to the incubator room to watch.`, 'needs', 9)) note(`hatch told ${q.id}`);
  }

  /** What she can do now: the words on the card and its button. */
  /* ── Nursery care: a mist every other day, one weighing, and a first meal once the first skin is shed.
     The care kit rides on the trolley's lower deck; the trolley stops beside the nursery tub, so the tub, the tools and
     the gram scale are always in one view. A baby that is weighed is lifted out of its tub and set back; food is
     dropped beside each young one, which strikes, bites and swallows it, piece by piece. ── */
  const KITL = { G: null }, SCL = { G: null, box: null, k: null, t: null, g: -1, last: 0 }, MI = { G: null }, FC = { G: null }, DROPS = [], DECK = 0.18;
  const HOMES = { scale: V(-0.12, DECK, -0.14), mist: V(0.15, DECK, -0.16), food: V(0.13, DECK, 0.14) };
  function careKit() {
    const cup = (col, r = 0.052) => KIT.made(add => { add(new THREE.CylinderGeometry(r, r * 0.85, 0.05, 22, 1, true).translate(0, 0.025, 0), col, 0, 0.9); add(new THREE.CircleGeometry(r * 0.85, 22).rotateX(-Math.PI / 2).translate(0, 0.001, 0), col, 0, 0.6); add(new THREE.TorusGeometry(r, 0.0022, 5, 22).rotateX(Math.PI / 2).translate(0, 0.05, 0), '#f6f9f9', 0, 0.9); });
    // the gram scale with its clear weighing box, the screen toward the keeper
    const sg = new THREE.Group(); sg.add(KIT.made(add => { add(KIT.soft(0.22, 0.04, 0.18, 0.01, 0, 0.02, 0), '#ecefe9', 0, 0.6); add(KIT.box(0.2, 0.006, 0.16, 0, 0.043, 0), '#c9d1d3', 0, 1.7); add(KIT.box(0.09, 0.03, 0.004, 0, 0.02, 0.091), '#1c2224', 0, 0.8);
      add(KIT.box(0.2, 0.004, 0.15, 0, 0.048, 0), '#e9eeee', 0, 0.8); }));
    const bx = new THREE.Group(); bx.add(new THREE.Mesh(KIT.geometry(f => { for (const [a, b, x, z] of [[0.2, 0.004, 0, 0.075], [0.2, 0.004, 0, -0.075], [0.004, 0.15, 0.1, 0], [0.004, 0.15, -0.1, 0]]) f(KIT.box(a, 0.06, b, x, 0.08, z), '#eef4f4'); }), KIT.clear)); sg.add(bx); SCL.box = bx;
    SCL.k = own2(160, 56, () => {}); SCL.t = live(SCL.k); const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.026), new THREE.MeshBasicMaterial({ map: SCL.t })); sm.position.set(0, 0.02, 0.0935); sg.add(sm); SCL.G = sg; grams(0);
    MI.G = KIT.made(KIT.THING.mister); FC.G = new THREE.Group(); FC.G.add(cup('#f3efe2', 0.06));
    for (let i = 0; i < 18; i++) { const d = KIT.made(add => add(KIT.ball(0.0024, 0, 0, 0), '#d4eef7', 0, 1.6)); d.visible = false; G.add(d); DROPS.push({ m: d, v: V(0, 0, 0) }); }
    for (const [o, h] of [[SCL.G, HOMES.scale], [MI.G, HOMES.mist], [FC.G, HOMES.food]]) { o.position.copy(h); CART.G.add(o); }
  }
  function grams(n) { if (!SCL.k || SCL.g === n) return; SCL.g = n; const g = SCL.k.getContext('2d'); g.fillStyle = '#10161a'; g.fillRect(0, 0, 160, 56); g.fillStyle = '#7ee07a'; g.font = `700 38px "IBM Plex Mono", ui-monospace, monospace`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(`${n} g`, 150, 30); SCL.t.needsUpdate = true; }
  /** Moves a tool of the trolley through points given in the trolley's own space, level and steady. */
  function* via(o, pts, speed = 0.45) { for (const P of pts) { const a = o.position.clone(), d = a.distanceTo(P); if (d < 0.001) continue; yield* wait(Math.max(0.3, d / speed), k => o.position.lerpVectors(a, P, ease(k))); } }
  const topY = () => CART.lift + 0.016, OUT = 0.29;
  /** From the deck, out past the top's edge, up, and onto the top at (x, z); and the way back. */
  const upTo = (o, x, z, lift = 0) => [V(o.position.x, o.position.y, OUT), V(o.position.x, topY() + 0.05 + lift, OUT), V(x, topY() + 0.05 + lift, z), V(x, topY() + lift, z)];
  const downTo = (o, h) => [V(o.position.x, topY() + 0.05, o.position.z), V(h.x, topY() + 0.05, OUT), V(h.x, h.y, OUT), h.clone()];
  const local = p => CART.G.worldToLocal(p.clone());
  function* careStop(q) { const b = BEDS[q.bed]; yield* roll(V(b.x - 0.59, 0, b.z), E, b.y - F + 0.012); const top = onCart(); look([V(top.x, top.y + 0.05, top.z), V(b.x, b.y + 0.06, b.z), V(b.x + 0.12, b.y + 0.04, b.z)], { x: 22.7, z: b.z + 0.5, yaw: Math.atan2(-(b.x - 22.7), -(-0.5)), pitch: pitchFor(b.y + 0.1) }); yield* settle(); }
  /** What a nursery tub needs next: a mist each other day, its weighing, then its first meal after the first shed. Never while the young are still in their eggs. */
  function needOf(q) { if (q.state !== 'nursery') return null; if (q.out && !q.clean && !q.emerged) return 'emerge'; if (!q.mists?.has(today()) && !q.mists?.has(today() - 1)) return 'mist'; if (!q.weighed) return 'weigh'; if (!q.fed && q.shed) return 'feed'; return null; }
  function* mistJob(q) {
    const b = BEDS[q.bed]; T.job.text = 'A fine mist keeps the air damp. Young skin needs it to shed.'; yield* careStop(q);
    MI.G.rotation.y = 0; yield* via(MI.G, upTo(MI.G, 0.02, -0.13));
    for (let n = 0; n < 3; n++) { c.sound('spray', 0.5); const nz = MI.G.localToWorld(V(0, 0.189, -0.0745)); DROPS.forEach((d, i) => { d.m.visible = true; d.m.position.copy(nz); d.v.set(0.7 + hash(n, i) * 0.6, 0.05 - hash(i, n) * 0.3, (hash(n, i, 3) - 0.5) * 0.45 + (n - 1) * 0.15); }); yield* wait(0.7, (k, dt) => { for (const d of DROPS) { if (!d.m.visible) continue; d.v.y -= 2.4 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < b.y + 0.05 || d.m.position.x > b.x + 0.16) d.m.visible = false; } }); }
    DROPS.forEach(d => d.m.visible = false); note(`hatch mist ${q.id} ${today()}`); refresh();
    T.job.text = 'Misted! That lasts two days.'; yield* via(MI.G, downTo(MI.G, HOMES.mist)); yield* roll(V(20.4, 0, -13.0), 0, 0.62);
  }
  /** The young climb out of their eggs in the nursery, one by one, to where they will lie; the keeper lifts the empty shells out into a cup. */
  function* emergeJob(q) {
    const g = TUBS.get(q.id); if (!g) return; const k = q.k, inner = g.userData.inner; if (g.userData.phase !== 'pipped') fill(g, 'pipped', true); const eggs = g.userData.eggs, Ly = layout(q, 'young'); for (const e of eggs) G.attach(e.G);         // loose from the start, so they can be lifted out later
    T.job.text = q.n === 1 ? `The ${q.k.young} is ready to climb out of its egg.` : `The ${q.k.young} are ready to climb out of their eggs.`; yield* careStop(q);
    const young = eggs.map((e, i) => { const b = baby(k, i, 'rest'); b.visible = false; b.rotation.y = Ly[i].ry; b.userData.R = Ly[i].R; inner.add(b); return b; }); let t = 0;
    const toIn = (o, v) => inner.worldToLocal(o.localToWorld(v)), lift = (x, z, mine) => { let y = 0; for (const e of eggs) { if (e === mine || e.gone) continue; const c0 = toIn(e.G, V(0, 0, 0)), ax = toIn(e.G, V(1, 0, 0)).sub(c0).setY(0).normalize(), dx = x - c0.x, dz = z - c0.z, a = (dx * ax.x + dz * ax.z) / (k.egg[0] / 2 + k.r), b2 = (-dx * ax.z + dz * ax.x) / (k.egg[1] / 2 + k.r), w = 1 - a * a - b2 * b2; if (w > 0) y = Math.max(y, k.egg[1] * 0.5 * Math.sqrt(w) * 0.92 + k.r * 0.6); } for (const o of young) if (o.userData.out && Math.hypot(x - o.position.x, z - o.position.z) < (o.userData.R || 0.04)) y = Math.max(y, k.r * 2); return y; };
    /** Out head first: the head follows a track from inside the egg, out of its slit, over anything in the way, and round into its resting coil; the body follows the same track, so nothing slides. */
    const crawl = function* (e, b, i) { const P = b.userData.P, N = P.length, c0 = Math.cos(Ly[i].ry), s0 = Math.sin(Ly[i].ry), Q = P.map(p => [p[0] * c0 + p[2] * s0 + Ly[i].x, p[1], -p[0] * s0 + p[2] * c0 + Ly[i].z]);
      const ce = toIn(e.G, V(0, 0, 0)), dir = toIn(e.G, V(1, 0, 0)).sub(ce).setY(0).normalize(), side = V(-dir.z, 0, dir.x), EL = k.egg[0], T = [];
      const push = (x, y, z) => T.push([x, y, z]); push(ce.x - dir.x * EL * 0.3, 0, ce.z - dir.z * EL * 0.3); push(ce.x + dir.x * EL * 0.48, 0, ce.z + dir.z * EL * 0.48);
      const a = V(ce.x + dir.x * (EL * 0.5 + 0.03), 0, ce.z + dir.z * (EL * 0.5 + 0.03)), q0 = V(Q[0][0], 0, Q[0][2]), gapL = a.distanceTo(q0), m = Math.max(2, Math.ceil(gapL / 0.008));
      for (let j = 0; j <= m; j++) { const u = j / m, x = lerp(a.x, q0.x, u), z = lerp(a.z, q0.z, u), wv = Math.sin(u * Math.PI) * Math.sin(u * gapL / 0.05 * TAU) * 0.012; push(x + side.x * wv, 0, z + side.z * wv); }
      for (const p of Q) push(...p); const S = [0]; for (let j = 1; j < T.length; j++) S.push(S[j - 1] + Math.hypot(T[j][0] - T[j - 1][0], T[j][2] - T[j - 1][2]));
      const at = d => { if (d <= 0) return T[0]; let j = 1; while (j < T.length - 1 && S[j] < d) j++; const u = clamp((d - S[j - 1]) / (S[j] - S[j - 1] || 1), 0, 1); return [lerp(T[j - 1][0], T[j][0], u), lerp(T[j - 1][1], T[j][1], u), lerp(T[j - 1][2], T[j][2], u)]; };
      const Lq = S[S.length - 1] - S[S.length - N], end = S[S.length - 1], start = Lq * 0.08, Pt = Array.from({ length: N }, () => [0, 0, 0]), inEgg = j => j < 2;
      const stepL = k.len * 0.11, pose = d => { for (let j = 0; j < N; j++) { const dd = d - (1 - j / (N - 1)) * Lq, p = at(dd), done = dd >= end - Lq - 1e-6; Pt[j][0] = p[0]; Pt[j][2] = p[2]; Pt[j][1] = done ? p[1] : dd < S[1] ? -k.r * 0.4 : lift(p[0], p[2], e) + (dd > end - Lq ? p[1] : 0); } void inEgg; b.userData.B.set(Pt); b.userData.ex(Pt, undefined, 0, d / stepL * TAU); };
      b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); pose(start); b.visible = true; e.head?.set(0.03, t);
      const sp = 0.075; let d = start; while (d < end) { const dt = yield; d = Math.min(end, d + dt * sp * (0.75 + 0.5 * Math.max(0, Math.sin(d * 60)))); pose(d); }
      b.position.set(Ly[i].x, 0, Ly[i].z); b.rotation.y = Ly[i].ry; b.userData.B.set(P); b.userData.ex(P); b.userData.out = true; c.sound('rustle', 0.12); };
    /** A little turtle pushes out of its egg and walks to its place, over the other eggs if they are in the way. */
    const walk = function* (e, b, i) { const ce = toIn(e.G, V(0, 0, 0)), to = V(Ly[i].x, 0, Ly[i].z), ry0 = Math.atan2(-(to.z - ce.z), to.x - ce.x); b.rotation.y = ry0; b.position.copy(ce).setY(0); b.visible = true; e.head?.set(0, t);
      yield* wait(1.2, k2 => { b.position.copy(ce).addScaledVector(V(Math.cos(ry0), 0, -Math.sin(ry0)), k.egg[0] * 0.7 * ease(k2)); b.position.y = lift(b.position.x, b.position.z, e) * k2; });
      const a = b.position.clone(), L2 = a.distanceTo(to); yield* wait(Math.max(0.8, L2 / 0.04), k2 => { b.position.lerpVectors(a, to, k2); b.position.y = lift(b.position.x, b.position.z, e) + Math.abs(Math.sin(k2 * L2 / 0.012 * Math.PI)) * 0.0015; b.rotation.y = lerp(ry0, Ly[i].ry, clamp((k2 - 0.7) / 0.3, 0, 1)); b.rotation.z = Math.sin(k2 * L2 / 0.012 * Math.PI) * 0.05; }); b.rotation.z = 0;
      b.position.set(Ly[i].x, 0, Ly[i].z); b.rotation.y = Ly[i].ry; b.userData.out = true; c.sound('rustle', 0.12); };
    const one = function* (e, b, i) { yield* wait(0.4 + i * 1.6); yield* wait(0.8, () => e.head?.set(1, t)); yield* (b.userData.turtle ? walk : crawl)(e, b, i); };
    const runs = eggs.map((e, i) => one(e, young[i], i)); T.job.text = k.body === 'snake' ? 'Out they slither! Hatchlings can stay in the egg a day before they leave it.' : 'Out they climb!';
    let left = runs.length; while (left) { const dt = yield; t += dt; left = 0; for (const it of runs) if (!it.done) { if (it.next(dt).done) it.done = true; else left++; } }
    // the empty shells go into the cup on the trolley
    T.job.text = 'The empty shells come out, so the tub stays clean.'; /* laid side by side on the trolley's top, they ride along with it */
    const [EL, ER] = k.egg, cols = Math.max(1, Math.min(eggs.length, Math.floor(0.44 / (EL + 0.012)))), rows = Math.ceil(eggs.length / cols), onTop = e => { const c2 = e.i % cols, r2 = e.i / cols | 0, lx = (c2 - (cols - 1) / 2) * (EL + 0.012), lz = (r2 - (rows - 1) / 2) * (ER + 0.02), cy = Math.cos(CART.yaw), sy = Math.sin(CART.yaw); return V(CART.x + lx * cy + lz * sy, F + CART.lift + 0.015 + e.bot, CART.z - lx * sy + lz * cy); };
    for (const e of eggs) { const q0 = e.G.quaternion.clone(); e.G.rotation.set(0, e.G.rotation.y, 0); e.G.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(e.G); e.bot = e.G.getWorldPosition(V(0, 0, 0)).y - bx.min.y + 0.001; e.G.quaternion.copy(q0); e.G.updateMatrixWorld(true); }
    const held = []; for (const e of eggs) { const a = e.G.position.clone(), to = onTop(e), [rx, r0, rz] = [e.G.rotation.x, e.G.rotation.y, e.G.rotation.z], r1 = r0 + Math.atan2(Math.sin(CART.yaw - r0), Math.cos(CART.yaw - r0)); const up = Math.max(a.y, to.y) + 0.08; yield* wait(0.45, k2 => { const k3 = ease(k2); e.G.position.lerpVectors(a, to, k3); e.G.position.y = lerp(a.y, to.y, k2) + Math.sin(Math.PI * k2) * (up - Math.max(a.y, to.y)); e.G.rotation.set(lerp(rx, 0, k3), lerp(r0, r1, k3), lerp(rz, 0, k3)); }); e.yOff = r1 - CART.yaw; held.push(e); c.sound('tap', 0.12); }
    note(`hatch emerge ${q.id}`); refresh(); T.job.text = `Welcome out, ${q.n === 1 ? 'little one' : q.k.young}!`; yield* wait(1.2);
    const ride = () => { for (const e of held) { e.G.position.copy(onTop(e)); e.G.rotation.y = CART.yaw + e.yOff; } }; T.ride = ride; yield* roll(V(20.4, 0, -13.0), 0, 0.62); T.ride = null; for (const e of eggs) { G.remove(e.G); e.G.traverse(m => m.geometry?.dispose()); } fill(g, 'young');
  }
  /** Makes the tub's young separate, so that one can be lifted out or each can move. */
  function loose(q) { const g = TUBS.get(q.id); if (!g) return null; fill(g, 'young', true); return g; }
  function* weighJob(q) {
    const g = loose(q); if (!g) return; const inner = g.userData.inner, b = inner.children.find(o => o.userData.B || o.userData.turtle); if (b) G.attach(b); const gr = Math.max(2, Math.round(q.k.g * (0.85 + 0.3 * hash(q.id, 'g')))); if (!b) return;
    T.job.text = `Weighing one of the ${q.k.young}. It sits in a clear box on a gram scale.`; yield* careStop(q);
    yield* via(SCL.G, upTo(SCL.G, -0.02, 0.02)); c.sound('tap', 0.3);
    // lift one out of the tub, over, and down into the box
    const home = b.getWorldPosition(V(0, 0, 0)), q0 = b.quaternion.clone(); const boxAt = SCL.box.localToWorld(V(0, 0.052, 0)), up = Math.max(home.y, boxAt.y) + 0.11;
    const path = [V(home.x, up, home.z), V(boxAt.x, up, boxAt.z), boxAt]; for (const P of path) { const a = b.position.clone(); yield* wait(Math.max(0.5, a.distanceTo(P) / 0.3), k => b.position.lerpVectors(a, P, ease(k))); }
    T.watch = null; yield* wait(1.6, k => grams(Math.round(gr * Math.min(1, ease(k) * 1.08)))); grams(gr); SCL.last = gr; c.sound('click', 0.5); note(`hatch weigh ${q.id} ${gr}`); refresh();
    const nk = Math.max(1, Math.round(gr / 5)); T.job.text = `${gr} grams! As heavy as ${nk} ${nk === 1 ? 'nickel' : 'nickels'}. It goes in the records.`; yield* wait(3.2);
    for (const P of [V(boxAt.x, up, boxAt.z), V(home.x, up, home.z), home]) { const a = b.position.clone(); yield* wait(Math.max(0.5, a.distanceTo(P) / 0.3), k => b.position.lerpVectors(a, P, ease(k))); } grams(0);
    T.job.text = 'Back with the others.'; yield* via(SCL.G, downTo(SCL.G, HOMES.scale)); b.quaternion.copy(q0); yield* roll(V(20.4, 0, -13.0), 0, 0.62); inner.attach(b); fill(g, 'young');
  }
  /** A first meal for one young one, as separate pieces: a thawed pinky, a quail egg (two shell halves and the yolk), crickets, small worms or torn greens. */
  function portion(k) { const g = new THREE.Group(), kind = k.food, add = (f, col, sh) => { const m = new THREE.Mesh(KIT.geometry(a => a(f, col, 0, sh)), KIT.mat); g.add(m); return m; };
    if (kind === 'pinky') { const r = Math.min(0.0055, k.r * 0.62), L = r * 3; const m = new THREE.Mesh(KIT.geometry(a => { a(new THREE.CapsuleGeometry(r, L, 4, 10).rotateZ(Math.PI / 2), '#f0b3a8', 0, 0.5); a(KIT.ball(r * 1.05, L * 0.62, r * 0.1, 0, 1.05, 0.9, 0.95), '#efa79c', 0, 0.5); a(KIT.rod(r * 0.22, 0, L * 0.9, 0, 0).rotateY(Math.PI / 2).translate(-L * 1.25, 0, 0), '#e9a092', 0, 0.4); }), KIT.mat); g.add(m); m.position.y = r; }
    else if (kind === 'quail') { const R = 0.0085, egg = (u, v, y, ny, x, z) => Math.sin(x * 2400) * Math.sin(z * 2100 + y * 900) > 0.55 ? '#5a4632' : '#d9cdb2';
      const y0 = add(new THREE.SphereGeometry(R * 0.78, 12, 8).scale(1.2, 0.55, 1), '#f2b632', 0.6); y0.position.y = R * 0.45;
      for (const s of [1, -1]) { const h = new THREE.Group(), m = new THREE.Mesh(KIT.geometry(a => a(new THREE.SphereGeometry(R, 16, 10, s > 0 ? 0 : Math.PI, Math.PI).scale(1.3, 1, 1).rotateX(0), egg, 0, 0.6)), KIT.mat); m.position.y = R; h.add(m); g.add(h); } }
    else if (kind === 'crickets') for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(KIT.geometry(a => { a(new THREE.CapsuleGeometry(0.0024, 0.009, 3, 8).rotateZ(Math.PI / 2), '#5c3b22', 0, 0.6); for (const s of [-1, 1]) a(KIT.rod(0.0005, 0, 0.012, 0, 0).rotateY(Math.PI / 2 + s * 0.4).translate(-0.004, 0.002, s * 0.002), '#3b2616', 0, 0.3); }), KIT.mat); m.position.set(i * 0.008 - 0.008, 0.0024, (i % 2) * 0.007 - 0.003); m.rotation.y = i * 0.9; g.add(m); }
    else if (kind === 'worms') for (let i = 0; i < 2; i++) { const m = add(new THREE.TorusGeometry(0.0055, 0.0015, 5, 14, 4.2).rotateX(Math.PI / 2), '#9c4a3a', 0.8); m.position.set(i * 0.009 - 0.0045, 0.0016, 0); m.rotation.y = i * 2; }
    else for (let i = 0; i < 4; i++) { const m = add(new THREE.CircleGeometry(0.0045 + (i % 2) * 0.0015, 7).rotateX(-Math.PI / 2), i % 3 ? '#5e9a3c' : '#7fb24f', 0.4); m.material = KIT.mat; m.position.set((i % 2) * 0.008 - 0.004, 0.0015 + i * 0.0005, (i >> 1) * 0.008 - 0.004); }
    g.userData.kind = kind; return g; }
  /** Bends the front of a young one's body toward a point (b = 0 rests, 1 reaches it). Its own path, its own tube. */
  function reach(y, tgt, b) { const B = y.userData.B, P = y.userData.P, N = P.length, j0 = Math.floor(N * 0.55), A = P[j0], out = P.map(p => p.slice()); y.userData.cur = out; if (b <= 0) { B.set(P); y.userData.ex(P); return out[N - 1]; }
    for (let j = j0; j < N; j++) { const t = (j - j0) / (N - 1 - j0), s = [A[0] + (tgt.x - A[0]) * t, A[1] + (tgt.y - A[1]) * t + Math.sin(Math.PI * t) * 0.006, A[2] + (tgt.z - A[2]) * t]; for (let d = 0; d < 3; d++) out[j][d] = lerp(P[j][d], s[d], b * Math.min(1, t * 3)); }
    B.set(out); y.userData.ex(out); return out[N - 1]; }
  /** One young one eats its portion: turns or reaches, bites, and each piece goes into its mouth and down out of sight. */
  function* eat(y, food, k, t0) {
    yield* wait(t0); const quail = food.userData.kind === 'quail', yolk = quail ? food.children[0] : null, halves = quail ? food.children.slice(1) : [];
    const into = (m, w) => m.position.copy(food.worldToLocal(w.clone()));
    if (y.userData.turtle) {              // a hatchling turtle turns to the food, walks up and takes it in small bites
      const f = food.getWorldPosition(V(0, 0, 0)), p0 = y.position.clone(), inner = y.parent, fl = inner.worldToLocal(f.clone()), r0 = y.rotation.y, face = Math.atan2(-(fl.z - p0.z), fl.x - p0.x), L = k.len, go = p0.clone().add(V(fl.x - p0.x, 0, fl.z - p0.z).multiplyScalar(Math.max(0, 1 - L * 0.75 / Math.max(0.001, Math.hypot(fl.x - p0.x, fl.z - p0.z)))));
      yield* wait(0.6, e => { y.rotation.y = r0 + Math.atan2(Math.sin(face - r0), Math.cos(face - r0)) * ease(e); }); yield* wait(0.9, e => { y.position.lerpVectors(p0, go, ease(e)); y.position.y = p0.y + Math.abs(Math.sin(e * 12)) * 0.0015; });
      for (const m of food.children) { const mouth = y.localToWorld(V(L * 0.62, L * 0.1, 0)), w0 = m.getWorldPosition(V(0, 0, 0)), gut = y.localToWorld(V(0, L * 0.05, 0)); yield* wait(0.25, e => { y.position.y = p0.y - 0.002 * Math.sin(Math.PI * e); }); c.sound('crunch', 0.25); yield* wait(0.5, e => into(m, w0.clone().lerp(mouth, ease(e)))); yield* wait(0.6, e => into(m, mouth.clone().lerp(gut, ease(e)))); yield* wait(0.4); }
      yield* wait(0.8, e => y.position.lerpVectors(go, p0, ease(e))); return; }
    const N = y.userData.P.length, list = quail ? [yolk] : [...food.children], snake = k.body === 'snake';
    for (const m of list) {
      const tgt = y.worldToLocal(m.getWorldPosition(V(0, 0, 0))); tgt.y = Math.max(tgt.y, k.r * 0.8);
      yield* wait(snake ? 0.18 : 0.35, e => reach(y, tgt, ease(e))); c.sound(snake ? 'tap' : 'crunch', 0.3);
      if (quail && halves.length) yield* wait(0.5, e => halves.forEach((h, i) => { h.rotation.z = (i ? -1 : 1) * 1.2 * ease(e); h.position.x = (i ? -1 : 1) * 0.006 * ease(e); }));
      // swallowed: the piece goes into the mouth, then down the throat as the body settles back
      const w0 = m.getWorldPosition(V(0, 0, 0)); yield* wait(0.5, e => { const hd = reach(y, tgt, 1); into(m, w0.clone().lerp(y.localToWorld(V(...hd)), ease(e))); });
      yield* wait(snake ? 2.2 : 1.2, e => { reach(y, tgt, 1 - ease(e)); const j = Math.round((N - 1) * (1 - 0.4 * ease(e))); const w = y.localToWorld(V(...(y.userData.cur?.[j] || y.userData.P[j]))); into(m, w); }); }
  }
  function* feedJob(q) {
    const g = loose(q); if (!g) return; const inner = g.userData.inner, young = inner.children.filter(o => o.userData.B || o.userData.turtle), b = BEDS[q.bed], k = q.k;
    // the portions wait in the food cup on the trolley from the start
    const foods = young.map((y, i) => { const f = portion(k); G.add(f); return f; }); const cupAt = () => FC.G.localToWorld(V(0, 0.006, 0)), keep = () => foods.forEach((f, i) => { f.position.copy(cupAt()).add(V((i % 3 - 1) * 0.012, Math.floor(i / 3) * 0.005, ((i / 3 | 0) - 1) * 0.012)); }); keep();
    T.job.text = { pinky: 'First meal! A thawed pinky mouse each. Snakes swallow food whole.', quail: 'Baby Gila monsters lap up a tiny quail egg.', crickets: 'Small crickets for hungry little lizards.', worms: 'Tiny worms for baby softshells.', greens: 'Fresh greens, torn into small pieces.' }[k.food];
    T.ride = keep; yield* careStop(q); T.ride = null; keep(); const cup0 = FC.G.position.clone(); const path = upTo(FC.G, 0.04, -0.12, 0.02); yield* eye([FC.G.position, ...path]); for (const P of path) { const a = FC.G.position.clone(); yield* wait(Math.max(0.3, a.distanceTo(P) / 0.45), e => { FC.G.position.lerpVectors(a, P, ease(e)); keep(); }); } void cup0;
    // each portion is set down beside its young one, just in front of where its head will reach
    const spots2 = young.map((y, i) => { const a = hash(q.id, 'fd', i) * TAU, P = y.userData.turtle ? k.len * 1.1 : Math.min(0.06, (y.userData.R || 0.05) + 0.015); const l = V(y.position.x + Math.cos(a) * P, 0.002, y.position.z + Math.sin(a) * P); l.x = clamp(l.x, 0.025 - TUB.w / 2, TUB.w / 2 - 0.025); l.z = clamp(l.z, 0.025 - TUB.d / 2, TUB.d / 2 - 0.025); return inner.localToWorld(l); });
    if (look([FC.G.getWorldPosition(V(0, 0, 0)).add(V(0, 0.04, 0)), ...spots2], null, 0.8)) yield* settle();
    for (const [i, f] of foods.entries()) { const a = f.position.clone(), to = spots2[i], top = Math.max(a.y, to.y) + 0.035; yield* wait(0.55, e => { f.position.lerpVectors(a, to, ease(e)); f.position.y = lerp(a.y, to.y, e) + Math.sin(Math.PI * e) * (top - Math.max(a.y, to.y)); }); c.sound('tap', 0.2); }
    yield* via(FC.G, downTo(FC.G, HOMES.food));
    { const cn = [-1, 1].flatMap(x => [-1, 1].map(z => g.localToWorld(V(x * TUB.w / 2, TUB.h, z * TUB.d / 2)))); if (look(cn, null, 0.8)) yield* settle(); }       // step in close: the meal is small
    T.job.text = 'Watch them find it...'; const jobs = young.map((y, i) => eat(y, foods[i], k, 0.3 + i * 0.9)); let left = jobs.length; while (left) { const dt = yield; left = 0; for (const it of jobs) if (it && !it.done) { const r = it.next(dt); if (r.done) it.done = true; else left++; } }
    note(`hatch fed ${q.id}`); refresh(); c.chime?.([523, 659, 784]); T.job.text = 'All fed! Young that eat well are ready to travel.'; yield* wait(2.6);
    yield* roll(V(20.4, 0, -13.0), 0, 0.62); for (const f of foods) { G.remove(f); f.traverse(m => m.geometry?.dispose()); } fill(g, 'young');
  }
  /* ── The records computer: a desk in the north-west corner, its screen lists every clutch and litter ── */
  const REC = { k: null, t: null, key: '', page: 0, x: 19.06, z: -16.27 };
  function desk() {
    const X0 = H.x0, top = F + 0.74, z0 = -16.92, z1 = -15.62, zc = (z0 + z1) / 2;
    G.add(KIT.made(add => {
      add(KIT.soft(0.6, 0.03, z1 - z0, 0.008, X0 + 0.3, top - 0.015, zc), '#d9dcd6', 0, 0.7); add(KIT.box(0.6, 0.006, z1 - z0 - 0.01, X0 + 0.3, top - 0.033, zc), '#9aa3a5', 0, 1.2);
      for (const z of [z0 + 0.03, z1 - 0.03]) for (const x of [X0 + 0.05, X0 + 0.55]) add(KIT.box(0.035, 0.71, 0.035, x, F + 0.355, z), '#a9b2b4', 0, 1.5);
      add(KIT.box(0.02, 0.06, z1 - z0 - 0.08, X0 + 0.04, F + 0.62, zc), '#a9b2b4', 0, 1.4);
      // drawers on the left, under the desk
      add(KIT.soft(0.52, 0.6, 0.4, 0.006, X0 + 0.29, F + 0.31, z0 + 0.25), '#c9cfcf', 0, 1.1); for (let i = 0; i < 3; i++) { add(KIT.box(0.004, 0.17, 0.37, X0 + 0.552, F + 0.12 + i * 0.19, z0 + 0.25), '#d6dbdb', 0, 1); add(KIT.box(0.012, 0.012, 0.12, X0 + 0.56, F + 0.17 + i * 0.19, z0 + 0.25), '#6d777a', 0, 1.6); }
      // the monitor on its foot, facing the room
      add(KIT.soft(0.16, 0.012, 0.2, 0.004, X0 + 0.16, top + 0.006, -16.27), '#2b3133', 0, 0.9); add(KIT.box(0.03, 0.22, 0.05, X0 + 0.14, top + 0.12, -16.27), '#2b3133', 0, 0.9);
      add(KIT.soft(0.035, 0.36, 0.58, 0.01, X0 + 0.17, top + 0.38, -16.27), '#1d2224', 0, 0.9);
      // keyboard, mouse, a clipboard of egg sheets and a pen cup
      add(KIT.soft(0.15, 0.018, 0.44, 0.005, X0 + 0.39, top + 0.009, -16.27), '#e6e8e4', 0, 0.6); for (let r = 0; r < 4; r++) for (let j = 0; j < 12; j++) add(KIT.box(0.024, 0.006, 0.026, X0 + 0.34 + r * 0.032, top + 0.02, -16.45 + j * 0.033), '#f6f7f3', 0, 0.5);
      add(KIT.ball(0.022, X0 + 0.4, top + 0.01, -15.95, 1.5, 0.6, 1), '#e6e8e4', 0, 0.8);
      add(KIT.soft(0.23, 0.008, 0.31, 0.004, X0 + 0.38, top + 0.004, -16.73), '#b8875a', 0, 0.4); add(KIT.box(0.21, 0.002, 0.28, X0 + 0.38, top + 0.009, -16.73), (u, v, y, n, x, z) => Math.abs(((x - X0) * 40) % 1 - 0.5) < 0.08 ? '#9fb0b8' : '#fbfaf2', 0, 0.2); add(KIT.box(0.03, 0.012, 0.09, X0 + 0.27, top + 0.014, -16.73), '#c9ced0', 0, 1.7);
      add(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 16, 1, true).translate(X0 + 0.12, top + 0.05, -15.78), '#2f8f86', 0, 0.6); for (const [a, col] of [[0.2, '#1b5fa8'], [-0.25, '#c4372b'], [0.05, '#2a2f31']]) add(KIT.rod(0.004, 0, 0.15, 0, 0).rotateX(-Math.PI / 2).rotateZ(a).translate(X0 + 0.12, top + 0.06, -15.78), col, 0, 0.6);
      // the cord down to the red backup outlet
      add(KIT.rod(0.004, top, F + 0.44, X0 + 0.07, -16.2).rotateX(0), '#24292b', 0, 0.5);
    }));
    REC.k = own2(1024, 640, () => {}); REC.t = live(REC.k); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.3375), new THREE.MeshBasicMaterial({ map: REC.t })); m.position.set(X0 + 0.19, top + 0.38, -16.27); m.rotation.y = Math.PI / 2; G.add(m);
    solid(H.x0, H.x0 + 0.62, z0, z1); records(true);
  }
  /** One line per clutch or litter, newest first; the ones that went to new zoos last. */
  function records(force) {
    if (!REC.k) return; const d = today(), rows = [...list].sort((a, b) => (a.state === 'sent') - (b.state === 'sent') || b.t - a.t), per = 7, pages = Math.max(1, Math.ceil(rows.length / per)); REC.page %= pages;
    const show = rows.slice(REC.page * per, REC.page * per + per), key = JSON.stringify([d, REC.page, show.map(q => [q.id, q.state, q.slot, q.bed, Math.floor(q.eggDays), q.temps?.has(d), q.weighed, q.fed, q.shed, q.mists?.has(d), q.to])]);
    if (!force && key === REC.key) return; REC.key = key; const g = REC.k.getContext('2d'), W = 1024;
    g.fillStyle = '#f4f6f2'; g.fillRect(0, 0, W, 640); g.fillStyle = '#2f8f86'; g.fillRect(0, 0, W, 78); g.fillStyle = '#fff'; g.font = `700 40px ${FF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Incubator room records', 28, 40);
    g.font = `500 26px ${FF}`; g.textAlign = 'right'; g.fillText(pages > 1 ? `Page ${REC.page + 1} of ${pages}  ›` : new Date(now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), W - 28, 40);
    const C = [28, 296, 416, 646, 796, 906]; g.fillStyle = '#5c6b6a'; g.font = `600 22px ${FF}`; g.textAlign = 'left'; ['Animal', 'How many', 'Where', 'Egg days', 'Weight', 'Fed'].forEach((t, i) => g.fillText(t, C[i], 104));
    g.fillStyle = '#c9d1cf'; g.fillRect(20, 122, W - 40, 2);
    if (!rows.length) { g.fillStyle = '#5c6b6a'; g.font = `500 30px ${FF}`; g.fillText('No eggs or babies yet. They come from the vet clinic.', 28, 200); }
    show.forEach((q, i) => { const y = 160 + i * 66, k = q.k; if (i % 2) { g.fillStyle = '#e8edea'; g.fillRect(20, y - 30, W - 40, 62); }
      g.fillStyle = k.venom ? '#c4372b' : '#2f8f86'; g.fillRect(20, y - 30, 8, 62); g.fillStyle = '#1d2a2a'; g.font = `600 27px ${FF}`; g.textAlign = 'left'; g.fillText(k.name, C[0], y - 6, 262); g.font = `500 19px ${FF}`; g.fillStyle = k.venom ? '#c4372b' : '#5c6b6a'; g.fillText(k.venom ? 'Venomous' : k.born ? 'Born alive' : 'From eggs', C[0], y + 18);
      g.fillStyle = '#1d2a2a'; g.font = `500 26px ${FF}`; g.fillText(`${q.n} ${k.born || q.out || q.tub ? 'young' : q.n === 1 ? 'egg' : 'eggs'}`, C[1], y);
      const where = { coming: 'On the way', waiting: 'Warm box', in: `Incubator ${q.slot + 1}`, due: `Incubator ${q.slot + 1}`, hatched: `Incubator ${q.slot + 1}`, nursery: `Nursery tub ${q.bed + 1}`, ready: `Nursery tub ${q.bed + 1}`, sent: `Went to ${q.to || 'a zoo'}` }[q.state]; g.fillText(where, C[2], y, 220);
      g.fillText(k.born ? 'Born' : q.out || q.tub ? 'Hatched' : q.set ? `${Math.min(k.days, Math.floor(q.eggDays))} of ${k.days}` : '-', C[3], y, 140);
      g.fillText(q.weighed ? `${q.weighed} g` : '-', C[4], y, 110);
      const fed = q.fed || q.state === 'sent' ? ['Yes', '#2b7a3b'] : q.tub ? (q.shed ? ['Feed now', '#c46a1c'] : ['After shed', '#5c6b6a']) : ['-', '#5c6b6a']; g.fillStyle = fed[1]; g.fillText(fed[0], C[5], y, 120); });
    REC.t.needsUpdate = true;
  }
  /* ── Travel papers on the crate, and a map of where young went, above the records computer ── */
  const PAP = { k: null, t: null, G: null }, MAP = { k: null, t: null, key: '' };
  // the lower 48 states, a simple outline (longitude, latitude), and the middle of each state the young go to
  const USA = [[-124.7, 48.4], [-124.1, 46.2], [-124, 43], [-124.2, 40.4], [-123, 38], [-122.4, 37.2], [-120.6, 34.6], [-118.5, 34], [-117.1, 32.5], [-114.7, 32.7], [-111.1, 31.3], [-108.2, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103, 29], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.4, 27.8], [-95, 29.3], [-93.8, 29.7], [-91, 29.2], [-89.4, 28.9], [-89.6, 30.2], [-88, 30.4], [-85.3, 29.7], [-84, 30], [-82.8, 28], [-82, 26.5], [-81, 25.2], [-80.4, 25.2], [-80, 26.8], [-80.6, 28.5], [-81.4, 30.7], [-81, 32], [-79, 33.4], [-77.9, 34], [-75.5, 35.3], [-76, 37], [-75.9, 38], [-75, 38.8], [-74, 40], [-72, 41], [-70, 41.6], [-70.5, 42.6], [-70.6, 43.1], [-69, 44], [-67, 44.8], [-67.8, 47.1], [-69.2, 47.4], [-70, 46], [-71.5, 45], [-74.9, 45], [-76.5, 44.2], [-79, 43.3], [-79, 42.8], [-82.5, 41.7], [-83.4, 42], [-82.5, 43], [-82.4, 45.3], [-84.6, 46.5], [-88.4, 48.3], [-89.6, 48], [-95.2, 49], [-123, 49]];
  const MID = { Texas: [-99, 31.3], Ohio: [-82.8, 40.3], Florida: [-81.6, 28.1], Colorado: [-105.5, 39], Kentucky: [-85.3, 37.5], Arizona: [-111.7, 34.3], Nebraska: [-99.8, 41.5], Tennessee: [-86.3, 35.8], Oklahoma: [-97.5, 35.5], Michigan: [-84.7, 43.6], Kansas: [-98.4, 38.5], Georgia: [-83.4, 32.7], Iowa: [-93.5, 42.1], Minnesota: [-94.3, 46.3], Virginia: [-78.8, 37.5], Oregon: [-120.6, 43.9] }, HOMEPT = [-90.2, 38.6];
  function papers() {
    PAP.k = own2(420, 560, () => {}); PAP.t = live(PAP.k); const g = new THREE.Group(); g.position.set(CRATE.x + 0.08, CRATE.y + 0.263, CRATE.z + 0.02); g.rotation.y = -0.18;
    g.add(KIT.made(add => { add(KIT.soft(0.23, 0.008, 0.31, 0.004, 0, 0.004, 0), '#b8875a', 0, 0.4); add(KIT.box(0.08, 0.016, 0.03, 0, 0.012, 0.142), '#c9ced0', 0, 1.7); }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.28), new THREE.MeshBasicMaterial({ map: PAP.t })); m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(0, 0.0095, -0.006); g.add(m); G.add(g); PAP.G = g; form(null);
    MAP.k = own2(1024, 640, () => {}); MAP.t = live(MAP.k); G.add(KIT.made(add => add(KIT.soft(0.03, 0.62, 0.98, 0.008, H.x0 + 0.015, F + 1.86, REC.z), '#2f8f86', 0, 0.4)));
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.575), new THREE.MeshBasicMaterial({ map: MAP.t })); mm.position.set(H.x0 + 0.032, F + 1.86, REC.z); mm.rotation.y = Math.PI / 2; G.add(mm); usMap(true);
  }
  function form(q) {
    const g = PAP.k.getContext('2d'), w = 420; g.fillStyle = '#fbfaf2'; g.fillRect(0, 0, w, 560); g.fillStyle = '#c4372b'; g.fillRect(0, 0, w, 64); g.fillStyle = '#fff'; g.font = `700 34px ${FF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Travel papers', w / 2, 34);
    const L = !q ? ['Animal', 'How many', 'Hatched or born', 'Weight', 'First meal', 'Going to'].map(a => [a, '']) : [['Animal', q.k.name], ['How many', `${q.n} young`], [q.k.born ? 'Born' : 'Hatched', fmt(q.out || q.tub || q.t)], ['Weight', q.weighed ? `about ${q.weighed} g each` : '-'], ['First meal', q.fed ? 'Yes, ate well' : '-'], ['Going to', `a zoo in ${q.to || q.place}`]];
    g.textAlign = 'left'; L.forEach(([a, b], i) => { const y = 108 + i * 66; g.fillStyle = '#6a6153'; g.font = `500 22px ${FF}`; g.fillText(a, 22, y); g.fillStyle = '#1d2a2a'; g.font = `600 28px ${FF}`; g.fillText(b, 22, y + 28, 380); g.fillStyle = '#d9d4c4'; g.fillRect(22, y + 46, w - 44, 2); });
    if (q?.k.venom) { g.fillStyle = '#c4372b'; g.font = `700 24px ${FF}`; g.fillText('VENOMOUS: keepers only', 22, 512); }
    if (q) { g.strokeStyle = '#1b5fa8'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = 250 + i * 3.6, y = 520 + Math.sin(i * 0.9 + 1) * 10 * Math.sin(i * 0.15); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } PAP.t.needsUpdate = true;
  }
  function usMap(force) {
    if (!MAP.k) return; const sent = list.filter(q => q.state === 'sent'), by = {}; for (const q of sent) if (MID[q.to]) by[q.to] = (by[q.to] || 0) + q.n; const key = JSON.stringify(by); if (!force && key === MAP.key) return; MAP.key = key;
    const g = MAP.k.getContext('2d'), W = 1024, Hh = 640, P = ([lo, la]) => [70 + (lo + 125) / 58.5 * 884, 120 + (49.6 - la) / 25 * 480];
    g.fillStyle = '#dcebf0'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#2f8f86'; g.fillRect(0, 0, W, 84); g.fillStyle = '#fff'; g.font = `700 42px ${FF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Where our young went', W / 2, 44);
    g.beginPath(); USA.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = '#f1e6c8'; g.fill(); g.strokeStyle = '#a89870'; g.lineWidth = 4; g.stroke();
    const pin = (p, col, r) => { const [x, y] = P(p); g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(x + 3, y + 3, r, r * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y - r * 0.6, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.9, r * 0.3, 0, TAU); g.fill(); return [x, y]; };
    for (const [s, n] of Object.entries(by)) { const [x, y] = P(MID[s]), [hx, hy] = P(HOMEPT); g.strokeStyle = 'rgba(196,55,43,0.45)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + x) / 2, Math.min(hy, y) - 60, x, y); g.stroke(); g.setLineDash([]); }
    { const [x, y] = pin(HOMEPT, '#2f8f86', 16); g.fillStyle = '#1d2a2a'; g.font = `700 26px ${FF}`; g.textAlign = 'left'; g.textAlign = 'right'; g.fillText('We are here', x - 22, y + 4); }
    for (const [s, n] of Object.entries(by)) { const [x, y] = pin(MID[s], '#c4372b', 13); g.fillStyle = '#1d2a2a'; g.font = `600 22px ${FF}`; g.textAlign = 'center'; g.fillText(`${s} (${n})`, x, y + 22); }
    if (!sent.length) { g.fillStyle = '#4f5f5a'; g.font = `500 30px ${FF}`; g.textAlign = 'center'; g.fillText('No young have traveled yet.', W / 2, Hh - 34); }
    MAP.t.needsUpdate = true;
  }
  function guide(is) {
    if (T.job) return is(T.job.text || 'One moment...');
    const s = list, first = s.find(q => q.state === 'waiting'), due = s.find(q => q.state === 'due'), hatched = s.find(q => q.state === 'hatched'), ready = s.find(q => q.state === 'ready'), d = today(), check = s.find(q => q.state === 'in' && !q.temps?.has(d));
    if (due) return is(`${due.k.name} eggs are hatching in incubator ${due.slot + 1}!`, 'Watch them hatch', () => job(due, 'hatch'));
    if (hatched) return is(`The ${kids(hatched, 'baby')} ${hatched.n === 1 ? 'is' : 'are'} ready for the nursery.`, 'Take them there', () => job(hatched, 'nurse'));
    if (first) { const free = ORDER.some(i => !T.slots.has(i)), bed = [0, 1, 2, 3, 4, 5].some(i => !T.beds.has(i)); if (first.live) return bed ? is(`Newborn ${first.k.young} wait in the warm box.`, 'Take them to the nursery', () => job(first, 'nurse')) : is('The nursery is full. Send some young to new zoos first.'); return free ? is(`${first.n === 1 ? 'An egg' : `${first.n} eggs`} from the vet clinic wait in the warm box.`, 'Put them in an incubator', () => job(first, 'set')) : is('Every incubator is full!'); }
    if (check) { const r = reading(check); return is(`Incubator ${check.slot + 1} needs today's temperature check.${Math.abs(r - check.k.temp) >= 0.5 ? ' Its number looks orange.' : ''}`, 'Check it', () => job(check, 'check')); }
    const care = s.find(q => needOf(q)); if (care) { const w = needOf(care), b = care.bed + 1; return w === 'emerge' ? is(`The ${kids(care, 'baby')} in nursery tub ${b} ${care.n === 1 ? 'is ready to climb out of its egg' : 'are ready to climb out of their eggs'}.`, care.n === 1 ? 'Watch it come out' : 'Watch them come out', () => job(care, 'emerge')) : w === 'mist' ? is(`The ${kids(care)} in nursery tub ${b} ${care.n === 1 ? 'needs' : 'need'} today's mist.`, 'Mist them', () => job(care, 'mist')) : w === 'weigh' ? is(`Time to weigh the ${kids(care)}.`, 'Weigh one', () => job(care, 'weigh')) : is(`The ${kids(care)} ${care.k.sheds ? 'have shed their first skin. Now they can eat' : care.n === 1 ? 'is hungry' : 'are hungry'}!`, 'Feed them', () => job(care, 'feed')); }
    if (ready) return T.crate?.length ? is('The crate is packed. The van takes it soon, then more young can travel.') : is(`The ${kids(ready)} ${ready.n === 1 ? 'is' : 'are'} ready for a new zoo.`, 'Pack them up', () => job(ready, 'pack'));
    const next = s.filter(q => q.state === 'in').sort((a, b) => (a.k.days - a.eggDays) - (b.k.days - b.eggDays))[0], com = s.find(q => q.state === 'coming');
    if (next) { const left = Math.max(1, Math.ceil((next.k.days - next.eggDays) / SPEED)); return is(`All warm and checked. The ${next.k.lc} eggs hatch in about ${left} ${left === 1 ? 'day' : 'days'}.`); }
    if (s.some(q => q.state === 'nursery')) return is('The young are resting in the nursery. Shh!');
    if (com) return is(`${com.k.name} ${com.k.born ? 'babies are' : 'eggs are'} on the way. They come tomorrow.`);
    return is('No eggs yet. When the vet clinic finds eggs or babies on the way, they come here.');
  }
  /** A tap in this room, or on its door from the scan room. */
  /** What the clinic's lens should frame: the hatching tub, a display being read, a board or a tub she looks at. */
  function focus() { if (!made || !here()) return null; if (T.watch) return { ...T.watch, yaw: player.yaw, from: player }; if (T.peek && clock < T.peek.until && !T.job) return T.peek; T.peek = null; return null; }
  const peek = (f, s = 9) => { T.peek = { ...f, until: clock + s }; };
  const slotFront = (s, y, out = 0) => V(s.x, y, s.z).addScaledVector(s.turn ? V(-1, 0, 0) : V(0, 0, 1), IN.d / 2 + out);
  function tap(ray) {
    const inn = here(); if (!inn) { if (ray.direction.x > 0 && doorHit(ray)) { lead(inWay()); return true; } return false; }
    if (ray.direction.x < 0 && doorHit(ray)) { lead(outWay()); return true; } if (T.job) return true; const hit = V(0, 0, 0), at = (p, r) => ray.distanceSqToPoint(p) < r * r;
    for (const [i, s] of SLOTS.entries()) { const q = list.find(a => a.slot === i && /in|due|hatched/.test(a.state)); const c0 = V(s.x, s.y + IN.h / 2, s.z).addScaledVector(s.turn ? V(-1, 0, 0) : V(0, 0, 1), IN.d / 2); if (at(c0, 0.3)) { if (q) { if (q.state === 'due') job(q, 'hatch'); else if (q.state === 'hatched') job(q, 'nurse'); else if (!q.temps?.has(today())) job(q, 'check'); else say(`${q.k.name} eggs. Day ${Math.floor(q.eggDays) + 1} of ${q.k.days}. ${reading(q).toFixed(1)}°F, just right.`); } else say('An empty incubator. It waits for eggs.'); const w = watchAt(s, 1); stand({ ...w, pitch: pitchFor(s.y + IN.h) }); if (q && !T.job) { const p = slotFront(s, s.y + 0.24, -0.1); peek({ x: p.x, y: p.y, z: p.z, w: 0.7, h: 0.46, yaw: w.yaw, from: w }); } return true; } }
    if (at(V(BOX.x, BOX.y + 0.12, BOX.z), 0.4)) { const q = list.find(a => a.state === 'waiting'); if (q) job(q, q.live ? 'nurse' : 'set'); else say('The warm box is empty. Eggs from the clinic come in it.'); return true; }
    for (const [i, b] of BEDS.entries()) if (at(V(b.x, b.y + 0.06, b.z), 0.3)) { const q = list.find(a => a.bed === i && /nursery|ready/.test(a.state)), need = q && needOf(q); if (need) { job(q, need); return true; }
      if (q?.state === 'ready' && !T.crate?.length) { job(q, 'pack'); return true; } const w = { x: 23.25, z: b.z, yaw: E }; stand({ ...w, pitch: pitchFor(b.y + 0.1) }); if (q) peek({ x: b.x, y: b.y + 0.07, z: b.z, w: 0.62, h: 0.42, yaw: E, from: w });
      const left = q ? Math.max(1, Math.ceil(((q.shed ? NURSE : SHED) - q.nurse) / SPEED)) : 0, days = `${left} more ${left === 1 ? 'day' : 'days'}`;
      if (q?.state === 'ready') say('Ready to travel! The crate is full now. The van comes soon.'); else if (q) say(`${q.n} ${q.k.young}. ${q.k.venom ? 'Venomous! Only keepers open this tub. ' : ''}${q.shed ? `Weighed and fed. ${days} of rest, then they can travel.` : `${days} until their first shed.`}`); else say('An empty nursery tub.'); return true; }
    if (at(V(H.x0 + 0.19, F + 1.12, REC.z), 0.3)) { const w = { x: 20.05, z: REC.z, yaw: Math.PI / 2 }; if (Math.hypot(player.x - w.x, player.z - w.z) < 0.4) { REC.page++; records(); c.sound('click', 0.4); } stand({ ...w, pitch: pitchFor(F + 1.12) }); peek({ x: H.x0 + 0.19, y: F + 1.12, z: REC.z, w: 0.66, h: 0.44, yaw: w.yaw, from: w }, 20); return true; }
    if (SCL.G && at(SCL.G.localToWorld(V(0, 0.04, 0)), 0.16)) { const q = list.find(a => needOf(a) === 'weigh'); if (q) job(q, 'weigh'); else say(`The gram scale, on the trolley. Baby reptiles are weighed in grams.${SCL.last ? ` The last one was ${SCL.last} g.` : ''}`); return true; }
    if (ray.intersectPlane(new THREE.Plane(V(0, 0, -1), H.z1), hit) && Math.abs(hit.x - 22.05) < 0.8 && Math.abs(hit.y - F - 1.52) < 0.5) { stand({ x: 22.05, z: -13.2, yaw: Math.PI, pitch: 0.05 }); peek({ x: 22.05, y: F + 1.52, z: H.z1, w: 1.7, h: 1.08, yaw: Math.PI, from: { x: 22.05, z: -13.2 } }, 12); return true; }
    if (ray.intersectPlane(new THREE.Plane(V(0, 0, -1), H.z1), hit) && Math.abs(hit.x - 23.42) < 0.36 && Math.abs(hit.y - F - 1.52) < 0.42) { stand({ x: 23.3, z: -12.9, yaw: Math.PI, pitch: 0.05 }); peek({ x: 23.42, y: F + 1.52, z: H.z1, w: 0.8, h: 0.88, yaw: Math.PI, from: { x: 23.3, z: -12.9 } }, 12); return true; }
    if (at(V(CRATE.x, CRATE.y + 0.13, CRATE.z), 0.35)) { say(T.crate?.length ? 'Packed and ready, with its travel papers. The van comes soon.' : 'A travel crate, for young going to a new zoo.'); if (T.crate?.length) { const w = { x: 21.45, z: -12.95, yaw: Math.atan2(-(CRATE.x + 0.08 - 21.45), -(CRATE.z + 0.02 - -12.95)) }; stand({ ...w, pitch: -0.6 }); peek({ x: CRATE.x + 0.08, y: CRATE.y + 0.27, z: CRATE.z + 0.02, w: 0.42, h: 0.32, yaw: w.yaw, from: w }, 10); } return true; }
    if (ray.intersectPlane(new THREE.Plane(V(1, 0, 0), -H.x0), hit) && Math.abs(hit.z - REC.z) < 0.5 && Math.abs(hit.y - F - 1.86) < 0.3) { const w = { x: 20.3, z: REC.z, yaw: Math.PI / 2 }; stand({ ...w, pitch: pitchFor(F + 1.86) }); peek({ x: H.x0, y: F + 1.86, z: REC.z, w: 1.0, h: 0.64, yaw: w.yaw, from: w }, 12); const n = list.filter(q => q.state === 'sent').length; say(n ? 'Every pin is a group of young that went to a new zoo.' : 'When young go to new zoos, a pin goes on this map.'); return true; }
    return floor(ray);
  }
  function floor(ray) { const t = (F - ray.origin.y) / ray.direction.y; if (!(t > 0)) return true; const r = player.r + 0.03; let x = clamp(ray.origin.x + ray.direction.x * t, H.x0 + r + 0.1, H.x1 - r), z = clamp(ray.origin.z + ray.direction.z * t, H.z0 + r, H.z1 - r); for (let d = 0; d < 1.8; d += 0.12) for (let i = 0; i < (d ? 20 : 1); i++) { const a = i / 20 * TAU, p = [x + d * Math.cos(a), z + d * Math.sin(a)]; if (p[0] > H.x0 + r && p[0] < H.x1 - r && p[1] > H.z0 + r && p[1] < H.z1 - r && c.free(p[0], p[1], r)) { c.stroll({ x: p[0], z: p[1], pitch: -0.1 }); return true; } } return true; }

  /** Soft dark patches on the floor under things, so they stand on it. */
  const DOT = () => T.dot ||= new THREE.MeshBasicMaterial({ map: tex(own2(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(24,30,30,1)'); q.addColorStop(0.55, 'rgba(24,30,30,.55)'); q.addColorStop(1, 'rgba(24,30,30,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), false), transparent: true, depthWrite: false, opacity: 0.5, polygonOffset: true, polygonOffsetUnits: -4 });
  const blob = (x, z, w, l, k = 0.5, to = G, y = F + 0.003) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), DOT().clone()); m.material.opacity = k; m.position.set(x, y, z); to.add(m); return m; };
  function shadows() { blob(0, 0, 0.75, 0.9, 0.5, CART.G, 0.003); }
  function* build() {
    shell(); yield; racks(); yield; trolley(); boxAndCrate(); shadows(); yield; walls(); door(); yield; dress(); careKit(); desk(); papers(); yield; solidsIn(); made = true; refresh(); boards(true); sync();
  }
  /** For picture tests: a tub of one kind on the trolley, as eggs, hatching (k1 0..1) or young. */
  function preview(kind, phase, k1 = 1, id) { T.pv && (G.remove(T.pv), T.pv = null); const k = KINDS[kind], q = { id: id || 'pv' + kind, kind, k, n: k.n, live: !!k.born, state: 'in' }, g = tubOf(q); fill(g, phase, true); g.position.copy(onCart()); G.add(g); T.pv = g; if (phase === 'pipped') for (const e of g.userData.eggs) { openEgg(k, e, k1); e.head.set(k1, 3); } return g; }
  return { H, D, build, step, tap, guide, tell, here, focus, preview, inWay, outWay, get made() { return made; }, get list() { return list; }, get job() { return T.job; }, G, SLOTS, BEDS, CART, T, refresh, ledger: () => list, skip: ms => { T.skip += ms; dirty(); }, note };
}
