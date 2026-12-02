# Changelog

## 1.59.7 — 2026-12-01
- **Derrape (lab): the finish, a show.** The standings follow the cars on the road with no delay; past the line the
  table grows into the middle of the screen with each car's time on the road and the clocks it took, as the result's
  «Llegada» does too; a ghost that finishes runs on and fades away moving instead of stopping on the line; the fans'
  banners with your name stand high over the barriers.

## 1.59.6 — 2026-12-01
- **Derrape (lab): the bend ahead in colour.** The pace note is the arrow alone, coloured by how sharp the bend is:
  lime easy, yellow medium, orange sharp, red a hairpin to brake for; no number to read.

## 1.59.5 — 2026-12-01
- Derrape (lab): the rivals are further apart, from the fastest to one slow enough to leave behind. The standings stay on screen the whole race and, past the finish, show every car's final time and its gap to the winner. When a clock was taken, the result adds up the run: the time on the road, the clocks and the final time, the one that goes on the ranking. The result's buttons stay on the first screen.

## 1.59.4 — 2026-12-01
- **Derrape (lab): the instructions show the thumb at work.** Under the three steps, the car drives and drifts on the
  week's stage while a 👆 presses (the circle shows and the car goes), slides to steer, dips into the red to brake and
  lifts on the straights (the circle goes and the car coasts).

## 1.59.3 — 2026-12-01
- **Derrape (lab): every choice above «Empezar».** «Circuito» or «Etapa» comes first, then whom you race and your car,
  and «🏁 Empezar» under them all; on a short phone the icon and the folded car shrink so «Empezar» still shows without scrolling.

## 1.59.2 — 2026-12-01
- Derrape (lab): the virtual rivals no longer race in a pack. Each one finishes about a second and a half from the next, so they are three cars to catch one by one.

## 1.59.1 — 2026-12-01
- Tooling: the push guard now stops a push when a new module is missing from the README's sealed facts, which turned `tests` red on one PR.

## 1.59.0 — 2026-12-01
- Derrape (lab), the rally turn: two of its three settings are now dirt roads, with wheel ruts, an earth bank and a tape instead of the kerb and the rail, and dust from the wheels; the plain keeps its paved road. Half the circuits run clockwise, and each has three or more of a hairpin to brake for, a chicane, a long sweeper, a narrow bridge, a ford that slows the car, or a ramp. A new choice under «Empezar»: «🚩 Etapa», a road from A to B raced once, as a trial.
- Derrape (lab): the crowd answers the driver. A drift in front of it makes it jump higher and throw more confetti; a hit on the barrier makes it duck and groan. On the last lap more people come, some hold flares in the car's colour and cowbells ring. Banners carry the player's flag and name, tents and vans stand along the straights, and each setting dresses its people its own way.
- Derrape (lab): the ghosts are a pale car of their own and no longer stand on the player's car at the start; the standings fold to the player's place and open when it changes; the camera stands further back, so more road shows; a line's banner hangs over the road instead of reading as a yellow stripe on it.

## 1.58.6 — 2026-12-01
- **Derrape (lab): the cover as every game's.** «🏁 Empezar», then «📖 Instrucciones» and «👤 Entrar» in one row; the
  ranking panel with «Siempre» and «Amigos», ten rows, the time in yellow and the gap to the first in grey, a tap on a
  name opening that player's sheet. The rivals are the ranking's three just above you, named alone under «Empezar»
  («Tus rivales: Daddy, Sergio y GP.»), and the choice reads «🏁 Los 3 de arriba» («Next 3 rivals», «Os 3 de cima»);
  the ranking's stand-ins race under their names.

## 1.58.5 — 2026-12-01
- Derrape (lab): in the pits, behind the crew, two fans of the driver, one blonde and one black-haired, in the team's colours, jump and cheer with pom-poms when the car comes in.

## 1.58.4 — 2026-12-01
- Derrape (lab): the cover shows the circuit's ranking, the first three with their medals and your own place under them; for now, while the boards fill, three stand-in drivers fill the top.

## 1.58.3 — 2026-12-01
- Derrape (lab): the classic «3, 2, 1, ¡A jugar!» is back before each run, over the road with the car in view, and the car can be driven once «¡A jugar!» has gone.

