// #️⃣ Sudoku, out of the lab (D-517's way), end to end at its standalone page /sudoku/: the waiting room
// with the drawn icon, the demo board solving itself and the level lever; Empezar through the countdown to
// the 6×6 board; a wrong digit in red costs 10, a hint fills a cell (−15), the board filled through the hook
// ends the game, and «Ver resultado» gives the score with its breakdown and share card. Then the lever up:
// the 9×9 board, the red-violet page, and giving up (0 points, the solution shown). The languages: the
// waiting room in en and pt. At 320 px nothing scrolls sideways. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/sudoku-page');
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 375, height: 812 });
const ev = e => b.evaluate(e);
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
const noSideScroll = () => ev(`document.documentElement.scrollWidth <= innerWidth`);
const P = `window.__sudoku`;
const S = `${P}.state()`;

// Until its launch (flags/sudoku), the page sends a visitor home: the phone's copy of the flags says it is out
await b.go(`${SITE}/sudoku/?test`, 800);
await ev(`localStorage.setItem('juegos-de-salon:flags', JSON.stringify({ ...JSON.parse(localStorage.getItem('juegos-de-salon:flags') || '{}'), sudoku: { state: 'all' } })); localStorage.setItem('juegos-de-salon:flags-off', JSON.stringify({ 'sudoku-big-keys': true })); 1`);

// The waiting room, easy
await b.go(`${SITE}/sudoku/?test&lang=es`, 1500);
ok(await waitFor(`!!document.getElementById('btn-empezar')`), 'the waiting room has Empezar');
ok(await waitFor(`!!document.querySelector('.sd-portada .sd-logo') && document.querySelectorAll('.sd-demo .sd-dcell').length === 36`), 'with the drawn icon and the 6×6 demo board');
const cap0 = await ev(`document.getElementById('sd-demo-caption').textContent`);
await sleep(2100);
ok(await ev(`document.getElementById('sd-demo-caption').textContent`) !== cap0, 'the demo goes on by itself');
ok(await ev(`document.getElementById('btn-level')?.getAttribute('aria-checked') === 'false'`), 'the lever starts on easy');
ok(await ev(`!document.body.classList.contains('sd-hard')`), 'and the page is the usual night');
ok(await noSideScroll(), 'no sideways scroll in the waiting room');
await b.shot('01-lobby');

// The game, easy
await ev(`document.getElementById('btn-empezar').click(); 1`);
ok(await waitFor(`!!document.getElementById('sd-board') && !document.getElementById('cuenta') && !!${P}`, 9000), 'Empezar opens the board after the countdown');
ok(await ev(`document.querySelectorAll('#sd-board .sd-cell').length === 36 && document.querySelectorAll('#sd-pad .sd-key').length === 6`), 'a 6×6 board and a pad of 6');
ok(/100/.test(await ev(`document.getElementById('sd-puntos').textContent`)), 'the score starts at 100');
const i = await ev(`${S}.cells.findIndex(d => !d)`);
const wrong = await ev(`(${S}.solution[${i}] % 6) + 1`);
await ev(`document.querySelector('#sd-board .sd-cell[data-i="${i}"]').click(); document.getElementById('sd-key-${wrong}').click(); 1`);
ok(await ev(`document.querySelector('#sd-board .sd-cell[data-i="${i}"]').classList.contains('bad')`), 'a wrong digit turns red');
ok(/90/.test(await ev(`document.getElementById('sd-puntos').textContent`)) && /−10/.test(await ev(`document.getElementById('sd-line').textContent`)), 'and costs 10');
await ev(`document.getElementById('btn-hint').click(); 1`);
ok(/¿Seguro\?/.test(await ev(`document.getElementById('btn-hint').textContent`)), 'the hint asks twice');
await ev(`document.getElementById('btn-hint').click(); 1`);
ok(await waitFor(`${S}.hints === 1 && ${S}.cells[${i}] === ${S}.solution[${i}]`, 2000), 'the second tap fills the selected cell');
ok(/75/.test(await ev(`document.getElementById('sd-puntos').textContent`)), 'at 15 points');
await b.shot('02-game');
await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true }); await sleep(300);
ok(await noSideScroll(), 'no sideways scroll in the game at 320 px');
await b.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
await ev(`${P}.solveAllBut(0); 1`);
ok(await waitFor(`!!document.getElementById('btn-fin')`, 3000), 'the full board ends the game');
ok(/¡Resuelto!/.test(await ev(`document.getElementById('sd-sello').textContent`)), 'and says it is solved');
await ev(`document.getElementById('btn-fin').click(); 1`);
ok(await waitFor(`/75/.test(document.querySelector('#screen-resultado.active .score-big')?.textContent || '')`, 5000), 'the result: 75 points');
ok(/mal puesto/.test(await ev(`document.getElementById('explicacion')?.textContent || ''`)), 'the breakdown counts the wrong digit');
ok(/🟢 6×6/u.test(await ev(`document.querySelector('#screen-resultado pre.tarjeta')?.textContent || ''`)), 'the share card says the board');
ok(await noSideScroll(), 'no sideways scroll in the result');
await b.shot('03-result');

