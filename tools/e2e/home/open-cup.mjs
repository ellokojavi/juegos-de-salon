// The invitation to the open New Year's cup (open-cup.js, flag open-cup-invite): La Copa's card on the home page, a game's
// result, the first-visit welcome, La Copa's entrance and another cup's board. First as `?invite=demo` shows it, in the
// three languages at 390 and 320 px; then for real, against the tests' database: nothing before its days, before the
// owner creates the cup, with sign-up closed or for whoever is in it. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { TEXT } from '../../../public/assets/js/open-cup.js';
import { up, putData } from '../db.mjs';

const OUT = output('/tmp/home-open-cup');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const T0 = `.uad-fin.open-cup`;
const fits = sel => `(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return !!r && r.width > 100 && r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; })()`;

for (const [lang, width, height] of [['es', 390, 844], ['en', 320, 568], ['pt', 320, 568]]) {
  const b = await launch({ dir: `${OUT}/p-${lang}`, out: OUT, width, height, clock: '2026-12-27' });
  const T = TEXT[lang];
  const go = async (path, ms = 1500) => { await b.go(`${SITE}${path}${path.includes('?') ? '&' : '?'}test&lang=${lang}`, ms); };
  try {
    b.flags({ 'home-carousels': 'all', 'copa-hoy': 'all', 'copa-jugar': 'all', welcome: 'all' });
    await go('/'); await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); 1`);
    await go('/?invite=demo', 2000);
    ok(await b.until(`!!document.querySelector('.game-card.torneo.open-cup')`, 8000), `${lang}: La Copa's card on the home page invites`);
    ok(await b.evaluate(`(() => { const c = document.querySelector('.game-card.torneo.open-cup'); return /cup\\/\\?new-year&from=ny-home$/.test(c.href) && c.textContent.includes(${JSON.stringify(T.enter)}) && c.textContent.includes('12') && !/2026|2025/.test(c.textContent); })()`), `${lang}: with how many are in, and it opens the cup`);
    ok(await b.evaluate(`(() => { const c = document.querySelector('.game-card.torneo.open-cup'), t = c.querySelector('.tag'), p = c.querySelector('.copa-mes'); return p.scrollWidth <= p.clientWidth + 1 && t.scrollHeight <= t.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; })()`), `${lang}: nothing cut on the card`);
    await b.shot(`1-home-${lang}`);
    await go('/?welcome&invite=demo', 2500);
    ok(await b.until(`!!document.querySelector('.vitrina--directa #open-cup-invite')`, 8000), `${lang}: the first-visit welcome has its line`);
    await sleep(500);
    // On every phone, with ✨ Nuevos in the filters (a third line) and this button: the clip gives the height that is missing
    // (the last button ended 53 px off a 390 × 844 screen the day Doblete launched, 2026-12-27)
    for (const [ww, hh] of lang === 'es' ? [[390, 802], [390, 884], [412, 915], [360, 740], [390, 844]] : [[width, height]]) {
      if (lang === 'es') await b.resize(ww, hh);
      const spare = await b.evaluate(`(() => { const v = document.querySelector('.vitrina--directa'), r = document.querySelector('#open-cup-invite').getBoundingClientRect(), p = v.querySelector('.vitrina-carta.activa .vitrina-pantalla, .vitrina-pantalla').getBoundingClientRect(); return v.getBoundingClientRect().top >= 0 && p.height >= 70 ? Math.round(innerHeight - r.bottom) : -999; })()`);
      ok(spare >= 8, `${lang}: and still fits a ${ww} × ${hh} screen, its clip in sight (${spare} px to spare)`);
    }
    await b.shot(`3-welcome-${lang}`);
    await go('/queens/?invite=demo', 2000);
    await b.until(`!!document.getElementById('btn-empezar')`, 8000);
    ok(!(await b.evaluate(`!!document.querySelector('${T0}')`)), `${lang}: not on a game's cover`);
    await b.evaluate(`document.getElementById('btn-empezar').click(); 1`);
    await b.until(`!!document.getElementById('btn-rendirse')`, 9000);
    await b.evaluate(`window.confirm = () => true; document.getElementById('btn-rendirse').click(); 1`);
    await b.until(`!!document.getElementById('btn-fin')`, 5000);
    await b.evaluate(`document.getElementById('btn-fin').click(); 1`);
    ok(await b.until(`!!document.querySelector('${T0}')`, 8000), `${lang}: under a game's result`);
    await sleep(700);
    ok(await b.evaluate(fits(T0)) && await b.evaluate(`document.querySelectorAll('.uad-fin').length === 1`), `${lang}: one ticket, whole on the screen`);
    await b.evaluate(`document.querySelector('${T0}').scrollIntoView({ block: 'center' }); 1`); await sleep(300);
    await b.shot(`2-result-${lang}`);
    // Twice a day under a result, no more: then Uno al día's ticket has its place back
    await b.evaluate(`localStorage.setItem('juegos-de-salon:open-cup-results', '2026-12-27:2'); 1`);
    await b.evaluate(`document.querySelector('${T0}').remove(); 1`);
    ok(await b.evaluate(`import('/assets/js/open-cup.js').then(m => m.invite({ lang: '${lang}', root: '../', place: 'result', put: () => {} }))`) === false, `${lang}: not a third time that day`);
    await go('/cup/?invite=demo', 2000);
    ok(await b.until(`!!document.querySelector('#intro-body ${T0}')`, 8000) && await b.evaluate(fits(T0)), `${lang}: at La Copa's entrance`);
    ok(await b.evaluate(`(() => { const c = document.querySelector('#intro-body input.code').getBoundingClientRect(); return c.bottom <= innerHeight && c.bottom < document.querySelector('${T0}').getBoundingClientRect().top; })()`), `${lang}: under the code box, which stays on the first screen`);
    await b.shot(`4-entrance-${lang}`);
    await go('/cup/?demo=player&lab&invite=demo', 2500);
    ok(await b.until(`!!document.querySelector('#tablero-body ${T0}')`, 8000) && await b.evaluate(fits(T0)), `${lang}: on another cup's board`);
    await b.evaluate(`document.querySelector('${T0}').scrollIntoView({ block: 'center' }); 1`); await sleep(300);
    await b.shot(`5-board-${lang}`);
  } catch (e) { ok(false, `${lang}: ${e.message}`); }
  b.close?.();
}