## 1.58.2 — 2026-12-01
- **The end-to-end tests have their own database** (D-631): every page they open talks to Firebase's emulator, with the branch's rules, instead of the production Realtime Database, whose download past 10 GB a month is billed and was mostly the tests' in November. Nothing changes for players.

## 1.58.1 — 2026-12-01
- Derrape (lab): a small standings table during the race, with every car's place and its gap to the leader, refreshed ten times a second; the rows slide when a car passes another.

## 1.58.0 — 2026-12-01
- Derrape (lab): fuller circuits, with bends both ways: 11 to 14 bends a lap, five or more to each side, laps of about 40 s. The turbo ring is now an arch over part of the road, with arrows pointing ahead: only a car that drives under it gets the turbo. A −1 s clock every 500 m (three or four a lap).

## 1.57.17 — 2026-12-01
- Derrape (lab): the pit crew looks more real (race boots, knee pads, sponsor patches, rounded helmets with a wraparound visor, and the lollipop board, two wheel guns and a fresh tyre in their hands), and so does the car (ten-spoke rims with the tyre maker's lettering, a sun strip, a roof scoop, bonnet vents and pins, a rear diffuser and red tow straps).

## 1.57.16 — 2026-12-01
- Derrape (lab): photographers in the crowd at the bends, with cameras and phones up to their faces, fire their flashes as the car comes, among the fans throwing streamers.

## 1.57.15 — 2026-12-01
- Derrape (lab), «🏁 3 rivales»: a real player's name over their car is smaller and fainter, so it does not distract; a virtual driver races as a plain ghost, with no name over it and no name of its own on the cover.

## 1.57.14 — 2026-12-01
- Derrape (lab), «🏁 3 rivales»: each rival's name shows over its car, see-through like its ghost, and a little larger; virtual drivers have names of their own (🤖 Nitro, Rayo, Cometa…) on the cover and on the road.

## 1.57.13 — 2026-12-01
- Derrape (lab), «🎨 Tu auto»: the turning car is larger and has room on every side, so its nose and tail no longer touch the edges.

## 1.57.12 — 2026-12-01
- Derrape (lab), **3 rivales**: on the cover you choose between racing your own record and racing three rivals.
  - **Who your rivals are:** the three times just above yours on the circuit, so the sixth races the fifth, the fourth and the third. Pass one and the next run brings the next ones.
  - **Near the top:** virtual drivers at your level fill the places that have no player above you; if you are first, all three are virtual.
  - **Realistic:** each virtual driver really drives the circuit, and none is faster than what the car can do. A time no person could drive is left out.
  - **On the cover:** below «Jugar» you see who your rivals are and your place on the circuit. During the race their names ride over their cars. The result says where you finished among them.
  - With a profile, your best time and its run go up to the circuit's board.

## 1.57.11 — 2026-12-01
- Derrape (lab), things on the road:
  - **Clocks to pick up:** two cyan clocks a lap take 1 second off your time, and a gold one at the exit of the hardest bend takes 3, right by the barrier.
  - **A turbo ring** on the longest straight: drive through it for a turbo.
  - **Turbo streak:** each turbo after another with no hit lasts longer, up to 60 % more; a hit ends it.
  - **Medals** at 25 % and 40 % behind the expert, who takes every clock.

## 1.57.10 — 2026-12-01
- Derrape (lab), «🎨 Tu auto»:
  - **Your name and flag, never typed:** the left door carries your profile's name with your country's flag; without a profile, the card links to make one.
  - **Painted on, not stuck on:** the name and the numbers on the doors and the roof are painted in white straight on the car's colour, with a dark shadow. The white plates and the roof's disc are gone, and the roof's stripes stop round the number.
  - **The pit crew wears your car's colour.**
  - **Your colour and number stay for the next visit**, so the car is ready each time.

## 1.57.9 — 2026-12-01
- **Labs: the game's name in the top bar, whole or only its emoji** (D-630, #2000): when the name does not fit, every game's chip shows its emoji (🏆) instead of a cut word like «La Co…». Behind the lab flag `chip-emoji`.

## 1.57.8 — 2026-12-01
- Derrape (lab), after a tester found the second lap dull, the hits soft and the control hard:
  - **Two laps** instead of three: a race of about a minute.
  - **Mistakes cost more:** a hit on the barrier slows the car further and holds the throttle longer. The car also straightens itself half as much, so where you place it counts: a thumb that never steers now laps more than twice as slow as the expert.
  - **The full drift pays most:** the purple turbo burns 2 s and pushes harder.
  - The medals follow: silver 12 % and bronze 20 % behind the expert's time (7 % and 14 % before). Records kept on a phone from the three-lap races are dropped.
  - **A second way to steer, to try:** the 🔧 panel's «Cómo giras» switches from sliding the finger to «Según dónde está el dedo», where the finger's place across the screen steers (the middle straight, near an edge full lock), shown by a bar above the finger.

## 1.57.7 — 2026-12-01
- The making-of page (/making-of/): the Traction note's written date (shown only if the live numbers can't load) says "yesterday" instead of a fixed day that went stale; the best day's phones show exact (172, not "150+").

