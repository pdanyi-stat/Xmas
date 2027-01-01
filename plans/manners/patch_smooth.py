#!/usr/bin/env python3
"""Heads that follow her gather speed and slow down, instead of starting at full speed (found by the smoothness comparison of 2027-01-01).
Usage: patch_smooth.py DIR  (index.html in place, nothing else). Exact strings, once each. The frog room is left as it is."""
import sys, io
d = sys.argv[1]
def patch(name, reps):
    f = d + '/' + name; s = io.open(f, encoding='utf-8').read()
    for a, b in reps:
        if s.count(a) != 1: sys.exit('patch_smooth: expected once, found %d in %s: %s' % (s.count(a), name, a[:70]))
        s = s.replace(a, b)
    io.open(f, 'w', encoding='utf-8').write(s)
SPRING = "/** Moves o.k towards a value the way a head moves: it gathers speed, and slows before it gets there. w is how brisk (about 5 / w seconds to arrive). */\nfunction headTo(o, to, w, dt) { o.v ||= 0; for (let n = Math.ceil(dt / 0.034), h = dt / n; n > 0; n--) { o.v += (w * w * (to - o.k) - 2 * w * o.v) * h; o.k += o.v * h; } if (o.k < 0 && to >= 0 && o.wide !== true) { o.k = 0; o.v = 0; } }\n"
patch('index.html', [
    ("G.k += ((busy ? 0 : G.to) - G.k) * (1 - Math.exp(-dt * (busy ? 6 : G.held ? 1.4 + 1.6 * own[0] : 1.1)));", "headTo(G, busy ? 0 : G.to, busy ? 7 : G.held ? 2.2 + 2.6 * own[0] : 1.8, dt);"),
    ("e.k += (e.to - e.k) * (1 - Math.exp(-dt * 2.5));", "headTo(e, e.to, 4, dt);"),
    ("const e = t.eye ||= { k: 0, to: 0, t: 0, heed: 0, met: false }", "const e = t.eye ||= { k: 0, to: 0, t: 0, heed: 0, met: false, wide: true }"),
    ("G.k += ((held ? G.to : 0) - G.k) * (1 - Math.exp(-dt * (held ? 3 : 6)));", "headTo(G, held ? G.to : 0, held ? 4.5 : 6, dt);"),
    ("u.uLung.value = awake * breathOf(a.lung) * loose; if (a.slid || a.baby) return;", "u.uLung.value = awake * breathOf(a.lung) * loose; if (a.slid && a.gaze) headTo(a.gaze, 0, 7, dt); if (a.slid || a.baby) return;"),
    ("if (a.gaze.k > 0.004 && (a.gaze.fit || a.fits.glance) && !a.slid) {", "if (a.gaze.k > 0.004 && (a.gaze.fit || a.fits.glance)) {"),
    ("const w = D.walk, a = D.a; if (!w) return; if (a.gone || !ANIMALS.includes(a)) { D.walk = null; return; }", "const w = D.walk, a = D.a; if (!w) return; if (a.gone || !ANIMALS.includes(a)) { D.walk = null; return; } if (!w.t && a.t < 4 && a.move !== 'amble' && (w.wait = (w.wait || 0) + dt) < 6) return;"),
    ("/** A softshell's eye for her:", SPRING + "/** A softshell's eye for her:"),
])
print('patch_smooth: ok (index.html only)')
