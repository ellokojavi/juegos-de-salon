// Drift's championship on the cover (lab drift-championship; season.js, game.js paintSeason): a round is a
// course (Lomas Suaves' two weeks are round 1), each place gives points, the season's table adds them, a
// player's progress shows the level reached and never the ace's time, the earlier courses are raced for
// their record, and «Tu auto» is two columns. The boards are seeded in the tests' own store.
//
//   python3 -m http.server 8765 -d public &
//   node tools/e2e/drift/championship.mjs
import { launch, sleep } from '../cdp.mjs';
import { output } from '../output.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };

// The boards of c07's two weeks (2970 and 2971) and of all time: Ana's best is the first week's, Luis' the second's
const seed = `(async () => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}');
  const E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), S = await import('/drift/season.js'), R = await import('/drift/rivals.js'), P = await import('/drift/pacer.js');
  const track = E.buildTrack(T.TRACKS.c07), gold = P.medalsOf(P.pacerGhost(track, { level: 'expert' }), 'c07').gold, at = Date.now();
  const { jugador } = await import('/assets/js/jugador.js'); const J = await jugador(); await J.crear('Eva', '1234'); const me = J.yo().jid;
  const row = (n, t, extra = {}) => ({ n, t: Math.round(t), at, co: 'CL', ...extra });
  const w1 = { aaaa0001: row('Ana', gold * 1.02), aaaa0002: row('Luis', gold * 1.2), [me]: row('Eva', gold * 1.3) };
  const w2 = { aaaa0001: row('Ana', gold * 1.1), aaaa0002: row('Luis', gold * 1.05, { c: 'blue', p: 'starry' }), aaaa0003: row('Maximiliano', gold * 1.4), [me]: row('Eva', gold * 1.15) };
  const ever = { aaaa0001: w1.aaaa0001, aaaa0002: w2.aaaa0002, aaaa0003: w2.aaaa0003, [me]: w2[me] };
  const prev = JSON.parse(localStorage.getItem('juegos-de-salon:prueba:records-db') || '{}');
  localStorage.setItem('juegos-de-salon:prueba:records-db', JSON.stringify({ ...prev, driftTimes: { [S.boardKeyOf(track, 2970)]: w1, [S.boardKeyOf(track, 2971)]: w2, [R.everKey(track)]: ever } }));
  return JSON.stringify({ gold, ana: w1.aaaa0001.t, luis: w2.aaaa0002.t, eva: w2[me].t, clock: E.clock(w1.aaaa0001.t) });
})()`;
const board = "document.getElementById('board')";
const rows = `JSON.stringify([...document.querySelectorAll('#board .rk-fila')].map(f => f.innerText.replace(/\\s+/g, ' ').trim()))`;
const tab = k => `document.querySelector('#board .dr-ch-tabs [data-p=${k}]').click(); 1`;
const fits = `(() => { const vis = n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, all = [...document.querySelectorAll('#screen-intro *')].filter(vis), b = document.getElementById('board').getBoundingClientRect();
  return JSON.stringify({ over: document.documentElement.scrollWidth - innerWidth, cut: all.filter(n => !n.children.length && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline' && !(n.classList.contains('rk-n') && n.textContent.length > 11)).map(n => n.textContent.trim().slice(0, 14)),
    out: [...document.querySelectorAll('#board *')].filter(vis).filter(n => { const r = n.getBoundingClientRect(); return r.left < b.left - 0.5 || r.right > b.right + 0.5; }).length }); })()`;

