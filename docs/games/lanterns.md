# 🏮 Lanterns · Faroles (lab, in Juegos en prueba)

Lanterns hang from beams that hang from other beams: every beam must weigh the same on both sides. Born from a study the
owner asked for (2026-12-28) of an ad for a balance puzzle; only the idea of nested balances is shared, which is an old puzzle
genre. The owner chose the lanterns' look over three others and asked for the variants to be one experience.

## Resumen

- **Where:** `/labs/lanterns/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s
  🎲 Juegos en prueba. Faroles in es (Farolitos for its first day, until the owner renamed it), Lanterns in en, Lanternas in pt; id `lanterns` (C-20). Its facts are in `game.json`.
- **For whom:** one player, about 3 minutes (to be measured in the lab); a duel for two on one phone or against the phone.
- **Words:** what hangs is a «colgante» in Spanish and a «chandelier» in English, never «móvil» or «mobile», which are also
  a phone. In Portuguese the phone is «celular», so «móbile» is clear.

## Reglas

- A beam is even when the sum of weight × distance is the same on both sides. A string weighs everything under it, so what
  hangs below also weighs above. The order inside one string does not matter.
- **The night:** four chandeliers, each harder than the last.

  | Part | What it is | To hang | False leads, median (at least) |
  |---|---|---|---|
  | 1 | an easy one; the first time on a phone, a hand hangs the lantern that evens its low beam | 4 | 2 (1) |
  | 2 | beams under beams | 6 | 5 (4) |
  | 3 | the night's only new idea (`specialOf`): one night the distances (each beam's marks multiply the weight), the next «?» lanterns that hide theirs («Un peso secreto») | 4 to 5 | distances 6 (5), secret 3 (3) |
  | 4 | a great one with the same idea; it lights the village's tower | 6 | distances 17 (12), secret 9 (9) |

- **Difficulty is measured** by its false leads (`traps`): the ways to even every low beam that leave the top one uneven. In the version before (#2481) most second
  chandeliers and most secret-weight ones had none, so they solved themselves, and the owner found the night easy (2026-12-28).
- **Unlit lanterns:** where a side hides its weight, the heavier side says how much more it weighs («+4», the owner's words for it) in orange, as something it has too much: a first-time player read it as what was left to hang (2026-12-28), and the lantern shows once its beam is even.
  By the tilt alone it was guesswork (player agent, 2026-12-28), and the row of dots that came next was not understood (the owner, the same day).
- Each chandelier has **one answer** (`solve` counts them when it is made) and none of its beams comes already even, which would
  show a hidden weight.
- **The score:** 100 points; moving a hung lantern (or undoing) takes 5 and a hint 10. Hanging is free. At 0 the night goes on just the same. Table `lanterns`, higher is
  better, and the time breaks a tie. Tonight's has no lives: the unlit lanterns ask for trying things out.
- **Tonight** is the same for everyone (`daySeed`, by the phone's own date) and is played
  once per phone: from its start on, the cover offers «Otra noche» with a new seed, and so does Reiniciar.
- **What the first version had** (#2479, one day): five chandeliers, both ideas in one night, a candle that burnt as score with a second one, and 60 seconds of wind. The owner's
  first night took 5:03 of play and he found the instructions cryptic and the game long (2026-12-28), so it became three chandeliers, one idea, plain points and examples instead of text. After playing that he asked for one more, harder, and an end.
- **The duel:** six lanterns each, in sight, of 1 to 8. By turns, one is hung; whoever leaves a beam with a difference over 5 brings it down and loses. If every
  lantern hangs, it is a draw. Who starts alternates. On the phone against itself (`engine.test.mjs` prints it) the first player
  wins 31 %, the second 48 % and 21 % are draws: to be watched. The phone looks three moves ahead and plays any safe move one time in seven.

## Modos

- `solo`: the night. `cpu`: the duel against the phone, whose wins count for whoever is signed in. `local`: the duel for two, as pink and blue, with no names, so nothing is counted.

## Flujo

Cover (a chandelier solves itself on the stage and lights the village) → play → result. In play one line says the rule, the same one until the special. The special has a card the
first time on that phone, with a small chandelier that shows it over and over (`showIdea`). The lantern is dragged,
or tapped and then its place; it rides over the finger so it is seen. Every chandelier lights a quarter of the village and the last one its tower. **The end** (`theEnd`, 7.6 s from the last lantern, cut short with a tap): the bell rings, the chandelier lets its lanterns go, more rise with them, and fireworks.
The result shows a picture of the village, the points, and the night chandelier by chandelier, folded: time, lanterns moved and hints. `trackFinish` carries the same to the panel, in the 40 characters it keeps:
`90 h 17/0/0 48/1/0 45/0/1 60/0/0` (points, special, and per chandelier its seconds, moved and hints).

## Protocolo de mensajes

None: one phone, no room. The state is saved after every move and when the page is left (`createSessionStore`, C-6). A solved chandelier is saved as the next part. A saved night names the chandeliers it was made with (`LEVELS`): one made with others is not offered. `localStorage` `juegos-de-salon:lanterns:record-solo` keeps what the phone remembers: the best night (`best`, `at`), the seed of the last night of the day it began (`day`, for «Otra noche»), what it was taught (`read`: the hand, each special) and who began the last duel (`first`).

## Archivos

- `engine.js`: the pure rules: the tree of beams, the solver, the night's chandeliers from a seed and the duel. `engine.test.mjs`
  checks 150 nights (600 chandeliers, one answer each) and plays 300 duels.
- `scene.js`: the drawing and its physics on a canvas, for the board and the cover's stage: beams tip like springs, strings swing like
  pendulums. Lanterns are sprites, one per look. Under reduced motion nothing swings or turns.
- `rules.js`: texts; `game.js`: screens, input and the night's clock.
- `tools/e2e/lanterns/game.mjs`: plays a whole night with real touches, and the duels; hook `window.__lanterns`; `tools/e2e/lanterns/languages.mjs`: every screen in en and pt against es.

## Open questions (for the lab)

- Is the night about 3 minutes, and hard enough? Which chandelier takes longest?
- Is each special understood from its drawing?
- The duel's edge for who plays second.

## Excepciones a los cánones

- **C-5:** the duel has no «Dos celulares» room yet; it is tried on one phone and against the phone first.
