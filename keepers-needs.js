/* ════════════════════════════════════════════════════════════════════
   WHO NEEDS THE CLINIC
   Now and then one animal gets a little ill, all by itself. Nobody tells her: the checklist only
   says "Seems sleepy". A checkup finds it, and then that animal goes to the clinic. If nobody looks,
   the watch says after a while who needs the clinic. When it is well, the next one can fall ill
   on another day, and so on, for ever. In the clinic she can always ask for one more patient. One at a time, always mild, and it always gets better.
   Rows in the clinic's own list: "need boa 0 quiet", then "need boa 0 found" (by a checkup)
   or "need boa 0 told" (by the watch). "patient boa done" settles it.
   ════════════════════════════════════════════════════════════════════ */
import { HALL, WET, VISITOR, GIANTS, nextUp, turnOf, dueBack, giantNext } from './keepers-visits.js?v=10';
import { KIND, SIGN, ailFor, known, isHer } from './keepers-cases.js?v=5';
/** Where each one lives, what the exam light shows, and the news in plain words. */
export const SIGNS = {
  gila: ['south-4', 'Front leg: it is sore', n => `${n} limps on a front leg.`], frog: ['north-2', 'Tummy: puffed up', n => `${n} is puffed up like a ball.`], tortoise: ['west-1', 'Shell: a small crack', n => `${n} has a small crack in its shell.`],
  boa: ['east-1', 'Breathing: it wheezes', n => `${n} wheezes when it breathes.`], bull: ['south-1', 'Tummy: one firm bump', n => `${n} keeps pushing and turning.`],
  bender: ['am-eastern', 'Skin: it feels itchy', n => `${n} keeps rubbing its skin on the rocks.`], leaf: ['am-leaf', 'Tongue: misses food', n => `${n} aims at its food and misses.`], chicken: ['am-chicken', 'Legs: small, weak hops', n => `${n} hops less than before.`],
  toad: ['am-crested', 'Foot: holds up one toe', n => `${n} holds up one toe.`], pouch: ['am-marsupial', 'Back: soft little bumps', n => `${n} looks extra round.`] };
