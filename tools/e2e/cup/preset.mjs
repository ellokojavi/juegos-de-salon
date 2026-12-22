// A cup ready to create from a link (presets.js): /cup/?create=new-year opens the create screen with the name,
// the date, the length and the games in place; with only a name and a PIN it creates the cup, which starts on its
// day; on that day it starts now, and past it the link opens La Copa's entrance. Three languages, 390 and 320 px.
// Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { PRESETS } from '../../../public/cup/presets.js';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output('/tmp/cup-preset');
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const P = PRESETS['new-year'];
const screen = b => b.evaluate(`JSON.stringify({
  note: document.getElementById('crear-preset')?.textContent || '', name: document.querySelector('#crear-body input')?.value || '',
  days: document.getElementById('dur-n')?.textContent || '', date: document.querySelector('#crear-body input[type=date]')?.value || '',
  dateShown: !!document.querySelector('#crear-body input[type=date]')?.offsetParent,
  games: [...document.querySelectorAll('#semana-dias .semana-dia')].map(x => x.dataset.juego),
  on: [...document.querySelectorAll('#crear-body .opciones.tres .opcion.on b')].map(x => x.textContent)[0] || '',
  range: document.getElementById('crear-fechas')?.textContent || '', hscroll: document.documentElement.scrollWidth > innerWidth })`).then(JSON.parse);

for (const [lang, width, day] of [['es', 390, '2026-12-26'], ['en', 320, '2026-12-26'], ['pt', 320, '2026-12-29'], ['es', 390, '2026-12-30']]) {
  const b = await launch({ dir: `${OUT}/p-${lang}-${day}`, out: OUT, width, height: 844, clock: day });
  try {
    await b.go(`${SITE}/cup/?test&lab&lang=${lang}`, 1200);
    await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); 1`);
    await b.go(`${SITE}/cup/?test&lab&create=new-year`, 1500);
    if (day > P.start) {
      ok(await b.until(`!!document.getElementById('btn-crear')?.offsetParent`, 8000), `${day}: past its day, La Copa's entrance`);
      continue;
    }
    ok(await b.until(`document.querySelectorAll('#semana-dias .semana-dia').length === ${P.days}`, 10000), `${lang} ${day}: the create screen, with ${P.days} days`);
    const s = await screen(b);
    ok(s.note === P.note[lang] && s.name === P.name[lang], `${lang}: its note and its name («${s.name}»)`);
    ok(s.games.join() === P.games.join(), `${lang}: its games (${s.games.join(', ')})`);
    ok(day === P.start ? !s.dateShown : s.dateShown && s.date === P.start, `${lang}: ${day === P.start ? 'on its day it starts now' : `the date in view, ${s.date}`} («${s.on}»)`);
    ok(/29/.test(s.range) && /31/.test(s.range), `${lang}: it says when it starts and ends (${s.range})`);
    ok(!s.hscroll, `${lang}: no sideways scroll at ${width} px`);
    await b.shot(`preset-${lang}-${width}`);
    // Only a name and a PIN are left to write
    await b.evaluate(`(() => { const f = (i, v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
      const all = [...document.querySelectorAll('#crear-body input')]; f(all.find(i => i.maxLength === 20 && i.id !== 'crear-link'), 'Cata');
      const pin = all.find(i => i.type === 'password'); if (pin) f(pin, '2468'); document.getElementById('btn-crear-go').click(); return 1; })()`);
    ok(await b.until(`!!window.__copa?.estado?.copa?.meta`, 10000), `${lang}: created`);
    const m = JSON.parse(await b.evaluate(`JSON.stringify(window.__copa.estado.copa.meta)`));
    ok(m.start === P.start && m.days === P.days && !/final/.test(JSON.stringify(m.cal)), `${lang}: starts ${m.start}, ${m.days} days, no final`);
    await sleep(700); await b.shot(`created-${lang}-${width}`);
  } catch (e) { ok(false, `${lang} ${day}: ${e.message}`); }
  finally { b.close?.(); }
}
process.exit(failures ? 1 : 0);
