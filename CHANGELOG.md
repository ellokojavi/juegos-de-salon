# Changelog

## 1.59.57 — 2026-12-03
- **Derrape (lab): upright or sideways is chosen on the cover**, beside «Empezar» (a phone upright, a phone on its side). Horizontal turns the race itself from the countdown, so it works with the phone's rotation locked and never waits for a turn; the cover and the result stay upright. The «¿Cómo juegas?» window, «Gira tu teléfono» and the pill are gone (the owner: the turn screen got stuck).

## 1.59.56 — 2026-12-03
- **Derrape (lab): Horizontal no longer gets stuck**: a browser that never answers the full screen or the screen lock no longer holds «Empezar» (it gives up after 1.5 s and «Gira tu teléfono» comes); the turn is read from every signal a browser gives and checked every 0.4 s; still upright after 4 s, the note on the phone's rotation lock is lit.

## 1.59.55 — 2026-12-03
- **Derrape (lab) asks how you play, upright or sideways**: the first «Empezar» opens «📱 ¿Cómo juegas?» (Vertical or Horizontal, «No volver a preguntar»); Horizontal with the phone upright holds it sideways on Android or waits for the turn («Gira tu teléfono», «Seguir vertical»); upright, every fourth race a pill says it can be turned. Kept on the phone (`orient.js`).
- **Tests: a game's start steps stay the same in both e2e tables** (`tools/e2e/start-steps.test.mjs`): a path in `paths.mjs` that starts a game as `conformance.mjs` START does takes all of START's steps; the languages check had stopped on «¿Cómo juegas?», red on CI only.

## 1.59.54 — 2026-12-03
- **Derrape (Labs): the car parks on the pits' apron, not in it; broader mountains.** At the finish the pits stand at the road's height and follow its slope, so the car's wheels rest on the apron instead of sinking into it (and its tyres stand on the road everywhere, not 6 cm into it). The horizon's thin spikes become broad massifs with shoulders, lesser peaks, faceted faces and foothills in front, snow only on the highest; the volcano stays.

## 1.59.53 — 2026-12-03
- **Derrape (lab): no «👻 +1,2 s» over the road at each gate**: the standings table, always on, already says who is ahead and by how much (the owner).

## 1.59.52 — 2026-12-03
- **The making-of home screenshot is the real home page**: the carousel home with the profile pill, taken by `tools/generators/making-of-shots.mjs` with production's live flags instead of the e2e browser's held ones.

## 1.59.51 — 2026-12-03
- **Agents: `live-look.mjs` can look at a page sideways.** The new `--height` option, for example `--width 844 --height 390`, lets a landscape layout be checked on the live site the same way as a portrait one. Before, the tool always shot a phone held upright, and the session that checked Derrape's landscape finish had to write a one-off script.

## 1.59.50 — 2026-12-03
- **Derrape (lab): a volcano on the horizon, fords become small stone bridges, and the finish fits a wide screen.** Every course now has a horizon: a mountain range with snowy peaks (mesas on the plain at night), a volcano with its plume (glowing lava at sunset and at night), clouds by day and stars at night, the same for everyone on the week's course. A river no longer floods the road in pools: it runs under a small stone bridge, and the road humps gently over it without throwing the car. With the phone turned sideways, the finish's table stands at the left and the car at the right, never behind it; upright, the car stays on the screen and under the table as the camera turns at the end.

## 1.59.49 — 2026-12-03
- **Derrape (lab): the crowd throws from its hands, and the instructions explain the brake.** The owner asked for both.
  - Streamers and confetti now leave a raised hand and rise 1 to 3.5 m. Before, they shot 4 to 5 m up from above the heads.
  - A crowd raises its arms when it throws.
  - The grandstands throw out over the road instead of up through their roof.
  - The instructions now say: to brake, slide down until the dot touches the red of the circle, and if you let go you go straight.
  - The instructions' animation brakes as soon as its dot touches the red, as in a race.

