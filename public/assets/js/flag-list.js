/**
 * The lab's runtime flags by name (D-498), for /labs/, the panel and the tests only. It is apart from
 * flags.js, which almost every page loads, so adding or renaming a flag here does not run the
 * end-to-end scripts of every page (D-515). A new flag is a row here and its card in /labs/.
 */
export const FLAGS = {
  'next-game-card': '🎮 Under a result, for a phone that finished fewer than three different games: one more game to try, with a clip of it being played behind the words, under Uno al día\'s ticket',
  'tester-note': '📝 The «T» tab: «Nota de prueba» takes a picture of the screen, lets the tester mark an area and write one line, and sends it with the page\'s state for a session to act on (tools/agents/tester-notes.mjs)',
  'welcome': '👋 First visit: a phone that has never been here gets «Bienvenido a Juegos de Salón» (what the site is, then the games as a row of clips to swipe, the kinds to narrow it and the dice) in place of a campaign\'s splash, once',
  'drift-championship': '🛞 Derrape: the championship on the cover (a round a course, points by place, the season\'s table, each player\'s progress, the earlier courses to race for their record) and «Tu auto» in two columns',
  'drift-board-cars': '🛞 Derrape: each time on the cover\'s ranking shows the car it was driven in, seen from above, in its colour and design',
  'drift-crowd': '🛞 Derrape: recorded applause at each grandstand and shouts from the fans by the road, near and far with the Doppler shift, in place of the filtered noise; the 🔧 panel can go back to the old sound',
  'zip-hard': '〰️ Zip: a 🔴 Hard mode on its own page, with walls the line cannot cross, more walls and fewer numbers each level',
  'chip-emoji': '🏆 Every game\'s top bar: when the game\'s name does not fit whole, its chip shows only its emoji, never a cut word like «La Co…» (D-630)',
  'badge-details': '🎖️ Profile: a tap on a badge whose card hides something opens a sheet with it (the games left, the premiere, the month as a calendar…)',
  'profile-chips': '🎖️ Profile: «Jugando desde…» and the badges count as two chips under the name, not a sentence; a player\'s sheet: since when and the overall place',
  'podium-shine': '🥇 A player\'s sheet: 1st, 2nd and 3rd place in a shining medal of its metal (rays turning behind, the card framed in it), only the number inside',
  'profile-plays': '🎮 Profile: «Tus partidas» moves from Rankings to the profile\'s Logros tab, as one bar per game, five shown',
  'panel-nav-more': '📊 Panel on a phone: five tabs and ☰ More at the bottom, the other sections in a sheet by group',
  'panel-ux': '📊 Panel: smart live updates, grouped scrollable desktop sidebar, cleaner filter bar, ⌘K quick jump, Summary alerts and Feedback inbox',
  'cup-footer': '🏆 La Copa: the board ends with the site footer, its report and leave links as tiles (U-38)',
  'cup-zone-phone': '🏆 La Copa: a new cup\'s audience, and so its zone, starts on the phone\'s zone, not its language (D-608)',
  'cup-offline': '🏆 La Copa offline: a pending day of a cup this phone opened with signal plays with no signal; the result uploads when the signal is back, if its day is still open (D-544)',
  'cup-talk-hint': '🏆 La Copa: a dismissable balloon on the table that says comments exist, once per phone (D-566)',
  'cup-talk-push': '🏆 La Copa: a notification "💬 they commented on your result" when someone comments on your row, grouped, never at night (D-564)',
  'cup-talk': '🏆 La Copa: today\'s comments on each player stacked on their row of the table; a 💬 opens a text field to add one (D-562)',
  'copa-crear': '🏆 La Copa: the new create screen, with the length from 3 to 14 days and the cup\'s zone, and each player\'s own hours in a cup of another zone (D-521)',
  'copa-jugar': '🏆 La Copa: a gold one-line «🏆 Jugar» button on its home page card when there is no day to play',
  'copa-hoy': '🏆 La Copa: ▶ Jugar hoy on its home page card',
  'copa-espera': '🏆 La Copa: Día N en Xh on its home page card',
  'bn-salva': '🎆 Battleship: Salvo',
  'keyboard-lift': '⌨️ Feedback form above the iOS keyboard',
  'uad-share-grids': '🟩 Uno al día: share grids for Agentes, Dudo, Generala and Battleship',
  'cover-facts': '📖 Game pages: who plays and how long, in the rules',
  'solo-result-compact': '🏅 Solo results of Línea Relámpago, Toque y Fama and Ahorcado: shorter (Cambiar modo beside Volver al menú, the folded detail after them) so «Crear perfil» goes above the actions with the way out in sight, at 320 px too (Generala as well) (C-22)',
  'uad-night-totals': '📅 Uno al día: totals written by the hourly rebuild',
  'rivals': '⚔️ Duels: challenge a player to 3 or 5 rounds of one game, the same levels for both, 3 days to play; from the profile (cards, See all, the nemesis), a third home card and ⚔️ on a game cover\'s ranking rows',
  'ranking-peek': '👀 Rankings: a tap on a name in any ranking (a game\'s cover, Rankings, Uno al día, a Cup\'s table) opens that player\'s profile, headed by the table, tab and row it was tapped in',
  'profile': '🎖️ Your profile: the player\'s page with badges (some locked, three secret), their places in each game\'s ranking and their settings; every top bar ends in a pill with their flag and name that opens it, the language as one flag with a ▾, and a cover drops its «🏅 <name>» button (/records/ stays meanwhile)',
  'home-carousels': '🎠 Icon view: the games in rows of three (popular, new, solo or with friends, dexterity and one per type), each game once, in place of the dice, the filters and the list; a tap opens the game\'s cover',
  'home-icon-flip': '📺 Icon view: every few seconds one game in sight turns its tile over and its animation tunes in through TV static, plays a while and turns back to its icon',
  'home-carousels-sheet': '🎠 Icon view: a tap on an icon opens a sheet with tabs (the game\'s animation and details, its ranking, a share button and ▶ Jugar) instead of the game\'s cover',
  'cup-best-day-all': '🏅 Rankings: «Mejor día de copa» also for La Copa\'s own games (Línea Relámpago, Toque y Fama: Número, La Gran Final), whose bests were kept but shown nowhere',
  'wins-hide-empty': '🏅 Group games: the «Más victorias» table on a game\'s cover is hidden while nobody is in it',
  'home-pill-bar': '💊 Home page: top bar buttons as pills of one height',
  'cup-podium-early': '🏆 La Copa: on the last day, once nothing left to play can change the first three places, the board announces the podium before the cup closes',
  'cup-big': '🏆 La Copa: up to 20 players (10 without it); from 11 the table and the graph show the first 10, and the table says the places each player moved by the last closed day',
  'cup-again': '🏆 La Copa: «Otra copa con este grupo» under a finished cup\'s podium, for its admin: the create screen comes filled from that cup, to check and confirm (#1165)',
  'name-guard': '🛡️ Rankings: offensive names refused on sign-up',
  'uad-clean-hero': '📅 Uno al día: a cleaner points box, your place big, last month\'s crown on its own, the streak in one line',
  'uad-month-end': '🥇 Uno al día: month-end window with your place, a medal for the podium',
  'stack': '🗼 Babel: the game, on the home page, the search and new cups (D-517), with its background music',
  'aletazo': '🐤 Aletazo: the game, on the home page, the search and new cups (D-517\'s way), launched 2026-11-09 at 00:00 Pacific',
  'dominorama-corner-labels': '🎲 Dominorama: each zone\'s rule as a big number in its corner, filled with the zone\'s color, instead of the small diamond',
  'sudoku-big-keys': '#️⃣ Sudoku: the number pad on two rows of bigger keys, for fat fingers',
  'sudoku-small-phone': '#️⃣ Sudoku on a small phone (320×568): the cover\'s demo board big enough to read, and the 9×9 board with its four buttons above the fold',
  'sudoku': '#️⃣ Sudoku: the game, on the home page, the search and new cups (D-517\'s way), launching 2026-11-11 at 21:00 Pacific',
  'memory': '👀 Memorice: the game, on the home page, the search and new cups (D-517\'s way); its launch date is the owner\'s to pick',
  'dominorama': '🎲 Dominorama: the game, on the home page, the search and new cups (D-517\'s way); prepared, not launched: the owner picks the date',
  'croc': '🐸 Croc!: the game, on the home page, the search and new cups (D-517\'s way); prepared, not launched: the owner picks the date',
  'no-double-tap-zoom': '👆 Games: a double tap no longer zooms the page (iPhone)',
  'browser-lang': '🌐 First visit in the browser\'s language (English or Portuguese), not always Spanish (D-536)',
  'shinobi-skip': '🥷 Shinobi: a secret skip: a stick past the next pillar onto the one after it does not fall; «¡Salto ninja!» and two bridges +1 (never a flag\'s bonus), and the pillars past the target show no flag',
  'shinobi-light-fx': '🥷 Shinobi: lighter glows on a perfect (no live blur), so Firefox keeps its frames',
  'babel-tally': '🗼 Babel: the score adds itself up on the end screen, floors + bonuses = points, with its show',
  'word-in-words': '🔤 Home page: Toque y Fama: Palabra gets its own card under the 🔤 Palabras filter (only there: with no filter, Toque y Fama\'s page still picks the number or the word, #767)',
  'share-tagline': '🎮 Share messages: a game\'s invite, link or result adds one line with the game\'s tagline, so whoever gets it knows what the game is about',
  'cover-share': '📤 Game covers: a share button in the top bar sends the game\'s link with one line about it',
  'vibration-setting': '📳 Profile: a «Vibración» switch in ⚙️ Preferencias that turns vibration off in every game, on this phone',
  'cloud-quiet': '☁️ Offline mode: the home page\'s cloud shows only while storing or when files are missing; the profile\'s ⚙️ always has a «Juegos sin señal» row with the state',
  'settings-in-profile': '⚙️ Sound and language only in the profile\'s ⚙️: game covers and every other bar drop 🔊 and the flags (the home page keeps its language)',
  'extended-offline': '📴 Extended offline mode: on the home page a still plate, 📴 over «SIN CONEXIÓN», takes the place of the dancing emoji (a tap opens the offline sheet) and a line at the bottom says how many games wait to upload; every other page has no sticker, only the Candlelight palette',
  'offline': '📴 Offline mode: the app stores the offline-capable games on the phone and opens them with no signal (D-538, PR 2 of 8)',
  'news-once': '📣 Each piece of news told once: no home window on a visit from a notification, no splash for games already played, an ended cup seen on its board is not recapped again (D-546)',
  'routes-hint': '🚇 Broken Routes: a 💡 Hint button on its own page (one player, never La Copa) marks one rectangle of a shortest solution, −3 points each (#1381)',
  'bridges-hint': '🚅 Train on the Edge: a 💡 Hint button beside Undo on its own page (one player, never La Copa or Uno al día) lays one beam of the known bridge as a ghost to keep, −3 points each (#1900)',
  'tango-time': '☀️ Tango on its own, in Uno al día and in the cups created while on (D-607): the time scores as in Queens, mistakes cost nothing, a hint adds 15 s',
  'uad-skip-end': '📅 Uno al día: Shinobi and Aletazo go straight to the result, without their own end screen',
  'mistakes-rule': '❌ Logic puzzles: what a mistake costs, in one line under the title while playing (Reinas and Tango nothing, in La Copa too; Conexiones −5…)',
  'wobbles': '⚖️ Tembleque: the game, on the home page, the search and Rankings (D-517\'s way; not La Copa or Uno al día, the owner, 2026-11-21); prepared, not launched: the owner picks the date',
  'wobbles-how': '⚖️ Tembleque: how to play on the cover, with each level\'s moving pictures (its start card moved there, the old three lines gone), and a level opens straight on 3, 2, 1, ¡A jugar!',
  'drift': '🛞 Derrape: the game, on the home page, the search and Rankings (D-517\'s way; La Copa and Uno al día wait for its cup version); prepared, not launched: the owner picks the hour',
  'photon': '💫 Fotón: the game, on the home page, the search and Rankings (D-517\'s way; La Copa and Uno al día wait for a version of their own); prepared, not launched: the owner picks the hour',
  'photon-cost-pop': '💫 Fotón: what a hint, a failed Encender or a skip costs pops out where it was paid («−0:20» from the hint\'s cell, «−0:10» from the star left dark, «−0:30» from the board), rises and fades, as Mario\'s 1-UP',
  'wobbles-cheers':'⚖️ Tembleque: a balanced drop says one of nine cheers (¡Impecable!, ¡Clavado!, ¡Bravo!…), never the same twice in a row, instead of always ¡Perfecto!',
  'blackjack-felt': '♠️ Blackjack: a felt table, bigger fanned cards with corner indices, the bet as a chip, the shoe as a bar with its red card, each hand\'s result as a stamp',
  'pm-pick-brush': '🖌️ Pintaminas: a game starts with no brush chosen; a tap on the board first asks to pick one, so nobody paints by mistake',
  'cover-dialogs': '🎮 Game covers: under Empezar, Instrucciones and Entrar (or your name) open as dialogs, the rankings open below; no «Volver al menú» and no game name chip on top, ‹ Menú as tall as the icons',
  'splash-lock': '🎉 Splash: while a news window is chosen and open, the page behind it does not scroll (up, down or sideways) and takes no tap, so nothing breaks the show',
  'install-invite': '📲 Install the app: «Instala Juegos de Salón» in an iridescent card that waits for a first finished game, a ✕ that snoozes 14 then 60 days, an invitation from the top a moment after a game (once a week), iPhone steps that draw Safari\'s buttons with an arrow at its toolbar, and a 📲 tile in the home footer',
  'solo-result-today-card': '📅 A game played on its own: under its result, Uno al día\'s ticket (its card in small, «📅 Uno al día», the month, «▶ Jugar hoy») with a line by the player\'s place in the month, for whoever has not played today\'s Uno al día yet; never in La Copa or in Uno al día itself (#1597)',
  'year-cup-prize': '🥂 The open New Year\'s cup has a prize: a gold achievement only its champion gets, «Campeón de Año Nuevo», on offer in the profile while the cup is on, and a window that hands it over (`/?recap=prize-demo` previews it)',
  'open-cup-invite': '🥂 The open New Year\'s cup: whoever comes in from noon on December 25 to December 30 and is not in it is invited to join, on La Copa\'s card, under a game\'s result, in the first-visit welcome, at La Copa\'s entrance and on another cup\'s board (`?invite=demo` previews it)',
  'lab-ready': '✅ Labs: lab use of each flag is counted, and its card says when it is ready to 🚀 (D-528)',
};

/**
 * Flags whose card went to La Bodega as 💤 No prosperó (D-593): no switch in the T tab, which is for what is
 * still being tried. Not a launched flag (*all*), which already has none (D-567). `public/labs/listed.test.mjs`
 * keeps it equal to the 💤 cards of La Bodega that have a row in FLAGS.
 */
export const PARKED = new Set(['bn-salva', 'lab-ready', 'home-carousels-sheet']);

/**
 * When a flag in *lab* is ready to publish (D-528): at least `completions` finished loads by at least
 * `keys` different lab keys over at least `days` days, with at most `errors` loads that failed, all
 * since the flag was last switched. `tools/agents/lab-ready.mjs` applies it; a row of READY_BY
 * overrides it for one flag (a screen few reach asks for less, a big change for more).
 */
export const READY = { completions: 5, keys: 2, days: 3, errors: 0 };
export const READY_BY = {};