for (const width of [502, 320]) {
  // The week of 2026-12-09: Lomas Suaves' second week, still round 1
  const b = await launch({ port: 0, dir: OUT + '/c' + width, out: OUT, width, height: Math.round(width * 2), clock: '2026-12-09' });
  await b.go(SITE + '/drift/?x');
  const S = JSON.parse(await b.evaluate(seed));
  // With the flag off, the cover is the one everyone has (D-617)
  b.flags({ 'drift-championship': 'off' });
  await b.go(SITE + '/drift/?x');
  ok(await b.until("document.querySelectorAll('#board .rk-seg button').length === 3", 15000) && await b.evaluate(`!${board}.classList.contains('dr-board--season') && !document.getElementById('livery').classList.contains('dr-livery--cols') && document.getElementById('week-kicker').textContent === 'Esta semana' && document.getElementById('livery-head').contains(document.getElementById('livery-3d'))`),
    `${width}: off: the three tabs, the week's kicker and «Tu auto» as everyone has them`);
  b.flags({ 'drift-championship': 'all', 'ranking-peek': 'all' });
  await b.go(SITE + '/drift/?x');
  ok(await b.until("document.querySelectorAll('#board .dr-ch-tabs button').length === 3 && document.querySelectorAll('#board .rk-fila').length === 4", 20000), `${width}: on: the ranking has three tabs and the round's four drivers`);
  await sleep(2500);   // (the simulated drivers race the course once: the level's last step waits for them)
  ok(await b.evaluate("[...document.querySelectorAll('#board .dr-ch-tabs button')].map(x => x.textContent).join() === 'Semana,Temporada,Circuitos'") && await b.evaluate("document.getElementById('week-kicker').textContent === 'Esta semana · Fecha 1 de 8'"),
    `${width}: the tabs by name, and the week's card says the round: its two weeks are round 1 («${await b.evaluate("document.getElementById('week-kicker').textContent")}»)`);
  const week = JSON.parse(await b.evaluate(rows));
  ok(/^🥇.*Ana 25 pts/.test(week[0]) && week[0].includes(S.clock) && /^🥈.*Luis 18 pts/.test(week[1]) && /^🥉.*Eva \(tú\) 15 pts/.test(week[2]) && /^4 .*Maximiliano 12 pts/.test(week[3]),
    `${width}: «Semana»: each driver's best of the two weeks, in order, with the points of the place (${JSON.stringify(week)})`);
  ok(await b.evaluate("[...document.querySelectorAll('#board .rk-fila')].every(f => f.querySelector('.dr-car canvas')?.width > 0)"), `${width}: «Semana»: each time's car beside it`);
  ok(await b.evaluate("(t => t.every(x => x.scrollWidth <= x.clientWidth + 1 && Math.abs(x.getBoundingClientRect().top - t[0].getBoundingClientRect().top) < 1))([...document.querySelectorAll('#board .dr-ch-tabs button')])"), `${width}: the three tabs on one row, each with its letters`);
  let m = JSON.parse(await b.evaluate(fits));
  ok(m.over <= 0 && !m.cut.length && !m.out, `${width}: «Semana»: nothing cut, nothing out of the panel (${JSON.stringify(m)})`);
  await b.evaluate("document.getElementById('board').scrollIntoView({ block: 'start' }); scrollBy(0, -12); 1"); await sleep(200);
  await b.shot('championship-week-' + width);
  // A tap on a name opens that driver's profile, as in every ranking (player-peek.js), in «Semana» and «Temporada»
  const peek = async k => { await b.evaluate(tab(k)); await b.until("document.querySelector('#board .rk-fila[data-jid=aaaa0001][data-peek]')", 8000);
    await b.evaluate("document.querySelector('#board .rk-fila[data-jid=aaaa0001]').click(); 1");
    const seen = await b.until("document.querySelector('#pf-peek .pf-peek-name')?.textContent.includes('Ana')", 8000);
    await b.evaluate("document.querySelector('#pf-peek .pf-peek-ok')?.click(); 1"); await b.until("!document.getElementById('pf-peek')", 4000); await b.evaluate("1"); return seen; };
  ok(await peek('semana') && await peek('temporada'), `${width}: a tap on Ana's name, in «Semana» and in «Temporada», opens her profile`);
  await b.evaluate(tab('semana')); await sleep(300);
  await b.evaluate(tab('temporada'));
  const season = JSON.parse(await b.evaluate(rows));
  ok(/Ana 1 fecha 25$/.test(season[0]) && /Luis 1 fecha 18$/.test(season[1]) && /Eva \(tú\) 1 fecha 15$/.test(season[2]), `${width}: «Temporada»: the points added, and the rounds raced (${JSON.stringify(season)})`);
  const head = await b.evaluate(`${board}.innerText.replace(/\\s+/g, ' ')`);
  ok(/Ranking de Derrape Semana Temporada Circuitos Temporada 1 .*Eva 15 puntos .*de 4 pilotos 1 de 1 fechas corridas Temporada 1 ·/i.test(head), `${width}: «Temporada»: the player's season on top, then the table («${head.slice(0, 160)}»)`);
  await b.shot('championship-season-' + width);
  // «Circuitos» opens with the player's own season (a tap on a name opens the profile instead, above)
  await b.evaluate(tab('circuitos')); await sleep(300);
  const mine = await b.evaluate(`${board}.innerText.replace(/\\s+/g, ' ')`);
  ok(/15 pts provisionales/.test(mine) && !/de 4 pilotos/.test(mine), `${width}: «Circuitos»: the player's own round, the points still provisional, the season's sum not here («${mine.slice(0, 160)}»)`);
  // The level reached, by name; the ace's time is nowhere (the owner, 2026-12-09)
  const readLevel = `(async () => { const { ladder } = await import('/drift/rivals.js'), E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), P = await import('/drift/pacer.js');
    const track = E.buildTrack(T.TRACKS.c07), md = P.medalsOf(P.pacerGhost(track, { level: 'expert' }), 'c07'), ace = Math.min(...(await ladder(track)).map(v => v.ghost.time));
    const lv = document.querySelector('#board .dr-ch-level'), mid = n => (r => r.top + r.height / 2)(n.getBoundingClientRect());
    return JSON.stringify({ title: lv.querySelector('.dr-ch-level-title').textContent, ends: [...lv.querySelectorAll('.dr-ch-goal-end')].map(x => x.innerText.replace(/\\s+/g, ' ').trim()), left: lv.querySelector('.dr-ch-goal-left')?.textContent ?? null,
      at: lv.querySelector('.dr-ch-goal-me').dataset.at, clear: (m => [...lv.querySelectorAll('.dr-ch-goal-end')].every(e => { const r = e.getBoundingClientRect(); return m.right <= r.left + 0.5 || m.left >= r.right - 0.5; }))(lv.querySelector('.dr-ch-goal-me').getBoundingClientRect()), car: lv.querySelector('.dr-ch-goal-me canvas')?.width > 0, off: Math.abs(mid(lv.querySelector('.dr-ch-goal-me')) - mid(lv.querySelector('.dr-ch-goal-done'))), said: lv.querySelector(':scope > .muted')?.textContent ?? null,
      clocks: [md.bronze, md.silver, md.gold].map(E.clock), marks: [md.bronze, md.silver, md.gold], aceShown: document.getElementById('screen-intro').innerText.includes(E.clock(ace)), buttons: lv.querySelectorAll('button, a').length }); })()`;
  const level = JSON.parse(await b.evaluate(readLevel));
  // (as the clocks read: the hundredths between the player's time and the next level's)
  const toSilver = ((Math.round(S.eva / 10) - Math.round(level.marks[1] / 10)) / 100).toFixed(2).replace('.', ',') + ' s';
  ok(level.title === 'Nivel de la marca' && level.ends[0] === 'Bronce ' + level.clocks[0] && level.ends[1] === 'Plata ' + level.clocks[1] && level.left === toSilver && level.car && level.off < 1 && level.clear && !level.buttons && !level.said && !level.aceShown,
    `${width}: «Circuitos»: the level held and the next with their times, the player's car on the line between them, what is left over it, and the ace's time not on the page (${JSON.stringify({ ...level, marks: undefined })})`);
  m = JSON.parse(await b.evaluate(fits));
  ok(m.over <= 0 && !m.cut.length && !m.out, `${width}: «Circuitos» (progress): nothing cut, nothing out of the panel (${JSON.stringify(m)})`);
  await b.shot('championship-progress-' + width);
  const courses = await b.evaluate(`${board}.innerText.replace(/\\s+/g, ' ')`);
  ok(/Esta semana · fecha 1 Por los puntos/i.test(courses) && courses.includes(S.clock) && /récord · .*Ana/.test(courses) && !/tu mejor/.test(courses) && /Próxima · fecha 2 🔒 Quedan \d días.*Esta semana · fecha 1/i.test(courses) && !/Correr por el récord/.test(courses),
    `${width}: «Circuitos»: the next course first, locked, then the week's with its record (the player's best of all time left out: it is the round's time shown) («${courses.slice(0, 200)}»)`);
  ok(await b.evaluate("[...document.querySelectorAll('#board canvas.dr-ch-shape')].length === 2 && [...document.querySelectorAll('#board canvas.dr-ch-shape')].every(c => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0))"), `${width}: «Circuitos»: each course's shape drawn beside its name`);
  m = JSON.parse(await b.evaluate(fits));
  ok(m.over <= 0 && !m.cut.length && !m.out, `${width}: «Circuitos»: nothing cut, nothing out of the panel (${JSON.stringify(m)})`);
  await b.shot('championship-courses-' + width);
  // «Tu auto» in two columns: the car on the left, the rest on the right; a tap on the car opens it too
  const cols = JSON.parse(await b.evaluate(`(() => { const l = document.getElementById('livery'), side = document.getElementById('livery-side'), head = document.getElementById('livery-head');
    const closed = { cols: l.classList.contains('dr-livery--cols'), left: side.getBoundingClientRect().right <= head.getBoundingClientRect().left + 1, sameRow: Math.abs(side.getBoundingClientRect().top - head.getBoundingClientRect().top) < side.getBoundingClientRect().height, h: l.getBoundingClientRect().height };
    side.click(); const edit = document.getElementById('livery-edit'), col = document.getElementById('livery-colours');
    return JSON.stringify({ closed, open: head.getAttribute('aria-expanded') === 'true' && !edit.hidden, right: col.getBoundingClientRect().left >= side.getBoundingClientRect().right - 1, pieces: [...side.children].map(x => x.id).join(), carShown: document.getElementById('livery-car').getBoundingClientRect().height > 0 }); })()`));
  await sleep(700);
  ok(cols.closed.cols && cols.closed.left && cols.closed.sameRow && cols.open && cols.right && cols.pieces === 'livery-3d,livery-car,livery-who' && cols.carShown, `${width}: «Tu auto»: two columns, folded and open, a tap on the car opens it (${JSON.stringify(cols)})`);
  m = JSON.parse(await b.evaluate(fits));
  ok(m.over <= 0 && !m.cut.length, `${width}: «Tu auto» open: nothing cut, no sideways scroll (${JSON.stringify(m)})`);
  await b.evaluate("document.getElementById('livery').scrollIntoView({ block: 'start' }); scrollBy(0, -12); 1"); await sleep(300);
  await b.shot('championship-livery-' + width);
  await b.close?.();
}

