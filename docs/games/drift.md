# 🛞 Derrape (Drift), launched 2026-12-05

A one-player arcade time trial: a rally car raced against the clock and a ghost, two laps of a
circuit between barriers, on dirt or on tarmac as its setting has it, seen from behind; or, some weeks,
a special stage, a road from A to B raced once. One course a week for everyone, no choice (D-632). The player reads **Derrape** (es), **Drift** (en),
**Derrapagem** (pt); the id is `drift` (C-20, the owner, 2026-11-25).

This file describes **what is built**. The plan is [docs/rally/v2/](../rally/v2/README.md) (the
arcade turn, agreed on 2026-12-01), and [PROGRESS.md](../rally/PROGRESS.md) keeps where it stands
and every decision. **Phase V1 (flat out) is built**: the car, the controls, the barriers and the
circuits below. Until V1 the game was a rally car with a throttle and a brake on one circle, solid
trees, off-road, penalties, forks and gravel; the git history and the older plans
([redesign.md](../rally/redesign.md), [core.md](../rally/core.md)) have that game.

## Resumen

- **Where:** `/drift/`, launched by `flags/drift` (until then the page sends visitors home, and the home
  page hides it); `/labs/drift/` is a bridge. Id `drift` in the usage signal and in
  `localStorage` (`juegos-de-salon:drift:session`, the run; `juegos-de-salon:drift:tuning`, the lab's
  tuning panel; `juegos-de-salon:drift:ghost:<circuit>`, the record run; `juegos-de-salon:drift:livery`,
  the car's colour and number, kept so the car is ready on every visit; the name on its flank is the profile's;
  `juegos-de-salon:drift:orient`, upright or sideways, `orient.js`). Its facts are in `game.json`.