## 1.57.6 — 2026-12-01
- Derrape (lab): «🎨 Tu auto» moves above «Jugar» on the cover. Closed, it is a single row: the car turning on a turntable, then its colour, number and name. Tap it to open: the car turning in 3D across the card, the car seen from above, the six colours, the number, and a name for the car's side. The name starts as your profile's and is painted in capitals; leave it empty for no name. With a name, the left door carries it and the right door the number; without one, both doors carry the number. The roof always carries the number. The cover's line is shorter so «Jugar» still fits on the smallest screens.

## 1.57.5 — 2026-12-01
- The making-of page (/making-of/): merged PRs, decisions and test files show their exact live count instead of rounding down to the hundred, so they visibly keep up; the written fallbacks are today's numbers.

## 1.57.4 — 2026-12-01
- **One two-tap button for every game.** Clear all, Give up and the paid hints, which arm on the first tap and act on the second within 3 seconds, now share one module (`confirm-tap.js`) in the 14 games that had their own copy. Nothing changes for players; a fix to that button now reaches every game, and `confirm-tap.test.mjs` stops a new hand-made copy (U-15, R-6).
- **La Copa's game clock in one place.** The clock that pauses while the page is hidden or a verdict is being read, and stops for good when the board ends (D-95, D-130, D-277), was written twice: once for the cup round and once for practice, the trial and One a Day. It is now `gameClock` in `cup/clock.js`, with its own tests.

## 1.57.3 — 2026-12-01
- The making-of page (/making-of/): Traction adds the most different phones on one day and the most played game with its emoji (both counted every day by the `traction` workflow), and a new section, The panel, shows the owner's dashboard (weekly business review, screens, feedback) with sample-data screenshots.

## 1.57.2 — 2026-12-01
- Derrape (lab): the circuits curve both ways. Every lap has three or more bends to each side and at least two «S»s, where a bend is answered by one the other way, so a drift has to change sides; before, almost every bend turned left. Medals move with them: silver 7 % and bronze 14 % behind the expert. The barrier now opens in front of the pits, so the car drives onto the apron and stops in its box. The pit crew wears full racing suits, gloves and helmets with visors.

## 1.57.1 — 2026-12-01
- Derrape (lab): a turbo fired from a drift is now a reward you see and feel: a ball of fire and a ring of sparks from the exhaust in the level's colour, the view kicked wider while the car leaps away from the camera, the screen's edges flaring, and «¡Turbo!», «¡Súper turbo!» or «¡Mega turbo!» popping over the car; the flame is longer each level, with sparks trailing it. The thumb's travel grows from 70 to 85 px, for finer steering at speed.

## 1.57.0 — 2026-12-01
- **Derrape (labs): a new car, flat out.** A finger on the screen accelerates, the car drifts by itself in the bends and fires a turbo out of them, and a barrier each side replaces the trees, the penalties and the reset: a mistake costs time, never the run. New circuits made for it.

## 1.56.16 — 2026-12-01
- **Gemelos (lab)**: a livelier board: numbers are dealt in, a merge bounces with sparks and its sum floating up, a progress bar fills, and the last number takes a bow before the result.

## 1.56.15 — 2026-12-01
- **Derrape (labs): the plan follows the owner's choice of a time trial with a ghost** (docs only).

## 1.56.14 — 2026-12-01
- **Derrape (labs): the owner's answers to the plan's decisions recorded** (docs only).

## 1.56.10 — 2026-12-01
- **🔥 Popular, this week**: the home page's order and its three 🔥 Popular games follow the games finished in the last four weeks.
