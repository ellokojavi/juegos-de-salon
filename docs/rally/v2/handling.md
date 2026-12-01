# Derrape v2 · Handling, circuits and rivals (phases V1 and V2)

Read [README.md](README.md) first. This page is the spec of the two phases that change the engine.
Written for the recommended answers to decisions 24, 25, 26 and 27.

**The reference is running code**: `tools/generators/drift-v2-proto.mjs` is the new model in 100
lines with its simulated thumbs. When this page and the prototype disagree on a formula, the
prototype is what was measured; say so in the PR and follow it.

---

# Phase V1 · Flat out

**Goal.** The car is driven with one thumb at 90 % of its top speed by anyone, drifts by itself in
a bend, and slides along a barrier instead of stopping. Same scenery as today; the barrier may be a
plain grey rail (V4 dresses it).

**Touches**: `engine.js`, `input.js`, `pacer.js`, `finale.js`, `game.js`, `tuning.js`, `rules.js`,
`scene3d.js` and `scene.js` (the least they need), `tracks.js`, `scenery.js`,
`tools/generators/drift-tracks.mjs`, `drift-mercer.mjs`, `drift-humans.mjs`, every `*.test.mjs`
beside them, `tools/e2e/drift/game.mjs`, the regenerated `circuits.js`, `circuits-day.js`.
**Deletes**: `animals.js`, `junctions.js`, their tests and their uses.

## 1. The controls (`input.js`)

`read()` returns `{ steer, go, brake, drift }`.

| Field | Touch | Keyboard |
|---|---|---|
| `steer` −1…1 | The first finger down is the thumb. Its sideways offset from where it landed, over `reach` px (default 70), through the curve kept from v1: `x · (0.5 + 0.5 x²)` | ←/→ or A/D: −1, +1 |
| `go` boolean | The thumb is down and is not braking | ↑ or W held |
| `brake` 0…1 | The thumb's offset **down**: 0 until `BRAKE_FROM` (0.30 of `reach`), 1 at `BRAKE_FULL` (0.75). Up does nothing | ↓ or S: 1 |
| `drift` boolean | A second finger down anywhere (held), or for `PULL` 0.25 s after it taps (lifted within `TAP` 0.2 s), as v1's handbrake | Space |

- **The centre follows the thumb.** When the thumb goes further than `reach` sideways, the landing
  point moves with it (`x0 = x − sign · reach`), so turning back answers at once instead of after
  the overshoot is undone. The same downward past `BRAKE_FULL`.
- No finger: `go` false, the car coasts (§2). A run never starts or stops by touch: the lights do
  (phase V2; in V1 the clock starts at the first `go`, as today).
- The drawn circle stays as it is in V1 (its upper half no longer means anything: paint the whole
  ring the neutral colour and keep the red band below `BRAKE_FROM`). V5 redraws it.
- Removed: `pedalOf`, `DEAD`, `FULL`, `FULL_BRAKE`, `onPurpose`, the «R» gauge (`dr-backing`).
  `pacer.js` stops inverting the pedal.

## 2. The model (`engine.js`, the ground part of `step`)

The car has a travel direction `th`, a speed `v ≥ 0` along it, and a heading `h` that is only what
is drawn (and heard): `h = th + the slide's angle`. `vx`, `vy`, `speed` and `slip` are still written
each step (`vx = v cos th`, `slip = v · |sin(h − th)|`) because the scenes, the ghosts and the sound
read them. There is no sideways velocity to manage: that is the point.

Each step (`dt` = `STEP`, 1/120 s), in this order:

