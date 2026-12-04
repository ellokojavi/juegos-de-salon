# Derrape v2 · The look (phases V0, V3, V4, V5)

Read [README.md](README.md) first. Written for theme A (decision 23: a racing circuit, cars);
[Appendix B](README.md#appendix-b-the-anti-gravity-theme) says what changes for ships. Everything
here is drawn by code: no model file, no image file, no library (constraints.md). The renderer
stays our own (`gl3d.js`, WebGL 1).

Two rules hold every section:

- **The camera stays calm** (the owner is sensitive to its movement): no shake, no roll, no cut.
  What moves is the car, the road, the particles and the HUD.
- **Reduced motion** (`prefers-reduced-motion`): half the particles, no speed lines, no vignette,
  half the field of view's change. Each effect below is built with its quiet version.

---

## 0. Phase V0 · The look, shown before it is built (done, 2026-12-01)

A spike, not merged: five real screenshots at 390 px of circuit c01 beside today's at the same
moments (the start, a drift, the turbo, a tight bend, the line), sent to the owner as one link that
opens on the phone (U-41): the throwaway branch `mockups-drift-v0`, which also carries
`spike.patch`, the code that drew them against `main` of that day. It drew the `lakes` setting's
sky, the camera of §3, the road 12 m wide with kerbs and a barrier, a gantry, soft smoke and the
turbo's flame as added light. Delete the branch once V4 is merged.

What the spike taught, already folded into the sections below:

- **The sky's two ranges and its volcano fit in the sky's own shader** (a ridge height by bearing,
  sums of sines so it closes round the compass): no far geometry, no second projection. §1.4 says so.
- **Paint laid on the road needs no second layer in height**: drawn at the road's own height with
  `polygonOffset(-2, -6)` it never fights the road. The spike used it as a stopgap; §1.3's one-layer
  road is still the fix, because a decal is one more draw per chunk.
- **A puff soft at its rim needs no texture**: a fan of ten triangles with the colour at its centre
  and clear at its rim (a colour per corner, which `Mesh` now needs). The atlas's `soft` cell stays
  for what must be cheap in number (speed lines, sparks).
- **Smoke must stay low**: the camera is behind the car, so smoke between them hides the car. Born
  at 0.12 m, rising under 0.75 m/s, at 42 % alpha.
- **A gantry right over the start hides the top of the screen**: it stands 30 m past the line (§4.3).

---

# Phase V3 · The renderer

**Goal.** The same race with a sky, a road that cannot stair-step, soft particles, light that glows,
and a game that steps its own quality down on a slow phone. No new scenery (V4), no new effects (V5).
**Touches**: `gl3d.js`, `scene3d.js`, a new `atlas.js`, a new `quality.js`, `tuning.js` (the frame
readout), their tests.

## 1. `gl3d.js`

### 1.1 The vertex and the atlas

- A vertex gains a texture coordinate: `x y z nx ny nz` (floats), `r g b a` (bytes), **`u v`
  (floats)**: 36 bytes. `Mesh.tri(a, b, c, col, uv)` takes `uv = [[u, v], [u, v], [u, v]]`; left
  out, all three are `ATLAS.white` (a white 8 × 8 texel block), so every existing shape draws as
  before. `Mesh.quad(a, b, c, d, col, rect)` takes an atlas rectangle `[u0, v0, u1, v1]`.
- **`atlas.js`**: one 1024 × 1024 canvas drawn with the 2D API when the scene is first made, uploaded
  once as a texture with mipmaps (`LINEAR_MIPMAP_LINEAR`, clamp). `ATLAS` maps a name to its
  rectangle; 4 px of the edge colour repeat around each cell so mipmaps do not bleed.

  | Cell | Size | Drawn as |
  |---|---|---|
  | `white` | 8 × 8 | white |
  | `soft` | 128 × 128 | a radial gradient, white to clear: every round particle and glow |
  | `smoke` | 4 × 128 × 128 | `soft` broken by 30 seeded darker blobs: four puffs |
  | `streak` | 128 × 32 | a horizontal gradient bar, clear at both ends: sparks, speed lines, trails |
  | `ring` | 128 × 128 | a thin soft circle: the level-up pulse, the landing |
  | `flame` | 64 × 128 | a teardrop gradient, white core to clear |
  | `chequer` | 128 × 128 | 8 × 8 black and white squares |
  | `chevron` | 128 × 64 | three white arrows on red |
  | `digits` | 10 × 64 × 96 | 0 to 9 in the site's display font (`document.fonts.ready` first; else sans-serif bold) |
  | `boards` | 6 × 256 × 64 | the billboards of §4.5 |
  | `windows` | 128 × 128 | a grid of lit and dark windows (the city's buildings) |
  | `crowd` | 256 × 64 | rows of coloured heads and shoulders: far grandstands |
  | `cloud` | 3 × 256 × 128 | soft white blobs |
- `atlas.test.mjs` (node, no canvas): every cell is inside the sheet, none overlaps another, the
  padding is there.

### 1.2 The shader

`draw(buffer, opts)` gains:

| Option | What |
|---|---|
| `tex: true` | `col.rgba *= texture2D(uAtlas, vUV)` (off: no texture read) |
| `blend: 'add'` | `gl.blendFunc(SRC_ALPHA, ONE)` for this draw, no depth write: glows, flames, sparks, trails |
| `emit: 0…1` | this share of the colour ignores the light and half the fog: lamps, brake lights, windows at night |
| `road: true` | the road's own branch, §1.3 |

### 1.3 The road in one layer

Today the shoulder, the road, the edge lines and the centre dashes are four layers 1 cm apart; on a
bend that climbs, two layers' triangles disagree and the upper one breaks into steps. v2 draws
**one** strip of quads per road step, 16 quads across (barrier to barrier), with `u` = the distance
left of the centre in metres and `v` = the distance along the lap in metres as its texture
coordinate, and paints everything in the fragment shader from `(u, v)` and the width `uHalf`:

```
a = |u|
kerb     a > uHalf                    red and white, 3 m steps along v: mix(red, white, step(0.5, fract(v / 6)))
edge     uHalf − 0.55 < a < uHalf − 0.30      white
centre   a < 0.11 and fract(v / 10) < 0.4      yellow
line     the car's box and the chequered line, from a uniform: the line's v
asphalt  the rest: the setting's road colour, the grain (as today), 8 % darker in two wheel lanes at a = 1.9 ± 0.5
```

Edges are smoothed with `fwidth` (`OES_standard_derivatives`; without the extension, a fixed 3 cm
blend). Tyre marks stay a separate transparent layer (they are drawn late and move), lifted 3 cm and
tessellated like the road so they follow it.

**Test**: `scene3d` exposes `stats()` with the road's layer count: 1.

### 1.4 The sky

A full-screen pass that works out each pixel's direction from the camera's yaw, pitch and field of
view (three uniforms, no matrix inverse):

```
dir   = normalize(forward + right · x · tan(fovX/2) + up · y · tan(fovY/2))
sky   = three stops by dir.z: zenith, middle (at 0.25), horizon; then a haze band at |dir.z| < 0.04
sun   = a disc of 2° at uSun, a halo falling as pow(max(dot(dir, uSun), 0), 64) and a wide one at 8
stars = (night only) hash(floor(dir · 220)) > 0.9985, twinkling by time
```

Then, in the same shader, the setting's **two ranges of mountains** (§4.1): a ridge's height by
bearing (sums of sines with whole multipliers, so it closes round the compass), the near one darker,
the far one hazier and carrying the volcano's cone and its snow; below the horizon, the fog's colour.
Then, with depth off: the **clouds** (10 to 14 quads of `cloud` at 900 m, drifting 2 m/s, tinted by
the setting).

### 1.5 Glow without a second pass

A light that should glow is two things: its own face drawn with `emit: 1`, and one `soft` quad
facing the camera drawn `blend: 'add'` at its place, 3 to 6 times its size, at 35 to 60 % alpha.
That is the whole bloom of v2: no framebuffer. (A real bloom pass is in «Later»: it costs a second
full-screen pass every frame, and the list in §5 does not need it.)

### 1.6 No garbage in a frame

Today each frame builds new `Mesh` objects for the tyre marks, the particles and the confetti. v2
keeps one `Float32Array` per dynamic buffer, sized for its most (marks 800 quads, particles 600,
ribbons 200), written in place and uploaded with `bufferSubData`. **Test**: the draw loop allocates
no array (a counter in `Mesh`'s constructor stays flat over 100 frames in the e2e).

## 2. `quality.js`: the game steps down by itself

| Tier | Canvas scale | Particles | Far things | Starts when |
|---|---|---|---|---|
| `high` | up to 2 × CSS | all | fog end as the setting's | the frame averages under 11 ms for 300 frames on `mid` |
| `mid` (the first run) | up to 1.5 × | all | as the setting's | |
| `low` | 1 × | half; no clouds, no speed lines | fog end × 0.8; fans as `crowd` strips | the frame averages over 20 ms for 90 frames |

- At most one change every 5 s, at most two steps up in a session; the tier is kept in
  `sessionStorage` so the next race starts where the last ended.
- `quality(frameMs) → tier` is pure and tested: a steady 25 ms goes down once and stays; a steady
  8 ms goes up once; a wobble between 15 and 18 ms never changes it.
- The 🔧 panel shows the tier, the frame time, the draw calls and the triangles in view.

**The budget**, on the modest phone of V8, tier `mid`: 60 frames a second with at most 140 draw
calls and 160 000 triangles in view. A phase that breaks it steps something down or does not merge.

## 3. The camera

| | v1 | v2 |
|---|---|---|
| Behind, above | 11 m, 5.2 m | **7.5 m, 3.1 m** |
| Field of view (vertical) | 58° to 70° (31° to 39° across on a phone) | **76° to 88°** with speed (43° to 52° across), 92° on the turbo, eased over 0.6 s |
| It looks at | 24 m straight ahead of the car | **a point on the road's centre `14 + 0.55 · v` m ahead**, blended 60 % with the travel's direction: the camera turns into the bend before the car does, and the exit is on screen |
| Yaw's ease | 0.22 s | 0.20 s |
| In a drift | follows the travel | the same, so the car shows its side |
| On the turbo | nothing | the car pulls 1.2 m ahead of the camera (eased 0.3 s out, 0.6 s back): the push is seen without a shake |
| At the lights | behind the car | a slow 3 s slide from the car's front left quarter to its place behind (once per race; a still view with reduced motion) |
| After the finish | the pits' orbit | kept |

The ground now flows under the eye at `v / 3.1` instead of `v / 5.2`: at the new typical speed
(41 m/s) that is 13 a second against 4 today (22 m/s over 5.2 m). That, the wider view and the posts
of §4 are the feeling of speed; the car itself is slower.

**F** in V5: the owner checks this camera for comfort. If it is too much: the look-ahead blend from
60 % to 35 % first, then the field of view's top from 88° to 82°.

## V3 · Steps and exit

1. `atlas.js` and its test. 2. `gl3d.js`: the vertex, `tex`, `blend`, `emit`, `road`, the sky pass.
3. `scene3d.js`: the road in one layer; particles as `soft`/`smoke` quads; the brake lights and the
   turbo's flame with glow sprites; the dynamic buffers in place; the camera of §3. 4. `quality.js`
   and the 🔧 readout. 5. The 2D fallback is not touched.

- [ ] `atlas.test.mjs`, `quality` tests pass; `stats().roadLayers === 1`; no allocation in the loop.
- [ ] Screenshots at 390 and 320 of a climbing bend (c07 at 9 s): no stair-step on any line.
- [ ] The e2e passes; the frame time in headless Chromium is not above V2's by more than 20 %.
- [ ] `look.mjs drift stage` at 390 and 320.

---

# Phase V4 · The venue

> **As built (2026-12-04):** the three settings came as four new circuits beside the rally's three settings,
> not in their place, each with a road and layout of its own (`profiles.js`, the woods a fourth); see
> [docs/games/drift.md](../../games/drift.md) «The venues». Kept from this plan: the hours, palettes, lake,
> lamps and skyline. Not built yet: the billboards, marker boards, tyre walls, gantry and headlights.

**Goal.** The circuit is a place: a race track in one of three settings.
**Touches**: `scenery.js` (the settings, where things stand), a new `venue3d.js` (how they are drawn),
`props3d.js`, `scene3d.js`, `tracks.js`/the generator (the settings' names), `scene.js` (palettes
only), the tests.

## 4. What stands where

Everything is placed by `scenery.js` from the circuit's seed (pure, tested, the same for everyone),
and drawn by `venue3d.js` into the world's chunks.

### 4.1 The three settings

`SETTINGS` and `SKY` are replaced; a circuit's `setting` is one of these, in turn through the pool.

| | `desert` ☀️ | `lakes` 🌅 | `city` 🌙 |
|---|---|---|---|
| The player reads (es · en · pt) | Desierto · Desert · Deserto | Lagos · Lakes · Lagos | Ciudad · City · Cidade |
| Hour | dawn | golden hour | night |
| Sky: zenith, middle, horizon | `#3f6fb5`, `#f0a57a`, `#ffd9a0` | `#2c4f9e`, `#f58f5a`, `#ffc46b` | `#070b1e`, `#141a3d`, `#3a2a5c` |
| Sun: direction (x, y, z), colour | (0.7, 0.3, 0.25), `#fff1c9` | (−0.6, 0.5, 0.18), `#ffb35a` | a moon (0.3, −0.6, 0.6), `#cfd8ff`; stars |
| Fog: from, to (m), colour | 120, 420, the horizon's | 110, 380 | 90, 340, `#1a1f45` |
| Ground | ochre `#b98b55`, patches of sand and salt | green `#4c7a3a` | dark `#20242e`, lots of paved grey |
| Road, kerb | `#54545a`, red and white | `#4e4e55`, red and white | `#2f3038`, **cyan and magenta, emissive** |
| Near ring of mountains | rust `#8a4f3a`, jagged | pine green `#27503a`, rounded | none: a skyline of 40 to 60 box towers with `windows`, 300 to 700 m away |
| Far ring | violet `#6a5a8a` with **one volcano cone**, its top third white | blue `#3d5a8c` with a snow volcano | the far range, black against the sky |
| Props beside the road | tall cactus columns, rocks, dry bushes | conifers (kept), bushes, rocks; **one lake** (a flat blue patch 80 to 200 m across in the widest infield, with a `soft` glitter under the sun) | lamp posts every 30 m both sides, low buildings, neon signs (emissive boards) |
| The car's lights | off | off | **headlights**: two `soft` additive cones on the road ahead; tail lights glow always |
| Dust and smoke colour | sand | white | white with the kerb's tint |

The two ranges are drawn by the sky's shader (§1.4), each setting giving their colours, their heights
and the volcano's bearing (seeded per circuit); the fog's colour is mixed in (30 % near, 60 % far).
The `city`'s skyline is geometry (boxes), 300 to 700 m away.

### 4.2 The barrier

From `track.walls`, both sides, the whole lap:

- **The rail**: a steel band 0.35 m tall at 0.45 m, on a post every 4 m. Every second 4 m span carries
  a red and white reflective strip: at speed the spans flicker past, which is the speed cue.
- **Tyre walls** in place of the rail on the outside of every bend under 90 m: three rows of dark
  tyres 1.1 m tall with a white band, and **chevron boards** (`chevron`, 2.4 × 1.2 m) every 12 m
  above them pointing into the bend (the pace note the eye reads without a HUD).
- **The pits** (as built, 2026-12-01, the owner: «las pits no debiesen tener barrera, porque
  obviamente ahí es donde entra el vehículo»): along the hangar the barrier opens onto its apron,
  bending out to it over 12 m each end (`engine.js` `openPits`); the car drives onto the apron and
  stops in its box, the crew at the garage's mouth beyond it, in full suits and helmets.
- A dark strip 0.6 m wide on the ground at the barrier's foot (a baked shadow: it seats the barrier).

### 4.3 Over the road

- **The gantry**, 30 m past the line (right over it, it hides the top of the screen from the start's
  camera): two posts behind the barriers and a beam 6 m up, a `chequer` board, five lamp pods facing
  the start (the start lights of V2 move here: `emit` and a glow sprite each), the game's name in
  `digits`' font. **The line** itself is painted chequered across the road, with the car's box
  behind it.
- **Sector arches** at the other lines: a slim arch with the sector's number; the next one glows
  yellow as the next gate does today.
- **The jump**: the ramp across the whole road, its lip striped yellow and black, two flags beside it.

### 4.4 Beside the road, by rule

| Thing | Where | Count a lap |
|---|---|---|
| Lamp posts (7 m, an arm over the road) | every 40 m, alternating sides (`city`: every 30 m, both) | 25 to 60 |
| Marker boards «100», «50» (`digits`) | before each bend under 60 m, on the outside | 2 a bend |
| Billboards (§4.5), 8 × 2 m on two legs | behind the barrier on the outside of bends and every 150 m of straight | 8 to 12 |
| Grandstands, fans, pits, marshal | as today, 3 m behind the barrier | as today |
| Catch fence (posts and a see-through mesh quad) | in front of each grandstand | |
| Trees, rocks, bushes, cactus, buildings | from 6 m behind the barrier, by the setting's mix and density | as today's densities |

### 4.5 The billboards

Six boards drawn into the atlas, text in the display font on the site's colours (DESIGN.md tokens,
read once from CSS): «DERRAPE», «JUEGOS DE SALÓN», «LA COPA», and three of the site's launched games
by their names (`ALL_GAMES`, only ones on for everyone; never a lab game, D-617). No real brand.

## V4 · Steps and exit

1. `scenery.js`: `SETTINGS` (§4.1), `venue(track, setting) → { lamps, boards, markers, tyreWalls,
   arches, gantry, lake, skyline }` with its tests (nothing on the road or the kerb; everything
   outside the barrier except the gantry and arches, which span it; the same twice).
2. `venue3d.js`: one function per thing, building into a `Mesh`; `props3d.js` gains the cactus, the
   lamp post, the building.
3. `scene3d.js`: the rings, the lake, the headlights, the glow of lamps at night.
4. The generator: `SETTINGS = ['desert', 'lakes', 'city']`; regenerate (the roads do not change;
   only the field). `scene.js`: the three palettes.
5. Shots of all three settings at the start, a bend and the line, at 390 and 320, in the PR.

- [ ] `scenery.test.mjs`: the rules of §4.4 hold on the 40 circuits.
- [ ] The budget of §2 holds in the `city` setting (the heaviest) on tier `mid`.
- [ ] The owner sees the nine shots as one link (not a feel round: a look).

---

# Phase V5 · Juice **F**

**Goal.** Every event of the race is seen and felt. Nothing here changes the engine.
**Touches**: `scene3d.js`, a new `fx3d.js` (the emitters), `car3d.js` (poses), `game.js`,
`index.html`, `style.css` (the HUD), `input.js` (the thumb's mark), the e2e.

## 5. The car's body

Eased values, in degrees unless said; all from the engine's state, none fed back.

| Motion | From | Amount | Ease |
|---|---|---|---|
| Roll | `−steer · v/top` | 6°; **9° in a drift**, away from the bend | 0.15 s |
| Squat and dive | the change of `v` | −2.5° pulling away, +3.5° braking, −4° on the turbo | 0.12 s |
| Front wheels | `steer` | 28°; in a drift they point **along the travel** (counter-steer, up to 20°) | 0.08 s |
| Landing | `'land'` | the body drops 0.18 m and springs back (14 rad/s, damping 0.45) | spring |
| At the lights | `go` held | ±0.4° of shake at 12 Hz (the engine revving), smoke from the rear wheels if early | |
| Along a barrier | `car.scraping` | 3° away from it | 0.1 s |
| Rescue | `'rescue'` | the car fades in from clear over 0.3 s | |

The damage look (dents, darkening, the bonnet's smoke) was removed in V1.

## 6. The effects

`fx3d.js` holds the emitters; each writes quads into the dynamic buffers of §1.6. Counts are per
second at tier `mid`; `low` and reduced motion halve them.

| Event | What is drawn | Numbers |
|---|---|---|
| **Drifting** | Tyre smoke from each rear wheel: `smoke` quads that grow and fade, tinted 25 % with the level's colour | 40 a second each (60 from level 1); life 0.9 to 1.4 s; 0.5 → 2.2 m; alpha 0.5 → 0 |
| | Tyre marks | as today, alpha 0.5, 800 segments kept |
| | Sparks of the level's colour: `streak` quads along their own velocity, additive | 10 a second, 26 from level 1; life 0.25 to 0.5 s |
| **A level reached** | A `ring` on the road under the car in the level's colour, 1 → 5 m in 0.35 s, additive; the gauge's segment flashes | once |
| **The turbo** | Two flames at the exhausts: 3 stacked `flame` quads each, flickering at 30 Hz, the level's colour, additive | while `boost > 0` |
| | Light trails: a ribbon from each tail light, 24 segments, 0.35 s long, additive, the level's colour | while `boost > 0`; in `city` always, at 30 % |
| | Speed lines: `streak` quads in the world, spawned on a ring 6 to 14 m ahead around the view's axis, as long as `v / 8` m, white at 20 %, additive | 14 a second (0 with reduced motion) |
| | A vignette: a CSS radial gradient over the stage, opacity 0 → 0.25 in 0.2 s, out in 0.5 s | |
| **A scrape** | A stream of orange `streak` sparks backwards from the contact point; the stage's edge on that side pulses red (CSS, 0.2 s) | 80 a second while `car.scraping` |
| **A hard hit** | A burst of 24 sparks and 6 grey `smoke` puffs at the contact; the edge pulse at full | once |
| **The kerb** | Small dust at the wheel on it; the phone hums (§ game.md 4) | 12 a second |
| **In the air** | The shadow shrinks (as today); the nose drops 4° as it falls | |
| **Landing** | A `ring` of dust 1 → 4 m; the spring of §5; on a clean landing the turbo's flames | once |
| **The perfect start** | Rear smoke for 0.6 s, the turbo's effects, «¡Salida perfecta!» as a flash | once |
| **The last lap** | A banner slides across under the HUD for 1.6 s | once |
| **The line** | Confetti cannons at the gantry (the crowd's particles, from two points); the marshal's flag; the orbit | as today |

The drift levels' colours stay cyan, orange and purple, and also differ in brightness (for
colour-blind players the gauge's filled segments already count them).

## 7. The HUD

Drawn in the page over the canvas (tokens of `base.css`, the `css-change` skill; `design-lint` clean).
Positions for an upright phone; everything keeps clear of the notch and the home bar
(`env(safe-area-inset-*)`). The lower 38 % of the stage holds nothing but the thumb's mark.

```
┌──────────────────────────────┐
│ 1:02.4                    ⏸ │   the clock in tenths (display font, 34 px) · pause
│ Vuelta 2 de 3        ┌────┐  │   the lap · the minimap (76 px) with the ghost's dot
│ 👻 −0,4 s            │map │  │   the gap to the ghost (green when ahead)
│                      └────┘  │
│         [ ↰ 2 ]              │   a pace note only for a bend under 60 m (a tight one), 2.5 s before
│                              │
│            (road)            │
│                              │
│           ▮▮▮  148           │   the turbo's three segments · the speed, km/h (display font, 34 px)
│                              │
│          (the thumb)         │
└──────────────────────────────┘
```

- **The speed** is `v · 3.6` rounded to a whole number, with «km/h» small beside it.
- **The clock** shows tenths while racing (thousandths blur and say nothing at a glance); the result
  shows thousandths.
- **Flashes** (one at a time, 1.7 s, under the gap): a lap's time, the best lap, a sector's split
  against the ghost, «¡Salida perfecta!», «¡Aterrizaje limpio!», «¡Última vuelta!».
- **The thumb's mark** (`input.js`): a horizontal track 2 × `reach` wide with a dot, drawn just above
  the thumb; its ends light when the wheel is past `autoDrift` (the drift is coming); a red notch
  below for the brake. No circle: only sideways and down mean something.
- Removed: ↺, the penalty, the long hint (V7 replaces it).
- The 🔧 button stays for the lab.

## V5 · Steps and exit

1. `car3d.js`/`scene3d.js`: §5. 2. `fx3d.js`: §6, each emitter with its quiet version. 3. The HUD and
   the thumb's mark: §7, with `look.mjs drift stage` at 390 and 320 and the U-12 check (no two
   buttons on top of each other). 4. The e2e: the turbo's flames exist while it burns
   (`stats().fx.flame > 0`), smoke while drifting, sparks while scraping; the HUD reads the lap, the
   gap and the speed; with reduced motion the speed lines' count is 0.

- [ ] The budget of §2 holds with every effect on at once (a drift into a barrier on the turbo).
- [ ] No effect moves the camera. With reduced motion: the list at the top of this page.
- [ ] **F**: the owner plays it. One-tap questions: the camera (más cerca / así / más lejos), the
      effects (más / así / menos), the HUD (se lee bien / muy cargado).
