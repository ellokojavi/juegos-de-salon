// The lab flag solo-result-compact (C-22, C-19): with it on, the solo results of Línea de Tiempo (Línea Relámpago),
// Toque y Fama and Ahorcado are short enough for «Crear perfil y subir mi puntaje» to go above the actions with the
// way out still in sight: «Cambiar modo» beside «Volver al menú», the folded detail after them, and on a short phone
// the trophy beside the title; and Generala's offer goes up at 320 px, where it had the room. Measured on the page
// at 390×812 and 320×568 (LANGS=es,en,pt for the three languages); off, the result is as the game built it.
// Usage: node tools/e2e/solo-result-compact.mjs /tmp/solo-result-compact
import { output } from './output.mjs';
import { launch, sleep } from './cdp.mjs';
import { resultAnatomyOff } from './anatomy.mjs';
import { PATHS } from './paths.mjs';
const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output('/tmp/solo-result-compact');
const LANGS = (process.env.LANGS || 'es').split(',');
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? '✓' : '✗'} ${what}`); if (!ok) bad++; return ok; };
// [paths.mjs key, its page, name, its result's screen in paths.mjs, whether compactResult makes it shorter, only at 320 px]
const GAMES = [
  ['linea-de-tiempo', `${SITE}/timeline/`, 'Línea de Tiempo', 'solo-result', true, false],
  ['toque-y-fama', `${SITE}/bulls-and-cows/`, 'Toque y Fama', 'solo-result', true, false],
  // These two had the offer above at 390 px already; 320×568 is where it stayed below
  ['ahorcado', `${SITE}/hangman/`, 'Ahorcado', 'result', true, true],
  // Generala had the room at 320 px too and kept the offer below: the move was measured while the screen slid in
  ['generala', `${SITE}/generala/`, 'Generala', 'final', false, true],
];
const SIZES = [[390, 812], [320, 568]];
// The result's «play again», and the step of the game's walk a second game starts from
const AGAIN = { 'linea-de-tiempo': `document.getElementById('btn-solo-otra').click()`, ahorcado: `document.querySelector('#result-actions .btn--yellow').click()` };
const AGAIN_FROM = { 'linea-de-tiempo': 2, ahorcado: 3 };

/**
 * Plays the game's solo result of paths.mjs on a fresh phone. The walk's fixed pauses are short on a slow run
 * (Línea Relámpago's nine moves, Ahorcado's reveal), so a step that found nothing to tap yet is not the end: for up
 * to 20 s, «Ver resultado» is tapped as soon as it shows, until the result's way out is on screen.
 */
async function result(b, [game, url, , screen], lang) {
  await b.go(url, 600);
  await b.evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); 1`);
  await b.go(url, 1500);
  // The walk without its bare pauses (`1`): what they wait for is waited for below
  for (const s of PATHS[game][screen].filter(s => String(s).trim() !== '1')) { await b.evaluate(`(()=>{ try { ${s} } catch (_) {} return 1})()`); await sleep(600); }
  return atResult(b);
}
/** Waits for the result, for up to 20 s, tapping «Ver resultado» as soon as it shows. */
async function atResult(b) {
  for (let i = 0; i < 50; i++) {
    // On screen, and at rest: the offer to save moves up once the screen's slide has ended
    if (await b.evaluate(`!!document.querySelector('.screen.active #fin-salidas')?.getClientRects().length`)) { await sleep(900); await b.settle(600); return true; }
    await b.evaluate(`(()=>{ for (const f of document.querySelectorAll('#btn-fin, #handoff:not([hidden]) button')) if (f.getClientRects().length) f.click(); return 1})()`);
    await sleep(400);
  }
  return false;
}
/** What the result looks like: the rules it breaks, and where its pieces are. */
const measure = b => b.evaluate(`(() => {
  const scr = document.querySelector('.screen.active'), top = s => { const e = scr.querySelector(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top) : null; };
  const bottom = s => { const e = scr.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom) : null; };
  return JSON.stringify({ off: JSON.parse(${resultAnatomyOff}), save: top('.rk-guardar-btn'), yellow: top('.btn--yellow'), exit: top('#fin-salidas .btn'), exitBottom: bottom('#fin-salidas .btn'),
    detail: top('details.replay'), saves: [...scr.querySelectorAll('.rk-guardar-btn')].filter(x => x.getClientRects().length).length, row: !!scr.querySelector('.result-row'), short: scr.classList.contains('result-short'), height: innerHeight,
    below: [...scr.querySelectorAll('.btn')].filter(x => x.getClientRects().length && x.getBoundingClientRect().bottom > innerHeight).map(x => x.textContent.trim().slice(0, 18)) });
})()`).then(JSON.parse);

/** Where the compact row's pieces and Uno al día's ticket are. */
const ticket = b => b.evaluate(`(() => {
  const scr = document.querySelector('.screen.active'), box = s => { const e = scr.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
  return JSON.stringify({ row: box('.result-row'), mode: box('.result-row > .btn'), exit: box('#fin-salidas .btn'), ticket: box('.result-row + .uad-fin'), inside: !!scr.querySelector('.result-row .uad-fin'), height: innerHeight });
})()`).then(JSON.parse);

