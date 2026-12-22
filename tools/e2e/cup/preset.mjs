// A cup ready to create from a link (presets.js): /cup/?create=new-year opens the create screen with the name,
// the date, the length and the games in place; with only a name and a PIN it creates the cup, which starts on its
// day; on that day it starts now, and past it the link opens La Copa's entrance. Three languages, 390 and 320 px.
// Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { LOCALES } from '../../../public/cup/rules.js';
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

// The open cup (`new-year-open`): created once with its link and Chile's midnight, then anyone joins by the link
{
  const b = await launch({ dir: `${OUT}/p-open`, out: OUT, width: 390, height: 844, clock: '2026-12-26' });
  const fill = `const f = (i, v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };`;
  try {
    // A clean phone: the link of a cup from an earlier run with this folder would be taken
    await b.go(`${SITE}/cup/?test&lab&lang=es`, 1200);
    await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', 'es'); 1`);
    await b.go(`${SITE}/cup/?test&lab&create=new-year-open`, 1500);
    ok(await b.until(`document.querySelectorAll('#semana-dias .semana-dia').length === 3 && document.querySelector('#crear-link, #crear-body #crear-link')?.value === 'new-year'`, 10000), 'open: the create screen, with its link written');
    await b.evaluate(`(() => { ${fill} const all = [...document.querySelectorAll('#crear-body input')]; f(all.find(i => i.maxLength === 20 && i.id !== 'crear-link'), 'Cata');
      const pin = all.find(i => i.type === 'password'); if (pin) f(pin, '2468'); document.getElementById('btn-crear-go').click(); return 1; })()`);
    ok(await b.until(`__copa.estado.copa?.meta?.alias === 'new-year'`, 10000), 'open: created at /cup/?new-year');
    ok(await b.evaluate(`__copa.estado.copa.meta.tz`) === 'America/Santiago', "open: it closes at Chile's midnight");
    ok(/\b60\b/.test(await b.evaluate(`document.querySelector('.screen.active').innerText`)), 'open: it takes 60 players');
    ok((await b.evaluate(`document.getElementById('admin-bienvenida')?.textContent || ''`)).includes(LOCALES.es.openAdmin), 'open: its admin is not told to close the sign-up');
    ok(!(await b.evaluate(`!!document.getElementById('admin-inicio')`)), 'open: its day cannot be moved');
    await b.shot('open-created');
    await b.go(`${SITE}/cup/?test&lab&demo=open-full`, 2500);
    ok(await b.until(`/create=new-year$/.test(document.getElementById('btn-open-full')?.getAttribute('href') || '')`, 8000), 'open: full, it offers a cup of your own');
    await b.shot('open-full');
  } catch (e) { ok(false, `open: ${e.message}`); }
  finally { b.close?.(); }
}
for (const [width] of [[390], [320]]) {
  const b = await launch({ dir: `${OUT}/p-board-${width}`, out: OUT, width, height: 844, clock: '2026-12-30' });
  try {
    await b.go(`${SITE}/cup/?test&lab&demo=open`, 2500);
    ok(await b.until(`document.querySelectorAll('.tabla .fila').length === 45`, 10000), `board ${width}: 45 players`);
    const r = JSON.parse(await b.evaluate(`(() => { const rows = [...document.querySelectorAll('.tabla .fila')], mine = document.querySelector('.tabla .fila.yo');
      // The same table with the player far down: their row moves to the 35th place of the drawing
      rows[34].after(mine); rows.splice(rows.indexOf(mine), 1); mine.classList.add('mas');
      return JSON.stringify({ pts: rows.slice(0, 3).map(x => x.querySelector('.pd').textContent), mine: mine.offsetHeight, hidden: rows[33].offsetHeight, talk: document.querySelectorAll('.fila-charla').length,
        who: document.querySelector('.quienes')?.textContent, hscroll: document.documentElement.scrollWidth > innerWidth }); })()`));
    ok(r.pts[0] === '50', `board ${width}: the open cup's points (${r.pts.join(', ')})`);
    ok(r.mine > 40 && r.hidden === 0, `board ${width}: the player's own row stays when the table is folded (${r.mine} px)`);
    ok(r.talk === 0 && /45/.test(r.who) && r.who.length < 40, `board ${width}: no comments, and a count instead of names («${r.who}»)`);
    ok(!r.hscroll, `board ${width}: no sideways scroll`);
    await b.shot(`open-board-${width}`);
    // A day's result, with its table by the open cup's points
    await b.evaluate(`document.querySelector('.dia-card.jugado .btn').click(); 1`);
    ok(await b.until(`__copa.estado.pantalla === 'resultado' && /50/.test(document.querySelector('.screen.active').innerText)`, 8000), `board ${width}: the day's result opens`);
    ok(await b.evaluate(`document.querySelector('.screen.active').textContent.includes(${JSON.stringify(LOCALES.es.openPlaces)})`), `board ${width}: and explains the open cup's points`);
    ok(!(b.errors || []).length, `board ${width}: no console errors (${(b.errors || [])[0] || ''})`);
    await b.shot(`open-result-${width}`);
  } catch (e) { ok(false, `board ${width}: ${e.message}`); }
  finally { b.close?.(); }
}
process.exit(failures ? 1 : 0);
