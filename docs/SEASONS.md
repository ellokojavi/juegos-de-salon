# Seasonal templates (D-457)

Small nods to a date (Halloween, Thanksgiving, Christmas, New Year, Fiestas Patrias…) that dress **every
page of the site, the games included** (D-622, amending D-457): the palette, the favicon and
what falls reach every page; what moves across the screen (`flyby`, `peek`, `strut`, `scares`) stays on
the home page, where nobody is mid-play. Every page gets it from `tester-boot.js`, which `vigia.js`
already puts on every page but the panel: a new page or game needs nothing to take the skin.

**Nothing moves behind a board** (flag `clear-board`, in the lab; D-653): while a game is on (`back-guard.js` marks `<html>`
with `data-en-juego`), what falls and the background's coloured dots fade out and rest, and come back with the result. The
palette, the favicon and the snowbank stay. `base.css` and `season.css` do it: a new season needs nothing.

**First paint.** `season.js` runs after the page is drawn, so a skin's background used to arrive late and the old
one flashed. When a public skin loads on its own days, `season.js` keeps its `--fondo` on the phone
(`juegos-de-salon:season-guess`, with its from/to dates) and `vigia.js`, in every page's head, puts it on `<html>`
before the first paint while today is in those days; `season.js` then confirms it or forgets it (a page with no
skin today, a lab skin without a lab key). Not with `?test`, `?season=` or in the panel (2026-11-25).

## The pieces

| File | What it holds |
|---|---|
| `public/assets/season/templates.js` | `TEMPLATES`: one row per date, the only thing a new season edits besides its css |
| `public/assets/season/<id>.css` | that date's palette (`--fondo`) and the drawing of its corner (`.season-<id> .season-corner`) |
| `public/assets/js/season.js` | the engine: picks today's template, puts `season season-<id>` on `<html>`, loads the css, draws the favicon and the touches |
| `public/assets/css/season.css` | the touches every template shares: where each one sits and how it moves |
| `public/assets/js/season.test.mjs` | checks the dates, the fields, that no two templates share a day, and that `tester-boot.js` loads `season.js` (every page) |
| `public/assets/js/issue-2413.test.mjs` | checks that no skin's `@keyframes` animates anything but `transform`, `translate`, `rotate`, `scale` or `opacity`, and that no skin css carries a `filter` |

## A template's fields

Only `from`, `to` and `public` are required; a template shows only the touches it names.

| Field | Example | What it does |
|---|---|---|
| `from`, `to` | `'10-26'`, `'10-31'` | the days it is on, `MM-DD`, both included, on the player's calendar; may cross New Year (`'12-31'` → `'01-01'`) |
| `ends` | `'12:00'` | on its last day (`to`) it goes away at that hour, on the player's clock (Christmas ends at noon on the 25th); the panel shows it |
| `public` | `false` | `false`: in the lab, it never turns on by its dates, not even for a lab key; only its preview (`?season=<id>`, the panel's Live Preview) shows it, to a lab key holder (D-623). Going out to everyone is `true` |
| `built` | `'2026-10-26'` | the lab bar's order (D-399) |
| `css` | `new URL('halloween.css', import.meta.url).href` | its stylesheet, written as a literal `new URL` so the e2e scope follows it (D-391) |
| `icon` | `{ emoji: '🎃', colors: ['#ff7a1a', '#5b1fb8'] }` | the tab's favicon, drawn in place like `assets/icon.svg` (the installed app's icon does not change) |
| `hero` | `['🎃', '👻']` | take turns with the home page's 🎲 cycle |
| `motes` | `['🦇', '👻']` (only what floats or flies) | one background particle in three becomes one of these (on pages that draw them: today the home page) |
| `flyby` | `'🦇'` | crosses the home page once per visit, right to left (the emoji faces left) |
| `scares` | `['💀', '🕷️', '👀', '🧟']` | a big fright on the home page 8 s after it opens and then every 40 s, a random one but never the same twice in a row: 💀 looms from the right, 🕷️ scuttles across, 👀 blink in the dark, 🧟 shambles up from below |
| `peek` | `{ emoji: '👻', chance: 1 / 15 }` | now and then rises from the bottom left edge of the home page and hides |
| `fall` | `{ emojis: ['🍂', '🍁'], count: 7, pace: [15, 24], sway: 10 }` | things that never stop falling, behind the page (they never cross a text or a button), on the home page and Rankings: `count` at a time, `pace` seconds from top to bottom, swaying `sway` px |
| `strut` | `{ emoji: '🦃', count: 1, every: 40000 }` | a line of `count` walks along the bottom of the home page, right to left, behind the page (seen through the cards, never over a game's icon, the owner's call), 3 s after it opens and then every `every` ms |
| `fall.flakes` | `14` | with `fall`: that many plain dots fall between the emojis, a little slower (the template's css draws `.season-flake`); `count` + `flakes` stays ≤ 30 |
| `drift` | `true` | a soft snowbank along the bottom edge, behind the page, drawn by the template's css (`.season-<id> .season-drift`) |
| `visits` | `['🎅', '🐧', '🎁']` | the friendly cousins of `scares`, on the home page 8 s after it opens and then every 40 s, never the same twice in a row: 🎅 leans in diagonally from the bottom right corner and nods, 🐧 belly-slides across the bottom, 🎁 floats down on a balloon; 3 to 6 s each, no taps |
| `corner` | `true` (no template uses it: the top bar's pills sit there on every page, D-622) | a decoration in the top right corner, drawn by the template's css |

## Adding one

1. A row in `TEMPLATES` with `public: false`, and its `<id>.css` next to it if it has a palette or a corner.
2. Look at it any day with `?season=<id>` (the home page's lab bar has a box per template); the rare
   touches (the peek) show every time there. While the template is `public: false` the parameter still
   needs a lab key (localhost counts as one); `?season=off` turns today's template off.
3. A card in `/labs/` for the template (`#seccion-<id>`, in *Mejoras en prueba*, with a button to `../?season=<id>`; Halloween's launched one is `#seccion-temporadas`), with its dates and what it does.
4. When the owner approves it, `public: true`. It turns itself on and off every year from then on.

## Moving or skipping one without a PR (D-477)

The panel's 📣 Campaigns → 🎨 Skins lists every template: *Every year* (its own days, the default),
*These days* (a start and an end date) or *Off*. It is saved to Firebase `controls/skins/<id>` and the
home page reads it before choosing (`public/assets/js/controls.js`, `seasonOf(date, templates, controls)`);
`?season=<id>` and `?test` still win over it.

**Cheap on a phone** (#2413): a skin runs on every page, all the time, over the games. Its `@keyframes` animate only
`transform`, `translate`, `rotate`, `scale` and `opacity` (a margin or `right` lays the whole page out again on every
frame), and nothing in a skin's css carries a `filter` (a glow is a `text-shadow` or `box-shadow`). Checked by
`public/assets/js/issue-2413.test.mjs`.

Rules: nothing takes a tap or covers a button (`pointer-events: none`), nothing is text the player
reads (so nothing to translate), nothing moves under `prefers-reduced-motion`, and `?test` keeps it
off so the scripts and screenshots do not change.