for (const [width, height] of SIZES) {
  const b = await launch({ dir: `${OUT}/p-${width}`, out: OUT, width, height, clock: true });
  // Off: the result as the game built it, its buttons one under the other
  if (width > 320) {
    b.flags({ 'solo-result-compact': 'off' });
    if (await result(b, GAMES[1], 'es')) check(!(await measure(b)).row, `${width}×${height} · flag off: Toque y Fama's result keeps its buttons one under the other`);
    else check(false, `${width}×${height} · flag off: Toque y Fama's solo result was reached`);
  }

  b.flags({ 'solo-result-compact': 'all' });
  for (const G of GAMES.filter(g => width === 320 || !g[5])) for (const lang of LANGS) {
    const [game, , name, , compact] = G;
    const at = `${width}×${height} · ${lang} · ${name}`;
    if (!(await result(b, G, lang))) { check(false, `${at}: its solo result was reached`); continue; }
    const m = await measure(b);
    if (compact) check(m.row && (m.detail == null || m.detail > m.exit), `${at}: «Cambiar modo» beside the way out, the folded detail after them`);
    check(!m.off.includes('order') && m.save != null && m.save < m.yellow, `${at}: «Crear perfil» above the actions${m.off.includes('order') ? ' (order)' : ''}`);
    check(!m.off.includes('in-sight') && m.exitBottom <= m.height, `${at}: the main action and the way out in sight (the exit ends at ${m.exitBottom} of ${m.height})`);
    check(!m.off.length, `${at}: the result is the canon's${m.off.length ? ` (${m.off.join(', ')})` : ''}`);
    check(!m.below.length, `${at}: no button of the result below the fold${m.below.length ? ` (${m.below.join(', ')})` : ''}`);
    await b.shot(`${game}-${width}-${lang}`);
    // A second game on the same screen: Línea Relámpago's record line is longer then (two lines at 320 px), and
    // Ahorcado once kept the first game's offer beside the new one
    if (width === 320 && lang === LANGS[0] && AGAIN[game]) {
      await b.evaluate(`(()=>{ ${AGAIN[game]} ; return 1})()`); await sleep(800);
      const play = PATHS[game][G[3]].filter(s => String(s).trim() !== '1').slice(AGAIN_FROM[game]);
      for (const s of play) { await b.evaluate(`(()=>{ try { ${s} } catch (_) {} return 1})()`); await sleep(600); }
      await sleep(1500);
      if (!(await atResult(b))) { check(false, `${at}: its second result was reached`); continue; }
      const m2 = await measure(b);
      check(m2.saves === 1 && m2.save != null && m2.save < m2.yellow && m2.exitBottom <= m2.height && !m2.off.length,
        `${at}, second game: one «Crear perfil», above the actions, the way out in sight (ends at ${m2.exitBottom} of ${m2.height}${m2.off.length ? `; ${m2.off.join(', ')}` : ''}; ${m2.saves} offer${m2.saves === 1 ? '' : 's'})`);
      await b.shot(`${game}-${width}-${lang}-again`);
    }
  }
  // With Uno al día's ticket under the exits too (flag solo-result-today-card, on for all like this one): the two
  // once met only in production, where the ticket, inside the exits' half of the row, was squeezed to a column and
  // stretched «Cambiar modo» to its height. The ticket takes its own full line under the row.
  b.flags({ 'solo-result-compact': 'all', 'solo-result-today-card': 'all' });
  for (const G of GAMES.filter(g => g[4])) {
    const at = `${width}×${height} · ${LANGS[0]} · ${G[2]} · with the Uno al día ticket`;
    if (!(await result(b, G, LANGS[0]))) { check(false, `${at}: its solo result was reached`); continue; }
    let t = null;
    for (let i = 0; i < 20 && !t?.ticket; i++) { await sleep(300); t = await ticket(b); }
    if (!check(!!t?.ticket, `${at}: the ticket shows under the row, not inside its half`)) continue;
    check(!t.inside && Math.abs(t.ticket.w - t.row.w) <= 1 && t.ticket.top >= t.exit.bottom, `${at}: the ticket takes the row's full width, under the way out (${t.ticket.w} of ${t.row.w} px)`);
    check(Math.abs(t.mode.h - t.exit.h) <= 1 && Math.abs(t.mode.w - t.exit.w) <= 1 && t.mode.top === t.exit.top, `${at}: «Cambiar modo» and the way out are two equal halves (${t.mode.w}×${t.mode.h} and ${t.exit.w}×${t.exit.h})`);
    check(t.exit.bottom <= t.height, `${at}: the way out in sight (ends at ${t.exit.bottom} of ${t.height})`);
    await b.shot(`${G[0]}-${width}-ticket`);
  }
  b.flags({ 'solo-result-today-card': 'off' });
  check(!b.errors.length, `${width}×${height}: no console errors${b.errors.length ? `: ${b.errors[0].slice(0, 160)}` : ''}`);
  b.close();
}
process.exit(bad ? 1 : 0);