// Fourteenth of fifteen: the first ten, «⋯», the driver just above and the player's own row, its gap to that driver;
// and the levels: gold shows the ace as a secret step, the ace lights it (the owner, 2026-12-10)
{
  const b = await launch({ port: 0, dir: OUT + '/far', out: OUT, width: 390, height: 844, clock: '2026-12-09' });
  await b.go(SITE + '/drift/?x');
  await b.evaluate(seed);
  const far = JSON.parse(await b.evaluate(`(async () => { const E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), S = await import('/drift/season.js'), R = await import('/drift/rivals.js'), P = await import('/drift/pacer.js');
    const track = E.buildTrack(T.TRACKS.c07), m = P.medalsOf(P.pacerGhost(track, { level: 'expert' }), 'c07'), ace = Math.min(...(await R.ladder(track)).map(v => v.ghost.time)), k = S.boardKeyOf(track, 2971);
    const db = JSON.parse(localStorage.getItem('juegos-de-salon:prueba:records-db')), at = Date.now(), w = db.driftTimes[k];
    w.bbbb0001 = { n: 'Axel', t: Math.round(ace - 300), at, co: 'CL' }; w.bbbb0002 = { n: 'Olga', t: Math.round(m.gold - 400), at, co: 'CL' }; w.bbbb0011 = { n: 'Sole', t: Math.round(m.gold / 10) * 10 + 420, at, co: 'CL' };
    for (let i = 3; i <= 10; i++) w['bbbb' + String(i).padStart(4, '0')] = { n: 'P' + i, t: Math.round(m.gold * 1.06 + i * 100), at, co: 'CL' };
    localStorage.setItem('juegos-de-salon:prueba:records-db', JSON.stringify(db));
    const me = Object.keys(w).find(id => w[id].n === 'Eva'), sorted = Object.values({ ...db.driftTimes[S.boardKeyOf(track, 2970)], ...w }).length;
    return JSON.stringify({ n: sorted }); })()`));
  b.flags({ 'drift-championship': 'all' });
  await b.go(SITE + '/drift/?x');
  ok(await b.until("document.querySelectorAll('#board .rk-fila').length === 12 && !!document.querySelector('#board .rk-sep')", 20000), `far down: the first ten, «⋯», the driver above and the player's own row (${await b.evaluate("document.querySelectorAll('#board .rk-fila').length")} rows)`);
  await sleep(2500);
  const tail = JSON.parse(await b.evaluate(`(() => { const f = [...document.querySelectorAll('#board .rk-fila')].slice(-2), t = x => x.querySelector('.rk-puntos').textContent, sec = c => { const [m, s] = c.split(':'); return m * 60 + Number(s); };
    return JSON.stringify({ places: f.map(x => x.dataset.puesto), mine: f[1].classList.contains('yo'), above: f[0].querySelector('.rk-tiempo').textContent, gap: f[1].querySelector('.rk-tiempo').textContent, real: (sec(t(f[1])) - sec(t(f[0]))).toFixed(2).replace('.', ','), sepBefore: f[0].previousElementSibling.classList.contains('rk-sep'), pts: f[1].querySelector('.dr-ch-pts').textContent }); })()`));
  ok(tail.places.join() === '13,14' && tail.mine && tail.sepBefore && tail.above === '' && /^\+\d+,\d\d al 13\.º$/.test(tail.gap) && Math.abs(Number(tail.gap.slice(1).split(' ')[0].replace(',', '.')) - Number(tail.real.replace(',', '.'))) < 0.011 && tail.pts === '1 pt', `far down: places 13 and 14 after «⋯», the player's gap is to the driver above (${JSON.stringify(tail)})`);
  await b.evaluate("document.getElementById('board').scrollIntoView({ block: 'start' }); scrollBy(0, -12); 1"); await sleep(200);
  await b.shot('championship-far-390');
  await b.evaluate(tab('temporada')); await sleep(300);
  ok(await b.evaluate("(f => f.length === 12 && f[10].dataset.puesto === '13' && f[11].dataset.puesto === '14' && f[11].classList.contains('yo'))([...document.querySelectorAll('#board .rk-fila')])"), 'far down: «Temporada» too: the driver above and the player after «⋯»');
  const READ = `(async () => { const { ladder } = await import('/drift/rivals.js'), E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), P = await import('/drift/pacer.js');
    const track = E.buildTrack(T.TRACKS.c07), md = P.medalsOf(P.pacerGhost(track, { level: 'expert' }), 'c07'), ace = Math.min(...(await ladder(track)).map(v => v.ghost.time));
    const lv = document.querySelector('#board .dr-ch-level'), mid = n => (r => r.top + r.height / 2)(n.getBoundingClientRect());
    return JSON.stringify({ title: lv.querySelector('.dr-ch-level-title').textContent, ends: [...lv.querySelectorAll('.dr-ch-goal-end')].map(x => x.innerText.replace(/\\s+/g, ' ').trim()), left: lv.querySelector('.dr-ch-goal-left')?.textContent ?? null,
      at: lv.querySelector('.dr-ch-goal-me').dataset.at, clear: (m => [...lv.querySelectorAll('.dr-ch-goal-end')].every(e => { const r = e.getBoundingClientRect(); return m.right <= r.left + 0.5 || m.left >= r.right - 0.5; }))(lv.querySelector('.dr-ch-goal-me').getBoundingClientRect()), car: lv.querySelector('.dr-ch-goal-me canvas')?.width > 0, off: Math.abs(mid(lv.querySelector('.dr-ch-goal-me')) - mid(lv.querySelector('.dr-ch-goal-done'))), said: lv.querySelector(':scope > .muted')?.textContent ?? null,
      clocks: [md.bronze, md.silver, md.gold].map(E.clock), marks: [md.bronze, md.silver, md.gold], aceShown: document.getElementById('screen-intro').innerText.includes(E.clock(ace)), buttons: lv.querySelectorAll('button, a').length }); })()`;
  // (the progress in «Circuitos» is the player's own: Eva takes Axel's, Olga's or Sole's time for each level, and the cover reloads)
  const levelOf = async who => { await b.evaluate(`(async () => { const S = await import('/drift/season.js'), E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), k = S.boardKeyOf(E.buildTrack(T.TRACKS.c07), 2971);
    const db = JSON.parse(localStorage.getItem('juegos-de-salon:prueba:records-db')), w = db.driftTimes[k], me = Object.keys(w).find(id => w[id].n === 'Eva'); w[me].t = w['${who}'].t;
    localStorage.setItem('juegos-de-salon:prueba:records-db', JSON.stringify(db)); return 1; })()`);
    await b.go(SITE + '/drift/?x'); await b.until("document.querySelectorAll('#board .dr-ch-tabs button').length === 3", 20000); await sleep(2500);
    await b.evaluate(tab('circuitos')); await b.until("document.querySelector('#board .dr-ch-level')", 8000); await sleep(300); return JSON.parse(await b.evaluate(READ)); };
  const shotLevel = async name => { await b.evaluate("document.querySelector('#board .dr-ch-level').scrollIntoView({ block: 'center' }); 1"); await sleep(200); await b.shot(name); };
  const aceL = await levelOf('bbbb0001'); await shotLevel('championship-level-ace-390');
  const goldL = await levelOf('bbbb0002'); await shotLevel('championship-level-gold-390');
  const nearL = await levelOf('bbbb0011'); await shotLevel('championship-level-near-390');
  // (on a 320 px phone the car's nose covered the next level's time, the player agent, 2026-12-10: the car stays on the line)
  await b.resize(320, 640); await sleep(300);
  const narrow = JSON.parse(await b.evaluate(READ)); await shotLevel('championship-level-near-320');
  const aceNarrow = await levelOf('bbbb0001');
  await b.resize(); await sleep(300);
  ok(aceL.ends.join('|') === 'Oro ' + aceL.clocks[2] + '|As' && aceL.left === null && /^Nivel As/.test(aceL.said) && !aceL.aceShown, `levels: the ace: gold behind, the ace reached, and still no ace's time (${JSON.stringify({ ...aceL, marks: undefined })})`);
  ok(goldL.ends.join('|') === 'Oro ' + goldL.clocks[2] + '|As secreto' && goldL.left === '?' && goldL.at === '10' && goldL.clear && !goldL.aceShown, `levels: gold: the ace is the next, secret: no time, «?», and the car stands at the start so the line says nothing of it (${JSON.stringify({ ...goldL, marks: undefined })})`);
  ok(nearL.ends.join('|') === 'Plata ' + nearL.clocks[1] + '|Oro ' + nearL.clocks[2] && nearL.left === '42 centésimas' && nearL.off < 1 && nearL.clear && narrow.clear && narrow.off < 1 && aceNarrow.clear, `levels: under a second from gold, in hundredths (the owner, 2026-12-10: «no en fracción de segundos»): «${nearL.left}»`);
}

