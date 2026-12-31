/* ════════════════════════════════════════════════════════════════════
   WHAT THE SCAN WALL SAYS
   For every trouble that has a picture: what was wrong, and how the picture shows it. Each in
   two steps for a nine-year-old, and each step once more in a vet's words. Never a drug, never
   a dose. Every line was read against the picture the game makes, and against the sources below.
   A trouble without a note here still shows its picture; the wall then offers no explanation.

   SOURCES (the number after each note)
    1 Hernandez SM. Reptile radiology. CVC proceedings, dvm360, 2010. dvm360.com/view/reptile-radiology-proceedings
    2 Schmidt-Ukaj S et al. Diagnostic imaging of the respiratory tract of the reptile patient. Vet Clin North Am Exot Anim Pract 2021. doi:10.1016/j.cvex.2021.01.002
    3 Pees M et al. Computed tomography for the diagnosis and treatment monitoring of bacterial pneumonia in Indian pythons. Vet Rec 2008;163:152. doi:10.1136/vr.163.5.152
    4 Ciccarelli S et al. Diagnosis and treatment of pulmonary disease in sea turtles (Caretta caretta). Animals 2020. PMC7460024
    5 Banzato T et al. Ultrasonographic anatomy of the coelomic organs of boid snakes. Am J Vet Res 2012;73:634.
    6 Cojean O et al. Ultrasonographic anatomy of reproductive female leopard geckos. Vet Radiol Ultrasound 2018. PMID 29458234
    7 Point of care ultrasound in exotic animal emergency and critical care. 2023. PMID 37349183
    8 Diagnostic imaging. In: Exotic Animal Emergency and Critical Care Medicine, Wiley 2021, ch. 48. doi:10.1002/9781119149262.ch48
    9 Management of hydrocoelom in an axolotl. Vet Med Sci. PMC13045757; Tarigo J et al. Reluctant to dive: coelomic effusion in a frog. Vet Clin Pathol 2006;35:341.
   10 Nutritional problems in reptiles. WSAVA World Congress 2008 proceedings (VIN).
   11 Fleming GJ. Clinical technique: chelonian shell repair. J Exot Pet Med 2008. doi:10.1053/j.jepm.2008.08.001; Abou-Madi N et al. Diagnosis of skeletal injuries in chelonians using computed tomography. J Zoo Wildl Med 2004;35:226.
   12 Bone healing process of a multiple humeral fracture in a Caretta caretta. Animals 2023. PMC9913643
   13 Saint Louis Zoo animal pages (spider tortoise lays one egg; which snakes bear live young), as used on the approved ailments page.
   14 Electroretinography, ocular ultrasonography, and phacoemulsification of bilateral cataracts in two juvenile loggerhead sea turtles. Animals 2023. PMC10383404; Colitz CMH et al. Phacoemulsification in an adult Savannah monitor lizard. Vet Ophthalmol 2002;5:207. doi:10.1046/j.1463-5224.2002.00233.x
   15 Exotics advanced imaging. Royal Veterinary College, Clinical Connections. rvc.ac.uk/clinical-connections/exotics-advanced-imaging (an air-filled ear space filled with soft tissue on one side; shown there in a rabbit, the sign is the same)
   16 Radiographic diagnosis of metabolic bone disease in captive mountain chicken frogs. Zoo Biol. doi:10.1002/zoo.20322 (folding breaks in nearly all thigh and shin bones)
   17 Radiographs and CT of the Euphrates softshell turtle. Vet Res Forum 2016;7:117. PMC4959339 (toe bones, three claws, ribs that reach past the bony disc)
   18 Ultrasound of pregnancy in boas. Animals 2021;11:3069. PMC8614324
   Used for the bodies only: University of Illinois Wildlife Medical Clinic, Turtle radiography; Distler et al., growth of the tortoise shell, Salamandra 2015;
   19 Ultrasound of the eastern hellbender. J Zoo Wildl Med 2025 (blood of amphibians is as bright as the heart muscle; a thin dark rim of fluid around the heart)
   20 Digimorph, Pseudopus (Ophisaurus) apodus, CT of a whole animal: bony plates in the skin from head to tail
   ════════════════════════════════════════════════════════════════════ */
