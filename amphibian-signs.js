/* The signs of the amphibian room: name, home and habitat always show, and two facts take turns. In the dark the night facts come first.
   A tap opens the sign as a card, with three questions for a real keeper. What she has read is kept with everything else of this room (map f). */
const FACTS = {
  'am-ozark': { home: "Missouri and Arkansas", habitat: "Cool, clear, fast streams",
    day: [[1, "It is one of the biggest salamanders in North America."], [2, "Its wrinkly folds of skin help it breathe underwater."], [3, "It spends its whole life in the water."], [4, "Missouri is the only state with both kinds of hellbender."], [5, "The father guards the eggs under his rock until they hatch."], [6, "The Saint Louis Zoo was the first in the world to breed Ozark hellbenders."]],
    night: [[7, "By day it hides under a big flat rock. At night it comes out to hunt."], [8, "Crayfish are its favorite food."]], ask: [[1, "How do you clean a stream with a hellbender in it?"], [2, "Does your hellbender have a favorite rock?"]], askNight: [[3, "Have you ever watched a hellbender hunt in the dark?"]] },
  'am-eastern': { home: "Eastern and central United States", habitat: "Clean, spring-fed rivers",
    day: [[1, "Its funny nickname is “snot otter.”"], [2, "It walks along the bottom more than it swims."], [3, "Babies have gills on the outside. They lose them when they are about five inches long."], [4, "A grown one can be about two feet long."]],
    night: [[6, "It hunts at night and uses its sense of smell to find food."]], ask: [[1, "How can you tell the young hellbenders apart?"], [2, "How old are hellbenders when you let them go in a river?"]], askNight: [[3, "Are the young hellbenders busier after dark?"]] },
  'am-siren': { home: "Central and southern United States", habitat: "Ponds, swamps and ditches",
    day: [[1, "It looks like an eel, but it is a salamander."], [2, "It has two tiny front legs and no back legs at all."], [3, "It keeps its feathery gills its whole life."], [4, "If its pond dries up, it digs into the mud and wraps itself in a cocoon of slime."], [5, "It can make clicking sounds."], [6, "It sucks in its food like a vacuum cleaner."]],
    night: [[7, "By day it hides under water plants. At night it comes out to look for food."], [8, "It eats crayfish, snails, worms and water insects."]], ask: [[1, "How do you find the siren when it is hiding?"], [2, "Have you ever heard a siren click?"]], askNight: [[3, "What does the siren do first when the lights go out?"]] },
  'am-titicaca': { home: "Peru and Bolivia", habitat: "One big, cold, clear lake",
    day: [[1, "It lives its whole life underwater."], [2, "It breathes through its baggy, wrinkly skin."], [3, "It does push-ups to move fresh water over its skin."], [4, "It is one of the biggest water frogs in the world."], [5, "With its legs stretched out, it can be up to 20 inches long."], [6, "A mother can lay 500 eggs at a time."], [7, "It eats snails, fish, worms and insects."]],
    night: [], ask: [[1, "How cold do you keep the Titicaca frog’s water?"], [2, "Can you show me its push-ups?"], [3, "Does it ever come up out of the water?"]], askNight: [] },
  'am-chicken': { home: "Two Caribbean islands, Dominica and Montserrat", habitat: "Rainforest",
    day: [[1, "It is not a chicken at all. It is a giant frog!"], [2, "It can weigh about two pounds."], [3, "The mother makes a nest out of foam, down in a burrow."], [4, "The mother lays extra eggs just to feed her tadpoles."], [5, "Very few are left in the wild, so zoos are raising more."]],
    night: [[6, "Males call with a loud whoop."], [7, "It wakes up at dusk to hunt."], [8, "It even eats tarantulas!"]], ask: [[1, "How do you pick up a frog that big?"], [2, "How do you tell the two mountain chickens apart?"]], askNight: [[3, "Have you ever heard a mountain chicken whoop?"]] },
  'am-leaf': { home: "Costa Rica to Ecuador", habitat: "High in rainforest trees",
    day: [[1, "It can glide from tree to tree."], [2, "Its big webbed feet catch the air like parachutes."], [3, "It spends most of its life high in the trees."], [4, "Sticky pads on its toes help it climb."], [5, "Mothers lay their eggs above the water, and the tadpoles drop in."]],
    night: [[6, "It sleeps on a leaf all day and wakes up when it gets dark."]], ask: [[1, "Do the leaf frogs ever glide in here?"], [2, "How do you find a green frog on a green leaf?"]], askNight: [[3, "What do the leaf frogs do when they wake up?"]] },
  'am-kiki': { home: "Ecuador and Colombia", habitat: "Rainforest floor",
    day: [[1, "It is also called the “little devil” frog."], [2, "Its bright colors warn other animals to stay away."], [3, "Its poison comes from the food it eats in the wild."], [4, "The mother gives each tadpole its own tiny pool in a plant."], [5, "She comes back to feed her tadpoles with special eggs."]],
    night: [], ask: [[1, "Are poison dart frogs still poisonous at the zoo?"], [2, "How do you feed a frog that is so small?"], [3, "What sound does a Kiki frog make?"]], askNight: [] },
  'am-marsupial': { home: "Mountains of Ecuador", habitat: "Mountain forests and meadows",
    day: [[1, "The mother carries her eggs in a pouch on her back."], [3, "She lets her tadpoles out into still water."]],
    night: [], ask: [[1, "Where is the opening of the pouch?"], [2, "Have you ever seen tadpoles come out of the pouch?"], [3, "What do you feed the tadpoles?"]], askNight: [] },
  'am-stubfoot': { home: "Ecuador", habitat: "Rainforest streams",
    day: [[1, "Scientists thought it was gone forever. Then they found some alive!"], [2, "It is green with black spots."], [3, "Females are bigger than males."], [4, "It lives beside rainforest streams."]],
    night: [[5, "It is awake in the day and sleeps at night."]], ask: [[1, "How can you tell one stubfoot toad from another?"], [2, "How do you keep the stream so clean?"]], askNight: [[3, "Where do the stubfoot toads sleep?"]] },
  'am-crested': { home: "Puerto Rico", habitat: "Dry forests with rocky holes",
    day: [[1, "People thought it was gone forever. Then it was found again!"], [2, "It has golden eyes and very bumpy skin."], [3, "It can grow from an egg to a tiny toad in just 18 days."], [4, "Zoos have sent many thousands of tadpoles back to Puerto Rico."], [5, "It was the first amphibian that zoos teamed up to save with a special plan."], [6, "By day it hides in holes and cracks in the rock."]],
    night: [[7, "It comes out at night."]], ask: [[1, "How do you mail tadpoles to Puerto Rico?"], [2, "Which hiding place does the crested toad like best?"]], askNight: [[3, "When does the crested toad come out of its crack?"]] },
  'am-green': { home: "Europe", habitat: "Grasslands, forests and even towns",
    day: [[1, "A mother can lay up to 15,000 eggs in one season!"], [2, "It can change its shade, from lighter to darker."], [3, "A big one can be about four inches long."], [4, "It can live in dry places, and even near people in towns."]],
    night: [], ask: [[1, "Have you ever seen the green toad change its shade?"], [2, "What bug does the green toad like best?"]], askNight: [[3, "Does the green toad sing at night?"]] }
};
export function signs(k, K) {
  const { THREE, c, room, FL, SILL, ZC, A: SA, B: SB, X, ZN, spun, inward, night } = k, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { camera, player } = c, { ST } = K;
  const W = 1.26, H = 0.44, PX = 704, PY = 246, FT = 'Fredoka, "IBM Plex Sans", system-ui, sans-serif', list = [];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, mix = l => l.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  const idOf = (p, n) => `${p.id}-${String(n).padStart(2, '0')}`, fresh = (p, l) => { const a = l.filter(q => !ST.f[idOf(p, q[0])]); return [...mix(a), ...mix(l.filter(q => !a.includes(q)))]; };
  /** The two facts of this visit. She sees all of them before one comes round again. */
  function pair(s) {
    const { p, F } = s, all = [...F.day, ...F.night]; if (all.every(q => ST.f[idOf(p, q[0])])) for (const q of all) delete ST.f[idOf(p, q[0])];
    s.dark = night(); const l = s.dark ? [...fresh(p, F.night), ...fresh(p, F.day)] : fresh(p, F.day); s.now = l.slice(0, 2); s.stay = 0; s.old = false;
  }
  const lines = (g, t, w) => { const out = []; let l = ''; for (const q of t.split(' ')) { if (l && g.measureText(l + ' ' + q).width > w) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } return [...out, l]; };
  function draw(s) {
    const g = s.cv.getContext('2d'), fit = (t, f, b, x, y, w) => { do g.font = `${b} ${f}px ${FT}`; while (g.measureText(t).width > w && --f > 12); g.fillText(t, x, y); }; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#f6eed9'; g.fillRect(0, 0, PX, PY); g.fillStyle = '#22313b'; g.fillRect(6, 6, PX - 12, PY - 12); g.fillStyle = '#2f6a5b'; g.fillRect(6, 6, PX - 12, 84); g.fillStyle = '#8fc7b0'; g.fillRect(6, 90, PX - 12, 3);
    g.fillStyle = '#fff6df'; fit(s.p.name, 42, 600, 24, 36, PX - 48); g.fillStyle = '#d3ecdf'; fit(`${s.F.home}. ${s.F.habitat}.`, 22, 500, 24, 71, PX - 48);
    let f = 31, set; for (; ; f--) { g.font = `500 ${f}px ${FT}`; set = s.now.map(q => lines(g, q[1], PX - 78)); if (f < 18 || set.flat().length * f * 1.17 + f * 0.4 <= 138) break; }
    let y = 94 + (144 - set.flat().length * f * 1.17 - f * 0.4) / 2 + f * 0.58; for (const l of set) { g.fillStyle = s.dark ? '#ffe08a' : '#ffb27a'; g.beginPath(); g.arc(34, y - 1, f * 0.17, 0, 7); g.fill(); g.fillStyle = '#fdf6e6'; for (const t of l) { g.fillText(t, 52, y); y += f * 1.17; } y += f * 0.4; } s.map.needsUpdate = true;
  }
  const geo = new THREE.PlaneGeometry(W, H), foot = new THREE.MeshBasicMaterial({ color: '#8a6236', fog: false }), stands = [];
  for (const p of K.PLACES) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), F = FACTS[p.id]; let at, tilt, yaw; if (p.sea) { at = V(0, FL + 0.6, ZC + SB + 0.24); tilt = -0.72; yaw = 0; } else { const side = p.h.side, [nx, , nz] = inward[side]; at = side === 'n' ? V(p.h.at, 0, ZN + 0.3) : V(side === 'w' ? -X + 0.3 : X - 0.3, 0, p.h.at); at.y = FL + SILL - 0.115; at.x += nx * 0.02; at.z += nz * 0.02; tilt = -0.42; yaw = spun[side]; }
    M.compose(at, q.setFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')), V(1, 1, 1)); const cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const map = c.toTexture(cv, true, false), mat = new THREE.MeshBasicMaterial({ map, fog: false }), m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.matrix.copy(M); room.add(m); const s = { p, F, cv, map, mat, at, I: M.clone().invert(), yaw, m }; list.push(s); pair(s); draw(s);
    stands.push(new THREE.BoxGeometry(W + 0.02, H + 0.02, 0.022).translate(0, 0, -0.013).applyMatrix4(M)); if (p.sea) stands.push(new THREE.BoxGeometry(0.5, 0.2, 0.05).translate(0, -0.1, -0.06).applyMatrix4(M));
  }
  { const P = [], I = []; for (const g of stands) { const o = P.length / 3; P.push(...g.attributes.position.array); for (const i of g.index.array) I.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); room.add(new THREE.Mesh(g, foot)); }
  document.fonts?.load(`600 42px Fredoka`).finally(() => list.forEach(draw));
  function read(s) { let any = false; for (const q of s.now) if (!ST.f[idOf(s.p, q[0])]) { ST.f[idOf(s.p, q[0])] = 1; any = true; } s.old = true; if (any) K.keep(); }
  let gap = 0;
  /** Now and then: she reads by standing close, and finds new facts the next time she comes. One sign is drawn at a time. */
  function update(dt, day) {
    foot.color.setRGB(0.25 + 0.29 * day, 0.19 + 0.19 * day, 0.13 + 0.08 * day); let next = null, close = 1e9; gap -= dt;
    for (const s of list) { s.mat.color.setScalar(0.62 + 0.34 * day); const d = Math.hypot(s.at.x - player.x, s.at.z - player.z); if (d < 2.5 && Math.sin(player.yaw) * Math.sin(s.yaw) + Math.cos(player.yaw) * Math.cos(s.yaw) > 0.6) { if ((s.stay += dt) > 6 && !s.old) read(s); }
      const stale = s.dark !== night() && s.F.night.length || s.old && d > 4.5; if (stale && d < close) { close = d; next = s; } }
    if (next && gap < 0) { gap = 0.15; pair(next); draw(next); }
  }
  const css = document.createElement('style'); css.textContent = `.ams{font-family:Fredoka,"IBM Plex Sans",sans-serif;color:#26303a;text-align:left}.ams .where{margin:0 0 12px;color:#2f6a5b;font-size:18px;font-weight:500}.ams ul{margin:0;padding:0;list-style:none;display:grid;gap:11px}.ams li{padding:12px 16px;background:#fffdf3;border:1px solid #d9cba6;border-radius:14px;font-size:21px;line-height:1.32}.ams button{width:100%;margin-top:14px;min-height:52px;border-radius:26px;font:600 19px Fredoka,"IBM Plex Sans",sans-serif;background:#2f6a5b;color:#fff6df;border:0;cursor:pointer}.ams .q li{background:#eef6ff;border-color:#bcd3e6}`; document.head.append(css);
  function open(s) {
    const b = c.card(s.p.name, '', 'sign'), root = el('div', 'ams'), ul = el('ul'), ask = el('button', '', 'Questions for a zookeeper'); ask.type = 'button'; root.append(el('p', 'where', `${s.F.home}. ${s.F.habitat}.`), ul, ask); b.append(root); let asking = false;
    const show = () => { ul.className = asking ? 'q' : ''; ul.replaceChildren(...(asking ? [...(s.dark ? s.F.askNight : []), ...mix(s.F.ask), ...s.F.askNight].filter((q, i, l) => l.findIndex(r => r[0] === q[0]) === i).slice(0, 3) : s.now).map(q => el('li', '', q[1]))); ask.textContent = asking ? 'Back to the facts' : 'Questions for a zookeeper'; }; show(); ask.onclick = () => { asking = !asking; c.sound('click'); show(); }; read(s); c.did?.('sign ' + s.p.id);
  }
  const o = V(), d = V();
  function tap(r) {
    for (const s of list) { o.copy(r.origin).applyMatrix4(s.I); d.copy(r.direction).transformDirection(s.I); if (d.z > -0.02) continue; const t = -o.z / d.z; if (Math.abs(o.x + d.x * t) > W / 2 || Math.abs(o.y + d.y * t) > H / 2) continue;
      const near5 = camera.position.distanceTo(s.at) < 5.5; if (!near5 || camera.position.distanceTo(s.at) > 2.7) c.stroll({ x: s.at.x + Math.sin(s.yaw) * 1.15, z: s.at.z + Math.cos(s.yaw) * 1.15, yaw: s.yaw, pitch: -0.62 }, () => { if (near5) open(s); }); else open(s); return true; } return false;
  }
  /** One more sign, for a home that is not among the amphibians. */
  function more(p, F, at, tilt, yaw) {
    const M = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')), V(1, 1, 1)), cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const map = c.toTexture(cv, true, false), mat = new THREE.MeshBasicMaterial({ map, fog: false }), m = new THREE.Mesh(geo, mat), b = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, H + 0.02, 0.022).translate(0, 0, -0.013), foot); for (const q of [m, b]) { q.matrixAutoUpdate = false; q.matrix.copy(M); room.add(q); }
    const s = { p, F, cv, map, mat, at, I: M.clone().invert(), yaw, m }; list.push(s); pair(s); draw(s); document.fonts?.load(`600 42px Fredoka`).finally(() => draw(s));
  }
  return { update, tap, open, list, more };
}
