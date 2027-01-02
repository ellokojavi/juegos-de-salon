// The New Year's cup's prize (cup-prize.js, flag year-cup-prize): its window as the champion sees it (`/?recap=prize-demo`),
// after a 3, 2, 1, whole on the screen in the three languages at 390 and 320 px; handed over once by `celebratePrize`, only to
// the 1st place and only with the flag on; and said on the open cup's join screen. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { TEXTS, PRIZES } from '../../../public/assets/js/cup-prize.js';
import { LOCALES } from '../../../public/cup/rules.js';

const OUT = output('/tmp/cup-prize');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const code = Object.keys(PRIZES)[0];
const open = `!!document.querySelector('.cp-premio .me-tarjeta')`;

for (const [lang, width, height] of [['es', 390, 844], ['en', 320, 568], ['pt', 320, 568]]) {
  const b = await launch({ dir: `${OUT}/p-${lang}`, out: OUT, width, height, clock: '2026-12-26' });
  const T = TEXTS[lang];
  try {
    await b.go(`${SITE}/privacy/?lang=${lang}`, 800);
    await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); 1`);
    await b.go(`${SITE}/?recap=prize-demo`, 600);
    ok(await b.until(`!!document.querySelector('.cp-cuenta b')`, 8000), `${lang}: the countdown`);
    await b.shot(`countdown-${lang}`);
    ok(await b.until(open, 8000), `${lang}: then the window`);
    await sleep(2200);
    const r = JSON.parse(await b.evaluate(`(() => { const c = document.querySelector('.cp-premio .me-tarjeta').getBoundingClientRect(), m = document.querySelector('.cp-premio .aw-medalla').getBoundingClientRect(), t = document.querySelector('.cp-premio .me-tarjeta').innerText;
      return JSON.stringify({ top: Math.round(m.top), bottom: Math.round(c.bottom), t, hscroll: document.documentElement.scrollWidth > innerWidth, name: document.getElementById('aw-titulo').textContent }); })()`));
    ok(r.name === T.name && r.t.includes('18'), `${lang}: its name and how many played («${r.name}»)`);
    ok(r.top >= 0 && r.bottom <= height && !r.hscroll, `${lang}: medal and card whole on the screen (${r.top} to ${r.bottom} of ${height})`);
    await b.shot(`prize-${lang}`);
    // For real, asked as the home page and the podium do
    b.flags({ 'year-cup-prize': 'off' });
    await b.go(`${SITE}/privacy/`, 800);
    const ask = (place, c = code) => b.evaluate(`import('/assets/js/cup-prize.js').then(m => m.celebratePrize({ code: '${c}', place: ${place}, players: 18, lang: '${lang}', onBoard: true }))`);
    ok((await ask(1)) === false, `${lang}: nothing with the flag off`);
    b.flags({ 'year-cup-prize': 'all' });
    await b.go(`${SITE}/privacy/`, 800);
    ok((await ask(2)) === false && (await ask(1, 'KQRST')) === false, `${lang}: nor for the 2nd place, nor in another cup`);
    ok((await ask(1)) === true && await b.until(open, 8000), `${lang}: the champion gets it`);
    await b.evaluate(`document.querySelector('.cp-premio .me-tabla').click(); 1`);
    ok(await b.until(`!document.querySelector('.splash-capa')`, 4000), `${lang}: on the podium its second button goes back to it`);
    ok((await ask(1)) === false, `${lang}: only once`);
    // Its place on the profile: greyed while the cup is on; in gold for whoever this phone gave it to, at once
    const badge = `[...document.querySelectorAll('.pf-badge')].find(x => x.textContent.includes(${JSON.stringify(T.name)}))`;
    b.flags({ profile: 'all', 'year-cup-prize': 'all' });
    await b.go(`${SITE}/privacy/`, 600);
    await b.evaluate(`localStorage.setItem('juegos-de-salon:jugador', JSON.stringify({ jid: 'abcdefgh', n: 'Cata' })); localStorage.removeItem('juegos-de-salon:cup-prize'); 1`);
    await b.go(`${SITE}/profile/#badges`, 1500);
    ok(await b.until(`${badge}?.classList.contains('pf-badge--locked')`, 8000), `${lang}: on the profile, on offer`);
    await b.evaluate(`localStorage.setItem('juegos-de-salon:cup-prize', JSON.stringify({ 'year-cup-2026': 'abcdefgh' })); 1`);
    await b.go(`${SITE}/privacy/`, 600);
    await b.go(`${SITE}/profile/#badges`, 1500);
    ok(await b.until(`!!${badge} && !${badge}.classList.contains('pf-badge--locked')`, 3000), `${lang}: and in gold for its champion`);
    await b.evaluate(`${badge}.scrollIntoView({ block: 'center' }); 1`); await sleep(900);
    await b.shot(`profile-${lang}`);
    await b.evaluate(`localStorage.removeItem('juegos-de-salon:jugador'); 1`);
    await b.go(`${SITE}/cup/?test&lab&demo=open-guest`, 2500);
    ok(await b.until(`document.getElementById('open-prize')?.hidden === false && document.getElementById('open-prize').textContent === ${JSON.stringify(LOCALES[lang].openPrize)}`, 8000), `${lang}: the join screen says there is a prize`);
    await b.shot(`join-${lang}`);
  } catch (e) { ok(false, `${lang}: ${e.message}`); }
  b.close?.();
}
process.exit(failures ? 1 : 0);
