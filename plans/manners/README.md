# Manners: animals that mind her

Thread "Deepen the animals' personalities", for Plaulu's ask of 2026-12-31 03:37Z: animals "a) less repetitive, b) truly responsive in ways
that aren't computationally taxing, c) look even more friendly and expressive without being campy or personified". No props.

Made against main 9f7c473 (v=225 hotfix). Branch `claude/project-thread-fpcciy`, newest commit holds the patched index.html, amphibian-life.js (v=35) and amphibians.js (only the number of amphibian-life.js changed in it; it needs its own new number where it is named).

## To build
    python3 patch_hall.py DIR      # index.html (reads hall-manners.js beside it)
    python3 patch_frogs.py DIR     # amphibian-life.js: give it a new ?v= number where it is named
Every replacement is an exact string that must occur once. Nothing is saved, no key is added, no sound, no new shape, picture or draw call.

## What changes for her
Main hall, all window animals:
- Heads follow her. When she stops at a window the animal turns its head to the side she stands on, in steps that it holds (as reptiles do),
  only as far as there is room (the same room test as a tap move). It looks away now and then, and lets go when she has stood for a while.
  Shy kinds keep watching for longer, hunters lose interest sooner. Tongues flick more often and breath quickens a little while it minds her.
- A stop at the window gets an answer that fits the kind: a Gaboon viper or rattlesnake is likely to freeze, draw back or flatten, a cobra,
  mamba, Gila monster or tortoise to come and look. Small and quiet, no sound, no message.
- They get used to her: less wary each time she comes by on one visit, and for good with every feeding, drink and misting in the animal's
  records (read only). Many taps in a row make a shy one warier for a while.
- Left to themselves they do small things of their kind: taste the air, shift their coils, nose along the ground, yawn (bullsnake, Gila monster),
  dig, plod, graze, stretch the neck under the lamp, a slow breath. About once in 10 to 25 seconds for the animal she stands at, rarely for others in view,
  never two at once, never during a job, checkup, meal, night, goodnight or morning, and never for the silly animal of the day (it has its own).
- Taps: every move still gets its turn, but which comes next leans on how wary the animal is, and no move is ever quite the same size twice.
  Three one-sided moves use the other side when there is room.
- The baby tortoise keeps turning its head to her while she is near and it has nothing else to do. Its tricks and saves are untouched.
- Softshells: necks turn her way on the rocks and in the water, no further than they turned anyway.
Frog room: frogs' and toads' heads and eyes, and the heads of hellbenders and the siren, turn to her in steps and let go; the oftener she walks up
on one visit, the fewer hold still.

## Lasting checks (copy this folder to your own disk; needs /tmp/t/pkg/package = npm three@0.180.0)
    node hall-check.js DIR     # MANNERS PASS: 3 layouts, about 50 s each
    node frogs-check.js DIR    # FROGMANNERS PASS: about 2 minutes
DIR is the finished site folder (index.html and all modules). Please add both to pre.sh.
Also run here: tests/saved-game-check.js PASS (names and baby unchanged), rules/check.js against main.

## For other rooms
`HERP.MANNER.on = false` switches it all off (for tests). `HERP.wariness(a)`, `HERP.trustOf(key)`, `HERP.atEase(a)` are there to share.

## Smoother heads (2027-01-01)
Plaulu 2027-01-01: several animals moved worse than before Dec 31. rules/smooth found two in this code: softshell necks and first-room heads started every look at full speed.
- `patch_smooth.py DIR` (index.html only, made for main f822b15, v=258): `headTo()` moves a head like a spring that gathers speed and slows down, used for the first-room gaze, the softshell necks and the baby's head. A head that is turned when the animal slides off eases out instead of vanishing in one step. `amble()` (walk to the water dish) waits up to 6 s for a running move to end instead of cutting it off.
- Lasting checks in hall-check.js: 9 (no head starts or stops at full speed, also when a move begins while it is turned) and 10 (a walk to the water does not cut a move). Both fail on v=258 and pass with the patch.
- The frog room is unchanged. Not changed on purpose: tongues, blinks and breathing are a little quicker while an animal watches her, which rules/smooth lists as uFlick, uBlink, uLung.
- Receipt: 0101-114914-manners-smooth.json.
