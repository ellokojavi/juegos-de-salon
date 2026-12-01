# Derrape v2 · The race around the driving (phases V2, V6, V7, V8)

Read [README.md](README.md) first. This page holds what the player meets around the car: the cover,
the start, the result, the sound, the first run, every text, and the list that says the game is
ready. The engine's side of the race (rivals, lights, slipstream) is in [handling.md](handling.md)
§7 to §9; the HUD and the effects in [look.md](look.md) §6 and §7.

---

## 1. The flow of a run (V2)

```
cover ──«Jugar»──▶ the stage opens on the grid (mode 'lights'; the camera slides to its place)
                   three ambers, green ──▶ the race, three laps ──▶ the line
                   ──▶ the pits (finale.js, kept) ──▶ the result
```

- **«Jugar»** opens the stage at once; the lights begin 0.5 s after the first frame is drawn. One tap
  only (C-14): the e2e double-taps it.
- **Pause** (⏸, or the page hidden) stops the engine, the rivals (they run on the race clock) and the
  sound. During the lights, a pause starts the lights again on return.
- **Leaving and coming back** (C-6): the run is saved at every sector line with the grid chosen; the
  cover offers «Continuar», which puts the car on the road stopped at its last line with the clock
  and the rivals as they were then.
- **Back mid-run** offers to restart, stay or leave, as today.
- **The pits** after the line stay as built (the owner, 2026-11-28); a tap skips to the result.

## 2. The cover (V2)

The cover keeps its order (C-17, U-39: «Jugar» above the fold at 320 × 568 and 375 × 667).

| Block | v1 | v2 |
|---|---|---|
| Hero | 🏁, the name, the lead | the same; the lead of §6 |
| The choice above «Jugar» | Mi récord · Intermedio · Experto (the ghost) | **Novatos · Pilotos · Campeones** (the grid), kept on the phone; the first time, Novatos |
| «Jugar» | | the same |
| Cómo se juega | three points on the circle | the three points of §6 |
| Tu auto | colour and number | the same |

`landing-fold.mjs --only drift` and `covers.mjs check` after the change.

## 3. The result (V2)

One fact once (C-19), exits from `salidasFin`, one share button.

```
        🥈                     the trophy: 🥇 🥈 🥉 for the podium, 🏁 otherwise
   Llegaste 2.º de 6           the place, display font
      1:18.432                 the time (thousandths here)
 V1 26.9 · V2 25.8 · V3 25.7   the laps, the best in gold (as today)

 1  Cóndor      1:17.610       the six in order; the player's row marked;
 2  Tú          1:18.432       a time for those who finished before the result opened,
 3  Puma        +1,2 s         a gap to the player for the others
 4  Zorro       +3,0 s
 5  Huemul      +6,1 s
 6  Pudú        +9,4 s

 🟩🟩🟨🟩 / 🟩🟩🟩🟩 / 🟩🟥🟩🟩     the squares against the player's record (as today), from the second run on
 👻 ¡Nuevo récord!             when it is one

 [ 🏁 Jugar otra vez ]   [ ⬆ Sube a Pilotos ]   (the second only after a win on a grid that has a next one)
 [ 📤 Compartir ]
```

- The six rows fit 320 px: place, name, time; no number, no colour chip beyond a 10 px dot.
- **The share text** (through `compartir.js`, C-7): `shareLine` of §6 and the squares, as today.
- What is kept per circuit and grid on the phone: the best place (its medal). The record ghost is
  per circuit (the best time on any grid), as today.
- `result.test.mjs`: the order is by finish time; a tie goes to the box ahead; the table's gaps are
  to the player; `scoreOf` per handling.md §7.

---

# Phase V6 · Sound and music

**Goal.** The race sounds like one. All synthesised (`audio.js`, Web Audio), under the site's sound
switch (C-4), silent when paused or off the stage.
**Touches**: `audio.js`, a new `music.js` (decision 28), `game.js`, `audio.test.mjs`.

## 4. The sounds