- **For whom:** one player, on a phone held upright or sideways (the player's choice), or a keyboard. In es, en and pt.
- **Hook:** `window.__drift` (`g`, the engine's state; `S`, the loop's; `input`, what the controls
  read; `tuning`; `scene`; `audio`; `autopilot(on)`, `pause()`, `unpause()`, `restart()`, `drive()` to
  finish the run at once).

## Launch (prepared in steps, 2026-12-04)

**Launched 2026-12-05** at 16:53 Pacific (00:53 UTC on 12-06) by `flags/drift`, its splash `derrape-ya` first until 2026-12-13 00:00 Pacific (the owner: «lanza todo inmediatamente con la copa y uno al día»), with La Copa and Uno al día.
1. **Done here:** Rankings' global table `drift` gets every clean run on the week's course (`result.js`
   `globalEntry`: the score 0 to 100 and the time scaled to an 80 s course, × 80 s / the course's gold; the
   owner, 2026-12-04), so the best carries from week to week; the privacy page's line (`game: 'drift'`),
   shown once the game is in the catalogue and not hidden.
2. **Done (2026-12-05):** out of the lab to `/drift/` (`/labs/drift/` a bridge, from `deLabs`), its catalogue
   entry (`lanza: 'drift'`, hidden until the flag; `nuevoDesde` 2026-12-05, the launch day), `SOLO_TABLES.drift`, the `FLAGS` row and its /labs/ card «Listo para lanzar» with 🚀, its link card,
   the splash `derrape-ya` pointing at `/drift/`. `launch-check.mjs drift --screens` green.
   **La Copa and Uno al día** (`copa: { pozo: 22 }`, `unoAlDia: { orden: 27, desde: '2026-12-06' }`, by date):
   `cup/games/drift/` frames this page full screen as `/drift/?cup=<the day's seed>` (`game.js` `CUP`): the day's
   course for everyone in it, drawn on the page from every course with that seed (`tracks.js` `randomCourse`), one
   race with no cover, no restart and no giving up inside (the cup's ‹ leaves), no rivals, no record kept and
   nothing sent to the boards; at the finish the page posts `{ done, ms, s, grid }` to the cup (`toCup`): the
   score 0 to 100 (`scoreOf`, as Rankings' table), the time as the tiebreak, the stretches' squares as its
   card. End to end: `tools/e2e/drift/cup.mjs`. Uno al día opens it on
   La Copa's generic page, `/cup/suelto/?drift&today` (`cupPage` in `games.js`): `/drift/?today` is only its cover (fixed on 2026-12-25, before
   its first day, 2027-01-10).
3. The splash and the hour. The splash is built, in the lab: campaign `derrape-ya`, a full-screen `look: 'launch'` sequence (D-637, `splash-launch.js`, clip `public/assets/splash/drift-launch-*.mp4` recorded by `marketing/splash/drift-clip.mjs`); players see nothing until Derrape launches.

## The week (from 2026-12-06)

A new course every Sunday at midnight Pacific (`WEEK_ZONE`, America/Los_Angeles; until then Monday at midnight in
Chile; the owner, 2026-12-05). The launch's week, Sunday 2026-12-06 to Saturday 12-12, races 🏁 Lomas Suaves (c07), the gentlest,
whole for everyone, though the lab raced it the week before (`tracks.js` `SUNDAY_WEEKS`, `courseFor`).

**One course a week, kept** (the owner, 2026-12-05, asked whether one every 3 days would be better): weekly while
the boards are thin (4 players on launch day), so each board fills and a player has days to learn a course; La Copa
and Uno al día already bring a random course each time. Revisit if a week's board fills in 2–3 days or players stop
coming back mid-week: the rhythm is one rule in `tracks.js` (`weekOf`).

## Reglas

- **Two laps in the shortest time** (three until a tester, 2026-12-01: «se torna un poco aburrido en la segunda vuelta»), against ghosts (the cover's choice, below). The time that counts is the race clock,
  the time from the start to the finish (`engine.js` `raceTime`; the clocks that took time off went on
  2026-12-02, for pads that push, the owner's choice). Medals by time: gold at the
  simulated expert's race of the circuit, silver 13 % and bronze 21 % behind it (25 and 40 % with the clocks, 12 and 20 % before them, 7 and 14 % before a hit and a loose hand began to cost more) (`pacer.js` `MEDALS`: where the
  simulated intermediate and novice finish on average; the expert takes every pad, the intermediate
  the short pads and the arch, the novice none).
- **Who the run races** (the cover's two choices, kept on this phone; the owner, 2026-12-01: «dos
  opciones de fantasmas»; until then the record, the intermediate or the expert): «👻 Mi récord», the
  record on this phone (the intermediate driver until there is one), or «🏁 vs. 3 mejores» («vs. top 3»; «Los 3 de arriba» until the owner, 2026-12-02, renamed it; the owner, 2026-12-01: «que se entienda que son los 3 que vienen
  arriba tuyo en el ranking»), the default: the three times just above the player's on the circuit's board, the
  ranking's stand-ins among them (each races its virtual driver's run under its ranking name) (`rivals.js`, `board.js`). Sixth, the
  run races the fifth, the fourth and the third; second or third, the ones above and virtual drivers
  just above the player's time; first, or with nobody on the board, virtual drivers only (each 2 % of the race from the others, `SPREAD`, about 1.4 s: the owner, 2026-12-01, «están un poco juntos y eso no da tanto realismo»; the three nearest finished within a second of each other); no time yet,
  the three slowest. Faster than every row and the whole ladder (the owner, 2026-12-02: «si … soy el
  mejor, agrega 3 IAs realistas con tiempos aleatorios, que corran mejor que yo»): three virtual rivals
  beyond the ladder, the ace's race driven sooner (`ghost.js` `hastened`), the first 0.5–1.5 % of the race
  ahead of the player at random (`BEYOND`), each next one 1–2 % more (`SPREAD_BEYOND`), none slower; a
  place left beside rivals above is filled the same way. A **virtual driver** is a simulated driver (`pacer.js` `levelAt`, a skill between
  the novice's and the ace's) racing the circuit through the real engine on the phone: 22 of them,
  from the novice's time to the ace's, no step between two over 12 %. **Realistic** (the owner: «todo
  usuario tiene que ser realista»): no virtual driver beats the ace by more than a few tenths (2.5 % at most since the hairpins; `ACE`, the quickest hands a person
  brings, 0 to 5 % faster than the expert: the car's ceiling); a real run counts only if the car could
  have driven it (`realistic`: its circuit, every lap, never over `TOP_SPEED` (a pad's 64 m/s and a tenth, 70) over half a second and no jump over twice that between two samples, so a phone's late frame is not taken for a cheat (2026-12-07: 80 between two samples dropped Tomas and Sebastian), its clock
  matching its samples, no time taken off it (ghost v4), and no faster than 0.97 × the ace's time),
  and one that fails is dropped for the next. Right under the choice (the owner, 2026-12-02: «pon este
  label debajo del selector de tipo de oponente») the cover names them, their names alone, the very
  three the ranking shows above the player («Tus rivales: Daddy, Sergio y GP.»; the owner, 2026-12-01,
  «simplemente pon los nombres de los rivales»), and a virtual fill in words, counted, after the names
  (`rivals.js` `rivalsWords`, `Intl.ListFormat`; the owner, 2026-12-02: «Tus rivales: Daddy + dos
  computadores con niveles distintos» or «Daddy, Juanjo y un computador»): «Tus rivales: Daddy y dos
  computadores con niveles distintos.»; no 🤖 and no line explaining it any more. With «👻 Mi récord» picked, the same line says what it races (the owner, 2026-12-02): «Compites contra tu mejor marca: 1:23.3» (the record on this phone, its time as the ranking writes it; since 2026-12-09 the better of it and the player's time on the week's board, so a run driven on another phone counts: the owner), or «Aún no tienes marca aquí: compites contra un piloto intermedio.» Above the choice,
  **the week's course** (`#week`; the owner, 2026-12-02: «Esta semana: Mercer Island»): its shape drawn
  small in yellow with a white dot at the start (`minimap.js` `outline`) and «Esta semana: Lomas Suaves»; under it a pill «Nuevo circuito en X días» ("mañana" on the last day until 2026-12-12; since then, under 24 hours, hours: «en 12 horas», «en 1 hora», counting down live from `msToNextCourse` in `tracks.js`; the owner, 2026-12-12: «cuando quedan menos de 24 horas … cambia de un día a el número de horas faltantes»);
  each course has a place name, the same in the three languages (`tracks.js` `COURSE_NAMES`, `courseName`:
  c01 Los Prados, c02 Bosque Alto, c03 Llano Rojo, c04 Valle Verde, ss01 Cuesta del Viento, c05 Pinar
  Hondo, c06 Pampa Seca, c07 Lomas Suaves, c08 Quebrada Oscura, ss02 Paso del Bosque, c09 Llanura del
  Sol, c10 Campo Abierto, c11 Los Coigües, c12 Pampa del Ocaso, ss03 Ruta del Ocaso, mercer Isla
  Mercenario). On a short phone (620 px high or less) the 🏁 over the title steps aside while the week's line
  shows, so «Empezar» stays above the fold. Under «Empezar», **the course's ranking** (`cover-board.js`, the owner, 2026-12-01, «según el canon
  de portada», as every cover's `bloqueRanking`): «Ranking de Derrape», the tabs «Siempre» (the course's board of all time, first and on: the owner, 2026-12-02, «por alguna razón eliminaste el ranking global de Derrape, que es para todos los tiempos. Agreguémoslo como primer tab. El ranking de la semana queda como segundo y el de amigos tercero»), «Semana» (the week's board) and «Amigos»
  (the friends' real times of the week and the player's), ten rows (🥇🥈🥉 or the place, the flag and the name, a tap
  opening the player's sheet under `ranking-peek`, the time to the hundredth in yellow and the gap to the first
  in grey) and, after «⋯», the player's own row with its place. For now (TEMPORARY, while
  the boards are nearly empty: the owner, «usa data temporal de ranking de otros juegos para simular los
  top-3 contendores») three stand-ins stand among the real times: the ladder's fastest, third and sixth
  virtual times under made-up names no player has (`cover-board.js` `STAND_NAMES`; the owner, 2026-12-04: «usemos nombres de usuarios que hoy no existen para que no se confundan con los reales»; until then borrowed from the all-round ranking), fixed per circuit. They are worked out on the phone and never written to the board, so at the launch removing `standIns` takes every made-up time away and the testers' real times stay. Up to three ghosts race. A real player's name floats
  over their car, small and see-through like the ghost (`ghost-label.js` `SEE_THROUGH` 0.5; the owner,
  2026-12-01: «el nombre debe aparecer arriba para incentivar al usuario a alcanzarlos … que no se vea
  tanto para que no distraiga al jugador. Solo que lo pueda leer»); a virtual driver races as a plain
  ghost with nothing over it («no agregues un icono de computador ni un nombre de computador arriba»); the HUD's gap is to the one just ahead (ahead of all, the nearest behind); the result says
  the place among them («🏁 Contra tus rivales llegaste 2.º de 4.») and, once the board took the time,
  its place there. No rival found (offline, or the ladder not raced): the run races the record.
  **The leader** (nobody above on the board, signed in; the owner, 2026-12-15: «un jugador que va primero debe
  competir contra los tres tiempos más cercanos al As y los fantasmas que tengan mejor tiempo que él»;
  `rivals.js` `leader`, `NEAR_ACE`): the medals faster than the player's time race as ghosts (`kind: 'medal'`,
  named «🥇 Oro» etc., at the medal's time on the nearest ladder driver's run, `hastened`), the nearest three;
  past the ace too, three virtual drivers at the ace's time −0.8 %, 0 and +0.8 %. The cover's line says
  «el fantasma Oro» / «tres pilotos cerca del As» (`vsMedal`, `vsMedals`, `vsNearAce`).
- **A run's samples, packed** (ghost.js `pack` / `unpack`, the review of 2026-12-07): on the board (rivals.js `encode`, field `d`)
  and on the phone (`keep`), each channel in whole tenths (the heading in hundredths, as it is recorded), the change of its
  change from sample to sample, zigzagged into URL-safe characters of 5 bits: about 5 KB a run instead of 29 KB of JSON,
  lossless (all 55 runs on the board came back identical), so no ghost version was raised and a run kept as `s` still reads.
- **Closed weeks pruned** (D-638, `tools/firebase/drift-prune.mjs`, the Drift prune workflow every Monday): a week board
  closed more than a week ago keeps only its champion's run (the one `champions.js` still reads); a board no phone reads
  loses all its runs. The times and the board of all time stay; the deleted runs are backed up as the run's artifact (90 days).
- **The board** (`board.js`, Firebase `driftTimes`, `driftGhosts`; firebase/README.md): a player with a
  profile keeps their best time on each circuit and the run that made it, written at the finish if
  better than the one kept, and from the cover when this phone's record beats it (one made before the
  profile). A run's size goes with its time (the rules: half a character a ms, plus 2,000; a fixed 60,000 kept every race over about 185 s off the board, 2026-12-07).
  A rival's run is downloaded once and kept on the phone while the board's time is the same (`ghostOf(…, t)`,
  `juegos-de-salon:drift:rivals`, the last 6, about 35 KB each, about 6 KB once packed), and a retry on the cover never reads one twice:
  a repeat visit downloaded 207 KB of runs out of 217 (the review of 2026-12-07). Each time keeps the car it was driven in (`c`, `p`, `num`: colour, design and number, `board.js` `carOf`;
  the owner, 2026-12-07, «empieza a registrar los números para el futuro»; times kept before have none).
  **On for all since 2026-12-09 (flag `drift-board-cars`, 2026-12-07):** the cover's ranking shows each time's car left of it, seen
  from above in its colour and design and with no number for now («el auto desde arriba sin números por ahora»,
  out of three variants in an artifact; `board-car.js`); a time kept before, or a stand-in's, in its ghost's
  colour (its name's), plain. Each row is one line while every name fits whole beside the car, the time and the gap; when one would be cut,
  `fitBoard` (game.js) stacks the rows, the gap under the time (`dr-board--stack`), and measures again when the board's width changes (the owner, 2026-12-09: a 393 px iPhone showed «P…», and stacking on every phone made a 412 px Pixel's rows too tall). `tools/e2e/drift/game.mjs` checks 320, 412 (one line) and 393 with a long name (stacked) (held *lab* in `flags-held.json`). The record goes up by itself once there is one (2026-12-04: testers raced without one and nobody knew). **Launched 2026-12-07, after two players raced eight times with no profile:** with no profile the result shows C-19's big «🏅 Crear perfil y subir mi tiempo» in `#save-slot`, above the actions; a tap opens the sign-in form, and once signed in the run waiting in `G.pending` goes to Rankings (`J.anotar`) and the course's board, and the button fades after 2.5 s. `tools/e2e/profile/save-button.mjs` covers it. A tuned car (🔧) or a resumed run is never written. **Each board is the week's** (the owner, 2026-12-02: «Agrega ranking semanal. Una pista nueva
  vendrá cada semana»): keyed `<id><era><week>-<length>` (`rivals.js` `boardKey`, `ERA`, `tracks.js`
  `weekOf`), for example `c07b2970-1680`, so a course that comes back in another week starts a new board
  (the Firebase rules' `^[a-z0-9]{1,12}-[0-9]{2,5}$` holds it, four digits of week until 2161). The
  era letter went to `b` with the pads (2026-12-02), so every board, and the record on each phone
  (ghost v4), started from zero: a time with clocks off it does not race one without. A run on this
  phone carries its week (`wk`); a record from another week neither goes up to the week's board nor counts
  among the rivals (`thisWeek`). An hourly check (`tools/firebase/drift-week-check.mjs`, in the heartbeat) keeps an issue open if a week's board ever holds a row written in another week (four Saturday runs were found in Sunday's board, 2026-12-07, and removed by hand). **And each course has its board of all time** (the owner, 2026-12-02), keyed
  without the week (`everKey`, `c07b-1680`, the key every board had before the week's): a run goes on
  both, each keeping the player's best (`submit` → `{ week, ever }`), and a record on this phone from
  another week goes up to that one alone. «Siempre» shows it joined with the week's times (a time driven
  on 2026-12-02, before both were kept, is only on the week's). The rivals are still the week's. **Before the launch**: the privacy page must say a Derrape player's time and run are kept
  with their name (D-617 keeps the lab out of it until then).
- **What lies on the road** (`pickups.js`; the owner, 2026-12-01: «objetos en el camino que permitan
  hacer una aceleración o bien ganar tiempo»; 2026-12-02: pushes of speed, never time off): **boost
  pads**, the same places every lap and for everyone, worked out from the circuit's shape. A pad fires
  the turbo (`padTurbo`): a **short** one 0.7 s, a **long** one and the **arch** 1.5 s. Where (the
  owner: «un empujón que da hacia una curva y que genera un choque no sirve de nada… Debemos ser
  cuidadosos con la posición»): only where the road ahead stays nearly straight (|k| under 1/200, a
  bend the boosted car takes flat) for the push at 56 m/s, 40 m to brake and the pad's length (`need`:
  83 m short, 132 m long and arch), 20 m into its straight; nothing within 15 m of a line, 45 m before a
  ramp, 120 m after a ramp or a crest (the car may be in the air, and a car in the air takes nothing),
  in a ford, by a bridge or on whoops; pads 40 m apart at least. Short pads 3.5 m off the centre, one
  side then the other, one per 600 m or so where they fit; at most one long pad (on the centre line)
  and one arch (over 5.2 m of the road's 12, its middle 3 m off the centre on the inside of the bend
  ahead: «debe cubrir parte de la pista, no completamente», high enough that the camera passes under
  it). A short circuit may have a single pad: a pad where it would push into a bend is worse than none.
  **Since the review of 2026-12-04** (the owner: «haz todo directamente en Derrape en Labs»; the pads paid the
  expert nothing, pushed into the first bend's brake and sat away from the line): a pad **adds** its seconds to
  the turbo that burns, up to `PAD_CAP` 3 s, and is a link of the streak (`padTurbo`). **Exit pads** come first
  after the arch and the long pad: a short pad 15 m past each bend tighter than 45 m (`exits`, slowest first), on
  its outside where a clean exit runs, pushing `EXIT_BOOST` 1 s (worth 2 to 3 times a straight's pad); its room is
  measured to the next bend the pushed car cannot take flat (`roomAhead`, |k| over 1/120) from 42 m/s. A pad before
  a hairpin (under 45 m) needs 10 m more. Short pads on straights go on the outside of the bend ahead, no longer
  one side then the other, two a lap at least where they fit. The arch prefers the longest straight that does
  not hold the start line, and the relief keeps that straight's first 170 m free of jumps (`padRun`) unless the
  lap would be left with fewer jumps than its setting asks. Only the expert goes for the exit pads (`grab: 'exit'`,
  pacer.js). Boards went to era `c` and ghosts to v 5: a time from before is not comparable. The pars and the
  medals were raced again (`drift-tracks.mjs --par`, new, rewrites only the pars; `drift-medals.mjs`).
  **Stronger, and room for them** (the owner, 2026-12-05: «más placas … placas más fuertes»; «una carrera promedio
  dure entre 1.5 y 2 minutos»): a pad has its own push (`g.pad`, `padTop` 1.45 × top, `padAccel` 45), stronger than a
  drift's turbo; short 1 s, exit 1.5 s, long and arch 2 s; an exit pad after every bend under 60 m (`SLOW`), up to
  70 m past it where a line or a bridge leaves room, its room reckoned from the exit's speed (`exitPace`). The
  circuits were drawn again: laps of 1 500 to 2 150 m (the autopilot's race 78 to 104 s; an average player's 1.5 to
  2 minutes), the straight after a bend under 50 m 110 m at least, 3 pads a lap at least, every circuit inside its
  profile (the generator now rejects what profiles.test.mjs would); the special stages 4 150 to 4 550 m. Boards to
  era `d`, ghosts v 6. Measured (the expert taking every pad against none): about 1.3 s a race on the circuits, up
  to 2.9 s; 3 to 4 pads a lap.
  **Their look** (the owner's pick, 2026-12-02: «Dark pad, glowing chevrons… animated, the chevrons
  move in the direction of the arrows»): a dark pad with a coloured edge, its chevrons sliding up the
  road (`padLook`, 0.9 s a step): cyan on a short one, cyan to violet to magenta on a long one; the
  arch's pad the same under its banner. Still with reduced motion. Taken by driving over it (1.9 m
  either side; under the arch, 2.6 m), once a lap, on the ground: it pops «⚡ ¡Turbo!», «⚡ ¡Súper
  turbo!» or «¡Arco turbo!» and the phone buzzes. The simulated expert, who takes every pad, never
  meets the barrier in a push and its margin (`pickups.test.mjs`).
- **The controls: one thumb** (decision 24; `input.js`). The first finger down, anywhere, is the
  thumb: while it is down the car is on full throttle. Slid sideways it steers, analogue, through a
  curve (`steerOf`: half the travel turns under a third); slid down it brakes (from 30 % of the travel,
  full at 75 %); up does nothing; lifted, the car coasts. The travel is 85 px (`reach`, the 🔧 panel
  sets it), and the centre follows a thumb that goes past it, so the way back answers at once. A mark
  is drawn above the thumb (its lower part red: the brake). A second finger, held or tapped, starts a
  drift by hand. Keyboard: ←/→ or A/D steer, ↑/W accelerates, ↓/S brakes, space drifts.
  **The finger that slides steers** (the owner, 2026-12-28, crashed twice turning with the left thumb: with the right one still
  resting on the screen, the left only drifted, and never steered even once the right was lifted): past 16 px sideways
  (`TAKE`; 28 for one down over 0.4 s, `TAKE_SETTLED`, which tilts as the hand does) any finger takes the wheel and the one that had it rests; a thumb lifted leaves the wheel to the last finger down;
  a second finger drifts once held 0.1 s (`HOLD`) or tapped.
- **One way to drive since 2026-12-04** (the owner: «ya nos casamos con la opción del círculo … este círculo lo vamos a mejorar»): the 🔧 panel no longer offers «Cómo giras» nor «Cómo aceleras». The thumb slides in the circle and the car accelerates by itself, on every phone (a save before it, view v8, drives by itself; `gas: 'hold'` is read only from the tests' saves). The two other ways to steer it had tried are gone with their code: «📍 Según el dedo», the finger's place across the stage (a tester, 2026-12-01: «el control es difícil»), and «◀▶ Lado del auto», a finger on the car's side (the owner, 2026-12-02), with its «Giro al tocar al lado del auto» slider.
- **Accelerating by itself** (a tester, 2026-12-02: «me gustaría que acelerara siempre
  automático… tu dedo puede terminar en cualquier lado y obstruir tu visibilidad… hace difícil el
  control»): the 🔧 panel's «Cómo aceleras» switches to «Solo, desde el primer toque» (`view.gas =
  'auto'`, kept on this phone, with either way to steer; `input.js` `GAS`, `goOf`). The first touch (or
  key) starts the car and it stays on full throttle to the finish, except while braking: the thumb only
  steers and brakes. Lifted, the wheel centres and the car goes on, so the thumb can rest on straights
  and land anywhere for a new centre. A pause or the panel disarms it: the car waits for a touch again.
  The hint under the stage says so; the cover's instructions are the held finger's until one is chosen.
  The simulated drivers already keep a finger down the whole lap, so the medals and rivals are the same.
  In that way the brake begins further down, at 0.55 of the travel and full at 1.0 (`AUTO_BRAKE`,
  `brakeFull`; the held finger's stays at 0.3 and 0.75): a thumb turns about the hand, so a hard turn
  also slides it down and braked by mistake (the owner, 2026-12-02). The panel's «Freno al acelerar solo»
  sets it, 0.3 to 0.85 (`view.autoBrake`, kept on this phone, not a tuned car); the mark's red band starts there.
  The brake's shares are of its own travel, `BRAKE_REACH` 85 px or the steering's `reach` if longer: with
  the 40 px default steering the brake had come to 22 px under the thumb, and a tester braked without
  meaning to (2026-12-03: «el dedo se le va para abajo … y frena»); and it reads the drop less 0.4 of the
  thumb's offset aside, at most 20 px (`ARC`, `sagOf`: a thumb turning sags down). The circle mark's bottom
  fifth is red, deeper red where the brake is full (the owner, 2026-12-03); the brake begins as the dot's
  lower edge touches the red and is full as it reaches the rim, wherever those are in px (`RING_BRAKE`,
  `DOT_R`, `ringDrop`; the owner, 2026-12-03: «si el cursor toca la banda roja, obviamente frena»).
- **Default controls** (the owner, 2026-12-03: «Cómo giras: deslizando · Cómo aceleras: Solo, desde el primer toque · Recorrido del pulgar: 40 px»): `DEFAULT_VIEW` `control: 'drag'`, `gas: 'auto'`, `reach: 40`, 70 since 2026-12-04 (until then the finger held and 85 px); `VIEW_VERSION` 7 gives a phone saved before them (and the shipped car); the rules' step 2 follows the gas (`comoAuto`).
- **Thrown from the hands** (the owner, 2026-12-03: «que la serpentina … salga desde los brazos de las personas y no desde muy arriba»): a fan's streamers and confetti leave a raised hand, left or right, at its height and with its jump (`cheer.js` `handOf`, `scenery.js` `HAND`, `fanScale`), thrown 1 to 3.5 m up, the ribbon unrolling from the hand; only those whose two hands go up throw streamers, and a crowd that has thrown keeps its arms up for `THROW` s (it threw at 55 m, its arms went up only at 30). A grandstand throws from its people's hands (`STAND_HAND`), low and out over the road, never up through its roof (until then 10 to 14 m/s up from over the heads).
- **The instructions** (2026-12-03): step 2 with the car accelerating by itself says how to brake (the dot to the circle's red) and that letting go goes straight; the demo's dot dips low as the car brakes, as in a run (`how-demo.js` `thumbOf`); since 2026-12-05 the demo draws no circle or red band, only the dot and the 👆.
- **The crowd's banner** (the owner, 2026-12-03: «que diga "Vamos, [nombre]!" … y lo sostengan dos personas en vez de estar plantado al suelo. Crea variantes del mensaje»): held up by two fans with their arms up, on two poles; two lines, the cheer up to the name, then the flag and the name (`props3d.js` `bannerMesh`, `font5x7.js` `bannerText` with ! ¡ and ,); six cheers a language (`rules.js` `cheers`), a different one on each banner and from another one each run (`scene3d.js`).
- **The car's height on the screen** (the owner, 2026-12-03: «subir la posición del vehículo … para que haya un poquito más de espacio debajo de él para poder poner el pulgar … comerse un poco de cielo»): the panel's «Altura del auto en pantalla (%)», 0 to 24 in steps of 2, 10 by default (`view.carUp`, `CAR_UP`; kept on this phone, not a tuned car). In 3D the picture slides up (a lens shift, `proj[9]`: the camera's angle stays, the sky gives way); in 2D the car sits that much higher (`scene.js` `CAR_AT`). A special stage now draws 30 m of road behind its start (`scene3d.js` `LEAD`, drawn only): raised, the camera looked over bare grass there.
- **The hour of the day by the player's clock** (the owner, 2026-12-04: «si son las 9 de la noche, el circuito de Lomas debe ser presentado de noche … dar un poco de variedad visual a un circuito que es idéntico»; `daylight.js`): at each race the 3D scene reads the phone's local hour (dawn 6–8, morning 8–12, midday 12–15, afternoon 15–18, sunset 18–20, night 20–6) and pulls the setting's sky, horizon and fog towards that hour's colours (each circuit keeps a trace of its own), moves and dims the sun (the moon at night), and gives the backdrop the hour's haze, stars at night and no clouds. The weather is laid over it. The look only: the engine, the times and the boards are the same at any hour. The 🔧 panel's «Hora del día» picks one to look at (`view.hour`, `'clock'` by default; not a tuned car). The 2D fallback keeps each setting's own light.
  - **Storm gauge** (the owner, 2026-12-07; tried in the lab as `drift-storm` and on for all the same day, the pills and the flag gone the same day; «Tormenta» out of five electric variants in an artifact, «que no aparezcan los números dentro de las barras»; `storm.js`): in place of the three pills (`paintTurbo`), a canvas over the stage draws three big tubes of live current, centred under whatever HUD is above them (`gaugeBox`: the clock, the standings, the note, the edge's buttons; under the note when sideways). Current crawls along each tube as it fills, a level reached flashes its tube and throws a small bolt to the car (`carAt`), a turbo strikes the car with a branched bolt in its level's colour and the turbo's name pops 80 ms later, a quarter to three quarters bigger (`.dr-boom--zap`, today's sizes under 360 px) and crackling, with a white flash at levels 2 and 3; current crawls over the car while the turbo burns and the tubes drain right to left; a lost charge fizzles grey. No numbers in the tubes. Its length is a share of the screen's width (the owner, 2026-12-07: «proporcional al ancho», 190 px looked right on a Pixel 9 Pro, 412 px wide): the 🔧 panel's «Largo de la barra de turbo (% del ancho)» (25–85 %, `view.stormShare`; the old px `view.stormLength` dropped) and, beside it, «Grosor de la barra de turbo (px)» (6–24, `view.stormThick`; the owner, 2026-12-08: «un control de alto de la barra … junto con el largo»), for every player. **30 % and 11 px by default since 2026-12-08** («30% del ancho del viewport y un poco más delgada»; 46 % with the thickness following the length until then: 14 px on a 375–390 px phone), never under 90 px; a view saved with the old 46 % gets 30 (every save kept the default). Reduced motion: no bolts, flash or current, the tubes fill and drain. `#storm`'s `data-charge` (`charging`, `burning`, `idle`) and `window.__drift.stormBox` (the bar's box) are what the scripts check.
  - **Recorded crowds (on for all since 2026-12-06, `drift-crowd`)** (the owner, 2026-12-05, after an artifact simulation of a lap; `crowd-mix.js`, `audio.js` `recorded()`): the grandstands play a 15 s loop of a large crowd's applause (`sounds/stand.mp3`), the fans by the road, gathered in groups of fans within 10 m (`fanGroups`), two 8 s recordings of small groups the owner sent (`sounds/group-1…2.mp3`, 2026-12-06, in place of the three stock cuts), each group one of them at random, each playing from a random point. **On for all since 2026-12-24, `drift-handfuls`** (the owner, 2026-12-24: «cheering sounds for smaller groups … randomly on the road depending on the group size»): a group of fewer than 15 fans (`HANDFUL`; on the 20 courses a group is 1 to 5 fans, two of 13 and 14, or 15 to 36, and every course has some of each; the `?test` stage has no handful) sings one of two recordings of a few voices the owner sent (`sounds/handful-1…2.mp3`, 4 and 25 s, looped, levelled with the others), at random; the bigger ones keep the clapping. For each recording the nearest crowd steers it: loud by the distance to its nearest point (a stand sounds the same all along it), Doppler by the car's speed toward or away from it, a low-pass muffling it far, panned to its side. Groups at 120 % of the stands' level (150 % until 2026-12-06), a handful at about two thirds of a full group. Everyone hears it since then; the 🔧 panel's first row, «Sonido del público», goes back to the filtered noise (`view.crowd`). Players heard no crowd until the flag went on for all on 2026-12-06 (the owner, 2026-12-06: «solo pueda ser escuchado por testers de labs»; the groan on a hit too). Fixed 2026-12-06: `game.js` fed the sound `S.track` (the stage's plan, which has no crowds) instead of the built `g.track`, so every crowd was silent, the noise too; `heard()` reads the built track, `__drift.heardCrowds` counts them, and `tools/e2e/drift/venues.mjs` fails a stage that hears none with the flag, or any without it.
  - **The realistic light (on for all since 2026-12-27, `drift-realism`)** (the owner, 2026-12-27, from a clip of eight rendering techniques, after comparing a prototype of each on frozen races: «implementa todo»; `realism.js`, fetched only with the flag): the same world, meshes and race through other shaders, laid over `gl3d.js` (`realistic(R, canvas)`), so without the flag nothing changes. **Air**: the sun in the sky, the sky lit round it, the fog in the colour of the sky behind it; its extra haze goes in rain and mist (`uClear`), so the road is seen as far as before. **Clouds** painted in the sky, lit from the sun, their shade crossing the ground (none at night; the volcano's plume stays). **Smoke**: a drift's puffs melt into the ground (until then each was cut by it in a straight line), break into billows and take the hour's light, a little thinner. **Water**: the slope of four trains of waves worked out for each pixel, the surface flat. **Paint**: asphalt with stones, patches and fine cracks (told apart by its alpha, `ROAD_MARK`) that mirrors a low sun, more when wet; the car's lacquer mirrors the sky. **Shadows** (the owner, 2026-12-28, asked for more realism still: «Go!» to real shadows, rounder shapes and wind; `R.shadows`, `SHADE`): a picture of the world from the sun, 80 m round a point ahead of the car, drawn again only every 9 m, and the car's own every frame; never lower than about 23°, so a sunset's do not cover the road; past it the old discs, which are a mesh apart (`discs`). **Rounder**: the light goes round trunks, crowns and bushes (`Mesh.round`), the car's panels (`Mesh.weld`) and people made of rounded parts (`Mesh.pill`). **Wind**: crowns, bushes and grass sway (`Mesh.sway`, carried in a vertex as its normal's length) and part as the car goes by; none with reduced motion. All three from level 1 up. **Weight** (the owner, 2026-12-28; `suspension`, `SPRING`): the body rides on springs over wheels that stay on the road: it leans out of a bend, dives braking, squats in a turbo, rattles on a kerb and sinks as it lands; only the look, the camera does not move. The pits' crew follow the car with the head and a little of the body (`fanMoves`, the `person` program; each vertex says its part, `Mesh.part`). **The crowd** (the owner, 2026-12-28: «la gente se ve poco realista … saltan al mismo tiempo y parecen hechos de segmentos»; `people.js`): one body of eleven bones, drawn by instancing (the whole crowd is three draws; a box person was one each), bent in the vertex shader, its face, hair, clothes and shoes painted by formula from where a point is at rest; three levels of detail (`NEAR`, `FAR`). Each has a build, clothes in the setting's colours (`dress`), a temper and a tempo, and decides each leap alone (`act`, `leap`). The grandstands' people, until then a block a tier, are the same crowd (`seats`), seated until the car comes, under a roof 1.3 m higher. The pits' crew and the marshal are still the old ones, rounded, until `drift-pit-crew` is on (below); so is everyone where a phone has no WebGL 2. Nobody glows (2026-12-30): until then the crowd at night took the lamps' blending and had a haze round it. **Bloom** (windows, lamps, headlights, brake lights, the turbo's flame; not the ball of fire as a turbo starts, which whitened the road) and **blur** (only the picture's edges, only in a turbo down a straight, `rushOf`: a drift or a bend takes it off at once, where it dragged the whole picture, the owner, 2026-12-27: «cuando derrapa se deforma mucho la vista»; the car and the road ahead stay sharp; none with reduced motion: the camera stays calm): both need a post pass (WebGL 2), run only from sunset to dawn, in the city, or in a turbo. **Cost** (the owner on a phone, the same day: «Fluidez es mala. Se ve cortado»; the first version cost 2 to 2.4 times the plain light a frame): the noise is read from a picture of random dots, not worked out for each pixel; each material has its own program (`KINDS`); the world is drawn near to far and the mountains and the sky last, only where nothing hides them (`behind`); at most 1.6 pixels a CSS px (the plain light: 2). On the Mac, at the owner's phone size, a frame at full quality now costs about what the plain light does, the other two levels less. **Quality** (`TIERS`, `pacer`): 2 everything, 1 without the post pass, 0 only air and water; 60 frames averaging over 18.5 ms, or more than 12 % of them over 25 ms, step it down one level, never back up while the page is open. `?realism=0…2` holds one and shows, bottom left, the frames a second, the level and the pixels a CSS px; `?realism` alone shows them and holds none. The cover's demo and the garage keep the plain light.
  - **The pits' people (on for all since 2026-12-31, `drift-pit-crew`)** (the owner, 2026-12-30: «Redo the pit crew and the marshal with the new crowd's bodies»; `pit-people.js`, fetched only with its flag and the realistic light's): the thirteen of the pits and the marshal by the line on `people.js`'s body, in bodies and a program of their own, so the crowd's do not grow. **The crew**, in the car's colour: racing suits with bands and patches, a helmet whose visor mirrors the sky; one holds out the lollipop, two a wheel gun, one a tyre on its rim, one waits with folded arms (`work`). They watch the car, and once it is in its box they throw their arms up, bounce and hop, each in their own time. **The two who cheer**, the same clothes as before, a pom-pom in each hand. **The garage's six**, until then built into the hangar and still: at the bench, by the hoist, at the screens in headsets, reading the times. **The marshal** on the platform: the flag is cloth, 1.6 × 1.16 m, worked out each frame from where the hand is (`place`, `flagMesh`): it hangs at rest and trails the swing. Reduced motion: everybody stands and looks, the flag held up. Without the flag, in the plain light, or on a phone that does not build their program, the old ones stand. On the Mac a frame at the pits costs the same within 1 ms.
  - **The boxer engine (on for all since 2026-12-24, `drift-boxer`)** (the owner, 2026-12-24, after hearing three simulated engines against today's sound; `boxer.js`, `audio.js` `boxer()`): a turbo boxer in place of the two oscillators, recorded at eight rev levels, at full throttle and at none, from [Firing Order](https://github.com/Meenic/firing-order) (MIT, notice in `sounds/LICENSE-firing-order.txt`; `tools/generators/drift-boxer/record.cpp` makes the file and its index). All 16 loops play at once, in step, and the revs blend the nearest two; the gears are the same, held 5 % on the way down. A change up cuts the throttle 0.11 s with a turbo flutter; braking or letting go adds the flutter and two or three soft pops (the rally engine's). As loud as the old engine (LUFS over a run of Paso del Bosque). One 256 KB file (a recording, an exception to C-4 like the crowds), fetched only with the flag on and never in the offline download; until it is in, or if it fails, the old engine plays. Sound only: the car, the times and the boards do not change.
  - **Headlights at night** (the owner, 2026-12-05: «cuando el circuito es de noche, agrégale luces frontales al auto. No es necesario que le agregues luces a los fantasmas»; `scene3d.js` `headFlare`): at the night hour, or on the city venue, the player's car throws a wide, see-through cone of warm light 18 m up the road, fading to each side from its two nose lights (not the roof pod), with a halo round each lens; the ghosts stay dark. 3D only.
- **Scenery and the wide screen** (the owner, 2026-12-03: «agregar más detalles al juego, como por ejemplo un volcán al fondo … la tabla final al finalizar la carrera tapa al vehículo … optimicemos la experiencia para modo Portrait y modo Landscape separadamente … el modo Landscape requiere más detalles … el río, al cruzar la pista … parecieran ser unas pozas … un pequeño bump a modo de puente y eliminar el agua de la pista»):
  - **A horizon** (`backdrop.js`): a ring round the camera just inside the far plane, drawn first, unfogged (its haze is in its colours; `gl3d.js` `fog: 0`, `clearDepth`), the world over it: a mountain range of 15 to 18 broad massifs, each a ridge with its summit, shoulders and lesser peaks, overlapping at different distances, its face folded in spurs and gullies so the sun lights it in facets, and lower rounded foothills in front (the owner, 2026-12-03: «haz las montañas del fondo más anchas y mejora el detalle de ellas. Se ve muy extraño con tantos picos delgados»; until then 58 thin cones; `massif`; snow only on the highest by day and at sunset, half the massifs cut flat into mesas on the plain at night; the range dips where the volcano stands), a volcano with its plume (a stage's ahead of it, within 32°; lava on its near side at sunset and at night), clouds by day, stars at night. Seeded per course, so everyone sees the same horizon; still, nothing on it moves. A wide screen sees more of it.
  - **A ford is a bridge**: no water on the road, no drag (`fordDrag`, `car.wet` gone), no splash; the road is humped 0.4 m over 54 m (`relief.js` `hump`), too gentle to lift a car at top speed (the test checks it), a stone kerb and parapet over an 11 m culvert, the stream's bed cut on under it. `RUN_VERSION` 6.
  - **The finish on a wide screen** (`orientation: landscape` and wider than 4:3, `style.css`; `scene3d.js` `WIDE`): the table stands at the left under the clock, a third of the screen, and the picture slides right (`SIDE_SHIFT`) so the car by the pits stands clear of it. Upright the raise of the car (`carUp`) eases out and the picture drops a little (`DROP`), so the car sits under the table. In both, as the camera turns at the finish, the picture follows the car if it leaves its band (`KEEP_WIDE`, `KEEP_UPRIGHT`): upright it ran off the screen for a second and a half. `__drift.carAt` gives where the car is on the screen.
- **A car off its shipped values** (the owner, 2026-12-02: «en 4 segundos de carrera me sacaron 1 de ventaja y voy al máximo de velocidad»; the panel's car sliders, kept on the phone, sat under a scrolling thumb): the cover says so (`#tuned-slot`, `renderTunedSlot`: each value and its shipped one, «Volver a los de fábrica»); the panel folds the car's values (`#tune-car`, open and marked when one is changed, `tuning.js` `carChanges`); such a car's runs are not kept nor go on the board.
- **The car** (`engine.js`; every value in `TUNING`, its ranges in the plan's handling.md §2): it
  has a direction of travel and a speed along it, and no sideways velocity. The wheel asks for a share
  of what the tyres hold at that speed (`lat` 22 m/s²) and gets it; the top speed is 44 m/s and most of
  a lap is driven near it (0 to 40 m/s in about 5 s). Turning costs a little speed (`scrub`); with the
  thumb centred the car turns back along the road (`assist`, 0.6/s: half what it was until 2026-12-01,
  when a thumb that never steered still finished; now it laps 2.3 × slower than the expert); it can never be turned more than 35° off
  the road's direction (`offMost`), so it cannot face back, and it meets a barrier at a slant. The turn-in
  from straight is at once, but a turn swapped from one side to the other builds up over `swapTime`
  (0.3 s) while the car's weight crosses over (a tester, 2026-12-02: «anticipo la curva doblando pal
  otro lado… pero dobla inmediato, entonces choco al otro lado»), so a counter-steer started early, as
  on a rally stage, is not punished. The heading the scenes draw is a look: the
  nose leans 4° into a bend and leads the travel by up to 22° in a drift.
- **The drift and its turbo**: the thumb held past 80 % of the lock at speed for a quarter of a second
  and the car drifts by itself; a second finger starts it at once. In a drift the tyres hold 1.4 × as
  much, so it corners tighter. It charges a gauge through three levels (0.45, 1 and 1.7 s; an automatic
  drift at 0.6 of that rate, until a second finger joins it): cyan, orange, purple, as the sparks. It
  ends when the thumb is centred (under a quarter of the lock) or turned out of the drift for 0.2 s, or
  the car slows under 0.35 × the top speed; with the throttle down the level reached fires the turbo
  (0.6, 1 or 1.5 s toward 1.2 × the top speed), and fires it as a reward: a ball of fire and a ring of
  sparks from the exhaust, the view kicked wider and the camera left behind for a moment, the screen's
  edges flaring in the level's colour and its name popping over the car («¡Turbo!», «¡Súper turbo!»,
  «¡Mega turbo!»), a flame longer each level with sparks trailing it. The brake ends a turbo; a barrier ends a drift with
  nothing.
- **The streak** (the owner's «otro tipo de incentivo»): each turbo fired after another with no hit
  between burns 20 % longer, up to 60 % at the fourth (`streakStep`, `streakMax`); the turbo's name pops
  with «🔥 nx» under it («🔥 nx!» from 5 on; the owner, 2026-12-04). A hit ends it, and says so («💥 Se cortó la racha»).
- **The kerb and the barrier** (decision 26): 1.5 m of kerb each side (a wheel on it drags), then a
  barrier, the whole lap. A car into it keeps the speed it has along it, less what the hit costs (a
  fifth of its speed from 6 m/s into it, a third more over 12 m/s: a hard hit, which stops a car that
  meets it square), is turned along it and goes on; a graze under 1 m/s only slides (`wallDrag`). Along
  the pits' hangar the barrier opens onto its apron, bending out to it over 12 m each end
  (`openPits`, `opening`: the owner, 2026-12-01). A hit
  ends the turbo and takes the throttle for a moment (`stun`). There is no off-road, no penalty, no
  reset and no reverse. A safety net puts a car that cannot move for 2 s back on the centreline
  (`rescue`); nothing in the game should need it.
- **Hills and jumps** (`relief.js`): hills and valleys round the whole lap (uphill takes speed,
  downhill gives it), crests and whoops that throw the car at speed, and a ramp across the road on some
  circuits. In the air the car steers a little (`airSteer`).
- **Pace notes** (`notes.js`): about 2.5 s before each bend a note under the clock shows it as an arrow
  bent as far as the bend turns, its grade worked out from 6 (flat out, 200 m or more) to 1 (the lap's tight
  bend, under 42 m) but not written: the arrow's colour says how sharp (`BANDS`; the owner, 2026-12-01,
  option C of the curve icons without the chevron board, «la mantendremos más simple así»): lime easy (6, 5),
  yellow medium (4, 3), orange sharp (2), red a hairpin (1: brake). A chicane's second bend comes smaller;
  a screen reader hears «Curva cerrada a la derecha, y luego curva media a la izquierda». Red chevron
  boards stand on the outside of grades 2 and 1.
- Before a run, the shared 3, 2, 1, «¡A jugar!» (D-105) over the stage, see-through so the car shows
  behind it (the owner, 2026-12-01), letting a touch through to the stage (`pointer-events: none`).
  Control comes with «¡A jugar!», while it still shows (the owner, 2026-12-02: «Debe haber poco o nada de
  tiempo entre el "A jugar" y la partida»), and a thumb held down through the count drives at once
  («considéralo como activo cuando el countdown termina»; the e2e measures the car moving about 0.1 s
  after it). The clock starts with the
  first touch after it, and counts in engine steps, so a slow phone plays in slow motion and never gets a different
  time.
- The count stops with the pause: pausing (⏸, Back), opening the 🔧 panel or leaving the run calls the shared
  `cancelCountdown()` (`cuenta-regresiva.js`: the layer goes, its promise never settles), and coming back
  starts the 3, 2, 1 again.

## The rally turn (2026-12-01)

The owner asked for a deep read of the game («elementos visuales que quisieras arreglar … que el público
… se cambie en su forma de celebrar … cambiarías el pavimento por tierra … nuevas curvas o nuevos
circuitos») and then for all of it at once («construye todo de una vez. Y si quiero deshacerlo, te lo
digo»). What it built, each part in its file's header:

- **Dirt** (`scenery.js` `surface`, decision 29): the meadow and the burnt forest are dirt roads (earth
  in its own shades, two wheel ruts, no painted lines; loose earth where the kerb was, an earth bank and
  a tape on stakes where the rail was; dust from the wheels at speed, a cloud of it in a drift); the
  plain keeps its paved road, kerbs and rail, and got lone trees and half again as many props. **Only a
  look**: one set of values drives the car on both, so the medals and the ghosts mean the same.
- **The circuits** (`tools/generators/drift-tracks.mjs`, its header has the standards): every other
  circuit of a pool runs clockwise (all 40 ran anticlockwise); most laps have a **hairpin** (26 m, 165°
  to 180°: the one bend every driver brakes for), a **chicane** or a
  **sweeper** (the generator described both and drew none: no straight was long enough), a **bridge**
  (`narrow`: the road eases to 8 m over 44 m, planks and a wooden rail, a stream under it; the barrier
  there meets a car at the angle it stands at) and, on dirt, a **ford** (`fords`; since 2026-12-03 a small stone
  bridge over a culvert, the road humped 0.4 m over 54 m and dry: see «Scenery and the wide screen»). A crest stands as late on its straight as it fits, so the
  bend comes right after the landing. Every circuit has three of these or more (`features`). 9 to 13
  bends a lap beside them (11 to 14 until then), laps still 1 450 to 1 750 m.
- **One course a week** (D-632; the owner, 2026-12-02: «cada carrera, cada circuito o pista se
  desplegará una vez por semana y será de dificultad y complejidad similar … de manera tal de que los
  puntajes sean comparables semana a semana»): no choice on the cover (it offered «🏁 Circuito · 🚩 Etapa»
  for a day). `tracks.js` `courseFor`: the rotation `WEEKS`, the 12 circuits in turn with a special
  stage after every four, 15 weeks round; the week of 2026-11-30 kept its circuit (c07), then c08,
  ss02. Every course of it takes the simulated expert within 8 % of the rotation's median
  (`engine.test.mjs`; on 2026-12-02 the circuits 73 to 82 s, the stages 75 to 79 s, the median about
  79 s). Each course has its own board, rivals and medals; the 🔧 panel still picks any of them, only inside
  a race and never kept (the owner, 2026-12-10: a tester's cover said «Esta semana: Quebrada Oscura» on Lomas
  Suaves' week, «la portada no genera mensajes confusos para el tester»): back on the cover, or on a reload, the
  cover and «Empezar» are the week's again (`showScreen`, `loadTuning`; `venues.mjs` picks with `__drift.tryStage`).
- **The special stage** (`specials.js`, three of them): a road from A to B of 3 300 to 3 550 m raced
  once, as long as a circuit's two laps (2 500 to 3 100 m until the one course a week: the expert was
  10 s quicker over one), with two boost pads or more, none in the last 100 m before the finish (a
  push there ends past it), its finish 100 m before its end (the car stops on the road: no pits; the finish table stands over it 3 s before the result, a tap skips it: the owner, 2026-12-02, «dale un par de segundos de espera… para que el cartel de resumen… se pueda mostrar»; `ENDING.stage`).
- **The crowd** (`cheer.js`, `props3d.js`, `scenery.js` `people`): a drift in front of a crowd lifts it
  (it jumps higher and throws a second, bigger burst); a hit on the barrier in front of it makes it duck,
  hands on the head, and groan (`audio.js` `ooh`); half as many again come for the last lap (`late`),
  when one fan in eight holds a flare, smoke in the car's colour (their cowbells went silent on 2026-12-06: they clicked «tik tok»); photographers at the bends, cameras and phones to their faces, fire their flashes as the car comes (2026-12-01); a banner in front
  of every other crowd carries the player's flag and name (the number without a profile), high on its poles (2.3 to
  3.6 m, `BANNER`) so it shows over the barrier from behind the car (the owner, 2026-12-01: «los carteles de apoyo al
  jugador son altos para hacerse visibles por sobre las barreras»); gazebos and
  parked vans with a few people along the straights; each setting dresses its people (sun hats in the
  meadow, wool hats in the burnt forest, caps on the plain, their own shirts).
- **What was fixed in the view** (`scene3d.js`, `game.js`, `style.css`): the ghosts are a car in the
  colour their driver raced in (`livery.js` `ghostColour`, kept with the run; a virtual driver's or an
  older run's, a colour picked from its name, never the car's own pink for the three without one; the
  owner, 2026-12-02: «darle un poco más de realismo»; a pale car of their own until then, the player's
  colour before that), see-through, and fade within 8 m of the player's car (at the start three
  of them stood on it); the standings fold to the player's row («2/4» and the gap) and open into the
  table for 3 s at the start and whenever the player's place changes; the camera stands 12.5 m back and
  6.2 m up (11 and 5.2), so the car is a third smaller; a line's banner hangs 7.3 m up, over the camera
  (at 3.4 m the camera saw it from above as a yellow stripe across the road); the ramp has chevrons, a
  yellow lip and flags.
- **Not built**: a real blind crest (a crest that hides the road throws the car, and one that does not
  is too low to hide anything); the 2D fallback draws a ford (grey, stone) and a bridge as bands at the road's full
  width.

## Times to the hundredth (2026-12-05)

Every time on the screen reads m:ss.cc and every gap +s,cc: the clock while racing, the standings, the
finish table, the result, the record, the medals and the cover's ranking (the owner, 2026-12-05: «ponle 2
cifras significativas a las centésimas de segundo»; it was thousandths on the clock and tenths in the tables).
`engine.js` `clock` rounds to the hundredth; the boards still keep milliseconds.

## The finish and the rivals' spread (2026-12-01)

The owner: «dale más separación a los corredores virtuales y que el tercero sea algo más lento … mantén
la tabla siempre visible … al final del juego convierte la tabla en tiempos finales de cada jugador y sus
diferencias … una tabla con los tiempos y los bonos obtenidos para mostrar un tiempo final».

- **The ranking's stand-ins are spread** (`cover-board.js` `standPick`): the ladder's fastest, the one
  nearest 1.12 × its time and the one nearest 1.33 × (between the simulated intermediate and the novice),
  not the fastest, third and sixth, which finished tenths apart. They are the rivals of most runs.
- **A rival to leave behind** (`rivals.js` `EASY`): where a virtual driver fills a place, one is about
  5 % of the race slower than the player (never over 15 %, and only beside a rival ahead); the ones above
  are 3.5 % apart (`SPREAD`, 2 % for a day).
- **The standings stay open** the whole race (they folded to one row for a day). Past the finish they
  are the result: each car's final time and its gap to the winner (`finalStandings`), wider.
- **The result** has the big time (the race clock: nothing to add up since the pads, 2026-12-02) and
  «🏁 Llegada»: every car's place, name, final time and gap, in short rows with no card, one line each,
  over the road too. With the table, the 🏁 flag and the line «llegaste n.º de 4» are not shown (the
  table says it), so the three buttons stay on the first screen at 390 and 320 px.

## Upright or sideways (2026-12-03)

The owner: «El uso del teléfono horizontal es voluntario». A first version asked «¿Cómo juegas?» in a window and
waited for the phone to be turned; on the owner's phone it stuck before the countdown («Hago el giro horizontal …
el juego se queda pegado»), so: «pongamos el control que decida si se juega vertical u horizontal en la portada …
mantén el menú en pantalla vertical y solamente cambia a horizontal una vez que empieza la cuenta regresiva»
(`orient.js`).

- **The cover's choice**, beside «Empezar» in its row: a phone's outline upright over «Vertical» and on its side over
  «Horizontal» (picked on a new phone: the owner, 2026-12-05, for the launch), the picked one lit (the emoji turned on its side read as a keyboard), kept on the phone
  (`juegos-de-salon:drift:orient`, a device key in `storage-keys.js`). In «Empezar»'s row because a row of its
  own pushed «Empezar» 27 to 63 px below the fold of a short phone (landing-fold).
- **Horizontal:** from the countdown on, the race is on its side. A page cannot turn a phone, and a phone whose
  rotation is locked never turns the page, so the page turns itself: while the screen is taller than wide,
  `body.jugando.dr-turned` (style.css) turns the page a quarter clockwise, for the phone held with its top to
  the left; the stage, its layers, the pause and the countdown are fixed to that body and turn with it, the
  screen's safe areas are swapped with them (`--dr-safe-*`), the finish's table takes its sideways layout, the
  scene sizes itself by its laid-out size (`clientWidth`), and `input.js` reads a touch in the race's own frame.
  A phone that does turn the page (rotation unlocked) makes the screen wider than tall: the class goes and the
  browser's own landscape shows, the same picture. Off the stage (the cover, the result) it is always upright.
- The clock waits for the first throttle as always, so the countdown hurries nobody: the player turns the phone
  and starts when ready (the owner: «le va a dar tiempo para poder partir cuando él lo desee»).

## The venues (2026-12-04)

The owner: four new circuits, one a place each, «NO PUEDE SER LA MISMA PISTA CON OTRA SKIN», each with a red
bend at least («asegúrate que cada pista tenga una curva roja/cerrada al menos»). In the lab only, picked from the
🔧 panel (v01 to v04, after the day's circuits); the week, the day and the cover are as they were.

| | v01 Médanos del Alba 🏜️ | v02 Lago Dorado 🏞️ | v03 Barrio Neón 🌃 | v04 Los Robles 🌲 |
|---|---|---|---|---|
| Setting, hour | `desert`, dawn | `lakes`, golden hour | `city`, night | `woods`, day |
| The road | 14 m of dirt, loose sand beside it (drags 3.2 ×) | 12 m of tarmac, a bridge over the lake | 11 m of tarmac, more grip (1.12), concrete walls, an underpass | 9.5 m of earth |
| Its layout | 6 to 7 bends with a hairpin, long straights into hard corners, narrows on them, a sweeper, dunes up to 14 m and crests to fly | 12 to 16 bends linked, hills twice the rally's | 8 to 13 sharp corners near 90°, a chicane, flat | S after S, two hairpins and a red bend, low hills |
| Beside it | cactus, rocks, dunes; crowds at the jumps | conifers, reeds, the lake; crowds on the shore | lamp posts both sides, buildings with lit windows and neon, a skyline | dense oaks and pines; crowds in clearings |

- **A profile each** (`profiles.js`): the road's numbers (width, grip, sand, easing), the relief (tallest hill,
  jumps or crests) and the `rules` its circuits keep: bends, straight share, mean radius, tight bends, rise,
  width, jumps (`measure`). The rally's profile is the engine's values, so the 40 circuits did not change.
  `profiles.test.mjs` holds every pair of profiles apart in three measures at least, every circuit inside its
  rules, and every course with a red pace note (grade 1).
- **The championship, in the lab** (flag `drift-championship`, 2026-12-09; `season.js`, `game.js` `paintSeason`,
  `tools/e2e/drift/championship.mjs`). The owner: one player was 1.4 % from the fastest a person can drive and the cover's
  only goal was being first; «que los jugadores nuevos no sientan que ya les es imposible ser primeros». So, one course a
  week as before, and more than one throne:
  - **A round («fecha») is a course, not a week**: the weeks in a row that race the same course are one round (the owner:
    «Lomas Suaves debe ser considerada solo fecha 1, pese a que dura un poco más», weeks 2970 and 2971). A season is
    8 rounds (`SEASON`); the first began with week 2970.
  - **Points by place**, «suave»: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1, and 1 for everyone who finished. A round's
    places come from each player's best time on its weeks' boards (`driftTimes/<course><era><week>-<length>`), which are
    written only during their week: a closed round cannot change, and nothing new is stored. The season's table is the sum;
    level on points, whoever raced more rounds, then the better best place.
  - **The cover's ranking** gets three tabs in place of «Siempre», «Semana» and «Amigos»: «Semana» (the round's times, the
    points each place gives, provisional until it closes), «Temporada» (the player's season on top, points, place and rounds raced, moved there from «Circuitos» the same day: «tiene más sentido ponerlo ahí»; then the table), a tap on a name in either opening that driver's profile as in every ranking,
    and «Circuitos». «Progreso» and «Circuitos» were two tabs listing the same rounds in opposite orders until the owner
    merged them (2026-12-10: «al parecer, la información es redundante»): the next course, locked, with «Quedan X días» (under 24 hours «Quedan X horas» / «Queda 1 hora», same `msToNextCourse`; first, so the eighth round never waits under the
    seven before it), then the week's and the earlier ones, newest first, each with the player's place, time, points, how
    much faster than the round before on the same course, the level, the course's record (the player's best of all time
    only when it is not the round's time) and the button to race it for its record. The week's card says «Esta semana · Fecha N de 8».
  - **The level, never the ace's time** (the owner: «¿cómo lo hacemos para no revelar el puntaje del as?»): bronze, silver,
    gold (the medals' times, no secret) and the ace (never shown: 3 % under gold, `aceOf`, D-641, since round 2 of season 1; the ladder's fastest before, which on
    2026-12-10 was slower than gold on Los Prados, Pinar Hondo and Los Coigües and only 0.23 s ahead of Pancho's 1:34.78 on
    Lomas Suaves; the owner: «endurezcamos el as … un muy buen piloto debiese poder pasarlo». Round 1 keeps the old ace,
    so the level Pancho reached stays his; the floor under which no run is believed stays under the ace, `floorOf(virtual, ace)`). Under «Nivel de la marca», the
    stretch to the next level (the owner, 2026-12-10, «vamos con la 4» out of four variants in an artifact; pills and then
    a bar of steps before it: «¿qué son estos botones?»): the level held and its time on the left, the next and its time
    on the right, the driver's own car on the line between them as far as the time got, and over what is left, how much:
    «6,30 s», or under a second in hundredths, «42 centésimas» («no en fracción de segundos»). Once gold is reached the
    next is the ace, «secreto» («¿vale la pena usar As si nadie llegará ahí?»: hidden until then): no time, «?», and the
    car at the start whatever the time, so the line gives nothing away. Nothing in it is a button.
  - **Below the tenth place** «Semana» and «Temporada» show the first ten, «⋯» where places are skipped, the driver just
    above the player and the player's own row, whose gap is to that driver and says so, «+7,72 al 12.º» (the owner, 2026-12-10: «agrega el piloto de arriba»; the label, from the usability and player agents: the other rows' gap is to the leader). The
    ace is still simulated on the phone, so the code gives it to whoever reads it; hiding it from the screen is what was asked.
  - **An earlier course** is raced for its record («🏁 Correr por el récord»; `CH.pick`, `stage()`): the cover's card
    says «Archivo · sin puntos», the run goes to that course's boards of this week and of all time, never to a closed
    round's, nor to Rankings (`rankedEntry` takes the week's course only).
  - **«Tu auto» in two columns** under the same flag (`liveryColumns`: the page's markup stays, its pieces move): the car
    on the left (a tap on it opens the card too; open, also from above and where its name goes), the rest on the right.
    Open it is 538 px tall at 502 and 412 px (686 before) and 574 at 320 (743).
  - Not built yet: the «mayor mejora de la semana» award (it needs a run's first time of the week, which is not kept), and
    where «Amigos» goes. `flags-held.json` holds the flag off for the other scripts.
- **The generator** draws each venue by its `LAYOUT` (`drift-tracks.mjs --venues`, into `circuits-venues.js`);
  `--check` checks them with the rest.
- **Médanos del Alba as long as Lomas Suaves** (the owner, 2026-12-09: its ace raced it in 1:15, «que el valor del tiempo
  del as sea similar al de lomas suaves», 1:35, «cuidado con que al agrandarla la pista quede muy fácil … angosturas,
  curvas cerradas, lomas»): a lap of 2 000 to 2 200 m (1 600 to 1 950 before), a hairpin, a chicane most laps,
  longer straights with two narrows (`duneNarrows`), dunes up to 14 m (9 before). v01 is now 2 065 m: the ace 1:33.6
  (Lomas Suaves 1:35.0), 6.3 tight bends a minute and 4.1 hits for the intermediate (Lomas 5 and 2.8). Only v01 was
  written again: a full `--venues` today also redraws Lago Dorado, which was left as it was.
- **Medals per course** (`medals.js`, by `drift-medals.mjs`): gold is the expert's time; silver and bronze are
  shares of it solved so the intermediate scores 81 and the novice 70 on average over 120 seeds, on every course
  (the 40, the specials, Isla Mercenario, the venues). `medals.test.mjs` checks 24 other seeds: on each of the 🔧 panel's
  courses every level scores the same within 3. `result.js` scores 100 gold, 81 silver, 70 bronze, linear between.
- **As hard to drive everywhere** (D-635; the owner: «no solo por tiempo, sino también por gravedad de curvas … el
  derrape es parte crítica»): `tools/generators/drift-difficulty.mjs` measures a course by its tight bends a minute (red and sharp pace notes
  over the expert's time), the expert's share of the race drifting, and the intermediate's turbos and hits a minute.
  Every course of the 🔧 panel keeps inside the band the rally's 15 courses span (tight 3 to 9.5, drifting 52 to
  76 %, turbos 5 to 11.5, hits 1.8 to 6.5: `drift-difficulty.test.mjs`); the generators draw to it narrowed 15 % each end.
- **Isla Mercenario** (`mercer`, the real Mercer Island until 2026-12-12; setting `island`, its own profile): the shore road traced from the island's map,
  driven once and anticlockwise, so the lake runs along the car's right the whole lap; its long shoreline
  straights wind in coves (`drift-mercer.mjs` `COVES`) to the difficulty band. The look is the Pacific
  Northwest (the owner, 2026-12-04: denser houses and trees, black sand, tall trees, people, some beach): tall
  Douglas firs (`props3d.js` `fir`, 16–25 m) thick on both sides, a setting that may try more props per spot
  (`density` over 2.5), and big houses facing the road among them (`props3d.js` `house`), every 14–20 m on the
  lake side, inside a strip of 30 m (`scenery.js` `ISLAND`), and every 18–28 m inland. Past the strip, the water
  (the ground sinks under one flat lake, `scene3d.js`). Five or so beaches of black sand break the row where the
  road runs low (`ISLAND.beaches`, `waterOf().onBeach`): no house or tree, the ground down to the water from 7 m
  past the road, people on the sand. The
  Cascades across the water. Listed in 🔧 right after the four venues.
- **Isla Mercenario** (the owner, 2026-12-12: «renómbralo a Isla Mercenario … imitar un poco la geografía de Mercer
  Island»): the same course renamed (its id stays `mercer`, kept in the records), and three things of the real
  island's around it. **Mount Rainier** where it stands from the real island, always: south-south-east, 156° (its summit is 79 km south and
  35 km east of Mercer Island; until the owner asked to check it on the map, the same day, it stood to the south-west) (`backdrop.js` `LOOKS.island.rainier`,
  `RAINIER`): a broad stratovolcano 12.5° over the horizon, its rounded summit and long lower slopes, white with
  glaciers from a third up and a few thin cleavers of rock, no plume and no cloud in front of it, and alone (the owner, the same day: «Mount Rainier no está rodeado de montañas»): no massif of the range within 66° of it, only the low foothills (`alone`). Its ice is drawn
  unlit with its shading baked in: under the scene's afternoon sun, low in the west, the side the island sees was
  in shadow and read as grey rock; at sunset it takes the horizon's glow, at night it goes dark. **The highway**
  (`highway.js`, I-90's place; the owner, 2026-12-12: «la carretera pasa por debajo de la pista … una autopista de 3
  líneas por lado», and «no va bajo el agua, va siempre por sobre ella»): three lanes each way, east to west. It comes
  over the lake on a floating bridge (1.3 m over the water), goes down ramps under 5 % into a trench along the north
  face, its north wall 3.5 m past the face's barrier and its axis following the face's bends smoothed over 30 m (a
  straight one stood up to 21 m off and from the road only its far wall showed), passes under the circuit at the
  north-east and north-west corners (6.5 m under the lowest of the road there, a concrete slab under the circuit's
  road), and comes up again onto the lake westward: never a tunnel. Beside the north face its road is 4.5 m under
  the face's, so the car sees its traffic a level down: 120 cars, vans and trucks going both ways at 85 to 110 km/h,
  keeping right, drawn each frame near the camera. Its walls stand at least a parapet over what is beside them, the
  ground or the lake (where the trench passes by the shore at the corners they hold the water back); the ground's
  and the lake's grid cells it crosses are clipped round it (`groundAround`), and nothing grows on it or 6 m either
  side (`scene3d.test.mjs`). Until the same day's first version it ran 150 m south of the tip on a viaduct over the
  circuit. **The far shore**: north of the island, past the highway and 175 m of
  water, land with rows of firs, not raced (`highwayOf().land`, `northFirs`).
- `tools/e2e/drift/venues.mjs` opens one circuit of each of the eight settings (Isla Mercenario is the island's) with
  its own road; `--shots` races and shoots them at 390 and 320 px.

## Modos

One: alone (`solo`), on the week's course, a circuit or a special stage. `?test` plays the three-line test stage instead.

## Flujo

Cover (resume panel, then every choice above «🏁 Empezar» (the owner, 2026-12-01: «que el usuario pueda hacer todas las
configuraciones necesarias y luego simplemente presionar el botón Jugar debajo de ellas»): «Circuito» or «Etapa», the ghost's choice,
«🎨 Tu auto» (the owner, 2026-12-01): folded
to one row, the car turning in 3D on a turntable (`garage.js`, 7.5 × 4 rem folded, 3 rem high on a short phone with a smaller icon so «Empezar» stays above the fold at 320×568 and 10 rem high open; the camera stands back until
the car has room on every side, `distanceFor`: the owner, 2026-12-01, «limitado por los bordes») and what it carries («Azul · 7 ·
JAVIERA»), so «Jugar» stays above the fold; a tap opens it: the car turning as wide as the card, the car
from above, six colours, the number, and a line saying the flank carries the profile's name (never
typed: the owner, 2026-12-01, «solo permitas el nombre del usuario oficial … junto con la bandera
correspondiente»), painted as `font5x7.js` `carText` writes it (capitals, no accents, 12 characters,
whole words) after the profile country's flag; without a profile, no name and a link to make one. Then «📖 Instrucciones» and «👤 Entrar» in one row (`cover-dialogs.js`, as every cover; with that flag off, how to play folded). Under the three steps, **the thumb at work** (`how-demo.js`; the owner, 2026-12-01: «una pequeña animación que muestre cómo el dedo activa o desactiva el círculo … en una escena que muestre al auto derrapando y moviéndose»): the week's stage in the game's own scene, the expert driving it through the real engine, and over it the thumb's dot as a run draws it, smaller, low on the right, with no circle or red band round it (the circle was dropped from the demo on 2026-12-05): a 👆 presses and the dot shows (the car goes), follows the steering (full lock into a bend, the car drifts) and dips low to brake; on a straight the 👆 lifts for 0.9 s now and then and the dot goes (the car coasts). It runs only while it is on the screen (an `IntersectionObserver`), the rivals, the ranking and the footer) → the stage, the whole screen while racing, clear of the notch (the clock, «Vuelta n de 3»,
the standings, on the left right under the clock and the lap, with the pace note and the turbo's gauge under it in the top row, in the gap between the clock and ⏸ (the owner, 2026-12-02: «reorganizar los widgets superiores para que queden mejor alineados»; the table was 192 px down, under the note and the gauge) (no «👻 ±n,n s» under the clock since 2026-12-02, nor over the road at each gate since 2026-12-03: the table, always on, says it, the owner) (every car's place and its gap to the leader, worked out every frame from where the cars are on the road, so a pass shows in the table the same frame (the owner, 2026-12-01: «no dejes delay»; `standings.js` `HOLD` 0, `ghost.js` `gapAt`), a row sliding in 0.12 s; past the finish it grows into the middle of the screen with a pop, below the clock and the corner buttons with air around it (the owner, 2026-12-02: «se ve muy apretado hacia arriba»; the car by the pits still in sight under it), «🏁 Llegada», each car's final time and its gap to the winner, one line a car (the owner: «se agranda y toma una posición protagónica … con una animación»); a ghost that finishes does not stop on the line: it runs on along the road, easing, and fades out in 1.6 s (`ghostPose`; «la rebasan y luego, en movimiento, desaparecen»)), the pace note, the turbo's gauge, the minimap, ⏸, and 🔧 with a lab key; ⏸ and the phone's Back open the same pause, the stage under a dark veil, «Toca para seguir», «⏮ Reiniciar» and «Abandonar» (to the cover, the run given up: no «partida a medias» offered for it, the owner, 2026-12-02; only a run the page lost, closed or reloaded, is offered there) (the owner, 2026-12-02: «exactamente la misma interfaz»; `back-guard.js` `askWith`); a hint
until the first touch) → past the line the car rolls through the opening in the barrier onto the pits' apron and stops in its
box in front of the crew (the pits stand at the road's height and follow its slope along their length, their apron level with the road's surface, and the car's tyres stand on whichever surface is under them: the owner, 2026-12-03, «las ruedas se ven hundidas en el suelo»; until then the pits stood flat on the ground at the hangar's middle, up to 0.4 m off the road, and the car's base sat on the road's height, its tyres 6 cm into it; `scene3d.js` `pitZ`, `RIDE`; in full suits and helmets of the player's car's colour, 2026-12-01; race boots, sponsor patches, a wraparound visor, and in their hands the lollipop board, two wheel guns and a fresh tyre); behind them, the two who come to cheer the driver, one blonde and one black-haired, in the team's jacket over a short white skirt trimmed in its colour (the owner, 2026-12-03: «mini skirts, not pants»), hands on hips, then jumping with pom-poms when the car is in (`props3d.js` `pitFanMesh`) while the camera swings round (`finale.js`; a tap
skips it) → the result, kept simple (the owner, 2026-12-02: «simplifiquemos bastante bien para que quede
legible y fácil de entender»): over it the course's shape and name (as the cover's «Esta semana»; none on the test stage or a day's circuit), the time, the finish as a podium (the owner, 2026-12-05, «P1d»: 2nd · 1st · 3rd, each step the medal and the time inside, the name over it; the 4th and after in a ranking's rows under it, with the gap), the record (no medal line since 2026-12-05: «Medalla de plata» under a podium the player had won read as a contradiction, the owner; the time medals still score La Copa), «Jugar otra vez», Share through `compartir.js` (the time
and the squares against the record), the exit to the lab from `fin.js`, C-19. No score, no sum of the clocks,
no laps, no squares on the screen.

