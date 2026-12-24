// 🎮 «Otro juego» under a result (next-game.js, lab flag next-game-card), on Reinas given up to its result: nothing with
// the flag off; with it on, a phone new here gets Tango's card under Uno al día's ticket, with its clip playing, and the
// next one of the row the next time; none for who finished three games, and only the still for a phone that asks for less
// motion. Then every game's card in the three languages at 320, 390 and 502 px: its words never under its button, and
// nothing cut. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { TAKES } from '../../../marketing/splash/next-clips.mjs';

const OUT = output('/tmp/queens-next-game');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const CARD = `document.querySelector('.next-game')`;

for (const [lang, width, height] of [['es', 390, 844], ['en', 320, 568], ['pt', 502, 980]]) {
  const b = await launch({ dir: `${OUT}/p-${lang}`, out: OUT, width, height, clock: true });
  const ev = e => b.evaluate(e);
  const phone = async done => {
    await b.open(`${SITE}/queens/?test&lang=${lang}`, 1200);
    await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); localStorage.setItem('juegos-de-salon:jugados', '${JSON.stringify(done)}'); 1`);
  };
  const result = async (q = '') => {
    await b.open(`${SITE}/queens/?test&lang=${lang}${q}`, 1500);
    await b.until(`!!document.getElementById('btn-empezar')`, 8000);
    await ev(`document.getElementById('btn-empezar').click(); 1`);
    await b.until(`!!document.getElementById('btn-rendirse')`, 9000);
    await ev(`window.confirm = () => true; document.getElementById('btn-rendirse').click(); 1`);
    await b.until(`!!document.getElementById('btn-fin')`, 5000);
    await ev(`document.getElementById('btn-fin').click(); 1`);
    return b.until(`!!document.getElementById('btn-fin-menu')`, 6000);
  };
  try {
    // The journey in Spanish; the other two languages are the words, measured on every card below
    if (lang === 'es') {
      b.flags({ 'solo-result-today-card': 'all', 'next-game-card': 'off' });
      await phone([]);
      ok(await result() && await b.until(`!!document.querySelector('.uad-fin')`, 6000), `${lang}: flag off, the result as always`);
      await sleep(1200);
      ok(!(await ev(`!!${CARD}`)), `${lang}: flag off, no card`);

      b.flags({ 'solo-result-today-card': 'all', 'next-game-card': 'lab' });
      await phone([]); await result();
      ok(await b.until(`${CARD}?.dataset.game === 'tango'`, 8000), `${lang}: on, after Reinas it offers Tango`);
      ok(await ev(`(() => { const c = ${CARD}, t = document.querySelector('.uad-fin'); return t.nextElementSibling === c && c.getBoundingClientRect().top - t.getBoundingClientRect().bottom >= 12 && /\\/tango\\/$/.test(c.pathname) && document.documentElement.scrollWidth <= innerWidth; })()`), `${lang}: right under Uno al día's ticket, which stays, and it opens Tango`);
      ok(!(await ev(`JSON.parse(localStorage.getItem('juegos-de-salon:next-game') || '[]').length`)) || width > 390, `${lang}: not counted before it is in sight`);
      await ev(`${CARD}.scrollIntoView({ block: 'center' }); 1`);
      ok(await b.until(`${CARD}.querySelector('video')?.currentTime > 0.3`, 8000), `${lang}: its clip plays once in sight`);
      ok(await b.until(`localStorage.getItem('juegos-de-salon:next-game') === '["tango"]'`, 3000), `${lang}: and it was offered`);
      await sleep(1200); await b.shot(`card-${lang}`);
      ok(await ev(`(() => { ${CARD}.addEventListener('click', e => e.preventDefault()); ${CARD}.click(); return JSON.parse(sessionStorage.getItem('juegos-de-salon:splash-via')).id === 'next-game'; })()`), `${lang}: a tap marks where the next game came from`);
      await result();
      ok(await b.until(`${CARD}?.dataset.game && ${CARD}.dataset.game !== 'tango'`, 8000), `${lang}: the next time, the next game of the row`);
      await phone(['tango', 'zip']); await result(); await b.until(`!!document.querySelector('.uad-fin')`, 6000); await sleep(1500);
      ok(!(await ev(`!!${CARD}`)), `${lang}: with this, three games finished: no card`);
      await result('&next=demo');
      ok(await b.until(`!!${CARD}`, 8000) && await ev(`/next=demo/.test(${CARD}.search)`), `${lang}: ?next=demo with a lab key shows it all the same`);
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await phone([]); await result(); await b.until(`!!${CARD}`, 8000);
      ok(await ev(`!!${CARD}?.querySelector('.next-clip img') && !${CARD}.querySelector('video')`), `${lang}: asking for less motion, only the still`);
      await b.send('Emulation.setEmulatedMedia', { features: [] });
    } else { b.flags({ 'next-game-card': 'lab' }); await phone([]); }

    // Every game's card, one under the other
    for (const w of lang === 'es' ? [320, 390, 502] : [320, 390]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 2, mobile: true });
      const bad = JSON.parse(await ev(`(async () => {
        const [m, G] = await Promise.all([import('/assets/js/next-game.js'), import('/assets/js/games.js')]);
        await (await import('/assets/js/load-css.js')).loadCss('/assets/css/next-game.css');
        const box = document.getElementById('all') || document.createElement('div'); box.id = 'all'; box.style.cssText = 'padding:18px;display:grid;gap:14px';
        const games = ${JSON.stringify(Object.keys(TAKES))}.map(id => G.ALL_GAMES.find(g => g.id === id));
        box.replaceChildren(...games.map(g => m.card(g, { lang: '${lang}', root: '../' })));
        document.body.replaceChildren(box);
        await new Promise(r => setTimeout(r, 700));
        const out = [];
        for (const c of box.children) {
          const r = c.getBoundingClientRect(), t = [...c.querySelectorAll('.uad-fin-msg, .uad-fin-n')].map(x => { const k = document.createRange(); k.selectNodeContents(x); return k.getBoundingClientRect(); }), b = c.querySelector('.uad-fin-ir').getBoundingClientRect(), tab = c.querySelector('.uad-fin-mes').getBoundingClientRect();
          for (const x of t) if ((x.right > b.left && x.bottom > b.top) || x.right > r.right || x.bottom > r.bottom || (x.top < tab.bottom && x.right > tab.left)) out.push(c.dataset.game);
          if (!c.querySelector('.next-clip')) out.push(c.dataset.game + ' (no clip)');
          if (b.height < 44) out.push(c.dataset.game + ' (button)');
        }
        return JSON.stringify([...new Set(out)]);
      })()`));
      ok(!bad.length, `${lang} · ${w} px: every game's card fits its words, its button and its clip${bad.length ? ` (${bad.join(', ')})` : ''}`);
      if (lang === 'es') { const h = await ev(`document.getElementById('all').offsetHeight`); await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await sleep(900); await b.shot(`all-${lang}-${w}`); }
    }
  } catch (e) { ok(false, `${lang}: ${e.message}`); }
  b.close();
}
console.log(failures ? `✗ ${failures} failure(s)` : '✓ next-game');
process.exit(failures ? 1 : 0);