// Hard: the lever up, the 9×9 board, the page red-violet, and giving up
await b.go(`${SITE}/sudoku/?test&lang=es`, 1500);
await waitFor(`!!document.getElementById('btn-level')`);
await ev(`document.getElementById('btn-level').click(); 1`);
ok(await waitFor(`document.getElementById('btn-level')?.getAttribute('aria-checked') === 'true' && document.querySelectorAll('.sd-demo .sd-dcell').length === 81`), 'the lever up turns to hard: the 9×9 demo');
ok(await waitFor(`document.body.classList.contains('sd-hard')`, 2000), 'and the page red-violet');
await b.shot('04-lobby-hard');
await ev(`document.getElementById('btn-empezar').click(); 1`);
ok(await waitFor(`!!document.getElementById('sd-board') && !document.getElementById('cuenta') && document.querySelectorAll('#sd-board .sd-cell').length === 81`, 9000), 'hard plays a 9×9 board');
ok(await ev(`getComputedStyle(document.getElementById('sd-pad')).gridTemplateColumns.split(' ').length`) === 9, 'without its flag the pad is one row of nine');
await ev(`document.getElementById('btn-give-up').click(); document.getElementById('btn-give-up').click(); 1`);
ok(await waitFor(`!!document.getElementById('btn-fin') && /Te rendiste/.test(document.getElementById('sd-sello').textContent)`, 3000), 'giving up asks twice and ends the game');
ok(await ev(`[...document.querySelectorAll('#sd-board .sd-cell')].every(c => c.textContent)`), 'showing the solution');
await ev(`document.getElementById('btn-fin').click(); 1`);
ok(await waitFor(`/^0/.test(document.querySelector('#screen-resultado.active .score-big')?.textContent || '')`, 5000), 'given up, 0 points');

// Big keys on two rows (flag sudoku-big-keys): on 9×9, five keys and four centred under them, taller; 6×6 keeps one row
await ev(`localStorage.setItem('juegos-de-salon:flags', JSON.stringify({ ...JSON.parse(localStorage.getItem('juegos-de-salon:flags') || '{}'), 'sudoku-big-keys': { state: 'all' } })); localStorage.removeItem('juegos-de-salon:flags-off'); 1`);
await b.go(`${SITE}/sudoku/?test&lang=es`, 1500);
await waitFor(`!!document.getElementById('btn-level')`);
await ev(`document.getElementById('btn-level').getAttribute('aria-checked') === 'true' || document.getElementById('btn-level').click(); 1`);
await waitFor(`document.querySelectorAll('.sd-demo .sd-dcell').length === 81`);
await ev(`document.getElementById('btn-empezar').click(); 1`);
await waitFor(`document.querySelectorAll('#sd-board .sd-cell').length === 81 && !document.getElementById('cuenta')`, 9000);
ok(await ev(`(() => { const r = k => document.getElementById('sd-key-' + k).getBoundingClientRect(); return r(6).top > r(5).top && r(1).top === r(5).top && Math.abs((r(6).left + r(9).right) / 2 - (r(1).left + r(5).right) / 2) < 2; })()`), 'with its flag the pad is five keys, then four centred under them');
ok(await ev(`document.getElementById('sd-key-1').getBoundingClientRect().height >= 48`), 'and each key is at least 48 px tall');
ok(await ev(`document.getElementById('sd-board').classList.contains('sd-board--big')`), 'and the digits on the board are bigger');
await b.shot('05-big-keys');

// The languages
for (const [lang, start] of [['en', /Start/], ['pt', /Começar/]]) {
  await b.go(`${SITE}/sudoku/?test&lang=${lang}`, 1500);
  ok(await waitFor(`!!document.getElementById('btn-empezar')`), `${lang}: the waiting room`);
  ok(start.test(await ev(`document.getElementById('btn-empezar').textContent`)), `${lang}: Empezar in ${lang}`);
  ok(/mode|Modo/.test(await ev(`document.getElementById('btn-level').textContent`)), `${lang}: the lever in ${lang}`);
  await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true }); await sleep(300);
  ok(await noSideScroll(), `${lang}: no sideways scroll at 320 px`);
  await b.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
}