/** name: the trouble in the menu. one: what was wrong. two: how the picture shows it. Each [for her, in vet words]. nowhere: no one spot to ring. */
export const NOTES = {
  arm: { name: 'Broken arm bones', src: [1, 12],
    one: ['It limped on a front leg. Two thin bones in the lower arm were broken. A splint holds them still, so they can grow back together.', 'Closed fractures of the radius and ulna of one forelimb, held with a splint. Reptile bone heals slowly: weeks to months.'],
    two: ['Bones stop X-rays, so they look white. A whole bone is one smooth white stick. Here the stick has a dark gap, and its ends do not meet.', 'A fracture shows as a dark (radiolucent) line that interrupts the white cortex, with the bone ends shifted. The other foreleg is the normal one to compare with.'] },
  bloat: { name: 'Too much water inside', src: [9, 8],
    one: ['It was puffed up like a ball. Too much water had gathered inside its body. A salty bath and medicine helped the water leave again.', 'Fluid in the body cavity (hydrocoelom, a kind of edema). It is a sign and not one disease, so vets also look for the cause and check water and care.'],
    two: ['An ultrasound listens for echoes. Water sends no echo back, so water looks black. The big black pool around its insides is the extra water.', 'Free fluid is anechoic: a black area that outlines the organs. Ultrasound tells fluid apart from eggs, a full stomach or a lump.'] },
  crack: { name: 'A cracked shell', src: [11],
    one: ['It fell off a rock and cracked its shell. The crack went through the bone, but not into the body. It was cleaned, then patched.', 'A fresh shell fracture that does not reach the body cavity. Shell is living bone: it is cleaned, held together, and needs many months to heal.'],
    two: ['A CT takes pictures like slices of bread, all the way through. The shell is the bright white ring. In the right slice, the ring has a thin dark break.', 'CT shows the fracture line through the shell bone and how deep it goes, with nothing lying on top of it. For shells it shows more than a plain X-ray.'] },
  lung: { name: 'Water in the lung', src: [2, 3],
    one: ['It wheezed when it breathed. There was water in its long lung, like a bad cold. Warm mist, medicine and a warm bed helped.', 'Pneumonia with fluid in the lung. Snakes cannot cough fluid up well, so it pools. Treated with mist (nebulisation), medication and warmth.'],
    two: ['On an MRI, water shines bright and air is black. A healthy lung is full of air, so it is black. The bright patch inside the lung is the water.', 'On T2-weighted MRI fluid is bright (hyperintense) and air gives no signal. Bright material inside the normally black lung marks the fluid.'] },
  egg: { name: 'A stuck egg', src: [1, 8],
    one: ['She had laid her eggs, but she still pushed and turned. One last egg was stuck inside. Medicine and a warm bath helped it come out.', 'A retained egg after laying (dystocia, or egg binding). First treated with warmth, fluids and medication; an operation only if that fails.'],
    two: ['Follow the long backbone with all its ribs. Near the tail end lies one smooth oval shape. That is the egg.', 'Snake eggs have thin, leathery shells with little calcium. On a radiograph an egg is a soft oval shadow, not a bright ring like a tortoise egg.'] },
  bones: { name: 'Thin, soft bones', src: [1, 10, 16],
    one: ['It hopped less than before. Its leg bones were thin and soft. It needed more calcium, and a lamp with light like sunshine.', 'Nutritional metabolic bone disease: too little calcium, vitamin D3 or UVB light, so the body takes calcium out of its own bones.'],
    two: ['Strong bones look bright white, with a thick edge. These leg bones look gray and thin, almost like the muscle around them. One thigh bone has a little fold in it.', 'Radiographs show low bone density and thin cortices: bone looks nearly as faint as soft tissue. One thigh bone (femur) has a folding fracture, the usual sign of this in frogs.'] },
  toe: { name: 'A tiny break in a toe', src: [1, 12],
    one: ['It held up one toe and would not step on it. A tiny bone in that toe had a break. With rest, it healed all by itself.', 'A small, stable fracture of the long bone at the base of one toe (metatarsal). Rest is the whole treatment. A later X-ray checks that new bone has bridged the break.'],
    two: ['Look at the long toes of the back feet, one at a time. Each little bone should be a whole white stick. One has a dark line across it.', 'A thin dark line across one metatarsal, with the pieces still in line. On the follow-up film new bone (callus) crosses the line.'] },
  eggs: { name: 'Eggs in her pouch (not ill)', src: [8],
    one: ['She looked extra round, with bumps on her back. They were eggs! This frog carries her eggs in a pouch on her back. She was not ill at all.', 'Normal brooding in a marsupial frog (Gastrotheca): the eggs develop inside a pouch of skin on the back. No treatment, only quiet and moisture.'],
    two: ['On the ultrasound each egg is a small round ball. They sit in a row just under the skin of her back, not deep in her tummy.', 'Several round structures of equal size just under the skin of the back, outside the body cavity. Their place tells pouch eggs from eggs still in the ovary.'] },
  bones1: { name: 'First X-ray (not ill)', src: [1],
    one: ['The baby tortoise was not ill. It was old enough for its very first X-ray, to see how its bones grow.', 'A first (baseline) radiograph of a healthy young tortoise. It is kept to compare with later ones, for bone density and shell growth.'],
    two: ['Find the long line down the middle. That is the backbone. It is joined to the shell, so a tortoise can never crawl out of its shell.', 'The backbone and ribs are fused with the bony plates of the upper shell. In a young tortoise the plates are thin, and the gaps between them, crossed only by the ribs, are normal.'] },
  cold: { name: 'A wet lung', src: [2, 3],
    one: ['It breathed with a rattle, with its mouth open. Parts of its long lung were wet inside. Warm mist and medicine helped, for many weeks.', 'Pneumonia. Fluid pools in the one long lung because snakes cannot cough well. Treatment is long: medication, mist and a warmer home.'],
    two: ['On a CT, air is black. A healthy lung is a black tube with a thin wall. Wet spots look gray and fill part of the tube.', 'CT shows gray, soft-tissue areas and thicker walls inside the air-filled lung. For finding and following snake pneumonia it is better than radiographs.'] },
  jam: { name: 'A blocked tummy', src: [8],
    one: ['Its tummy was very full, and no droppings came. Old, dry droppings were stuck near the tail end. A warm bath and a drink got things moving.', 'Constipation (impaction of the last part of the gut), often from too little water, warmth or exercise. Treated with warm soaks and fluids.'],
    two: ['Near the tail, the X-ray shows a row of firm lumps. They are brighter than the soft tummy around them, and they sit right where the gut ends.', 'Dense, sharply edged material packed in the last part of the gut, more opaque than normal soft tissue.'] },
  babies: { name: 'Babies inside (not ill)', src: [7, 13, 18],
    one: ['She looked very round. Inside were babies! This kind of snake does not lay eggs. Her young are born alive. She was not ill at all.', 'Pregnancy in a live-bearing (viviparous) snake. The young grow inside the mother and are born alive.'],
    two: ['Each baby is curled up in its own little bubble. Look closely: something tiny flickers. That is a heart beating.', 'Ultrasound shows sacs with curled-up young and a beating heart. The heartbeat is how vets know the young are alive.'] },
  towel: { name: 'A swallowed towel', src: [8],
    one: ['It swallowed a small towel that smelled of food. The towel sat in its tummy and could not go on. It came out through the mouth while the snake slept.', 'A foreign body (cloth) in the stomach. Taken out with a tiny camera and long tongs under anaesthesia, so no operation was needed.'],
    two: ['Cloth is hard to see on an X-ray. Look for a folded shape with fine lines in it, where a smooth tummy should be.', 'Fabric barely stops X-rays. The clue is an odd, folded soft-tissue shape in the stomach, in a snake that ate something strange.'] },
  clutch: { name: 'Eggs inside (not ill)', src: [6, 1],
    one: ['She dug and dug, and looked wide. Inside was a row of eggs. Not ill at all! She needed a nest of damp sand.', 'A female carrying eggs (gravid) and looking for a place to lay. A proper nest lets her lay normally and prevents egg binding.'],
    two: ['On the ultrasound each egg is a neat oval with a bright edge. They lie one beside the next, like beads.', 'Oval structures of equal size with a bright shell line: eggs in the oviduct. Round ones without a shell line are follicles, still on the ovary.'] },
  snacks: { name: 'A few snacks too many', src: [5, 6, 7],
    one: ['It was heavier than last time. Inside were big, soft pads of fat. Smaller dinners and more moving about will fix that.', 'Overweight. Reptiles and amphibians store fat in fat bodies inside the body cavity, so vets weigh and scan to judge it.'],
    two: ['Fat looks bright and grainy on an ultrasound. The bright pads in its tummy are the fat bodies, and here they are very big.', 'The fat bodies are bright (echogenic) and finely grainy, brighter than the liver. Their size shows how well fed the animal is.'] },
  chest: { name: 'A wet lung', src: [2, 4],
    one: ['It breathed with a rattle. One lung was wet and gray inside. Warm mist, medicine and a warm home helped.', 'Pneumonia of one lung. Tortoises have no diaphragm and cannot cough, so fluid stays in the lung. Treated with medication, mist and warmth.'],
    two: ['A tortoise\u2019s lungs lie at the top, right under the shell. On a CT a healthy lung is black, like a sponge full of air. The sick one is gray.', 'The lungs lie under the upper shell. CT shows one lung with soft-tissue density in place of air. Comparing left and right makes it plain.'] },
  roe: { name: 'Eggs inside (not ill)', src: [8, 9],
    one: ['She looked very round. Inside were hundreds of tiny eggs. Not ill at all! She needs damp and quiet, and a shallow pool when she is ready.', 'A female frog full of eggs (ova). Normal. She is only watched to see that she lays them.'],
    two: ['The eggs look like a cloud of tiny grains, like sand in a bag. Water would look smooth and black instead.', 'Many small bright dots fill the body cavity. Free fluid would be evenly black. That difference tells eggs from bloat.'] },
  sore: { name: 'A sore toe', src: [1],
    one: ['It held up one foot. One toe was thick and sore, but every bone was whole. Gel and clean, cool water helped.', 'Swelling of the soft parts of one toe, with the bone unharmed. Treated on the skin, with very clean water and smooth rocks.'],
    two: ['The X-ray was taken to make sure no bone was hurt. The toe looks thick on the outside. The small white bones inside are all whole.', 'Thicker soft tissue around the toe, with smooth, whole bone edges: so no fracture and no bone infection.'] },
  nest: { name: 'Eggs inside (not ill)', src: [1],
    one: ['She dug holes and looked wide. A whole bunch of eggs was inside. Not ill at all! She needed loose, deep soil to dig in.', 'A female ready to lay. Without a good place to dig, reptiles may hold their eggs. So the help is the right nest.'],
    two: ['Count them! Each egg is a round shape with a thin bright edge. They fill the back half of her tummy.', 'Several round shapes of equal size with thin mineralised walls: a normal female with eggs. Vets check their number, size and shape.'] },
  tilt: { name: 'A heavy lung', src: [4, 2, 17],
    one: ['It swam with one side low. One lung was gray and heavy inside, so that side sank. Medicine, warmth and clean water helped.', 'Pneumonia of one lung. A turtle floats level with the air in its lungs, so a lung with fluid in it makes the turtle tilt.'],
    two: ['On the CT, air is black. One lung is black and full of air. The other is gray: it holds less air, so it floats less.', 'CT shows one lung with soft-tissue density and less air. Uneven air in the two lungs explains the crooked swimming.'] },
  oneegg: { name: 'An egg inside (not ill)', src: [1, 13],
    one: ['She dug, and ate less. Inside was one big egg. Not ill at all! Spider tortoises lay just one egg at a time.', 'A female with a single shelled egg, which is normal for this species. She needs a deep, warm nest to lay it in.'],
    two: ['A tortoise egg has a hard shell with lots of calcium. So on the X-ray it is a bright white ring, easy to spot right through her shell.', 'Tortoise eggs are well calcified: a thin, even, bright shell with a darker middle. Vets check the shape and the thickness of the shell.'] },
  pebble: { name: 'A swallowed pebble', src: [8],
    one: ['It swallowed a pebble with its food. The stone sat in its tummy. It came out through the mouth while the animal slept.', 'A foreign body (a stone swallowed with its prey) in the stomach. Taken out with a tiny camera and small tongs under anaesthesia.'],
    two: ['A stone is even harder than bone, so it stops X-rays best. It is the brightest, roundest spot in the whole picture.', 'A sharply edged, very dense (radiopaque) object in the stomach. Stones and metal show well on X-rays. Cloth and plastic do not.'] },
  't:break': { name: 'A broken back leg', src: [1, 12],
    one: ['{n} came in a crate, with a hurt back leg. The bone was broken, and the foot was too hurt to save. Tape held the leg still.', 'A fracture in a hind leg, with the foot lost. The leg was held still with tape. Bone heals slowly in turtles: many weeks to months.'],
    two: ['Compare the two back legs. On one side the white bone has a dark break, and the foot bones are missing.', 'Seen from above: a dark fracture line through the leg bone, and no foot bones on that side. The other hind leg is the normal one to compare with.'] },
  't:healing': { name: 'The leg is healing', src: [12],
    one: ['A new X-ray, days later. The bone was closing! New bone was growing across the break.', 'Follow-up radiograph: new bone (callus) bridges the fracture. Reptiles form a large callus that hardens slowly.'],
    two: ['Where the dark break was, there is now a soft gray cloud around the bone. That cloud is new bone.', 'The fracture line is fainter and wrapped in callus, which is less dense than old bone. The pieces are still in line.'] },
  't:short': { name: 'Healed, but too short', src: [11],
    one: ['The leg healed well. But it was too short to hold up the shell. So {n} got wheels!', 'A healed fracture with a shortened leg. A support under the lower shell (here: wheels) keeps the shell level and off the ground.'],
    two: ['A CT can show every bone as a shape to turn around. Look at the skeleton and compare the two back legs: one ends early.', 'CT with a 3D view of the bones lets a leg be measured exactly. Those measurements were needed to build the support.'] },
  't:well': { name: 'A healthy turtle', nowhere: true, src: [1],
    one: ['This is a healthy box turtle, to try the wall with. Help a patient in the clinic, and its pictures will be kept here.', 'A normal picture, kept for comparing.'],
    two: ['Bones are white because they stop X-rays. Air is dark. And look: the shell is made of bone too!', 'White (radiopaque) means dense, like bone. Dark (radiolucent) means air or soft parts.'] },
  'w:limp': { name: 'A swollen wrist', src: [1],
    one: ['The friendly giant tortoise limped. Its wrist was swollen, but nothing was broken. A cool wrap, rest and short walks helped.', 'Swelling of the soft parts at the wrist, with no fracture. Treated with rest and short, gentle walks.'],
    two: ['The bones are all whole and smooth. Around the wrist, the gray soft part is thicker than it should be.', 'Whole bone outlines and normal joint gaps, with thicker soft tissue around the joint.'] },
  'w:joint': { name: 'A swollen elbow', src: [1],
    one: ['A Komodo dragon had a sore, swollen elbow. Its bones were good. Medicine and a soft bed helped.', 'A swollen elbow with normal bone. Vets first rule out a fracture, a bone infection and gout, then treat the swelling.'],
    two: ['Look at the elbow. The bones are smooth and white. The swelling is the gray cushion around the joint.', 'Soft-tissue swelling around the joint. The bone shows no holes and no new growth, which speaks against bone infection or gout.'] },
  'w:knees': { name: 'Worn, stiff joints', src: [1],
    one: ['An old dragon walked stiffly. Its joints were worn and rough from many years of walking. Medicine and a warmer rock help it every day.', 'Worn joints (degenerative joint disease, arthritis) in an old animal. It cannot be cured, but pain relief, warmth and soft ground keep it comfortable.'],
    two: ['A young joint has smooth, round bone ends. Here the ends look rough, with little bumps of extra bone.', 'Uneven joint surfaces and small bony growths (osteophytes) at the edges of the joint.'] },
  'w:ball': { name: 'A swallowed ball', src: [8],
    one: ['The alligator had a tummy ache. It had swallowed a rubber ball! The ball came out while the alligator slept.', 'A foreign body in the stomach, taken out under anaesthesia. Alligators swallow things easily, so they only get toys too big to swallow.'],
    two: ['Backbone, ribs\u2026 and a perfect circle. Nothing inside an animal is that round. So it must be something it ate.', 'A round, sharply edged object in the stomach. Rubber is only a little denser than soft tissue, so it is the shape that gives it away.'] },
  'w:stones': { name: 'Stones in the tummy (not ill)', src: [8],
    one: ['The Chinese alligator had a big checkup. It has smooth stones in its tummy. They belong there! Alligators swallow them on purpose.', 'Gastroliths: stones that crocodilians swallow on purpose. A normal finding, written down so nobody takes it for a problem later.'],
    two: ['Stones are harder than bone, so they are the brightest things in the picture. They lie close together in the stomach.', 'Several smooth, very dense bodies in the stomach on CT. Smooth edges and the same number every year mark them as gastroliths.'] },
  'w:eggs': { name: 'Eggs inside (not ill)', src: [1],
    one: ['Gray\u2019s monitor dug a lot and looked rounder. Inside were nine eggs in a row. No illness! It got a hollow log to lay them in.', 'A female carrying eggs, with normal digging before laying. A fitting place to lay is all she needs.'],
    two: ['Lizard eggs have soft shells, like leather. So they look like a row of soft ovals, not like hard white rings.', 'Several oval shapes of equal size with very thin walls: a normal female lizard with eggs.'] },
  'w:lay': { name: 'Eggs inside (not ill)', src: [1, 20],
    one: ['The scheltopusik looked rounder and pushed under things. Inside were about eight eggs. No illness! It got a flat stone to hide under.', 'A female carrying eggs. This legless lizard guards her own clutch, so she is given a hiding place and left alone.'],
    two: ['It looks like a snake, but it is a lizard without legs. Its skin is full of tiny bony plates, like armor. The eggs show as two rows of soft ovals.', 'Several oval shapes of equal size with very thin walls, in the back part of the body cavity, seen through the bony plates of the skin (osteoderms): a normal female with eggs.']  },
  'w:ear': { name: 'Germs in one ear', src: [15, 8],
    one: ['The big alligator kept rolling its head in the water. One ear had germs in it. Medicine hidden in its meat cleared it up.', 'A middle ear infection on one side. Treated with a course of medication by mouth, and checked until the ear is clear again.'],
    two: ['Ears are full of air, and air looks dark. One ear is dark and clear. The other is gray inside: something fills it.', 'The air-filled middle ear is filled with soft-tissue grey on one side, while the other side stays dark. Comparing left with right is how it is found.'] },
  'w:eye': { name: 'A cloudy lens', src: [14],
    one: ['The small alligator bumped into rocks on one side. The lens in one eye had gone cloudy, like a foggy window. An eye doctor took it out while the alligator slept.', 'A cataract: the lens of one eye turned cloudy. A veterinary eye specialist removed it under anaesthesia, and eye drops followed for two weeks.'],
    two: ['A healthy lens is clear, so it hardly shows. The cloudy one shows as a bright little ball. The back of the eye looks fine.', 'The cloudy lens sends back echoes, while a healthy lens does not. The back of the eye is normal, which is why an operation could help.'] } };