for (const id in KIND) SIGNS[id] ||= [KIND[id][0], 'Seems sleepy', n => `${n} seems sleepy.`];
/** The same for one trouble: [home, exam line, news]. */
export const signOf = o => SIGN[o.ail] && !(o.id === 'bender' && o.ail === 'fungus') ? [SIGNS[o.id][0], ...SIGN[o.ail]] : SIGNS[o.id];
const RANK = { quiet: 0, told: 1, found: 2 };
/** Everybody who is ill and not yet well again, the longest first: { id, i, key, t, state }. */
export function needs(rows) {
  const open = new Map(); for (const q of [...rows || []].sort((a, b) => a[0] - b[0])) { const [w, id, a, b, ail] = String(q?.[1] ?? '').split(' '); if (!SIGNS[id]) continue; if (w === 'patient' && a === 'done') open.delete(id); else if (w === 'need' && b in RANK) { const o = open.get(id); if (!o) open.set(id, { id, i: +a || 0, ail: known(id, ail), key: SIGNS[id][0], who: `${SIGNS[id][0]} ${+a || 0}`, t: q[0], state: b }); else if (RANK[b] > RANK[o.state]) o.state = b; } }
  return [...open.values()];
}
const dayOf = t => new Date(t).setHours(0, 0, 0, 0), WAIT = 600;      // seconds of play until the watch tells
export function illness({ c, on, trial, visiting, inWard }) {
  const from = Date.now(), S = { last: 0, play: 0, since: 0, who: '', t: 0, told: 0, sig: '', list: [] };
  /** On a trial link only what happened since the page opened counts. */
  const rows = () => { const l = c.clinicRows?.() || []; return trial ? l.filter(q => q[0] >= from) : l; };
  const all = () => { const l = rows(), sig = l.length + '|' + (l.at(-1)?.[0] || 0); if (sig !== S.sig) { S.sig = sig; S.list = needs(l); } return S.list; }, open = () => on() ? all()[0] || null : null, find = who => on() && all().find(q => q.who === who) || null;
  const note = (o, state) => { c.clinicNote?.(`need ${o.id} ${o.i} ${state} ${o.ail}`); c.list?.(); };
  const name = o => { const n = c.named?.({ k: o.key, i: o.i, c: '' }); return n || 'The ' + ({ leaf: 'leaf frog', toad: 'crested toad', pouch: 'marsupial frog' }[o.id] || KIND[o.id][1].replace(/^(Baby|Spider|Tomato|Eastern|Mountain|Bullsnake|King|Black|Blunt|Timber|Diamondback|Lesser|Stubfoot|Green|Pig|Softshell)/, q => q.toLowerCase())); }, news = o => signOf(o)[2](name(o));
  /** Somebody falls ill: in turns, never one that waits for its medicine. id: this very one. */
  function begin(id) { const l = rows(), who = id || nextUp(l, a => (a !== 'baby' || !!c.baby?.()) && (HALL.includes(a) || WET.includes(a) && !!c.amph?.()) && !c.unwell?.(`${SIGNS[a][0]} ${turnOf(l, a, VISITOR[a]?.[1] || 1)}`)), o = { id: who, i: turnOf(l, who, VISITOR[who]?.[1] || 1), ail: ailFor(l, who) }; if (who) note(o, 'quiet'); }
  /** A giant needs the vet: the watch says it, and the wagon waits in its hall. False while the watch is busy. */
  function giant(id) { if (!c.news?.(`${GIANTS[id][1]} The vet wagon waits in the Hall of Giants!`, 'needs', 9)) return false; c.clinicNote?.(`wagon ${id} call`); return true; }
  /** The watch says it. */
  function tell(o) { if (!c.news?.(`${news(o)} Time for the vet clinic!`, 'needs', 9)) return; S.told = Date.now(); note(o, 'told'); }
  function step(dt) {
    if (!on() || c.busy() || c.paused()) return; S.play += dt; if ((S.t -= dt) > 0) return; S.t = 1; const o = all()[0], now = Date.now(), today = dayOf(now);
    if (!o) {
      S.who = ''; if (visiting()) return; const l = rows().filter(q => /^(patient|need|wagon) /.test(q[1])), last = l.reduce((a, q) => Math.max(a, q[0]), 0), due = dueBack(l); if (last !== S.last) { if (S.last) S.play = 0; S.last = last; }
      if (due && dayOf(last) === today) { if (dayOf(S.told) !== today && S.play > WAIT && !inWard() && c.news?.(`${name({ ...due, key: SIGNS[due.id][0] })} is due back at the vet clinic${due.back === 'bath' ? ' for a bath' : ' for a check'}.`, 'needs', 8)) S.told = now; return; }
      if (trial ? !last : dayOf(last) !== today && S.play > 20) { const g = !trial && giantNext(l); if (g) giant(g); else begin(trial && !last ? trial.id : ''); } return; }
    if (S.who !== o.who) { S.who = o.who; S.since = S.play; } if (o.state !== 'quiet' || inWard() || visiting()) return;
    if (S.play - S.since > (trial?.wait || (dayOf(o.t) !== today ? 60 : WAIT))) tell(o);
  }
  return { S, step, rows, open, begin, giant, name, get live() { return on(); }, get all() { return on() ? all() : []; },
    /** What a checkup sees: null for one that is well, or { line, news }. */
    sign(who) { const o = find(who); return o && o.state !== 'found' ? { line: signOf(o)[1], news: `${news(o)} It goes to the vet clinic now!`.replace(/It goes/, isHer(o.ail) ? 'She goes' : 'It goes') } : null; },
    /** The checkup is done, and she found it. */
    found(who) { const o = find(who); if (o) note(o, 'found'); },
    /** For the checklist: since when it seems sleepy, or 0. */
    since(who) { const o = find(who); return o && o.state !== 'found' ? o.t : 0; }, ill: who => !!find(who),
    /** Was this the day it fell ill, and is it well again by now? */
    was: (who, t) => on() && !find(who) && rows().some(q => q[0] === t && /^need /.test(q[1]) && who === `${SIGNS[q[1].split(' ')[1]]?.[0]} ${q[1].split(' ')[2]}`) };
}
