# Derrape v2: the arcade turn

> **Status: agreed by the owner on 2026-12-01; nothing built yet.** Decisions 23, 24, 26, 27 and 28
> took the recommended answer; decision 25 did not: the race stays a time trial against one ghost
> (the owner: «Prefiero fantasma»), and this plan is written for that. Written on 2026-11-30 after the
> owner asked (in Spanish) for «un análisis exhaustivo del juego Derrape» and «una serie profunda de
> mejoras que lo lleven a ser interesante, entretenido, visualmente atractivo y listo para ser probado
> y lanzado», with nothing in the game taken as given («date la libertad de proponer cambios
> radicales») and a plan detailed enough «para que tú u otro modelo de menor calibre pueda
> implementarlo». The phases are built one PR each. [PROGRESS.md](../PROGRESS.md) keeps where it
> stands.

This folder is the whole handoff. A session that never saw the conversation builds from here:

| File | What it holds |
|---|---|
| this page | What the review found, the game after v2, the decisions asked, the phases, the rules of work |
| [handling.md](handling.md) | Phases V1 and V2: the controls, the engine's new model, walls, circuits, the start and the medals, with every value and test |
| [look.md](look.md) | Phases V3 to V5: the renderer, the camera, the venue (the world), the car's animation, every effect, the HUD |
| [game.md](game.md) | Phases V6 to V8: the race's flow, sound and music, the first run, every text in three languages, the readiness list |