| Sound | Made of | Follows |
|---|---|---|
| Engine (kept) | a saw and a square an octave down through a low-pass | the revs through six gears, re-spaced for a top of 44 m/s; at the lights it revs with the thumb |
| **Tyres** | two band-passed saws at 900 and 1 350 Hz with a slow wobble (5 Hz, ±40 Hz) | `car.slip`: silent under 2 m/s, full at 12; louder and 15 % higher in a drift |
| **Wind** | noise through a high-pass at 600 Hz | `(v / top)²`, up to 25 % of the engine's level; more on the turbo |
| **Scrape** | noise through a band-pass at 2.2 kHz, Q 6 | while `car.scraping`; a short burst on `'scrape'` |
| **Hard hit** | the crash of today (a crunch), 30 % louder | `'crash'` |
| **Kerb** | a 70 Hz thump repeated at `v / 3` Hz (the stripes) | while a wheel is on the kerb |
| Turbo (kept) | a rising whoosh | `'turbo'`; its pitch a step higher per level |
| Level reached (kept) | a blip, higher each level | `'charge'` |
| **Lights** | a 440 Hz beep for each amber (0.12 s), an 880 Hz one for green (0.35 s) | the start |
| **Slipstream** | the wind, band-passed at 1.2 kHz, swelling | `g.draft` |
| **A place gained** | two rising notes (E5, A5), 0.08 s each | `'place'` when gained |
| **Last lap** | three quick notes (A4, A4, E5) | the start of lap 3 |
| Landing, crowd (kept) | | |
| Removed | gravel, the reverse beep | |

**Vibration** (`navigator.vibrate`, where the phone has it; never the only signal): a level reached
12 ms × the level; the turbo [20, 30, 20 × level]; a scrape 20 ms (at most one every 150 ms); a hard
hit 60 ms; the kerb 8 ms at each stripe, at most 12 a second; the green light 30 ms.

### Music (`music.js`, if decision 28 says yes)

A step sequencer of 16 steps a bar at 126 beats a minute, four bars a loop, three voices and a
drum, all oscillators and noise:

| Layer | Voice | Plays from |
|---|---|---|
| Drums | a kick (a sine falling 120 → 45 Hz in 0.12 s) on 1, 5, 9, 13; a hat (noise, high-pass 7 kHz, 0.03 s) on the off-beats | the green light |
| Bass | a square through a low-pass at 400 Hz, one note a beat | the green light |
| Arp | a triangle, eight notes a bar from the chord | lap 2 |
| Lead | two detuned saws through a low-pass that opens on the turbo | the last lap |

- Each setting has its key and its four-chord loop: `desert` A minor (Am, F, C, G), `lakes`
  D minor (Dm, B♭, F, C), `city` E minor (Em, C, G, D); the bass and the arp are drawn from the
  chord by a seeded pattern per circuit, so each circuit has its own tune and the same one every time.
- At the grid: only the bass, an octave down, held. After the line: the loop's last chord rings out
  over 2 s. Paused: silent.
- Level: 22 % of the full scale, 6 dB under the engine; it ducks 30 % for 0.3 s on a hard hit.
- At most 10 voices at once. Scheduled 100 ms ahead on the audio clock (never by frame time).
- `music.test.mjs` (pure): `pattern(setting, seed)` gives notes of the setting's key only, the same
  twice; `layersAt(lap, mode)` gives the table above.

## V6 · Exit

- [ ] `audio.test.mjs`: the gears' spacing for the new top; each new sound's level is 0 when its
      cause is 0; everything is 0 when muted or paused.
- [ ] The e2e reads `window.__drift.audio`: tyres over 0 while drifting, scrape over 0 against the
      barrier, music layers 2, 3, 4 on laps 1, 2, 3.
- [ ] The owner hears it on the preview (a look, not a feel round): the music's level and whether
      it stays (decision 28 can still say no here: delete `music.js`).

---

# Phase V7 · The first run

**Goal.** Someone who never saw the game finishes their first race without help and knows what the
turbo is by its end.
**Touches**: `game.js`, a new `coach.js`, `rules.js`, `style.css`, the e2e.

## 5. The coach