/** What the vet wagon pictured for each giant: which body (giants-inside.js), and whether the plate lay under the animal. */
export const KINDS = { wagon: {
  limp: { scan: 'xray', body: (q, sick) => q.leg({ sore: sick ? 1 : 0 }) },
  joint: { scan: 'xray', body: (q, sick) => q.leg({ kind: 'komodo', sore: sick ? 1 : 0 }) },
  knees: { scan: 'xray', body: (q, sick) => q.leg({ kind: 'komodo', sore: sick ? 0.45 : 0, worn: sick ? 1 : 0 }) },
  ball: { scan: 'xray', up: true, body: (q, sick) => q.gator({ toy: sick ? 1 : 0 }) },
  stones: { scan: 'ct', flat: true, body: (q, sick) => q.gator({ L: 150, stones: sick ? 9 : 0, slim: 0.9 }) },
  ear: { scan: 'xray', up: true, say: 'Head picture', body: (q, sick) => q.gator({ ear: sick ? 1 : -1 }) },
  eye: { scan: 'echo', say: 'Eye ultrasound', body: (q, sick) => q.eye({ cloudy: sick ? 1 : 0 }) },
  eggs: { scan: 'xray', up: true, body: (q, sick) => q.lizard({ L: 150, eggs: sick ? 9 : 0 }) },
  lay: { scan: 'xray', up: true, body: (q, sick) => q.lizard({ L: 110, legs: 0, eggs: sick ? 8 : 0 }) } } };

/** The note for one visit, with the animal's name put in. A check-up some days later has words of its own. */
export function noteFor(e) {
  const n = NOTES[e.ail]; if (!n) return null; const who = e.name || 'The turtle', put = s => s.replace(/\{n\}/g, who);
  if (e.back) return { name: n.name, nowhere: true, src: n.src, one: ['This is the check-up picture, taken some days later. What was wrong is better now.', 'A follow-up picture. It is compared with the first one to see that the trouble is gone.'], two: ['Look for what the first picture showed. It is not there any more, or it has healed over.', 'Vets put the old and the new picture side by side. The same view, taken the same way, makes the change easy to see.'] };
  return { ...n, one: n.one.map(put), two: n.two.map(put) };
}
