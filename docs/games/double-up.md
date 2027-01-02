# 🔢 Doblete (launched 2026-12-27, 7:11 Pacific)

A sliding-tile number puzzle for one player, **inspired by [2048](https://play2048.co/), by Gabriele Cirulli**:
the cover says so with its link, and so do its launch splash's last screen and its card in /labs/ (the owner, 2026-12-18 and 25). The owner showed the
game in a video (`https://youtu.be/wnNGzMn5csQ`, watched with the `watch-video` skill) and asked for our version:
first the game and its dynamics, the name later. The owner named it **Doblete** (en Double Up, pt Dobradinha) on
2026-12-18, from a brainstorm ("Dobles" was the working name; it never left this branch, so nothing to migrate). Id `double-up` (C-20). Only the mechanic comes from 2048; the name, the
look (the site's neon tiles on the dark board, not 2048's beige and orange) and the layout are ours.

**Icon:** its own drawing, `public/double-up/icon.svg` (the owner's pick of five, 2026-12-18): a mini board
whose tiles double, 2 4 8 16, in the game's tile colours. It is its `icon` in `game.json`, so it shows everywhere the site
shows the game (DESIGN.md rule 9), its link card included; 🔢 stands in for it in text (titles, share messages).

## Resumen

- **Where:** `/double-up/`, out of the lab since 2026-12-25 (D-517's way): the page sends a visitor home until
  flags/double-up is on for them; `/labs/double-up/` and `/labs/doubles/` are bridges. Its /labs/ card says it is ready to
  launch, carries the 🚀 switch and moves to La Bodega with the flag. Id `double-up` in the usage signal and in
  `localStorage` (`juegos-de-salon:double-up:session`, `…:record-solo`, which keeps the best score (`best`), the highest tile ever made on the phone (`tile`), the day's last finished board (`day`) and the tiles of the last seven (`days`)). Its facts are in `game.json`.
- **For whom:** one player. In es, en and pt.
- **Status:** prepared on 2026-12-25 (the owner: «que se incorpore completamente … y con un switch lanzarlo»); **launched
  on 2026-12-27 at 7:11 Pacific** (15:11 UTC; the owner had named 2027-01-01 and brought it forward: «ahora, no el 1 de enero»), by `launch.yml`
  dispatched from the session. One flag, `double-up`, opens it everywhere at once: the home page with ✨ Nuevo, the
  search and the filters (Lógica), the first-visit welcome, «Otro juego», Rankings, La Copa's 🎲 and list, and Duels. See
  «The launch» below.

## Reglas

A 4×4 board starts with two tiles. A swipe (read while the finger travels: 22 px along one axis, and not within about 10° of the diagonal; or an arrow key) slides every tile that way as far as it goes; two
equal tiles that meet become one with their sum, and each tile merges once per swipe (2 2 2 2 → 4 4). Every
swipe that changes the board adds a 2 (a 4 one time in ten) in an empty cell; a swipe that changes nothing adds
nothing. The score adds the value of every tile made. Reaching 2048 is celebrated and the game goes on. The
game ends when its moves run out, when the board is full and no swipe merges anything, or when the player ends it (🏳️ Terminar, two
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

### Checkpoints (the owner, 2026-12-22)

A game starts with **60 moves**. The first time it makes a 64 it is given 40 more, a 128 gives 80, a 256 gives 130, a
512 gives 240 and a 1024 gives 460 (`START` and `GRANTS` in `engine.js`); what was left is kept, and nothing is given
after 1024. A checkpoint reached on the last move keeps the game going. They replaced the two modes of 2026-12-20
(«Doblete en 60» and «Partida libre»), which a collaborator found one too many: one game, short for who starts and
long for who plays well.

**Tight at the top** (the owner, the same day): the first numbers (+40, +100, +150, +300, +600) left whoever got to 1024
with moves without end, so playing well stopped counting. A swipe adds 2.2 to the board on average, so a tile takes at
least its value / 2.2 swipes, and a tidy game little more; the moves given before 1024 and 2048 are now under 1.2 times
that (`engine.test.mjs` holds it). From `tools/generators/double-up-grants.mjs`, which plays four kinds of player with the
real engine:

| | First numbers | Now |
|---|---|---|
| Moves to spare on reaching 1024, expert (median) | 138 | 49 |
| Moves to spare on reaching 2048, expert (median) | 263 | 45 |
| Games ended by the moves, not a full board, expert | 43 % | 62 % |
| Reach 1024, good player | 74 % | 29 % |
| Reach 2048, expert | 48 % | 28 % |
| Reach 128 / 256, casual | 81 % / 62 % | 81 % / 57 % |

## Modos

One way to play, on three boards (`P.mode`):

- **`day`**, the yellow «Jugar hoy»: the day's board (seed `day:<local date>`), the same for everyone, played
  **once**. It counts as played when it finishes: left halfway, the cover offers «Continuar» without «Borrar»
  (deleting it would deal the same board again, already seen), «Jugar hoy» opens it where it was (the session is kept
  48 h), and the back guard does not offer to start it over. Finished, the cover says «✅ Tablero
  de hoy: N. Juega nuevamente para mejorar tu ranking.» and the button is «Otra partida». An old link's `?today` opens the same plain cover.
- **`seed`**: a shared link's `?seed=`, any number of times; the start says «Empezar».
- **`other`**: every game after the day's, a new random board with the same rules.

**Every game ranks**, whichever its board (the owner, 2026-12-29: «hagamos que todas las partidas cuenten»). Until then
an «Otra partida» counted only for the phone's own record, and nothing said so: a player's best game, 8696, never
reached the ranking under it.

The ranking is `double-up_checkpoints2` (`avisoPartida` with `variante: 'checkpoints2'`, D-331), «Ranking de Doblete»;
the older tables, `double-up`, `double-up_60` and `double-up_checkpoints`, are not shown, since their scores came from other rules. A game saved before the change goes
on with these rules.

## La Copa, Uno al día and Duels

`copa: { pozo: 23 }`, `unoAlDia: { orden: 28, desde: '2027-01-20' }` and `duel: true`. The three play it the way Derrape does:
`public/cup/games/double-up/` frames the game's own page full screen as `/double-up/?cup=<seed>` (`game.js` `CUP`): the
seed's board, the same for everyone, at once, with no cover, no record of this phone and nothing sent to the boards;
60 moves, checkpoints, undo and «Terminar» as always. After every swipe the page hands its board to the cup (`{ game }`), which keeps
it, so in a cup day and in Uno al día a reload goes on where it was (a practice on the generic page keeps nothing, as in every game); at the end it posts `{ done, points, tile, moves, ms, card }` and the cup shows its result.

- **The score is 0 to 100** (`score` in `cup/games/double-up/engine.js`): La Copa's results stop at 1000 and Doblete's points
  pass 20,000, doubling with every tile, so it grows with the logarithm of the points: `12 × (log2(points) − 6.1)`. Over
  900 games of three simulated players, the median game that ends at 64 scores 44, at 128 54, at 256 66, at 512 81, at
  1024 94, at 2048 99. **A tie** goes to whoever made more points (`d`, the points over 100).
- **Uno al día and Duels open it on La Copa's generic page**, `/cup/suelto/?double-up` (`cupPage` in `games.js`): the game's
  own page is its cover and reads neither `?today` nor a duel's round. **Its own day's board and Uno al día's are two
  different boards**, as for every game with a daily of its own.
- Uno al día takes it by date, never by flag: the first deck shuffled from 2027-01-20 deals it for the first time on
  **2027-01-28** (it was the 21st until Matiz joined that deck, 2027-01-01).

## The launch

- **One switch**: flags/double-up to *all* (🚀 on its /labs/ card, or the `launch` workflow at an hour, with the splash).
- **The splash**, `doblete-ya` (`public/double-up/launch.js`; the owner's rounds of 2026-12-25; its folder
  `marketing/splash/campaigns/doblete-ya/`): made, on from the launch; `requires: ['double-up']`, so it cannot show before the game. It sounds from the start (the owner, 2026-12-26):
  where the browser refuses sound before a touch, it comes with the first merge, the player's own: two 2s pull at each other and
  a hand drags one over, with no word asking for it; left alone they merge by themselves after 4.6 s (a touch, or ← → Enter Space on a keyboard, makes them merge at once).
- **The splash runs for a week**, until 2027-01-03T16:00:00Z (8:00 Pacific), after the New Year cup's while that one is on; Fotón's `photon-ya` was
  turned off. ✨ Nuevo runs ten days from the launch (D-556).
- **The lab's scores** are in the table `double-up_checkpoints2`, the one that launches; they stay (the owner, 2026-12-26).

## Flujo

Intro (cover per C-22: the stage, a small board playing itself with the game's own engine and tiles, a swipe every 0.9 s, from a 128 it starts again, only while the cover shows, still under reduced motion; then the icon beside the title, tagline, the 2048 credit, one yellow start with the game's
drawing, «📖 Instrucciones · 👤 Entrar», the ranking, the footer) → play (the points, with «Récord: N» under them and the box gold once it falls; the moves left, «Quedan», pink from the last ten, with what the next checkpoint gives, «Con 128: +80»; the board; one slot under it with the swipe hint until the first move, then the ladder of tiles: a square per value lit to the game's highest tile, the next one outlined, «→ 512»; ↩️ Deshacer and 🏳️ Terminar) → result
(the final board, small, in the icon's place; the verdict by the tile reached, «¡Llegaste a 256!» (below a 16, how it ended); the score big; how it ended, the moves and the time played (only while the page shows, a pause between moves counting 30 s at most); one line: «¡Nuevo récord!», or «🔥 Te faltó otra ficha de 256 para llegar a 512.» when half of the top tile was also on the board, or, at half the record or more, «🔥 A N puntos de tu récord.»; on the day's board, «Tu semana: 256 · 128 · hoy 512» once there are two days; the offer to save the score; 🔁 Otra
partida, the share with the final board as squares and the checkpoints reached, «64 ✅ 128 ✅ 256 ❌»; the exits from
`fin.js`; the ranking).

### The moments around a game (PR 5 of the roadmap)

- **A checkpoint**: «128: ¡+80 jugadas!» over the board, before any other call of that swipe, with a sound and a
  vibration; the «Quedan» box jumps.
- **Start over safely**: over another game left halfway, the start asks first («¿Empezar otra partida?», two taps, U-15).
- **A first game on this phone**: a 👆 slides across the board until the first move, and the first merge ever says
  «✨ ¡Eso! Dos iguales se vuelven una.» once (`taught` in `…:record-solo`).
- **A tight board** (two empty cells or fewer and two ways out at most): the board's edge pulses pink, and the
  heartbeat plays once each time it gets there.
- **The last move**: the board dims under how it ended («Se acabaron las jugadas.», «Tablero lleno.») for 1.5 s, then the result.
- **Leaving the page** (hidden) saves the game and stops its clock.

### Undo, rationed (approved by the owner, 2026-12-20)

In every game since 2026-12-22 (everyone has the same ones): «↩️ Deshacer · N» beside «Terminar». Two per game, and
one more the first time the game makes each tile from 128 up. It brings back the state before the last swipe (up to
four back), its moves and luck included, so the same swipe draws the same new tile: an undo cannot reroll the board. During the
last move's hold it calls the ending off. The clock goes on; the usage signal's `detalle` adds `↩️N`. Saved with the
game (`undo` in the session).

### Sound (C-4)

Each merge plays its tile's note, `SFX.note(step)` in `sound.js`: a plucked triangle up a major pentatonic from C4
(a 4 is C4, a 2048 the top of the second octave); a swipe with several merges plays them as an arpeggio, lowest
first. The explosion (`SFX.hit`) is kept for a 512 or more; a swipe with no merge taps.

## Protocolo de mensajes

None: one phone, no room (framed by La Copa it talks to the page around it, «La Copa, Uno al día and Duels»). The whole state is saved after every swipe (`createSessionStore`, C-6); Back mid-game
asks first and can start over (`backGuard().restartWith`, D-628).

## Archivos

- `public/double-up/game.json`: the manifest (#1249), `rules.js`: data and LOCALES, `engine.js`: the pure rules,
  `engine.test.mjs`, `game.js`: screens, the board's animation and the swipes, `style.css`: the board and tiles, on the tokens (the board's layers are `.board-cells`, `.board-tiles` and `.board-fx`: a bare `.tiles` collides with the footer's row, design lint `collides`).
- `public/double-up/launch.js` and `launch.css`: the launch splash, its classes its own (`dl-`) since it opens over the home page; `launch.test.mjs`
  keeps its tile colours equal to `style.css`'s. `public/cup/games/double-up/`: La Copa's screen (`engine.js`, `ui.js`, `texts.js`, `style.css`).
- `tools/e2e/double-up/cup.mjs` plays it on La Copa's screen, in Uno al día (with a reload in the middle) and checks Duels offers it;
  `launch.mjs` plays the splash at its pace, with a finger, on a phone with bigger text.
- `tools/e2e/double-up/game.mjs`: plays the day's board to its end, the checkpoints' moves, another game ended by hand, swipes with pointer
  events and keys, resumes after a reload, and measures the result (`checkResult`);
  `node tools/e2e/conformance.mjs double-up` checks the canons; `landing-fold.mjs --only double-up` the cover.
- Test hook: `window.__doubleUp` (`state`, `mode`, `swipe`, `finish`, `start`, `readSwipe` the finger's path read as a direction, `set` a given board).

## Roadmap (the evaluation of 2026-12-20)

A deep evaluation found a faithful 2048 with a great merge effect but nothing to aim at before a 2048 that 900
simulated games never reached (medians 128–256), and no reason to come back. The owner approved the whole plan,
with the rationed undo and «Doblete en 60» (2026-12-20). Everything stayed inside Doblete while it was in the lab: no new
lab flag. One PR each, in this order; ✅ marks what is merged.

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
7. **Doblete en 60** (approved, PR 7; replaced by the checkpoints on 2026-12-22): sixty moves on the day's board, the same for everyone, its own ranking; the endless
   game stays as «Partida libre». Uno al día and La Copa were to play the 60.
8. **Undo, rationed** (approved, PR 8): in «Partida libre» only, since 2026-12-22 in every game, two per game and one more at each new tile from 128.
9. **The calls** (PR 9): two merges of the same value in one swipe say «¡Dos de un tiro!», three «¡Tres de un tiro!» (first «¡Doblete!», changed by the owner).
10. **A cover that plays itself** (PR 10): the stage of C-22, a small board doubling its way up, silent and still under
    reduced motion.
11. **Checkpoints** (2026-12-22): one way to play instead of two; see «Checkpoints».

Left for the owner: a personal stats panel (C-22 allows nothing more
on a cover), and a live two-phone match (rooms are a new feature; Duels, each on their own phone, has it).

## Excepciones a los cánones

- **C-6**: the day's board left halfway has «Continuar» and no «Borrar», since it is played once.
