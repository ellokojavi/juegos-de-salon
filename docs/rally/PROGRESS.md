# Rally: where it stands

The one page a session reads to know what to do next, and the one it updates in every PR: tick the
phase, answer the decisions that were answered, add a line to the log. Keep it short; the design is
in the other files.

## Now

- **The arcade turn (v2)** ([v2/README.md](v2/README.md), the owner, 2026-11-30): a second review, with nothing taken as given, and a plan in phases V0 to V8: flat out on one finger, the drift by itself in every bend, barriers instead of trees and penalties, five rivals and a place, a race venue in three settings, effects, music, the first run. **Agreed by the owner on 2026-12-01** (decision 25: a time trial with one ghost, not the rivals). V0 is done: the look was shown in real screenshots (branch `mockups-drift-v0`). **V1 (flat out) is built and waits for the owner's feel round on its preview**; next, V2 (the start and the medals' texts) and V3 (the renderer). Nothing of it is built; `tools/generators/drift-v2-proto.mjs` is the measured prototype of its handling.
- **The redesign** ([redesign.md](redesign.md), the owner, 2026-11-28): the review, decisions 15 to 22 and the plan in phases A0 to C4. Layers A and B are built one PR per phase, in one go.
- **Next phase**: layers A and B are built (B1 · Your car the last); the owner plays them on the lab before the next round.
- **Code**: `public/labs/drift/` (spec: [docs/games/drift.md](../games/drift.md)), from [#1928](https://github.com/ellokojavi/juegos-de-salon/pull/1928).
- **Name**: Derrape / Drift / Derrapagem 🏁, id `drift` (decision 1)

## Phases

| Phase | What | Status | PR |
|---|---|---|---|
| 1.0 | Concept sign-off | done | [#1926](https://github.com/ellokojavi/juegos-de-salon/pull/1926) |
| 1.1 | Grey-box drive in the lab | done (the owner drove it, 2026-11-26) | [#1928](https://github.com/ellokojavi/juegos-de-salon/pull/1928) |
| 1.2 | The feel round | done (the owner, 2026-11-26: «Me gusta») | [#1940](https://github.com/ellokojavi/juegos-de-salon/pull/1940) |
| 1.3 | Stages | in progress: closed circuits of about a minute, their standards, the generator and the weekly rotation | |
| 1.4 | The look and the sound | in progress, before 1.3 (the owner's order): the look, crashes and lives in [#1941](https://github.com/ellokojavi/juegos-de-salon/pull/1941); forks, ramps, pads | [#1946](https://github.com/ellokojavi/juegos-de-salon/pull/1946) |
| 1.5 | Ghost, ranking, share, memory | not started | |
| 1.6 | The lab verdict | not started | |
| 2.0 | Renderer spike and decision | in progress: renderer A built (the recommended); its measurements on the owner's phone owed | |
| 2.1 | The second scene, grey | done, already dressed: a 2D/3D choice on the cover (the owner, 2026-11-27) | |
| 2.2 | The camera round | | |
| 2.3 | The world | in progress: road, forks, props, crowds, grandstands, hills, fog, baked shadows, the three settings; no elevation on the road yet | |
| 2.4 | Effects and the safety net | | |
| 2.5 | The verdict | | |
| 3.x | Increments, one at a time ([path-3-full.md](path-3-full.md)) | waits for 2.5 and the owner's pick | |
| A0–C4 | The redesign ([redesign.md](redesign.md)): its phases and their status are kept there | A0, A1, A2 built | |

Status is one of: not started, in progress, done, dropped (with the reason in the log).

## The owner's decisions

Ask only the ones the next phase needs, as one-tap choices, recommended option first. Write the
answer and its date here; a decision that sets a policy someone could undo also gets its D-n.

| # | Decision | Needed | Recommended | Answer |
|---|---|---|---|---|
| 1 | The name the player reads, in es, en and pt, and its emoji. The folder and id follow it (C-20). | before 1.1 | «Rally» in all three (then it joins `SAME_NAME`), 🏁. A name of our own, like Aletazo, is more in the site's voice if the owner has one. | **Derrape** (es), **Drift** (en), **Derrapagem** (pt), 🏁; id `drift`. 2026-11-25 |
| 2 | Where the clip came from, so the cover can credit the game that inspired it. | before 1.1 | Ask for the link. Unknown is an acceptable answer: then no credit. | Unknown: the cover credits nothing. 2026-11-25 |
| 3 | Stage length. | before 1.1 | 8 to 10 gates, 60 to 90 seconds. The clip's is 20 gates and about three and a half minutes. | The recommended: 8 to 10 gates, 60 to 90 seconds. 2026-11-25 |
| 4 | The view: the world turns so the car points up, or the map stays fixed. | in 1.2, by playing both | The world turns, damped. | **The world turns** (the follow view): the fixed map «no anda bien», the owner, 2026-11-26. **Then the fixed map** by default: «que la cámara esté con mapa fijo», the owner, 2026-11-27 |
| 5 | Controls: two halves with auto-throttle, or something else. | in 1.2, by playing | Two halves, auto-throttle. | Not auto-throttle (the owner, 2026-11-26: it pulls all the time and braking into a bend is impossible). **Wheel and pedal** (default), with one finger in 🔧; the brake held when stopped reverses. «Me gusta», 2026-11-26 |
| 6 | Penalties: a missed gate and a reset. | in 1.3 | +10 s and +5 s. | The recommended: +10 s and +5 s. 2026-11-26 |
| 7 | How often the stage changes. | before 1.3 | One stage a week, the same for everyone. | **One circuit a week**, the same for everyone. 2026-11-27 |
| 8 | Does the game record scores in Rankings? | before 1.5 | Yes: the table `drift`, score 0 to 100 against par, then time. | **Yes, by time** (the week's circuit). 2026-11-27 |
| 9 | The bar for the lab verdict. | before 1.6 | Half or more of the testers who finish a run start a second one in the same visit, over at least 10 testers. | |
| 10 | After 1.6: launch, iterate, park, or path 2. | at 1.6 | Depends on the number. | |
| 11 | The renderer for path 2: our own small WebGL renderer, or Three.js vendored. | at 2.0, with measurements | Our own. | |
| 12 | After 2.5: is 3D the default, an option, or parked. | at 2.5 | Depends on the number. | |
| 13 | The ghost raced by default. | before 1.5 | The next one up the ranking. | **The next one up the ranking**; the leader races their own record made faster. 2026-11-27 |
| 14 | How much faster the leader's ghost is than their record. | before 1.5 | 2 %. | **1 %**. 2026-11-27 |
| 15 | What the game rewards (the redesign). | at the review | The drift charges a turbo. | **The drift charges a turbo**, the time still ranks. 2026-11-28 |
| 16 | The main view. | at the review | 3D; 2D frozen as the fallback. | **3D**; 2D the fallback, in 🔧 to compare. 2026-11-28 |
| 17 | The controls for a first-time player. | at the review | Simple (one finger steers, auto-throttle, a second finger brakes and drifts) + Pro (wheel and pedal). | **Simple + Pro**, picked on the cover, one ranking. 2026-11-28 |
| 18 | The race's shape. | at the review | 3 laps of about 20 s. | **3 laps of about 30 s**. 2026-11-28 |
| 19 | Which mechanics stay. | at the review | Ramps, relief, forks without tokens. | **Ramps, relief and forks**; pads, lives, tokens and rain dropped. 2026-11-28 |
| 20 | How often the circuit changes. | at the review | Weekly for the ranking + a circuit of the day for La Copa, Uno al día and Duels. | **The recommended**. 2026-11-28 |
| 21 | The player's car. | at the review | Colour and number. | **Colour and number**. 2026-11-28 |
| 22 | Where it lives on the site. | at the review | Ranking with ghosts, Duels, La Copa, Uno al día. | **All four**. 2026-11-28 |
| 23 | The theme (v2). | before V0 | A · a racing circuit with cars, in three settings (desert, lakes, city at night). B · anti-gravity ships on a neon track. C · keep the rally look. | **A · the racing circuit with cars** (the owner, 2026-12-01: «Sigo tus decisiones salvo #25») |
| 24 | The throttle (v2). | before V1 | A finger on the screen accelerates; down brakes; lifted, it coasts. | **The recommended**. 2026-12-01 |
| 25 | The race (v2). | before V2 | Five rivals and a place, three grids by pace; the ranking still by time. | **A time trial with one ghost** (the owner, 2026-12-01: «Prefiero fantasma», after asking whom the player would race on a site with no live multiplayer). The rivals are parked in «Later». |
| 26 | Mistakes (v2). | before V1 | Barriers the car slides along; no off-road, no missed gate, no penalty, no reset, no reverse. | **The recommended**. 2026-12-01 |
| 27 | The 2D view (v2). | before V1 | Frozen as the fallback, same physics as 3D. | **The recommended**. 2026-12-01 |
| 28 | Music (v2). | before V6 | Yes, synthesised, a layer more each lap. | **Yes** (to be heard on the preview in V6). 2026-12-01 |

## Later (ideas that came up and are not in the current phase)

A feature that tempts a phase beyond its exit list is written here instead of built.

- Parked by the v2 plan: five simulated rivals replayed as cars that are passed through, with a place, three grids by pace and a slipstream (decision 25's recommended answer, not taken); forks (they left with the barriers), a real bloom pass, a replay after the finish, a second car body, weather, real-time shadows.
- The cover ranking's stand-ins (`cover-board.js` `standIns`, names borrowed from the all-round ranking on virtual times): remove once the circuits' boards have their own players, and before the launch.
- Tilt steering (the phone as the wheel): needs a motion permission on iPhone; try only if the thumb schemes fail.
- A handbrake on touch (today only the keyboard's space): if the feel round shows slides need it.
- From the owner's track ideas (2026-11-27), not built: shortcuts as risk and reward (the forks are a first step), climbs and descents (elevation: path 2 or 3), tyre wear and pit stops (a stage is 60 to 90 s), weather that changes during a stage.

## Log

Newest first. One or two lines: the date (Pacific), what happened, what changed in the design.

- **2026-12-01** · The owner: «agrega una vista de ranking a la portada (según el canon de portada). Usa data temporal de ranking de otros juegos para simular los top-3 contendores y dar una sensación más real de juego». Built (`cover-board.js`): the site's ranking panel under the rivals' line, the first three with medals and the player's own row with its place (the rivals' «Vas n.º» line went: one place on the cover); three stand-ins, the ladder's fastest, third and sixth virtual times under names from the all-round ranking (fixed per circuit), stand among the real times until the boards fill (Later).
- **2026-12-01** · The owner: «un countdown "3, 2, 1 a jugar!" con el estilo clásico de Juegos de Salón pero dentro de la vista del auto antes de partir. Los controles se activan al desaparecer el mensaje». Built: the shared countdown back (`COUNTDOWN` gone), its layer see-through over the stage with the game's name on a dark pill; control from the moment «¡A jugar!» has faded (0.9 s after it shows); «¡A correr!» became the site's «¡A jugar!» («Let's go!», «Bora jogar!», as La Copa).
- **2026-12-01** · The owner: «a small table always visible during the race showing the name and positions of the player and the ghost competitors, with their time differences from the leader … almost real time». Built (`standings.js`): a table on the left under the turbo, a row per car (the player «Tú», a real rival by name, a virtual one or the intermediate as «Fantasma», the record as «Tu récord»), ordered by the race clock at the player's point (ghost.js `gapAt`, so the clocks taken count and the order is the finish's if every car keeps its pace), the leader «Líder» and the others «+n,n»; worked out ten times a second, a car passes only by more than 0.05 s (no flicker), each row slides to its place.
- **2026-12-01** · The owner: «aumenta el detalle del equipo de técnicos que recibe el usuario al final para que se vean más realistas, así como también la gráfica del vehículo». Built: the crew in race boots with white soles, knee pads, sponsor patches, a black collar, helmets rounded in layers with a chin bar and a wraparound visor; one holds the lollipop board, two a wheel gun on its red hose, one a fresh tyre (`props3d.js` `CREW_HOLD`, held while calm); the car with ten-spoke rims, a centre nut and the tyre maker's lettering, a sun strip, a roof scoop, bonnet vents and pins, a fuel filler, a finned diffuser and red tow straps (`car3d.js`).
- **2026-12-01** · The owner: «público que saca fotos en las esquinas o algunas partes de la ruta con flashes, combinándolos con los que lanzan serpentina». Built: one fan in four is a photographer (`scenery.js` `fanPose`), a camera or a phone up to the face; each fires a flash (a white glow with a glint, 0.15 s) every 0.2 to 0.8 s as the car comes, faster the nearer (`cheer.js`); none with reduced motion.
- **2026-12-01** · The owner: «dale más voluptuosidad a las curvas … curvas hacia la izquierda y curvas hacia la derecha … 40 o 45 segundos … cambia el anillo de velocidad por un arco de velocidad». Built: 11 to 14 bends a lap (the rights 45° to 110°, five or more each way, three «S»s), laps of 1 450 to 1 750 m; the simulated intermediate laps in 41.7 s, the expert in 34.3, the novice in 48.1. A clock per 500 m (three or four a lap). The turbo ring became an arch over part of the road (5.2 m of 12, on the inside of the bend ahead: «para que un usuario que no pase por él no tenga el beneficio»), with chevrons; it stays standing.
- **2026-12-01** · The owner: «elegir entre dos opciones de fantasmas … los 3 mejores tiempos por sobre el tiempo actual del usuario del ranking general … si estoy en el primer lugar o el segundo lugar, combinar un usuario fantasma más profesional … con otros que sean reales … todo usuario tiene que ser realista». Built: the cover's choice is «Mi récord» or «3 rivales» (the default); each circuit's board in Firebase (`driftTimes`, `driftGhosts`); the rivals the three times just above the player, filled by virtual drivers (22 simulated drivers from the novice to a new ace, raced through the real engine on the phone, none faster than the ace, who is 1 % faster than the expert on most circuits: the car's ceiling); a real run believed only if the car could have driven it. Up to three ghosts race, named; the HUD's gap is to the one just ahead.
- **2026-12-01** · The owner: «objetos en el camino que permitan hacer una aceleración o bien ganar tiempo, por ejemplo, menos 10 segundos o menos 5 … Veamos la cantidad y el tipo de incentivo correcto», and another incentive. Built (`pickups.js`): two cyan clocks of −1 s and a gold one of −3 s (at the tightest bend's exit, by the outer kerb) a lap, a turbo ring on the longest straight, the race clock less what was taken; the streak, each turbo with no hit between burning 20 % longer up to 60 %. −10 and −5 s were turned down: the medals were 7 and 11 s apart. The simulated expert and intermediate drive for the clocks, so the medals count them; measured, the intermediate now finishes 28 % and the novice 42 % behind the expert, and the medals moved to 25 and 40 %.
- **2026-12-01** · The owner: the pit crew in the car's colour; the numbers and the name «no … una especie de parche blanco» but blended into the flanks; «solo … el nombre del usuario oficial … junto con la bandera»; the choice kept for every visit. Built: white decals with a deep-shade shadow straight on the paint (no plates, band or roundel; the roof's stripes stop round its number), the profile's name and its country's flag (the phone's emoji read back as coloured squares: the renderer has no textures) instead of a typed name, the crew's suits and helmets in the car's colour.
- **2026-12-01** · A tester: «se torna un poco aburrido en la segunda vuelta», «cuando uno choca… no sé si baja la velocidad lo suficiente», «el control es difícil». Measured with simulated drivers: a thumb that never steered finished only 1.6 × slower than the expert, and full lock without braking matched him. Built (the owner chose 1 to 3 and a toggle for 4): two laps; a hit costs more (`wallMu` 0.8, `wallFlat` 0.3, `stun` 0.6, `wallDrag` 8) and the car straightens itself half as much (`assist` 0.6); the purple turbo burns 2 s; medals 12 % and 20 % behind the expert (the intermediate and the novice went from 7 and 14 % behind to 12 and 20 %); a second way to steer, the finger's place across the stage, in the 🔧 panel to compare.
- **2026-12-01** · The owner: «Tu auto» above «Jugar», the name on one side of the car and the number on the other and on top, a view from above and one turning in 3D. Built: the widget folds to one row (the car turning, what it carries) so «Jugar» stays above the fold at 320 × 568 (opened it shows both views and the choices); the name starts as the profile's; a 5 × 7 font paints it in 3D. The cover's lead lost «el reloj» to fit (es, en, pt).
- **2026-12-01** · After V1 the owner drove it («Me parece muy bien cómo está»): the turbo fires as a reward (a burst, a camera kick, its name), the thumb's travel 85 px (#2030). Then: «más curvas hacia los dos sentidos», «las pits no debiesen tener barrera», crew «con cascos y trajes de cuerpo completo». The circuits now have three bends or more each way and two «S»s a lap (they were nearly all left-handers: 5.7 left and 0.2 right a lap); the barrier opens onto the pits' apron and the car parks in its box; medals 7 % and 14 % behind the expert.
- **2026-12-01** · V1 · Flat out, built: the engine's new car (a direction and a speed, the wheel gets a share of what the tyres hold, a finger down is full throttle), the drift by itself and its turbo, a kerb and a barrier each side that the car slides along (no off-road, penalty, reset, reverse, solid trees, forks, animals or gravel), one thumb for controls, 40 circuits drawn again for it (laps of 950 to 1 200 m, 12 m wide, bends of 36 m or more), Mercer Island larger, the simulated drivers and their calibration redone, medals at the expert's time and 4 % and 9 % behind it, the 2D view cut down to a fallback. Measured: the simulated intermediate's median speed went from 22 m/s of 62 to 42 of 44, and it drifts 25 % of the lap where it never did.
- **2026-12-01** · Decision 25 answered («Prefiero fantasma»): the race stays a time trial against one ghost; the plan's V2 becomes the start lights, the clean landing and three medals by time (gold the simulated expert's, silver the intermediate's, bronze the novice's). V0 shown: five screenshots of the `lakes` setting beside today's (branch `mockups-drift-v0`, with the spike's patch and what it taught in look.md §0).
- **2026-12-01** · The arcade turn agreed, but decision 25: the owner takes the recommended answer to 23, 24, 26, 27 and 28 («Sigo tus decisiones salvo #25») and asks whom the player races without live multiplayer. V0 (the look) starts; V2 waits for 25.
- **2026-11-30** · The arcade turn proposed (the owner: «un análisis exhaustivo … cambios radicales … un plan con altísimo detalle»): [v2/](v2/README.md), nine findings measured on main (the intermediate driver's median speed is 22 m/s in a car that tops 62; only the expert ever drifts), six decisions asked (23 to 28), phases V0 to V8, and a prototype of the new handling where every simulated level drives at 40 m/s or more of 44 and finishes every circuit.
- **2026-11-30** · Paved, with hills (the owner: «Elimina todas las pistas de tierra, de derrape. Solo déjalas en cemento… que haya subidas y bajadas, y no solamente pequeños bumps»): every circuit and fork is asphalt, each climate with its own asphalt road; hills and valleys take turns round the whole lap (9 to 25 m from bottom to top, grades up to 9 %), jumps on top. The 3D road is drawn in narrow strips so it stays clean on bends that climb. Circuits, Mercer Island and paces recalibrated; the 🔧 top speed is asphalt's.
- **2026-11-30** · More control cornering at top speed (the owner: «hoy el auto casi siempre choca con las barreras»): a slide on the grip now scrubs speed (1.5 × the grip, 0.15 before) and the throttle cannot push while the tyres slide, from 12 m/s up; turning harder slows the car and tightens its line. A driver overcooking every bend: 9–11 crashes a lap → under 0.4. Circuits, Mercer Island (same shore, its features placed again; its generator now holds the tests' standards for forks, ramps and the marshal) and paces recalibrated.
- **2026-11-29** · More control slowing down (the owner: «tiende a irse muy descontrolado hacia adelante»): engine braking off the throttle (45 → 20 m/s in 3.5 s instead of 14), a stronger brake (24 m/s²) that is full a quarter sooner on the circle, its deeper red showing where. Circuits and paces recalibrated.
- **2026-11-28** · A4 · Laps and pools: every circuit raced three times, about 30 s a lap (races of 78 to 90 s, 4 or 5 gates a lap); a weekly pool of 12 and a daily pool of 28, the day's loaded only when needed; the HUD counts the laps, shows each lap's time (the best in gold) and the split against the ghost at every gate. A short lap has room for a ramp or a fork, so the pool takes turns; a ramp's room is its flight at the speed the car really takes it.
- **2026-11-28** · A5 · Sound: `audio.js` synthesises the race with Web Audio, no file to load: an engine through six gears whose pitch drops at each change, the skid as the tyres slide (louder drifting), gravel under the tyres, a crowd swelling past the stands and fans, and a whoosh for the turbo, a blip per drift level, a thump on landing and a crunch on a crash. It follows the site's sound switch and is silent while paused or off the stage.
- **2026-11-28** · A6 · Result and share: the result lists the three laps (the best in gold) and a score from 0 to 100 against par (100 at gold, 70 at bronze), and shows one square per stretch, a line a lap: 🟩 as fast as the record or faster, 🟨 under 0.3 s slower, 🟥 slower or a gate missed (against the intermediate until there is a record). The share carries the score and the squares. A ghost now keeps the race clock at each gate.
- **2026-11-28** · B1 · Your car: a panel on the cover, under the rules, picks the car's colour (pink, red, orange, green, blue or black) and its number (1 to 99, typed or with − and +), kept on this phone and drawn as the car races. Both views paint it: the number on a white roundel on the roof in 2D, on the doors in 3D; the record's ghost is the same car; the minimap's dot takes the colour.
- **2026-11-28** · Reverse on Pro (the owner: «el modo avanzado de control no permite reversa»): the pedal reached full brake only 75 px down, so a short slide backed the car up too slowly to feel; it now reaches full brake, and stopped full reverse, 45 px down (`PEDAL_TRAVEL`), and its gauge shows «R» while backing up.
- **2026-11-29** · One circle (the owner: «convierte el control simple de derrape a un elemento de control circular … elimina además el control avanzado»): one finger is the centre of a circle, up accelerates, down brakes and reverses, sideways steers; a second finger's tap drifts. Simple, Pro and the panel's other schemes are gone; the paces were solved again for it.
- **2026-11-28** · A3 · Simple + Pro: the cover offers Simple (the default: a finger held drives and steers, a second finger held brakes, a tap of it drifts; no drift starts by itself) and Pro (the wheel and pedal), kept for both views. The simulated drivers on Simple found the shape (a brake that drifted threw novices off the road) and a jump thrown into a gentle bend at turbo speed; jumps now need straight road over their flight (7 circuits drawn again). Both controls calibrated and tested.
- **2026-11-28** · A2 · The drift turbo: one finger more is the handbrake; pulled into a bend it starts a drift the car holds (the wheel's path up to 1.25 × the grip, its nose 18° ahead); drifting charges three levels and straightening on the throttle fires a turbo of that level (gauge, sparks, flame in its colour). The expert driver drifts (gold needs it); paces solved again.
- **2026-11-28** · A1 · Read the road: the 3D camera higher and further back, its view opening with speed; pace notes (direction and grade 6 to 1) about 2.5 s before each bend in both views; chevron boards outside the tight bends in 3D; the stage fills the screen, with ⏸ to pause and leave.
- **2026-11-28** · The redesign ([redesign.md](redesign.md)): a review of the game for the site, decisions 15 to 22, the plan A0 to C4. A0 built: boost pads, lives, tokens and rain gone (a crash only dents the car), 3D the default view with 2D in 🔧, the circuits regenerated (and checked to reach the pits).

- **2026-11-28** · The finish: past the line the car drives itself into the pits (a hangar with its crew) while the camera swings round to look at it; a flag marshal waves the chequered flag before the line, and grandstands line both sides before and after it. The result follows once the car stands still; a tap skips.
- **2026-11-28** · Dirt, paint and animals (the owner's list): the asphalt's lines stay put and look worn; gravel tops out 15 % under asphalt and slides more (grip 10, slower to straighten); smaller time tokens; dirt patches and tracks wherever gravel meets asphalt; two animals per circuit cross the road, a meeting costs a fifth of the speed and no life. Circuits regenerated, paces recalibrated.
- **2026-11-28** · The ghost's name and one ghost car (the owner: «un nombre arriba de él … si es que es una ruta real de un jugador real»; «me parece ver dos»): a real player's ghost shows their name in a pill over it, a simulated driver's none; in 3D the ghost was drawn see-through in one pass, so its far side and wheels showed through it like a second car, and it filled the screen when just behind the car: now one clean body, fading between the camera and the car.
- **2026-11-28** · Options B and C: medals per circuit (gold at the simulated expert's lap, bronze at the intermediate's, silver halfway) and a picker on the cover for who you race (my record, the intermediate driver, the expert).

- **2026-11-28** · The owner picked option A for more challenge: technical stretches. Every circuit now has chicanes, bends that tighten halfway round, a narrow stretch (5.2 m) and a bend whose grip drops at its apex; the pool was regenerated and recalibrated.

- **2026-11-28** · Gravel faster (the owner: «sigue estando demasiado lento en camino de tierra»): gravel pulls as hard as asphalt (`gravelAccel` 1), the drag only bites near the top speed (`dragPower` 3: 9 s to 58 m/s instead of 15), and its bends hold more (`gripGravel` 14); the autopilot's gravel speed is about 10 % higher on average and 13 % at the top. The circuits regenerated (still about a minute), the simulated drivers' paces solved again, and the air token raised to 4.2 m (a car at the top speed flew over it).

- **2026-11-27** · The owner: reward the player who takes a fork (a spinning «−10» that bursts and takes 10 s off), other such paths, and a ghost of an intermediate run to follow. Tokens on every fork (−10) and in the air past every ramp (−5, only flown fast); the pace driver's ghost until the player has a record. More challenge for skilled players: options proposed to the owner.

- **2026-11-27** · The car modelled like a real one (the owner: «Pule más el diseño del jeep: más realista»): `car3d.js` lofts the body through sixty sections with the arches cut in, a cabin with tumblehome and real glass areas, lamps, grille, exhaust, mirrors, wipers, a roof wing, a livery with the number 17 readable from both sides and rounded tyres with five-spoke rims and brakes; the 2D sprite follows its layout. Only the look.
- **2026-11-27** · The ghost, first part (the owner: «seguir la mejor versión de uno mismo»): your record on each circuit races you, see-through, with the gap on the clock and a dot on the minimap (`ghost.js`). Uploading, the ranking's next one up and the leader's 1 % faster ghost come next.
- **2026-11-27** · The owner: the forks were too short, pieces were not organically joined, and gentler bends were missing. The road now eases from piece to piece (`EASE`), most long straights bend into wide sweepers, and each fork is a second road of 220 to 400 m round a bend (a gravel cut or an asphalt sweep), its gates standing on both roads. Pool regenerated; the calibration holds.

- **2026-11-27** · The calibration (the owner: an expert in a reasonable time, an intermediate in 1.5× with no crash, a novice in 2× with no crash): simulated people on every circuit (`drift-humans.mjs`, held by its test). The steering got a curve (half as much turn for small thumb movements), ramps need about 155 m of straight after them, and crests 90 m.
- **2026-11-27** · The owner: relief on the road (hills, crests that throw the car, dips, whoops: `relief.js`), gravel as fast as asphalt but slower to get there, the fixed map by default, and the road drawn in one piece (2D ribbons, hairpins widening smoothly, no seams at forks or the start line).
- **2026-11-27** · The owner: circuits of about a minute, closed; the generation and rotation with written standards; then a ghost to beat (the next one up the ranking, or the leader's record made 1 % faster). Decisions 7 (one circuit a week), 8 (a ranking by time), 13 and 14 answered. Built: 12 generated circuits replace the three hand-made stages (core section 4 holds the standards).

- **2026-11-27** · The crowd comes alive (the owner: «movimiento al público … serpentina»): fans jump and throw their arms up as the car nears, grandstands rise in a wave, and each crowd bursts into confetti and streamers once per pass (`cheer.js`, both views; none with reduced motion).
- **2026-11-27** · A small map in the race's corner (the owner: «cuánto va quedando para terminar el circuito»): the circuit, what is driven in yellow, the car as a dot; 2D and 3D.
- **2026-11-27** · The car becomes a rally car (the owner: «una especie de auto de rally», before the track gets relief): `car3d.js` and the 2D sprite; the fans, trees, bales, rocks, bushes and grandstands get more detail (`props3d.js`, heights above a `z` for the relief). Positions and solids unchanged.
- **2026-11-27** · The owner: circuits of about a minute, closed; the generation and rotation with written standards; then a ghost to beat (the next one up the ranking, or the leader's record made 1 % faster). Decisions 7 (one circuit a week), 8 (a ranking by time), 13 and 14 answered. Built: 12 generated circuits replace the three hand-made stages (core section 4 holds the standards).
- **2026-11-27** · More definition everywhere (the owner: «Mejora notoriamente la calidad de todas las gráficas»): textured ground, shoulder and road and a detailed car sprite in 2D; lighting with highlights, grain, a modelled car and roadside tufts in 3D.
- **2026-11-27** · The owner on the 3D view: the camera no longer turns in reverse; one finger by default and acceleration 18 (3D only: each view now has its own values and controls, as path 2 allows); a top-speed control whose default sits at a quarter of its bar; the wheels turn as the car runs.

- **2026-11-27** · The owner asked for a higher top speed: 42/50 → 52/62 m/s (gravel/asphalt), accel kept at 10 (at 12 the car reached a bend faster and braking in it straightened the nose, which the e2e check caught). The lock now narrows up to a fixed `lockSpeed` (42 m/s) instead of the top speed, so the steering feels as before; the `split` stage's first straight grew 80 m to stay over 60 s.

- **2026-11-27** · The owner brought path 2 forward: «Hagamos esta versión 3D simplemente una variante del juego en la portada», to feel both. The cover offers «🗺️ Vista 2D» / «🚗 Vista 3D»; `scene3d.js` on our own WebGL renderer (`gl3d.js`, option A) draws the same stage from behind the car, and a phone without WebGL plays 2D. The owner is still not at ease with how the car accelerates, brakes, slides and turns: polished as we go.

- **2026-11-27** · The owner sent track ideas (layout archetypes, surface changes, rain, shortcuts) and said «Probemos en el juego», adding people and grandstands. Built in the lab, ahead of 1.3: a surface per stretch of road (`zones`), wet stages (`weather`), two stages to compare with the first (`split`, fast asphalt then technical gravel; `rain`, technical on wet asphalt), picked in 🔧, and crowds behind straw bales at tight bends plus grandstands at the start and finish. For 1.3: the generator can draw stages by archetype and with zones.

- **2026-11-27** · The owner removed the countdown for testing (three seconds on every change): `COUNTDOWN = false` in game.js; the clock already waits for the first throttle, and a resumed run now does too.

- **2026-11-27** · The owner: boosted, the car could not be steered, and a pad must be followed by a long straight. The grip now grows with the speed past the top, so a boosted car turns as at its top speed; a test holds every pad to 130 m of straight; the first stage's straights after its pads grew (S80 → S150, S100 → S170) and the hairpin fork lost its pad.

- **2026-11-27** · The owner's settings became the defaults (follow view, thumb travel 75 px, 40 m in view). For vertigo: top 42/50 m/s (was 30/36), accel 10, brake 20, side streaks. No dust on asphalt itself. New on the stages: forks (two on the first stage), ramps (fly, land unharmed) and boost pads. Design in core section 5.

- **2026-11-27** · The owner asked to turn harder: lock 32°/9° → 40°/14°, `overSteer` 2.2 → 3.0, grip gravel 9 → 11 and asphalt 14 → 16, `align` 2.5 → 3.0 (so a slide still ends in half a second). At 25 m/s the car now turns about two thirds faster.

- **2026-11-26** · The owner asked for faster reverse (now 14 m/s) and crashes: solid trees and rocks, 10 lives, an impact animation and progressive damage (dents, cracked glass, a dead headlight, a hanging bumper, smoke, a flame, a scorched shell). Design in core section 5; in 1.3 the stage generator must commit the solids with each stage.

- **2026-11-26** · Asked decision 7 (how often the stage changes), the owner answered «Mejoremos las gráficas primero»: 1.4's look goes before 1.3, decision 7 waits for 1.3. Penalties kept (+10 s, +5 s). The look: three settings with seeded scenery, a car with stripes and lights, tyre tracks, dust; the car is drawn over the props so a crown never hides it.

- **2026-11-26** · 1.2 done: the owner drove round 1 with the gauges, reverse and the closer camera and said «Me gusta. Continuemos con el desarrollo». The values in the code are the defaults.

- **2026-11-26** · Round 1, second change: the pressed thumb hid its own control (the owner). Each
  thumb's gauge is now drawn just above it, and the car shows the input (front wheels, brake lights).
  Then the owner asked for reverse (the brake held with the car stopped) and more zoom (50 m in view, was 70).

- **2026-11-26** · The owner drove 1.1 (exit met): the fixed map does not work, and auto-throttle is too
  restrictive (no braking while turning). Feel round 1: two new analogue schemes, wheel and pedal
  (default) and one finger; auto-throttle kept only to compare. Design changed in core.md section 6.

- **2026-11-25** · Phase 1.1 built: the grey-box drive in `/labs/drift/` (engine with 17 node tests,
  scheme A and keys, the 2D scene, the tuning panel, e2e). Design changed in core.md section 3: the
  plain grip model spun the car at full lock; the fix is described there and in `docs/games/drift.md`. The 1.0 PR had left this file's "Now" stale; fixed.

- **2026-11-25** · Phase 1.0 done: the owner named the game Derrape / Drift / Derrapagem 🏁 (id
  `drift`, so every code path in these docs now says `drift`), declared the clip's source unknown
  (no credit) and took the 8 to 10 gate stage. The plan folder stays `docs/rally/`.

- **2026-11-25** · The concept: the owner sent a clip of a low-poly 3D rally game and asked how hard
  it would be. Three paths written, path 1 recommended. No code.
