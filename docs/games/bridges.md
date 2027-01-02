# 🚅 Tren en Vilo (bridge builder)

Build a bridge of wooden beams over a gap, then a train with wagons crosses it; a beam that stretches
too much snaps. Five stages against a 7-minute clock. **Inspired by
[Poly Bridge](https://en.wikipedia.org/wiki/Poly_Bridge)**, and the waiting room says so.

## Summary

- **Where:** out of the lab since D-456, at `/bridges/` (id `puentes`, La Copa's; `/labs/bridges/`,
  `/minigames/bridges/` and `/minijuegos/puentes/` are bridges there). On the home page as 🧩 Lógica, 5–7 min,
  ✨ Nuevo from 2026-10-26. **In Uno al día** from 2026-10-27 (its `unoAlDia` in `games.js`). **In La Copa's
  pool** (`POZO`); the Gran Final skips it (`NOT_IN_FINAL` in `cup/engine.js`: seven minutes of building), and its
  trial is two easy crossings in 90 s (`NIVELES_ENSAYO`, `TIEMPO_ENSAYO_S`).
- **One screen for all three** (D-198, D-331, D-456): `cup/games/bridges/ui.js`, with the cup's clock (it pauses
  with the screen hidden, survives a reload, and a stage's summary pauses it with `ctx.pausa`). Five crossings
  drawn with the day's seed from catalog levels 2, 3, 3, 4, 5 (`NIVELES` in `engine.js`), so everyone builds
  the same. The moves (`{ etapa, hechas, vigas, fin, seg, puntos }`) rebuild a stage on reload.
- **Files** in `public/cup/games/bridges/`: `physics.js` (the physics, the fixed stages and the score; the lab's
  `engine.js` until D-456), `engine.js` (the day's crossings), `scene.js` (canvas, drawing, gauge), `neon.js`,
  `trains.js`, `pixel.js`, `visitors.js`, `neon-visitors.js` (the art), `texts.js` (the three languages),
  `style.css`, and the data `catalog.json`, `catalog-beams.json` and `solutions.json`.
- **Languages:** Spanish, English (Train on the Edge) and Portuguese (Trem no Vão).
  With its ranking, share card and 🐞 report, like any cup game.
- **What stays in the lab:** the sheets `/labs/bridges/trains/` and `/labs/bridges/visitors/`, listed in 📦 La Bodega
  as 🚀 Lanzado; they load `cup/games/bridges/` (declared in `REUSES`, `tools/e2e/affected.mjs`). The lab's ⏭
  stage skip did not come along.
- **For whom:** one player.

## How it plays

- Each stage starts with the deck laid (`cubierta()` in `engine.js`, the owner's request): one beam per square
  at y = 0 from bank to bank, since the train always needs it. Those beams cannot be removed (a tap on one
  says so, 🧹 Clear leaves them) and they cost wood like any other, so the counter starts at the gap's width.
- Drag from a marked point (the banks, the anchors, or a beam already placed) to lay a beam of up to
  two squares (or a 1×2 diagonal, `LARGO_MAX`); tap a beam to remove it. ↩ Undo, 🧹 Clear (two taps)
  and 🏳️ Give up (two taps).
- 🚂 Test sends the train (`PIEZAS`: the engine and two wagons that weigh); ✏️ Fix goes back to
  building, with the snapped beams blinking red for 8 seconds (`PARPADEO_MS`). A stage passes when the train crosses and the bridge is
  still standing.
- Each stage has a budget of metres of wood (each beam costs its length; the old catalog counted beams), shown under the
  board as it is spent. The screen's title is the stage ("Etapa 2 de 5"), and under it, always in view, the
  train's weight, drawn small beside it (`trenMini`: the locomotive and a wagon as they will cross): normal, or how much heavier it is (it used to be a sign that slid over the board and went).

- A straight drag longer than one beam is a stroke (`trazo()` in `engine.js`): it lays a beam for each
  step between the grid points on its line (the whole deck in one drag), skipping those already there.
- On wood budgets, a beam may also start or end at a grid point inside another (the middle of a
  two-square beam): that beam is split there (`unirViga()` in `engine.js`), and a new beam that runs over
  a joint is split at it, so every touch on a grid point is a bolt like any other; the wood stays the
  same. Beams join only at those points. Where one crosses another away from their ends, or runs over a bolt it
  doesn't end at, it is drawn in front with a dark edge (`pasoPorEncima()`), so it doesn't read as
  joined there.

- **💡 Hint** (#1900, like Rutas rotas' #1381), behind the runtime flag `bridges-hint` (D-498, held *off* in
  `tools/e2e/flags-held.json`): only on the game's own page, for one player, never in La Copa, its trial,
  Uno al día (`?today`) or a duel round, where everyone plays the same. «💡 Pista (−3)» sits beside ↩ Undo,
  and the four actions go two by two (the board gives up the extra row's height on a phone that is not tall,
  so all four stay in view at 390 × 844). A tap shows one beam of the crossing's known bridge (the
  catalog's `solucion`) as a white ghost on the board (`pista()` in `engine.js`: the first beam the player's
  bridge lacks, whole or split at its joints, in the catalog's order, that touches the bridge as it stands)
  and says «La viga marcada es del puente conocido: tócala para ponerla.». The ghost stays (`J.fantasma`,
  saved with the moves) until that beam is laid, by a tap on it or a drag over it; another tap on 💡 while it
  waits shows it again without charging. Each hint is a last score layer, −3 (`COSTO_PISTA` in `physics.js`,
  never below 0), counted in the moves (`pistas`) and in the breakdown («💡 2 pistas: −6.»).

## Crossings and catalogs

- Each game draws one crossing per level (2, 3, 3, 4, 5) from `catalog.json` (33 crossings, 6 or 7 per level, ordered by the wood their solution needs so each level asks more than the one before: about 9 to 12 m at level 1 up to 29 to 36 m at level 5; about 15,000 combinations): low anchors on the cliff faces,
  stone towers, rock pillars in the water, or a mix. Its budget is the cheapest bridge a search found
  plus the level's spare beams.
- The wood catalog's solutions are readable trusses (`--legible`, owner's request): the cheapest bridge
  the search found could be a tangle of stays at 100 % strain that nobody would build. They start
  from trusses a person would draw (under the deck, over it, or both, tied to the anchors, mirrored on
  a symmetric crossing) and are trimmed only while the peak strain stays at or under 85 %. That bridge
  is the known minimum, the budget's base and the solidity reference.
- `tools/generators/bridges.mjs` builds the catalogs in `public/cup/games/bridges/` (`--madera` for
  `catalog.json`, the one played; without it `catalog-beams.json`, the old beam count; `--nivel n` per level
  in parallel, `--juntar` to join them, `--legible` for the readable trusses).
- The wood catalog is the one played since the owner chose it over counting beams; the lab's
  `?catalogo=` comparison did not come along.
- `solutions.json` holds known bridges for the fixed stages; `physics.test.mjs` runs them through the
  physics.

## Score

Each stage passed is worth 10 (`PUNTOS_ETAPA`), plus up to 5 for saving beams or wood against the known
minimum (`PUNTOS_AHORRO`), plus up to 3 for solidity (`PUNTOS_SOLIDEZ`), plus up to 10 for speed (all in
1:30 or less, none when time runs out, scaled by stages passed).

Solidity is relative: the engine records each bridge's peak strain while the train crosses (`pico`, 0 to
1 of the snapping point) and compares it with the catalog's bridge for that crossing (`picoReferencia`).
All of it if it is 15 points lower (`MARGEN_SOLIDO`), none if it is equal or higher. An absolute bar
did not work: the cheapest bridges peak at 90–100 %, and a local search within the budgets barely
lowered that. Since the known bridge is the cheapest, solidity and saving wood pull against each other,
so a perfect 100 is rare.

While the train crosses, a gauge at the top of the board (`medidor()`), titled "Carga" on a plate drawn
like the scene (night sky over a strip of water and rock), shows the strain live: a needle on the hardest-working beam, a red arrow outside the dial at the peak so far (with "máx." and its number under it; the needle itself keeps showing the load right now, also after the test) and a white one at the cheapest
bridge's peak. When a stage passes, a summary opens over the screen (`felicitar()`), the only place it is shown:
the wood against the budget and the known minimum, the peak strain against the cheapest bridge's, the
time on that stage and its points (stage + savings + solidity). It goes with its button, a tap outside,
or on its own after 10 s (`FELICITA_MS`), with a bar that empties; the game's clock stops meanwhile. The result explains
the sum in a table (per stage: wood against the minimum, peak strain against the known bridge's, and
its points as stage + savings + solidity), with a short legend, and shows how an unsolved stage could
have been crossed (the catalog's bridge, the train looping over it, with its peak strain).

## The scene

The day goes by along a game (owner's request): stage 1 is in the morning (blue sky, sun, brown rock),
the middle ones head into sunset, and the last is at night (`timeOfDay(t)` mixes three palettes, `MORNING`, `SUNSET` and `NIGHT`, from
0 = morning to 1 = night). The cover stays at night; the unsolved stage's bridge in the result shows that
stage's time of day.

Pixel art from `pixel.js` (sprites, particles): the train with smoke, steam and headlight, which looks as
heavy as it is (`trenDe`): old passenger cars at weight ×1, then flatcars with crates, logs, coal and
containers, and a green freight locomotive from ×1,75; sparks
when a beam snaps, a splash when something falls, birds now and then. One character per game, at a
random stage and moment: a flying saucer (`?ovni`, `?ovni=mira|pesca`), a whale (`?ballena`,
`?ballena=salto|chorro`) a mole that tunnels through a cliff (`?topo`, `?topo=anteojos|minero`), or a petrol-green boat
with a wakeboarder towed from its tower roof by a black rope, riding its wave (`?wake`, `?wake=carve|jump|fall|sink`: carving the wave, a jump off its
crest, a fall and the boat turning back with an orange flag raised to pick the rider up, or the rider sinking, only the head popping up,
and the boat coming back with a small orange flag raised). The boat comes out from just behind a cliff and
crosses slowly, not from the screen's edge, so it stays in view over a phone's narrow water.
It comes 5 to 25 s into its stage; if the stage is passed first, it moves to the next one and comes
3 s in (`mudarVisita`), and one that doesn't fit the crossing (the whale in narrow water, the mole with
no rock to dig) hands over to the boat or the saucer (`noCabe`). These only appear in the game, never on the cover.
The cover (`portada()`) loops a demo train over a bridge; once it is gone, the empty bridge rests 3 to 5 s
before the next one comes.
Their parameters are the owner's: they work from a local server or the Tailscale link, and on the site
only for someone who came in with a lab key (`INTERNO` in `ui.js`), so a player without one never
calls a visitor by hand.

### The house style (owner-approved; `?style=pixel` for the old art)

Players said the pixel art does not look like the rest of the app, and Stick Ninja does (owner's request,
2026-10-25). The game is drawn in the house style (`neon.js`), approved by the owner the same day
with all its pieces (the scene, the bullet train and the visitors), and since D-456 everywhere it plays
(`NEON` in `scene.js`); `?style=pixel` still brings back the pixel art. Smooth shapes and soft glows, the home page's
palette and Stick Ninja's night. The cliffs and pillars are dark silhouettes with a neon edge, two ranges
of hills stand behind the gap, the beams are glowing rods in the house's yellow that warm to pink and red
with the strain, the fixed joints are pink lights. The day keeps going by in the house's colors: a bright
blue morning with white clouds (the first neon palettes were all so dark that every stage read as night;
the owner asked for a real day, 2026-10-26), a sunset in the title's yellow → pink, the home page's night. The page gets the `tv-neon` class (a
glass gauge, no pixelated train beside the title).

The owner found that first neon train too childish and asked for smoother, more modern options with a
metallic finish. Of four designs (a chrome bullet train, a 1930s art deco streamliner, a brushed aluminium
metro and a glossy black one outlined in neon) the owner chose the bullet train, and asked for the same
nose at both ends, since such a train runs either way, and for colors. `trains.js` draws it: the last car
is the front car turned around, with red tail lights, drawn 3 art units back because it is longer than the
wagon whose place it takes. Its wheels are small and barely peek under a low dark skirt, so it seems to glide along the
deck while still touching it (owner's request). It is the neon style's train (`?train=clasico` brings back the first one), in
seven colors (`BALAS`: silver, pearl, graphite, ruby, gold, mint, lilac; `?train=bala-rubi`…), all shown
at `/labs/bridges/trains/` ("🚄 Los colores del tren bala" on its La Bodega card), each with a button to play
with it. Each stage draws its color at random, never the same as the stage before (`trenDe(e)` in `neon.js`, the
owner's request): the color is only paint, the weight stays the stage's, in the physics and in the title,
and the small train beside the title has the stage's color (`trenMini(carga, e)`).
Each stage draws only the colors whose body stands out against that stage's sky and far hills (WCAG
contrast ratio of at least 1.8, `CONTRASTE_MIN` and `balasPara(t)` in `neon.js`, owner's request): in the
morning only pearl, at sunset silver, pearl, gold and mint, at night all seven. If no color passed, the
one that stands out the most is used; `contrast.test.mjs` checks every stage has one.

The visitors live in `visitors.js` (when each comes and what it does), shared by both styles: they draw
through a renderer, the pixel one or `neon-visitors.js`'s `pincel`, which has the same methods and draws
each pixel sprite as shapes (a chrome saucer with a glass dome and blinking lights, an orange fish, a
whale with a pale grooved belly, a velvet mole with a pink nose, a glossy petrol-green boat and its rider),
plus four pieces drawn whole (the saucer's beam, the boat's wave, the rider in the water, the flag).
The whale leans steeply going out and coming back (owner's request), and leaps higher than before (in both styles).
`/labs/bridges/visitors/` ("🛸 Los visitantes" on its La Bodega card) shows them up close, with buttons that play
a game where each one comes in stage 1.

Its sprites also draw the home page's first teaser (D-430): `tren-en-vilo-pronto`, on through
2026-10-28, a looping MP4 (a GIF until #846) of a train stopping at the edge of a gap, no name and no link, made by
`marketing/splash/teaser.mjs` from `marketing/splash/teaser/bridges.html`, which imports `pixel.js`.
A sprite changed there changes the teaser only once the MP4 is remade. At launch the splash
`tren-en-vilo-ya` replaced it (D-456): a clip of a bridge built and crossed (`public/assets/splash/bridges.mp4`),
the game's name, what it is, that it is in Uno al día and La Copa, and ▶ Jugar
(`marketing/splash/campaigns/tren-en-vilo-ya/`).

## Exceptions to the canons

- The visitors' parameters (`?ovni`, `?ballena`, `?topo`, `?wake`) and `?train=` are Spanish or read directly with
  `URLSearchParams` (`param()` in `neon.js`), not through `parametros.js` (C-18, D-266). D-456 kept them as the
  owner's tools, not player-facing URLs: the visitors' only work in the workshop or with a lab key.
- The Gran Final skips it (`NOT_IN_FINAL`), the only game of the pool that does: seven minutes of building
  do not fit a round of the final.

## Migrated to the design system (D-533, #1193)

The lab's stylesheet, `public/labs/bridges/style.css` (read today only by the two lab sheets `/labs/bridges/trains/` and `/labs/bridges/visitors/`; the game itself is styled by `public/cup/games/bridges/style.css`), copied nothing of the game shell and is now written on the tokens: 52 lint hits to 0 beyond two escapes in `docs/design-allowlist.json` (the cover's train at 2.3 rem, a plank's 3 px corner). The planks' wood and steel and the strain gauge's plate are the game's own tokens (`--tv-*`) at the top of the sheet. Moved to a token, all intended: the heavy load in `--orange` and the hurried clock and the given-up stamp in `--pink` (were pale oranges and pinks of their own), the current stage's dot in `--ink`, the summary's veil and the neon gauge on `--bg1`, and sizes between two steps to the nearer one. The two lab sheets' computed styles are unchanged (none of their elements uses these classes).

Tren en Vilo's sheet (`public/cup/games/bridges/style.css`) had no copies of the shell and is now written on the tokens: 40 lint hits to 0 beyond one escape in `docs/design-allowlist.json` and DESIGN.md §4 (a plank's 3 px corner). Its own colours are tokens at the top of the sheet (the warnings, the pixel meter's gradient and border, the planks and steel bars, the summary's night, the neon meter), every value unchanged; the board's tint is `--purple` and `--bg3` at an alpha. What the player may notice: the summary's countdown bar is a pill (its 3 px corner on a 5 px bar), the meter's gap 2 px and bottom padding 4 px (were 1 and 3), 4 px between planks (was 3), and the sizes between two steps took the nearer one (the stage 1.5 → 1.4 rem, the summary's title 1.35 → 1.4, the load line and notice 0.95/0.92 → 0.9, the stamp 1.3 → 1.2, the note 0.82 → 0.85, the meter's title and the summary's lines 0.78 → 0.75).

- **Stage signal** (idea solo-left-at-stage): each time the stage changes the game calls `ctx.etapa(n)`, 1-based; `trackStage` in `transport/stats.js` writes it as `st` in the solo live record, and the panel's 🧍 Individual «where they leave» reads it (docs/PANEL.md). With `?test` it goes to `window.__etapas` for the e2e script.
