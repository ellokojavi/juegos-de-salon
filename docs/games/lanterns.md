# 🏮 Lanterns · Farolitos (lab, in Juegos en prueba)

Lanterns hang from beams that hang from other beams: every beam must weigh the same on both sides. Born from a study the
owner asked for (2026-12-28) of an ad for a balance puzzle; only the idea of nested balances is shared, which is an old puzzle
genre. The owner chose the lanterns' look over three others and asked for the variants to be one experience.

## Resumen

- **Where:** `/labs/lanterns/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s
  🎲 Juegos en prueba. Farolitos in es, Lanterns in en, Lanternas in pt; id `lanterns` (C-20). Its facts are in `game.json`.
- **For whom:** one player, 5 to 8 minutes (to be measured in the lab); a duel for two on one phone or against the phone.
- **Words:** what hangs is a «colgante» in Spanish and a «chandelier» in English, never «móvil» or «mobile», which are also
  a phone. In Portuguese the phone is «celular», so «móbile» is clear.

## Reglas

- A beam is even when the sum of weight × distance is the same on both sides. A string weighs everything under it, so what
  hangs below also weighs above. The order inside one string does not matter.
- **The night:** five chandeliers, one new thing at a time, then the wind.

  | Part | What is new |
  |---|---|
  | 1, 2 | the balance; beams under beams |
  | 3 | distances: each beam's marks multiply the weight |
  | 4 | two unlit lanterns («?») hide their weight: between the two sums a dot for each 1 of difference (up to 9) tells it, and it shows once their beam is even. By the tilt alone it was guesswork (player agent, 2026-12-28) |
  | 5 | distances and unlit lanterns together |
  | Wind | 60 seconds of light to win on a chandelier of four strings |

- Each chandelier has **one answer** (`solve` counts them when it is made) and none of its beams comes already even, which would
  show a hidden weight.
- **One candle for the whole night**, 100 long: hanging is free, moving a hung lantern (or undoing) burns 4, a hint 10. At zero another one is
  lit that lasts half as long, so everybody sees the end. There are no lives: the unlit lanterns ask for trying things out.
- **The wind:** a low beam made even empties and gives 5 of light, 10 if the top beam is even too. A low beam bears a difference of 10
  and the top one 16; past that it all falls, which costs 2 seconds and not the night (in the prototype a careful bot fell at 5 seconds and the night ended there).
- **The score** is the candle left plus the wind's light. Table `lanterns`, higher is better.
- **Tonight** is the same for everyone (`daySeed`, by the phone's own date), the wind's lanterns too (`windPiece`), and is played
  once per phone: from its start on, the cover offers «Otra noche» with a new seed, and so does Reiniciar.
- **The duel:** six lanterns each, in sight, of 1 to 8. By turns, one is hung; whoever leaves a beam with a difference over 5 brings it down and loses. If every
  lantern hangs, it is a draw. Who starts alternates. On the phone against itself (`engine.test.mjs` prints it) the first player
  wins 31 %, the second 48 % and 21 % are draws: to be watched. The phone looks three moves ahead and plays any safe move one time in seven.

## Modos

- `solo`: the night. `cpu`: the duel against the phone, whose wins count for whoever is signed in. `local`: the duel for two, as pink and blue, with no names, so nothing is counted.

## Flujo

Cover (a chandelier solves itself on the stage and lights the village) → play → result. In play a line says the rule; each new idea has a card the
first time on that phone, then only its title. The wind waits for a tap, and pauses under a card when the page is left. The lantern is dragged,
or tapped and then its place; it rides over the finger so it is seen. Every chandelier lights a quarter of the village; at the end lanterns rise.
The result shows a picture of the village, the light, and the night part by part, folded: time, lanterns moved and hints. `trackFinish` carries the same numbers to the panel, to measure
the length and which chandelier is too hard.

## Protocolo de mensajes

None: one phone, no room. The state is saved after every move, every 5 seconds of wind and when the page is left (`createSessionStore`, C-6). A solved chandelier is saved as the next part. `localStorage` `juegos-de-salon:lanterns:record-solo` keeps what the phone remembers: the best night (`best`, `at`), the seed of the last night of the day it began (`day`, for «Otra noche»), the cards already read (`read`) and who began the last duel (`first`).

## Archivos

- `engine.js`: the pure rules: the tree of beams, the solver, the night's chandeliers from a seed, the wind and the duel. `engine.test.mjs`
  checks 120 nights (600 chandeliers, one answer each) and plays 300 duels.
- `scene.js`: the drawing and its physics on a canvas, for the board and the cover's stage: beams tip like springs, strings swing like
  pendulums. Lanterns are sprites, one per look. Under reduced motion nothing swings, blows or turns.
- `rules.js`: texts; `game.js`: screens, input and the night's clock.
- `tools/e2e/lanterns/game.mjs`: plays a whole night with real touches, and the duels; hook `window.__lanterns`; `tools/e2e/lanterns/languages.mjs`: every screen in en and pt against es.

## Open questions (for the lab)

- Is the night about 5 minutes? Which chandelier takes longest?
- With the dots, are the unlit lanterns a deduction or just a count?
- Does the wind close the night well, or is it one rule too many?

## Excepciones a los cánones

- **C-5:** the duel has no «Dos celulares» room yet; it is tried on one phone and against the phone first.