## The code

- `engine.js`: the pure engine (no DOM, clock or randomness): the car, the track built from pieces
  (12 m wide, its lines, its ramps, `walls` for the scenes), the barrier, the drift and its turbo, the
  air, laps, the rescue, the autopilot, snapshot and restore (`RUN_VERSION`: a run saved by an older
  engine is not resumed).
- `input.js`: the thumb and the keyboard into `{ steer, go, brake, drift }`; `steerOf`, `brakeOf` and
  `follow` are pure and tested in `engine.test.mjs`.
- `highway.js`: Isla Mercenario's highway (its trench and floating bridges, the slabs under the circuit, its lamps, its traffic) and the far shore north of it.
- `tracks.js`, `circuits.js`, `mercer.js`: the stages as data. The week's 12
  circuits come from `tools/generators/drift-tracks.mjs`, whose header has the
  standards (laps of 1 450 to 1 750 m, about 41 s for the intermediate, with 9 to 13 bends of 36 to 140 m beside its hairpin, chicane, sweeper, bridge or ford (11 to 14 bends until the rally turn),
  at most one under 42 m, the rights 45° to 110°: the owner, 2026-12-01, «dale más voluptuosidad a las
  curvas … curvas hacia la izquierda y curvas hacia la derecha … 40 o 45 segundos»; five bends or more
  each way and three «S»s or more (a bend answered by one the other way within 40 m), 45 m clear of
  itself, a jump a lap, people, the pits, a clean race by the autopilot and by the simulated expert);
  `--check` verifies the committed files. Mercer Island (the owner, 2026-11-28) is traced by
  `drift-mercer.mjs` (a lap of 3.6 km, raced once, its coves drawn to the difficulty band; «The venues» above),
  and is offered only in the 🔧 panel.
