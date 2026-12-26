/* ════════════════════════════════════════════════════════════════════
   ONE GAME ON EVERY DEVICE
   Off until a grown-up turns it on at the records computer (0, then S). The device then
   keeps a locked copy of the game in a Firestore database, and any other device that is
   given the same family code plays the same game.

   What leaves the device is packed and encrypted (AES-256-GCM) with a key made from the
   code. The code itself is never sent, and neither is anything that says whose game it is.

   How two devices stay in step: each remembers the game as it last agreed with the online
   copy (the base). What changed here since then is put into the newest online copy, so
   things done on both devices add up. If both gave the same animal a different name,
   neither is dropped: the page asks which one stays, the next time it opens.

   Kept on the device: herp-sync (the code), herp-sync-base and herp-sync-next (the base,
   and a save whose answer has not come back yet). They are not part of save files.
   ════════════════════════════════════════════════════════════════════ */
const PROJECT = 'reptile-house';                                         // the Firebase project's ID; it is public, the lock is the family code
const API = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`, ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const OWN = new Set(['herp-spots', 'herp-acts', 'herp-sound']);          // each device's own: where the animals rest today, the pace of the escapes, and whether the sound is on
const MOST_PHOTOS = 40, SOON = 5e3, APART = 3e4, LOOK = 3e4, QUIET = 45e3;   // wait after a change, least time between saves, between looks for news, and without a touch before a newer game may come in
const KIND = { 'north-1': 'King Cobra', 'north-2': 'Tomato Frog', 'north-3': 'Black Mamba', 'north-4': 'Boelen’s Python', 'east-1': 'Jamaican Boa', 'east-2': 'Blunt-nosed Viper', 'east-3': 'Armenian Viper', 'south-1': 'Bullsnake', 'south-2': 'Timber Rattlesnake', 'south-3': 'Diamondback', 'south-4': 'Gila Monster', 'west-1': 'Spider Tortoise', 'west-2': 'Aldabra Tortoise', 'west-3': 'Gaboon Viper', island: 'Softshell Turtle' };

/* ── Putting two games together ── */
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b), isMap = v => v && typeof v === 'object' && !Array.isArray(v);
const ADDS = /^log (j|r) |^night (k |n$)|^steps n$|^baby p$/, TOPS = /^baby (n|k|s|owed)$|^egg n$|^vet (well|ate) |^list (d$|skin )/, FIRSTS = /^hats got |^care b /, EVER = /^egg (on|baby)$|^hats told$/;
const SETS = /^log f |^facts |^hats in$|^copy k$|^list (seen|med)$|^baby l$/, day = t => new Date(t).toDateString();
/** What tells the entries of a list apart. */
const idOf = path => path === 'vet r' || path === 'vet p' ? q => [q.t, q.k, q.i].join() : path === 'photos' ? q => String(q.t) : /^care f [^*]+$/.test(path) ? q => String(q[0]) : path === 'care g' ? q => day(q[0]) : path === 'list due' ? q => String(q[0]) : SETS.test(path) ? q => String(q) : null;
/** b: as both last knew it, m: here, t: online. What changed here goes into what is online. A clash is noted and leaves the online one in place. */
export function merge(b, m, t, path = '', clash = []) {
  if (ADDS.test(path) && Number.isFinite(m) && Number.isFinite(t ?? 0)) return b === undefined && t !== undefined ? Math.max(m, t) : (t || 0) + m - (b || 0);
  if (same(m, t) || same(m, b)) return t; if (same(t, b)) return m;
  const name = /^names \S+ \d+$|^egg name$/.test(path); if (name && !m && t) return t;
  if (name && m && t && !same(t, b)) { clash.push({ id: path, a: m, b: t }); return t; }
  if (/^names \S+$/.test(path) || /^log j /.test(path)) { const M = m || [], T = t || [], B = b || []; return Array.from({ length: Math.max(M.length, T.length) }, (_, i) => merge(b === undefined ? undefined : B[i] ?? (/^log/.test(path) ? 0 : ''), M[i], T[i], path + ' ' + i, clash) ?? (/^log/.test(path) ? 0 : '')); }
  const id = idOf(path); if (id && Array.isArray(m)) {
    const B = new Map((b || []).map(q => [id(q), q])), M = new Map(m.map(q => [id(q), q])), T = new Map((Array.isArray(t) ? t : []).map(q => [id(q), q])), out = [];
    for (const [k, q] of T) if (M.has(k)) out.push(merge(B.get(k), M.get(k), q, path + ' *', clash)); else if (!B.has(k)) out.push(q);        // in the base and not here: it was let go here
    for (const [k, q] of M) if (!T.has(k) && (!B.has(k) || !same(B.get(k), q))) out.push(q);
    const at = q => Array.isArray(q) ? q[0] : q?.t; return out.every(q => at(q) > 0) ? out.sort((x, y) => at(x) - at(y)) : out;
  }
  if (/^care f \S+( -?\d+)? \*$/.test(path) && Array.isArray(m) && Array.isArray(t)) return t.map((v, i) => i > 1 ? Math.max(v || 0, m[i] || 0) : v).concat(m.slice(t.length));
  if (/^care c /.test(path) && t) return t[0] > m?.[0] ? t : m ?? t;                                                                          // the later trip out
  if (path === 'list' && t && m && t.d !== m.d) return (t.d || 0) > (m.d || 0) ? t : m;                                                      // a page for another day
  if (m === undefined) return same(t, b) ? undefined : t; if (t === undefined) return m;
  if (isMap(m) && isMap(t)) { const out = {}; for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) { const at = path ? path + ' ' + k : k, v = merge(isMap(b) ? b[k] ?? nothing(at) : undefined, m[k], t[k], at, clash); if (v !== undefined) out[k] = v; } return path === 'vet' ? typedIn(out) : out; }
  if (EVER.test(path)) return m || t; if (TOPS.test(path)) return Math.max(m || 0, t || 0); if (FIRSTS.test(path)) return Math.min(m, t);
  return m;
}
/** A count that the base does not have yet started from nothing, which is not the same as having no base at all. */
const nothing = path => ADDS.test(path) ? 0 : /^log j \S/.test(path) ? [] : /^(log|night|steps)$|^log [jr]$|^night k$/.test(path) ? {} : undefined;
/** A checkup that one device has typed in is no longer a note waiting on the other. */
function typedIn(v) { if (!Array.isArray(v.r) || !Array.isArray(v.p)) return v; const id = idOf('vet r'), had = new Set(v.r.map(id)); return { ...v, p: v.p.filter(q => !had.has(id(q))) }; }
/** Put a chosen name in its place. */
function rename(g, id, name) { const [k, key, i] = id.split(' '); if (k === 'egg') { g.egg = { ...g.egg, name }; return; } const l = (g.names ||= {})[key] ||= []; while (l.length <= +i) l.push(''); l[+i] = name; }

/* ── The family code and the lock ── */
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', utf = new TextEncoder(), hex = (b, n = 40) => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('').slice(0, n);
const checkLetter = t => { let n = 7; for (const c of t) n = (n * 31 + LETTERS.indexOf(c)) % 1021; return LETTERS[n % 32]; };
export const newCode = () => { const t = [...crypto.getRandomValues(new Uint8Array(23))].map(v => LETTERS[v & 31]).join(''); return t + checkLetter(t); };
export const readCode = t => { const c = String(t).toUpperCase().replace(/[^0-9A-Z]/g, ''); return c.length === 24 && [...c].every(q => LETTERS.includes(q)) && checkLetter(c.slice(0, 23)) === c[23] ? c : ''; };
const showCode = c => c.match(/.{4}/g).join('-');
async function lockOf(code) {
  const base = await crypto.subtle.importKey('raw', utf.encode(code), 'HKDF', false, ['deriveKey', 'deriveBits']), how = info => ({ name: 'HKDF', hash: 'SHA-256', salt: utf.encode('herpetarium 1'), info: utf.encode(info) });
  return { id: hex(await crypto.subtle.deriveBits(how('place'), base, 256)), key: await crypto.subtle.deriveKey(how('lock'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), mark: await crypto.subtle.deriveKey(how('photos'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']) };
}
const through = async (bytes, way) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(way)).arrayBuffer());
const to64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/** where is sealed in too, so that one locked piece cannot be passed off as another. */
async function seal(L, where, text) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf.encode(where) }, L.key, await through(utf.encode(text), new CompressionStream('gzip')))), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return to64(out); }
async function unseal(L, where, b64) { const u = from64(b64), p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: utf.encode(where) }, L.key, u.subarray(12)); return new TextDecoder().decode(await through(new Uint8Array(p), new DecompressionStream('gzip'))); }

/* ── The database, by plain requests ── */
async function ask(path, { body, method = body ? 'POST' : 'GET', stay } = {}) {
  const text = body && JSON.stringify(body), r = await fetch(API + path, { method, body: text, headers: text ? { 'Content-Type': 'application/json' } : {}, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: !!stay && text?.length < 6e4, signal: AbortSignal.timeout?.(2e4) });
  if (r.status === 404 && !text) return null; if (!r.ok) throw Object.assign(new Error('online ' + r.status), { status: r.status }); return r.json();
}
const fields = (n, b) => ({ n: { integerValue: String(n) }, t: { integerValue: String(Date.now()) }, b: { bytesValue: b } });
const getDoc = async (path, only) => { const d = await ask(path + (only ? '?mask.fieldPaths=n' : '')); return d && { n: +d.fields.n.integerValue, t: +(d.fields.t?.integerValue || 0), b: d.fields.b?.bytesValue, at: d.updateTime }; };

/* ── This device ── */
/** H: { KEEP, SAVES, holds, stamp, keepCopy, putGame, gameNow, busy }: what the page lends. */
export function start(H) {
  const S = { code: '', dev: '', lock: null, n: 0, sent: 0, dirty: 0, last: 0, touch: 0, news: 0, back: 0, later: 0, err: '', work: null, timer: 0 }, KEYS = H.KEEP.filter(k => !OWN.has(k)), short = k => k.slice(5), pics = new Map();
  try { const s = JSON.parse(localStorage.getItem('herp-sync')); if (s && readCode(s.code)) Object.assign(S, { code: s.code, dev: String(s.dev) }); } catch { /* not turned on */ }
  const lock = async () => S.lock ||= await lockOf(S.code), stored = k => { try { return JSON.parse(localStorage.getItem(k)) ?? undefined; } catch { return undefined; } };
  /** A photo goes online once, by itself; the game only carries its mark. */
  async function markOf(L, s) { for (const [h, q] of pics) if (q === s) return h; const h = hex(await crypto.subtle.sign('HMAC', L.mark, utf.encode(s))); pics.set(h, s); return h; }
  let seenPhotos = null, seenMarks = [];
  async function here(L) {
    const g = {}; let raw = ''; for (const k of KEYS) { if (k === 'herp-photos') { raw = localStorage.getItem(k); continue; } const v = stored(k); if (v !== undefined) g[short(k)] = v; }
    if (raw !== seenPhotos) { let l = []; try { l = JSON.parse(raw) || []; } catch { /* none */ } seenMarks = []; for (const p of l) if (p?.s) { const { s, ...rest } = p; seenMarks.push({ ...rest, h: await markOf(L, s) }); } seenPhotos = raw; }
    if (seenMarks.length) g.photos = seenMarks; return g;
  }
  /** The online copy: { n, at, b, t, g: the game, by: the last save of each device, clash }. */
  const open = async (L, d, where = L.id) => { const v = JSON.parse(await unseal(L, where, d.b)); if (v.v > 1) throw Object.assign(new Error('newer'), { status: 'newer' }); return { ...d, ...v }; };
  const online = async L => { const d = await getDoc('/games/' + L.id); return d && open(L, d); };
  /** Fill in what the device has let go because it was full, or never had: only a real choice removes something online. */
  const careful = (g, base) => { const out = { ...g }; for (const k in base) if (out[k] === undefined) out[k] = base[k]; return out; };
  async function sendPhotos(L, g, known) { const have = new Set((known.photos || []).map(p => p.h)); for (const p of g.photos || []) if (!have.has(p.h) && pics.has(p.h)) try { await ask(`/games/${L.id}/pics?documentId=${p.h}`, { body: { fields: fields(1, await seal(L, p.h, pics.get(p.h))) } }); } catch (e) { if (e.status !== 409 && e.status !== 403) throw e; if (!await getDoc(`/games/${L.id}/pics/${p.h}`, true)) throw e; } }
  async function getPhotos(L, list) { const out = []; for (const p of list || []) { if (!pics.has(p.h)) { const d = await getDoc(`/games/${L.id}/pics/${p.h}`); if (!d) continue; pics.set(p.h, await unseal(L, p.h, d.b)); } const { h, ...rest } = p; out.push({ ...rest, s: pics.get(h) }); } return out; }
  const got = (g, photos) => g.photos ? { ...g, photos: g.photos.filter(p => photos.some(q => q.t === p.t)) } : g;            // the base holds only the photos that really came
  /** Send what is new here. Gives the online game as it is afterwards. */
  async function push(first, stay) {
    const L = await lock();
    for (let go = 0; go < 5; go++) {
      const raw = await here(L), cloud = await online(L); if (!cloud && !first) throw Object.assign(new Error('gone'), { status: 404 });
      let base = stored('herp-sync-base'); const next = stored('herp-sync-next'); if (next && cloud?.by?.[S.dev] === next.id) base = next.g;          // the last save did arrive, only its answer was lost
      const mine = careful(raw, base), clash = [...(cloud?.clash || [])], found = [], g = cloud ? merge(base, mine, cloud.g, '', found) : raw; if (g.photos) g.photos = g.photos.slice(-MOST_PHOTOS);
      for (const c of found) { const old = clash.find(q => q.id === c.id && [q.a, q.b].includes(c.a) && [q.a, q.b].includes(c.b)); if (!old) clash.push({ ...c, t: Date.now() }); }
      const settle = n => { try { localStorage.setItem('herp-sync-base', JSON.stringify(mine)); } catch { localStorage.removeItem('herp-sync-base'); } localStorage.removeItem('herp-sync-next'); S.n = n; S.sent = Date.now(); S.err = ''; };
      if (cloud && same(g, cloud.g) && clash.length === (cloud.clash || []).length) { settle(cloud.n); return cloud; }
      await sendPhotos(L, g, cloud?.g || {}); const id = hex(crypto.getRandomValues(new Uint8Array(8)), 16), n = (cloud?.n || 0) + 1, name = `${ROOT}/games/${L.id}`, v = { v: 1, g, by: { ...cloud?.by, [S.dev]: id }, clash }, b = await seal(L, L.id, JSON.stringify(v));
      const writes = [{ update: { name, fields: fields(n, b) }, currentDocument: cloud ? { updateTime: cloud.at } : { exists: false } }];
      if (cloud) { const was = new Date(cloud.t), now = new Date(), d = Math.floor(cloud.t / 864e5), old = { fields: { ...fields(cloud.n, cloud.b), t: { integerValue: String(cloud.t) } } }; if (now - was > 36e5 || was.getUTCHours() !== now.getUTCHours()) writes.push({ update: { name: `${name}/old/h${was.getUTCHours()}`, ...old } }); if (d !== Math.floor(now / 864e5)) writes.push({ update: { name: `${name}/old/d${d % 30}`, ...old } }); }   // the last game of each hour for a day, and of each day for a month
      try { localStorage.setItem('herp-sync-next', JSON.stringify({ id, g: mine })); } catch { localStorage.removeItem('herp-sync-next'); }
      try { const r = await ask(':commit', { body: { writes }, stay }); settle(n); return { ...v, n, at: r.writeResults[0].updateTime, b, t: Date.now() }; } catch (e) { if (![400, 403, 409].includes(e.status) || go === 4) throw e; await new Promise(f => setTimeout(f, 200 + Math.random() * 600)); }      // another device was a moment quicker: look again
    }
  }
  /** Put the online game on this device, all of it or nothing. still(): may it still be written? */
  async function take(L, cloud, still = () => true) {
    const g = cloud.g, photos = await getPhotos(L, g.photos), d = {}; for (const k of KEYS) { const v = k === 'herp-photos' ? photos : g[short(k)]; if (v !== undefined && (k !== 'herp-photos' || g.photos)) d[k] = JSON.stringify(v); }
    if (!still()) return false; const old = {}; for (const k of [...Object.keys(d), 'herp-sync-base']) old[k] = localStorage.getItem(k);
    try { for (const k in d) if (old[k] !== d[k]) localStorage.setItem(k, d[k]); localStorage.setItem('herp-sync-base', JSON.stringify(got(g, photos))); for (const k in d) if (localStorage.getItem(k) !== d[k]) throw 0; S.n = cloud.n; return true; }
    catch { for (const k in old) localStorage.removeItem(k); for (const k in old) if (old[k] !== null) localStorage.setItem(k, old[k]); S.err = 'full'; return false; }
  }
  /** One thing at a time, in this page and in any other one open on this device. */
  const inTurn = f => { const run = () => navigator.locks ? navigator.locks.request('herp-sync', f) : f(); return S.work = (S.work || Promise.resolve()).then(run, run); };
  const failed = e => { S.err = e?.status === 404 ? 'gone' : e?.status === 'newer' ? 'newer' : e?.status === 429 ? 'busy' : 'offline'; };
  /** What a player would notice. The rest can wait for the next time the page opens. */
  const sorted = v => isMap(v) ? Object.keys(v).sort().map(k => [k, v[k]]) : v, named = v => sorted(v)?.map(([k, l]) => [k, l.map((n, i) => n && i + n).filter(Boolean)]).filter(q => q[1].length);
  const worth = g => JSON.stringify([named(g.names || {}), g.egg?.name, g.egg?.baby, g.photos?.map(p => p.t), sorted(g.log?.j), sorted(g.log?.r), sorted(g.hats?.got), g.steps?.n, g.vet?.r?.length, g.vet?.p?.length, g.baby?.p]);
  /** Before the game reads anything: bring in what happened on the other devices. Never holds the page up for long. */
  async function opening(most = 7000) {
    let late = false; const all = inTurn(async () => { const L = await lock(); let c = await push(false); if (late) return; if (c.clash?.length) { clearTimeout(cut); c = await choose(L, c); S.later = c.clash.length; } await take(L, c, () => !late); }).catch(failed);
    let cut; await Promise.race([all, new Promise(f => { cut = setTimeout(() => { late = true; f(); }, most); })]); clearTimeout(cut); if (late) S.news = 1; S.dirty = 0; watch();
  }
  /** Two names for one animal: ask. */
  async function choose(L, cloud) {
    const g = structuredClone(cloud.g); let clash = [...cloud.clash], did = 0;
    for (const c of cloud.clash) { const [k, key] = c.id.split(' '), pick = await question(k === 'egg' ? 'the baby tortoise' : `one ${KIND[key] || 'animal'}`, c.a, c.b); if (!pick) continue; rename(g, c.id, pick); clash = clash.filter(q => q !== c); did++; }
    if (!did) return cloud; const n = cloud.n + 1, id = hex(crypto.getRandomValues(new Uint8Array(8)), 16), v = { v: 1, g, by: { ...cloud.by, [S.dev]: id }, clash }, b = await seal(L, L.id, JSON.stringify(v));
    const r = await ask(':commit', { body: { writes: [{ update: { name: `${ROOT}/games/${L.id}`, fields: fields(n, b) }, currentDocument: { updateTime: cloud.at } }] } }); return { ...v, n, at: r.writeResults[0].updateTime, b, t: Date.now() };
  }
  function question(who, a, b) {
    return new Promise(done => {
      const v = document.createElement('div'), box = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'); v.id = 'twonames'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;background:rgba(10,22,16,.78);font:18px/1.45 system-ui,sans-serif'; box.style.cssText = 'max-width:420px;width:100%;box-sizing:border-box;padding:24px;border-radius:18px;background:#fbf6e6;color:#22372b;text-align:center'; h.style.cssText = 'margin:0 0 8px;font-size:24px'; p.style.cssText = 'margin:0 0 16px';
      h.textContent = 'Two names!'; p.textContent = `Two devices gave ${who} a different name. Ask a grown-up, then pick the one that stays.`; box.append(h, p);
      for (const [t, r, bg, fg] of [[a, a, '#1f5b41', '#fff'], [b, b, '#1f5b41', '#fff'], ['Decide later', '', 'transparent', '#22372b']]) { const q = document.createElement('button'); q.textContent = t; q.style.cssText = `display:block;width:100%;min-height:52px;margin:10px 0 0;border:2px solid #1f5b41;border-radius:12px;background:${bg};color:${fg};font:inherit;font-weight:600`; q.onclick = () => { v.remove(); done(r); }; box.append(q); }
      v.append(box); document.body.append(v); box.querySelector('button').focus();
    });
  }
  /** While the page is open: send changes, look for news, and let a newer game in at a quiet moment. */
  async function tick() {
    if (!S.code || H.SAVES.shut || document.hidden) return; const now = Date.now();
    if (S.dirty && now - S.dirty > SOON && now - S.last > APART) { S.last = now; const was = S.dirty; await inTurn(async () => { const c = await push(false); if (S.dirty === was) S.dirty = 0; await compare(c); }).catch(failed); return; }
    if (now - S.last > LOOK) { S.last = now; try { const d = await getDoc('/games/' + (await lock()).id, true); if (d && d.n > S.n) S.news = 1; if (d && S.err === 'offline') S.err = ''; } catch (e) { failed(e); } }
    if (S.news && !H.busy() && (now - S.touch > QUIET || S.back && S.touch < S.back)) { S.news = 0; await inTurn(async () => { const L = await lock(), c = await push(false); S.dirty = 0; if (await compare(c)) await bringIn(L, c); }).catch(e => { failed(e); S.news = 1; }); }
  }
  /** Is there anything online that this device does not show yet? */
  async function compare(c) { const g = await here(await lock()), yes = (c.clash?.length || 0) > S.later || worth(c.g) !== worth({ ...g, photos: g.photos || c.g.photos }); if (yes) S.news = 1; return yes; }
  async function bringIn(L, c) { const quiet = S.touch; if (sessionStorage.getItem('herp-sync-in') === String(c.n)) return; if (await take(L, c, () => !H.busy() && S.touch === quiet && !S.dirty)) { H.SAVES.shut = true; sessionStorage.setItem('herp-sync-in', c.n); location.reload(); } else S.news = 1; }
  function watch() {
    if (S.timer) return; S.timer = setInterval(tick, 2500); S.touch = Date.now(); for (const e of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(e, () => { S.touch = Date.now(); }, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.dirty && !H.SAVES.shut) { const was = S.dirty; inTurn(async () => { await push(false, true); if (S.dirty === was) S.dirty = 0; }).catch(failed); } } else { S.back = Date.now(); S.last = 0; } });
    addEventListener('online', () => { S.last = 0; });
  }
  const link = code => { localStorage.setItem('herp-sync', JSON.stringify({ code, dev: S.dev = hex(crypto.getRandomValues(new Uint8Array(6)), 12) })); S.code = code; S.lock = null; };
  function unlink() { for (const k of ['herp-sync', 'herp-sync-base', 'herp-sync-next']) localStorage.removeItem(k); clearInterval(S.timer); Object.assign(S, { code: '', lock: null, timer: 0, dirty: 0, news: 0, n: 0, err: '' }); }

  /* ── The page at the records computer ── */
  const WHY = { offline: 'No connection right now. It will catch up by itself.', busy: 'The free daily limit is used up. It goes on tomorrow.', gone: 'The online copy cannot be found.', newer: 'Another device has a newer game. Reload this page.', full: 'There is no room on this device for the newest game.' };
  /** T: { clear, line, pick, back, menu, live, compare } from the terminal. */
  async function page(T, news) {
    const { line, pick } = T; T.clear(); line('ONE GAME, EVERY DEVICE', 'hot'); line('For grown-ups', 'dim'); if (news) line(news, 'hot'); line(); const again = n => page(T, n), end = [['9', 'Back', T.back], ['0', 'Menu', T.menu]];
    if (!PROJECT) { line('This is not ready yet.'); line(); return pick(end); }
    if (!S.code) { line('Keeps a locked copy online and plays the same game on your other devices.'); line(); return pick([['1', 'Share the game on this device', () => begin(T)], ['2', 'I have a family code', () => enter(T)], ...end]); }
    line('Sharing is on.'); line(S.err ? WHY[S.err] : S.sent ? `Last in step ${H.stamp(S.sent)}` : 'Not sent yet.', S.err ? 'hot' : 'dim'); line();
    pick([['1', 'Show the family code', () => code(T)], ['2', 'Sync now', async () => { T.off(); line('One moment...', 'cur'); await inTurn(async () => { const c = await push(false); S.dirty = 0; await compare(c); }).catch(failed); if (T.live()) again(S.err ? '' : S.news ? 'In step. News from another device comes in when you leave the computer alone.' : 'In step.'); }], ['3', 'Older games online', () => older(T)], ['4', 'Stop sharing on this device', () => { T.clear(); line('STOP SHARING HERE?', 'hot'); line(); line('The game stays on this device and online. You need the family code to join again.'); line(); pick([['7', 'Yes, stop', () => { unlink(); again('Sharing is off on this device.'); }], ...end]); }], ...end]);
  }
  function code(T, news) { const { line, pick } = T; T.clear(); line('FAMILY CODE', 'hot'); if (news) line(news); line(); for (const h of [0, 12]) line(showCode(S.code.slice(h, h + 12)), 'hot'); line(); line('Type it once on each other device. Keep it safe: anyone who has it can open the game, and without it nobody can.', 'dim'); line(); pick([['1', 'Copy it', () => navigator.clipboard?.writeText(showCode(S.code)).then(() => code(T, 'Copied.'), () => code(T, 'Please write it down.'))], ['9', 'Back', () => page(T)], ['0', 'Menu', T.menu]]); }
  async function begin(T) {
    T.off(); T.line('Making the online copy...', 'cur'); try { S.last = Date.now(); await inTurn(async () => { link(newCode()); localStorage.removeItem('herp-sync-base'); localStorage.removeItem('herp-sync-next'); try { await push(true); } catch (e) { unlink(); throw e; } }); watch(); navigator.storage?.persist?.(); if (T.live()) code(T, 'Sharing is on. Write this down now.'); }
    catch { if (T.live()) page(T, 'That did not work. Check the connection. Nothing was changed.'); }
  }
  function enter(T, news) {
    const { line, pick } = T; T.clear(); line('FAMILY CODE', 'hot'); line(news || 'Type or paste the code from the other device.', news ? 'hot' : 'dim'); line(); const f = document.createElement('input'); Object.assign(f, { autocomplete: 'off', spellcheck: false, autocapitalize: 'characters', maxLength: 40 }); f.setAttribute('aria-label', 'Family code'); f.style.cssText = 'width:100%;box-sizing:border-box;min-height:48px;padding:8px 10px;background:#04140a;border:2px solid #2fae5b;border-radius:8px;color:#eaffb0;font:inherit;text-transform:uppercase'; T.tube.append(f); line();
    const go = async () => {
      const c = readCode(f.value); if (!c) return enter(T, 'That code is not right yet. Check each letter.'); T.off(); line('Looking...', 'cur');
      try {
        const L = await lockOf(c), cloud = await online(L); if (!T.live()) return; if (!cloud) return enter(T, 'No shared game has that code.'); const photos = await getPhotos(L, cloud.g.photos), d = {}; for (const k of KEYS) { const v = k === 'herp-photos' ? photos : cloud.g[short(k)]; if (v !== undefined) d[k] = JSON.stringify(v); }
        const now = H.gameNow(); for (const k of OWN) if (now[k] !== undefined) d[k] = now[k]; if (!T.live()) return;
        const joined = () => { link(c); localStorage.removeItem('herp-sync-next'); localStorage.setItem('herp-sync-base', JSON.stringify(got(cloud.g, photos))); navigator.storage?.persist?.(); }, h = H.holds(now); if (h.baby || h.names.length || h.recs.length || h.photos.length || h.saves) return T.compare({ d, t: cloud.t, done: joined }, 'Shared game');
        if (Object.keys(now).length) await H.keepCopy(now); if (!T.live()) return; if (!H.putGame(d)) return enter(T, 'There is no room for it on this device.'); joined(); line('JOINED. STARTING AGAIN...', 'hot'); setTimeout(() => location.reload(), 900);
      } catch { if (T.live()) enter(T, 'That did not work. Check the connection. Nothing was changed.'); }
    };
    f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); }; pick([['ENTER', 'when it is all there', go], ['', 'Back', () => page(T)]]); T.keys(k => { if (k === 'ENTER') go(); else if (k === 'ERASE') f.value = f.value.slice(0, -1); else if (k.length === 1) f.value += k; else if (!k) page(T); }); if (matchMedia('(hover: hover)').matches) f.focus();
  }
  async function older(T) {
    T.clear(); T.line('OLDER GAMES ONLINE', 'hot'); T.line('Looking...', 'cur'); try {
      const L = await lock(), now = new Date(), day = Math.floor(now / 864e5), hours = [1, 3, 6, 12, 23].map(h => 'h' + (now.getUTCHours() - h + 24) % 24), days = [1, 2, 3, 5, 7, 14, 21, 29].map(d => 'd' + (day - d) % 30), found = [];
      for (const s of [...hours, ...days]) { const o = await getDoc(`/games/${L.id}/old/${s}`); if (o && !found.some(q => q.t === o.t)) found.push(o); } if (!T.live()) return; found.sort((a, b) => b.t - a.t); T.clear(); T.line('OLDER GAMES ONLINE', 'hot'); T.line(found.length ? 'Bringing one back changes the game on every device.' : 'There are none yet.', 'dim'); T.line();
      T.pick([...found.slice(0, 8).map((o, i) => [String(i + 1), H.stamp(o.t), async () => { T.off(); T.line('One moment...', 'cur'); try { const c = await open(L, o), d = {}, photos = await getPhotos(L, c.g.photos), here = H.gameNow(); for (const k of KEYS) { const v = k === 'herp-photos' ? photos : c.g[short(k)]; if (v !== undefined) d[k] = JSON.stringify(v); } for (const k of OWN) if (here[k] !== undefined) d[k] = here[k]; if (T.live()) T.compare({ d, t: c.t }, 'Older game'); } catch { if (T.live()) page(T, 'That did not work. Nothing was changed.'); } }]), ['9', 'Back', () => page(T)], ['0', 'Menu', T.menu]]);
    } catch { if (T.live()) page(T, 'That did not work. Check the connection.'); }
  }
  return { opening, page, on: () => !!S.code, dirty: k => { if (S.code && !OWN.has(k)) S.dirty = Date.now(); }, S, tick };
}
