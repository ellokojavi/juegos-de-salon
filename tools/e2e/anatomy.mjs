/**
 * The anatomy of a cover and of a result screen (C-22, D-639): the same blocks, in the same order, in every
 * game. Measured on the page as it renders, never by reading the code: a cover that calls the right module
 * and still shows its steps open (Gemelos, Críptico and Canica cósmica did, 2026-12-08) fails here.
 *
 *   coverAnatomyOff   an expression for a cover: the ids of the COVER rules it breaks, as JSON
 *   resultAnatomyOff  the same for a result screen, against RESULT
 *   judge(found, owed)  what is new (fails) and what was paid (its debt entry goes), for a ratchet
 *   checkResult(b, game)  for a game's play script, on its result screen: prints ✓ or ✗ and returns the failures
 *
 * Who runs it: landing-fold.mjs on every game's cover (every game with an `intro` in paths.mjs, C-21);
 * a lab game's play script on its result (public/labs/canons.test.mjs asks for it); look.mjs prints both
 * for the screen it looks at. What the games older than the rule still break is docs/anatomy-debt.json:
 * a ratchet, each list only shrinks.
 */
import { readFileSync } from 'node:fs';
import { parkedInRepo } from '../generators/lab-canons.mjs';

/** The cover's rules, in the order of its blocks. The canon (docs/canons/C-22.md) says each one whole. */
export const COVER = {
  title: 'the game\'s name once, in the display font (.display)',
  icon: 'the game\'s icon with its title, once: above it, or beside it under an animation; never two',
  'stage-first': 'the animation (the stage) is the first block, above the title',
  tagline: 'one line under the title saying what the game is',
  start: 'one yellow start button, or the list of modes, as the only main action',
  dialogs: 'the row «📖 Instrucciones · 👤 Entrar» right under the start',
  'steps-folded': 'no steps in sight on the cover: they open from «📖 Instrucciones»',
  ranking: 'its ranking open on the cover, under the row',
  account: '«👤 Entrar» in the row, since the game has a ranking',
  footer: 'the site footer last, with the feedback option',
  order: 'title → start → Instrucciones · Entrar → ranking → footer, top to bottom',
};

/** The result's rules. C-19 says what a result offers; C-22 where each block goes. */
export const RESULT = {
  hero: 'the result first: .result-hero with the icon or trophy, the title and the score',
  'one-primary': 'one yellow button, the main action (none in Uno al día, whose card carries the actions)',
  exits: 'the exits from fin.js (#fin-salidas), under the main action',
  'one-share': 'one share button',
  'in-sight': 'the main action and the exits show without scrolling',
  'no-open-detail': 'the long detail folded (details.panel) or after the exits',
  'ranking-last': 'the ranking after the exits and the detail',
  order: 'result → save → actions → exits → detail → ranking → feedback, top to bottom',
};

