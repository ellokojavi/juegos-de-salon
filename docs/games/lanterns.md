# 🏮 Lanterns · Faroles (lab, in Juegos en prueba)

Lanterns hang from beams that hang from other beams: every beam must weigh the same on both sides. Born from a study the
owner asked for (2026-12-28) of an ad for a balance puzzle; only the idea of nested balances is shared, which is an old puzzle
genre. The owner chose the lanterns' look over three others and asked for the variants to be one experience.

## Resumen

- **Where:** `/labs/lanterns/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s
  🎲 Juegos en prueba. Faroles in es (Farolitos for its first day, until the owner renamed it), Lanterns in en, Lanternas in pt; id `lanterns` (C-20). Its facts are in `game.json`.
- **For whom:** one player, 4 minutes of clock; a duel for two on one phone or against the phone.
- **Words:** what hangs is a «colgante» in Spanish and a «chandelier» in English, never «móvil» or «mobile», which are also
  a phone. In Portuguese the phone is «celular», so «móbile» is clear.

## Reglas

- A beam is even when the sum of weight × distance is the same on both sides. A string weighs everything under it, so what
  hangs below also weighs above. The order inside one string does not matter.
- **The night is four minutes** to even as many of its eight chandeliers as one can (the owner, 2026-12-28: «prácticamente imposible completarlos todos»).
  They come in this order for everybody, each another way to play (`NIGHT`):

  | | Way | Points | To hang | False leads, median (at least) |
  |---|---|---|---|---|
  | 1 | to begin; the first time on a phone, a hand hangs the lantern that evens its low beam | 8 | 4 | 2 (1) |
  | 2 | beams under beams | 10 | 5 | 3 (2) |
  | 3 | **distances:** each beam's marks multiply the weight | 11 | 5 | 11 (6) |
  | 4 | **one too many:** one of the lanterns belongs nowhere | 12 | 7 | 17 (12) |
  | 5 | **a secret weight:** three «?» lanterns hide theirs | 13 | 6 | 9 (9) |
  | 6 | **mixed up:** all are hung, in the wrong places, and no beam is even; with distances | 14 | 6 | 11 (6) |
  | 7 | **no totals:** the beams do not say what each side weighs until they are even; one too many | 15 | 7 | 18 (14) |
  | 8 | the great one: no totals, distances, and one too many | 17 | 7 | 32 (20) |

- **Difficulty is measured** by its false leads (`traps`): the ways to even every low beam that leave the top one uneven. In #2481 most second
  chandeliers had none, so they solved themselves, and the owner found the night easy (2026-12-28).
- **False leads are not enough.** The first eight (#2491) went up to 41 of them, and the owner solved all eight with 66 seconds left: 9, 10, 37, 26, 19, 22, 19 and 31 s. The sums over each beam did the
  work, so the last two keep them quiet (`silent`), and from the third on there is more to hang. The first two stay easy for whoever comes new.
- **The clock** rests under a card, during the hand that teaches and during the lights of a win. A pause (leaving the page, going on with a saved night) hides the board, so nobody thinks for free.
- **Nothing but time is lost:** hanging, taking down, undoing and swapping are free; a hint hangs one right for 15 seconds.
- **The score, 100 at most** (the owner, 2026-12-28): the eight add up to 100, each more than the one before (`WORTH`), so four or five solved are 41 or 54. When time is up, the one left halfway gives up to
  half of it by its even beams (`partial`): being about to finish counts, and the last seconds matter.
- **Swapping:** a lantern dropped on another one of the player's takes its place, and that one goes where it came from (or below).
- **Secret weights:** where a side hides its weight, the heavier side says how much more it weighs («+4», the owner's words for it) in orange, as something it has too much: a first-time player read it
  as what was left to hang (2026-12-28), and the row of dots before that was not understood (the owner). The lantern shows once its beam is even.
- Each chandelier has **one answer** (`solve` counts them when it is made, the one left over included) and none of its beams comes already even.
- **The ranking:** table `lanterns_race` (`lanterns` and `lanterns_night` keep the first day's, of other scales and easier chandeliers), the points; a tie goes to whoever took less clock to the last one solved.
- **Tonight** is the same for everyone (`daySeed`, by the phone's own date) and is played
  once per phone: from its start on, the cover offers «Otra noche» with a new seed, and so does Reiniciar.
- **What came before**, all on 2026-12-28: five chandeliers, a candle as score and a minute of wind (#2479; 5:03 of play, cryptic); three, with one new idea a night and 100 points to lose (#2481);
  four, harder, with an end (#2487). The owner then chose a fixed time with points per chandelier, and several ways to play in the same run.
- **The duel:** six lanterns each, in sight, of 1 to 8. By turns, one is hung; whoever leaves a beam with a difference over 5 brings it down and loses. If every
  lantern hangs, it is a draw. Who starts alternates. On the phone against itself (`engine.test.mjs` prints it) the first player
  wins 31 %, the second 48 % and 21 % are draws: to be watched. The phone looks three moves ahead and plays any safe move one time in seven.

## Modos

- `solo`: the night. `cpu`: the duel against the phone, whose wins count for whoever is signed in. `local`: the duel for two, as pink and blue, with no names, so nothing is counted.

## Flujo

Cover (a chandelier solves itself on the stage and lights the village) → play → result. In play one line over the board says the way being played. A new way has a card the
first time on that phone, with a small chandelier that shows it over and over (`showIdea`, `example`); after that, only its name. The lantern is dragged,
or tapped and then its place; it rides over the finger so it is seen. The first three solved light a quarter of the village each, the fourth its bell tower, and each one past it leaves small lanterns floating over the hills.
**The end** (`theEnd`, about 5 s, cut short with a tap) always comes, with whatever was lit: the chandelier lets its lanterns go, more rise with them, a firework for each one solved and the bell if the tower is lit.
The result shows a picture of the village, the points, how many were solved, and the night chandelier by chandelier, folded. `trackFinish` carries the same to the panel, in the 40 characters it keeps:
`58 5/8 17 28 39 50 61 45` (points, solved, and the seconds of each).

## Protocolo de mensajes

None: one phone, no room. The state is saved after every move, every 5 seconds of clock and when the page is left (`createSessionStore`, C-6). A solved chandelier is saved as the next part. A saved night names the chandeliers it was made with (`LEVELS`): one made with others is not offered. `localStorage` `juegos-de-salon:lanterns:record-solo` keeps what the phone remembers: the best night (`best`, `at`), the seed of the last night of the day it began (`day`, for «Otra noche»), what it was taught (`read`: the hand, each special) and who began the last duel (`first`).

## Archivos

- `engine.js`: the pure rules: the tree of beams, the solver, the night's chandeliers from a seed and the duel. `engine.test.mjs`
  checks 80 nights (640 chandeliers, one answer each) and plays 300 duels.
- `scene.js`: the drawing and its physics on a canvas, for the board and the cover's stage: beams tip like springs, strings swing like
  pendulums. Lanterns are sprites, one per look. Under reduced motion nothing swings or turns.
- `rules.js`: texts; `game.js`: screens, input and the night's clock.
- `tools/e2e/lanterns/game.mjs`: plays a whole night with real touches, and the duels; hook `window.__lanterns`; `tools/e2e/lanterns/languages.mjs`: every screen in en and pt against es.

## Open questions (for the lab)

- How many does a player solve, and is any one a wall? A chandelier cannot be skipped: hints are the way past it.
- Are «one too many» and «mixed up» understood from their cards?
- The duel's edge for who plays second.

## Excepciones a los cánones

- **C-5:** the duel has no «Dos celulares» room yet; it is tried on one phone and against the phone first.
