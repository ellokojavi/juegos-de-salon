# 💫 Fotón (launched 2026-12-12, 15:00 Pacific)

A logic puzzle for one player: a lantern fires one beam of light and the player places mirrors so that
it bounces through every star. Photon (en), Fóton (pt).

**Its name.** Born as **Espejos** (🪞, `mirrors`); renamed **Fotón** with 💫 on 2026-12-08 after a
round of names with the owner (Reflejos, Constelación, Carambola, Periscopio, Rebota, Haz Luz…): one
short word for the light that travels, the same in the three languages, with personality where Espejos
only named the pieces; the tagline now says the mirrors («Rebota la luz en los espejos y enciende todas
las estrellas.»). 💫 is the light moving with its trail, free in the catalog and drawn on every phone.
Everything moved with it (C-20, below); `/labs/mirrors/` is a bridge to `/photon/`.

**Where it comes from.** The owner asked (2026-12-08) for a study of [Qom Box](https://qombox.games/)
(Duskmoss Studio, iOS and Android, August 2026): place gadgets on a grid, press play, watch the chain
reaction. The study found a polished game with almost no players (5 ratings, 10+ installs, an empty
level browser), a dozen gadgets that move over time (too close to [Artefactos](artifacts.md), too
costly to copy), and one scene that reads in two seconds: the laser off the mirrors. Espejos (now Fotón) takes
only that, the genre of Lazors (2010) and the board game Laser Maze, and makes it ours: generated
levels with exactly one answer, a short daily game, our look. No name, art, sound or level comes from
Qom Box. Three lessons from it are kept: **the light travels where you can see it** on every try (the
beam is the reward, never a board that just turns green), **each new piece says what it does** the
first time it shows up (the help line under the board), and nothing here needs a server.

## Resumen

- **Where:** `/photon/`, out of the lab since 2026-12-12 (D-517's way): the page sends a visitor home until
  flags/photon is on for them, and `/labs/photon/` is a bridge (`deLabs`); its /labs/ card says it is ready to
  launch and moves to La Bodega with the flag. One name inside and out (C-20): the player reads Fotón, everything internal is
  `photon`: the folder, the id in the usage signal, `juegos-de-salon:photon:record-solo` (the best and the day
  played), `juegos-de-salon:photon:session` (the game to resume), the hook `window.__photon`,
  `tools/e2e/photon/`, `tools/generators/photon-levels.mjs`, the ranking's table `photon`. A phone that
  kept Espejos' keys (`juegos-de-salon:mirrors:*`) moves them over once on load; the `mirrors` table was
  still empty, so nothing moved in Firebase; `LAB_NAMES` keeps `mirrors` so the old signals keep a name. Its facts are in `game.json`.
- **For whom:** one player. Spanish, English and Portuguese (C-3).
- **Status:** launched on 2026-12-12 at 15:00 Pacific (23:00 UTC; the owner's hour), by `launch.yml` dispatched
  from the session, with its splash `photon-ya` on for a week (until 2026-12-19, 15:00 Pacific) and Derrape's
  `derrape-ya` turned off. Prepared the same day (the owner: «preparemos el lanzamiento»). In `ALL_GAMES`
  with `lanza: 'photon'` and hidden (`oculto`) until the flag is *all*; then the home page, the search and Rankings
  (its table `photon` in `SOLO_TABLES`). ✨ Nuevo from the launch day (`nuevoDesde` 2026-12-12, ten days).
  **Not in La Copa or Uno al día:** a game without end has no fixed day to share; they wait for a version of their
  own. The lab's scores (three testers' games, scored before the clock you earn) were wiped on 2026-12-12, kept in
  `~/.config/juegos-de-salon/backups/photon-lab-scores-*.json`, so Rankings starts empty.

## Reglas

- **The board:** 6 × 8 cells. Fixed on it: the **lantern** on the edge, which fires along its row or
  column; the **stars** to light (the beam goes through them); **asteroids**, which stop the beam; from
  stage 4 a **prism**, which lets the beam through and also turns it as a mirror would (the bright line
  across it shows which way; since 2026-12-14 its four tips also light softly two by two while the lantern waits, the pairs the light leaves by, rest while the light runs, and the two it leaves by flare as it goes: `tipLevels` in `scene.js`, the `prism` event carries `dir` and `out`; the owner picked this subtle look, sent to everyone without the lab); on stage 5 a pair of **portals that go one way**: the light goes into the
  **black hole** (cyan) and comes out of the **white hole** (pink), going the same way; through the white
  one it just goes on, and no mirror fits on either. Until 2026-12-08 they went both ways and looked
  alike; the owner could not tell which took the light in without trying and failing, so each end now
  says it by its own motion: the black one a sink, the white one a source (below). Swallowed, the light
  crosses under the board for half a second along a faint dotted line and emerges from the white hole.
  A first try with a bright thread and an arrow on the way (PR 2242) did not please the owner: the way
  must read from the holes themselves, the line between them only a faint hint on the background.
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
  reflect. ↶ Deshacer undoes up to 40 changes (Ctrl/⌘+Z too). 🧹 Borrar todo sends every mirror back to the tray at once
  (the owner, 2026-12-09), with no confirmation: it is one step Deshacer brings back, as Reinas' (D-283).
  It sits beside ▶ Encender rather than as a second row of helpers (Loteo's two rows of two, #441): the
  board's height is what is left over the controls, and a 320 × 568 phone had 6 px to spare, so a second row
  would have cost the board 52 px on every phone.
- **▶ Encender** fires the lantern: the light runs the board at 10 cells a second, bouncing, splitting
  and jumping, and lights each star it crosses. Every star lit: the stage is passed. Otherwise the help
  line says how many were left dark, and the beam stays on the board, faint and dashed, until a mirror
  changes: it is what the player reads to fix the answer.
- **One answer.** Every level has exactly one set of mirrors that lights every star (a mirror the beam
  never touches does not count), so a stage is solved by reading the board, not by trying.
- **💡 Pista** lights the cell and the lie of one mirror of the answer that is not there yet, and costs
  20 s of the clock (the same hint asked again costs nothing more). Behind the lab flag `photon-cost-pop` (the owner,
  2026-12-12: «como el 1-UP de Mario»), each cost also pops out where it was paid, rises and fades: «−0:20» from the
  hint's cell, «−0:10» from the first star a failed Encender left dark, «−0:30» from the bottom row on a skip, under the new
  board's announcement; a pop from the top row rises less (about a cell), so it stays on the board and never passes over the
  stage's name; the clock's own flying change stays. **⏭️ Saltar** skips the stage with a
  second tap within 3 s (U-15; the first tap says «Saltar cuesta 0:30. Toca de nuevo.»): 30 s of the
  clock, and another board of the same difficulty comes, the stage keeping its number (it is the score: the stages
  lit, plus one). The announcement then adds «Otro tablero» under the level, on its own line, and the help line says
  «Otro tablero, la misma etapa (−0:30).» (`rules.js`: `otherBoard`, `saySkipped`). There is no
  Rendirse: the game ends only at 0:00 (the owner, 2026-12-10). **Neither a hint nor a skip ever ends it** (the owner,
  2026-12-12): with no more time left than it costs (0:20, 0:30), it is refused with «Te falta tiempo para la pista
  (0:20).» or «Te falta tiempo para saltar (0:30).» (a skip before it asks to confirm), and the clock runs on. A failed
  Encender still costs its 0:10 and can end the game.
- **A game: how far you get against a clock you earn** (the owner, 2026-12-10, from a proposal: a fixed
  five stages left an expert nothing to reach for and the ranking only told speeds apart; a fixed 7:00
  would end a game mid-stage without drama; no clock at all would measure patience, not skill). The clock
  starts at **2:30**; each stage lit gives **+0:45**, **+1:00** when lit on the first Encender; an Encender
  that leaves stars dark costs **0:10**, a hint **0:20**, a skip **0:30** (`engine.js`: `START_MS`,
  `gainOf`, `MISS_MS`, `HINT_MS`, `SKIP_MS`). Each change flies by the clock («+1:00» lime, «−0:10» pink).
  Stages never end: each is a little harder, up to Leyenda, which stays (`tierFor`). The easy stages are lit in less than they give and the hard ones take more, so the bank
  grows early and drains late and the game ends on its own. First numbers, to be tuned on the testers'
  games: a normal game of 6 to 9 minutes, an expert rarely past stage 10.

  | Stage | Label | Mirrors | New on the board |
  | Stage | Label | Mirrors | New on the board |
  |---|---|---|---|
  | 1 | Fácil | 2 | |
  | 2 | Fácil + | 4 | |
  | 3 | Medio | 5 | |
  | 4 | Difícil | 5 | the prism: «El prisma divide la luz en dos.» |
  | 5–6 | Experto | 5 | the prism and the portals: «Entra al hoyo negro, sale por el blanco.» |
  | 7–8 | Maestro | 6 | the prism and the portals, one mirror more |
  | 9 and on | Leyenda | 6 | two prisms: «Dos prismas: la luz se divide dos veces.» |

  Maestro and Leyenda came with the game without end (the owner, 2026-12-10), each the hardest of the boards
  drawn (40 and 20 of them: more of Maestro, as Leyenda's two prisms are rare, about one usable board in
  20,000 tries). Measured, the prism and the portals with six mirrors read about as hard as Experto (386 dead
  ends on average) and two prisms much harder (672), so the first is Maestro and the second Leyenda, the
  other way round from the proposal. Seven mirrors took about ten times as long to draw for no more dead
  ends, so both have six.

  The owner asked for levels «sustancialmente más difíciles» (2026-12-08): one more mirror per stage,
  fewer stars, and only the hardest boards of each tier (below). Then (same day), after playing: stages
  1–3 progress and stay doable, 4 and 5 are a big challenge, so stage 4 went from four mirrors to five
  and stage 5 draws more boards to stay the hardest. The 6:00 clock stays (the owner). Then each stage got
  its own target of dead ends on average (the owner): 120 for stage 2, a little under stage 4's 361 for
  stage 3; stage 5 about 390, as the one the owner played and liked.

  Each board is drawn from its tier by the game's seed and the draw's number (`boardFor`), never one
  already played in the game while the tier has others. The first game of the day uses the day's seed, the
  same boards for everyone; «Jugar otra vez» another. The clock runs while placing and lighting, stops
  while a stage's summary is open or the page is hidden, blinks pink in the last 20 s, and at 0:00 ends
  the game.
- **Score:** the stages lit. In the ranking (`photon`, `s` the stages lit, `ms` the time played when the
  last of them lit), between two alike the one who got there sooner. Until 2026-12-10 the score was points
  (10 a stage, its stars, speed; 85 at most); the table held only testers' games.

## Modos

Solo (`solo`).

## Flujo

**The launch splash** (the campaign `photon-ya`, `look: 'sequence'`; #2269 and the owner's rounds, 2026-12-09 to 12;
on for a week from the launch): Fotón's launch told
as a move from the page into the game's board instead of Derrape's fade to black. A neon tube draws itself
round the screen, the page shakes and the game's black hole takes it in piece by piece, the white hole gives
the board out, the lantern fires onto a mirror set the wrong way, «Turn the mirror» (a tap, or by itself),
and with every star lit the name, the tagline, Play and Not now show. ✕ and Not now are there from the first
frame and give the page back; reduced motion shows the last screen at once. It uses the game's real scene and
engine (`launch.js`, `launch.css`); `/labs/photon/launch/` replays it over the home page in a frame.
Its memory: `marketing/splash/campaigns/photon-ya/`. The first-visit welcome has a take of real play of its own
(`assets/splash/photon-play.mp4`, `mid-takes.mjs photon-play`).

**The expanded cover, on trial here** (the owner, 2026-12-09: «démosle un tiempo para probarla ahí, y si me
gusta, la expandimos a otros»). It came from the launch splash prototype, whose last screen shows the board
big. Two things differ from every other cover, and nothing in C-22's blocks or order does: **the stage takes
every px left above the fold** once the title, the tagline and Empezar have theirs, and Instrucciones · Entrar
too on a phone 700 px tall or more (`fitStage`, game.js: 354 px wide instead of 227 at 390×844, 201 instead
of 102 at 320×568; never smaller than the stylesheet's own size), so on a tall phone the ranking starts below
the first screen; and **the demo tells a story**: the hand puts the last mirror the wrong way, the light
misses a star and stays as the faint dashed beam, the hand taps the mirror, and the light wins. `?cover=today`
shows the cover as it was, to compare. If the owner keeps it, it goes to the other games through the shared
cover and C-22, not copied game by game; if not, both leave with `fitStage` and `stumble`.

Cover, as the canon's (C-5, C-8, D-212; the owner asked for it whole, 2026-12-08): a board lighting
itself (a 👆 drags each mirror of the answer in as the game drags one on a phone: the mirror floats a cell above
the fingertip, lifted and leaning with the motion, its landing cell green, then let go with a pop; the owner chose
it, 2026-12-09, over a hand on top of the mirror and a bare touch mark, because the old glide read as a browser
effect, not a hand; the result's boards that light themselves do the same), the 💫 icon beside the title (C-22), the tagline, the language toggle, the game to resume, 💫 Empezar,
then «📖 Instrucciones» (the three steps, each with its animated picture: a few cells of the real board drawn by `scene.js` with a `view`, a mirror gliding in and the light bouncing to a star; a mirror dragged in, turned by a tap and dragged off; and the clock running down from 2:30 while each stage lit puts «+1:00» back on it; still under reduced motion; the owner, 2026-12-08) and «👤 Entrar» (signing in) side by side as dialogs
(`coverWithDialogs`), then **«Ranking de Fotón»** (the `photon` table: Semana · Siempre · Amigos,
`bloqueTabla`), and the footer with the game's own comment. No 🏆 Récord pill on the cover: the ranking already says it (the owner, 2026-12-09); the best on this phone is still kept, for the result's «Tu récord» line
→ the board (the stages lit so far as «💫 n», «Etapa n» and its difficulty, the clock and what it just gained or lost; the stage announced big for a
moment; the help line; the tray; ▶ Encender · 🧹 Borrar todo; ↶ Deshacer · 💡 Pista · ⏭️ Saltar) → a summary under the
board per stage passed (the time it gave back, big, then tries and time, «Siguiente etapa ›»; compact on a phone 620 px tall or less, so the button shows without scrolling: the player agent, 2026-12-12) → the result, in C-22's order:
the stamp, the stages lit and the best; the ranking's line above the actions (`avisoPartida`:
signed in, the game's total and time are recorded in `photon`; not yet, «Crear perfil y subir mi
puntaje»); «Jugar otra vez»; the share (`botonResultadoSolo`); the exits (`salidasFin('suelto')`: the menu, and Uno al día's ticket); then the detail (the 2:30 it started with, then a row per board: lit, skipped or ended by the clock, its difficulty, its time and what the clock got; the legend; each board left dark lighting itself with its answer, one tab each) and the
ranking's table, also in Rankings, the home page's sheet and the profile (`SOLO_TABLES`, D-559) once the flag
is on for the visitor.

## Protocolo de mensajes

None. The game is saved at the start of each stage and when one is passed (seed, stage, what each
scored, the clock; C-6); a reload offers to continue from the start of that stage.

## How the levels are made

`node tools/generators/photon-levels.mjs [perTier=12] [seed=1]` writes `levels.js`: 60 levels, twelve
per tier. Each is built forwards from a working board: the lantern on the edge, the tier's prism and
portals on its beam, a few asteroids, then the mirrors one by one on cells the beam crosses, never two
side by side; the stars go on that beam, one on its last stretch and none before its first bounce (a
star straight out of the lantern gives the first mirror away). Then `solve()` (engine.js) looks for
any other way to light them all: it is exact, because a mirror only matters on a cell the beam crosses,
so the search walks the beam one mirror at a time in the order the light meets them. While another
answer exists, the level gets an asteroid on that other beam, or a star it misses, until the answer is
the only one (an asteroid three times out of four: a star more makes it easier); a level that would
need too many is dropped. **Each tier keeps what it is meant to be:** each tier draws several boards for
every level it keeps (`DRAWS`); a tier with a target (`deadEnds`) keeps the twelve in a row, by dead ends,
whose average is closest to it, and stage 1 keeps the 12 with the highest `hardness`: the ways to place the mirrors that light every star but
one (dead ends that look like the answer until the last mirror), plus four per stretch of the answer's
beam with no star on it (guessed, not read), plus a little for every way there is to try. Against the
first pool (PR 2238) the dead ends went from 1 / 6 / 10 / 15 / 25 per tier to 23 / 76 / 136 / 181 / 290,
and the silent stretches from 0.7–3.2 to 1.0–5.8; with the targets they are 23 / 119 / 342 /
361 / 387 (2 / 4 / 5 / 5 + prism / 5 + prism + portals mirrors). Each tier has its own random stream (seed × 1000 + tier), so a change to one tier never
reshuffles the others. The generator places each mirror after the last one the light meets, as the
search walks it (a mirror before it would cut the others off, which threw away nine boards in ten). The search only adds a mirror the light meets after
the last one it met (the beam up to there is the same), so five mirrors stay instant. `… check` re-verifies the pool, and
`engine.test.mjs` does the same for every level on every run of the tests.

## The look (`scene.js`)

All drawn on the canvas, no image files: the site's flat neon with Canica Cósmica's depth. Deep space
per stage (a gradient, three drifting nebulae, two layers of twinkling stars, a ringed planet far away,
a comet now and then) under a faint grid of rounded tiles. The space goes by as if we travelled through it (the owner, 2026-12-09: slow, but you notice it): the nebulae, the planet and both layers of stars drift down and a little left, each at its own speed by how far it is (0.03, 0.06, 0.14 and 0.32 cells a second), wrapping round out of sight, while the board and its pieces stay put; still under reduced motion; the board framed by a **neon tube** in the
stage's colour (cyan, lime, purple, pink, orange) that casts a shadow inwards, as Canica Cósmica's
walls. The lantern is a dark capsule with a yellow rim, a glowing lens and chevrons that flow the way
it fires while it waits. A star to light is a pale four-point outline in a turning dashed ring. The light
passes **behind** it and lights it at once: a lit star is drawn over the beam, so the light goes through it
rather than over it, and it bursts into gold (a pop past its size, two rings, sparks) and keeps turning rays.
For a few hours on 2026-12-09 the light stopped 0.42 s inside each star while gold rose in it (the owner's
option 2A); seen live, the owner did not like the wait: the charge is immediate, with no pre-charge. Asteroids are each
a faceted rock (an icosahedron whose corners each sit at their own distance, stretched a little: shape,
axis, speed and craters from the cell) tumbling slowly in 3D, each flat face lit by where it looks with the
light fixed up-left; seven craters lie on its faces, turn with them, squash as a face leans and hide when it
turns away, their rim lit on the side away from the light. Its shadow is its own outline a little
down-right, never wider than the rock; still under reduced motion. The owner chose it (2026-12-08) among
five treatments recorded on the real board (the smooth 3D potato over a round shadow of PR 2245 did not
please). Asteroids glow orange
where the beam hits. The prism is a glass diamond whose edge cycles the rainbow, and its tips say where the light leaves
it (a player could not tell what the diamond does before trying it, 2026-12-13): the light always leaves by two tips at
once, straight on and turned, so while the lantern waits the tips light softly two by two (1.6 s a pair, at half light,
a small halo and a short ray), the pairs the light leaves by together; they rest while the light runs, and the two it
leaves by flare at full size as it goes, drawn over the beam. The owner picked this subtle look (2026-12-14) among
brighter pairs, tips lit only as it leaves and tips always glowing, compared side by side (PR 2338), and sent it to every
player without the lab. Under reduced motion the first pair stays faintly lit. The black hole is a sink: a dark
core with a cyan swirl, specks spiralling into it and rings closing in, and sparks fall into it when it
swallows the light (a falling sweep of sound); the white hole is a source: a white core in pink that throws
rays, specks and rings outwards, and bursts when the light emerges (a rising sweep). Between them, on the
background under every piece, a faint dotted line along a gentle curve; the swallowed light crosses
along it as a soft glow with a tail (`JUMP`, 5 cells' time, in `trace().jumps`), and once across the
line stays faintly gold. The player's **mirror** is a glass slab with Tren en Vilo's pink joints and a sheen
that sweeps along it: it pops in when placed, swings round when turned, shrinks away when removed, and
flashes white when the light bounces off it. The **beam** is light added on top: a wide orange halo, a
golden body, a white core with energy running along it and a flare at its head. It runs **under** the
mirrors, and each stretch is cut where it meets a mirror's glass, on its own side, so a bounce's corner never
shows past the mirror (the owner, 2026-12-09: the corners stuck out beyond the mirror, which is not how light
turns; option A, the cut alone, over a gold spot on the glass). **The stage lit:** when the light leaves the board with every star already lit, it runs on into the middle
of the neon tube, flashes there, and the tube takes **the beam's own light**, the same four layers and colours
(`light()`, scene.js; until 2026-12-09 a deeper gold of its own, which the owner saw as a different light),
running both ways round from where it entered, slowing as it goes (1.1 s, ease-out) with the beam's flare at
each running front, until the two fronts meet; a warm spot stays where it entered, and the tube breathes while
the summary shows (the owner, 2026-12-08 and 2026-12-09, option A over one where the beam also curved into the
tube); a beam that won but ended on an
asteroid lights it from the lantern's side. Under reduced motion the tube turns gold at once. Sound: a rising zap on
Encender, one note higher per bounce on a pentatonic scale, a chime per star, a thud on an asteroid.
Under reduced motion the beam is drawn at once and nothing flies.

## Archivos

`game.json`, `rules.js` (`LOCALES`, `STAGE_TIERS`), `engine.js` (the beam, the search, the score;
`engine.test.mjs`), `levels.js` (generated), `scene.js` (the drawing), `game.js` (the page),
`style.css`. Test hook: `window.__photon` (`game`, `level`, `mirrors`, `beam`, `firing`, `tries`,
`dragging`, `tap(c, r)` (a free cell places, a mirror turns), `fire()`, `startGame(seed)`, `stagesFor(seed)`, `POOL`). End to end:
`tools/e2e/photon/game.mjs` (the whole game by real taps and drags (from the tray, moving, off the board, a finger's lift), the result, giving up, resuming, the clock
running out, three languages, 320 px) and `languages.mjs`.

## Open questions for the owner

- Whether Encender should cost stars at all, or only time.
- A sixth piece for a later tier (a one-way gate, a coloured filter) once these five are tried.
- Sharing a level by link (the level fits in a URL: no server, no moderation).

## Excepciones a los cánones

None.
