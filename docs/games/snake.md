# 🐍 Snake · Culebrita (lab, in Juegos en prueba)

A player asked for the classic Snake (#2380) and the owner said yes, in Labs, «visualmente atractivo y novedoso en su
estructura» (2026-12-24, #2382).

## Resumen

- **Where:** `/labs/snake/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s
  🎲 Juegos en prueba. Culebrita in es, Snake in en, Cobrinha in pt; id `snake` (C-20). Its facts are in `game.json`.
- **For whom:** one player, 2 to 5 minutes.
- **The idea:** in the classic the walls kill you and the body only grows. Here **everything you can crash into, you
  made**: the board has no walls, and every few fruits the snake sheds a skin that stays, grows thorns and closes the way.
  Each run draws its own maze and ends as a garden nobody else has.

## Reglas

- 15 × 18 squares. Every edge leads to the opposite one.
- A fruit gives 10 points and two squares of body. The first skin takes 4 fruits, each next one more, up to 8 (`needFor`).
- **The shed** (50 points): the first four squares go on as the snake, the rest stays as a skin. It is **soft** for 12
  steps (`SOFT`), a way out for a snake that coiled itself in; it blinks white in its last steps and waits for the head to be off it. Then it grows thorns and
  is a wall.
- **The garden:** when a skin sets, every region it closes off, except the largest and the one with the snake, flowers:
  5 points a square, once. It is a trade: points now for room later. What was closed in (a fruit, the butterfly) comes out.
  **Buds** show on the board the squares that would flower if the snake shed right now (`buds`): the player agent's first games
  closed none, and nothing told it that it could.
- **The butterfly:** every second skin; it flutters for 90 steps. Caught, it gives 30 points and clears the oldest skin.
- **Three lives.** Running into a set skin or into itself costs one, and the fruits of that skin. The crash breaks the skin it ran into (the oldest, when it was
  the body), so the next life starts with room: with four skins down, two lives went in 1.5 seconds. A new short snake comes in
  where there is most room and waits for the finger. A garden with no room left for a fruit also ends the run.
- It speeds up with each skin, from 175 to 105 ms a step (`stepMs`).
- Balance, from the engine's careful player (`engine.test.mjs` prints it): about 12 skins and 2,000 points in 3 minutes; one that misses a turn
  in ten, 7 skins and 1,000 points.

## The look: thorns hurt, flowers are won

The set skins were flower beds until the owner played it (2026-12-24): «dan ganas de ir hacia él». Now a set skin is a dark
bramble whose thorns spring out as it sets, and stretch and redden near the head. Flowers are only for what is won: the closed
squares, and every bramble once the run ends, which is the picture the result keeps.

## Modos

Solo. The garden of each game is new. The score goes to the game's ranking (table `snake`).

## Flujo

Cover (the garden plays itself on the stage) → play, which waits for the first swipe → result: the picture of the garden of
the whole run (`laid`: every skin shed, those a crash or the butterfly took too), the verdict by points (400, 1,200, 2,500),
the points, and skins, squares and time in one line. With nothing closed off, a line says how instead of a zero. The record is
said once: by the ranking for whoever has a profile, by the game for whoever has not (the owner, 2026-12-24). The shared image
carries that picture (`foto` in `botonResultadoSolo`).
Swipes are read anywhere on the screen while the finger travels, so a whole path is drawn without lifting it; two
turns queue for a zigzag. Each finger is read on its own, and 10 px are a turn (16 for the next ones of the same stroke).
**A turn up to 60 ms late is forgiven** (`graceMs`, never over 40 % of the step; testers felt the swipe slow, 2026-12-24): the
step just taken is taken again with the turn, if it went straight and nothing happened in it; and a step that would crash waits
that long for the turn that saves it. The snake's speed is the same. Arrow keys and WASD, P or Esc to pause. Leaving the page pauses.

## Protocolo de mensajes

None: one phone, no room. The state is saved at each fruit, skin, crash and pause (`createSessionStore`, C-6), and a
resumed game waits in pause.

## Archivos

- `engine.js`: the pure rules, a `step(state, dir)` with its luck in the state, so a seed and its turns replay;
  `autopilot` plays the cover and the tests. `engine.test.mjs` plays 24 whole games against the invariants.
- `controls.js`: the finger's path into turns, and the late turns forgiven; `controls.test.mjs`.
- `scene.js`: the drawing, on a canvas, for the board and the cover's stage. Flowers are sprites, one per colour and
  kind; the ground and the set skins are drawn once and again only when they change. Under reduced motion there are no
  particles, shaking or swaying.
- `rules.js`: texts; `game.js`: screens; `icon.svg`.
- `tools/e2e/snake/game.mjs`: plays it to the result; hook `window.__snake` (`set`, `auto`, `steer`).

## Excepciones a los cánones

None.