- `pacer.js`: the simulated drivers (what a person brings: delay, hand speed, shake, how much of the
  road they use, whether they brake and drift by hand). All three keep a finger down the whole lap.
  The game uses them for the ghosts and the medals; `tools/generators/drift-humans.mjs` prints what
  each gets, and `drift-humans.test.mjs` holds the game to it (measured on 2026-12-01 with the
  pickups: the expert laps in 34.4 s on the race clock since the rally turn's circuits, the intermediate 23 % and the novice 39 %
  slower; a driver who rides the barrier at every bend is 62 % slower, a thumb that never steers 2.65 ×).
  The expert and the intermediate go for the clocks (`grab`: they move over to a piece's side 60 m
  ahead).
- `pickups.js`: what lies on the road (its places from the circuit's shape, and taking it).
- `rivals.js`: the virtual drivers' ladder, which real runs are believed, and the choice of the three
  rivals; `board.js`: the circuit's board in Firebase (through the profile's store, `jugador.js`
  `almacen`, so tests and localhost use the test store).
- `relief.js`, `notes.js`, `ghost.js`, `result.js`, `minimap.js`, `finale.js`, `livery.js`,
  `cheer.js`, `audio.js`: as their headers say; each has its test.
- `patterns.js`: the car's design, a third choice under the colour and the number (the owner, 2026-12-04:
  «una dimensión de "pattern" … que una opción sea "liso"»): Liso, Píxel, Degradé, Atardecer, Holográfico,
  Llamas and Noche estrellada, each painted from the chosen colour (one colour a triangle in 3D, a 6 cm
  square from above), three prizes for the week's champion and one for beating an ace, shown locked (🔒, a tap says how to win
  them): Cuadros (a chequered tail), Dorado (gold, the stripes in the chosen colour) and Bandera (the
  profile's flag printed over the car, plain without one). Kept with the livery (`pattern`); a prize this
  phone does not hold (`juegos-de-salon:drift:prizes`) reads as plain.
  On a design the flag and the name on the left door sit on a dark strip (`car3d.js` `nameDecal`,
  `PLATE`), so the white reads on any paint (the owner, 2026-12-05: «siempre el nombre del usuario … se
  vea claramente»); the plain car has none.
- `champions.js`: who wins them (the owner, 2026-12-04: «hay que salir campeón 3 semanas para obtener los
  tres patrones. En orden sería: Cuadros, Dorado y Bandera»). A week's champion is the fastest time on
  that week's board, read once the week is over (a closed board takes no more runs, so each week is read
  once and kept, `juegos-de-salon:drift:champions`), from the week the boards began (2026-12-02). Each week
  won gives the next prize in that order. It hangs on the profile's `jid`, so a new phone with the same
  profile gets the same designs: nothing new is written. On the cover, a prize just won opens «Tu auto»
  with «🏆 ¡Ganaste una semana de Derrape! Desbloqueaste …». A locked one says which week wins it.
  **La Franja** (`franja`, patterns.js `ACE_PRIZE`), the fourth prize, is won by reaching the level «As» on
  any round of the championship (the owner, 2026-12-10, for Pancho, the first to beat an ace: «este diseño
  podemos hacerlo para todos los que le ganen a un as, y se va a llamar la franja», after the shirt of his
  club, the Universidad Católica). The car is white with the royal-blue band and its light-blue edges round
  the car from the doors' front over the roof, the bonnet stripes blue, and the club's crest on the roof in
  place of the number (`crestOf`: a white pennant, a blue cross, C D U C in red; the owner chose the full
  crest from five designs and two crest versions, 2026-12-10), in 3D (`car3d.js` `crestDecal`) and from
  above (`car2d.js`). `champions.js` `beatAce` reads the player's time on each round's week boards and
  compares it with that round's ace (season.js `levelOf`, the level the Circuitos tab shows: 3 % under gold,
  the old ace on round 1 of season 1) and the course's floor; a closed round's answer is kept on the phone
  (`juegos-de-salon:drift:aces`). It is unlocked, never put on the car (the owner: «que lo pueda escoger,
  no que quede preseleccionado»). Every prize just won, the week's ones too, is shown by `game.js` `celebrate`
  (the owner, 2026-12-10, on seeing the first version: the message under the designs, ~1,200 px down, was
  never seen): the cover's iridescent bubble over the folded «Tu auto» says it («🏆 ¡Nivel As! Ganaste La
  Franja», above the fold, «Empezar» still in view) and the folded car turns wearing the prize; opening the
  card rings the new design in yellow (`.nuevo`) and puts «🏆 ¡Llegaste al nivel As! …» under the designs,
  with the car still as it was.
  The champion's run must be one the car could have driven (the owner, 2026-12-05): its run on the board
  (`driftGhosts`) passes rivals.js `realistic` with the floor of the course's virtual drivers, as the
  rivals' runs do; a time that does not is passed over for the next of the ten fastest. The board is
  keyed by the built course (`buildTrack`: its length), as the game writes it.
  The ghosts race in their driver's design too (the owner, 2026-12-05: «los fantasmas corren con su color y
  pattern correspondiente para darle realismo a la imitación»): a run keeps `pattern` (and `co`, the
  country, for the flag) beside its `colour`, on the phone and on the board (rivals.js `encode`);
  livery.js `ghostPattern` reads it back (plain for an older run or a virtual driver), and each scene
  builds one car per colour and design (`ghostCarKey`), the plain ones with the world, the rest the first
  time they are drawn.
