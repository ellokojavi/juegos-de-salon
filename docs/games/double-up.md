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
  `localStorage` (`juegos-de-salon:double-up:session`, `…:record-solo`). Its facts are in `game.json`.
- **For whom:** one player. In es, en and pt.

## Reglas

A 4×4 board starts with two tiles. A swipe (or an arrow key) slides every tile that way as far as it goes; two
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
say «Combo ×N» over the board. Reaching 2048 for the first time puts «¡Llegaste a 2048!» over the board, with
confetti and a vibration, without moving the board. The 2048 tile and anything above glow. Under
`prefers-reduced-motion` none of it plays. `tools/e2e/double-up/game.mjs` checks the effects on a crafted board
(`window.__doubleUp.set`) and that they clean themselves up.

## Modos

Solo (the owner, 2026-12-18, replacing the first day's two modes «El tablero de hoy» and «Partida libre»):

- **Played alone** (the cover's one «Empezar», C-22): every game deals a new random board; its score counts in the
  game's ranking (`avisoPartida`, table `double-up`, D-617: in the lab it shows only on the game's own pages), and the
  best stays on the phone.
- **A shared board comes only with a seed**: Uno al día's `?today` (seed `day:<local date>`, the day's board for
  everyone; the start says «Jugar hoy») or La Copa's `?seed=<cup seed>` (the tournament's), read with `parametros.js`.
  With one, a line under the start says «📅 El tablero de hoy es el mismo para todos.», and the share link carries it.

Still to come: Doblete in Uno al día (`unoAlDia` in the manifest) and in La Copa's pool, which pass those seeds; the
game already plays them.

## Flujo

Intro (stage-less cover per C-22: icon and title, tagline, the 2048 credit, one yellow «Empezar» with the game's
drawing, «📖 Instrucciones · 👤 Entrar», the ranking, the footer) → play (points and best, the board, the swipe hint, 🏳️ Terminar) → result
(the verdict, the score big, the highest tile, the moves and the time; the offer to save the score; 🔁 Otra
partida, the share with the final board as squares; the exits from
`fin.js`; the ranking).

## Protocolo de mensajes

None: one phone, no room. The whole state is saved after every swipe (`createSessionStore`, C-6); Back mid-game
asks first and can start over (`backGuard().restartWith`, D-628).

## Archivos

- `public/labs/double-up/game.json`: the manifest (#1249), `rules.js`: data and LOCALES, `engine.js`: the pure rules,
  `engine.test.mjs`, `game.js`: screens, the board's animation and the swipes, `style.css`: the board and tiles, on the tokens (the board's layers are `.board-cells`, `.board-tiles` and `.board-fx`: a bare `.tiles` collides with the footer's row, design lint `collides`).
- `tools/e2e/double-up/game.mjs`: plays today's board to its end, a free game ended by hand, swipes with pointer
  events and keys, resumes after a reload, and measures the result (`checkResult`);
  `node tools/e2e/conformance.mjs labs/double-up` checks the canons; `landing-fold.mjs --only double-up` the cover.
- Test hook: `window.__doubleUp` (`state`, `mode`, `swipe`, `finish`, `start`, `set` a given board).

## Excepciones a los cánones

None.