## 1.59.48 — 2026-12-03
- **Derrape (lab): the dot touching the circle's red band always means braking.** The owner asked for it.
  - Until now the dot's centre had to reach the red, so the dot showed in the red a moment before the car braked.
  - Now the brake begins as soon as the dot's edge touches the red, and it is full when the dot reaches the rim.
  - A test checks this for every thumb travel the panel allows.

## 1.59.47 — 2026-12-03
- **Derrape (lab): the car sits higher on the screen, and the thumb's circle shows the brake.** The owner asked for both.
  - The car sits 10 % higher by default, giving up some sky, so the thumb rests under the car instead of over it.
  - The 🔧 panel's «Altura del auto en pantalla» slider changes it, from 0 to 24 %.
  - A special stage now draws road behind its start, because the raised view showed bare grass there.
  - The bottom fifth of the thumb's circle is red, so going there means braking. The dot enters the red as the brake begins.

## 1.59.46 — 2026-12-03
- **Derrape (lab): a thumb that slips down no longer brakes by mistake.** A tester braked without meaning to. When the default steering travel became 40 px, the brake also moved closer, to 22 px below the thumb, because it was measured as a share of that travel.
  - The brake now has its own travel of at least 85 px, so it starts 47 px down again.
  - A thumb moving sideways turns about the hand and also drops a little, so the brake ignores 0.4 of the sideways slide, up to 20 px.
  - A deliberate pull down still brakes.
  - `input.test.mjs` checks that the brake starts more than 45 px down whatever the steering travel.

## 1.59.45 — 2026-12-03
- **The making-of player screenshots show today's app**: the home page with its carousels and the Cup board and podium, retaken.

## 1.59.44 — 2026-12-03
- **The making-of learnings are the owner's eight**: context, taste, deciding, attention, team, mechanisms, narrow powers and test speed.

## 1.59.43 — 2026-12-03
- **Sessions see a change on the live site before saying it is live.** `tools/agents/live-look.mjs` waits for the release that holds a PR, opens the page on juegosdesalon.cl in the test browser with its own lab key, checks that the change shows and takes a screenshot; CLAUDE.md and docs/MERGING.md make it the step before telling the owner.