- `livery.js`, `font5x7.js`, `flagpix.js`, `garage.js`: the car's colour and number (kept) with the
  profile's name and country (`current()`: `{ colour, number, name, co }`), the 5 × 7 font the name is
  painted in (no textures: each run of pixels a quad), the flag as squares read off the phone's own
  emoji (none where the phone has no flag emoji), and the cover's turntable. On the car in 3D the flag
  and the name run along the left door, the number on the right door and on the roof (both doors
  without a name), all painted white straight on the body with a shadow of its deepest shade (no
  plates: «no … una especie de parche blanco», 2026-12-01), the roof's stripes stopping round the number;
  from above, the roof's number the same way.
- The renderer (`gl3d.js`), the realistic light (`realism.js`) and its crowd (`people.js`, `fans.js`) live in `public/assets/js/stage3d/` since 2027-01-01, shared so that another game can draw with them
  (the first, the lab's Once pasos): what is changed there changes every game that loads them.
- `scene3d.js`, `gl3d.js`, `car3d.js`, `props3d.js`: the game's view, from behind the car, on our own
  small WebGL renderer: the road (dirt or tarmac, above), with its lines, a red and white kerb and a steel rail on posts where it is paved (plain
  until phase V4 dresses the venue), the scenery behind it, white smoke from the rear tyres in a drift
  (soft puffs: a colour per corner of a triangle, no texture; a drift's cloud, smoke or dust, at 80 % of its old
  opacity, `SMOKE_OPACITY`, so the car and the road show through it: the owner, 2026-12-08; and thinner at a low
  charge, `DRIFT_DUST`: half the puffs before the first level and at level 1, 65 % at level 2, the full cloud at
  level 3, each puff fainter by as much, so a short drift no longer hides the car: the owner, 2026-12-09), sparks of the drift's level, sparks
  where the car slides along the barrier. The world (`buildWorld`) keeps three rules, which
  `scene3d.test.mjs` checks on every stage (2026-12-02, the owner: «look for rendering inconsistencies
  across the route»): the ground lies at least 6 cm under the road, its kerbs and verges (the 16 m grid's
  corners are lowered where a cell rose through it); both sides of the road are lit alike (the right side
  is the left mirrored and wound back, and a dirt road's shoulders and banks take one shade a step for
  both sides); a stream's water lies in its bed, laid on the ground's own grid 0.8 m under the ground as
  it would be without the bed, so it never floats and always meets its bank, each side running out 90 m
  or stopping short of another stretch of road, and a ford's stream runs on under the road, through the culvert of its stone bridge.
- `people.js` (shared, in `assets/js/stage3d/`), `pit-people.js`: the crowd and the pits' people in the realistic light.
- `scene.js`, `car2d.js`: the fallback for a phone without WebGL (decision 27: frozen): the road, its
  kerbs and barriers, the lines, the ramps, the cars and the scenery as plain shapes, from above, the
  map turning with the car. The same car as in 3D: one `TUNING` for both views.
- `tuning.js`: the lab's 🔧 panel (the circuit, the view, the thumb's travel, the car's values, the
  frame time, «Copiar valores»). It saves only on this phone.
