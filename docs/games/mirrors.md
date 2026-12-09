# 🪞 Espejos (lab, in Juegos en prueba)

A logic puzzle for one player: a lantern fires one beam of light and the player places mirrors so that
it bounces through every star. Mirrors (en), Espelhos (pt).

**Where it comes from.** The owner asked (2026-12-08) for a study of [Qom Box](https://qombox.games/)
(Duskmoss Studio, iOS and Android, August 2026): place gadgets on a grid, press play, watch the chain
reaction. The study found a polished game with almost no players (5 ratings, 10+ installs, an empty
level browser), a dozen gadgets that move over time (too close to [Artefactos](artifacts.md), too
costly to copy), and one scene that reads in two seconds: the laser off the mirrors. Espejos takes
only that, the genre of Lazors (2010) and the board game Laser Maze, and makes it ours: generated
levels with exactly one answer, a short daily game, our look. No name, art, sound or level comes from
Qom Box. Three lessons from it are kept: **the light travels where you can see it** on every try (the
beam is the reward, never a board that just turns green), **each new piece says what it does** the
first time it shows up (the help line under the board), and nothing here needs a server.

## Resumen

- **Where:** `/labs/mirrors/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s
  🎲 Juegos en prueba. One name inside and out (C-20): the player reads Espejos, everything internal is
  `mirrors`: the folder, the id in the usage signal, `juegos-de-salon:mirrors:record-solo` (the best and the day
  played), `juegos-de-salon:mirrors:session` (the game to resume), the hook `window.__mirrors`,
  `tools/e2e/mirrors/`, `tools/generators/mirrors-levels.mjs`. Its facts are in `game.json`.
- **For whom:** one player. Spanish, English and Portuguese (C-3).
- **Status:** a first playable version for the owner to try. Not in `games.js`' catalogue (lab games are
  not, until they leave).

## Reglas

- **The board:** 6 × 8 cells. Fixed on it: the **lantern** on the edge, which fires along its row or
  column; the **stars** to light (the beam goes through them); **asteroids**, which stop the beam; from
  stage 4 a **prism**, which lets the beam through and also turns it as a mirror would (the bright line
  across it shows which way); on stage 5 a pair of **portals that go one way**: the light goes into the
  **black hole** (cyan) and comes out of the **white hole** (pink), going the same way; through the white
  one it just goes on, and no mirror fits on either. Until 2026-12-08 they went both ways and looked
  alike; the owner could not tell which took the light in without trying and failing, so each end now
  says it by its motion and a thread of dots joins them (below).
- **The mirrors:** each stage gives two to five, waiting in the tray under the board. They are placed
  **by dragging, as Artefactos' parts** (the owner, 2026-12-08): press a mirror of the tray and drag it
  onto the board; it floats as a ghost snapped to the grid, over a green cell where it fits and a red one
  where it does not (a fixed piece or another mirror), lifted about a cell above the finger on a touch
  screen so the finger never hides it (with a mouse, none); a tick on each snap. Let go to place it, as
  «/». A tap on a placed mirror turns it round («/» ↔ «\», as Artefactos' ramps); dragged, it moves,
  keeping its lie; dragged off the board it goes back to the tray, and the board's neon frame turns red
  while it would. A tap on a free cell still places one directly. The help line under the board says each
  step («Suelta para ponerlo.», «Suelta para quitarlo.», «Llévalo al tablero.»). The tray shows one
  mirror per mirror of the stage, those on the board faint and dashed; on a short phone (620 px tall or
  less) it sits beside Encender as one mirror with its ×n, so every button keeps 44 px. Both faces
  reflect. ↶ Deshacer undoes up to 40 changes (Ctrl/⌘+Z too).
- **▶ Encender** fires the lantern: the light runs the board at 10 cells a second, bouncing, splitting
  and jumping, and lights each star it crosses. Every star lit: the stage is passed. Otherwise the help
  line says how many were left dark, and the beam stays on the board, faint and dashed, until a mirror
  changes: it is what the player reads to fix the answer.
- **One answer.** Every level has exactly one set of mirrors that lights every star (a mirror the beam
  never touches does not count), so a stage is solved by reading the board, not by trying.
- **Stars for a stage:** ★★★ lit on the first Encender, ★★ on the second or third, ★ after.
  **💡 Pista** lights the cell and the lie of one mirror of the answer that is not there yet, and costs
  one star (the same hint asked again costs nothing more). **🏳️ Rendirse** gives the stage up with a
  second tap within 3 s (U-15): 0 points, and the next one starts.
- **A game** is five stages against one clock of 6:00, as Artefactos' and Tren en Vilo's:

  | Stage | Label | Mirrors | New on the board |
  |---|---|---|---|
  | 1 | Fácil | 2 | |
  | 2 | Fácil + | 3 | |
  | 3 | Medio | 4 | |
  | 4 | Difícil | 5 | the prism: «El prisma divide la luz en dos.» |
  | 5 | Experto | 5 | the prism and the portals: «Entra al hoyo negro, sale por el blanco.» |

  The owner asked for levels «sustancialmente más difíciles» (2026-12-08): one more mirror per stage,
  fewer stars, and only the hardest boards of each tier (below). Then (same day), after playing: stages
  1–3 progress and stay doable, 4 and 5 are a big challenge, so stage 4 went from four mirrors to five
  and stage 5 draws more boards to stay the hardest. The 6:00 clock stays (the owner).

  The first game of the day draws its five stages with the day's seed, the same for everyone; «Jugar
  otra vez» draws another five. The clock runs while placing and lighting, stops while a stage's
  summary is open or the page is hidden, blinks pink in the last 30 s, and at 0:00 ends the game.
- **Score** (`engine.js`): each stage passed is 10, plus 5 / 3 / 1 for its stars, plus up to 10 for
  speed (all of it with the game done in 2:00 or less, none at 6:00, scaled by the stages passed): 85 at
  most.

## Modos

Solo (`solo`).

## Flujo

Cover (a board lighting itself, the title, the tagline, the language toggle, the best on this phone,
the game to resume, 🪞 Jugar, «Cómo se juega» in three steps, the footer with the game's own comment)
→ the board (the five dots, «Etapa n de 5» and its difficulty, the clock; the stage announced big for a
moment; the help line; the tray; ▶ Encender; ↶ Deshacer · 💡 Pista · 🏳️ Rendirse) → a summary over the
board per stage passed (stars, tries, time, points, «Siguiente etapa ›») → the result (C-19): the
stamp, the total, a row per stage, the speed, the legend; each stage left dark lighting itself with its
answer, one tab each; the best; «Jugar otra vez», the share (`botonResultadoSolo`), the rankings block
(`finDePartida`) and the exits (`salidasFin('lab')`).

## Protocolo de mensajes

None. The game is saved at the start of each stage and when one is passed (seed, stage, what each
scored, the clock; C-6); a reload offers to continue from the start of that stage.

## How the levels are made

`node tools/generators/mirrors-levels.mjs [perTier=12] [seed=1]` writes `levels.js`: 60 levels, twelve
per tier. Each is built forwards from a working board: the lantern on the edge, the tier's prism and
portals on its beam, a few asteroids, then the mirrors one by one on cells the beam crosses, never two
side by side; the stars go on that beam, one on its last stretch and none before its first bounce (a
star straight out of the lantern gives the first mirror away). Then `solve()` (engine.js) looks for
any other way to light them all: it is exact, because a mirror only matters on a cell the beam crosses,
so the search walks the beam one mirror at a time in the order the light meets them. While another
answer exists, the level gets an asteroid on that other beam, or a star it misses, until the answer is
the only one (an asteroid three times out of four: a star more makes it easier); a level that would
need too many is dropped. **Only the hardest stay:** each tier draws 25 boards for every level it keeps
(stage 5: 60) and keeps the 12 with the highest `hardness`: the ways to place the mirrors that light every star but
one (dead ends that look like the answer until the last mirror), plus four per stretch of the answer's
beam with no star on it (guessed, not read), plus a little for every way there is to try. Against the
first pool (PR 2238) the dead ends went from 1 / 6 / 10 / 15 / 25 per tier to 23 / 76 / 136 / 181 / 290,
and the silent stretches from 0.7–3.2 to 1.0–5.8; with stage 4 at five mirrors they are 23 / 80 / 128 /
361 / 387. Each tier has its own random stream (seed × 1000 + tier), so a change to one tier never
reshuffles the others. The search only adds a mirror the light meets after
the last one it met (the beam up to there is the same), so five mirrors stay instant. `… check` re-verifies the pool, and
`engine.test.mjs` does the same for every level on every run of the tests.

## The look (`scene.js`)

All drawn on the canvas, no image files: the site's flat neon with Canica Cósmica's depth. Deep space
per stage (a gradient, three drifting nebulae, two layers of twinkling stars, a ringed planet far away,
a comet now and then) under a faint grid of rounded tiles; the board framed by a **neon tube** in the
stage's colour (cyan, lime, purple, pink, orange) that casts a shadow inwards, as Canica Cósmica's
walls. The lantern is a dark capsule with a yellow rim, a glowing lens and chevrons that flow the way
it fires while it waits. A star to light is a pale four-point outline in a turning dashed ring; lit,
it bursts into gold (a pop past its size, two rings, sparks) and keeps turning rays. Asteroids are each
their own rock (shape and craters from the cell), rocking slowly over a soft shadow, and glow orange
where the beam hits. The prism is a glass diamond whose edge cycles the rainbow; the black hole is a dark core
with a cyan swirl that swallows specks spiralling into it; the white hole a white core in pink that
throws rays, specks and rings outwards; between them a gently bent thread of dots, cyan turning pink,
flows from the black one to the white one, with an arrowhead halfway that points the way even under
reduced motion. The player's **mirror** is a glass slab with Tren en Vilo's pink joints and a sheen
that sweeps along it: it pops in when placed, swings round when turned, shrinks away when removed, and
flashes white when the light bounces off it. The **beam** is light added on top: a wide orange halo, a
golden body, a white core with energy running along it and a flare at its head. Sound: a rising zap on
Encender, one note higher per bounce on a pentatonic scale, a chime per star, a thud on an asteroid.
Under reduced motion the beam is drawn at once and nothing flies.

## Archivos

`game.json`, `rules.js` (`LOCALES`, `STAGE_TIERS`), `engine.js` (the beam, the search, the score;
`engine.test.mjs`), `levels.js` (generated), `scene.js` (the drawing), `game.js` (the page),
`style.css`. Test hook: `window.__mirrors` (`game`, `level`, `mirrors`, `beam`, `firing`, `tries`,
`dragging`, `tap(c, r)` (a free cell places, a mirror turns), `fire()`, `startGame(seed)`, `stagesFor(seed)`, `POOL`). End to end:
`tools/e2e/mirrors/game.mjs` (the whole game by real taps and drags (from the tray, moving, off the board, a finger's lift), the result, giving up, resuming, the clock
running out, three languages, 320 px) and `languages.mjs`.

## Open questions for the owner

- Whether Encender should cost stars at all, or only time.
- A sixth piece for a later tier (a one-way gate, a coloured filter) once these five are tried.
- Sharing a level by link (the level fits in a URL: no server, no moderation).

## Excepciones a los cánones

None.