The earlier plans stay as history: [core.md](../core.md) (the engine's first design),
[redesign.md](../redesign.md) (2026-11-28: decisions 15 to 22, phases A0 to C4). Where this plan
contradicts them, this plan wins once the owner agrees to it; its phases C1 to C4 (ranking, Duels,
launch, La Copa) still follow, after V8.

## What the review found

Measured on `main` on 2026-11-30 (after the circuits were paved and given hills). The numbers come from
the simulated drivers the game is calibrated with (`tools/generators/drift-humans.mjs`), the twelve
weekly circuits, and the page itself at 390 px. Each finding names what causes it, because the fix
is to remove the cause, not to tune around it.

### 1. The car is a 223 km/h machine that people drive at 80

| Driver (3D view) | Full throttle | Braking | Median speed | Fastest it ever goes |
|---|---|---|---|---|
| Expert | 64 % of the lap | 23 % | 31 m/s | 65 m/s |
| Intermediate | 53 % | 28 % | **22 m/s** | **32 m/s** |
| Novice | 52 % | 23 % | 17 m/s | 27 m/s |

The top speed is 62 m/s (223 km/h). The median bend has a 47 m radius, which the tyres hold at
27 m/s; a lap of 830 m has 7.8 bends, one every 3.5 s for the expert. So the car spends its life
braking from a speed it barely reaches to a speed a third of it, on a road 7 m wide. The
intermediate driver, the one the bronze medal is set by, never goes past half the top speed.

How it got here: the first top speed was 42 m/s. The owner asked for vertigo, twice, and the real
speed was raised to 62 to give it. A faster car on the same road is harder to hold, and the next
three requests were all about control: braking (2026-11-29), bends at top speed (2026-11-30), the
barriers. **Real speed was bought to get the feeling of speed, and it was paid for in control.**
The feeling of speed comes from the view (finding 5), not from metres per second.

### 2. The game is called Derrape and most players never drift

The simulated intermediate and novice drift 0 % of the lap and fire no turbo: the calibration
accepted that only the expert uses the game's central mechanic (redesign decision 15). A drift needs
a second finger tapped at the right moment while the first one steers and holds the throttle. And
since the circuits were paved a drift shows little: sparks and tyre marks, no smoke (dust only rises
from gravel).

### 3. One thumb does three analogue jobs

The circle reads the same thumb for the throttle, the brake and the wheel. Steering hard moves the
thumb off its line and changes the pedal; easing the throttle moves the wheel. Four control schemes
in five days (two halves, wheel and pedal, Simple and Pro, the circle) each fixed the last one's
complaint and brought the next. The scheme is not the problem: a car that needs a precise throttle
and a precise brake cannot be driven well with one thumb, whatever the widget.

### 4. A mistake stops the game

A tree or a rock is a wall the car hits and loses nearly all its speed (bounce 0.3): 564 solid things
stand beside circuit c01, one in twenty of them within 4 m of the road's edge. Off the road the car crawls at 18 m/s. A
missed gate costs 10 s, a reset 5 s. For a first-time player every one of these is the same event:
the fun stops and they wait.

### 5. The view hides both the speed and the bend

- The camera's field of view is 58° **vertical**. On an upright phone that is 31° across: a tunnel.
  Speed is felt at the edges of the view, where things rush past, and the edges are not on screen.
  A bend's exit leaves the frame sideways as soon as the road turns.
- The camera sits 5.2 m up and 11 m back (raised in redesign A1 to read the road). From that height
  the ground flows slowly: a screenshot at 30 m/s and one at 57 m/s cannot be told apart.
- Nothing stands beside the road at regular steps (posts, lamps, a striped barrier), which is the
  cheapest speed cue there is. There is no speedometer.

### 6. The look is clean and has no face

One gradient for a sky, no sun, no horizon, one shader, particles drawn as hard hexagons, no light
that glows. The road's lines are separate strips laid 1 cm over the road: on a bend that climbs they
still break into stair-steps (the cause was halved on 2026-11-30, not removed). The three settings
differ by palette. Trees, rocks and people in flat colours without texture or shadow read as a
placeholder next to what phones show today.

### 7. The player races alone

A time trial against a see-through ghost and a number («👻 −0,4 s»). No rivals, no place in a
race, no overtake, no start ritual (the countdown is off). The result is a time in thousandths:
it means something only to someone who already cares. The finish in the pits (2026-11-28) is the one
moment with drama, and it comes after the race is over.

### 8. The complexity is spent where players do not see it

Two renderers that drive with **different physics** (`SCENE_TUNING`: the 3D car pulls at 18 m/s², the
2D one at 10, so their times do not compare). Fifty tuning values. Pace notes, forks, narrow
stretches, animals that cross, a reverse gear, gates that can be missed: each had its reason, and
together they are a rally simulator's list on a game played with one thumb for ninety seconds.

### 9. Not ready to launch

The renderer was never measured on a modest phone (phase 2.0 still owes it) and has no way to step
down when a phone is slow. The first run teaches with one long sentence over the road. The bar for
the lab verdict (decision 9) was never set. Ranking, Duels and La Copa (C1 to C4) are not built.

### What is good and stays

The engine is pure, seeded and tested, with a fixed step. The circuits come from a generator with
written standards, and simulated people check every one. Ghosts are recorded as poses. The sound is
synthesised, with no file. The car is well modelled and wears the player's colour and number. The
crowd, the grandstands, the pits and the flag marshal are built. The renderer is our own, 300
lines, and loads at once. All of it carries over: v2 changes what the car does and what the eye
sees, not how the code is made.

## The game after v2

**A one-thumb arcade time trial: always flat out, sliding through every bend, chaining turbos,
chasing a ghost over three laps, and never stopped by a mistake.**

| Pillar | Today | After v2 |
|---|---|---|
| **Flat out** | The thumb works the throttle and the brake. Typical speed: a third of the top | A finger on the screen is full throttle. Typical speed: 90 % of the top. The top is lower (44 m/s) and feels twice as fast |
| **The drift is the bend** | A second finger, at the right moment; only experts | Turn the thumb hard and the car drifts by itself, sparks and smoke, turbo on the way out. A second finger starts it sooner and charges more: that is the skill |
| **A mistake costs time, never the run** | Trees, off-road, penalties, reset | A barrier each side that the car slides along with sparks, losing speed. No off-road, no penalty, no reset button |
| **A race with a ritual** | A ghost and a gap; no start | Start lights and a perfect start to earn; the ghost drawn as a car with its name, the gap to it on a chip; three medals by time, set by a simulated novice, intermediate and expert, so the next one is always near; the finish in the pits |
| **A world with a face** | Three palettes | A race venue (kerbs, barriers, gantry, billboards, lamps) in three settings with a sun, a sky and a horizon; smoke, sparks, light trails, glow |

Before anything was built, a 100-line prototype of the new handling drove the same simulated thumbs
over the old circuits, widened and scaled by 1.3 (phase V1 then built it: the engine's own numbers,
on circuits made for it, are in [handling.md](handling.md) §6 and `docs/games/drift.md`):

| Driver | Lap | Median speed | Wall touches a lap | Drifting | Stuck |
|---|---|---|---|---|---|
| Expert | 25.9 s | 42 of 44 m/s | 0 | 56 % | never |
| Intermediate | 27.1 s (1.05 ×) | 41 | 2.0 | 30 % | never |
| Novice | 28.9 s (1.12 ×) | 40 | 2.8 | 24 % | never |

Everyone drives at speed, everyone drifts, everyone finishes, and six seconds separate the novice from
the expert over a race instead of forty: the three medals sit within reach of each other.

### A race, second by second

1. **The line.** The car waits under the gantry. Its lights come on one by one. The player's thumb
   goes down as they turn green: a perfect start, the rear tyres smoke, a turbo off the line.
2. **The first bend.** The thumb slides right. Past three quarters of its travel the tail steps out:
   white smoke, then blue sparks, then orange. The thumb straightens: the turbo fires, the lamps
   beside the road streak past, the speed reads 190.
3. **The ghost.** The see-through car of the player's record is two lengths ahead out of the bend;
   the chip reads «👻 +0,3 s», then «−0,1 s» in green as the car goes through it.
4. **Too fast into the tight bend.** The car runs wide and scrapes the barrier: a stream of sparks,
   a buzz in the hand, 30 km/h lost. It goes on.
5. **The crest.** The car flies, lands straight, and the landing gives a small turbo.
6. **«Última vuelta».** The music adds its last layer. «⭐ Mejor vuelta: 25.8».
7. **The line.** The marshal's flag, confetti from the gantry, the camera swings round as the car
   rolls into the pits. «1:18.432 · 🥈 · La medalla de oro es 1:17.610».

## The decisions

Asked together as one-tap choices and answered by the owner on 2026-12-01: 23, 24, 26, 27 and 28
with the recommended option («Sigo tus decisiones salvo #25»), 25 with the other («Prefiero
fantasma»). The specs are written for the answers. Numbers continue [PROGRESS.md](../PROGRESS.md).

| # | Decision | Chosen | Not chosen |
|---|---|---|---|
| 23 | **The theme.** | **A · Racing circuit, cars.** The car, the crowd, the pits and the marshal stay; the world becomes a race venue in three settings (a desert at dawn, lakes and a volcano at sunset, a city at night with neon). | **B · Anti-gravity ships** on a floating neon track: the most striking look for the least drawing, since glow and dark hide flat shapes, and a ship that slides needs no explaining. It throws away the car, the people and the pits, all asked for by the owner a week ago. [Appendix B](#appendix-b-the-anti-gravity-theme) lists what changes: the engine, the controls and the race are the same. **C · Keep the rally look**: only the handling and the race change. |
| 24 | **The throttle.** | **A finger on the screen accelerates**; sliding it down brakes; lifting it coasts. | Keep the circle (up accelerates): everything else in the plan still works, with the pedal's cost in finding 3. |
| 25 | **The race.** | **A time trial with one ghost**, as today (the owner asked whom the player would race on a site with no live multiplayer, and preferred the ghost). Phase V2 is the start lights, the clean landing and the medals. | Five simulated rivals replayed as cars that are passed through, with a place and a slipstream (the recommended answer). Parked in «Later». |
| 26 | **Mistakes.** | **Barriers the car slides along.** No off-road, no missed gate, no penalty, no reset, no reverse. | Keep trees and off-road: then the «flat out» pillar does not hold (finding 4). |
| 27 | **The 2D view.** | **Frozen as the fallback** for a phone without WebGL, with the same physics as 3D, drawing only the road, the barriers and the cars. | Drop it (a phone without WebGL reads «este celular no puede abrir Derrape»), or keep it at parity (every effect built twice). |
| 28 | **Music.** | **Yes, synthesised**, no file: a loop that adds a layer each lap, under the site's sound switch. | No music: phase V6 keeps only the sounds. |

Decision 9 (the bar for the lab verdict) is asked again at V8.

## The phases

One phase, one PR, all inside `public/labs/drift/` (D-395, D-617): nothing a player sees changes.
Every PR leaves a whole game that passes its tests. **F** marks a feel round: the owner plays the
preview before the merge (D-429), no auto-merge until they say so.

| Phase | What the owner can do when it is merged | Spec | Size | Builder |
|---|---|---|---|---|
| **V0 · Sign-off and the look** | Done, 2026-12-01: the decisions answered, and five real screenshots of the `lakes` setting beside today's shown as a link (branch `mockups-drift-v0`, with the spike's patch) | this page, [look.md](look.md) §0 | small | strong |
| **V1 · Flat out** **F** | Built, 2026-12-01; the owner's feel round on the preview decides its merge. Drive the new car on new circuits between barriers, with the scenery of today: full throttle on a finger, automatic drift, turbo, walls | [handling.md](handling.md) §1–§6 | large: the engine, the controls, the generator, the calibration | strong |
| **V2 · The start and the medals** | Start under the gantry's lights and earn a perfect start, land a jump clean for a small turbo, chase three medals by time | [handling.md](handling.md) §7–§9, [game.md](game.md) §1–§3 | small | any |
| **V3 · The renderer** | See the same race with a sky and a sun, a road without stair-steps, soft smoke, glowing lights; the game steps its quality down on a slow phone | [look.md](look.md) §1–§3 | large | strong |
| **V4 · The venue** | Race in three settings with barriers, kerbs, a gantry, lamps, billboards | [look.md](look.md) §4 | medium, mostly drawing | any |
| **V5 · Juice** **F** | Feel every event: the car leans and squats, smoke, sparks, light trails, speed lines, the new HUD | [look.md](look.md) §5–§7 | medium | any |
| **V6 · Sound and music** | Hear tyres, wind, walls, the start beeps, and the music if decision 28 says so | [game.md](game.md) §4 | small | any |
| **V7 · The first run** | Hand the phone to someone who never played and watch them finish a race without help | [game.md](game.md) §5–§6 | small | any |
| **V8 · Ready** | Read the measurements on three phones and the list of what is left; set the lab verdict's bar | [game.md](game.md) §7 | small | any |
| C1–C4 | Ranking and uploaded ghosts, Duels, launch, La Copa and Uno al día: as [redesign.md](../redesign.md) has them | redesign.md | | |

«Builder» says how much judgment the phase needs: «strong» phases change the physics or the
renderer's structure and need the most capable model; «any» phases follow a list.

Order matters: V1 first, because every later phase is tuned on the new speed and the new road.
V3 before V4 and V5, because they draw with what V3 adds. V2 can run beside V3 in another session
(it touches `engine.js`, `pacer.js`, `game.js`; V3 touches `gl3d.js`, `scene3d.js`).

## Rules of work

1. **Read first**: CLAUDE.md, [constraints.md](../constraints.md), `docs/games/drift.md`, then the
   phase's spec. Load the `game-change` skill, and `css-change` or `player-text` when the phase
   touches CSS or texts.
2. **A value in a spec is a starting value** unless it says «fixed». Tune it by the phase's own
   measures, inside the range given, and write the final value and why in `docs/games/drift.md`.
   A value changed outside its range, or a step skipped, is said in the PR's body.
3. **Every phase ends on its exit list**: each line is a test that passes or a number measured. A
   phase is not done because the code is written.
4. **Texts are given**, in three languages, in [game.md](game.md) §6. Do not write new ones without
   the `player-text` skill; the word for a track is «circuito» (never «pista», which is a hint, U-5).
5. **Nothing is tuned by eye alone when a simulated driver can measure it**: the calibration
   (`drift-humans.test.mjs`) is rewritten in V1 and holds every later phase.
6. **The camera stays calm.** The owner is sensitive to camera movement: no shake, no roll, no
   sudden cut, zooms under 15 %. Effects go on the car, the road and the HUD, never on the camera.
7. **What is deleted is deleted**: no dead flags, no «v1» files kept beside the new ones. Git keeps
   history.
8. **Each PR updates** `docs/games/drift.md` (what is built), [PROGRESS.md](../PROGRESS.md) (the
   phase's status and a log line) and its changelog entry, measures the screens it changed at 390
   and 320 px (D-570), and runs the drift e2e from its own worktree before the first push.
9. **A phase that finds the spec wrong** stops and says so in the PR instead of building around it.

## What stays out

As before: no live multiplayer, no upgrades, currencies or unlocks, no track editor, nothing that
costs per use. And from this review, parked in PROGRESS.md's «Later»: five simulated rivals with a
place and a slipstream (decision 25's other answer), forks, weather, a second car body, a replay after
the finish, real-time shadows, tilt steering.

## Appendix B: the anti-gravity theme

Had decision 23 been B (it was A), the engine, the controls, the circuits and the race would be the same,
and these parts of the plan change:

| Part | Theme A (cars) | Theme B (ships) |
|---|---|---|
| The vehicle (`car3d.js`) | The hatchback, kept | A new mesh: a wedge hull 4.4 × 2.0 × 0.7 m, two side pods, a canopy, a thruster ring at the tail. It floats 0.45 m over the road, bobbing 5 cm at 1.6 Hz, and banks **into** a bend up to 22° |
| Wheels, tyre smoke, skid marks | Kept, added | None. A drift shows as the thruster's light trails bending, and sparks of light where the hull nears the road |
| The barrier | A steel rail and tyre walls | A rail of light: an emissive strip that flares where the ship touches it |
| The road | Asphalt, kerbs, painted lines | A dark deck with emissive edge lines and arrow pads, floating: pylons under it, nothing beside it |
| Settings | `desert`, `lakes`, `city` | `orbit` (a planet below), `canyon` (red rock), `metropolis` (towers of light) |
| People, pits, marshal, animals | Kept (animals leave in V1 either way) | Dropped: banners of light and drones over the line |
| The sound's voice (`audio.js`) | An engine through six gears | A turbine: a continuous pitch from 180 to 520 Hz with the speed, no gears |
| The name | Derrape | Derrape still fits (a ship that drifts); the cover's 🏁 too |
| Cost against A | | V4 is drawn from nothing instead of dressing what exists (about twice the work); V5 is smaller (no wheels, no suspension, no smoke); `car3d.js`, `props3d.js`, `cheer.js`, `finale.js` and their tests are deleted or rewritten |

The honest case for B: with a renderer that has no textures and no shadows, a dark world of glowing
lines looks finished where a meadow looks unfinished. The case against: the owner asked for the
realistic car, the number on the doors, the crowd, the pits and the flag marshal within the last
week, and the audience of a parlor-games site knows what a car race is at a glance. Theme A's `city`
setting at night carries most of B's glow inside a world of cars, which is why A is recommended.