- `game.js`: screens, the fixed-step loop, the HUD, pause, memory, the result.

## Protocolo de mensajes

None: one phone, no room, nothing sent but the usage signals (`trackStart`, `trackFinish`).

## Memoria (C-6)

The run is saved as it starts and at every line (`snapshot`). The page hidden pauses it («En pausa ·
Toca para seguir»). A reload offers «⏯ Hay una partida a medias»: Continuar puts the car back stopped
where it was saved, with the clock as it was. A run saved before v2 is not offered.

## Rankings

Not in Rankings yet: the ranking by time (decision 8) comes with phase C1 of the plan. The result calls
`finDePartida` as a game played alone, which counts nothing. Each circuit's own board (above) is the
game's, for the rivals; it shows only as the player's place on the cover and the result.

## Archivos

- `public/drift/`: the files above, `game.json`, `rules.js` (LOCALES), `style.css`, the tests.
- `tools/generators/`: `drift-tracks.mjs`, `drift-mercer.mjs`, `drift-humans.mjs` and their tests.
- `tools/e2e/drift/game.mjs`: at 375 (the 2D fallback) and 320 px (3D): the cover, real touch through
  the thumb (a finger down accelerates, sideways steers, the centre follows it, down brakes, a second
  finger drifts), full lock held into the barrier and the car keeps going, the test stage driven to
  the result by the autopilot, Back opening the pause, its restart, ⏸ and resume, a hit on the barrier, the stage filling
  the screen, and on a circuit's week (the pages' clock pinned to one; the stage raced in its own week) the ghost, the laps, the turbo's gauge, a pad driven over and its «⚡ ¡Turbo!», the pace note and the
  result; at 844×390 and 390×844, the horizon's backdrop and the car by the pits clear of the finish's table and on the screen; at 390×844 and 320×640, the cover's choice beside «Empezar» and kept, Horizontal turning the race from the countdown (the stage and its picture as wide as the screen is tall, a thumb steering and braking in the race's frame), the browser's own landscape, the cover upright again, and Vertical. `languages.mjs` checks the three languages. `look.mjs drift intro|stage|result`.

