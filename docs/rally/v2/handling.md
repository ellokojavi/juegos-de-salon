# Derrape v2 · Handling, circuits and the start (phases V1 and V2)

Read [README.md](README.md) first. This page is the spec of the two phases that change the engine.
Written for the owner's answers to decisions 24 to 27 (25: a time trial with one ghost).

**Phase V1 is built** (2026-12-01): `public/labs/drift/engine.js` is the model below, and
`node tools/generators/drift-humans.mjs` prints what the simulated thumbs get from it. Where building
it changed this page, the change is marked «as built». (The 100-line prototype the plan's first
numbers came from, `drift-v2-proto.mjs`, was deleted with V1, as it asked.)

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
| `steer` −1…1 | The first finger down is the thumb, until another finger slides past `TAKE` (16 px) sideways: that one takes the wheel and the first rests (a thumb lifted leaves it to the last finger down, 2026-12-28). Its sideways offset from where it landed, over `reach` px (default 70), through the curve kept from v1: `x · (0.5 + 0.5 x²)` | ←/→ or A/D: −1, +1 |
| `go` boolean | The thumb is down and is not braking | ↑ or W held |
| `brake` 0…1 | The thumb's offset **down**: 0 until `BRAKE_FROM` (0.30 of `reach`), 1 at `BRAKE_FULL` (0.75). Up does nothing | ↓ or S: 1 |
| `drift` boolean | A second finger down anywhere, held for `HOLD` (0.1 s), or for `PULL` 0.25 s after it taps (lifted within `TAP` 0.2 s), as v1's handbrake | Space |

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
2. speed        top = TOP · (boost > 0 ? boostTop : 1)
                brake > 0        v −= BRAKE · brake · dt
                go and no stun   v += (ACCEL · max(0, 1 − (v/top)²) + (boost > 0 ? boostAccel · max(0, 1 − v/top) : 0)) · dt
                otherwise        v −= COAST · dt
                the hill         v −= SLOPE · grade along th · dt          (relief.js, as v1)
                over the top     if v > top: v −= (v − top) · 2 · dt