```
1. steer        car.steer eases to input.steer over steerTime
2. speed        top = TOP · (boost > 0 ? boostTop : 1) · (drafting ? draftTop : 1)
                brake > 0        v −= BRAKE · brake · dt
                go and no stun   v += (ACCEL · max(0, 1 − (v/top)²) + (boost > 0 ? boostAccel · max(0, 1 − v/top) : 0)) · dt
                otherwise        v −= COAST · dt
                the hill         v −= SLOPE · grade along th · dt          (relief.js, as v1)
                over the top     if v > top: v −= (v − top) · 2 · dt
3. the drift    (§3)
4. turn         most = min(LAT · (drifting ? driftGrip : 1) / max(v, 1),  v / R_MIN)      rad/s
                w    = −car.steer · most                                   (steer +1 is right: th falls)
                w   += ASSIST · wrap(tangent − th) · (1 − |car.steer|) · min(1, v/10)
                th  += w · dt
5. the cost     v −= (SCRUB · car.steer² · v/TOP + (drifting ? driftDrag : 0)) · dt
6. move         x += cos th · v · dt;  y += sin th · v · dt;  locate()    (idx, progress, side, tangent)
7. kerb, walls  (§4)
8. heading      lead = drifting ? dir · DRIFT_ANGLE · (0.6 + 0.4 |car.steer|) : −car.steer · GRIP_ANGLE · min(1, v/TOP)
                h eases to th + lead over 0.15 s (0.20 s as a drift ends)
9. the rest     the air and the relief (as v1), the turbo's clock, the lines and laps (§5), the rescue (§5), the clock
```

In the air (`car.air`): steps 2 to 5 do not run except `th += w · 0.3 · dt` (a little steering, so a
jump is not a sentence), and no walls are needed since jumps are on straights.

The wheel always gets what it asks for, up to what the tyres hold at that speed. The car never
slides straight on with the wheel turned: when the bend is tighter than `most` allows, it runs wide
and meets the barrier, which is the lesson. Turning costs a little speed (`SCRUB`), so a tidy line
is faster.

### The values (`TUNING`, one set for both views: `SCENE_TUNING` is deleted)

| Name | Start | Range | What |
|---|---|---|---|
| `top` | 44 | 40–48 | m/s on the flat with no turbo |
| `accel` | 14 | 12–18 | m/s² from rest, falling to 0 at the top as 1 − (v/top)² (0 to 40 m/s in about 5 s) |
| `brake` | 30 | 24–34 | m/s² at full brake |
| `coast` | 6 | 4–8 | m/s² with no finger |
| `lat` | 22 | 20–26 | m/s² sideways the tyres hold |
| `rMin` | 7 | fixed | m, the tightest turn at walking pace |
| `assist` | 1.2 | 0.6–1.8 | 1/s: how fast the car turns back along the road when the thumb is centred |
| `scrub` | 3 | 2–4 | m/s² at full lock at the top speed |
| `steerTime` | 0.10 | 0.08–0.15 | s from centre to full lock |
| `gripAngle` | 4° | fixed | how far the nose leans into a bend without drifting (a look) |
| `driftGrip` | 1.4 | 1.3–1.5 | `lat` × this in a drift |
| `driftDrag` | 1.5 | 1–2.5 | m/s² a drift costs |
| `driftAngle` | 22° | 18–26 | the nose's lead at full lock in a drift |
| `autoDrift` | 0.8 | 0.7–0.9 | the share of full lock that starts a drift by itself… |
| `autoHold` | 0.25 | 0.15–0.35 | …held this many s, above `autoSpeed` |
| `autoSpeed` | 0.5 | fixed | × `top` |
| `autoRate` | 0.6 | 0.5–0.8 | how fast an automatic drift charges against one started by hand |
| `driftLevels` | [0.45, 1.0, 1.7] | kept | s of charge to each level |
| `turboTime` | [0.6, 1.0, 1.5] | | s the turbo burns per level |
| `boostTop`, `boostAccel` | 1.2, 22 | | top × and m/s² while it burns |
| `kerb` | 1.5 | fixed | m of kerb between the road's edge and the barrier |
| `kerbDrag`, `kerbGrip` | 2, 0.9 | | m/s² and `lat` × on the kerb |
| `wallMu` | 1.0 | 0.8–1.3 | speed lost per m/s of speed into the barrier |
| `wallFlat` | 0.20 | 0.15–0.25 | the share of the speed any touch costs |
| `hardVn`, `hardLoss` | 12, 0.35 | | a hit harder than this m/s into the barrier costs this share more |
| `stun` | 0.35 | 0.25–0.5 | s without throttle after a touch |
| `wallOut` | 0.05 | fixed | rad the car leaves the barrier at |
| `gravity`, `slope`, `rampLift` | kept | | the air and the hills, as v1 |

