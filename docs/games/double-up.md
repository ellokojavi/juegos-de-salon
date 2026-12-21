# 🔢 Doblete (lab, in Juegos en prueba)

A sliding-tile number puzzle for one player, **inspired by [2048](https://play2048.co/), by Gabriele Cirulli**:
the cover says so with its link, and so does its card in /labs/ (the owner, 2026-12-18). The owner showed the
game in a video (`https://youtu.be/wnNGzMn5csQ`, watched with the `watch-video` skill) and asked for our version:
first the game and its dynamics, the name later. The owner named it **Doblete** (en Double Up, pt Dobradinha) on
2026-12-18, from a brainstorm ("Dobles" was the working name; it never left this branch, so nothing to migrate). Id `double-up` (C-20). Only the mechanic comes from 2048; the name, the
look (the site's neon tiles on the dark board, not 2048's beige and orange) and the layout are ours.

**Icon:** its own drawing, `public/labs/double-up/icon.svg` (the owner's pick of five, 2026-12-18): a mini board
whose tiles double, 2 4 8 16, in the game's tile colours. It shows on the cover, the top bar's chip, the result and the
/labs/ card (as Blackjack's, a lab game outside the catalog); 🔢 stands in for it in text (titles, share messages).

## Resumen

- **Where:** `/labs/double-up/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s
  🎲 Juegos en prueba. Not in `GAMES` while it is in the lab (only a `LAB_NAMES` entry in `games.js`, so its signals have a name in the panel). Id `double-up` in the usage signal and in
  `localStorage` (`juegos-de-salon:double-up:session`, `…:record-solo`, which keeps the best score and, since 2026-12-20, the highest tile ever made on the phone, for «🌟 ¡Tu primera ficha de 256!», said once per value from 128 up). Its facts are in `game.json`.
- **For whom:** one player. In es, en and pt.

## Reglas

A 4×4 board starts with two tiles. A swipe (read while the finger travels: 22 px along one axis, and not within about 10° of the diagonal; or an arrow key) slides every tile that way as far as it goes; two
equal tiles that meet become one with their sum, and each tile merges once per swipe (2 2 2 2 → 4 4). Every
swipe that changes the board adds a 2 (a 4 one time in ten) in an empty cell; a swipe that changes nothing adds
nothing. The score adds the value of every tile made. Reaching 2048 is celebrated and the game goes on. The
game ends when the board is full and no swipe merges anything, or when the player ends it (🏳️ Terminar, two
taps through `createConfirm`, U-15).

The luck is a seed (`engine.js`): the same seed gives the same first tiles and the same draws, and the
generator's state is saved with the game, so a resumed game draws what it would have drawn.

## The merge (the owner, 2026-12-18: «compelling animations when blocks fuse … entertaining and novel»)

Tiles are placed with `translate` (not `transform`), so the squash's `scale` grows a tile in place. Per merge
(`fuseFx` in `game.js`, styles at the end of `style.css`): the new tile lands like jelly (squashed, stretched, a
white flash), a ring in its colour opens (a second one from 64), sparks and little squares burst out, more and
farther the bigger the tile (5 + 2 per doubling, up to 28), and «+N» rises from it; the points box jumps. Per swipe
(`swipeFx`): the board thumps from a 128, shakes from a 512, quakes at 2048; three merges or more in one swipe
say «Combo ×N» over the board, and two merges of the same value say «¡Dos de un tiro!» instead, three «¡Tres de un tiro!», four «¡Cuatro de un tiro!» (not «¡Doblete!»: in the game that word means doubling a tile, the owner 2026-12-21). Reaching 2048 for the first time puts «¡Llegaste a 2048!» over the board, with
confetti and a vibration, without moving the board. The 2048 tile and anything above glow. Under
`prefers-reduced-motion` none of it plays. `tools/e2e/double-up/game.mjs` checks the effects on a crafted board
(`window.__doubleUp.set`) and that they clean themselves up.

## Modos

Two ways to play (the owner approved «Doblete en 60» on 2026-12-20, replacing the single «Empezar» of 2026-12-18):

- **Doblete en 60** (the yellow «Jugar hoy»): sixty moves on the day's board (seed `day:<local date>`), the same for
  everyone; the game ends on its 60th move or when stuck (`E.SIXTY`, `endedBy`). The second score box counts the moves
  left («Quedan», pink from the last ten). It ranks in its own table, `double-up_60` (`avisoPartida` with
  `variante: '60'`, D-331), the one the cover shows («Ranking de Doblete en 60»). The day's 60 is played **once**: it
  counts as played when it starts (`day60` in `…:record-solo`), so the board cannot be rehearsed; afterwards the cover's
  line says «✅ Hoy hiciste N puntos en 60 jugadas. Mañana hay otro tablero.» and the yellow button is the free game.
  Uno al día's `?today` is the same game; La Copa's `?seed=` (or a shared link's) plays the 60 on that seed, any number
  of times, and the start says «Empezar». Its best is `best60`.
- **Partida libre** («♾ Partida libre», quiet under the start): a new random board to the end, the record chase and
  `score` as its best, ranking in the table `double-up`.

Still to come: Doblete in Uno al día (`unoAlDia` in the manifest) and in La Copa's pool, which pass those seeds; the
game already plays them.

## Flujo

Intro (cover per C-22: the stage, a small board playing itself with the game's own engine and tiles, a swipe every 0.9 s, from a 128 it starts again, only while the cover shows, still under reduced motion; then the icon beside the title, tagline, the 2048 credit, one yellow «Empezar» with the game's
drawing, «📖 Instrucciones · 👤 Entrar», the ranking, the footer) → play (points and best, with «faltan N» under the record while the game is behind it and the box gold once it falls; the board; one slot under it with the swipe hint until the first move, then the ladder of tiles: a square per value lit to the game's highest tile, the next one outlined, «→ 512»; 🏳️ Terminar) → result
(the final board, small, in the icon's place; the verdict by the tile reached, «¡Llegaste a 256!» (below a 16, how it ended); the score big; how it ended, the moves and the time played (only while the page shows, a pause between moves counting 30 s at most); «¡Nuevo récord!» or, at half the record or more, «🔥 A N puntos de tu récord.»; the offer to save the score; 🔁 Otra
partida, the share with the final board as squares; the exits from
`fin.js`; the ranking).

### The moments around a game (PR 5 of the roadmap)

- **Start over safely**: over a game left halfway, «Empezar» asks first («¿Empezar otra partida?», two taps, U-15).
- **A first game on this phone**: a 👆 slides across the board until the first move, and the first merge ever says
  «✨ ¡Eso! Dos iguales se vuelven una.» once (`taught` in `…:record-solo`).
- **A tight board** (two empty cells or fewer and two ways out at most): the board's edge pulses pink, and the
  heartbeat plays once each time it gets there.
- **The last move**: the board dims under «Sin jugadas» for 1.5 s, then the result.
- **Leaving the page** (hidden) saves the game and stops its clock.

### Undo, rationed (approved by the owner, 2026-12-20)

In «Partida libre» only (the 60 stays the same for everyone): «↩️ Deshacer · N» beside «Terminar». Two per game, and
one more the first time the game makes each tile from 128 up. It brings back the state before the last swipe (up to
four back), luck included, so the same swipe draws the same new tile: an undo cannot reroll the board. During the
last move's hold it calls the ending off. The clock goes on; the usage signal's `detalle` adds `↩️N`. Saved with the
game (`undo` in the session).

### Sound (C-4)

Each merge plays its tile's note, `SFX.note(step)` in `sound.js`: a plucked triangle up a major pentatonic from C4
(a 4 is C4, a 2048 the top of the second octave); a swipe with several merges plays them as an arpeggio, lowest
first. The explosion (`SFX.hit`) is kept for a 512 or more; a swipe with no merge taps.

## Protocolo de mensajes

None: one phone, no room. The whole state is saved after every swipe (`createSessionStore`, C-6); Back mid-game
asks first and can start over (`backGuard().restartWith`, D-628).

## Archivos

- `public/labs/double-up/game.json`: the manifest (#1249), `rules.js`: data and LOCALES, `engine.js`: the pure rules,
  `engine.test.mjs`, `game.js`: screens, the board's animation and the swipes, `style.css`: the board and tiles, on the tokens (the board's layers are `.board-cells`, `.board-tiles` and `.board-fx`: a bare `.tiles` collides with the footer's row, design lint `collides`).
- `tools/e2e/double-up/game.mjs`: plays today's board to its end, a free game ended by hand, swipes with pointer
  events and keys, resumes after a reload, and measures the result (`checkResult`);
  `node tools/e2e/conformance.mjs labs/double-up` checks the canons; `landing-fold.mjs --only double-up` the cover.
- Test hook: `window.__doubleUp` (`state`, `mode`, `swipe`, `finish`, `start`, `readSwipe` the finger's path read as a direction, `set` a given board).

## Roadmap (the evaluation of 2026-12-20)

A deep evaluation found a faithful 2048 with a great merge effect but nothing to aim at before a 2048 that 900
simulated games never reached (medians 128–256), and no reason to come back. The owner approved the whole plan,
with the rationed undo and «Doblete en 60» (2026-12-20). Everything stays inside Doblete in the lab: no new lab
flag. One PR each, in this order; ✅ marks what is merged.

1. **The plaque after a combo** (#2388): the 2048 message was invisible after any «Combo ×3».
2. **The board reads, the finger is fast**: 2 and 4 stand out from an empty cell, 16 apart from 8, dark ink on 512
   and 1024, a second lap of colours past 2048 with a gold rim, tiles with a lip; the hint only until the first
   move, in the device's words; the swipe read while the finger travels, anywhere on the play screen, never on a
   slant; a blocked swipe leans the board; no season touch over a board in play; the tagline promises what
   everyone gets («¿Hasta dónde llegas?»).
3. **A goal in every game**: the ladder of tiles over the board (the next one outlined), «¡Tu primer 256!» the first
   time ever, the record chase in the Récord box and its flash when it falls.
4. **A result that asks for one more**: the verdict by the tile reached, the final board, how far from the record,
   the time counted only while playing. (The share text keeps only the header and the challenge, D-171: the score
   is in the image.)
5. **The worst moments**: «Empezar» over a game left halfway asks first; the last move holds on the board before
   the result; a full board warns; a first game shows the swipe once.
6. **Musical merges**: each tile its note (2 → 2048 up a scale), a combo an arpeggio, the explosion only from 512.
7. **Doblete en 60** (approved, PR 7): sixty moves on the day's board, the same for everyone, its own ranking; the endless
   game stays as «Partida libre». Uno al día's `?today` and La Copa's `?seed=` play the 60.
8. **Undo, rationed** (approved, PR 8): in «Partida libre» only, two per game and one more at each new tile from 128.
9. **The calls** (PR 9): two merges of the same value in one swipe say «¡Dos de un tiro!», three «¡Tres de un tiro!» (first «¡Doblete!», changed by the owner).
10. **A cover that plays itself** (PR 10): the stage of C-22, a small board doubling its way up, silent and still under
    reduced motion.

Left for the owner: ranking «Partida libre» by the highest tile, a personal stats panel (C-22 allows nothing more
on a cover), and a two-phone duel (rooms are a new feature).

## Excepciones a los cánones

None.