3. the drift    (§3)
4. turn         most = min(LAT · (drifting ? driftGrip : 1) / max(v, 1),  v / R_MIN)      rad/s
                w    = −car.steer · most                                   (steer +1 is right: th falls)
                w   += ASSIST · wrap(tangent − th) · (1 − |car.steer|) · min(1, v/10)
                turn eases to w over gripTime (0: at once), over swapTime while load leans the other way
                load eases to turn over swapTime                   (the car's weight; 2026-12-02)
                th  += turn · dt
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
| `rMin` | 10 | 7–14 | m, the tightest turn at walking pace (as built: 7 turned too sharply off the line) |
| `offMost` | 35° | 30–45 | as built: the most the travel may turn away from the road's direction. Without it, full lock held from the line turned the car round in the 15 m between the barriers; at 60° it met the barrier square and stopped dead (the player agent, 2026-12-01) |
| `assist` | 0.6 (1.2 until 2026-12-01: a thumb that never steered still finished) | 0.6–1.8 | 1/s: how fast the car turns back along the road when the thumb is centred |
| `scrub` | 3 | 2–4 | m/s² at full lock at the top speed |
| `steerTime` | 0.10 | 0.08–0.15 | s from centre to full lock |
| `gripTime` | 0 (from 2026-12-02) | 0–0.05 | s the tyres take to bite into a turn from straight; 0.06 sent the simulated drivers into the barrier |
| `swapTime` | 0.3 (from 2026-12-02) | 0.2–0.35 | s a turn takes to build up on the other side while the car's weight crosses over (a tester: an early counter-steer swung the car at once) |
| `gripAngle` | 4° | fixed | how far the nose leans into a bend without drifting (a look) |
| `driftGrip` | 1.4 | 1.3–1.5 | `lat` × this in a drift |
| `driftDrag` | 1.5 | 1–2.5 | m/s² a drift costs |
| `driftAngle` | 22° | 18–26 | the nose's lead at full lock in a drift |
| `autoDrift` | 0.8 | 0.7–0.9 | the share of full lock that starts a drift by itself… |
| `autoHold` | 0.25 | 0.15–0.35 | …held this many s, above `autoSpeed` |
| `autoSpeed` | 0.5 | fixed | × `top` |
| `autoRate` | 0.6 | 0.5–0.8 | how fast an automatic drift charges against one started by hand |
| `driftLevels` | [0.45, 1.0, 1.7] | kept | s of charge to each level |
| `turboTime` | [0.5, 1.1, 2.0] ([0.6, 1.0, 1.5] until 2026-12-01: the full drift pays most) | | s the turbo burns per level |
| `boostTop`, `boostAccel` | 1.28, 26 (1.2, 22 until 2026-12-01) | | top × and m/s² while it burns |
| `streakStep`, `streakMax` | 0.2, 3 (from 2026-12-01) | | each turbo after another with no hit burns × (1 + streakStep · min(streakMax, streak − 1)) |
| `kerb` | 1.5 | fixed | m of kerb between the road's edge and the barrier |
| `kerbDrag`, `kerbGrip` | 2, 0.9 | | m/s² and `lat` × on the kerb |
| `wallMu` | 0.8 (0.6 until 2026-12-01: a tester felt no hit) | 0.5–1.0 | speed lost per m/s of speed into the barrier (as built: 1.0 stopped a car that met it at 45°) |
| `wallFlat` | 0.30 (0.20 until 2026-12-01) | 0.15–0.35 | the share of the speed a hit costs, in full from `wallFull` (6 m/s into the barrier), nothing under `wallFrom` (1 m/s): as built, so a graze is not a hit |
| `wallDrag` | 8 (5 until 2026-12-01) | 3–8 | as built: m/s² while the car slides along the barrier |
| `hardVn`, `hardLoss` | 12, 0.35 | | a hit harder than this m/s into the barrier costs this share more |
| `stun` | 0.6 (0.35 until 2026-12-01) | 0.25–0.6 | s without throttle after a touch |
| `wallOut` | 0.05 | fixed | rad the car leaves the barrier at |
| `airSteer` | 0.3 | fixed | the share of the steering kept in the air |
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
if 0 < vn < wallFrom:          (as built) a graze: th = tangent − sg · wallOut · vn / wallFrom, nothing lost but wallDrag while it slides
if vn ≥ wallFrom:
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
- **The rescue.** `g.stall` counts the seconds the car is nearly stopped (`v < 3`) with `go`. At 2 s:
  the car is put on the centreline at its `idx`, `th = tangent`, `v = 12`, the drift and the turbo
  cleared, event `'rescue'`. No penalty: the two seconds are the cost. As built it is only a safety
  net: with `offMost` the car cannot point back, and the barrier turns it along the road, so nothing
  in the game holds a car still.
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
| Lap length | 500 to 850 m | **950 to 1 200 m**; **1 450 to 1 750 m** since 2026-12-01 (11 to 14 bends, five or more each way, three «S»s) |
| The race (`RACE`, the autopilot's laps) | 78 to 90 s | **72 to 90 s** for three laps; **46 to 62 s** for two since 2026-12-01; **68 to 84 s** for two with the longer laps |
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
hand before the bend, and uses the road (`line`: it aims toward the inside of each bend; the
intermediate a little, the novice not at all). `PACES` is deleted: nobody chooses a pace any more,
the levels differ by their hands. `drift-humans.test.mjs` is rewritten to hold **these targets on the twelve weekly circuits,
three laps each, two seeds**:

| Target | Expert | Intermediate | Novice |
|---|---|---|---|
| Finishes every race with no rescue | yes | yes | yes |
| Lap, against the expert's | 24 to 29 s (30 to 38 s with the laps of 2026-12-01) | 1.01 to 1.10 × | 1.04 to 1.20 × |
| Barrier touches a lap | under 0.3 | under 2.5 | under 4 |
| Hard hits a lap | 0 | under 1 | under 1.5 |
| Median speed | over 0.9 × top | over 0.85 × | over 0.85 × |
| Share of the lap drifting | over 40 % | over 20 % | over 15 % |
| Turbos fired a lap | 3 or more | 2 or more | 1 or more |

As built, measured: laps of 26.3, 27.2 (1.03 ×) and 28.6 s (1.09 ×); 0, 0.6 and 1.4 touches a lap;
0, 0.19 and 0.32 hard hits; 3.9, 2.8 and 2.5 turbos; a median speed of 0.96, 0.96 and 0.93 of the
top. The three finish closer together than the prototype said (1.05 and 1.12 ×): on circuits made
for this car the barrier is met less.

And one test more, the reason the barrier values are what they are: **riding the wall never pays**.
A driver whose thumb answers half a second late (it meets the outside barrier at nearly every bend)
laps at least 8 % slower than the intermediate (as built: 45 % slower, 10 touches a lap).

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
- [ ] The generator's `--check` passes for the 40 circuits; a lap is 1 450 to 1 750 m, 12 m wide.
- [ ] One `TUNING` for both views; `git grep` finds no `gravel`, `solids`, `needsReset`, `reverse`,
      `branches` in `public/labs/drift/`.
- [ ] The drift e2e passes at 375 and 320; nothing off screen, no console error.
- [ ] **F**: the owner drives it on the preview. The questions to ask them, as one-tap choices: the
      speed (más / así / menos), the steering (más sensible / así / menos), the barriers (castigan
      mucho / así / poco), the automatic drift (así / solo con el otro dedo). Each maps to one value
      of the table (`top`; `reach`; `wallFlat`; `autoDrift`).

---

# Phase V2 · The start and the medals

**Goal.** The run has a ritual and a ladder: lights and a start to get right, a clean landing that
pays, and three medals by time that the simulated drivers set. It stays a time trial against one
ghost (decision 25).
**Touches**: `engine.js`, `pacer.js`, `game.js`, `result.js`, `rules.js`, both scenes (the lights),
`index.html`, the tests and the e2e.

## 7. The ghost and the medals

- **The ghost** stays as built: the cover's choice («Mi récord · Intermedio · Experto»), one
  see-through car with its name tag, the gap on the HUD's chip, the split flashed at each line. With
  no record yet the ghost is the intermediate, as today. `pacerGhost` records the simulated
  drivers with the new `driver()` (V1).
- **Three medals by time** (built in V1): 🥇 the simulated expert's race of that circuit, 🥈 4 % and
  🥉 9 % behind it (`pacer.js` `MEDALS`), which is where the simulated intermediate and novice finish
  on average. Not their own races: on one circuit those are too uneven to set a medal (the
  intermediate ends from 0.2 % to 6 % behind the expert). `medalsOf(expert)`; the result's lines keep
  their texts («La plata es {clock}»).
- The two ghosts' races (the expert's for the medals, and the one raced) cost about 20 000 engine
  steps: computed in slices of 8 ms between frames while the cover is open and while the lights run,
  so «Jugar» never waits; if they are not ready at the green light, the medal lines wait for them,
  never the race.
- The score for La Copa (0 to 100) stays `scoreOf` with gold at 100 and bronze at 70.
- **Tests** (`pacer.test.mjs`, built in V1): on every circuit the expert is the fastest of the three
  drivers, gold < silver < bronze with seconds between them; built twice a ghost is identical.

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

- The ghost starts at `GO` with its own recorded start. The simulated drivers start `'late'` by their
  own delay (no perfect start for them: it is the player's to earn).
- This replaces the shared 3, 2, 1 overlay (C-14's `cuenta-regresiva.js`) with the same rhythm drawn
  in the world; write the exception in `docs/games/drift.md` with this reason: the lights are part
  of the game (the perfect start), not a wait before it. The e2e waits `LIGHTS` out as it would the
  countdown.
- A run resumed from a save (C-6) starts in `'play'`, stopped where it was.
- The car starts with its nose on the line, as today; the gantry with the lights stands 30 m past
  it, where the camera sees it whole ([look.md](look.md) §4.3).

## 9. The clean landing

```
on 'land' after 0.35 s or more in the air, |car.steer| < 0.3 and go
    → boost = turboTime[0], boostLevel 1, event 'turbo' { level: 1, landing: true }
```

**Tests**: a thumb down 0.2 s before green fires the level-2 turbo at 0 s, one 0.5 s before does not
and pulls away slower for 0.8 s; a straight landing fires the small turbo and a turned one does not.

## V2 · The steps, in order

1. `game.js`: the ghosts armed in slices (the medals are built).
2. `engine.js`: `'lights'`, the start, the clean landing; tests.
3. `game.js`: run the lights; the flashes «¡Salida perfecta!» and «¡Aterrizaje limpio!»
   ([game.md](game.md) §6).
4. Both scenes: the lights. In V2 three discs over the road 30 m past the line that turn amber then
   green (V4 builds the gantry); in 2D, three dots beside the clock.
5. `rules.js`: the medal lines' texts ([game.md](game.md) §6).
6. The e2e: the lights run and the clock starts at green; a thumb down in the window is a perfect
   start (the turbo gauge lights at 0 s); the result names the next medal's time.

## V2 · Exit

- [ ] The tests of §7, §8 and §9 pass; the calibration still holds.
- [ ] Arming the ghosts costs under 100 ms in all on the reference machine, in slices under 8 ms.
- [ ] The e2e passes at 375 and 320.
- [ ] `look.mjs drift stage` and `drift result` at 390 and 320: nothing covers the next block.