Removed from `TUNING`: `topGravel`, `topAsphalt`, `gravelAccel`, `dragPower`, `topOff`, `roll`,
`maxOffDrag`, `wheelbase`, `lockSlow`, `lockFast`, `lockSpeed`, `gripGravel`, `gripAsphalt`,
`gripOff`, `handbrake`, `overSteer`, `align`, `scrub*` (the old three), `traction`, `gravelAlign`,
`offAccel`, `reverseAccel`, `topReverse`, `crashSpeed`, `crashBounce`, `driftSpeed`,
`driftStraight`, `driftHold`, `driftLetGo`, `driftBite`, `driftAgain`, `driftMin`, `driftEnd`,
`missPenalty`, `resetPenalty`, `resetAfter`. The 🔧 panel's sliders follow the table above.

## 3. The drift and its turbo

```
not drifting:
  hard  = |car.steer| > autoDrift and v > autoSpeed · top
  hold  = hard ? hold + dt : 0
  start when  hold > autoHold                       → rate = autoRate   (automatic)
        or    input.drift and |car.steer| > 0.3 and v > 0.4 · top   → rate = 1   (by hand)
  on start: car.drifting = sign of the bend (1 left, −1 right), charge = 0, event 'drift' { dir, auto }

drifting:
  charge += dt · rate            the level is how many of driftLevels the charge has passed; event 'charge' on each
  letGo   = (|car.steer| < 0.25 or the wheel is turned the other way) ? letGo + dt : 0
  end when letGo > 0.2, or v < 0.35 · top, or a barrier is touched, or the car is in the air
  on end:  level > 0 and go          → boost = turboTime[level − 1], event 'turbo' { level }
           level > 0 otherwise       → event 'lost'
           a barrier ended it        → event 'lost', no turbo
```

- A second finger during an automatic drift raises its `rate` to 1 from then on (the skilled way in
  is still worth it mid-bend).
- While drifting the wheel still steers the path: more lock tightens it (up to `lat · driftGrip`),
  less opens it, down to 0.25 where it ends. There is no counter-steer to learn.
- The turbo is `g.boost` s, as v1; a touch of a barrier ends it; the brake ends it.

## 4. The kerb and the barrier

`side` is the car's distance left of the centreline (m), `w` the road's width there.

- **Kerb**: `|side| > w/2 − 0.9` (a wheel off the asphalt): `car.surface = 'kerb'`, `v −= kerbDrag · dt`,
  `lat × kerbGrip`. Else `'road'`.
- **Barrier**: `half = w/2 + kerb − 0.9`. When `|side| > half`:

```
sg = sign(side);  d = wrap(th − tangent);  vn = v · sin(d) · sg          (m/s into the barrier)
put the car back at |side| = half
if vn > 0:
  v     = max(0, (v · cos d − wallMu · vn) · (1 − wallFlat − (vn > hardVn ? hardLoss : 0)))
  th    = tangent − sg · wallOut
  stun  = TUNING.stun;  boost = 0;  the drift ends and its charge is lost;  g.touches += 1
  event: vn > hardVn ? 'crash' { vn, side: sg } : 'scrape' { vn, side: sg }
car.scraping = sg while the car stays within 0.1 m of the barrier (the scenes' sparks), else 0
```

The barrier is two lines the engine never stores: it is `side` against `half`. `buildTrack` gives the
scenes the same lines as `track.walls = { left: [{x, y, e}…], right: […] }`, one point per
centreline point at `±(w/2 + kerb)`.

Removed: `track.solids`, `solidGrid`, `collide`, `car.hits`, the dents and the bonnet's smoke, the
off-road surface, `g.off`, `g.back`, `needsReset`, `reset` and its button.

## 5. Lines, laps, the rescue

- **Sector lines** replace gates: `track.gates` keeps its name and its places (4 or 5 a lap, the last
  is the finish), but a line is crossed by progress alone (it spans barrier to barrier). `g.missed`,
  the miss penalty and the `miss` event are removed. `gate`, `lap` and `finish` events stay.
- **The rescue.** `g.stall` counts the seconds the car is nearly stopped (`v < 3` with `go`) or
  pointing back (`cos(th − tangent) < −0.2`). At 2 s: the car is put on the centreline at its `idx`,
  `th = tangent`, `v = 12`, the drift and the turbo cleared, event `'rescue'`. No penalty: the two
  seconds are the cost. The scenes fade the car in over 0.3 s.
