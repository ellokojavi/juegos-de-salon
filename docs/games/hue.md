# 🎨 Matiz (Hue · Matiz) (lab, in Juegos en prueba)

Mix real paint until you match a colour: five paints poured into a bowl, a stir, and a score from 1 to 100 by how
close the eye finds it. **Inspired by [PaintSwirl](https://paintswirl.com/), by Spencer Hollister and Alison
Steinmetz**, and the cover says so, with the link (C-22's credit). It was studied on 2026-12-29 (its pages and its
code: spectral Kubelka–Munk paint, CIEDE2000, three daily colours, a hint after each one) and built as a prototype
artifact the owner reviewed in three rounds before it came to the lab; its look, its names, its pigments, its score
curve and its hints are ours.

## Resumen

- **Where:** `/labs/hue/`, behind the lab's door (D-281, D-395), `noindex`, its card first in /labs/'s 🎲 Juegos en
  prueba. Not in `games.js` while it is in the lab (only its name, for `game-names.test.mjs`). Id `hue` in the usage
  signal, the rankings and `localStorage`: `juegos-de-salon:hue:session` (the colour in play) and
  `juegos-de-salon:hue:record-solo` (each day's three colours, practice's streak, the streak of days). Its facts are
  in `game.json`.
- **For whom:** one player. In es, en and pt. Born 2026-12-30.
- **Two modes, both played alone** (the owner, 2026-12-29: «make the modes simpler, e.g. the daily colour and
  practice»): **Color del día** and **Práctica**. The stages, stars, points and retouching of the first prototype
  were dropped then.

## Reglas

- **The paint.** Red, yellow, blue, white and black, always all five (the owner asked for white and black when the
  first prototype's early stages lacked them). Each has a reflectance curve over 16 bands from 400 to 700 nm; a mix
  adds their Kubelka–Munk K/S by volume and is seen under D65 light through the CIE 1931 observer (the
  Wyman–Sloan–Shirley fit), so blue and yellow make green, red and blue a violet, and one drop of black greys a
  white. Only the proportion matters, not the amount.
- **Pouring: the machine** (the owner, 2026-12-30). The five droppers hang on a ring above the bowl, apart from the
  paint buttons below so they are never mistaken for them. A press on a paint turns the ring the shortest way until
  that paint is at the front (a critically damped spring, about a quarter of a second, with a ratchet click), and it
  pours from there: held, a stream, faster the longer it is held (0.3 to 1.1 units a second); a tap, exactly one drop
  (0.05 units): a press that ends before the machine got there, or before its stream reached the paint. Presses wait
  in line, so two quick taps on two paints drop one of each, in order, and a new colour while it turns sends it there
  at once. The bowl holds 8 units (160 drops) and says «¡Bol lleno!» when it fills (no gauge: the owner, 2026-12-30);
  🗑 empties it. Keys 1–5 pour too and Enter mixes.
- **The score.** CIEDE2000 between the mix and the target, ΔE, becomes `100 / (1 + ((ΔE − 1) / 15)^1.5)`: 100 only when
  ΔE ≤ 1 (the eye cannot tell), 88 at ΔE 5 (seen side by side), 1 to 99 between. Tightened on 2026-12-29: with the
  first curve (18, 1.6) and exact hints a player always got there.
- **The targets** are made from a real recipe of the five paints (never one straight from the tube: two paints of at
  least 8 % each), so a perfect mix exists; a day's three are the farthest apart of 40 candidates each. The day's are
  seeded by the phone's local date (`daily:YYYY-MM-DD`), the same on every phone; a practice colour by its own seed.
- **What a mix says** (`engine.js` `judge`): the score and its verdict (Sigue probando … ¡Calcado!), the colour
  compass (the mix and the target on the a*b* plane, an arrow from one to the other) with a lightness bar, up to two
  tags (lighter, darker, more or less vivid, which way it leans) and **one hint in words, never a number** (the
  owner, 2026-12-29: the first hints gave drops and the score they would reach, too generous): «Le faltó bastante
  blanco», «Te pasaste mucho con el negro»; from 90 up it names no paint. `engine.test.mjs` checks on 300 real
  mistakes that no hint carries a digit and that following one helps.

## Modos

- **Color del día** (`daily`): three colours, the same for everyone that day, **one mix each**. The first two show
  their score, compass, hint and the target's recipe on a sheet over the bowl; the third goes **straight to the
  day's result** (C-19, D-581: no screen in between). Its total of 300 goes to the ranking (table `hue_daily`, with
  `avisoPartida`: the save above the actions for whoever has no profile). Played every day, it builds a streak of
  days. Once played, the cover's mode says «Ver el de hoy» and opens the result again.
- **Práctica** (`practice`): endless colours. Each ends on its own result. **The streak** is colours in a row
  scoring 85 or more at the first try. It is said where it matters (the owner, 2026-12-30: players did not understand
  it): the chip reads «🔥 Racha 2» and a tap on it explains it with the best; before a mix the colour's line says what
  it needs («saca 85 o más para seguir tu racha de 2»); after it, the result says it whole («Racha de 3: 3 colores
  seguidos con 85 o más», «Se cortó tu racha de 3: este color quedó bajo 85»). In the daily the chip counts days
  («🔥 3 días»); «Reintentar» pours the same colour again from an empty bowl, and the folded
  recipe, once opened, ends the colour (no retry with the answer in view). Practice keeps no ranking.
- Both report `mode: 'solo'` to the panel (`trackStart`, D-210), which arms the back guard (D-628).

## Flujo

Intro (the palette that keeps marbling on its stage, the title with its icon beside it, the tagline, the credit, the
two modes, «📖 Instrucciones · 👤 Entrar», the ranking of the daily colour, the site footer) → play (the colour's name,
which colour it is and the streak chip, then the target over your mix; the machine above the bowl; the five paints,
🗑 and Mezclar; on a short phone the bowl and the card shrink and the paint names give their line, so Mezclar stays in
sight at 320×568) → after Mezclar: the machine lifts away, the paddle dips in and marbles the
paint, lifts out and drips, the mix flies out of the bowl to its swatch → the daily's sheet, or a result.

- **The day's result** (C-22): the hero (the three colours, each target over the mix, in the icon's place; «Color del
  día #n»; the total /300 big; the streak of days), the save, «🎨 Practicar» (yellow) and the share of the result
  (`botonResultadoSolo`, with the three squares and scores as its card and the picture), «Cambiar modo» and the exit
  to the lab (`salidasFin('lab')`), «Color por color» folded (each colour's name, score, hint and recipe), the ranking.
- **A practice result**: the hero (the target over the mix, the verdict, the score /100, the streak line), the
  compass, tags and hint, «Otro color» (yellow), «Reintentar», the share, «Cambiar modo», the exit, the recipe folded,
  the ranking of the daily colour (its hint says so), the feedback link.

## Protocolo de mensajes

None: one phone, no room. The colour in play is saved as the paint lands (throttled to 400 ms) and on leaving the
tab (`createSessionStore`, C-6): a reload offers to continue and puts the same paint back in the bowl, each paint as a
blob under its dropper. A daily colour, once mixed, is in `record-solo` and cannot be mixed again.

## Archivos

- `public/labs/hue/game.json`: the manifest (#1249); `rules.js`: the texts (LOCALES, the colour names with their
  gender in es and pt, the tags and hints) and `colorName`, `tagText`, `hintText`; `engine.js`: the pure rules (the
  paint, the colour science, the score, the targets, the hints, the day); `engine.test.mjs`; `scene.js`: the drawing
  on canvas (the paint as a height field of five pigments that spreads like thick paint, marbles when stirred and
  blends to the exact mix; the bowl, the machine of droppers and its queue of presses, streams, drops, paddle; the cover's palette); `game.js`: the screens,
  the sound, the memory; `style.css`: only its own, on the tokens.
- `tools/e2e/hue/game.mjs`: plays it with a real finger (a hold, a tap of one drop, a double tap on Mezclar, a reload
  mid-pour, both results measured with `checkResult`, the retry and the recipe); `languages.mjs`: its five screens of
  `paths.mjs` in every language; `node tools/e2e/conformance.mjs labs/hue` checks the canons.
- The hook `window.__hue`: `state`, `bowl`, `memory`, `pour(paint, volume)`, `pourRecipe(paint, factor)`, `mix`,
  `startDaily`, `startPractice`, `toIntro`, and `sheet()` / `result('daily' | 'practice')` for the screens of
  `paths.mjs`.

## Excepciones a los cánones

None. The cover's palette marbles with `Math.random` in real time, but under reduced motion it is one still frame
from fixed seeds, so the visual check (stopped clock, reduced motion) draws it the same every run and needs no
`VISUAL_SKIP`; `tools/e2e/hue/game.mjs` checks that it marbles.