// For real: the module asks the database, as on the live site
if (await up()) {
  const cup = (extra = {}) => ({ meta: { v: 1, name: 'Open', alias: 'new-year', start: '2026-12-29', days: 3 }, players: Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`aaaaa${i}`, { name: `P${i}`, at: 1 }])), ...extra });
  const ask = async (name, { day = '2026-12-27', alias = { code: 'KQRST', hasta: 9e12 }, data = cup(), mine = null }, want) => {
    await putData('torneoAlias/new-year', alias); await putData('torneos/KQRST', data);
    const b = await launch({ dir: `${OUT}/real-${name.replace(/\W+/g, '-')}`, out: OUT, width: 390, height: 844, clock: day });
    b.flags({ 'open-cup-invite': 'all' });
    await b.go(`${SITE}/privacy/`, 600);
    await b.evaluate(`localStorage.clear(); ${mine ? `localStorage.setItem('juegos-de-salon:copa:mias', '${JSON.stringify(mine)}');` : ''} 1`);
    const got = await b.evaluate(`import('/assets/js/open-cup.js').then(m => m.openCup()).then(v => JSON.stringify(v))`);
    ok(got === JSON.stringify(want), `${name}: ${got}`);
    b.close?.();
  };
  await ask('created and open', {}, { code: 'KQRST', n: 5 });
  await ask('before noon on December 25 in Chile', { day: Date.parse('2026-12-25T14:30:00Z') }, null);
  await ask('after noon on December 25 in Chile', { day: Date.parse('2026-12-25T15:05:00Z') }, { code: 'KQRST', n: 5 });
  await ask('once sign-up is over', { day: '2026-12-31' }, null);
  await ask('not created yet', { alias: null, data: null }, null);
  await ask('sign-up closed by the owner', { data: cup({ closed: true }) }, null);
  await ask('already in it', { mine: [{ code: 'KQRST' }] }, null);
  await putData('torneoAlias/new-year', null); await putData('torneos/KQRST', null);
} else console.log('  (no test database: the real question is not asked here; node tools/e2e/db.mjs start)');
process.exit(failures ? 1 : 0);