- `g.mode`: `'ready'` (V1: until the first `go`), `'play'`, `'done'`. After the finish the pits'
  driver (`finale.js`) takes the wheel as today; rewrite `park()` to return `{ steer, go, brake }`
  for the new model (aim at the stop, brake to arrive at 0): its test stays as it is.

## 6. The circuits (`tools/generators/drift-tracks.mjs`)

The same generator, proportioned for the new car. Changes to `pieces()` and the standards:

| What | v1 | v2 |
|---|---|---|
| `RADII` | 16, 20, 26, 34, 45, 60, 80, 110 | **36, 45, 58, 75, 100, 140** |
| Most a bend turns | 180° under 22 m … | 150° under 50 m, 110° under 80 m, 80° above |
| Tight bends (under 42 m) per lap | two hairpins under 22 m | **at most one** |
| Straights | 15 to 125 m | 25 to 175 m |
| Sweepers | 300 to 500 m | kept |
| Chicanes | 30 to 45 m radius, 22° to 34° | **60, 70, 85 m, 14° to 22°** |
| Tightening bends | from 45 m, to 0.6 of the radius | from 60 m, to **0.7** |
| Solved straights | 20 to 220 m | 20 to 300 m |
| Start straight | 60 m | **170 m** or more (110 m before the line's first bend, 60 m after the last one) |
| Lap length | 500 to 850 m | **950 to 1 200 m** |
| The race (`RACE`, the expert's three laps) | 78 to 90 s | **72 to 90 s** |
| Clear of itself (`clear`) | 30 m | **45 m** (the road is wider and has barriers) |
| Width (`ROAD_WIDTH`) | 7 m, 9 on hairpins, 5.2 narrow | **12 m everywhere** |
| Standard 5b (narrow stretch) | required | **removed** (`narrow`, `NARROW`) |
| Forks (standard 8) | on half the pool | **removed** (`forks`, `branches`; parked in «Later») |
| Ramps (standard 7) | on the other half | **one jump a lap on every circuit**: a ramp across the whole road, or a crest of the relief, on a straight with `rampRun` after it |
| Animals (11b) | one a lap | **removed** |
| Surface | asphalt | asphalt (the field is removed from stages, `zones` from the engine) |
| Standard 11 (the autopilot's clean lap) | no gate missed, no crash | no rescue, no hard hit |
| Standard 13 (the expert) | no crash, both views | no hard hit, at most one touch in two laps (one view: the physics is one) |
| Relief | hills and valleys, 9 to 25 m | kept |
| Pools | 12 and 28 | kept; regenerated |

- `engine.js` `autopilot` is rewritten on the new input (steer by pure pursuit, `go` always, `brake`
  only when the bend ahead is beyond what a drift holds at this speed, as the prototype's expert).
- **Mercer Island**: draw it again at a scale where its tightest bend is 36 m or more; if no scale
  passes the standards, take it out of `STAGES` (it stays in the 🔧 panel) and say so in the PR.
- The old ghosts and saved runs are for circuits that no longer exist: `ghost.js` already drops a
  ghost whose circuit's length changed; bump the saved run's version so `resume` ignores old saves.

### The simulated drivers (`pacer.js`) and the calibration

Replace `driver()` by the prototype's: it aims at the centreline ahead from where the car will be
when the thumb answers (delay, hand speed, shake and guess per level, kept from v1's `LEVELS`),
always on the throttle. The expert also brakes for what a drift cannot hold and starts its drifts by
hand before the bend. `PACES` is deleted: nobody chooses a pace any more, the levels differ by their
hands. `drift-humans.test.mjs` is rewritten to hold **these targets on the twelve weekly circuits,
three laps each, two seeds**:

| Target | Expert | Intermediate | Novice |
|---|---|---|---|
| Finishes every race with no rescue | yes | yes | yes |
| Lap, against the expert's | 24 to 29 s | 1.03 to 1.10 × | 1.08 to 1.20 × |
| Barrier touches a lap | under 0.3 | under 2.5 | under 4 |
| Hard hits a lap | 0 | under 1 | under 1.5 |
| Median speed | over 0.9 × top | over 0.85 × | over 0.85 × |
| Share of the lap drifting | over 40 % | over 20 % | over 15 % |
| Turbos fired a lap | 4 or more | 2 or more | 1 or more |

And one test more, the reason the barrier values are what they are: **riding the wall never pays**.
A driver told to hold full lock late through every bend (it touches the outside barrier on each)
laps at least 8 % slower than the intermediate.

## V1 · The steps, in order

1. `engine.js`: the new `TUNING`, `step` per §2 to §5, `autopilot`, `buildTrack` (width, `walls`, no
   forks, zones, narrow), `newGame`, `snapshot`/`restore` (new fields). Delete what §2, §4 and §5
   list. Rewrite `engine.test.mjs`: keep the tests that still mean something (determinism, the fixed
   step, the clock, laps, the relief's hills and jumps, the turbo's levels) and add those in the exit
   list.
2. `input.js` per §1 with its tests in `engine.test.mjs` (the functions are pure: `steerOf`,
   `brakeOf`).
3. `pacer.js`, `drift-humans.mjs`, `drift-humans.test.mjs` per §6.
4. `drift-tracks.mjs` per §6; run it; `--check` passes; `drift-tracks.test.mjs` updated.
5. `finale.js` (`park`), `scenery.js` (no `solids`; props keep 6 m clear of the barrier; the crowd's
   bales leave: the barrier is there), `relief.js` unchanged.
6. `scene3d.js`: draw the road 12 m wide with a 1.5 m kerb strip each side (red and white, 3 m
   steps) and the barrier as a grey rail 0.8 m high with a post every 4 m, from `track.walls`;
   sparks at `car.scraping`; white smoke puffs from the rear wheels while `car.drifting` (the dust
   emitter with a grey colour, on asphalt too); remove dents, the bonnet's smoke, forks, animals,
   junctions. Nothing else: V3 to V5 own the look.
7. `scene.js` (the fallback): the same road, kerb and barrier as lines, no forks, no animals. Remove
   what it draws for things that no longer exist.
8. `game.js`, `index.html`, `style.css`: remove ↺, the penalty chip, «R», the 💥 tag (a `'crash'`
   plays `SFX.hit` and a 60 ms buzz; a `'scrape'` a 20 ms buzz, at most one every 150 ms); the hint
   and the three rules from [game.md](game.md) §6; the HUD keeps «Vuelta n de 3».
9. `tools/e2e/drift/game.mjs`: rewrite the control checks for §1 (a finger down accelerates; sideways
   turns; down brakes; a second finger starts a drift; the centre follows the thumb), remove the
   reverse, reset, crash-into-a-tree and 2D-own-values checks, add «held against the barrier the car
   keeps moving and the run finishes».
10. Regenerate, run every test, the drift e2e, `landing-fold --only drift`, `look.mjs drift stage`
    at 390 and 320; update `docs/games/drift.md`, PROGRESS, the changelog. Delete
    `tools/generators/drift-v2-proto.mjs` once the calibration passes on the engine itself.

## V1 · Exit

- [ ] Every target of the calibration table holds, and «riding the wall never pays».
- [ ] `engine.test.mjs`: flat out from rest reaches 0.9 × top in 4 to 6 s; full lock at the top speed
      turns a circle of `top² / lat` ± 5 %; in a drift, of `top² / (lat · driftGrip)`; a thumb held
      past `autoDrift` starts a drift within 0.35 s and a centred thumb ends it within 0.3 s with a
      turbo; a 30° hit at 40 m/s leaves the car moving along the barrier at 12 to 24 m/s; held
      against the barrier for 10 s the car still makes progress; stopped facing back for 2 s it is
      rescued; no input for a whole run never throws.
- [ ] The generator's `--check` passes for the 40 circuits; a lap is 950 to 1 200 m, 12 m wide.
- [ ] One `TUNING` for both views; `git grep` finds no `gravel`, `solids`, `needsReset`, `reverse`,
      `branches` in `public/labs/drift/`.
- [ ] The drift e2e passes at 375 and 320; nothing off screen, no console error.
- [ ] **F**: the owner drives it on the preview. The questions to ask them, as one-tap choices: the
      speed (más / así / menos), the steering (más sensible / así / menos), the barriers (castigan
      mucho / así / poco), the automatic drift (así / solo con el otro dedo). Each maps to one value
      of the table (`top`; `reach`; `wallFlat`; `autoDrift`).

---

# Phase V2 · Never alone

**Goal.** The run is a race: a grid, lights, five rivals, a place, the slipstream, a table at the end.
**Touches**: `engine.js`, `pacer.js`, `ghost.js`, `game.js`, `result.js`, `rules.js`, `minimap.js`,
both scenes (the rivals' cars), `index.html`, `style.css`, the tests and the e2e.

## 7. The rivals

Five simulated drivers, the same for everyone on a circuit, recorded as ghosts when the run is armed
and replayed by the race clock. The car passes through them: they are never an obstacle.

| Box | Name | Number | Colour |
|---|---|---|---|
| 1 (pole) | Cóndor | 1 | black |
| 2 | Puma | 22 | orange |
| 3 | Zorro | 33 | red |
| 4 | Huemul | 44 | green |
| 5 | Pudú | 55 | blue |
| 6 | the player | theirs | theirs |

- The names are proper nouns, the same in the three languages. A rival whose colour is the
  player's wears white instead.
- **Three grids**, chosen on the cover where the ghost choice is today (never earned: any player may
  pick any): the same five rivals driving at three paces. Each rival's race time is a multiple of the
  simulated expert's on that circuit:

  | Grid (id) | es · en · pt | Cóndor | Puma | Zorro | Huemul | Pudú | Who it is for |
  |---|---|---|---|---|---|---|---|
  | `rookie` (the first time) | Novatos · Rookies · Novatos | 1.12 | 1.16 | 1.20 | 1.25 | 1.31 | A first race: the simulated novice (1.12) fights for the win, a real first-timer lands mid-grid |
  | `pro` | Pilotos · Drivers · Pilotos | 1.05 | 1.08 | 1.11 | 1.15 | 1.19 | The simulated intermediate (1.05) fights for the win |
  | `champion` | Campeones · Champions · Campeões | 1.00 | 1.02 | 1.04 | 1.07 | 1.10 | Cóndor is the expert itself |

  After a win the result offers the next grid («Sube a Pilotos»); the choice is kept on the phone.
  The circuit of the day (La Copa, Uno al día, Duels, later) always races `pro`. The measured prototype
  says why a fixed grid would not do: with one set of rivals the intermediate finishes 4th and the
  novice 5th on most circuits, and a real first-timer always last.
- **A rival's pace** is the expert's hands (clean lines) with its top speed lowered by a share `k`,
  solved by the generator for each circuit and grid by bisection until its race time is within 0.3 s
  of its multiple, and written in the circuit's data: `rivals: { rookie: [k1…k5], pro: […],
  champion: […] }` (`champion[0]` is 1). `drift-tracks.mjs --check` verifies them.
- **The grid's boxes.** The player's car is on the line (`s = 0`), as today. The rivals stand ahead of
  it in two staggered columns, 3 m left and right of the centre: box 5 at `s = 8` m, box 4 at 16, …
  the pole at 40. Everyone finishes at the same line after three laps, so a rival's head start is
  its box and nothing else (the solved times include it).
- `pacer.js`: `rivalGhosts(track, grid) → [{ ...ghost, name, number, colour, box }]`: for each
  rival, a run from its box with the expert's driver at its `k` and the seed
  `rival:<track.id>:<box>`, recorded by `recorder()` (poses every 100 ms: about 9 KB each in
  memory, never stored). About 60 000 engine steps in all: computed in slices of 8 ms between
  frames while the cover is open and again while the lights run, so «Jugar» never waits; if they are
  not ready at the green light the lights hold on amber until they are (measure it: it should not
  happen on a phone that draws the game).
- `engine.js`: `g.rivals` (set by the caller), and each step in play:
  `g.place = 1 + the rivals whose race progress at g.t is greater than the car's`; when it changes,
  event `'place' { place, was }`. A rival's progress and pose come from `ghost.js` `poseAt`.
  At the finish, `g.place` is fixed and `g.order` is the six finish times.
- **Test** (`pacer.test.mjs`): on every weekly circuit and grid the five finish in box order, each
  within 0.3 s of its multiple; built twice they are identical; the simulated novice finishes 1st to
  3rd on `rookie`, the intermediate 1st to 3rd on `pro`, the expert 1st or 2nd on `champion`.
- The medals are the place: 🥇 1st, 🥈 2nd, 🥉 3rd, kept per circuit and grid. `medalsOf` and the
  cover's «Mi récord / Intermedio / Experto» choice are removed. The player's own record still runs
  as the see-through ghost («👻 Tu récord»), outside the places. The score for La Copa (0 to 100) is
  `scoreOf` with the `pro` grid's Cóndor as gold and its Zorro as bronze.

## 8. The start

`g.mode` gains `'lights'`: the stage opens in it and nothing moves.

```
LIGHTS = [0.6, 1.4, 2.2]   s: the three ambers come on
GO     = 3.0               s: green, mode 'play', the clock starts at 0
g.lights += dt             (the caller starts counting 0.5 s after the stage is drawn)
thumbAt = the value of g.lights when `go` last became true (null while it is false)
at GO:
  thumbAt in [GO − 0.30, GO]            → start 'perfect': boost = turboTime[1], boostLevel 2
  thumbAt <  GO − 0.30                  → start 'early':   accel × 0.55 for 0.8 s (the wheels spin)
  go false: within 0.15 s after GO a thumb down is still 'perfect'; later, 'late' (nothing)
event 'start' { kind }
```

- The rivals start at `GO` with their own recorded starts (no perfect start for them).
- This replaces the shared 3, 2, 1 overlay (C-14's `cuenta-regresiva.js`) with the same rhythm drawn
  in the world; write the exception in `docs/games/drift.md` with this reason: the lights are part
  of the game (the perfect start), not a wait before it. The e2e waits `LIGHTS` out as it would the
  countdown.
- A run resumed from a save (C-6) starts in `'play'`, stopped where it was, with the rivals at the
  saved clock.

## 9. The slipstream and the clean landing

```
slipstream:
  for the nearest rival ahead within the cone:  4 to 28 m ahead along th, under 2.2 m to the side
      g.draft = min(1.6, g.draft + dt)
  outside any cone:                             g.draft = max(0, g.draft − 2 dt)
  drafting = g.draft > 0.6          → top × draftTop (1.06), accel + 4 m/s²;  event 'draft' when it begins
  leaving the cone with g.draft ≥ 1.2   → boost = 0.5 s, boostLevel 1, event 'turbo' { level: 1, draft: true }

clean landing:
  on 'land' after 0.35 s or more in the air, |car.steer| < 0.3 and go
      → boost = turboTime[0], boostLevel 1, event 'turbo' { level: 1, landing: true }
```

**Tests**: behind a rival at 10 m for 2 s the car is faster than alone by 4 to 8 %; beside it, not;
pulling out after 1.2 s fires the small turbo; a straight landing fires it and a turned one does not.

## V2 · The steps, in order

1. `drift-tracks.mjs` solves and writes `rivals`; `pacer.js` `rivalGhosts` and its test; `ghost.js`
   gains nothing (a rival is a ghost with a name).
2. `engine.js`: `'lights'`, the start, `g.rivals`, `g.place`, the slipstream, the clean landing; tests.
3. `game.js`: arm the rivals in slices; run the lights; the HUD's place and the chip to the car
   ahead ([look.md](look.md) §7 has the HUD: in V2 build it plain, V5 animates it); `'place'` plays
   `SFX.pass` when a place is gained; the minimap draws the rivals as dots in their colours.
4. Both scenes: the five cars from `carMeshes` with their liveries (3D: solid, fading to 35 % within
   6 m of the line from the camera to the player's car, as the ghost does; 2D: the car sprite).
   The gantry's lights: in V2 three discs over the line that turn amber then green (V4 builds the
   gantry). A name tag over a rival within 40 m (`ghost-label.js`).
5. `result.js`, `index.html`: the result per [game.md](game.md) §3; the share text.
6. The cover: the grid's choice where the ghost's was (three segments); the rules' first point is
   the race ([game.md](game.md) §6).
7. The e2e: the lights run and the clock starts at green; a thumb down in the window is a perfect
   start (the turbo gauge lights at 0 s); the HUD reads «6.º» at the start and the result shows a
   place and six rows; the autopilot finishes between 1st and 3rd.

## V2 · Exit

- [ ] The tests of §7, §8 and §9 pass; the calibration still holds with rivals on the road.
- [ ] Arming the rivals costs under 150 ms in all on the reference machine, in slices under 8 ms.
- [ ] The e2e passes at 375 and 320; the result's table fits 320 px with no sideways scroll.
- [ ] `look.mjs drift stage` and `drift result` at 390 and 320: nothing covers the next block.
