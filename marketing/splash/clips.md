# The splash's clips

A few seconds of each game being played, for the promotional splash over the home page (D-351).
They replace a still picture: the owner found the link cards repeated the texts next to them.

| | |
|---|---|
| Files | `public/assets/splash/<game>.mp4` (360×360, 12 fps, muted, loops) and `<game>.jpg` (its poster: the board solved) |
| Games | 🚇 Rutas rotas (`routes`), 📐 Loteo (`plots`), 🖌️ Pintaminas (`paint-mines`), 🚂 Tren en Vilo (`bridges`), 👀 Memorice (`memory`, with `memory-start.jpg`, recorded behind its flag with `flags`) |
| Made by | [`capture.mjs`](capture.mjs): the real game in headless Chrome, its solution played slowly while the board is shot |

## How to rebuild them

```bash
python3 -m http.server 8771 -d public &                          # the worktree's site
SITE=http://localhost:8771 node marketing/splash/capture.mjs [routes|plots|paint-mines|bridges]
```

A new game: one entry in `GAMES` in `capture.mjs` (its page, its board's selector, when it is
ready, and how to play its solution through the game's test hook), then its item in the campaign
(`video` and `img` in `public/assets/js/splash.js`).

The making-of page (`/making-of/`) has its own clips (Where Is It?, Liar's Dice, Shinobi, Babel: 2x,
in English, for projecting), recorded by [`tools/generators/making-of-clips.mjs`](../../tools/generators/making-of-clips.mjs)
into `public/making-of/clips/`; its header says how to run it.

## Real play of an action game (Croc!, Tembleque)

A game that moves on its own (a timer, physics, traffic) cannot be shot like a board: a headless
recorder drops frames, and a solution played slowly looks fake. The way that worked for
`nos-volvimos-locos` (2026-11-21), in [`croc-wobbles-clip.mjs`](croc-wobbles-clip.mjs), which a new game
copies or imports (`take`, `EASY`, `HARD` are exported; Tembleque's cover loops reuse them):

1. **Drive the page's clock.** Before the page loads (`Page.addScriptToEvaluateOnNewDocument`),
   `performance.now` and `requestAnimationFrame` are replaced; `__tick(ms)` moves time on and runs one
   frame. The recording is smooth whatever the machine, and the same seed plays the same take every time.
   Not MediaRecorder: headless throttles it (35 frames for 12 s).
2. **A bot through the game's own input.** Through its test hook (`window.__croc.act`, `window.__balanza`)
   or its real events (pointer, keys); never by moving its state by hand. Make it play well enough to show
   the good moments (a fruit, a dash, a balanced drop), with a fixed `seed`.
3. **Keep the game's picture at full quality.** A game that lowers its resolution when frames come slowly
   needs its own switch (`?quality=1`) and 60 frames a second (`sub: 2`).
4. **An in-page camera.** Each frame, the game's canvas is drawn into a fixed-size canvas through a
   camera (`z`, `x`, `y`, eased each frame) and saved with `toDataURL`; ffmpeg encodes the JPEGs
   (libx264, crf 27–29, `+faststart`, no audio). The camera reads the game's state to know where the
   action is.
5. **Words on the canvas.** If the game writes words (¡CERCA!, ¡CLAVADO!), either record one clip per
   language (`video: { es, en, pt }` in the campaign) or leave them out of the take by patching
   `fillText`/`strokeText` for strings with letters (the cover loops: one clip for every language).
6. **An endless loop.** Record N frames, keep frames B…N, and crossfade the last B into frames 0…B
   (`xfade=fade`, B = 0.8 s). Push the camera in a little at both ends, so the seam joins two shots
   framed alike. The poster is frame B, the loop's first.
7. **Look at it before anyone else.** A contact sheet (`ffmpeg … select='not(mod(n,25))',tile=4x4`) shows
   every framing problem at once: something cut at the edge, the action out of the shot.
8. **Measure the window** with `tools/e2e/splash/margins.mjs` at 390×844, 360×640 and 1440×900 (D-570),
   and give the owner a live link, never a file: a lab key on juegosdesalon.cl, or the PR's preview
   (which needs its own `?key=` once per browser, PREVIEWS.md).

What the owner said, so the next one starts there:

- **Zoom little.** "Mucho zoom que marea": Tembleque's cover's first camera followed each fall and pushed
  in up to 1.7×; the calm one leans in 4–14 % as a piece lands, eases slowly (5 % a frame) and breathes
  about 1 %. Movement should come from the game, not the camera.
- **Show what the card says.** The easy loop's card names the claw, and the first shot left it out of
  frame: a wider shot shows the claw's rail whole (usability, U-36).
- **Clips big enough on a real phone.** 104 px felt small on a Pixel 9: `bigClips` (README).
- **Play opens the cover, not the game**, so a newcomer sees what it is first.

## A take from the middle of a game (the welcome carousel)

The welcome's carousel (`public/labs/welcome/`, a prototype) shows every game being played. The one-player
board games had no launch campaign, so no clip: theirs are `mid` takes, in [`mid-takes.mjs`](mid-takes.mjs),
recorded by `capture.mjs` (`node marketing/splash/capture.mjs tango`). What the owner asked for (2026-12-11):

- **Real play**: moves on the real board, through real input (the mouse over the page, as a finger: taps and
  drags). Nothing drawn, no cover, no instructions.
- **Never the end**: the take stops before the last moves. No solved board, no result, no score summary; the
  feedback of one move (how close a year or a pin was) is play, a game's result is not.
- **Calm**: no camera; 6 to 10 s, a move every half second or so, and the end dissolves into the start (0.5 s).
- **Square**, 360 px for a board alone, 480 px when the picture carries words (a clue over its cards, a keyboard
  under its boxes; the window is made wider, `view`, so the square fits).
- **Words**: a board with no words is one file for every language (`tango.mp4`); one with words is recorded per
  language (`lang`): `agents-es.mp4`, and `-en` and `-pt` can follow (another `lang`, its own words to type).

| | |
|---|---|
| Files | `<game>.mp4` (or `<game>-es.mp4`), `<game>.jpg` (a still from the middle of the take, `poster`) and `<game>-start.jpg` (the loop's first frame) |
| Games | ☀️ `tango`, 👑 `queens`, 〰️ `zip`, 🧶 `untangle` (no words) · 🕵️ `agents-es`, 🔤 `word-es`, 📅 `year-es`, 📍 `where-es` |
| Again from the middle | `routes-play`, `plots-play`, `paint-mines-play`, `bridges-play` (stops before 🚂 Probar: the crossing is the stage's end), `dominorama-play` (their splash clips end on the solved board), `sudoku-play` (its splash clip never ends, but zooms). The splash keeps its own clips; Memorice's (`memory.mp4`) shows rounds, never an end, so it has no `-play` |

How they are shot, and why:

1. **Chrome's screencast, not screenshots.** A screenshot took a third of a second on the Mac mini (3 frames a
   second: a dragged line jumped). `Page.startScreencast` on a second connection gives every painted frame with
   its time; ffmpeg lays them out by those times (the concat demuxer), so the clip plays at the pace it was played.
2. **Drags by the clock.** Chrome answers each mouse move once it is painted, so a drag of N steps lasts as
   long as the machine is busy: `glide` moves by elapsed time instead.
3. **The solution from the page's own engine** (`import('/cup/games/<game>/engine.js')` with the seed `KQRST`),
   played only part of the way. A game by levels (Zip, Desenredo) solves its first small boards before the take (`setup`).
4. **The still is chosen** (`poster`, 0 to 1): a frame caught between two states (Agentes scrambles its clue as
   it changes) is not a poster. Look at the `.jpg` as well as the contact sheet.

## Group games, mid-game (Dudo, Generala, Batalla naval, Ahorcado, Línea de Tiempo, Toque y Fama)

[`group-clips.mjs`](group-clips.mjs) records the games played with buttons and overlays rather than on one
board (2026-12-11, for the welcome carousel). What differs from `capture.mjs`:

- **Only play, never the end.** Each take plays its way into the middle of a game first (solo or against the
  phone, no room), films a few moves made through the page's own buttons, and stops with the game unfinished.
- **Chrome's screencast, not screenshots.** A screenshot loop gets 4 frames a second here (each waits for a
  frame of its own): dice tumbling looked broken. The screencast sends a frame on every change (20 to 30 a
  second); it is 1x, so each game's screen is at least as wide as the clip (480 px).
- **A square of a wider screen when the play is tall.** Generala's dice and card, or Toque y Fama's keypad and
  clues, are taller than a square of a phone: the page is opened 560 to 640 px wide (its column stays centred)
  and the square is the full width from the board down. No zoom, no camera.
- **The loop**: the last 0.6 s fade into the first (two inputs to `xfade`; with `split` the clip ended halfway).
- **Files**: `<name>.mp4`, `<name>-start.jpg` (its first frame) and `<name>.jpg` (a still from the middle);
  `hangman-es` and `timeline-es` show Spanish words, the other four serve every language.
- **More takes for the icon view** (2026-12-12, `icon-flip.js` SHOTS): `battleship-hit`, `hangman-draw-es` and
  `timeline-drag-es` are new entries of `group-clips.mjs`, which also gained a per-take `fps` (default 15) and
  prints the frame intervals it got, so a take that stutters shows in the report. Fotón's is `photon-win` in
  `mid-takes.mjs` (`capture.mjs photon-win`): unlike the welcome's takes it plays to the win, every mirror right,
  the beam lighting each star and the stage cleared (the owner: the win is what shows the game's power).
- **Smooth Dudo: drive every clock.** [`liars-dice-smooth.mjs`](liars-dice-smooth.mjs) films Dudo's dice at
  30 fps by moving the page's clock (`requestAnimationFrame`, `performance.now`) **and `setTimeout`** on 1/30 s a
  frame. With only rAF virtual, the game's real 350 ms «the hand stopped» timer fired between two slow frames and
  the dice landed early. Any take of a game with timers in its animation drives them too. Output
  `liars-dice-smooth.mp4` and `-start.jpg`; run `SITE=http://localhost:8793 node marketing/splash/liars-dice-smooth.mjs`.
- The dice and words change between runs (the pages' ambient animations draw from `Math.random` too), so
  **look at the contact sheet** each run leaves in `/tmp/clips-groups/<name>-sheet.png`.

```bash
python3 -m http.server 8774 -d public &
SITE=http://localhost:8774 node marketing/splash/group-clips.mjs [liars-dice|generala|battleship|hangman|timeline|bulls-and-cows]
```

## Teasers

A game that is still coming gets a drawn scene instead of its play (D-430): a page in
[`teaser/`](teaser/) draws each frame with the game's own sprites, and [`teaser.mjs`](teaser.mjs)
turns it into `public/assets/splash/<game>-teaser.mp4` (512×320, crisp pixel art; a GIF until #846,
five times heavier), its first frame `<game>-teaser-start.png` as the poster and a `<game>-teaser.png`
still for reduced motion. Its item has only the picture (`video`, `img`, `still`, `ratio`).

```bash
node marketing/splash/teaser.mjs [bridges]
```

## History

- **v1 · 2026-10-18:** the three games out of the lab (D-332), for the demo campaign `tres-juegos-demo`.
- **Teaser v1 · 2026-10-22:** 🚂 Tren en Vilo (`bridges`), still in the lab, for `tren-en-vilo-pronto` (D-430).
- **v2 · 2026-10-26:** 🚂 Tren en Vilo (`bridges`) out of the lab, for `tren-en-vilo-ya`: a wood stage
  built beam by beam (the mouse drags each beam of its known solution), then the train crosses. It ends
  as the train leaves, before the stage's summary covers the board; the poster is that last frame.
- **2026-11-21:** 🐸 Croc! and ⚖️ Tembleque, still in the lab, for `nos-volvimos-locos`: [`croc-wobbles-clip.mjs`](croc-wobbles-clip.mjs) drives the page's clock frame by frame while a bot plays the real game, and a camera pushes in on what happens (a dash, a fruit, a balanced drop). One clip per language (`croc-<lang>.mp4`, `wobbles-<lang>.mp4`), since both games write words on their canvas; a campaign's `video`, `img` and `still` can now be `{ es, en, pt }`. Tembleque's goes from easy into hard through a zoom. The way it was made, and what to repeat, is in
  "Real play of an action game" above. The recorder is shared: it exports `take`, `EASY` and `HARD`, and [`tools/generators/wobbles-cover.mjs`](../../tools/generators/wobbles-cover.mjs) borrows them for Tembleque's cover loops (`public/wobbles/cover/{easy,hard}.mp4`, no words, one clip for every language).
- **2026-12-11:** the welcome carousel's eight `mid` takes (above): Tango, Reinas, Zip, Desenredo, Agentes, Toque y Fama: Palabra, ¿En qué año? and ¿Dónde queda?, not yet in any campaign or page.
- **2026-11-21 (Tembleque's cover):** its cover's SVG drawing became a 10 s loop of each level
  (`public/wobbles/cover/{easy,hard}.mp4`, [`tools/generators/wobbles-cover.mjs`](../../tools/generators/wobbles-cover.mjs)),
  no words, a crossfade at the seam. The first camera was too much ("mucho zoom que marea"); the second is calm.

## The card under a result

[`next-clips.mjs`](next-clips.mjs) records nothing: it cuts and frames these same clips for the «Otro juego» card
(`public/assets/js/next-game.js`, D-650) into `public/assets/splash/next/<game>.mp4` and its still, about 5 s and 50 KB
each. A game new on the home page needs its row there; run it with the game's id.