## 1.59.42 — 2026-12-03
- **The player agent plays before the push.** It runs with the usability and documentation agents on a local server of the worktree, so it no longer waits for the PR preview or loses the race to auto-merge, which deletes the preview (#2032 merged before its player agent could play).

## 1.59.41 — 2026-12-03
- **Derrape (lab): the two who cheer in the pits wear short skirts.** Under the team's jacket, a short white skirt trimmed in the car's colour instead of white trousers.

## 1.59.40 — 2026-12-03
- **Derrape (lab): the car accelerates by itself by default, and the crowd cheers you by name.** The default controls are now sliding to steer, the car accelerating by itself from the first touch, and a thumb travel of 40 px (a phone saved before gets them once, with the shipped car); the rules on the cover say so. The crowd's banner now reads «¡Vamos, [nombre]!» or one of five other cheers in each language, a different one on each banner and each run, held up by two fans instead of standing on the ground.

## 1.59.39 — 2026-12-03
- **The making-of Back button is just an arrow**: a round ↑ button, the height of the yellow Next one, at every width.

## 1.59.38 — 2026-12-03
- **The making-of timeline is up to date in eight steps**: it adds players' profiles and duels and the self-fixing factory, and folds the older steps.

## 1.59.37 — 2026-12-03
- **The making-of learnings are one block**: the two learnings sections (12 points) are now one of six takeaways.

## 1.59.36 — 2026-12-03
- **The making-of page has a way back**: a quiet ↑ Back button sits left of every yellow Next button and goes up one section (only the arrow on narrow phones).

## 1.59.35 — 2026-12-03
- **The making-of page has a design system section**: what it is, how it works, links to DESIGN.md and /labs/design/, and three screenshots of the components page.
- **The panel section shows the Width curve**: its Screens screenshot is now the chart of visit widths and its coverage table, from the real last 7 days.

## 1.59.34 — 2026-12-03
- **Retention ledger**: week of 2026-11-22 read (next-day return 52.5%, 39 players, within noise); no new proposal, the morning push proposed in #1895 already existed (tools/push/daily.mjs, D-230) during the drop weeks, so its hypothesis is falsified and no verdict is pending.

## 1.59.33 — 2026-12-02
- **Derrape (lab): a car off its shipped values is said on the cover.** The 🔧 panel's car values were kept on the phone, and a thumb scrolling the panel could nudge one without noticing: the car then drove slower for good. The cover now says «🔧 Tu auto no tiene los valores de fábrica», which values and their shipped ones, with «Volver a los de fábrica»; in the panel the car's values are folded away (open, and marked in yellow, when one is changed); and such a car's runs are not kept as a record nor go on the ranking.
- **e2e: a reused Chrome profile no longer serves an older page.** `cdp.mjs` `launch` empties the profile's HTTP cache, compiled scripts and service-worker copies at start (stored data kept).

## 1.59.32 — 2026-12-02
- **Derrape (lab): «Abandonar» gives the race up.** After leaving a race from the pause, the cover no longer offers «⏯ Hay una partida a medias» for it. A race the page lost (closed or reloaded mid-race) is still offered there to continue.

## 1.59.31 — 2026-12-02
- **Derrape (lab): «🏁 vs. 3 mejores» always has three cars to chase.** The choice «Los 3 de arriba» is now «vs. 3 mejores». A player faster than everyone on the board and every virtual driver used to race only their own record; now three virtual rivals run ahead of them, at random times 0.5 to about 5.5 % faster, each a little apart.

## 1.59.30 — 2026-12-02
- **Testers: «🔄 Cargar la última» shows only when there is something newer to load.** The «T» tab offered the button all the time. It now asks the site for its live version and shows the button with «🆕 Hay una versión nueva» only when a newer one is out; otherwise it says «Es la última». When the site cannot be asked (offline), the button stays, just in case.

## 1.59.29 — 2026-12-02
- **Derrape (lab): «◀▶ Lado del auto» no longer slows the car down.** A finger on a side of the car turned 0.3 of the lock at once, more than the 0.25 under which a drift lets go, so a finger at rest never ended a drift: the car went on sliding down the straights, losing speed, and its turbo came late. A touch now turns 0.15 (the panel's slider goes up to 0.2, and a saved 0.3 goes back to it), and sliding back toward the car eases the turn down to none without lifting.

## 1.59.28 — 2026-12-02
- **Derrape (lab): the 3, 2, 1 stops with the pause.** Pausing during the countdown (⏸, the phone's Back or the 🔧 panel) left it counting over the pause menu; now it goes with the race and counts again when the race comes back.

## 1.59.27 — 2026-12-02
- **Testers: the «T» tab says when a new version is out and loads it.** A phone could keep showing a page from before a release for up to 10 minutes, longer in an app left open. The tab now shows this page's version, a red dot and «🆕 Hay una versión nueva» when a newer one is live (checked when the tab comes up, when it is opened and when the page comes back to the screen), and «🔄 Cargar la última», which loads the page past every cache.

## 1.59.26 — 2026-12-02
- **Derrape (lab): a third way to steer, beside the car.** With the car accelerating by itself, «◀▶ Lado del auto» in the 🔧 panel turns the car toward the side of it the finger is on, at once, and harder as the finger slides up to 40 px further out; lifted, the car goes straight. A short bar above the finger shows how sharp the turn is, red while braking. «Giro al tocar al lado del auto» sets how much a touch turns at once.

## 1.59.25 — 2026-12-02
- **Derrape (lab): accelerating by itself, the brake begins further down.** A thumb turning hard also slides down and braked by mistake; with «Solo, desde el primer toque» the brake now begins at 55 % of the thumb's travel down instead of 30 %, and the 🔧 panel's «Freno al acelerar solo» moves it. The red band on the thumb's mark follows.

## 1.59.24 — 2026-12-02
- **Derrape (lab): the road's left half is no longer darker at the start on some phones.** The grain drawn on the ground and the road came out flat and dark wherever the world's coordinates were large for the phone's graphics chip, which at the start was exactly the left half of the road. It is now computed with small numbers only, and looks the same everywhere.

## 1.59.23 — 2026-12-02
- **Derrape (lab): a second way to accelerate, to try.** In the 🔧 panel, «Cómo aceleras» → «Solo, desde el primer toque»: the first touch starts the car and it accelerates by itself to the finish; the thumb only steers and brakes, and can be lifted on a straight and put down anywhere as a new centre. After a pause the car waits for a touch.

## 1.59.22 — 2026-12-02
- **Derrape (lab): «Mi récord» says what you race.** Under the choice of whom to race, «👻 Mi récord» now shows «Compites contra tu mejor marca: 1:23.3» in the same line the three rivals use, or that there is no time yet and you race an intermediate driver.

## 1.59.21 — 2026-12-02
- **Derrape (lab): the car takes a moment to swap sides.** Turning one way and then the other, the new turn builds up over a third of a second while the car's weight crosses over, so a counter-steer started early, as on a rally stage, no longer throws the car into the other barrier. Turning in from straight is as sharp as before.

## 1.59.20 — 2026-12-02
- Derrape (lab): the ranking of all time is back, as the first tab «Siempre»; «Semana» is the second and «Amigos» the third. A run goes on both the week's board and the course's board of all time.

## 1.59.19 — 2026-12-02
- **Derrape (lab)**: the ranking is the week's, a new board each week; the cover says «Esta semana: Lomas Suaves» with the course's shape, every course with a place name; «Tus rivales» sits under the choice and names the computers in words («Daddy y dos computadores con niveles distintos»), the 🤖 line gone; the car answers at «¡A jugar!», and a thumb held through the count drives at once.

## 1.59.18 — 2026-12-02
- **Derrape (lab):** the race's top widgets are lined up: the standings sit right under the time and the lap, and the next-bend arrow with the turbo bar moves up between the time and the pause button.

## 1.59.17 — 2026-12-02
- **Derrape (lab):** after a stage (start and finish in different places) the finish table stays on the road for 3 seconds before the result (a tap skips it); the 👻 gap under the clock is gone, since the standings already show it; and each ghost car now wears the colour its driver chose for that run.

## 1.59.16 — 2026-12-02
- **Derrape (lab): one race a week, no choice.** The cover no longer asks circuit or stage: each week everyone races the same course, a circuit most weeks and a stage from A to B now and then, all of a similar length and difficulty so a week's times compare with another's. The stages are longer, as long as a circuit's two laps.

## 1.59.15 — 2026-12-02
- **Derrape (lab): boost pads instead of clocks.** The road no longer takes seconds off: dark pads with glowing chevrons that slide forward give a turbo (short ones 0.7 s, the long one and the arch 1.5 s), placed only where the road stays straight long enough to use it and brake after. The time is simply the time from start to finish, so the result and the finish table show one line per car, and the rankings start from zero.

## 1.59.14 — 2026-12-02
- **Derrape (lab)**: the road looks the same on both sides (the right kerb, shoulder, bank and rail were drawn darker); the rivers under bridges and through fords lie in their beds and meet the banks, never floating over the ground nor crossing another stretch of road; earth and grass no longer show through the road in dips.

## 1.59.13 — 2026-12-02
- **Derrape (lab)**: a simpler result: the time, the medal, the finish table one line a car and the record; no score, sum, laps or squares.

## 1.59.12 — 2026-12-02
- **Derrape (lab)**: ⏸ and the phone's Back open the same pause, with «Reiniciar» and «Abandonar».

## 1.59.11 — 2026-12-02
- **Derrape (lab)**: the finish table sits lower, under the clock and the corner buttons, with more air inside; the car rolling to the pits stays in sight under it.

## 1.59.10 — 2026-12-02
- **Owner panel**: a solo game with difficulties now records its variant when it starts (`va` in its live record), so the difficulty table counts a game left halfway under its variant too (#1998). Nothing changes for players.

## 1.59.9 — 2026-12-02
- Usability round: the whole Cup, the practices and the demos pass; marketing review recorded (Sudoku «Coming soon» still behind the app).

## 1.59.8 — 2026-12-02
- Documentation brought up to date (no change for players).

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