// The week after (2026-12-16): another course, so round 1 is closed and its course is in the archive
{
  const b = await launch({ port: 0, dir: OUT + '/next', out: OUT, width: 390, height: 844, clock: '2026-12-16' });
  await b.go(SITE + '/drift/?x');
  const S = JSON.parse(await b.evaluate(seed));
  b.flags({ 'drift-championship': 'all' });
  await b.go(SITE + '/drift/?x');
  ok(await b.until("document.querySelectorAll('#board .dr-ch-tabs button').length === 3 && /Fecha 2 de 8/.test(document.getElementById('week-kicker').textContent)", 20000), `next week: the new course is round 2 («${await b.evaluate("document.getElementById('week-kicker').textContent + ' · ' + document.getElementById('week-name').textContent")}»)`);
  // (390 px, the commonest phone: the player agent saw «Tempora…», 2026-12-09)
  ok(await b.evaluate("[...document.querySelectorAll('#board .dr-ch-tabs button')].every(x => x.scrollWidth <= x.clientWidth + 1)"), `390: the three tabs keep their letters (${await b.evaluate("[...document.querySelectorAll('#board .dr-ch-tabs button')].map(x => x.scrollWidth + '/' + x.clientWidth).join()")})`);
  ok(await b.until("!!document.querySelector('#board .rk-centro')", 8000) && /Nadie ha corrido todavía/.test(await b.evaluate(`${board}.innerText`)), 'next week: «Semana» is empty: the ranking starts again for everyone');
  await b.evaluate(tab('temporada')); await sleep(300);
  const season = JSON.parse(await b.evaluate(rows));
  ok(/Ana 1 fecha 25$/.test(season[0]) && /Eva \(tú\) 1 fecha 15$/.test(season[2]), `next week: «Temporada» keeps round 1's points (${JSON.stringify(season)})`);
  await b.evaluate(tab('circuitos')); await sleep(300);
  const mine = await b.evaluate(`${board}.innerText.replace(/\\s+/g, ' ')`);
  ok(/Esta semana · fecha 2 Por los puntos .*Aún sin correr esta fecha.*Archivo · fecha 1 Sin puntos .*15 puntos/i.test(mine) && /tu mejor/.test(mine) === false, `next week: «Circuitos»: round 2 not raced yet, round 1 below it with its points («${mine.slice(0, 260)}»)`);
  ok(/Archivo · fecha 1 Sin puntos/i.test(await b.evaluate(`${board}.innerText.replace(/\\s+/g, ' ')`)) && await b.evaluate("[...document.querySelectorAll('#board .dr-ch-card .btn')].map(x => x.textContent).join() === '🏁 Correr por el récord'"), 'next week: «Circuitos»: round 1\'s course in the archive, to race for its record');
  await b.shot('championship-archive-412');
  await b.evaluate("document.querySelector('#board .dr-ch-card .btn').click(); 1"); await sleep(1200);
  ok(await b.evaluate("document.getElementById('week-kicker').textContent === 'Archivo · sin puntos' && /lomas suaves/i.test(document.getElementById('week-name').textContent) && window.__drift.stage === 'c07'"), `next week: picked, the cover's card is the earlier course, with no points («${await b.evaluate("document.getElementById('week-kicker').textContent + ' · ' + document.getElementById('week-name').textContent")}»)`);
  const line = await b.evaluate("document.getElementById('ghost-rivals').innerText.replace(/\\s+/g, ' ')");
  ok(new RegExp('Tu récord: ' + (await b.evaluate(`import('/drift/engine.js').then(E => E.clock(${S.eva}))`)).replace('.', '\\.')).test(line), `next week: picked, the cover says the player's record there, as «Circuitos» does («${line}»)`);
  ok(await b.evaluate("[...document.querySelectorAll('#board .dr-ch-card .btn')].map(x => x.textContent).join() === '↩ Al circuito de la semana'"), 'next week: the week\'s course offers the way back');
  await b.evaluate("document.querySelector('#board .dr-ch-card .btn').click(); 1"); await sleep(1200);
  ok(await b.evaluate("/Fecha 2 de 8/.test(document.getElementById('week-kicker').textContent) && window.__drift.stage !== 'c07'"), 'next week: back, the cover is the week\'s course again');
}

console.log(failures ? `\n✗ ${failures} check(s) failed` : '\n✓ drift championship: rounds, points, the season, courses with the player’s progress, «Tu auto» in columns');
process.exit(failures ? 1 : 0);