## Excepciones a los cánones

None.

- **No circuit of the day** (the owner, 2026-12-05: «Al ser la copa y uno al día, duelos one-off, podemos simplemente elegir aleatoriamente un circuito»): the day's pool of 28 (decision 20) is gone; the cup, a daily and Duels would race any course at random (La Copa and Uno al día through `cup/games/drift/engine.js` `generateDay`, Duels) (`tracks.js` `randomCourse`, seeded by the race so everyone in it gets the same). The 🔧 panel lists every course there is.

- **A new player's first car** (the owner, 2026-12-06): on a phone with no car chosen and no Derrape run kept, the car is a colour and a number at random (plain), kept at once (`livery.js` `firstCar`), and on that visit only a hint over «Tu auto» says «¡Personaliza tu auto aquí!» (the install invitation's iridescent border; gone at the first tap on the card). A player who already raced keeps their car, pink 17 included.

## Guests on the road (flyby.js)

Once a race at most, each at a random spot whose road ahead is open (`guestSpots`): Aletazo's bird hops across about 55 m ahead, coming in from behind, and flies on; Croc's frog hops across far ahead and sits by the road, standing on what is under it: the road's top where it crosses, then the ground's own height beside it (`guestFloor`; it took the car's height until 2026-12-09 and floated over Médanos del Alba's dunes, the owner; `scene3d.test.mjs` checks it on every track). The bird's height is counted from the road where it crosses too. At least one every race, both half the time (`GUEST_CHANCE`, a quarter of the road apart), never twice; once across, each goes only when the camera no longer sees it (the owner, 2026-12-06). 3D only. `?guest=bird` or `?guest=frog` shows one 2 s in.

## The making-of clip

`/making-of/` ("See it played") shows Derrape sideways (844×390, `public/making-of/clips/drift.mp4`), recorded by `node tools/generators/making-of-clips.mjs drift`: it picks the landscape orientation, starts the race and turns `window.__drift.autopilot(true)` on, filming nine seconds live from the chase camera. Rerun it if the car, the camera or the HUD change a lot.