// A small phone, 320×568 (flag sudoku-small-phone): the cover's demo board is big enough to read with Empezar above
// the fold, and the 9×9 board fits with its pad and its four buttons, each at least 44 px tall, 28 px under the
// board; with the big keys too (flag sudoku-big-keys), in Spanish
const SMALL = { width: 320, height: 568 }, DEMO_MIN = 132;
await b.send('Emulation.setDeviceMetricsOverride', { ...SMALL, deviceScaleFactor: 2, mobile: true });
for (const [lang, big] of [['es', 'off'], ['en', 'off'], ['pt', 'off'], ['es', 'all']]) {
  const tag = `${lang}, 320×568${big === 'all' ? ', big keys' : ''}`;
  b.flags({ 'sudoku-small-phone': 'all', 'sudoku-big-keys': big });
  await b.go(`${SITE}/sudoku/?test&lang=${lang}`, 1500);
  ok(await waitFor(`!!document.querySelector('.sd-portada--fit')`), `${tag}: the cover takes the flag sudoku-small-phone`);
  for (const level of ['easy', 'hard']) {
    if (level === 'hard') {
      await ev(`document.getElementById('btn-level').getAttribute('aria-checked') === 'true' || document.getElementById('btn-level').click(); 1`);
      await waitFor(`document.querySelectorAll('.sd-demo .sd-dcell').length === 81 && !!document.querySelector('.sd-portada--fit')`);
    } else { // the lever may have stayed up from the game before
      await ev(`document.getElementById('btn-level').getAttribute('aria-checked') === 'true' && document.getElementById('btn-level').click(); 1`);
      await waitFor(`document.querySelectorAll('.sd-demo .sd-dcell').length === 36 && !!document.querySelector('.sd-portada--fit')`);
    }
    const c = JSON.parse(await ev(`JSON.stringify({ demo: document.querySelector('.sd-demo').getBoundingClientRect().width, start: document.getElementById('btn-empezar').getBoundingClientRect().bottom, fold: innerHeight })`));
    ok(c.demo >= DEMO_MIN, `${tag}: the ${level} demo board is ${Math.round(c.demo)} px wide (${DEMO_MIN} or more)`);
    ok(c.start <= c.fold, `${tag}: Empezar ends above the fold on the ${level} cover (${Math.round(c.start)} of ${c.fold})`);
  }
  if (lang === 'es' && big === 'off') await b.shot('06-small-phone-cover');
  await ev(`document.getElementById('btn-empezar').click(); 1`);
  await waitFor(`document.querySelectorAll('#sd-board .sd-cell').length === 81 && !document.getElementById('cuenta') && !!document.querySelector('.sd-juego--fit')`, 9000);
  ok(await waitFor(`document.getElementById('sd-pad').classList.contains('sd-pad--big') === ${big === 'all'}`, 3000), `${tag}: the pad is ${big === 'all' ? 'the big keys on two rows' : 'one row'}`);
  const g = JSON.parse(await ev(`(() => { const r = id => document.getElementById(id).getBoundingClientRect();
    const tools = ['btn-notes', 'btn-undo', 'btn-hint', 'btn-give-up'].map(id => ({ id, bottom: r(id).bottom, height: r(id).height }));
    const keys = [...document.querySelectorAll('.sd-key')].map(k => k.getBoundingClientRect().height);
    return JSON.stringify({ tools, key: Math.min(...keys), air: r('sd-pad').top - r('sd-board').bottom, board: r('sd-board').width, fold: innerHeight, side: document.documentElement.scrollWidth <= innerWidth }); })()`));
  for (const t of g.tools) ok(t.bottom <= g.fold, `${tag}: ${t.id} ends above the fold (${Math.round(t.bottom)} of ${g.fold})`);
  ok(g.tools.every(t => t.height >= 44) && g.key >= 44, `${tag}: the four buttons and the keys are 44 px tall or more (${g.tools.map(t => Math.round(t.height)).join(', ')}; keys ${Math.round(g.key)})`);
  ok(g.air >= 27.5, `${tag}: ${Math.round(g.air)} px between the board and its keys (C-8)`);
  ok(g.side, `${tag}: no sideways scroll`);
  // Armed, a button's text is longer («¿Seguro? −15»): it must not grow and push the row down
  await ev(`(() => { const s = ${S}; document.querySelector('#sd-board .sd-cell[data-i="' + s.cells.findIndex(d => !d) + '"]').click(); document.getElementById('btn-hint').click(); })(); 1`);
  ok(await ev(`document.getElementById('btn-hint').classList.contains('armado') && document.getElementById('btn-hint').getBoundingClientRect().bottom <= innerHeight`), `${tag}: the hint, armed, still ends above the fold`);
  await b.shot(`07-small-phone-hard-${lang}${big === 'all' ? '-big-keys' : ''}`);
}
await b.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });

ok(!b.errors.length, `no errors on the page ${JSON.stringify(b.errors)}`);
b.close();
if (failures) { console.log(`✗ ${failures} failures`); process.exit(1); }
console.log('✓ sudoku/page.mjs');
