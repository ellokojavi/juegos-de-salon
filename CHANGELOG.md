# Changelog

## 1.88.4 — 2026-12-30
- **Labs: 🛞 Derrape's pit crew and flag marshal on the new crowd's bodies** (`drift-pit-crew`): racing suits, helmets, a tyre, wheel guns and the lollipop in hand, the garage's people at work, and a chequered flag of cloth that flies.
- **🛞 Derrape: the crowd no longer has a haze of light round it at night.**
- A game's doc can no longer call a feature «lab» once everyone has it: `flag-gates.mjs sync` rewrites the doc, and `flag-gates.test.mjs` fails on it.

## 1.88.3 — 2026-12-30
- **Labs: 🎨 Matiz's cover palette no longer shows a thin white arc** up on its left edge: the glint read as a stray piece of the circle. The edge keeps only its soft shade.

## 1.88.2 — 2026-12-30
- **Labs: 🎨 Matiz's cover palette meets its ring cleanly.** The paint now reaches the neon ring and meets it in a soft shade, with no pale band and no white specks along the edge while it stirs; it is drawn sharper too. The same fix keeps the bowl's paint whole at its edge while the paddle stirs.

## 1.88.1 — 2026-12-30
- **La Copa's and Uno al día's boxes on the home page are laid out the same** (in the lab, flag `cup-card-place`): your place at the left and, at its right, a figure over what it is («9h» over «para el día 3», «3149» over «pts · 🔥 74»), in the same columns, sizes and height in both cards, at every width and with bigger text.
- Uno al día's played box reads its place, points and streak apart to a screen reader, not as one number.

## 1.88.0 — 2026-12-30
- **Labs: 🎨 Matiz pours from a machine.** The five droppers now hang on a ring above the bowl that turns the paint you press to the front and pours from there, quick to follow a change of colour; two quick taps drop one of each, in order. The bowl's gauge is gone: it only says when it is full. The colour's name now sits above the swatches, and the streak says what it counts: the chip reads «🔥 Racha 2» and explains itself on a tap, each colour says what it needs to keep the streak, and the result says it whole.

## 1.87.2 — 2026-12-30
- **La Copa's home card shows your place** (in the lab, flag `cup-card-place`): beside the time left until the next day, «#3», in One a Day's figure and gradient. It shows at once from what this phone kept and is then read again from the cup, since the others go on playing; it fits at every width and with bigger text.
- `assets/js/cup-lines.js` holds the hidden-frame read of a cup's table that the profile had to itself, now shared with the home page.
- `undefined-calls.test.mjs`: a function a site file calls but never declares or imports now fails the unit tests (moving that read left the profile without its import, which only the browser tests saw).

## 1.87.1 — 2026-12-30
- **La Copa's invitation keeps the player count together**: «1 jugador inscrito» no longer breaks with the number alone at the end of a line (U-10).

## 1.87.0 — 2026-12-30
- **Labs: 🎨 Matiz, a new game.** Mix five paints that behave like real paint (blue and yellow make green, a drop of black goes a long way) until you match a colour, scored from 1 to 100 by how close the eye finds it. **Color del día** is three colours, the same for everyone, one mix each, with its own ranking; **Práctica** is endless colours, where only the first try keeps the streak. After each mix a colour compass shows which way you were off, and a hint says which paint, roughly how much, in words. The paint pours from droppers, a paddle marbles it, and the mix flies to its swatch. Inspired by PaintSwirl, credited on its cover.

## 1.86.26 — 2026-12-29
- **Rankings after a game**: in every game, the table under the result shows the score just made from the first moment. Before, it showed the old one for a few seconds, went back to «Cargando…» and only then changed. Uno al día's table waits for today's points too.