/* Runs in the page. Self-contained: it is sent as text. */
function coverInPage() {
  const root = document.querySelector('.screen.active') || document.querySelector('.app') || document.body;
  const box = e => e.getBoundingClientRect();
  const seen = e => { const s = getComputedStyle(e), r = box(e); return e.getClientRects().length > 0 && r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const chrome = '.topbar, header, footer, .pie-sitio, .hoja-capa, dialog, #tester-ribbon, #handoff, #cover';
  const all = sel => [...root.querySelectorAll(sel)].filter(e => seen(e) && !e.closest(chrome));
  const off = [];

  // Title: the first display heading that is not inside a button or a card
  const titles = all('.display').filter(e => !e.closest('button, a, .panel, .mode, .notice'));
  const title = titles[0];
  if (!title || titles.filter(e => box(e).top < box(title).bottom + 4 && e !== title && !title.contains(e) && !e.contains(title)).length) off.push('title');
  const t = title ? box(title) : null;

  // Main action: the yellow button; without one, the list of modes
  const yellow = all('.btn--yellow').filter(e => !e.closest('.panel, details, #resume-slot'));
  const modes = all('.mode, .opcion-modo');
  const main = yellow.length ? yellow : modes;
  if (!(yellow.length === 1 || (!yellow.length && modes.length))) off.push('start');
  const mainTop = main.length ? box(main[0]).top : Infinity, mainBottom = main.length ? box(main[main.length - 1]).bottom : -Infinity;

  // The stage: a picture that plays itself, wide, above the start
  const stage = all('canvas, video, .demo, figure, [class*="portada"]:not(.portada-acciones):not(.portada-ventana)')
    // not a wrapper that holds the title too (a cover's own `.portada` box): the picture itself
    .filter(e => box(e).width >= 150 && box(e).height >= 90 && box(e).top < mainTop && !e.closest('button, .mode, .panel') && !(title && e.contains(title)))[0];
  if (stage && t && box(stage).top > t.top) off.push('stage-first');

  // Icon: an emoji or a small drawing touching the title, above it or on its line
  if (t) {
    const emoji = /^[\p{Extended_Pictographic}\p{Emoji_Component}️‍]+$/u;
    const drawn = 'img, svg, [class*="logo"], [class*="icon"]';
    const cand = all(`${drawn}, span, i, b`).filter(e => !e.closest('button, a, .mode, .panel, .notice') && e !== title && !e.contains(title) && (
      e.matches(drawn) ? box(e).height <= 130 && (box(e).width <= 130 || !e.children.length)
        : !e.children.length && emoji.test(e.textContent.trim()) && !/^[0-9#*]+$/.test(e.textContent.trim())));
    const near = cand.some(e => { const r = box(e), mid = (r.top + r.bottom) / 2;
      const beside = mid > t.top - 6 && mid < t.bottom + 6 && (r.right <= t.left + 12 || r.left >= t.right - 12 || title.contains(e));
      // above: its middle over the title and its foot no more than 48 px from it (an emoji's line box may dip into the title's)
      const above = mid < t.top && r.bottom >= t.top - 48;
      return beside || above; });
    const inside = /\p{Extended_Pictographic}/u.test(title.textContent) || title.querySelector('img, svg');
    // Never two on the title's line: the game's own and one more (eight covers showed two, 2026-12-10)
    const onLine = cand.filter(e => { const r = box(e), mid = (r.top + r.bottom) / 2; return mid > t.top - 6 && mid < t.bottom + 6; })
      .filter((e, i, all) => !all.some(o => o !== e && o.contains(e)));
    if ((!near && !inside) || onLine.length > 1) off.push('icon');
  }

  // Tagline: a sentence between the title and the start, not a credit (a credit carries a link)
  if (t) {
    const line = all('p, .lead, [class*="lema"]').some(e => { const r = box(e), s = e.textContent.trim();
      return s.length >= 12 && !e.querySelector('a') && !e.closest('button, .mode, .panel, .notice, details') && r.top >= t.bottom - 6 && r.bottom <= mainTop + 2; });
    if (!line) off.push('tagline');
  }

  // Instrucciones · Entrar, right under the start
  const row = all('.portada-acciones')[0], inst = row && row.querySelector('#btn-instrucciones'), acct = row && row.querySelector('#btn-cuenta');
  if (!row || !inst) off.push('dialogs');
  // Steps in sight: a list of two or more lines inside a card of the cover
  if (all('.panel ol, .panel ul').some(l => !l.closest('.rk-ranking, .rk-jugador') && [...l.children].filter(seen).length >= 2)) off.push('steps-folded');

  const ranks = all('.rk-ranking');
  if (!ranks.length) off.push('ranking');
  else if (!acct) off.push('account');

  const foot = [...document.querySelectorAll('.pie-sitio')].filter(seen)[0];
  if (!foot || !/💬/.test(foot.textContent)) off.push('footer');

  // Order, for the blocks that are there
  const tops = [t && t.top, main.length ? mainTop : null, row && box(row).top, ranks.length ? box(ranks[0]).top : null, foot && box(foot).top].filter(v => v != null);
  const rowLate = row && main.length && box(row).top < mainBottom - 2;
  if (tops.some((v, i) => i && v < tops[i - 1] - 2) || rowLate) off.push('order');
  return JSON.stringify(off);
}

function resultInPage() {
  const root = document.querySelector('.screen.active') || document.querySelector('.app') || document.body;
  const box = e => e.getBoundingClientRect();
  const seen = e => { const s = getComputedStyle(e), r = box(e); return e.getClientRects().length > 0 && r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const chrome = '.topbar, header, footer, .pie-sitio, .hoja-capa, dialog, #tester-ribbon, #handoff, #cover, .confetti';
  const all = sel => [...root.querySelectorAll(sel)].filter(e => seen(e) && !e.closest(chrome));
  const top = e => box(e).top + scrollY, bottom = e => box(e).bottom + scrollY;
  const off = [];
  const today = !!all('.uad-tarjeta, #uad-tarjeta, .uad-card')[0] || /[?&]today\b/.test(location.search);

  const hero = all('.result-hero')[0];
  const blocks = all('.btn, .panel, details, .rk-ranking, .score-big').filter(e => !hero || !hero.contains(e));
  if (!hero || blocks.some(e => bottom(e) <= top(hero) + 2)) off.push('hero');

  const yellow = all('.btn--yellow').filter(e => !e.closest('.uad-fin, .panel, details'));
  if (today ? yellow.length > 1 : yellow.length !== 1) off.push('one-primary');
  const exits = all('#fin-salidas')[0], exit = exits && [...exits.querySelectorAll('a.btn, button.btn')].filter(seen)[0];
  if (!today && (!exit || (yellow[0] && top(exit) < bottom(yellow[0]) - 2))) off.push('exits');
  if (all('button, a').filter(e => /share|compartir/i.test(e.id) && !e.closest('.uad-fin')).length > 1) off.push('one-share');
  if ([yellow[0], exit].some(e => e && bottom(e) > innerHeight + 1)) off.push('in-sight');

  // The long detail: a card that is not the ranking, the save offer or the day's ticket, between the hero and the exits
  const limit = exit ? top(exit) : yellow[0] ? top(yellow[0]) : Infinity;
  const tall = all('.panel, details[open], table').filter(e => !e.closest('.rk-ranking, .rk-guardar, .rk-contar, .rk-jugador, .uad-fin, .result-hero') && !e.matches('details:not([open])'));
  if (tall.some(e => box(e).height > 120 && hero && top(e) >= bottom(hero) - 2 && bottom(e) <= limit + 2)) off.push('no-open-detail');
  const rank = all('.rk-ranking')[0];
  if (rank && exit && top(rank) < bottom(exit) - 2) off.push('ranking-last');

  const save = all('.rk-guardar-btn')[0];
  const seq = [hero && top(hero), save && top(save), yellow[0] && top(yellow[0]), exit && top(exit), rank && top(rank)].filter(v => v != null && v !== false);
  if (seq.some((v, i) => i && v < seq[i - 1] - 2)) off.push('order');
  return JSON.stringify(off);
}

export const coverAnatomyOff = `(${coverInPage.toString()})()`;
export const resultAnatomyOff = `(${resultInPage.toString()})()`;

// A hub is not a game's cover: La Copa's home, Duels, Uno al día
const HUBS = new Set(['copa', 'duels', 'today', 'labs/daily-score']);
let parked = null;
/** Is this landing (a paths.mjs key and its route) a game's cover the canon measures? Not a hub, not a lab game parked in La Bodega. */
export const measuresCover = (game, route) => !HUBS.has(game) && !(route.startsWith('labs/') && (parked ??= parkedInRepo()).includes(route.split('/')[1]));

const DEBT = new URL('../../docs/anatomy-debt.json', import.meta.url);
/** The debt as { cover: { <paths.mjs key>: [rule…] }, result: { <key>: [rule…] } }. */
export const anatomyDebt = () => { const d = JSON.parse(readFileSync(DEBT, 'utf8')); return { cover: d.cover || {}, result: d.result || {} }; };

/** A ratchet's verdict: `fail` is what the screen breaks and does not owe; `paid` is what it owes and no longer breaks. */
export const judge = (found, owed = []) => ({ fail: found.filter(r => !owed.includes(r)), paid: owed.filter(r => !found.includes(r)) });

/** The lines to print for one screen: ✗ per new break, ✗ per paid debt (the entry must go), else one ✓. */
export function report(kind, game, found, owed = []) {
  const RULES = kind === 'cover' ? COVER : RESULT, { fail, paid } = judge(found, owed);
  const lines = [
    ...fail.map(r => `✗ ${game} · ${kind} anatomy (C-22): ${r}: ${RULES[r] || r}`),
    ...paid.map(r => `✗ ${game} · ${kind} anatomy: it has «${r}» now, remove it from docs/anatomy-debt.json (the debt only shrinks)`),
  ];
  return { failures: lines.length, lines: lines.length ? lines : [`✓ ${game} · ${kind} anatomy (C-22)${owed.length ? `, still owing ${owed.join(', ')}` : ''}`] };
}

/** For a game's play script, once its result is on screen: checks it against the canon and its debt. */
export async function checkResult(b, game) {
  const found = JSON.parse(await b.evaluate(resultAnatomyOff));
  const r = report('result', game, found, anatomyDebt().result[game]);
  r.lines.forEach(l => console.log(l));
  return r.failures;
}