A driving game explains itself in its first seconds or not at all (constraints.md). So: nothing to
read before driving, and one short line at the moment it matters, over the road, never pausing the
race. `coach.js` is pure: `coach(seen, g, input) → key | null`, tested; `game.js` shows the line
(the HUD's flash place, 2.4 s) and writes `seen` to `localStorage`
(`juegos-de-salon:drift:coach`).

| # | Shown when | Until | Text key (§6) |
|---|---|---|---|
| 1 | Race 1, the lights are on and no finger is down | the thumb goes down | `coachHold` |
| 2 | Race 1, 60 m before the first bend over 20°, the thumb still centred | the wheel passes 0.3 | `coachSteer`, with an arrow to the bend's side |
| 3 | The first automatic drift of the player's life | 2.4 s | `coachDrift` |
| 4 | The first barrier touched | 2.4 s | `coachWall` |
| 5 | Race 2, 60 m before the first bend | a drift started by hand, or 3 races | `coachHand` |

- One line at a time; a line is never shown twice once its «until» happened.
- Line 1 comes with a drawn thumb pressing (a CSS loop, still with reduced motion).
- The long hint over the road (`hintCircle`) is deleted.
- **First-race mercy**: in the player's first race only, `wallFlat` is 0.12 instead of 0.20 and the
  grid is `rookie` whatever was picked. Said nowhere; removed from the second race on. (The time
  still counts: a first race does not set a record anyone chases.)

**The test that matters** (`drift-humans.test.mjs`, «a first race»): the simulated novice, with
1.5 s more before its first touch and no drift by hand, finishes 5th or better on `rookie` on all
twelve weekly circuits. After it, the real test: the owner hands the preview to someone who has
never played and watches without speaking; what they could not do goes in the PR.

## 6. The texts

Three languages, the same keys (C-3), in `rules.js`. Spanish is informal «tú» for everyone (C-1).
A track is «circuito» in Spanish (never «pista»: that word is a hint, U-5). Run
`node tools/agents/usability-lint.mjs` after adding them. Keys not listed keep today's text.

| Key | es | en | pt |
|---|---|---|---|
| `lead` | Corre contra cinco rivales y derrapa en cada curva para cargar el turbo. | Race five rivals and drift through every bend to charge the turbo. | Corra contra cinco rivais e derrape em cada curva para carregar o turbo. |
| `como[0]` | 🏁 Llega primero: son 3 vueltas contra 5 rivales. | 🏁 Finish first: 3 laps against 5 rivals. | 🏁 Chegue em primeiro: são 3 voltas contra 5 rivais. |
| `como[1]` | ☝️ Deja un dedo en la pantalla para acelerar y deslízalo a los lados para girar; hacia abajo frena. | ☝️ Keep a finger on the screen to accelerate and slide it sideways to steer; down brakes. | ☝️ Deixe um dedo na tela para acelerar e deslize para os lados para virar; para baixo freia. |
| `como[2]` | 💨 Gira a fondo en una curva para derrapar: al enderezar sale el turbo. | 💨 Turn hard into a bend to drift: the turbo fires as you straighten. | 💨 Vire tudo numa curva para derrapar: ao endireitar sai o turbo. |
| `gridLabel` | Contra quién corres | Who you race | Contra quem você corre |
| `gridRookie` · `gridPro` · `gridChampion` | Novatos · Pilotos · Campeones | Rookies · Drivers · Champions | Novatos · Pilotos · Campeões |
| `place` | {n}.º | {n}{ord} (1st, 2nd, 3rd, 4th, 5th, 6th) | {n}.º |
| `placeOf` | de {total} | of {total} | de {total} |
| `gapAhead` | ▲ {name} +{d} s | ▲ {name} +{d} s | ▲ {name} +{d} s |
| `gapBehind` | ▼ {name} −{d} s | ▼ {name} −{d} s | ▼ {name} −{d} s |
| `speedUnit` | km/h | km/h | km/h |
| `lastLap` | ¡Última vuelta! | Final lap! | Última volta! |
| `startPerfect` | ¡Salida perfecta! | Perfect start! | Largada perfeita! |
| `draft` | ¡Rebufo! | Slipstream! | Vácuo! |
| `landing` | ¡Aterrizaje limpio! | Clean landing! | Pouso limpo! |
| `ownGhost` | 👻 Tu récord | 👻 Your record | 👻 Seu recorde |
| `resultPlace` | Llegaste {place} de {total} | You finished {place} of {total} | Você chegou em {place} de {total} |
| `resultWon` | ¡Ganaste la carrera! | You won the race! | Você ganhou a corrida! |
| `you` | Tú | You | Você |
| `moveUp` | ⬆ Sube a {grid} | ⬆ Move up to {grid} | ⬆ Suba para {grid} |
| `shareLine` | 🏁 Llegué {place} de {total} en Derrape ({grid}) con {time}. | 🏁 I finished {place} of {total} in Drift ({grid}) in {time}. | 🏁 Cheguei em {place} de {total} no Derrapagem ({grid}) com {time}. |
| `coachHold` | ☝️ Deja el dedo en la pantalla | ☝️ Keep a finger on the screen | ☝️ Deixe o dedo na tela |
| `coachSteer` | Desliza el dedo hacia la curva | Slide your finger toward the bend | Deslize o dedo para a curva |
| `coachDrift` | ¡Derrape! Endereza y sale el turbo | Drift! Straighten up for the turbo | Derrape! Endireite e sai o turbo |
| `coachWall` | La barrera te frena: gira antes | The barrier slows you: turn sooner | A barreira freia você: vire antes |
| `coachHand` | ✌️ Toca con otro dedo al entrar a la curva: derrapas antes | ✌️ Tap with another finger as you turn in: you drift sooner | ✌️ Toque com outro dedo ao entrar na curva: você derrapa antes |
| `stageDesert` · `stageLakes` · `stageCity` (the 🔧 panel) | ☀️ Desierto · 🌅 Lagos · 🌙 Ciudad | ☀️ Desert · 🌅 Lakes · 🌙 City | ☀️ Deserto · 🌅 Lagos · 🌙 Cidade |

Removed keys: `hintCircle`, `ghostMine`, `ghostIntermediate`, `ghostExpert`, `ghostLabel`,
`expertBeat`, `expertLost`, `pacerBeat`, `pacerLost`, `medalGold`, `medalSilver`, `medalBronze`,
`medalNone`, `penalty`, `resetLabel`, `clean`, `withPenalty`, `sectorsPacer`, `scene2d`, `scene3d`,
`sceneLabel`, `camFollow`, `camFixed`, `noteL`, `noteR`, `noteTight`, `noteThen` if the note keeps
only its arrow and number.

The game's card in `/labs/` (at most 25 words, `short-cards.test.mjs`) and `game.json`'s
description take `lead`; run `node tools/generators/manifests.mjs` after.

## V7 · Exit

- [ ] `coach.test.mjs`: each line's «when» and «until»; never two at once; never again once done.
- [ ] «A first race» passes for the simulated novice on the twelve circuits.
- [ ] The parity test and the usability lint pass; the cover's fold check passes.
- [ ] The e2e: on a clean phone the first line shows at the lights and leaves on touch.

---

# Phase V8 · Ready

**Goal.** A written answer to «can this be handed to testers, and then launched?».
**Touches**: mostly measurements and `docs/`; fixes for what they find.

## 7. The list

**Measured on three phones** (the owner's, a modest Android from about 2019, an iPhone SE or
similar), the `city` setting, a full race, written in `docs/games/drift.md`:

| Measure | Bar |
|---|---|
| Frames a second on tier `mid` (the modest phone may settle on `low`) | 55 or more for 95 % of the race |
| Time from «Jugar» to the first frame of the grid | under 1.5 s |
| Rivals ready before the green light | always |
| The page's memory after five races in a row | not growing race over race (no leak of buffers: `dispose` frees every one) |
| The WebGL context lost and given back (lock the phone mid-race) | the race goes on, paused |
| Sound after the phone's silent switch, a call, a tab change | follows the site's switch; never plays when hidden |

**Checked by script**:

- [ ] Every `*.test.mjs` and `*.test.py`; the drift e2e (`game.mjs`, `languages.mjs`) at 375 and 320.
- [ ] `landing-fold.mjs --only drift`; `look.mjs drift intro`, `stage`, `result` at 390 and 320.
- [ ] `design-lint.mjs --gate` on `style.css`; `usability-lint.mjs`; the parity of the three languages.
- [ ] `public/labs/canons.test.mjs` (the lab's entry gate) still passes; the exceptions to canons are
      written in `docs/games/drift.md` with their reasons: the stage is the whole screen; the start
      lights stand for the shared 3, 2, 1; no «Reiniciar» inside a 90 s race beyond Back's offer.
- [ ] `git grep` in `public/labs/drift/` finds nothing the plan removed (README's list in each phase).
- [ ] The code's size: `public/labs/drift/` under 8 500 lines without the generated circuits (it is
      6 900 today; the plan removes about 1 500 and adds about 3 000).

**Read by a person**:

- [ ] `docs/games/drift.md` describes the game as built, with every final value and why.
- [ ] The 2D fallback opens, draws the road, the barriers and the six cars, and finishes a race
      (force it with the 🔧 panel).
- [ ] With reduced motion on, a race is played and nothing on look.md's quiet list moves.
- [ ] The privacy page needs no change: nothing new is stored about a player until C1 (the ranking
      and uploaded ghosts, a 🔴 PR).

**Asked of the owner** (one-tap, recommended first):

| # | Question | Recommended |
|---|---|---|
| 9 | The bar for the lab verdict | Of the testers who finish a first race, 60 % start a second in the same visit, over at least 10 testers (it was 50 % in the first plan: v2's first race is easier to finish) |
| 10 | After the verdict | Depends on the number: launch through C1 to C3, or one more round on what the testers' races show (where they touch barriers, which grid they pick, where they leave) |

What the panel already records answers question 9 (`trackStart`, `trackFinish`). For question 10
add to `trackFinish`'s signal, lab only: the place, the grid, the barrier touches, the turbos fired
(four small numbers, no new data about a person; the `owner-tools` skill before touching signals).

Then [redesign.md](../redesign.md)'s C1 to C4 follow, with two changes this plan brings: an uploaded
ghost takes **a rival's box** (the next player up the week's ranking drives Cóndor's place with
their name; in a Duel, the friend does), and La Copa's 0 to 100 comes from the place and the time
on the `pro` grid.