## 1.86.25 — 2026-12-29
- **Tests, Derrape**: the check that a pad pops «⚡ ¡Turbo!» no longer fails on a slow GitHub runner: it keeps every name as it appears instead of looking for one that lives 0.9 s (#2490 went red on it). Nothing changes for players.

## 1.86.24 — 2026-12-29
- **🔥 Popular, this week**: the home page's order and its three 🔥 Popular games follow the games finished in the last four weeks.

## 1.86.23 — 2026-12-29
- **Doblete: every game counts for the ranking**, not only the day's board. Before, a better score made in «Otra partida» stayed out of the table without a word; now once the day's board is done the cover invites you to play again and improve your ranking.

## 1.86.22 — 2026-12-29
- **The README shows the app as it is today**: every screenshot retaken (the cover had shown the home page retired a month before), and the prose brought up to date (the Cup's pool of 24 games, launched games and features no longer called "lab", the home page's rows, offline mode, the domain). The screenshots now see only what is on for all players, `readme.py check` fails when the prose calls a launched flag "lab", and the processes agent sends the documentation agent on a full README pass every week while any screenshot is stale.

## 1.86.21 — 2026-12-29
- **Doblete launch splash**: closing it during its opening animation no longer throws an error on the home page (#2475).

## 1.86.20 — 2026-12-28
- **Labs: 🏮 Faroles is harder from the third chandelier on.** More lanterns to hang, mixed-up ones with distances, and the last two no longer tell what each side weighs: the sums are yours. The first two stay easy.

## 1.86.19 — 2026-12-28
- **The making-of page's lessons for companies** are reordered (the most surprising first), the agents' narrow access is folded into "Run AI like a team", a new lesson says to ship everything behind a switch, and the test numbers match today's runs (about 10 minutes, up to 60 changes on a busy day).

## 1.86.18 — 2026-12-28
- **Labs: Críptico goes to La Bodega**, folded under 🎲 Juegos guardados as 💤 No prosperó; still playable with the lab key. The owner sent it from /labs/.

## 1.86.17 — 2026-12-28
- **Derrape, in Labs (`drift-realism`)**: a new crowd. People with faces, hair, clothes and joints that bend, each of their own build and temper: they sit in the grandstands, follow the car with their eyes, clap, wave, film and leap when they choose, no longer all at once. Nothing changes for players.

## 1.86.16 — 2026-12-28
- **Labs: 🏮 Faroles is now four minutes against the clock.** Eight chandeliers, each worth more than the last and nearly each another way to play: distances, secret weights and two new ones, a lantern that
  belongs nowhere and a chandelier with everything in the wrong place. Mistakes cost only time, and a hint 15 seconds.
  The moon shines again.

## 1.86.15 — 2026-12-28
- **Labs:** 🏮 Farolitos is now **Faroles**, in its name and its texts. In English and Portuguese it stays Lanterns and Lanternas, and what a phone kept is kept.

## 1.86.14 — 2026-12-28
- **Labs: 🏮 Farolitos has a fourth chandelier, is harder and has an end.** Each chandelier now has false leads, measured, and the last one is the biggest: it lights the village's
  tower, its bell rings, the lanterns fly off and there are fireworks. A side that weighs more says «+4» instead of «4 más».

## 1.86.13 — 2026-12-28
- **Derrape**: steering with both thumbs no longer locks. The finger that slides steers, even with the other still resting on the screen; until now the second one only drifted, and the car kept turning the other way.

## 1.86.12 — 2026-12-28
- **Derrape, in Labs (`drift-realism`)**: the car has weight (it leans in bends, dives braking, squats in a turbo, rattles on kerbs) and the fans follow it with their eyes, clap as it comes and wave as it passes, each to their own beat. Nothing changes for players.

## 1.86.11 — 2026-12-28
- **Labs: 💥 Números explosivos goes to La Bodega** as 💤 No prosperó, as the owner asked from /labs/. It stays playable with the lab key.

## 1.86.10 — 2026-12-28
- **Labs**: ⚙️ Artefactos moves to La Bodega as 💤 No prosperó; it stays playable with the lab key.

## 1.86.9 — 2026-12-28
- **Derrape, in Labs (`drift-realism`)**: trees, houses, barriers, fans and the car cast their own shadow, longer with a low sun; the light goes round the car, the trees and the people; crowns and grass sway in the wind and part as the car goes by. A ghost no longer shows holes at times. Nothing changes for players.

## 1.86.8 — 2026-12-28
- **Labs: 🏮 Farolitos is shorter and clearer.** A night is three chandeliers (it was five and a minute of wind), and only the last one brings a new idea. The first time, a hand
  shows how; each idea comes with a small animated example. The score is plain points: 100, less 5 for each hung lantern you move and 10 for a hint. The dots over a bar are gone: it now says «4 más».
- **Internal:** rewriting a game's one-line entry in `paths.mjs` runs that game's scripts, not the whole site.

## 1.86.7 — 2026-12-28
- **Internal:** `live-look.mjs --text` finds words drawn in capitals too; it called a page that was fine «not seen».

## 1.86.6 — 2026-12-28
- **Labs: 🏮 Farolitos (Lanterns, Lanternas), a new game on trial.** Hang the lanterns so that every beam weighs the same on both sides, and
  light up a village chandelier by chandelier: distances that multiply the weight, lanterns that hide theirs, and a minute of wind at the end,
  all with one candle. Tonight's is the same for everyone. Also a duel, against the phone or for two on one phone: whoever brings the chandelier down loses.

## 1.86.5 — 2026-12-28
- **Internal:** the end-to-end groups' target goes from 560 to 600 s, with every script measured afresh: `main` sat next to the alarm, so any new game failed it.

## 1.86.4 — 2026-12-28
- **Lab: your name is already there** (flag `signed-name`, D-659): with your account open, a game's setup no longer asks for your name. Alone, against the phone or in a room it shows your flag and name; in a group on one phone, it is written in the first seat. In Dudo, Generala, Ahorcado, Línea de Tiempo, Batalla Naval and Toque y Fama, and in the lab's Julepe, Blackjack, Camaleón and Cuarto Rey.
- **Toque y Fama** no longer shows a stray «null» when setting up a room, and two games of La Copa (Babel and Línea de Tiempo) can no longer show one at the end.
- **Dudo**: going from a room's setup back to one phone shows the right title again.

## 1.86.3 — 2026-12-28
- **For the team: one check before a push, and reviews that no longer hold it up** (D-660). `ready.mjs` runs every check at once and names what would make a small change test the whole site; the review agents work while GitHub tests, with ten minutes each round.

## 1.86.2 — 2026-12-27
- **Derrape, in Labs (`drift-realism`)**: the picture's edges blur only in a turbo down a straight, softer; in a drift or a bend the view stays still. Nothing changes for players.

## 1.86.1 — 2026-12-27
- **Derrape, in Labs (`drift-realism`)**: the realistic light no longer stutters by design. A frame at full quality costs about what the plain light does (it cost over twice), and the quality steps down as soon as a phone drops frames. Nothing changes for players.

## 1.86.0 — 2026-12-27
- **La Copa's card on the home page says how long is left at a glance**: the time is the big number («1d 10h», «5h»), in a box like One a Day's, with «para empezar», «para el día 4» or «para el cierre» under it. The ✅, which also showed before a cup had started, is gone. From three days on it shows only the days.
- With two cups or more active, the card names the one it speaks of («Familia · día 4», «▶ Jugar hoy · Familia»), and ▶ Jugar hoy opens the day that closes first, not the first cup of the list.

## 1.85.12 — 2026-12-27
- **Where solo players leave**: Rutas rotas, Dominorama and Tren en Vilo note the stage or board a solo game is on, so the owner's panel (🧍 Individual, «Where they leave») shows at which stage the games left halfway stop, and how many minutes in. Nothing changes on screen; the privacy page says it (idea solo-left-at-stage).

## 1.85.11 — 2026-12-27
- **Nothing changes for players.** A new lab flag's row in `flag-list.js` runs only the scripts of the lab, the panel and the tester tab, not the whole site's: one line of description ran 264 end-to-end jobs on #2467, 39 with this rule. A test fails if another page starts reading the list.

## 1.85.10 — 2026-12-27
- **Derrape, in Labs (`drift-realism`)**: a realistic light over the same race. The sun and the air round it, clouds and their shade on the track, waves on the water, asphalt and paint that mirror the sky, a drift's smoke with a body, lights that glow, and the edges of the picture running while a turbo lasts. The quality steps down by itself on a slow phone. Nothing changes for players until it is published.

## 1.85.9 — 2026-12-27
- Two splashes on at once: the second waits until the player comes back in another session, instead of opening the next time they pass by the home page.

## 1.85.8 — 2026-12-27
- Panel: a splash seen in a preview (`?splash=…`) no longer hides its first real showing from the 🕑 Timeline and from the campaign's reach.

## 1.85.7 — 2026-12-27
- **🔢 Doblete is launched** (December 27, 2026, 7:11 Pacific): the home page, the search, Rankings, La Copa and Duels, with its splash for a week; Uno al día deals it from January 21.
- Search engines hear of Doblete, with how it is played; Derrape's answer there says only what is true every week.
- A long word fits its cell in El Camaleón (lab) on browsers with no hyphenation.
- The first-visit welcome fits every phone: the game's clip gives the height that is missing (with a new game's filter in, its last button ended off the screen).

## 1.85.6 — 2026-12-27
- **Processes round 2026-12-27**, nothing changes for players: `flags-snapshot.mjs refresh` now also drops the `flags-held.json` rows of a flag held off that the owner launched for all (unless already owed in `docs/flags-held-debt.json`), so the refresh PR no longer goes red on `flags-snapshot.test.mjs` until someone drops them by hand (#2037, #2435); the changelog collected and the end-to-end durations measured.

## 1.85.5 — 2026-12-27
- **Documentation up to date**: the notes on Doblete's launch splash now say a keyboard also drives its first merge.

## 1.85.4 — 2026-12-26
- **The owner's WBR and weekly report count right**: since Dec 23 the «Games finished» chart and first highlight showed the people who played; a browser that played by day and only visited that evening counted as not having played; a game launched in the afternoon lost its first evening (Drift, Croc!, In a Flash!, Sudoku); the Games table fell short of the headline (the Grand Final and retired cup games). October says it was counted only in part (†), browsers and visits are not compared across Dec 23, when robots left them, and «What each row counts» defines each row.

## 1.85.3 — 2026-12-26
- **The first merge of Doblete's splash is the player's**: two 2s pull at each other while a hand drags one over, with no text button; the tile follows the finger and they merge as it lifts, with sound. Left alone, they merge by themselves after a few seconds. It replaces «🔊 Toca para empezar».

## 1.85.2 — 2026-12-26
- **Doblete's splash sounds from the start**: where the browser refuses sound before a touch, its first tile waits with «🔊 Toca para empezar» and the tap starts it; untouched, it starts by itself after 5 seconds.

## 1.85.1 — 2026-12-26
- **🔢 Doblete launches on January 1, 2027 at 9:00 Pacific**, with its splash `doblete-ya` first for a week: its dates, the README and its docs say so.
- Doblete's splash sounds from its first tile when the browser allows it; before, it always waited for a touch.

## 1.85.0 — 2026-12-25
- **🔢 Doblete leaves the lab, ready to launch by its flag (D-517's way), not launched.** It moves from `/labs/double-up/` to `/double-up/` (the old path is a bridge) and joins the catalogue hidden until flags/double-up is on: then the home page with ✨ Nuevo, the search, Rankings, the first-visit welcome, «Otro juego», La Copa and Duels, and Uno al día by its date (first dealt 2027-01-21). In La Copa its score goes from 0 to 100.
- **Its launch splash `doblete-ya` is ready and off**: every tile from 2 to 2048 over the home page, the last swipe the player's.
- **Derrape's day in Uno al día opens as Uno al día**: it would have opened the game's plain cover on January 10, and the attempt would not have counted.
- The link cards of Sudoku and Dominorama show the game's own drawing instead of an emoji.
- The 🔊 of La Copa's screen also silences a game it frames (Derrape, Doblete), which kept sounding.

## 1.84.5 — 2026-12-25
- **Eight more launched experiments are now simply the game** (D-651, second batch): the feedback form above the iOS keyboard, no double-tap zoom in games, the Uno al día month-end window, Broken Routes' 💡 Hint, Pintaminas starting with no brush, La Copa's comment notification, the cover's share button and who-plays-and-how-long in a game page's rules. Nothing changes for players; four cards move to La Bodega.

## 1.84.4 — 2026-12-25
- **Tests**: the La Bodega move is now tested with a card written already folded too, so a launched improvement never again goes over without «🚀 Lanzado.» (the miss that turned two PRs red on 2026-12-24).

## 1.84.3 — 2026-12-24
- **Texts that run out of their card are caught before you see them.** Every screenshot the tests take now checks that no text, label or button sticks out of the card or button that holds it.

## 1.84.2 — 2026-12-24
- **In the lab: the first-visit welcome opens straight on the games**, Aletazo in front and playing, with no introduction to read before (flag `welcome-direct`).

## 1.84.1 — 2026-12-24
- **No more number on the app's icon.** The installed app showed a 1 on its icon while today's Uno al día was not played, and it looked like an unread message. It is gone, and an icon that still has it loses it when the app is opened.
- **La Copa's countdown stays inside its card.** With the final played, the label on the home page ran over Uno al día's card on some phones; now it says «✅ Cierra en 10h» and fits.

## 1.84.0 — 2026-12-24
- **La Copa: anyone in the group can set up the next one.** When a cup ends, «🏆 Armar la próxima copa» shows under the podium to every player, not only to who created it, and the rest find it there and on the home page, with their name already typed. The open New Year's cup offers each player a cup with their own friends.

## 1.83.8 — 2026-12-24
- **In the lab: Culebrita answers the swipe sooner.** A shorter swipe is enough (10 px, it was 18), a turn up to 60 ms late is
  taken at the square just passed instead of waiting a whole step, a step that would crash waits that long for the turn that
  saves it, and a second thumb no longer cuts the first one's swipe. The snake's speed is the same.

## 1.83.7 — 2026-12-24
- Zip no longer freezes on some boards: with level 9 on screen, building level 10 behind it could lock a phone for many seconds (seen in a cup's Grand Final). The boards are the same as before; they are only built faster.
- Zip and Untangle: reloading the page in the middle of a game goes on with the time spent up to the last move, instead of a full clock.

## 1.83.6 — 2026-12-24
- **Easier to find in Google.** Each page's title says what the game is («Dudo online: el cacho chileno»), and the nine games launched since November are announced to search engines.

## 1.83.5 — 2026-12-24
- **Google Search Console for the site**: `tools/release/search-console.mjs` sends the sitemap and reads what people search when they find it.

## 1.83.4 — 2026-12-24
- **Undo in Sudoku gives the notes back**: a digit clears that number from the notes around it, and Undo took the digit back but left those notes empty. Now it writes them again.
- **Random games now test fifteen more engines** (docs/REPLAY.md): Dudo, Generala, Battleship, both Timelines, Tango, Queens, Paint Mines, Dominorama, Sudoku, Zip, Shinobi, Memorice, Agents and Double Up play thousands of games against their rules with every test run. They found the Sudoku one.
- **Page weight and dead code only go down** (D-656): a test stops a page from growing past its budget without a reason, and another one stops exports nobody uses. 22 of them are gone.
- **Two sessions can no longer reserve the same decision number**: from the same commit of `main`, git told both that the number was theirs (D-653, today).

## 1.83.3 — 2026-12-24
- **Culebrita, a Snake of our own, in the lab**: no walls, and a snake that sheds its skin. Each skin stays on the board, grows thorns and closes the way, a closed corner becomes garden, and the run ends with a picture of the garden you grew. Asked for by a player (#2380).

## 1.83.2 — 2026-12-24
- **The end-to-end tests see two features launched today**, the ninja leap in Shinobi and the handfuls in Derrape, as players do.

## 1.83.1 — 2026-12-24
- **Doblete, Canica Cósmica and Números explosivos (lab)**: with a profile, the result says a new record once, and the ranking under it already has this game. A test keeps it so in every game.

## 1.83.0 — 2026-12-24
- **After a game, one more to try.** Whoever has finished fewer than three different games sees, under the result, a similar game with a few seconds of it being played.

## 1.82.12 — 2026-12-24
- **A game resumed with «Continuar» asks before leaving**, as a new one does, in El Ahorcado, Generala, Dudo, Línea de Tiempo, Toque y Fama and Batalla Naval.
- **In the lab: a clear board.** While a game is played, the snow and the coloured dots stop behind it, and come back with the result (flag `clear-board`).

## 1.82.11 — 2026-12-24
- **Labs, Derrape: a new engine sound** (`drift-boxer`): a recorded turbo boxer that climbs through the gears, flutters at each change and pops softly on braking, in place of the synthesized hum. Players hear no change until it is on for all.

## 1.82.10 — 2026-12-24
- **Derrape, in Labs: the small groups of fans have voices of their own**: a handful of people by the road cheers with one of two new recordings, picked at random; the bigger groups keep their clapping (flag `drift-handfuls`).

## 1.82.9 — 2026-12-24
- **Errors players hit open an issue by themselves** (D-652): every hour the heartbeat reads what the watchdog counted; an error of our code is reported from the first time it is seen, a missing file only when many phones miss it.
- **Toque y Fama**: turning the phone after switching from Palabra to Número no longer throws an error, the first one the new watch found.

## 1.82.8 — 2026-12-24
- La Copa's end-to-end script fills the create and join forms the way typing does, so its screenshots show the real name counter («4 / 20», not «0 / 20»). Nothing changes for players.

## 1.82.7 — 2026-12-24
- **Retention ledger**: week of 2026-12-13 read, next-day return 59.2% (23 players), within noise; no proposal.

## 1.82.6 — 2026-12-24
- **In the lab: one more game to try under a result.** Whoever has finished fewer than three different games sees, under Uno al día's ticket, a similar game with a clip of it being played behind the words (flag `next-game-card`).
- **The Uno al día ticket under a result is counted** when it is seen and when it is tapped, to know whether it helps.
- **El Ahorcado, when nobody gets the word:** no medals in the list, and the offer to sign in saves the game, not a win.

## 1.82.5 — 2026-12-24
- **Seven launched experiments are now simply the game** (D-651, first batch): the emoji-only chip, Cup-only games in Rankings' best Cup day, Shinobi's light glows, the still page behind a news window, Sudoku on small phones, no empty wins tables and Toque y Fama: Palabra under 🔤 Palabras. Nothing changes for players; the end-to-end tests now see them as players do.

## 1.82.4 — 2026-12-24
- **Shinobi**: the «🔥 ×2 · próxima bandera +3» chip appears centred; it used to come in from the right, cut off on a small phone, and jump to its place.

## 1.82.3 — 2026-12-24
- **Launched experiments get cleaned up**: a flag that has been on for everyone for 30 days loses its gate. The backlog agent removes at least 8 a week, and a test stops the debt (47 today) from growing (D-651).

## 1.82.2 — 2026-12-24
- **The daily processes round finishes again**: headless Claude runs wait up to 90 minutes for their agents instead of Claude Code's default 10, which killed the rounds of December 22 and 23. A round is ✅ only if no agent died with it and its PR exists, and `jobs.mjs status` warns when the Mac mini runs old code.

## 1.82.1 — 2026-12-23
- **The home page's order goes by how many people finish a game**, not by how many times it is finished: one person playing a lot no longer carries a game up. This week 🐤 Aletazo, 🥷 Shinobi and 🛞 Derrape lead.
- **Owner panel, weekly report and making-of page: people, not visits.** Robots write to their own place, «👥 people who played» leads the panel and the report, and Tembleque's games are counted.

## 1.82.0 — 2026-12-23
- **La Copa: the open New Year's cup has a prize** (lab flag `year-cup-prize`). Whoever wins it gets a gold achievement nobody else can earn, «Campeón de Año Nuevo», handed over after a 3, 2, 1 with fireworks the next time they open the site or the cup's podium. The join screen and the profile say it is there to be won. On the way, on a 320 px phone the profile's three tabs fit in English and Portuguese, and a new achievement says «¡Nuevo!» in Spanish.

## 1.81.3 — 2026-12-22
- **The open New Year's cup starts inviting at noon on December 25 in Chile**, right after Christmas morning, instead of on the 26th.

## 1.81.2 — 2026-12-22
- **The Christmas snow is lighter on the phone** (#2413): a player's screen flickered until the game could not be seen. The snow swayed by changing a margin, which in Chrome made the browser lay the whole page out again on every frame, and each flake carried a filter of its own. The flakes sway and glow the same, but now they move without touching the layout and the glow is a plain shadow; Thanksgiving's turkey walks the same way. The flicker itself was not reproduced on an iPhone, so this is the measured cause, not a confirmed cure. A test keeps every skin that light.

## 1.81.1 — 2026-12-22
- **The New Year's cup opens with 🐤 Aletazo on the 29th**, as the owner created it: its splash and the group link `/cup/?create=new-year` now show and play the same three games.

## 1.81.0 — 2026-12-22
- **La Copa: the site invites you to the open New Year's cup** (flag `open-cup-invite`). From December 26 to 30, whoever has not joined sees it on La Copa's card, under a game's result, in the first-visit welcome, at La Copa's entrance and on the board of another cup, with how many are in. It goes away once you join, when the cup is full or when sign-up closes.

## 1.80.1 — 2026-12-22
- **Doblete (lab): tighter checkpoints.** 128, 256, 512 and 1024 now give 80, 130, 240 and 460 moves (they gave 100, 150, 300 and 600): whoever reached 1024 had so many to spare that playing well stopped counting. The ranking starts again, since the older scores had more moves. `tools/generators/double-up-grants.mjs` simulates any other numbers.

## 1.80.0 — 2026-12-22
- **La Copa: an open New Year's cup.** From December 29 to 31 anyone can join the same cup at `/cup/?new-year`, one game a day, up to 60 players; its points go down place by place, so everyone has something to climb. Its splash «Una copa para cerrar el año» is made and off until the owner turns it on.
- **A New Year's cup for your own group:** `/cup/?create=new-year` opens the create screen filled in, with the same three days.
- **In a cup of more than 10 players you always see your own row**, also when the table is folded.
- **Privacy page**: it says that in an open cup anyone can see the name you write and your results.

## 1.79.35 — 2026-12-22
- **Generala and Dudo: the result's buttons are whole again.** Under a finished game, Uno al día's ticket was squeezed into half a row and stretched «Cambiar de modo» into a tall pill; it now takes its own line under the buttons. A new end-to-end check opens Generala's result with the ticket on.
- **A group game you lost no longer offers to save «mi victoria»:** the button now says «Crear perfil y guardar mi partida».
- **Tests**: the launch sequence check waits for the home page to rest before it notes where every card is, and its ✗ says what moved: on a slow runner it read the cards mid-slide and failed on its own.

## 1.79.34 — 2026-12-22
- **Doblete (lab): one way to play, with checkpoints.** «Doblete en 60» and «Partida libre» become one game: it starts with 60 moves, and reaching 64, 128, 256, 512 and 1024 for the first time gives 40, 100, 150, 300 and 600 more. The day's board is the same for everyone and is played once (left halfway, it goes on where it was); after it, every game deals a new board. The undo is in every game, the result says when a tile was one step away and shows the week's boards, and the share card carries the checkpoints reached.
- **Doblete (lab): the ladder of tiles fits a 320 px phone**; «→ 2048» ran off the page.

## 1.79.33 — 2026-12-21
- **🔥 Popular, this week**: the home page's order and its three 🔥 Popular games follow the games finished in the last four weeks.

## 1.79.32 — 2026-12-21
- **Doblete (lab): new words when one swipe makes same-value merges.** Two merges of the same value now call «¡Dos de un tiro!», three «¡Tres de un tiro!» and four «¡Cuatro de un tiro!» (in English «Two in one go!», in Portuguese «Duas de uma vez!»). «¡Doblete!» did not fit: in the game, the word means doubling a tile (the owner).

## 1.79.31 — 2026-12-20
- **Doblete (lab): the play board draws its cells again.** Since the cover's small board (#2400), the play board showed its tiles on a blank square: both boards have the same cell layer, and the game drew into the cover's, which comes first in the page. It now draws into its own, and the e2e counts both boards' cells. Seen on the live site.

## 1.79.30 — 2026-12-20
- **Owner panel**: the 🕑 Timeline's key events and La Copa's day cells show each game's own score (Shinobi "59", not "59 of 100"); games played on their own record it the same way for the panel.

## 1.79.29 — 2026-12-20
- **Doblete (lab): a cover that plays itself.** Above the title, a small board plays on its own with the game's real tiles: a swipe every second, merges landing with their squash, and from a 128 it starts again. It is silent, cannot be tapped, plays only while the cover shows and stands still for players who reduce motion. The icon now sits beside the title, and «Jugar hoy» stays above the fold on a 320×568 phone.

- **Doblete (lab): the 60's result says «60 jugadas» once** (it read «60 jugadas. 60 jugadas en 0:57.», found by the player pass).

## 1.79.28 — 2026-12-20
- **Doblete (lab): the game says its name.** Two merges of the same value in one swipe call «¡Doblete!» over the board, three «¡Triplete!» and four «¡Póker!» (in English «Double up!», «Triple up!», «Four of a kind!»; in Portuguese «Dobradinha!», «Tripleta!», «Quadra!»), in place of the generic «Combo ×N».

## 1.79.27 — 2026-12-20
- **Doblete (lab): undo, rationed.** In «Partida libre», «↩️ Deshacer» beside «Terminar» takes back the last swipe: two per game, and one more the first time the game makes each tile from 128 up. It brings back the luck too, so the same swipe draws the same tile and nobody can reroll the board. Used during the last move's pause, it calls the ending off. «Doblete en 60» has no undo, so everyone plays it the same way.

## 1.79.26 — 2026-12-20
- **Doblete (lab): Doblete en 60.** The yellow «Jugar hoy» plays sixty moves on the day's board, the same for everyone, with the moves left counted in the second box. It ranks in its own table, and the cover shows that ranking. The day's 60 is played once, so nobody can rehearse the board; after it, the cover says how it went and the yellow button is a free game. «♾ Partida libre» under it plays the endless game, with its record chase. Uno al día's `?today` and La Copa's `?seed=` play the 60.

## 1.79.25 — 2026-12-20
- **Doblete (lab): merges play music.** Each merge plays a note that rises with its tile, up a pentatonic scale from a 4 to a 2048, and a swipe with several merges plays them as a quick arpeggio. The explosion that played on every merge, hundreds of times a game, is kept for a 512 or more. The note is `SFX.note()` in `sound.js`, ready for any game.

## 1.79.24 — 2026-12-20
- **Doblete (lab): the worst moments, softened.** Over a game left halfway, «Empezar» asks first («¿Empezar otra partida?»): one tap used to wipe it. A first game on a phone shows a finger swiping until the first move, and the first merge says «✨ ¡Eso! Dos iguales se vuelven una.» once. When the board is nearly full with two ways out at most, its edge pulses and the heartbeat plays once. The last move holds on the dimmed board under «Sin jugadas» before the result.

## 1.79.23 — 2026-12-20
- **Workshop: the push guard stops a push that leaves edits behind.** A push now waits while a file the branch changes has uncommitted edits, or while the branch's changelog entry is not added yet, unless the same command adds and commits everything first. Doblete's #2391 went out without its entry, its e2e checks and its spec: a `git reset --soft` and a `git commit` with no `git add` left them out, and they went into the next PR instead.

## 1.79.22 — 2026-12-20
- **Doblete (lab): a result that asks for one more.** The result shows the board that ended the game, small and in its colours, where the icon was. Its title is the tile reached («¡Llegaste a 256!»), with how it ended in the line under the score. When the score was at least half the record, it says how near it came («🔥 A 420 puntos de tu récord.»). An ordinary end closes with a soft sound instead of the error buzz. The time counts only while playing: not while the page is hidden, and a pause between two moves counts 30 s at most. Also from «a goal in every game» (#2391), which left them out: on a short phone (320×568) the play screen fits again, and its e2e checks the ladder, a first tile and the gold record box.

## 1.79.21 — 2026-12-20
- **Doblete (lab): a goal in every game.** Under the board, once the first move is made, a ladder of small squares lights up to the game's highest tile and outlines the next one («→ 512»), so the next goal is always one step away. The first time a phone makes a 128, 256, 512 or 1024, it says «🌟 ¡Tu primera ficha de 256!». Under the record, «faltan 2356» counts down while the game is behind it; once the record falls, the box turns gold, reads «Nuevo récord» and plays the win sound, once.

## 1.79.20 — 2026-12-20
- **Doblete (lab): the board reads and the finger is fast.** The 2 and the 4 stand out from an empty cell (3:1 and 4:1, they were 1.4:1 and 1.7:1), 16 is a green apart from 8, 512 and 1024 carry dark ink, and past 2048 the colours go round again with a gold rim instead of turning white. Tiles have a lip, as the buttons. The hint shows until the first move, in the device's words. A swipe counts as soon as the finger travels, anywhere on the play screen, and one too near the diagonal is ignored; a swipe that moves nothing leans the board. No snow falls over a board in play. The tagline says «¿Hasta dónde llegas?», since 2048 is the legend, not where a game ends. The plan for the next PRs is in `docs/games/double-up.md`.

## 1.79.19 — 2026-12-20
- **Doblete (lab): reaching 2048 shows its message again.** After any «Combo ×3» the «¡Llegaste a 2048!» plaque stayed invisible (confetti, no words), and after the plaque no combo showed: both share one element and one keyframe, so the browser never restarted the animation. Each now clears the other's class first; the e2e script reads the painted opacity in both orders. A six-digit tile (131072) fits its cell.

## 1.79.18 — 2026-12-20
- **Workshop: the footer check looks past the season's snowbank.** From 21 Dec the Christmas snowbank, fixed to the bottom edge behind the page, showed through the sunset under every cover shorter than the screen, and `conformance.mjs` read it as a band of another colour (Doblete's and Críptico's covers went red). `footer-bottom.mjs` hides the season's touches while it measures; the page itself is unchanged.

## 1.79.17 — 2026-12-20
- **Workshop: the hola@ inbox runs in Claude's cloud, not the Mac mini** (D-646). Every hour a cloud task, in an environment of its own whose only secret is the inbox user, runs the classifier with no tools (D-647); the heartbeat uploads the reports as issues. A skipped email now stays in the inbox itself, its address masked at once, for the owner to check, and is deleted after 90 days, as the privacy page says of emails; before it lived in a file on the Mac.

## 1.79.16 — 2026-12-20
- **Workshop: the hola@ emails never meet a tool** (D-647). The classifier that reads strangers' emails now has no tools at all: it answers a verdict (file it as a report, or skip it with a reason) and the script carries it out. Before, it had a shell allowed only one command, and a test showed such a lock still lets read-only commands through. Tested with a bug report (filed), spam (skipped) and an email asking for the admin key (skipped as manipulation).

## 1.79.15 — 2026-12-20
- **Workshop: no job runs on macOS (D-646)**, the owner's rule: every job is a GitHub workflow or a Claude cloud task. `jobs.test.mjs` rejects a new job on the Mac; the last four there (the hola@ inbox, the lab's 🚀 Publicar, the daily round, `clean-temp`) are listed and the list only shrinks.

## 1.79.14 — 2026-12-20
- **Workshop: the referee is off** (the owner: no job on macOS). The open-model gateway on the Mac mini (learning programme, piece 6) served nobody: no game called it and its tunnel was never up. Its service is uninstalled and gone from `jobs.json`; the code stays in `tools/referee/`, and a future runtime judge goes to Cloudflare Workers AI's free quota, not the Mac.

## 1.79.13 — 2026-12-19
- **Internal**: each daily run of the cloud task fixes every pending «T» tab tester note, one PR per note, instead of only the oldest.

## 1.79.12 — 2026-12-19
- **Internal**: the cloud task that fixes the «T» tab's tester notes runs once a day (06:58 Chile) instead of every hour; a note wanted sooner is fixed on request.

## 1.79.11 — 2026-12-19
- **Internal**: the hourly cloud task that fixes the «T» tab's tester notes is a new one, with the repository attached (the old one answered 403 every hour and was deleted); the jobs list records its id and the minute it really runs.

## 1.79.10 — 2026-12-19
- **Workshop: the weekly report keeps its factory section on GitHub**: its first run there (2026-12-19) emailed the PDF but skipped the week's merged PRs, since `gh` had no token on GitHub (the Mac had its own login). The workflow now passes it.

## 1.79.9 — 2026-12-19
- **Lab: the test note's marked area moves**: in the «T» tab's «📝 Nota de prueba», a drag that starts on the yellow box now moves it, keeping its size and stopping at the picture's edge, so it can be set right while the note is written; a drag anywhere else still draws a new one. Once marked, the line above the picture says «Arrástrala para moverla.»

## 1.79.8 — 2026-12-19
- **Workshop: the tester-notes cloud task can reach GitHub**: its first run found that a Claude cloud session is refused GitHub's GraphQL API (every `gh issue` and `gh pr` command answered 403) while the REST API works. Its instructions now use `gh api` only, and since auto-merge cannot be turned on over REST, the tester-notes workflow on GitHub merges the task's green PRs and starts publishing, brings one behind main up to date, and leaves a 🔴 one to the owner.

## 1.79.7 — 2026-12-18
- **Lab: Doblete's cover has one «Empezar»**: the two modes «El tablero de hoy» and «Partida libre» are gone (the owner). Played alone, every game deals a new board and its score counts in the ranking; the same board for everyone comes only from Uno al día (`?today`, the day's board, «Jugar hoy») or La Copa (`?seed=`, the tournament's). The start carries the game's drawing, as the canon asks (C-22).

## 1.79.6 — 2026-12-18
- **Workshop: the weekly report runs on GitHub, not the Mac mini** (the owner: no job on macOS). Every Sunday morning Pacific `weekly-report.yml` computes the week, prints the PDF with GitHub's Chrome and emails it from hola@, keeping the PDF as the run's download. It needs no Claude: on the Mac a Claude session only ran this one command. It sends nothing until the `MAIL_JSON` secret is set.

## 1.79.5 — 2026-12-18
- **Workshop: tester notes are fixed from GitHub and Claude's cloud, not the Mac mini** (the owner: no job on macOS). Every 5 minutes the heartbeat checks, without Claude, for a new «📝 Nota de prueba»; a small workflow copies it to a `tester-note` issue with its pictures. Every hour a Claude cloud task takes the oldest open one, fixes it in its own PR that closes the issue, or marks it failed with why; the heartbeat then marks the note done or failed. The Mac's `tester-note-watch` is gone.

## 1.79.4 — 2026-12-18
- **Workshop: the Mac mini's jobs never run old code again**: on 2026-12-18 the main folder sat on `cloud-arrive-consistent`, a branch merged on 2026-11-24, because a session's worktree held `main`; every job (the daily round, the inbox, the lab's 🚀 Publicar) ran 11-day-old code and only its log said «not on main». Before each run, a clean folder whose branch is already in `main` now moves to `origin/main` itself, detached; a folder with work not in `main`, or uncommitted, is still left alone.

## 1.79.3 — 2026-12-18
- **Workshop: a tester note gets fixed on its own**: a job on the Mac mini looks every 5 minutes, without Claude, for a «📝 Nota de prueba» sent from the «T» tab. When one waits, it starts a Claude session that reproduces it, fixes it at its root in its own PR with auto-merge, and marks the note done; one it cannot fix is marked failed, with why, and no session takes it again. The owner's «✅ en vivo» notification says when the fix is live. `tester-notes.mjs` gains `claim` and `failed`.

## 1.79.2 — 2026-12-18
- **Lab: Doblete's footer buttons are whole again**: on its cover, «Sugerencias y comentarios» and «Invítame un café» were squeezed into a thin column against the left edge (a tester note, 2026-12-18). The board's own layer was called `.tiles`, the same name as the footer's row of buttons, so its rule landed on the footer too; the board's layers are now named apart. Workshop: the design lint's new `collides` rule fails a game class that shares a name with a shared component's (Críptico's letter boxes had the same clash, hidden by the footer's stronger rule, now scoped; the owner's panel grid is now `.stat-tiles`).

## 1.79.1 — 2026-12-18
- **Lab: Dobles is now Doblete** (Double Up, Dobradinha), the owner's name, with its own icon: a mini board whose tiles double. It lives at `/labs/double-up/`; the old `/labs/doubles/` link still opens it, and a best score or a game left halfway comes along.

## 1.79.0 — 2026-12-18
- **Lab: Doblete, a sliding-tile number puzzle inspired by 2048** (the cover credits 2048, by Gabriele Cirulli, with its link): a 4×4 board where a swipe slides every tile and two equal tiles that meet become their sum, until the board fills up. Two ways in: today's board, the same for everyone and ranked, and free play, a new board as often as you like with your best kept on the phone. Every merge lands with a squash, a ring and sparks in the tile's colour and its points rising; big merges shake the board, three at once say «Combo», and reaching 2048 is celebrated over the board. In Spanish, English and Portuguese, behind the lab's door.

## 1.78.21 — 2026-12-18
- **Workshop: Claude can watch a video**: the owner can share a YouTube link (or a video file, such as a screen recording) to show a game's dynamics. `tools/agents/watch-video.mjs` turns it into contact sheets (frames stamped with their time, 9 to a sheet) and a timed transcript (YouTube's captions in the video's own language, else Whisper on the Mac mini), in one index that puts each sheet next to the words said over it; `--from/--to/--every` zooms into one play. The `watch-video` skill says how to read it. Files go to `/tmp/watch-video/`, never into the repo.

## 1.78.20 — 2026-12-18
- **Workshop: the CI failure log counts the flakes the retry hid**: an end-to-end script that fails and then passes on its second attempt inside its job (D-299) leaves a green run, so the failure log never saw it; in the week to 2026-12-18 nine such passes (`splash/sequence.mjs` five times, `duels/challenge.mjs` three, `cup/tournament.mjs:cup` once) left it at zero flakes. `failures.mjs` now reads each end-to-end run's job logs and records them as 🎲 flaky, with the signature a red run of the same miss gets; `failures.mjs retried <run>` shows them without storing.

## 1.78.19 — 2026-12-17
- **The home page on a weak signal**: a stylesheet cut on the way (a slow but live connection) is now tried again, and if the games' rows still cannot get their look, the home page shows its list instead of the games as bare buttons in a column.

## 1.78.18 — 2026-12-17
- **Retention ledger**: week of 2026-12-06 read, next-day return 54.2% (51 players), within noise; no proposal.

## 1.78.17 — 2026-12-16
- **Labs: «📝 Nota de prueba» in the «T» tab** (lab flag `tester-note`): a tester takes a picture of the screen as it is, even mid-game, marks the area meant with a drag, writes one line and sends it with the page's state; a session reads it with `tools/agents/tester-notes.mjs`, fixes it and marks it done. Players see nothing.
- **Tests**: a `.gitignore` change no longer runs every end-to-end script.
- **Tests**: the test browser draws WebGL on GitHub's runner again (`--enable-unsafe-swiftshader`), so the welcome's 3D dice rolls there; without WebGL the welcome's check now says so by name.

## 1.78.16 — 2026-12-16
- **La Copa's "Day-by-day positions" chart uses its whole width**: the day axis runs to the last day seen,
  not to the cup's last, so on day 6 of 14 the lines fill the chart instead of a third of it (#2354 only
  thinned the labels: this part was left out of its push).
- **push-guard says what a blocked command left undone**: when it stops a push chained after a `git commit`
  (or before a `gh pr create`), it lists those parts as not run, so a session does not push without its commit.

## 1.78.15 — 2026-12-16
- **La Copa's "Day-by-day positions" chart reads on a long cup**: with 14 days the day labels no longer
  pile on each other; when they do not all fit, the axis names every other day, always the first and the
  last (D1 D3 … D11 D14). A 7-day cup keeps every label. New demo scene `&demo=long` (14 days, seven players).

## 1.78.14 — 2026-12-16
- **The making-of page's numbers in three groups**: players, games finished and how it's built, each with its own title and colour, so numbers of a different kind no longer mix.

## 1.78.13 — 2026-12-16
- **The making-of page counts every player since the start**: its Traction section now shows the different players since counting began, and the build numbers from the opening screen joined the same section, so all the numbers live in one place.

## 1.78.12 — 2026-12-15
- **Offline, every game opens in Candlelight from its first frame**, also on a phone with Wi-Fi on and no route (it says it is online): before, each game or page opened in its normal colours and turned Candlelight a second later. The page now remembers for two minutes that the last one saw the phone offline (`offline-seen`, `connection.js`), each page's first inline script reads it, and one good probe brings the normal palette back at once. `connection.test.mjs` and `offline-first-paint.test.mjs` keep it.

## 1.78.11 — 2026-12-15
- **🥷 Shinobi: the secret ninja leap, in the lab** (flag `shinobi-skip`): a stick that passes the next pillar and lands on the one after it no longer falls; the ninja runs over both, «¡Salto ninja!» bursts in cyan and violet, and it scores the two bridges plus a single +1 (never a flag's bonus; it ends a flag streak). With it on, only the target pillar shows its flag. Not in the rules: it is a secret. Off, nothing changes.

## 1.78.10 — 2026-12-15
- **Derrape: the leader now races the medals.** If you are first on the circuit's ranking, you race the ghosts of the medals faster than your record («🥇 Oro», «🏆 As»…). Once you beat the Ace too, you race three drivers close to the Ace's time.

## 1.78.9 — 2026-12-15
- **🔥 Popular, this week**: the home page's order and its three 🔥 Popular games follow the games finished in the last four weeks.

## 1.78.8 — 2026-12-14
- **La Copa: winning Croc! no longer asks for the PIN in a loop.** A frog that reached the pond sent a tiebreak of a billion, the rules only take up to 1000 and refused the result, and the phone read that as a lost seat: PIN, board, «Seguir jugando», PIN again. A win now scores 1000 less its seconds (always above any crash), and every day's result is brought inside the rules before it is sent (`withinRules` in `cup/engine.js`, its limits checked against `database.rules.json` by `engine.test.mjs`); the local store refuses one outside them, so a game that breaks them fails its tests instead of a player's day. A result already saved on a phone goes through as it is.

## 1.78.7 — 2026-12-14
- **Fotón:** the prism's tips say where the light leaves it, so what it does reads before it is tried (a player could not tell from the diamond alone). While the lantern waits the tips light softly two by two, the pairs the light leaves by together; they rest while the light runs, and the two it leaves by flare as it goes. The owner picked this subtle look among four and sent it to every player without the lab; it replaces the lab prototype of PR 2338.

## 1.78.6 — 2026-12-14
- **Processes round 2026-12-14**: the end-to-end scripts now see Fotón's cost pop-ups as players do, since they are on for all; 2 entries collected; end-to-end durations remeasured.

## 1.78.5 — 2026-12-13
- **Processes round 2026-12-13**: the end-to-end scripts now see Fotón and the home icons that turn to real gameplay as players do, since both are on for all; 17 entries collected; end-to-end durations remeasured, and the group target raised to 540 s because the fresh measure filled the 18 runners.

## 1.78.4 — 2026-12-13
- Usability round 2026-12-13: marketing assets reviewed (all up to date except the Sudoku "coming soon" card, still behind); nothing a player sees changes.

## 1.78.3 — 2026-12-12
- **Derrape: on the last day before a new circuit, the countdown shows hours.** The cover's pill says «Nuevo circuito en 12 horas» instead of «mañana», counting down while you look, and so does the championship's next round.

## 1.78.2 — 2026-12-12
- **Fotón's icon on the home page shows a win.** When its icon turns over, the last mirrors go in, the beam is fired and lights every star, and the stage clears, the camera pulling out from the lantern as the light climbs. It used to show a take that stopped before the beam reached the stars.

## 1.78.1 — 2026-12-12
- **💫 Fotón: a hint or a skip never ends the game.** With no more time left than it costs (0:20 a hint, 0:30 a skip), it is refused with «Te falta tiempo para la pista (0:20).» or «Te falta tiempo para saltar (0:30).», and the clock runs on.

## 1.78.0 — 2026-12-12
- **The home page's icons come alive.** Three seconds after the home page opens, and every few seconds after, one game in sight turns its icon over: a clip of the game really being played tunes in through old-TV static, with a camera of its own (Derrape's jeep drifting as it pulls out, the train crossing Tren en Vilo, the hanged figure drawn stroke by stroke, Dudo's dice tumbling), and turns back. The game's name never moves. One at a time, only icons fully on screen; it waits for a scheduled splash to close, and stays off in offline mode, when saving data or with reduced motion. Flag `home-icon-flip`; every shot side by side in `/labs/icon-flip/`. New takes: `battleship-hit`, `hangman-draw-es`, `timeline-drag-es` (`group-clips.mjs`) and `liars-dice-smooth` (`liars-dice-smooth.mjs`, filmed on the game's own clock).

## 1.77.4 — 2026-12-12
- **💫 Fotón: after ⏭️ Saltar the board says it is another one**: the big announcement reads the level and «Otro tablero» under it, and the help line «Otro tablero, la misma etapa (−0:30).» (it said «Etapa saltada» while the number stayed, which read as a mistake: the stage keeps its number because it is the score).
- **Lab, 💫 Fotón (photon-cost-pop): a cost never leaves the board**: from the top row it rises less, so it no longer passes over the stage's name, and a skip's «−0:30» rises from the bottom row, under the new board's announcement.

## 1.77.3 — 2026-12-12
- **💫 Fotón: «Siguiente etapa ›» shows without scrolling on a short phone** (620 px tall or less): the summary of a lit stage is compact there (at 320 × 568 the button sat below the fold).
- **Lab, 💫 Fotón: each cost pops out where it was paid**, as Mario's 1-UP: «−0:20» from the hint's cell, «−0:10» from the star a failed Encender left dark, «−0:30» from the board on a skip (flag `photon-cost-pop`).
  It springs up off its cell, so the hint's mirror stays in sight, and holds a moment to be read.

## 1.77.2 — 2026-12-12
- **launch-check.mjs --live also checks a launch splash that is a game's own sequence** (`launches`, Fotón's photon-ya): it looked only for campaigns listing the game as an item, so Fotón's launch was checked without its splash.

## 1.77.1 — 2026-12-12
- **Derrape: on Isla Mercenario, Mount Rainier now stands where it does from the real Mercer Island.** It rises to the south-south-east instead of the south-west, so you see it ahead as you race south along the west shore.

## 1.77.0 — 2026-12-12
- **💫 Fotón is out for everyone** (2026-12-12, 15:00 Pacific): the light puzzle where you drag mirrors so one beam lights every star, with no end, against a clock each stage fills. On the home page with ✨ Nuevo, in the search and in Rankings. Its launch splash, the black hole that takes the home page in and gives Fotón's board out, runs for a week and takes Derrape's place.

## 1.76.23 — 2026-12-12
- **💫 Fotón leaves the lab, ready to launch by its flag (D-517's way), not launched.** It moves from `/labs/photon/` to `/photon/` (the old path is a bridge) and joins the catalogue hidden until flags/photon is on: then the home page, the search and Rankings (its table `photon`), with ✨ Nuevo; not La Copa or Uno al día. Its launch splash `photon-ya` is ready and off: the game's own sequence (`look: 'sequence'`, new: the black hole takes the home page in and gives the board out), meant to run for a week from the launch, checked by `tools/e2e/splash/sequence.mjs`. The first-visit welcome gets a take of real play of it. The lab's scores were wiped so Rankings starts empty.
- **💫 Fotón: the result's «Así se iluminaba la etapa n» board no longer comes out blank** on a 390 px phone (its canvas made its box a little taller every frame); a check in its play script keeps it.

## 1.76.22 — 2026-12-12
- **Derrape: on Isla Mercenario the highway now runs below the circuit.** Along the north face it runs in a sunken trench just beside the road, three lanes each way with cars, vans and trucks going east and west, a level below you. The circuit crosses over it at the north-east and north-west corners, and past them the highway comes up and floats on the lake. The old viaduct over the circuit is gone.

## 1.76.21 — 2026-12-12
- **Panel: «👋 How new players use it»**, under the welcome's card in 📣 Campaigns (D-645): where new players leave the welcome, whether they choose by a card or 🎲, how many cards they look at, which rows and games they pick, whether they come back the next day, and what the numbers suggest trying once there are 30 or more of them. The WBR adds two rows: new players welcomed and games finished from the welcome. The welcome's time on its introduction now counts too, and the 📣 Splash screens tab names it.

## 1.76.20 — 2026-12-12
- **Derrape: Mercer Island is now Isla Mercenario, and looks more like the real island.** Mount Rainier stands alone to the south-west, broad and white with glaciers (pink at sunset), with no other mountains beside it; a four-lane highway crosses the island's north end high over the circuit, never touching it, then comes down to float on the lake both ways, with cars, vans and trucks going east and west; and north of the island, across the water, there is a shore of land with its firs.

## 1.76.19 — 2026-12-12
- **live-look.mjs `--within <seconds>`**: how long `--until` may take (20 s by default). Fotón's launch splash reaches its last screen after ~25 s, so a live check of its points was cut short and said «not seen» though the change was live.

## 1.76.18 — 2026-12-12
- **Lab, 💫 Fotón's launch splash: its points read bigger** (the tagline's size, in full white, instead of a smaller grey), and the first says «Cada etapa completada suma tiempo al reloj» (Each stage you complete…, Cada etapa completada…).

## 1.76.17 — 2026-12-12
- **Lab, 💫 Fotón's launch splash: its three points say what the game is today**: each stage lit adds time to the clock, every board has one answer, and the day's boards are the same for everyone. Gone: «five new stages every day» (the game has no end since 2026-12-10) and «place the mirrors, bounce the light», which repeated the tagline above it. Each fits one line at 360 and 390 px in es, en and pt.

## 1.76.16 — 2026-12-12
- **Processes round 2026-12-12**: the end-to-end scripts now see the first-visit welcome on, as players do since the owner put it on for all; 12 entries collected; end-to-end durations remeasured.

## 1.76.15 — 2026-12-11
- **The end-to-end tests see the flags players see**: a flag the owner turns on for all can no longer stay held off in `tools/e2e/flags-held.json`, where every script tested a site no player sees (the cause of the squeezed Uno al día ticket on the solo results, PR 2315). The 16 held off from before are listed in `docs/flags-held-debt.json`, which only shrinks.

## 1.76.14 — 2026-12-11
- **Solo results of Línea Relámpago, Toque y Fama and Ahorcado: Uno al día's ticket is full width again**, under «Cambiar modo» and «Volver al menú». The ticket sat inside the exits' half of that row, squeezed to a narrow column, and stretched «Cambiar modo» into a tall oval. `solo-result-compact.mjs` now plays those results with both flags on, as production has them.

## 1.76.13 — 2026-12-11
- **Tools**: `live-look.mjs --text "<words>"` waits for the words that show a change on the live page (`--until` stays the JavaScript way); its header says how to see the owner's signed-in panel with seeded data.

## 1.76.12 — 2026-12-11
- **Fotón (lab): room round the title on the cover.** The title sits a little further from the board above it and the tagline below it; on a short phone the room stays with Empezar.

## 1.76.11 — 2026-12-11
- **Panel**: 🕑 Timeline opens with a 👥 active users card for the selected range (unique browsers, the same count as 🌎 Users), with its change against the previous range; tapping it opens Users.

## 1.76.10 — 2026-12-11
- **Every new game joins the first-visit welcome** (D-644): it shows up under the filter of its home page row by itself, and a test stops a game that leaves the lab without its clip of real play; the launch checklist and `launch-check.mjs` say so.
- **Panel: the first-visit welcome is an always-on campaign in 📣 Campaigns**, with its state (its flag), «Permanent», who sees it (only new players, on their first visit to the home page) and its place before any campaign; its numbers (reach, taps, closes, games started and finished) sit in «How they did» with the others, and the timeline names it. Counted only on a newcomer's real welcome.

## 1.76.9 — 2026-12-11
- **Lab: the first-visit welcome on the home page, behind the flag `welcome`.** A phone that has never been here gets «Bienvenido a Juegos de Salón» (what the site is, then the games as a row of clips to swipe, the kinds to narrow it and the dice) in place of a campaign's splash, once; `/?welcome` shows it on demand. Off for players until the owner turns it on in `/labs/`.
- **A first visit no longer misses the games launched by a flag**: when the phone's first flags arrived before the home page compared them, the list stayed without those games until the next visit.
- **Lab: the welcome's filters are the home page's rows** (Populares, Nuevos, Solo o con amigos, Destreza, Lógica, Cultura), with the same names and games (D-643), and every game plays a clip of real play from the middle of a game in it (twenty new takes; none shows a game's end).
- **Lab: «Bienvenido a Juegos de Salón»**, and its four points drawn anew, in looks to compare side by side at `/labs/welcome/points/`; the welcome shows «Más de 25 juegos» in tornasol over three small tiles (C3, the owner's choice); `?points=<look>` shows one in the welcome.
- **Lab: the welcome's filters are all in sight**, on two or three lines, instead of a row that slides; on a short phone the card's clip gets wider than tall to make room.
- **A stylesheet a page adds as it runs now carries the release in its address** (`loadCss`): after a release, a browser or the CDN could keep serving the old one for up to ten minutes.
- **Lab: the welcome comes on the phone's first visit to the home page**, even when it first played a game from a shared link.

## 1.76.8 — 2026-12-11
- **Lab: the welcome's carousel now guides** (`/labs/welcome/?variant=carousel`). It opens on «Bienvenidos a Juegos de Salón» with what the site is in four points; then the row shows every game (those without a clip show their icon), the kinds of game narrow it, and «Juego al azar» throws the home page's dice among the games of the kind chosen. No player sees it.

## 1.76.7 — 2026-12-11
- **Lab: a second variant of the first-visit welcome**, a carousel to browse by eye, at `/labs/welcome/?variant=carousel`. Each card is a game seen in play (the clip its launch already had), with its name, its line and Play; only the card in the middle plays. The lab bar switches between the dice and the carousel. No player sees it.

## 1.76.6 — 2026-12-11
- **Lab: a prototype of the first-visit welcome** at `/labs/welcome/`. Over the home page, a window says what the site is, asks who plays and what kind of game, and the dice lands on one game with Play; «Otra opción» rolls another. Not wired to the home page: no player sees it.

## 1.76.5 — 2026-12-11
- **Merge queue doctor**: a PR is called stuck only when nothing moved on it for over 4 hours (auto-merge turned on, or a check starting or ending on its head), no longer 4 hours after auto-merge was turned on. A PR that was red for hours and just got its fix pushed raised "Merge queue needs a look" five minutes after the push, with its checks running (#2305).

## 1.76.4 — 2026-12-11
- Processes round 2026-12-11: changelog collected, end-to-end flags snapshot (drift-championship, solo-result-compact, sudoku-small-phone now on for all) and test durations refreshed.
- End-to-end smoke: Fotón's launch prototype no longer stays blank when its home page loads from the cache before the page's script runs, and smoke gives a page that draws late a few seconds before calling it blank.

## 1.76.3 — 2026-12-10
- **Derrape**: a new car design, **La Franja**, for every driver who reaches the «As» level on any course: white with the royal-blue band and its light-blue edges, and the crest on the roof. It unlocks on its own on the cover («🏆 ¡Llegaste al nivel As! …») and is never put on the car: the driver picks it. Pancho, the first to beat an ace, already has it.
- **Derrape**: a prize just won (La Franja or a week's design) is now announced in the bubble over «Tu auto», seen without scrolling, with the car turning in the new design; before, the message sat under the designs, far below the fold.

## 1.76.2 — 2026-12-10
- **Derrape's championship: a harder ace from round 2.** The ace is now 3 % under gold on every course (about 3 s), a level a very good driver can still reach. It used to be the fastest simulated driver's race, which on three courses was slower than gold. Round 1 keeps its ace, so the levels reached there stay.
- The ace's line now reads «Nivel As: más rápido que el tiempo secreto del juego» (was «… que el mejor piloto del juego», no longer true).

## 1.76.1 — 2026-12-10
- **Fotón (lab): Maestro and Leyenda.** Above Experto, two new difficulties for those who get far: Maestro (stages 7 and 8, six mirrors with the prism and the portals) and Leyenda (stage 9 on, six mirrors and two prisms), with 60 new boards.

## 1.76.0 — 2026-12-10
- **Fotón (lab): how far can you go?** A game no longer has five stages: you start with 2:30 on the clock, every stage you light gives you time back (+1:00 on the first try, +0:45 after), and the stages keep coming, harder up to Experto. A miss costs 10 s, a hint 20 s, and ⏭️ Saltar trades a stage for another as hard for 30 s. Your score is the stages lit.

## 1.75.14 — 2026-12-10
- **Derrape's championship: your season heads «Temporada».** Your points, place and rounds raced now sit on top of the season's table, where they belong, instead of at the top of «Circuitos».

## 1.75.13 — 2026-12-10
- **Derrape (testers): another circuit is tried only inside a race.** The 🔧 panel's circuit no longer changes the cover or what «Empezar» races: back on the cover, or on a reload, everything is the week's course again.

## 1.75.12 — 2026-12-10
- **Derrape's championship: this week's course reads «Por los puntos»** (was «Da puntos»), in English «For the points» and in Portuguese «Pelos pontos».

## 1.75.11 — 2026-12-10
- **Derrape: a time-check gate stays standing once you drive under it.** It used to vanish the moment the car reached it, which looked fake; now every gate stays on the course, the next one yellow and the others white.

## 1.75.10 — 2026-12-10
- **Derrape's championship: «Progreso» and «Circuitos» are one tab.** The ranking has three tabs (Semana, Temporada, Circuitos). «Circuitos» opens with the player's season (points, place, rounds raced), then the next course with «Quedan X días», then this week's and the earlier ones, newest first: each with the player's place, time, points and level, the course's record, and the button to race it for the record. The player's best of all time shows only when it is not the round's time.

## 1.75.9 — 2026-12-10
- **Derrape**: «Nuevo circuito en X días» sits on the top-right edge of the week's card, like a stamp, so the course's name stays right under the kicker.

## 1.75.8 — 2026-12-10
- **Workshop:** Derrape's end-to-end script waits for the rivals before it starts the ghost race, and gives three seconds of racing up to 20 s on a slow runner. It went red three times on 2026-12-09 when the tap came first and the record raced alone. Same checks, same counts.

## 1.75.7 — 2026-12-10
- **Derrape (lab, drift-championship)**: a tap on a driver's name in «Semana» and «Temporada» opens their profile, as in every ranking; «Progreso» is the player's own.

## 1.75.6 — 2026-12-10
- **Derrape (lab): the level shows how far the next one is.** In the lab's championship, a time's level is now the stretch to the next level: your car on a line between the level you hold and the next, with what is left over it (under a second, in hundredths). The ace stays a secret until gold.

## 1.75.5 — 2026-12-10
- **Derrape (lab): the championship's level reads as a bar, and your row shows whom to pass.** In the lab's championship, a time's level is a thin bar of three steps (the fourth, the ace, only shows once gold is reached) instead of four pills that looked like buttons; and below the tenth place the ranking shows the driver just above you, with your gap to them.

## 1.75.4 — 2026-12-10
- **Documentation caught up:** the Actions policy tool is listed in the agents guide and the cover anatomy canon records the one-icon rule. Nothing changes for players.

## 1.75.3 — 2026-12-10
- **Processes round 2026-12-10:** the documentation round can no longer close without naming the doc it compared each code PR with (`document.mjs record --compared`), Fotón's launch splash prototype is described in its doc, and the 24 changelog entries, the end-to-end durations and the flags snapshot (Cover anatomy on for everyone) are up to date. Nothing changes for players.

## 1.75.2 — 2026-12-10
- Docs: the e2e README says a live check keeps production's Realtime Database (`liveSite()` in `db.mjs`), so it reads the real boards. Carried over from the stranded branch `docs-2026-12-06`.

## 1.75.1 — 2026-12-10
- **Retention ledger**: week of 2026-11-29 recorded, next-day return 45.5% (51 players), within noise (band 57.9% ± 8.3); no proposal.

## 1.75.0 — 2026-12-09
- **Derrape (lab): the championship.** Behind the lab flag `drift-championship`, the cover's ranking becomes a season: each course is a round, each place gives points (25, 18, 15…), with the tabs Semana, Temporada, Progreso and Circuitos, a level for each time instead of the fastest driver's time, the earlier courses open to race for their record, and «Tu auto» in two columns. Nothing changes for players until it is turned on.

## 1.74.40 — 2026-12-09
- **One icon beside a cover's title, never two:** eight covers (Babel, Pintaminas, Shinobi, Aletazo, Croc, El Caso, Memorice, ¡Al toque!) showed the game's icon twice since 2026-12-09, their own and one the shared cover added; on a title painted with a gradient the added one looked like a flat silhouette. The shared cover now recognises the title's own icon and never puts one inside the title's text, and the anatomy measure (C-22) fails a cover with two icons on the title's line.

## 1.74.39 — 2026-12-09
- **Derrape (lab): Médanos del Alba is as long as Lomas Suaves, and harder.** A longer lap with a hairpin, two narrows on its straights and taller dunes: the fastest simulated driver takes about 1:34, as on Lomas Suaves (1:15 before). Its ranking starts again.

## 1.74.38 — 2026-12-09
- **Derrape (lab): the ranking stays slim when the names fit.** Each row is one line (name, car, time and gap) while every name fits whole, and the gap goes under the time only when a name would be cut.

## 1.74.37 — 2026-12-09
- **Derrape (lab): the ranking's full names on every phone.** On the cover's ranking with cars, the gap to the first now goes under the time on any phone, not only the narrowest, so names like «Pancho» or «Tomarcos» show whole beside the car.

## 1.74.36 — 2026-12-09
- **Lab, 💫 Fotón: an expanded cover, on trial.** The demo board takes all the room left above the fold (354 px wide instead of 227 on a 390×844 phone, 201 instead of 102 at 320×568), with Empezar still in the first screen in the three languages, and the demo now tells a story: the last mirror goes in the wrong way, the light misses a star, a hand turns it and the light wins. `?cover=today` shows the cover as it was. If the owner keeps it after trying it, it goes to the other games.

## 1.74.35 — 2026-12-09
- **Labs · Resultado más corto al jugar solo (flag `solo-result-compact`):** the solo results of Línea de Tiempo (Línea Relámpago), Toque y Fama and Ahorcado put «Cambiar modo» beside «Volver al menú» and the folded detail («La línea quedó así», «Ver todos los intentos») after them, so «🏅 Crear perfil y subir mi puntaje» goes above the actions with the way out still in sight, as C-22 asks. On a short phone (320×568) the trophy goes beside the title, the big buttons are one step smaller and Toque y Fama's secret number goes after the exits. Generala's offer also goes up at 320 px, where it had the room: the move is tried once more when the screen has come to rest. Measured at 390×844, 390×812 and 320×568 in Spanish, English and Portuguese (`tools/e2e/solo-result-compact.mjs`). Nothing changes for players until the flag is on for all.
- **Ahorcado, playing alone:** after «Revancha», the result showed «🏅 Crear perfil y subir mi puntaje» twice (the first game's offer stayed above the actions). `raiseSave` now clears an offer an earlier game raised on the same screen, in every game.

## 1.74.34 — 2026-12-09
- **Derrape (lab): Croc's frog stands on the ground.** On tracks that climb and drop, like Médanos del Alba, it hopped in the air at the car's height; now it stands on the road where it crosses and on the sand beside it.

## 1.74.33 — 2026-12-09
- **Lab: a prototype of 💫 Fotón's launch splash**, at `/labs/photon/launch/` (lab key only, nothing a player sees). Instead of fading to black, a neon tube frames the screen, the game's black hole takes the home page in piece by piece, and the white hole gives out Fotón's board; the lantern fires, one mirror is the wrong way, a tap (or 1.5 s) turns it, and the name, Play and Not now show. ✕ and Not now are there from the first frame, and leaving gives the page back.
  Second round (the owner): the opening takes its time, from the tube to the board given out, about 9 s instead of 5; the rest keeps its pace.
  Third round (the owner): a small earthquake before the hole opens, the page trembling under the tube and the phone's vibrator buzzing where there is one.
  Fourth round (the owner): the first line stays 1.8 s to be read while the ground keeps trembling, and only then the page whirls into the hole.
  Fifth round (the owner): leaving by ✕ or Not now is smooth from any moment: the pieces come back out of the hole together in 0.8 s, settling gently, under a layer that fades more slowly; a tremor still running settles instead of stopping dead, and a piece with its own motion (the die's bounce, the floating dots) no longer jumps.

## 1.74.32 — 2026-12-09
- **Derrape (lab): «Tu récord» on the cover is your best anywhere.** A time driven on another phone, already on the week's board, now shows on the cover instead of this phone's slower one.

## 1.74.31 — 2026-12-09
- **Sudoku (lab): small phones (flag `sudoku-small-phone`).** On a small phone (320×568) the cover's demo board, the one that fills itself, is 144 px wide instead of 66, so its numbers can be read, with «Empezar» still above the fold; where the cover carries more (Uno al día's note) the board gives up only what the button needs. On the board, the 9×9 with its number pad and its four buttons (Notas, Deshacer, Pista, Rendirse) fits without scrolling on phones up to 700 px tall: the buttons go in one row, each word under its emoji, and the board takes the height that is left. Testers only until the owner publishes it from its /labs/ card.

## 1.74.30 — 2026-12-09
- **The flag `cover-anatomy` is gone from the code**, now that it is on for everyone: the game's line under its title, its icon beside a title under an animation and «Crear perfil» above a result's actions need no switch; Tembleque's cover has the canon's order in its own markup. Its /labs/ card moves to ✨ Mejoras lanzadas. The anatomy measure no longer takes a cover's wrapper for its animation, so «the animation first» is checked in every game.

## 1.74.29 — 2026-12-09
- **Derrape (lab): a short drift raises less dust.** Before the first turbo level and at levels 1 and 2 the cloud is thinner (half, half and two thirds of what it was), so it no longer hides the car; level 3 keeps the full cloud.

## 1.74.28 — 2026-12-09
- **Fotón (lab): we travel through space.** Behind the board, the stars, the nebulae and the planet drift slowly by, the nearest stars faster, as if the board were flying through space.

## 1.74.27 — 2026-12-09
- **Fotón (lab): a hand places the mirrors on the cover.** In the board that plays itself, a 👆 drags each mirror in with it floating just above the finger, as you drag one in the game; the cell it lands on turns green, and it drops with a pop.

## 1.74.26 — 2026-12-09
- **Panel, Timeline**: each day of the key events shows its totals beside the date: games finished, campaigns seen and unique (named) players.

## 1.74.25 — 2026-12-09
- **Sudoku y Tembleque, portadas según el canon (C-22):** Sudoku's icon sits beside its title, under the board that plays itself, instead of over it; Tembleque's picture comes first, above the title, with its icon beside the name. With the flag `cover-anatomy`, which the owner published for all on 2026-12-09: every published game's cover now has the canon's anatomy, and none is left in `docs/anatomy-debt.json`. The tests see the flag on too.

## 1.74.24 — 2026-12-09
- **Fotón (lab): no record pill on the cover.** The ranking under it already shows the scores; your best still shows on the result.

## 1.74.23 — 2026-12-09
- **Labs · Every lab game's cover and result as the canon (C-22, D-640):** Gemelos, Críptico, Canica Cósmica, Fotón, Blackjack, Artefactos, Números explosivos and the lab prototypes of Memorice and Dominorama open the same way: the animation first where there is one, the icon with the title, the start, the row «📖 Instrucciones · 👤 Entrar» with the steps inside its dialog, and the game's ranking under it. Their results put «🏅 Crear perfil y subir mi puntaje» above the actions and the long detail and the ranking after the exits. Gemelos, Críptico, Canica Cósmica, Artefactos and Números explosivos keep a ranking of their own, seen only on their own pages while in the lab. No lab game is left in the anatomy's debt, none may join it, and no exception excuses a game from measuring its result.

## 1.74.22 — 2026-12-09
- **Fotón (lab): a star lights the moment the light reaches it.** The light passes behind the star and lights it at once, with no pause to charge it.

## 1.74.21 — 2026-12-09
- **Fotón (lab): the light looks like light.** A bounce no longer shows its corner past the mirror: the beam runs under the glass and stops at it. The light goes into each star and charges it, gold rising inside, before the star bursts lit and the light goes on. When the stage is lit, the beam runs into the frame and the frame takes the very same light, flowing both ways round from where it entered.

## 1.74.20 — 2026-12-09
- **Labs · Portadas y resultados según el canon (flag `cover-anatomy`):** on a game's own page, the cover says in one line what the game is, under its title, and a title under an animation carries the game's icon (Tren en Vilo, Loteo, ¿Dónde queda?). On a result played with no profile, «🏅 Crear perfil y subir mi puntaje» goes above the actions in every game, unless that would push «Volver al menú» off the screen. Testers only until the owner publishes it from its /labs/ card. The owner's four choices for C-22 are recorded in the canon.

## 1.74.19 — 2026-12-09
- **Fotón (lab): 🧹 Borrar todo.** One tap sends every mirror on the board back to the tray, and one ↶ Deshacer brings them all back. It sits beside ▶ Encender, so the board keeps its size.

## 1.74.18 — 2026-12-09
- **The owner's Yes on a 🔴 PR merges it again** ([#2229](https://github.com/ellokojavi/juegos-de-salon/issues/2229)). Since 2026-12-02 GitHub blocks `pull_request_target` on public repositories with no Actions policy, so Approve, Lane box and Rules comment never started. A repository Actions policy now allows every event our workflows use. It is kept in `tools/agents/actions-policy.json` and applied with `actions-policy.mjs apply`; `actions-policy.test.mjs` fails when a workflow uses an event the policy lacks. `processes.mjs check` now lists runs that fail to start (`startup_failure`, which has no log).

## 1.74.17 — 2026-12-09
- **One anatomy for every cover and every result (C-22, D-639):** a new canon says the blocks of a game's cover (animation, icon and title, tagline, one start button, «📖 Instrucciones · 👤 Entrar», ranking, footer) and of its result (hero, save, actions, exits, detail, ranking, feedback), in one order. It is measured on the page as it renders (`tools/e2e/anatomy.mjs`): every game's cover in `landing-fold.mjs`, a lab game's result in its own play script. A new lab game is born with it: the generator's cover now folds its steps and carries its ranking and sign-in, and its result offers to save above the actions. What older games still break is listed in `docs/anatomy-debt.json`, which only shrinks. Nothing changes for players.

## 1.74.16 — 2026-12-08
- **Derrape's tagline** (the owner, 2026-12-08): «Derrapa en cada curva para ganar velocidad. Compite contra ti mismo y los mejores del circuito.» on its cover, the home page, search and its share card (es/en/pt). The owner's third sentence, «Una pista nueva cada semana», was left out with their Yes: it put the tagline over the 120 characters of a share line and «Empezar» below the fold on a 320×568 phone, and the week's card right under the title already says it.
- **`launch({ ownSite: true })`** for the tools that never open SITE (`og.mjs`, `icons.mjs`, `weekly.mjs`): `og.mjs images` stopped on the same-tree check of an 8765 it never uses; `same-tree.test.mjs` now fails on a new one.

## 1.74.15 — 2026-12-08
- **Owner tools: live-look no longer waits in silence on a page without the release mark** (a bridge that only
  redirects): it reads the home page's mark, published with it, and says once what it is waiting for.

## 1.74.14 — 2026-12-08
- **Espejos (lab) is now Fotón 💫** (Photon, Fóton): one short word for the light that travels, and the
  tagline says the mirrors. It moved to `/labs/photon/`, the old address still opens it, and the best and
  the game in progress kept on each phone come along.

## 1.74.13 — 2026-12-08
- **Espejos (lab): the instructions show themselves.** Each of the three steps has a small animated picture
  drawn like the real board: the light bouncing off a mirror to a star, a mirror dragged in, turned and taken
  off, and the five stages lit against the clock.

## 1.74.12 — 2026-12-08
- **Espejos (lab) has its ranking.** The cover now follows the canon: Jugar, then «Instrucciones» and «Entrar»,
  then «Ranking de Espejos» (week, all time, friends). Every finished game can count: signed in, it is
  recorded; if not, the result offers to create a profile and upload the score. The result keeps C-19's order.

## 1.74.11 — 2026-12-08
- **Espejos (lab): a stage lit lights the whole frame.** When the light leaves the board with every star lit,
  the neon frame takes the beam's gold, running both ways round from where the light touched it, and keeps
  glowing while the summary shows.

## 1.74.10 — 2026-12-08
- **Espejos (lab): the asteroids are faceted rocks with craters.** Each one tumbles slowly in 3D, each flat
  face lit by where it looks, with craters that turn along with it. Its shadow now has the rock's own shape.
  This replaces the smooth rocks, which looked like potatoes.

## 1.74.9 — 2026-12-08
- **The «T» tester tab: a ✅ after the version when it is the latest**, instead of the line «Es la última versión» (its words stay for screen readers). Testers only.

## 1.74.8 — 2026-12-08
- **The «T» tester tab: one «🔄 Cargar la última versión» and what the version is**: the notice «🆕 Hay una versión nueva» and its separate button become one button that loads the newer version (yellow when one is known to be live); under «Versión X», a small line with the PR that made it (`#N` and its title). `set-version.py` stamps it at publish time as `<meta name="release-what">`, read from the merge commit; `pageWhat()` in `fresh-version.js` reads it. Testers only.

## 1.74.7 — 2026-12-08
- **Espejos (lab): the asteroids tumble in 3D.** Each is its own lumpy rock turning on its own tilted
  axis: its outline changes as it turns, its craters cross its face and slip behind it, and the light
  stays on the same side. Under reduced motion they hold still.

## 1.74.6 — 2026-12-08
- **Espejos (lab): stages 2 and 3 climb harder, and the holes show the way themselves.** Stage 2 asks four
  mirrors and stage 3 five, close to stage 4's challenge. The black hole now swallows the light and the
  white one throws it out, each by its own motion; between them only a faint dotted line, along which the
  light crosses under the board before it emerges. The arrow between them is gone.

## 1.74.5 — 2026-12-08
- **Espejos (lab): stage 4 is a big challenge too.** It asks five mirrors with the prism (was four), and
  stage 5 keeps the hardest of more boards so it stays the top; stages 1 to 3 still climb gently.

## 1.74.4 — 2026-12-08
- **Espejos (lab): the portals say which way the light goes.** They now go one way: the light goes into
  the black hole and comes out of the white one, which throws its light outwards; a thread of dots with
  an arrow joins them. The help line says it: «Entra al hoyo negro, sale por el blanco.»

## 1.74.3 — 2026-12-08
- **Espejos (lab) is much harder**: every stage asks one mirror more (two to five), shows fewer stars and
  never one straight out of the lantern, and keeps only the hardest of 25 boards drawn per level: about ten
  times more dead ends that look like the answer until the last mirror. Each level still has exactly one answer.

## 1.74.2 — 2026-12-08
- **Lab, 🪞 Espejos:** the mirrors are placed by dragging, as Artefactos' parts: from the tray onto the board over a green or red cell, lifted above the finger, a tap turns one, a drag moves it and dragging it off the board (its frame turns red) sends it back to the tray.

## 1.74.1 — 2026-12-08
- **Workshop:** a new game's line in `tools/e2e/paths.mjs` runs that game's end-to-end scripts and its cover's check, not every script of the site (Espejos, a lab game, ran 239 jobs for it; replayed with the rule, 53). `live-look.mjs` says so when `--until` is given a text instead of a page expression.

## 1.74.0 — 2026-12-08
- **Lab, a new game: 🪞 Espejos** (Mirrors, Espelhos). A lantern fires a beam of light; place the mirrors, tap Encender and watch it bounce through every star. Five stages against a 6-minute clock, from one mirror to four with a prism and portals; every stage has exactly one answer (60 generated levels, `tools/generators/mirrors-levels.mjs`). Drawn on the canvas in the site's neon with Canica Cósmica's depth. It came out of a study of Qom Box the owner asked for (`docs/games/mirrors.md`). Only in /labs/.

## 1.73.12 — 2026-12-08
- **Derrape**: the cloud of a drift, smoke on tarmac or dust on dirt, is a little see-through (80 % of its old opacity), so the car and the road show through it while it still veils the view ahead.

## 1.73.11 — 2026-12-08
- **Derrape: a shorter, thinner turbo bar.** It measures 30 % of the screen's width (it was 46 %) and 11 px thick instead of 14, so it covers less of the road; the 🔧 tester panel now has its thickness beside its length.

## 1.73.10 — 2026-12-08
- **Derrape: the laps of closed weeks are cleaned up every Monday.** Each closed week keeps its champion's lap, the one that gives its prize; everyone's best lap stays on the board of all time (internal).

## 1.73.9 — 2026-12-08
- **Derrape: each lap weighs about five times less.** A rival's lap and your own record are kept in a short text instead of a list of numbers (about 5 KB instead of 29 KB), with the very same positions: the laps already on the board keep working.

## 1.73.8 — 2026-12-08
- **🔥 Popular, this week**: the home page's order and its three 🔥 Popular games follow the games finished in the last four weeks.

## 1.73.7 — 2026-12-08
- **Derrape: a repeat visit downloads no rival lap.** Two laps read at once on the cover no longer overwrite each other in the phone's copy, so neither is downloaded again.

## 1.73.6 — 2026-12-08
- **Workshop:** the push guard stops a push with a file whose name gives a Cryptic clue's answer away (a changelog entry named after its branch turned `tests` red on two PRs), and the worktree cleanup stops the local servers of removed worktrees, which held the usability round's port.

## 1.73.5 — 2026-12-08
- **Derrape, in English:** the livery hint says "Customise", the same British spelling as "Colour" right below it and the rest of the app.

## 1.73.4 — 2026-12-08
- **Derrape: rivals load faster and nobody is left out.** A rival's lap is downloaded once and kept on the phone, so opening Derrape again no longer downloads about 200 KB of laps; honest laps with a phone's late frame (Tomas and Sebastian) are no longer taken for a cheat and race as rivals again; and a slow race of over about three minutes now reaches the ranking.

## 1.73.3 — 2026-12-08
- **Ronda de procesos en la nube:** `processes.mjs check` vuelve a correr en las sesiones en la nube, que rechazan la API GraphQL de GitHub desde el 7 de diciembre; lee PR, issues y corridas por la API REST cuando hace falta (`tools/agents/gh-json.mjs`, con su test).

## 1.73.2 — 2026-12-07
- **Weekly popularity PR shows the week's numbers**: its description now holds a table with each game's place and games finished this week beside last week's, and how it moved (internal).

## 1.73.1 — 2026-12-07
- **Derrape: the turbo bar grows with the screen.** Its length is now 46 % of the screen's width (190 px on a Pixel 9 Pro, at least 120 px on the narrowest phones) instead of a fixed 230 px; the 🔧 panel's «Largo de la barra de turbo» is now in % of the width (the owner, 2026-12-07).

## 1.73.0 — 2026-12-07
- **Derrape: each time keeps the car it was driven in, and the ranking can show it (lab).** A time on a circuit's board now keeps its car's colour, design and number (the number for the future: the ranking does not show it yet); the privacy page says so. In the lab (`drift-board-cars`), the cover's ranking shows each time's car seen from above, left of the time; under 360 px the gap goes under the time so names keep their letters.
- **Tests:** `run-tests.mjs` also runs a test file not yet added to git (it skipped one without a word).

## 1.72.0 — 2026-12-07
- **🏅 «Crear perfil y subir mi tiempo» for every player.** A game finished with no profile shows one big cyan button (tiempo, puntaje or victoria) above the actions; a tap opens the sign-in form and the game counts. Tried in the lab and launched the same day (the owner, 2026-12-07): the code no longer asks the `save-score-button` flag, Derrape's old line «your time is not on the ranking» is gone, and its card is in La Bodega's ✨ Mejoras lanzadas.

## 1.71.1 — 2026-12-07
- **A cup no longer lands on someone else's account because the names match**: the backfill of «Tus copas» (`rankings-history.mjs`, D-220) records a cup only to the player the cup links, never to the account with the same name. A «Cris» who never played Ohana had it on his profile; it was removed from his account.

## 1.71.0 — 2026-12-07
- **In the lab, a big button to keep a game played with no profile**: «🏅 Crear perfil y subir mi tiempo» (or puntaje, or victoria) on every game's result and on Derrape's, instead of the one easy-to-miss line; a tap opens the sign-in form, and signing in from it saves that game (flag `save-score-button`).

## 1.70.0 — 2026-12-07
- **Derrape: the storm gauge for every player.** The drift charges three big tubes of electricity under the HUD, and the turbo strikes the car with a bolt and pops its name bigger; the 🔧 panel sets the bar's length. Tried in the lab and launched the same day (the owner, 2026-12-07): the code no longer asks the `drift-storm` flag, the three old pills are gone, and its card is in La Bodega's ✨ Mejoras lanzadas.

## 1.69.10 — 2026-12-07
- **The README shows Derrape**: how it plays (one thumb, drift and turbo, the week's course, rivals, upright or sideways) and a gallery of four screens; every stale gallery retaken.

## 1.69.9 — 2026-12-07
- Internal: against the live site the test browser (and `live-look.mjs`) reads production's flags, not the tests' held states, so a live check sees what players and testers see.

## 1.69.8 — 2026-12-07
- **The making-of page shows Drift in play**: "See it played" gets a fifth clip, Derrape filmed sideways (844×390, the way a new phone plays it), recorded by `tools/generators/making-of-clips.mjs drift` with the autopilot on the week's course.

## 1.69.7 — 2026-12-07
- Derrape (lab, `drift-storm`): the drift's charge as three big tubes of live current under the HUD, a bolt on the car at each level and each turbo, the turbo's name bigger and crackling; its length in the 🔧 panel.

## 1.69.6 — 2026-12-07
- Internal: the PR waiter wakes a PR on which GitHub started no check (it updates its branch after 10 minutes) and says `no checks` instead of waiting two hours in silence.

## 1.69.5 — 2026-12-07
- **📅 Uno al día: el aviso de despedida ya no se repite.** Desde el 7 de diciembre a las 16:00 UTC, un jugador recibía «Tu mejor racha fue de 2 días…» cada 5 minutos: la vuelta de avisos borraba y anotaba en el mismo lugar a la vez, Firebase rechazaba todo y nada quedaba registrado, ni el envío ni la vuelta (por eso el panel mostraba el heartbeat atrasado). Ahora nunca escribe una ruta junto con su ruta padre, y un test lo cuida.

## 1.69.4 — 2026-12-07
- **🛞 Derrape: el ranking de la semana vuelve a ser solo de la semana.** Cuatro tiempos del sábado habían quedado copiados en la semana que empezó el domingo, y el ranking semanal se veía igual al global. Se sacaron (siguen en el global, con respaldo), y un chequeo cada hora abre un aviso si vuelve a pasar.

## 1.69.3 — 2026-12-06
- **Derrape (lab): opening «Tu auto» brings it on screen.** The page scrolls by itself, quick, speeding up and slowing down, just enough to show the whole car panel (from its top when it is taller than the screen); a finger stops it.

## 1.69.2 — 2026-12-06
- **Derrape (lab): a guest every race.** Aletazo's bird or Croc's frog now shows in every race, and both in half of them; still once each at most.

## 1.69.1 — 2026-12-06
- **A renamed player's name reaches Derrape's board.** Renaming a player (by hand or the hourly self-rename) now also updates their rows in Derrape's best laps, which kept the old name ("Pancho 🏆"); a test makes any new table that copies names join the rename.

## 1.69.0 — 2026-12-06
- **📅 Al terminar un juego suelto, un boleto del Uno al día** te invita al de hoy si todavía no lo juegas: la tarjeta del Uno al día en chico (su rosado‑morado, el mes y «▶ Jugar hoy»), con una frase según tu puesto del mes: el #1 a defender, o cuántos puntos te faltan para pasar al de arriba. Reemplaza la línea cian que se probaba en Labs (flag `solo-result-today-card`, #1597), y sale para todos.

## 1.68.0 — 2026-12-06
- **Derrape (lab): guests on the road.** Once a race at most, at a random spot with an open view, Aletazo's bird hops across far ahead and flies on, and Croc's frog hops across in the distance and sits by the road; either, both or neither, never twice, and each leaves only once out of sight. On every track, in the 3D view.

## 1.67.15 — 2026-12-06
- **🛞 Derrape's launch no longer flashes its texts over the home page as it opens**: the sequence waits for its stylesheet before drawing anything; the e2e checks it.

## 1.67.14 — 2026-12-06
- **Panel: an archived campaign's preview shows in any browser.** The preview and the Live Preview of an archived campaign were empty in a browser without a lab key; an archived campaign was already shown to players, so it now previews without one. A campaign that was never on still needs the key.

## 1.67.13 — 2026-12-06
- **⚖️ Tembleque is called Equilíbrio in Portuguese** (it was Tremelique), as a Portuguese speaker suggested: cover, levels, search and README.

## 1.67.12 — 2026-12-06
- **Derrape (lab): the crowd fades in.** The crowd heard from the countdown on swells in over 1.2 s on a smooth curve instead of starting at full volume; the same after a pause.

## 1.67.11 — 2026-12-06
- **Derrape (lab): a hard drift's smoke clears sooner.** Each puff lived up to 2.5 s and they stack, so a cloud that covered the screen stayed until the last one died; now a puff lives 1.1 s at most, and the cloud still covers the screen, briefly.

## 1.67.10 — 2026-12-06
- Derrape: a new player starts with a car at random (colour and number) and, on that first visit only, a hint over «Tu auto»: «¡Personaliza tu auto aquí!».

## 1.67.9 — 2026-12-06
- Derrape: the small crowds by the road shout with two new recordings, each group one of them at random, from a random point.

## 1.67.8 — 2026-12-06
- **🏆 is the champion's badge only.** A player's name can no longer carry the trophy, so nobody looks like the Uno al día champion without being one.

## 1.67.7 — 2026-12-06
- Derrape (lab sound, `drift-crowd`): the crowds are heard from the countdown on, not from the go.

## 1.67.6 — 2026-12-06
- **Derrape has a new invite and link card**: «Corre contra tu mejor tiempo y amigos. Derrapa en cada curva para cargar el turbo.» Every game's invite now ends with «👉 ¿Jugamos? Es gratis, sin cuenta y directo desde el celular:».

## 1.67.5 — 2026-12-06
- Derrape: the crowds are heard only by lab testers (`drift-crowd`) while they are tried; players hear none, the groan on a hit included.

## 1.67.4 — 2026-12-06
- Derrape: the small crowds (the fans in groups at the bends) are 20 % quieter, and the cowbells of the last stretch are gone: their two notes clicked «tik tok».

## 1.67.3 — 2026-12-06
- Derrape: the crowds are heard again. The race's sound looked for them on the stage's plan instead of the built track, so the grandstands and the fans were always silent (the recorded crowds of `drift-crowd` too).

## 1.67.2 — 2026-12-06
- **What changed**, for players.

## 1.67.1 — 2026-12-06
- **End-to-end tools: a check of the live site reads the live database.** With the tests' own database running on the machine, a script pointed at juegosdesalon.cl had its Firebase requests sent to that database too, so a live board looked empty (Derrape's week board, 2026-12-06); `liveSite()` keeps production for it.

## 1.67.0 — 2026-12-05
- **Derrape (Labs, `drift-crowd`): a real crowd.** Recorded applause at each grandstand and continuous shouts from the fans by the road, louder near, higher closing in and lower leaving (Doppler), muffled far and in the ear on their side, in place of the filtered noise. Testers hear it by default; the 🔧 panel's first row goes back to the old sound. Players hear nothing new until the flag is on for all.

## 1.66.6 — 2026-12-05
- **Derrape: headlights at night.** When the course is raced at night (the player's clock, or the city), the car lights the road ahead; the ghosts stay dark.

## 1.66.5 — 2026-12-05
- **🛞 Derrape: the cover counts the days until the course really changes.** On the launch's eve it said a new circuit came in 1 day, while Lomas Suaves stays until Saturday 12.

## 1.66.4 — 2026-12-05
- **🛞 Derrape: you race the real players above you.** A check on the car's speed was too tight and threw out honest runs, so a computer took their place.

## 1.66.3 — 2026-12-05
- **🛞 Derrape: your finishes on the week's course reach Rankings again.** Since launch a clean run on the week's course stayed off the global table; now it counts, as it did in the lab.

## 1.66.2 — 2026-12-05
- **Derrape**: its launch hour recorded (2026-12-05, 16:53 Pacific), and one course a week kept.

## 1.66.1 — 2026-12-05
- **Derrape: the instructions demo shows only the thumb's dot**. The circle with its red bottom band, the old steering mark, is gone from the cover's how-to-play animation; the 👆 and its dot still show how to steer and brake.

## 1.66.0 — 2026-12-05
- **🛞 Derrape in La Copa and Uno al día**: a cup day races one course for everyone, drawn at random, on the game's own page full screen; its score is 0 to 100 against the course's medals. In Uno al día from 6 December.

## 1.65.1 — 2026-12-05
- **Derrape**: the circuit rankings and the rivals show only real players; the made-up names that filled the boards in the lab are gone.

## 1.65.0 — 2026-12-05
- **Derrape, ready to launch**: out of the lab to /drift/, hidden until its flag is on; then it shows on the home page, the search and Rankings. A game launched by a flag now also shows on the very first visit to the home page.

## 1.64.21 — 2026-12-05
- **Derrape (lab)**: a new phone plays sideways (Horizontal) by default; Vertical is still one tap away on the cover, and the choice is kept.

## 1.64.20 — 2026-12-05
- **In the lab: Derrape's launch points in a new order, lighter once all are in** (the owner, 2026-12-05). How you play comes first: «Juega con un solo dedo» (was «Juega solo con un dedo», which read as «alone» next to «Disponible solo»), then the drift, the weekly track, the rivals and where to play it. Once all five are in, their bands go from 60 % to 30 % dark, so the race shows behind them; the words keep their shadow.

## 1.64.19 — 2026-12-05
- **Derrape (lab)**: a new course every Sunday at midnight Pacific, not Monday in Chile; the first Sunday week, from 6 December, races Lomas Suaves again, a whole week for the launch.

## 1.64.18 — 2026-12-05
- **In the lab: Derrape's launch clip shot again with the softer drift smoke** (#2167, the owner 2026-12-05), on the week's circuit as it is drawn now. The night city it lands on is a real night, its sky the same colour as the stars it falls through, and the clip is lighter (2.6 MB, was 3.3). `drift-clip.mjs` takes each venue's hour (`city:3.2:clear:night`), since the game lights a venue by the clock; and with `--root` (another tree's game) its server check compares against that tree, not this worktree's (`SITE_ROOT` in `same-tree.mjs`).

## 1.64.17 — 2026-12-05
- **In the lab: Derrape's launch sequence, a fifth point and its icon lower** (the owner, 2026-12-05). «Juega solo con un dedo» joins the points (👆, in three languages). The 🛞 sits at least 64 px from the top, so a phone that draws the page under its camera hole (the owner's Pixel 9) no longer bites it. On a short screen (4-inch phones) the icon, the name and the gaps are smaller, so the five points still end above Play.

## 1.64.16 — 2026-12-05
- **Drift (lab): softer drift smoke.** The smoke and dust behind the tyres now face the camera fully, fade in a soft curve and vary in size and turn, so the trail reads as one cloud instead of cut-off slices.

## 1.64.15 — 2026-12-05
- Drift (lab): the 🔧 panel reaches its circuits when the race is sideways (the sheet was measured by the upright screen and its top was cut off), and every circuit chip shows its course's name, this week's too.

## 1.64.14 — 2026-12-05
- **Derrape (lab): no medal line under the podium.** «Medalla de plata» under a podium you had won read as a contradiction; the podium says how the race went.

## 1.64.13 — 2026-12-05
- Drift (lab): no circuit of the day; La Copa, Uno al día and Duels will race any course at random (the owner, 2026-12-05). The 28 day circuits and their 🔧 chip are gone; the 🔧 panel lists every course there is.

## 1.64.12 — 2026-12-05
- **Derrape (lab)**: stronger boost pads with their own push (faster than a drift's turbo), an exit pad after every slow bend; the circuits drawn again, longer (an average race of 1.5 to 2 minutes) with room after the slow bends for 3 to 4 pads a lap; the special stages longer to match. Boards and ghosts start over.

## 1.64.11 — 2026-12-05
- **Derrape (lab): the name on the car reads on every design.** With a design, the flag and the name on the car's side sit on a dark strip, so the white letters read on gold, rainbow or a pixel camo; the plain car is as it was.

## 1.64.10 — 2026-12-05
- **In the lab: Derrape's launch sequence moves quicker into the countdown** (the owner, 2026-12-05). «¿Estás listo?» stays 2.6 s (was 3), the words leave twice as fast and the 3 follows half a second later (was almost one): the countdown starts 1 s sooner. The fall onto the night city is unchanged.

## 1.64.9 — 2026-12-05
- **In the lab: Derrape's launch clip is lighter** (the owner, 2026-12-05). Its second part, the race behind the four points, goes from 3.1 to 2.0 MB, so the whole sequence downloads 3.4 MB instead of 4.5 MB. `drift-clip.mjs --crf2` sets the second part's quality.

## 1.64.8 — 2026-12-05
- **Derrape (lab): the result is a podium.** The first three on steps (2nd · 1st · 3rd) with the medal and the time inside each, the name over it, the rest in rows; over it, the course's shape and name.

## 1.64.7 — 2026-12-05
- **In the lab: Derrape's launch sequence, tuned** (the owner, 2026-12-05, D-637). The home page holds 2 s before going to black; a wait for the clip past 15 s says «Tu conexión está lenta. Puedes esperar o volver más tarde.»; a launch left unfinished comes back on up to 3 different days, counted once a day. `splash-launch.test.mjs` fails if a campaign whose flags are on for everyone still sends Play into `/labs/`, and `launch-check.mjs` checks a launch sequence's Play opens the game's folder.

## 1.64.6 — 2026-12-05
- **Derrape (lab): the ghosts race in their driver's design.** A run keeps the design its driver raced in (and their country, for the flag), so your record and the rivals above you race in the colour and the design they had; older runs and the virtual drivers stay plain.

## 1.64.5 — 2026-12-05
- **In the lab: Derrape's launch as a full-screen sequence** (`derrape-ya`, D-637). The home page goes to black, «Un nuevo juego de destreza ha llegado a Juegos de Salón» and «¿Estás listo?» appear while the stars come in, the countdown 3, 2, 1, «¡A jugar!» is the fall onto the race, and over it the 🛞, «Derrape», four points and Play. Its clip comes in two parts so it starts on a weak signal; while it waits there is a spinner and «Ahora no», and one that could not be shown whole comes back on the next visit (up to 3 times). Players see nothing until Derrape launches. `tools/e2e/splash/launch.mjs` plays it whole, with its clip late and failing.

## 1.64.4 — 2026-12-05
- **Derrape (lab): every time to the hundredth.** The race clock, the standings, the finish table, the result, the record, the medals and the cover ranking all read m:ss.cc, and gaps +s,cc (they mixed thousandths and tenths).

## 1.64.3 — 2026-12-05
- **Derrape (lab): a made-up time can't win the week's design.** The week's champion is now the fastest time whose run the car could really have driven (the same check the rivals pass); a time that fails it is passed over for the next. The champion is also read from the right board: it was keyed without the course's length and would have found nobody.

## 1.64.2 — 2026-12-04
- **Derrape (lab), getting ready to launch**: a clean run on the week's course also counts on a global Derrape table for Rankings (the score and the time scaled to an 80 s course, so courses of every length compare), and the privacy page has its line, both shown only once the game launches.

## 1.64.1 — 2026-12-04
- **In the lab (flag `splash-lock`): the page stays still behind a splash.** From the moment a news window is chosen until it closes, the home page behind it no longer scrolls up, down or sideways (a phone's pull-to-refresh included), takes no tap on a game or icon and keeps no focus, so nothing interrupts the window's show; only the window itself scrolls when it does not fit. Players see no change until the owner turns it on from its `/labs/` card. `tools/e2e/splash/lock.mjs` checks it with real taps.

## 1.64.0 — 2026-12-04
- **Derrape (lab): the circuit at your own hour.** The sky, the light and the far mountains follow the phone's clock: dawn, morning, midday, afternoon, sunset and night (with stars), so the same circuit looks different through the day. The look only: times compare at any hour. The 🔧 panel can pick an hour to look at.

## 1.63.3 — 2026-12-04
- **Derrape (lab): the instructions follow the brake you drive with.** With the brake past the turn (🔧 «Cómo frenas»), the cover and the race's hint say «para frenar, empújalo más allá del giro» instead of «hacia abajo».

## 1.63.2 — 2026-12-04
- **Derrape (lab): the cover's 🛞 turns on its own axle**, no longer wobbling: the turn's centre is the glyph's ink, measured on each phone, not its text box.

## 1.63.1 — 2026-12-04
- **Derrape (lab)**: the boost pads pay: a pad adds to the turbo that burns (up to 3 s) and links the streak; short pads now wait 15 m past the slowest bends, on their outside, pushing 1 s; no pad pushes into a hairpin's brake; the arch leaves the start straight for the longest other one, kept free of jumps. Boards and ghosts start over (era c, ghost v5); pars and medals raced again. New `drift-tracks.mjs --par`.

## 1.63.0 — 2026-12-04
- **Derrape (lab): your car gets a design.** Under the colour and the number, «Tu auto» now offers a design: Liso, Píxel, Degradé, Atardecer, Holográfico, Llamas and Noche estrellada, painted from the chosen colour on the 3D car and the car from above. Three more are the week's champion's prizes, one per week won and in this order: Cuadros (a chequered tail), Dorado (gold, with the stripes in the chosen colour) and Bandera (the profile's flag printed over the car). They follow the profile, so they come back on a new phone.

## 1.62.7 — 2026-12-04
- **Derrape (lab): «Nuevo circuito en X días» on the week's card**, a small pill next to «Esta semana» («mañana» on the last day).

## 1.62.6 — 2026-12-04
- **Derrape (lab): the cover's 🛞 spins now and then.** It rests, speeds up, turns fast on its axle and slows to a rest again; still for players who ask for reduced motion.

## 1.62.5 — 2026-12-04
- **Derrape (lab): the week's card on the cover.** The circuit drawn large on the left, as tall as the text; on the right «Esta semana», the course's name in the display face, whom you race and your record with its time in yellow, in one card, each line with its emoji (🏎️ whom you race, ⏱️ the record, 👻 the first run).

## 1.62.4 — 2026-12-04
- **Derrape (lab)**: the instructions on the cover and under the car at the start are two lines with the default controls; the turbo streak reads «🔥 3x» («🔥 5x!» from five on); no «⭐ Mejor vuelta» on a two-lap race; the 🔧 button sits under the minimap.

## 1.62.3 — 2026-12-04
- **Derrape (lab)**: with the 🔧 panel's brake cue on 🚫 Nada, the brake lights flare while braking: a red halo round each light and a red glow on the road behind the car, as strong as the brake.

## 1.62.2 — 2026-12-04
- **Derrape (lab)**: the 🔧 panel's «Cómo se ve el freno» offers 🚫 Nada too: no circle and no red edge, to try the brake unannounced.

## 1.62.1 — 2026-12-04
- **Owner tools**: `live-look.mjs` fails a page with console errors; the release check alone proves the code is live, so `--until` never re-fetches a file, and a visual check is kept for what the player sees (docs/MERGING.md step 6).

## 1.62.0 — 2026-12-04
- **Drift (lab): weather.** Each race rolls its weather (clear, drizzle, rain, mist or humid haze): it changes the sky, the fog, the wet road and brings rain, never the car's speed. The lab panel can pick one to look at it.

## 1.61.9 — 2026-12-04
- **Derrape (lab)**: the owner's defaults for the turning brake: extra push 140 px, red edge width 0.2, how slowly it turns red 7.

## 1.61.8 — 2026-12-04
- **Tests no longer fill the disk** (D-636): each end-to-end Chrome's profile is slimmed to its stored data when it closes (100 to 200 MB less a phone), and a nightly `clean-temp` job on the Mac mini removes the temp folders and Chrome profiles nothing wrote to for two days. On 2026-12-04 they were 77 GB and the Mac mini's disk was full.

## 1.61.7 — 2026-12-04
- **Derrape (lab)**: the pits come alive: spare wheels on a rack and in heating blankets, an engine hoist, a compressor, a fuel rig, a trolley jack, a pegboard of tools over a workbench, the engineers' desk of screens, a timing monitor, headsets on a rail, strip lights, and mechanics and engineers in headsets at work behind the crew.

## 1.61.6 — 2026-12-04
- **Derrape (lab)**: with the brake at the turn's end, a thumb held at the edge now keeps braking; a small tremble back eases it by as much instead of dropping it. The red edge starts only past full lock, so plain turning stays clear (a tester's feedback).

## 1.61.5 — 2026-12-04
- **Drift (lab): the panel asks more of the brake.** «Extra push to brake» now goes up to 160 px (was 80) and «How slowly it turns red» up to 8 (was 4).

## 1.61.4 — 2026-12-04
- **Drift (lab): one race, no choice**: every run races the player's own record, under their name and a 👻, and the two players just above them; where there are not two, computer drivers faster than the player fill in. Under the week's course one sentence says exactly who («Juegas contra ti mismo y 2 jugadores mejores: Sole y Luis.»), then the record's time.

## 1.61.3 — 2026-12-04
- **Derrape (lab)**: the red edge comes in gradually with the thumb's whole way (the turn, the push, the brake) instead of jumping to strong red, and reaches three quarters as far into the screen (28 %). Two new 🔧 panel sliders tune it: «Ancho del borde rojo» and «Cuánto tarda en enrojecer».

## 1.61.2 — 2026-12-04
- **Derrape (lab)**: a new 🔧 panel choice, «Cómo se ve el freno»: the thumb's circle (as before) or 🟥 a red edge: no mark at all, a red glow from the screen's edge on the side of the bend that grows as the thumb pushes toward the brake and turns strong red while braking (the bottom edge with the brake down).

## 1.61.1 — 2026-12-04
- **Derrape (lab)**: new defaults from the owner's testing: thumb travel 70 px, the turning brake's extra push 70 px, the thumb's mark at 30 % opacity. A phone that saved the panel before gets them (view v9).

## 1.61.0 — 2026-12-04
- **Derrape (lab): Mercer Island is an island.** Driven anticlockwise, with the lake along the car's right the whole lap, the look of the Pacific Northwest: tall firs thick on both sides with big houses among them, beaches of black sand down to the water with people on them, and a snowy volcano across the lake; its long shoreline straights now wind through coves. In the 🔧 panel right after the four new circuits.
- **Derrape (lab): every circuit is as hard to drive as the others, bends included**, not only in time: each asks about as many bends to brake or drift for a minute, as much drifting, as many turbos and as many hits on the wall as the rally's circuits. The desert gained hard corners, the city's corners are sharp but no longer hairpin after hairpin, and the woods keep two hairpins and a red bend on gentler hills.
- **Derrape (lab): the boost pads and the arch stay on narrow roads** (the woods and the island): they stood partly off the road.
- **Tools: `preview-ready.mjs` takes a PR number** (or #n) and checks that PR's branch and head commit; given a number it used to wait on a preview folder that never exists.

## 1.60.0 — 2026-12-04
- **Derrape (lab): four new circuits, each a place with a road of its own**, in the 🔧 panel: 🏜️ Médanos del Alba (desert at dawn: a wide dirt road with loose sand beside it, long straights, sweepers and crests to fly), 🏞️ Lago Dorado (golden hour: bends linked round a lake, over it on a bridge, big hills), 🌃 Barrio Neón (night: narrow streets of near-90° corners and chicanes between lit buildings, concrete walls, an underpass) and 🌲 Los Robles (a narrow earth road through a dense wood, S after S, two hairpins). Each setting keeps its own rules (`profiles.js`), every pair differs in three measures at least, and every circuit has a red bend at least.
- **Derrape (lab): the medals are set per circuit**, so the same driver scores the same anywhere: on every circuit the intermediate earns about silver (81) and the novice about bronze (70), within 3 points.
- **End-to-end tests no longer shoot another worktree's site**: the same-tree guard also compares every file the branch changed under `public/`, not only `games.js`.

## 1.59.65 — 2026-12-04
- **Derrape (lab)**: the turning brake's extra push goes up to 80 px. With it on, the thumb's mark spans the whole way out (full lock, the push, the red rim) and grows sideways with the setting, a circle with its poles cut flat (as tall as before: the thumb only moves across) and the dot follows the thumb px for px; a faint line marks where full lock is. The circle is at half opacity by default, with a new «Opacidad del círculo» slider (20–100 %) in the 🔧 panel.

## 1.59.64 — 2026-12-04
- **Derrape (lab)**: the 🔧 panel no longer offers «Cómo giras» nor «Cómo aceleras»: the thumb slides in the circle and the car accelerates by itself on every phone. The two other ways to steer (by the finger's place, beside the car) are gone with their code, texts and tests.

## 1.59.63 — 2026-12-04
- Derrape (lab) shows a car wheel 🛞 as its icon instead of the chequered flag; the flag stays for the finish line.
- Derrape end-to-end: the second finger's tap is checked in the same call as the tap, so a slow CI runner no longer lets the moment pass (it failed on two PRs).

## 1.59.62 — 2026-12-04
- **Drift (lab): the dust and smoke of a turn grow with how tight it is**: a wide sweeper raises a little, a hairpin a big cloud, with more, bigger and longer-lived puffs thrown back off the rear wheels.

## 1.59.61 — 2026-12-04
- **Derrape (lab)**: the 🔧 panel can now brake at the turn's end instead of with the thumb down ("Cómo frenas"). With the thumb at full lock, pushed further out past a threshold (20 px by default, a slider from 10 to 40), the car brakes, fully 15 px beyond, with the wheel kept at full lock that way; a sharp turn alone never brakes. The thumb's mark shows a thin red rim at its sides, the dot nears it as the push grows, and the whole mark turns red while braking.

## 1.59.60 — 2026-12-04
- **Drift (lab): the stand-ins on each course's ranking go by made-up names** no player has, so they are never taken for real testers; they live only on the phone, so at the launch they go and the testers' times stay. A run finished without a profile now says its time is not on the ranking and links the profile page (the record goes up by itself once there is one).

## 1.59.59 — 2026-12-04
- **Workshop:** the push guard stops a push whose changelog entry the tests would refuse (no `level:` first line), so a hand-written entry no longer turns `tests` red.

## 1.59.58 — 2026-12-04
- **Documentation caught up.** The end-to-end guide now names the start-steps test.

## 1.59.57 — 2026-12-03
- **Derrape (lab): upright or sideways is chosen on the cover**, beside «Empezar» (a phone upright, a phone on its side). Horizontal turns the race itself from the countdown, so it works with the phone's rotation locked and never waits for a turn; the cover and the result stay upright. The «¿Cómo juegas?» window, «Gira tu teléfono» and the pill are gone (the owner: the turn screen got stuck).

## 1.59.56 — 2026-12-03
- **Derrape (lab): Horizontal no longer gets stuck**: a browser that never answers the full screen or the screen lock no longer holds «Empezar» (it gives up after 1.5 s and «Gira tu teléfono» comes); the turn is read from every signal a browser gives and checked every 0.4 s; still upright after 4 s, the note on the phone's rotation lock is lit.

## 1.59.55 — 2026-12-03
- **Derrape (lab) asks how you play, upright or sideways**: the first «Empezar» opens «📱 ¿Cómo juegas?» (Vertical or Horizontal, «No volver a preguntar»); Horizontal with the phone upright holds it sideways on Android or waits for the turn («Gira tu teléfono», «Seguir vertical»); upright, every fourth race a pill says it can be turned. Kept on the phone (`orient.js`).
- **Tests: a game's start steps stay the same in both e2e tables** (`tools/e2e/start-steps.test.mjs`): a path in `paths.mjs` that starts a game as `conformance.mjs` START does takes all of START's steps; the languages check had stopped on «¿Cómo juegas?», red on CI only.

## 1.59.54 — 2026-12-03
- **Derrape (Labs): the car parks on the pits' apron, not in it; broader mountains.** At the finish the pits stand at the road's height and follow its slope, so the car's wheels rest on the apron instead of sinking into it (and its tyres stand on the road everywhere, not 6 cm into it). The horizon's thin spikes become broad massifs with shoulders, lesser peaks, faceted faces and foothills in front, snow only on the highest; the volcano stays.

## 1.59.53 — 2026-12-03
- **Derrape (lab): no «👻 +1,2 s» over the road at each gate**: the standings table, always on, already says who is ahead and by how much (the owner).

## 1.59.52 — 2026-12-03
- **The making-of home screenshot is the real home page**: the carousel home with the profile pill, taken by `tools/generators/making-of-shots.mjs` with production's live flags instead of the e2e browser's held ones.

## 1.59.51 — 2026-12-03
- **Agents: `live-look.mjs` can look at a page sideways.** The new `--height` option, for example `--width 844 --height 390`, lets a landscape layout be checked on the live site the same way as a portrait one. Before, the tool always shot a phone held upright, and the session that checked Derrape's landscape finish had to write a one-off script.

## 1.59.50 — 2026-12-03
- **Derrape (lab): a volcano on the horizon, fords become small stone bridges, and the finish fits a wide screen.** Every course now has a horizon: a mountain range with snowy peaks (mesas on the plain at night), a volcano with its plume (glowing lava at sunset and at night), clouds by day and stars at night, the same for everyone on the week's course. A river no longer floods the road in pools: it runs under a small stone bridge, and the road humps gently over it without throwing the car. With the phone turned sideways, the finish's table stands at the left and the car at the right, never behind it; upright, the car stays on the screen and under the table as the camera turns at the end.

## 1.59.49 — 2026-12-03
- **Derrape (lab): the crowd throws from its hands, and the instructions explain the brake.** The owner asked for both.
  - Streamers and confetti now leave a raised hand and rise 1 to 3.5 m. Before, they shot 4 to 5 m up from above the heads.
  - A crowd raises its arms when it throws.
  - The grandstands throw out over the road instead of up through their roof.
  - The instructions now say: to brake, slide down until the dot touches the red of the circle, and if you let go you go straight.
  - The instructions' animation brakes as soon as its dot touches the red, as in a race.

## 1.59.48 — 2026-12-03
- **Derrape (lab): the dot touching the circle's red band always means braking.** The owner asked for it.
  - Until now the dot's centre had to reach the red, so the dot showed in the red a moment before the car braked.
  - Now the brake begins as soon as the dot's edge touches the red, and it is full when the dot reaches the rim.
  - A test checks this for every thumb travel the panel allows.

## 1.59.47 — 2026-12-03
- **Derrape (lab): the car sits higher on the screen, and the thumb's circle shows the brake.** The owner asked for both.
  - The car sits 10 % higher by default, giving up some sky, so the thumb rests under the car instead of over it.
  - The 🔧 panel's «Altura del auto en pantalla» slider changes it, from 0 to 24 %.
  - A special stage now draws road behind its start, because the raised view showed bare grass there.
  - The bottom fifth of the thumb's circle is red, so going there means braking. The dot enters the red as the brake begins.

## 1.59.46 — 2026-12-03
- **Derrape (lab): a thumb that slips down no longer brakes by mistake.** A tester braked without meaning to. When the default steering travel became 40 px, the brake also moved closer, to 22 px below the thumb, because it was measured as a share of that travel.
  - The brake now has its own travel of at least 85 px, so it starts 47 px down again.
  - A thumb moving sideways turns about the hand and also drops a little, so the brake ignores 0.4 of the sideways slide, up to 20 px.
  - A deliberate pull down still brakes.
  - `input.test.mjs` checks that the brake starts more than 45 px down whatever the steering travel.

## 1.59.45 — 2026-12-03
- **The making-of player screenshots show today's app**: the home page with its carousels and the Cup board and podium, retaken.

## 1.59.44 — 2026-12-03
- **The making-of learnings are the owner's eight**: context, taste, deciding, attention, team, mechanisms, narrow powers and test speed.

## 1.59.43 — 2026-12-03
- **Sessions see a change on the live site before saying it is live.** `tools/agents/live-look.mjs` waits for the release that holds a PR, opens the page on juegosdesalon.cl in the test browser with its own lab key, checks that the change shows and takes a screenshot; CLAUDE.md and docs/MERGING.md make it the step before telling the owner.

## 1.59.42 — 2026-12-03
- **The player agent plays before the push.** It runs with the usability and documentation agents on a local server of the worktree, so it no longer waits for the PR preview or loses the race to auto-merge, which deletes the preview (#2032 merged before its player agent could play).

## 1.59.41 — 2026-12-03
- **Derrape (lab): the two who cheer in the pits wear short skirts.** Under the team's jacket, a short white skirt trimmed in the car's colour instead of white trousers.

## 1.59.40 — 2026-12-03
- **Derrape (lab): the car accelerates by itself by default, and the crowd cheers you by name.** The default controls are now sliding to steer, the car accelerating by itself from the first touch, and a thumb travel of 40 px (a phone saved before gets them once, with the shipped car); the rules on the cover say so. The crowd's banner now reads «¡Vamos, [nombre]!» or one of five other cheers in each language, a different one on each banner and each run, held up by two fans instead of standing on the ground.

## 1.59.39 — 2026-12-03
- **The making-of Back button is just an arrow**: a round ↑ button, the height of the yellow Next one, at every width.

## 1.59.38 — 2026-12-03
- **The making-of timeline is up to date in eight steps**: it adds players' profiles and duels and the self-fixing factory, and folds the older steps.

## 1.59.37 — 2026-12-03
- **The making-of learnings are one block**: the two learnings sections (12 points) are now one of six takeaways.

## 1.59.36 — 2026-12-03
- **The making-of page has a way back**: a quiet ↑ Back button sits left of every yellow Next button and goes up one section (only the arrow on narrow phones).

## 1.59.35 — 2026-12-03
- **The making-of page has a design system section**: what it is, how it works, links to DESIGN.md and /labs/design/, and three screenshots of the components page.
- **The panel section shows the Width curve**: its Screens screenshot is now the chart of visit widths and its coverage table, from the real last 7 days.

## 1.59.34 — 2026-12-03
- **Retention ledger**: week of 2026-11-22 read (next-day return 52.5%, 39 players, within noise); no new proposal, the morning push proposed in #1895 already existed (tools/push/daily.mjs, D-230) during the drop weeks, so its hypothesis is falsified and no verdict is pending.

## 1.59.33 — 2026-12-02
- **Derrape (lab): a car off its shipped values is said on the cover.** The 🔧 panel's car values were kept on the phone, and a thumb scrolling the panel could nudge one without noticing: the car then drove slower for good. The cover now says «🔧 Tu auto no tiene los valores de fábrica», which values and their shipped ones, with «Volver a los de fábrica»; in the panel the car's values are folded away (open, and marked in yellow, when one is changed); and such a car's runs are not kept as a record nor go on the ranking.
- **e2e: a reused Chrome profile no longer serves an older page.** `cdp.mjs` `launch` empties the profile's HTTP cache, compiled scripts and service-worker copies at start (stored data kept).

## 1.59.32 — 2026-12-02
- **Derrape (lab): «Abandonar» gives the race up.** After leaving a race from the pause, the cover no longer offers «⏯ Hay una partida a medias» for it. A race the page lost (closed or reloaded mid-race) is still offered there to continue.

## 1.59.31 — 2026-12-02
- **Derrape (lab): «🏁 vs. 3 mejores» always has three cars to chase.** The choice «Los 3 de arriba» is now «vs. 3 mejores». A player faster than everyone on the board and every virtual driver used to race only their own record; now three virtual rivals run ahead of them, at random times 0.5 to about 5.5 % faster, each a little apart.

## 1.59.30 — 2026-12-02
- **Testers: «🔄 Cargar la última» shows only when there is something newer to load.** The «T» tab offered the button all the time. It now asks the site for its live version and shows the button with «🆕 Hay una versión nueva» only when a newer one is out; otherwise it says «Es la última». When the site cannot be asked (offline), the button stays, just in case.

## 1.59.29 — 2026-12-02
- **Derrape (lab): «◀▶ Lado del auto» no longer slows the car down.** A finger on a side of the car turned 0.3 of the lock at once, more than the 0.25 under which a drift lets go, so a finger at rest never ended a drift: the car went on sliding down the straights, losing speed, and its turbo came late. A touch now turns 0.15 (the panel's slider goes up to 0.2, and a saved 0.3 goes back to it), and sliding back toward the car eases the turn down to none without lifting.

## 1.59.28 — 2026-12-02
- **Derrape (lab): the 3, 2, 1 stops with the pause.** Pausing during the countdown (⏸, the phone's Back or the 🔧 panel) left it counting over the pause menu; now it goes with the race and counts again when the race comes back.

## 1.59.27 — 2026-12-02
- **Testers: the «T» tab says when a new version is out and loads it.** A phone could keep showing a page from before a release for up to 10 minutes, longer in an app left open. The tab now shows this page's version, a red dot and «🆕 Hay una versión nueva» when a newer one is live (checked when the tab comes up, when it is opened and when the page comes back to the screen), and «🔄 Cargar la última», which loads the page past every cache.

## 1.59.26 — 2026-12-02
- **Derrape (lab): a third way to steer, beside the car.** With the car accelerating by itself, «◀▶ Lado del auto» in the 🔧 panel turns the car toward the side of it the finger is on, at once, and harder as the finger slides up to 40 px further out; lifted, the car goes straight. A short bar above the finger shows how sharp the turn is, red while braking. «Giro al tocar al lado del auto» sets how much a touch turns at once.

## 1.59.25 — 2026-12-02
- **Derrape (lab): accelerating by itself, the brake begins further down.** A thumb turning hard also slides down and braked by mistake; with «Solo, desde el primer toque» the brake now begins at 55 % of the thumb's travel down instead of 30 %, and the 🔧 panel's «Freno al acelerar solo» moves it. The red band on the thumb's mark follows.

## 1.59.24 — 2026-12-02
- **Derrape (lab): the road's left half is no longer darker at the start on some phones.** The grain drawn on the ground and the road came out flat and dark wherever the world's coordinates were large for the phone's graphics chip, which at the start was exactly the left half of the road. It is now computed with small numbers only, and looks the same everywhere.

## 1.59.23 — 2026-12-02
- **Derrape (lab): a second way to accelerate, to try.** In the 🔧 panel, «Cómo aceleras» → «Solo, desde el primer toque»: the first touch starts the car and it accelerates by itself to the finish; the thumb only steers and brakes, and can be lifted on a straight and put down anywhere as a new centre. After a pause the car waits for a touch.

## 1.59.22 — 2026-12-02
- **Derrape (lab): «Mi récord» says what you race.** Under the choice of whom to race, «👻 Mi récord» now shows «Compites contra tu mejor marca: 1:23.3» in the same line the three rivals use, or that there is no time yet and you race an intermediate driver.

## 1.59.21 — 2026-12-02
- **Derrape (lab): the car takes a moment to swap sides.** Turning one way and then the other, the new turn builds up over a third of a second while the car's weight crosses over, so a counter-steer started early, as on a rally stage, no longer throws the car into the other barrier. Turning in from straight is as sharp as before.

## 1.59.20 — 2026-12-02
- Derrape (lab): the ranking of all time is back, as the first tab «Siempre»; «Semana» is the second and «Amigos» the third. A run goes on both the week's board and the course's board of all time.

## 1.59.19 — 2026-12-02
- **Derrape (lab)**: the ranking is the week's, a new board each week; the cover says «Esta semana: Lomas Suaves» with the course's shape, every course with a place name; «Tus rivales» sits under the choice and names the computers in words («Daddy y dos computadores con niveles distintos»), the 🤖 line gone; the car answers at «¡A jugar!», and a thumb held through the count drives at once.

## 1.59.18 — 2026-12-02
- **Derrape (lab):** the race's top widgets are lined up: the standings sit right under the time and the lap, and the next-bend arrow with the turbo bar moves up between the time and the pause button.

## 1.59.17 — 2026-12-02
- **Derrape (lab):** after a stage (start and finish in different places) the finish table stays on the road for 3 seconds before the result (a tap skips it); the 👻 gap under the clock is gone, since the standings already show it; and each ghost car now wears the colour its driver chose for that run.

## 1.59.16 — 2026-12-02
- **Derrape (lab): one race a week, no choice.** The cover no longer asks circuit or stage: each week everyone races the same course, a circuit most weeks and a stage from A to B now and then, all of a similar length and difficulty so a week's times compare with another's. The stages are longer, as long as a circuit's two laps.

## 1.59.15 — 2026-12-02
- **Derrape (lab): boost pads instead of clocks.** The road no longer takes seconds off: dark pads with glowing chevrons that slide forward give a turbo (short ones 0.7 s, the long one and the arch 1.5 s), placed only where the road stays straight long enough to use it and brake after. The time is simply the time from start to finish, so the result and the finish table show one line per car, and the rankings start from zero.

## 1.59.14 — 2026-12-02
- **Derrape (lab)**: the road looks the same on both sides (the right kerb, shoulder, bank and rail were drawn darker); the rivers under bridges and through fords lie in their beds and meet the banks, never floating over the ground nor crossing another stretch of road; earth and grass no longer show through the road in dips.

## 1.59.13 — 2026-12-02
- **Derrape (lab)**: a simpler result: the time, the medal, the finish table one line a car and the record; no score, sum, laps or squares.

## 1.59.12 — 2026-12-02
- **Derrape (lab)**: ⏸ and the phone's Back open the same pause, with «Reiniciar» and «Abandonar».

## 1.59.11 — 2026-12-02
- **Derrape (lab)**: the finish table sits lower, under the clock and the corner buttons, with more air inside; the car rolling to the pits stays in sight under it.

## 1.59.10 — 2026-12-02
- **Owner panel**: a solo game with difficulties now records its variant when it starts (`va` in its live record), so the difficulty table counts a game left halfway under its variant too (#1998). Nothing changes for players.

## 1.59.9 — 2026-12-02
- Usability round: the whole Cup, the practices and the demos pass; marketing review recorded (Sudoku «Coming soon» still behind the app).

## 1.59.8 — 2026-12-02
- Documentation brought up to date (no change for players).

## 1.59.7 — 2026-12-01
- **Derrape (lab): the finish, a show.** The standings follow the cars on the road with no delay; past the line the
  table grows into the middle of the screen with each car's time on the road and the clocks it took, as the result's
  «Llegada» does too; a ghost that finishes runs on and fades away moving instead of stopping on the line; the fans'
  banners with your name stand high over the barriers.

## 1.59.6 — 2026-12-01
- **Derrape (lab): the bend ahead in colour.** The pace note is the arrow alone, coloured by how sharp the bend is:
  lime easy, yellow medium, orange sharp, red a hairpin to brake for; no number to read.

## 1.59.5 — 2026-12-01
- Derrape (lab): the rivals are further apart, from the fastest to one slow enough to leave behind. The standings stay on screen the whole race and, past the finish, show every car's final time and its gap to the winner. When a clock was taken, the result adds up the run: the time on the road, the clocks and the final time, the one that goes on the ranking. The result's buttons stay on the first screen.

## 1.59.4 — 2026-12-01
- **Derrape (lab): the instructions show the thumb at work.** Under the three steps, the car drives and drifts on the
  week's stage while a 👆 presses (the circle shows and the car goes), slides to steer, dips into the red to brake and
  lifts on the straights (the circle goes and the car coasts).

## 1.59.3 — 2026-12-01
- **Derrape (lab): every choice above «Empezar».** «Circuito» or «Etapa» comes first, then whom you race and your car,
  and «🏁 Empezar» under them all; on a short phone the icon and the folded car shrink so «Empezar» still shows without scrolling.

## 1.59.2 — 2026-12-01
- Derrape (lab): the virtual rivals no longer race in a pack. Each one finishes about a second and a half from the next, so they are three cars to catch one by one.

## 1.59.1 — 2026-12-01
- Tooling: the push guard now stops a push when a new module is missing from the README's sealed facts, which turned `tests` red on one PR.

## 1.59.0 — 2026-12-01
- Derrape (lab), the rally turn: two of its three settings are now dirt roads, with wheel ruts, an earth bank and a tape instead of the kerb and the rail, and dust from the wheels; the plain keeps its paved road. Half the circuits run clockwise, and each has three or more of a hairpin to brake for, a chicane, a long sweeper, a narrow bridge, a ford that slows the car, or a ramp. A new choice under «Empezar»: «🚩 Etapa», a road from A to B raced once, as a trial.
- Derrape (lab): the crowd answers the driver. A drift in front of it makes it jump higher and throw more confetti; a hit on the barrier makes it duck and groan. On the last lap more people come, some hold flares in the car's colour and cowbells ring. Banners carry the player's flag and name, tents and vans stand along the straights, and each setting dresses its people its own way.
- Derrape (lab): the ghosts are a pale car of their own and no longer stand on the player's car at the start; the standings fold to the player's place and open when it changes; the camera stands further back, so more road shows; a line's banner hangs over the road instead of reading as a yellow stripe on it.

## 1.58.6 — 2026-12-01
- **Derrape (lab): the cover as every game's.** «🏁 Empezar», then «📖 Instrucciones» and «👤 Entrar» in one row; the
  ranking panel with «Siempre» and «Amigos», ten rows, the time in yellow and the gap to the first in grey, a tap on a
  name opening that player's sheet. The rivals are the ranking's three just above you, named alone under «Empezar»
  («Tus rivales: Daddy, Sergio y GP.»), and the choice reads «🏁 Los 3 de arriba» («Next 3 rivals», «Os 3 de cima»);
  the ranking's stand-ins race under their names.

## 1.58.5 — 2026-12-01
- Derrape (lab): in the pits, behind the crew, two fans of the driver, one blonde and one black-haired, in the team's colours, jump and cheer with pom-poms when the car comes in.

## 1.58.4 — 2026-12-01
- Derrape (lab): the cover shows the circuit's ranking, the first three with their medals and your own place under them; for now, while the boards fill, three stand-in drivers fill the top.

## 1.58.3 — 2026-12-01
- Derrape (lab): the classic «3, 2, 1, ¡A jugar!» is back before each run, over the road with the car in view, and the car can be driven once «¡A jugar!» has gone.

## 1.58.2 — 2026-12-01
- **The end-to-end tests have their own database** (D-631): every page they open talks to Firebase's emulator, with the branch's rules, instead of the production Realtime Database, whose download past 10 GB a month is billed and was mostly the tests' in November. Nothing changes for players.

## 1.58.1 — 2026-12-01
- Derrape (lab): a small standings table during the race, with every car's place and its gap to the leader, refreshed ten times a second; the rows slide when a car passes another.

## 1.58.0 — 2026-12-01
- Derrape (lab): fuller circuits, with bends both ways: 11 to 14 bends a lap, five or more to each side, laps of about 40 s. The turbo ring is now an arch over part of the road, with arrows pointing ahead: only a car that drives under it gets the turbo. A −1 s clock every 500 m (three or four a lap).

## 1.57.17 — 2026-12-01
- Derrape (lab): the pit crew looks more real (race boots, knee pads, sponsor patches, rounded helmets with a wraparound visor, and the lollipop board, two wheel guns and a fresh tyre in their hands), and so does the car (ten-spoke rims with the tyre maker's lettering, a sun strip, a roof scoop, bonnet vents and pins, a rear diffuser and red tow straps).

## 1.57.16 — 2026-12-01
- Derrape (lab): photographers in the crowd at the bends, with cameras and phones up to their faces, fire their flashes as the car comes, among the fans throwing streamers.

## 1.57.15 — 2026-12-01
- Derrape (lab), «🏁 3 rivales»: a real player's name over their car is smaller and fainter, so it does not distract; a virtual driver races as a plain ghost, with no name over it and no name of its own on the cover.

## 1.57.14 — 2026-12-01
- Derrape (lab), «🏁 3 rivales»: each rival's name shows over its car, see-through like its ghost, and a little larger; virtual drivers have names of their own (🤖 Nitro, Rayo, Cometa…) on the cover and on the road.

## 1.57.13 — 2026-12-01
- Derrape (lab), «🎨 Tu auto»: the turning car is larger and has room on every side, so its nose and tail no longer touch the edges.

## 1.57.12 — 2026-12-01
- Derrape (lab), **3 rivales**: on the cover you choose between racing your own record and racing three rivals.
  - **Who your rivals are:** the three times just above yours on the circuit, so the sixth races the fifth, the fourth and the third. Pass one and the next run brings the next ones.
  - **Near the top:** virtual drivers at your level fill the places that have no player above you; if you are first, all three are virtual.
  - **Realistic:** each virtual driver really drives the circuit, and none is faster than what the car can do. A time no person could drive is left out.
  - **On the cover:** below «Jugar» you see who your rivals are and your place on the circuit. During the race their names ride over their cars. The result says where you finished among them.
  - With a profile, your best time and its run go up to the circuit's board.

## 1.57.11 — 2026-12-01
- Derrape (lab), things on the road:
  - **Clocks to pick up:** two cyan clocks a lap take 1 second off your time, and a gold one at the exit of the hardest bend takes 3, right by the barrier.
  - **A turbo ring** on the longest straight: drive through it for a turbo.
  - **Turbo streak:** each turbo after another with no hit lasts longer, up to 60 % more; a hit ends it.
  - **Medals** at 25 % and 40 % behind the expert, who takes every clock.

## 1.57.10 — 2026-12-01
- Derrape (lab), «🎨 Tu auto»:
  - **Your name and flag, never typed:** the left door carries your profile's name with your country's flag; without a profile, the card links to make one.
  - **Painted on, not stuck on:** the name and the numbers on the doors and the roof are painted in white straight on the car's colour, with a dark shadow. The white plates and the roof's disc are gone, and the roof's stripes stop round the number.
  - **The pit crew wears your car's colour.**
  - **Your colour and number stay for the next visit**, so the car is ready each time.

## 1.57.9 — 2026-12-01
- **Labs: the game's name in the top bar, whole or only its emoji** (D-630, #2000): when the name does not fit, every game's chip shows its emoji (🏆) instead of a cut word like «La Co…». Behind the lab flag `chip-emoji`.

## 1.57.8 — 2026-12-01
- Derrape (lab), after a tester found the second lap dull, the hits soft and the control hard:
  - **Two laps** instead of three: a race of about a minute.
  - **Mistakes cost more:** a hit on the barrier slows the car further and holds the throttle longer. The car also straightens itself half as much, so where you place it counts: a thumb that never steers now laps more than twice as slow as the expert.
  - **The full drift pays most:** the purple turbo burns 2 s and pushes harder.
  - The medals follow: silver 12 % and bronze 20 % behind the expert's time (7 % and 14 % before). Records kept on a phone from the three-lap races are dropped.
  - **A second way to steer, to try:** the 🔧 panel's «Cómo giras» switches from sliding the finger to «Según dónde está el dedo», where the finger's place across the screen steers (the middle straight, near an edge full lock), shown by a bar above the finger.

## 1.57.7 — 2026-12-01
- The making-of page (/making-of/): the Traction note's written date (shown only if the live numbers can't load) says "yesterday" instead of a fixed day that went stale; the best day's phones show exact (172, not "150+").

## 1.57.6 — 2026-12-01
- Derrape (lab): «🎨 Tu auto» moves above «Jugar» on the cover. Closed, it is a single row: the car turning on a turntable, then its colour, number and name. Tap it to open: the car turning in 3D across the card, the car seen from above, the six colours, the number, and a name for the car's side. The name starts as your profile's and is painted in capitals; leave it empty for no name. With a name, the left door carries it and the right door the number; without one, both doors carry the number. The roof always carries the number. The cover's line is shorter so «Jugar» still fits on the smallest screens.

## 1.57.5 — 2026-12-01
- The making-of page (/making-of/): merged PRs, decisions and test files show their exact live count instead of rounding down to the hundred, so they visibly keep up; the written fallbacks are today's numbers.

## 1.57.4 — 2026-12-01
- **One two-tap button for every game.** Clear all, Give up and the paid hints, which arm on the first tap and act on the second within 3 seconds, now share one module (`confirm-tap.js`) in the 14 games that had their own copy. Nothing changes for players; a fix to that button now reaches every game, and `confirm-tap.test.mjs` stops a new hand-made copy (U-15, R-6).
- **La Copa's game clock in one place.** The clock that pauses while the page is hidden or a verdict is being read, and stops for good when the board ends (D-95, D-130, D-277), was written twice: once for the cup round and once for practice, the trial and One a Day. It is now `gameClock` in `cup/clock.js`, with its own tests.

## 1.57.3 — 2026-12-01
- The making-of page (/making-of/): Traction adds the most different phones on one day and the most played game with its emoji (both counted every day by the `traction` workflow), and a new section, The panel, shows the owner's dashboard (weekly business review, screens, feedback) with sample-data screenshots.

## 1.57.2 — 2026-12-01
- Derrape (lab): the circuits curve both ways. Every lap has three or more bends to each side and at least two «S»s, where a bend is answered by one the other way, so a drift has to change sides; before, almost every bend turned left. Medals move with them: silver 7 % and bronze 14 % behind the expert. The barrier now opens in front of the pits, so the car drives onto the apron and stops in its box. The pit crew wears full racing suits, gloves and helmets with visors.

## 1.57.1 — 2026-12-01
- Derrape (lab): a turbo fired from a drift is now a reward you see and feel: a ball of fire and a ring of sparks from the exhaust in the level's colour, the view kicked wider while the car leaps away from the camera, the screen's edges flaring, and «¡Turbo!», «¡Súper turbo!» or «¡Mega turbo!» popping over the car; the flame is longer each level, with sparks trailing it. The thumb's travel grows from 70 to 85 px, for finer steering at speed.

## 1.57.0 — 2026-12-01
- **Derrape (labs): a new car, flat out.** A finger on the screen accelerates, the car drifts by itself in the bends and fires a turbo out of them, and a barrier each side replaces the trees, the penalties and the reset: a mistake costs time, never the run. New circuits made for it.

## 1.56.16 — 2026-12-01
- **Gemelos (lab)**: a livelier board: numbers are dealt in, a merge bounces with sparks and its sum floating up, a progress bar fills, and the last number takes a bow before the result.

## 1.56.15 — 2026-12-01
- **Derrape (labs): the plan follows the owner's choice of a time trial with a ghost** (docs only).

## 1.56.14 — 2026-12-01
- **Derrape (labs): the owner's answers to the plan's decisions recorded** (docs only).

## 1.56.10 — 2026-12-01
- **🔥 Popular, this week**: the home page's order and its three 🔥 Popular games follow the games finished in the last four weeks.
