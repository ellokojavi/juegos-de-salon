// La Copa's card on the home page (flag copa-hoy, in the lab): with a day of this phone's cup left to
// play, ▶ Jugar hoy and a link to that day, at One a Day's height; once played, the time left big over
// «para el día 3» (flag copa-espera), «para empezar» before the cup starts and «para el cierre» with the
// final played, still at One a Day's height; with two cups, the name of the one it speaks of.
// Prints ✗ if something fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { nuevaMeta, porJugar, recorteLista } from '../../../public/cup/engine.js';
const OUT = output('/tmp/home-cup-today');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };

// A 7-day cup that started yesterday: day 1 in its grace day and day 2 open
const inicio = new Date(Date.now() - 24 * 3600e3).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
const meta = nuevaMeta({ nombre: 'Copa', dias: 7, inicio, tz: 'America/Los_Angeles', admin: 'aaaaaa', creada: 0 });
const L = { meta, players: { aaaaaa: { name: 'Ana', at: 1 } }, results: {} };
const jugada = { ...L, results: { 1: { aaaaaa: { s: 1, ms: 1 } }, 2: { aaaaaa: { s: 1, ms: 1 } } } };

// The same cup on its last day, every day played: the final played, the cup still open
const ultimo = nuevaMeta({ nombre: 'Copa', dias: 7, inicio: new Date(Date.now() - 6 * 24 * 3600e3).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }), tz: 'America/Los_Angeles', admin: 'aaaaaa', creada: 0 });
const final = { meta: ultimo, players: L.players, results: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(d => [d, { aaaaaa: { s: 1, ms: 1 } }])) };

// Not started yet (day 1 in two days), and a second cup with a long name, for the card to name the one it speaks of
const pronto = { ...L, meta: nuevaMeta({ nombre: 'Copa', dias: 7, inicio: new Date(Date.now() + 2 * 24 * 3600e3).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }), tz: 'America/Los_Angeles', admin: 'aaaaaa', creada: 0 }) };
const LARGO = 'Los primos de Valdivia y sus amigos';
const named = c => ({ ...c, meta: { ...c.meta, name: LARGO } });
const TIME = '\\d+[dhm]( \\d+h)?';

for (const [width, cup, name, lang = 'es', icons = false, two = false] of [[390, L, 'pending'], [320, L, 'pending-320'], [390, jugada, 'played'], [320, jugada, 'played-320'], [390, final, 'final'], [320, final, 'final-320'], [375, final, 'final-en', 'en'], [320, final, 'final-pt-320', 'pt'], [390, final, 'icons', 'es', true], [320, final, 'icons-320', 'es', true], [320, jugada, 'icons-played-320', 'es', true],
  [390, pronto, 'soon', 'es', true], [320, pronto, 'soon-320', 'es', true], [320, pronto, 'soon-en-320', 'en', true], [320, pronto, 'soon-pt-320', 'pt', true],
  [390, named(jugada), 'two-wait', 'es', true, true], [320, named(jugada), 'two-wait-320', 'es', true, true], [390, named(L), 'two-play', 'es', true, true], [320, named(L), 'two-play-320', 'es', true, true]]) {
  const b = await launch({ dir: `${OUT}/p-${name}`, out: OUT, width, height: 800 });
  const ev = e => b.evaluate(e);
  const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
  // The home page players see since the icons came out: the tests hold it off by default (flags-held.json)
  if (icons) b.flags({ 'home-carousels': 'all', profile: 'all' });
  await b.go(`${SITE}/?test`);
  await ev(`localStorage.setItem('juegos-de-salon:lang', '${lang}'); localStorage.setItem('juegos-de-salon:copa:mias', ${JSON.stringify(JSON.stringify([...(two ? [{ code: 'MENYF', nombre: 'Ana', copa: 'Oficina' }] : []), { code: 'K7Q2X', nombre: 'Ana', copa: 'Copa' }]))});
    localStorage.setItem('juegos-de-salon:copa:hoy:K7Q2X', ${JSON.stringify(JSON.stringify(porJugar(cup, 'aaaaaa', Date.now())))});
    localStorage.setItem('juegos-de-salon:copa:lista:K7Q2X', ${JSON.stringify(JSON.stringify(cup))});
    ${two ? `localStorage.setItem('juegos-de-salon:copa:hoy:MENYF', ${JSON.stringify(JSON.stringify(porJugar(pronto, 'aaaaaa', Date.now())))});` : ''} 1`);
  await b.go(`${SITE}/?test`);
  await waitFor(`!!document.querySelector('.uad-card:not(.reserva)')`);
  const card = `document.querySelector('.game-card.torneo')`;
  // The box and its texts inside the card, and each text whole (only a cup's name may end in «…»)
  const boxed = `(() => { const c = document.getElementById('copa-hoy-chip'), r = c.getBoundingClientRect(), q = ${card}.getBoundingClientRect(); return r.right <= q.right - 8 && r.left >= q.left + 8 && [...c.querySelectorAll('span')].every(x => { const y = x.getBoundingClientRect(); return y.left >= r.left && y.right <= r.right && y.bottom <= r.bottom && (x.classList.contains('copa-nombre') || x.scrollWidth <= x.clientWidth + 1); }); })()`;
  if (two) {
    const says = cup.results[1] ? `^${TIME}${LARGO} · día 3$` : `^▶ Jugar hoy${LARGO}$`;
    ok(await waitFor(`new RegExp(${JSON.stringify(says)}).test(document.getElementById('copa-hoy-chip')?.textContent || '')`), `${width}px two cups: it names the one it speaks of`);
    ok(await ev(boxed), `${width}px two cups: all inside the card, only the name cut`);
    ok(await ev(`${card}.getAttribute('href').includes('cup/?K7Q2X')`), 'two cups: it opens that one');
  } else if (cup === pronto) {
    const says = `^${TIME}${{ es: 'para empezar', en: 'until it starts', pt: 'para começar' }[lang]}$`;
    ok(await waitFor(`new RegExp(${JSON.stringify(says)}).test(document.getElementById('copa-hoy-chip')?.textContent || '')`), `${width}px ${lang} not started: the time left, and no ✅`);
    ok(await ev(boxed), `${width}px ${lang} not started: all inside the card`);
  } else if (cup === L) {
    ok(await waitFor(`!!document.getElementById('copa-hoy-chip')`), `${width}px: ▶ Jugar hoy on La Copa's card`);
    ok(await ev(`${card}.getAttribute('href').endsWith('cup/?K7Q2X&day=1')`), `${width}px: it opens the day left (day 1, in its grace day)`);
    ok(await ev(`Math.abs(${card}.offsetHeight - document.querySelector('.uad-card').offsetHeight) <= 1`), `${width}px: as tall as One a Day's card`);
    ok(await ev(`${card}.scrollWidth <= ${card}.clientWidth + 1`), `${width}px: nothing overflows the card`);
    if (width === 390) {
      // Back from the cup's day (bfcache, or the tab shown again): the page was as it was, ▶ included;
      // La Copa kept the day played on finishing, and the card is drawn again from it (owner's report)
      await ev(`localStorage.setItem('juegos-de-salon:copa:hoy:K7Q2X', ${JSON.stringify(JSON.stringify(porJugar(jugada, 'aaaaaa', Date.now())))});
        localStorage.setItem('juegos-de-salon:copa:lista:K7Q2X', ${JSON.stringify(JSON.stringify(jugada))});
        document.dispatchEvent(new Event('visibilitychange')); 1`);
      ok(await waitFor(`/para el día 3$/.test(document.getElementById('copa-hoy-chip')?.textContent || '')`), 'back after playing: the card says how long until day 3, not ▶ Jugar');
      ok(await ev(`${card}.getAttribute('href').endsWith('cup/?K7Q2X')`), 'back after playing: it opens the cup, not the day played');
    }
  } else if (cup === final) {
    ok(await waitFor(`/^\\d.*(para el cierre|until it closes|para fechar)$/.test(document.getElementById('copa-hoy-chip')?.textContent || '')`), `${width}px ${lang} final played: the time until it closes`);
    // The chip ran out of the card, over One a Day's (a player's iPhone)
    ok(await ev(boxed), `${width}px ${lang} final played: the box and its text inside the card`);
    ok(await ev(`${card}.getAttribute('href').endsWith('cup/?K7Q2X')`), 'final played: it opens the cup');
  } else {
    ok(await waitFor(`/^\\d+[hm]para el día 3$/.test(document.getElementById('copa-hoy-chip')?.textContent || '')`), `${width}px played today: the time until day 3`);
    ok(await ev(boxed), `${width}px played today: the box and its text inside the card`);
    // Beside One a Day played, both boxes are the same height (#1029)
    ok(await ev(`!document.querySelector('.uad-card.hecho') || Math.abs(document.getElementById('copa-hoy-chip').offsetHeight - document.querySelector('.uad-card.hecho .uad-card-chip').offsetHeight) <= 2`), `${width}px played today: as tall as One a Day's box`);
    // Lined up: a longer blurb on one card does not push its box lower than the other's (owner's screenshot)
    // One a Day played as in the screenshot (its #2 box), and La Copa's blurb a line longer than One a Day's
    await ev(`(() => { const u = document.querySelector('.uad-card'); u.classList.add('hecho'); u.querySelector('.meta').innerHTML = '<a class="uad-card-chip"><span class="uad-card-pos">#2</span><span class="uad-card-sub"><b>1562 pts</b></span></a>';
      const t = ${card}.querySelector('.tag'); t.textContent += ' ' + t.textContent; })()`);
    ok(await ev(`!document.querySelector('.uad-card.hecho') || ['top', 'bottom'].every(k => Math.abs(document.getElementById('copa-hoy-chip').getBoundingClientRect()[k] - document.querySelector('.uad-card.hecho .uad-card-chip').getBoundingClientRect()[k]) <= 2)`), `${width}px played today: lined up with One a Day's box`);
    ok(await ev(`${card}.getAttribute('href').endsWith('cup/?K7Q2X')`), 'played today: it opens the cup');
    ok(await ev(`Math.abs(${card}.offsetHeight - document.querySelector('.uad-card').offsetHeight) <= 1`), 'played today: as tall as One a Day\'s card');
  }
  // The top bar (flag home-pill-bar, #1027): its buttons as tall as the language toggle
  if (!icons) ok(await ev(`[...document.querySelectorAll('.portada-barra .tools .icon-btn, .portada-barra .tools .sound-toggle')].every(x => Math.abs(x.offsetHeight - document.querySelector('.portada-barra .lang-toggle').offsetHeight) <= 1)`), `${width}px: the top bar's buttons are as tall as the language toggle`);
  await ev(`${card}.scrollIntoView({ block: 'center' })`); await sleep(300);
  await b.shot(name);
  b.close();
}

// The player's place beside the time left (lab flag cup-card-place): from the copy this phone keeps at once, then as La
// Copa's own table has it now (the test store, through /cup/history/), whole and inside the box at every width
const others = Object.fromEntries('bcdefghijklm'.split('').map((c, i) => [c.repeat(6), { name: `J${i}`, at: i + 2 }]));
const group = n => ({ aaaaaa: { name: 'Ana', at: 1 }, ...Object.fromEntries(Object.entries(others).slice(0, n - 1)) });
// Everyone but the first `ahead` played worse than Ana
const played = (c, days, n, ahead) => ({ ...c, players: group(n), results: Object.fromEntries(days.map(d => [d, Object.fromEntries(Object.keys(group(n)).map((p, i) => [p, { s: i === 0 ? 50 : i <= ahead ? 90 - i : 40 - i, ms: 1000 }]))])) });
const LAST = [1, 2, 3, 4, 5, 6, 7];
for (const [width, name, cup, says, at, lang = 'es', two = false] of [
  [502, 'place', played(L, [1, 2], 6, 2), 'para el día 3', 3], [390, 'place-390', played(L, [1, 2], 6, 2), 'para el día 3', 3], [320, 'place-320', played(L, [1, 2], 6, 2), 'para el día 3', 3],
  [502, 'place-12-en', played(L, [1, 2], 6, 2), 'until day 3', 12, 'en'], [320, 'place-12-en-320', played(L, [1, 2], 6, 2), 'until day 3', 12, 'en'],
  [320, 'place-final-pt-320', played(final, LAST, 6, 0), 'para fechar', 1, 'pt'], [900, 'place-wide', played(final, LAST, 6, 0), 'para el cierre', 1],
  // A phone that draws its text bigger, as the owner's (126 %)
  [502, 'place-big-text', played(L, [1, 2], 6, 2), 'para el día 3', 3], [390, 'place-big-text-12-pt-390', played(L, [1, 2], 6, 2), 'para o dia 3', 12, 'pt'],
  [320, 'place-two-320', played(named(L), [1, 2], 6, 2), `${LARGO} · día 3`, 3, 'es', true]]) {
  const b = await launch({ dir: `${OUT}/p-${name}`, out: OUT, width, height: 800 });
  const ev = e => b.evaluate(e);
  const chip = `document.getElementById('copa-hoy-chip')`;
  const waitFor = async (expr, ms = 10000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
  b.flags({ 'home-carousels': 'all', profile: 'all', 'cup-card-place': 'all' });
  await b.go(`${SITE}/?test`);
  // The copy on this phone is old: it says #5. With #12 the cup cannot be read, and the place kept stays
  const unread = at === 12, copy = { ...recorteLista(cup, 'aaaaaa', Date.now()), place: { at: unread ? 12 : 5, of: unread ? 40 : 6 } };
  const seed = (key, value) => `localStorage.setItem('juegos-de-salon:${key}', ${JSON.stringify(typeof value === 'string' ? value : JSON.stringify(value))});`;
  // (a profile kept from an earlier run still has the cup it could read)
  await ev(`localStorage.clear(); ${seed('lang', lang)} ${seed('copa:mias', [...(two ? [{ code: 'MENYF', nombre: 'Ana', copa: 'Oficina' }] : []), { code: 'K7Q2X', nombre: 'Ana', copa: 'Copa' }])}
    ${seed('copa:hoy:K7Q2X', porJugar(cup, 'aaaaaa', Date.now()))} ${seed('copa:lista:K7Q2X', copy)}
    ${two ? seed('copa:hoy:MENYF', porJugar(pronto, 'aaaaaa', Date.now())) : ''} 1`);
  if (width === 502 && lang === 'es') {
    await b.go(`${SITE}/?test`);
    ok(await waitFor(`/^#5\\d/.test(${chip}?.textContent || '')`), `the place this phone kept, at once and while the cup cannot be read (${await ev(`${chip}?.textContent`)})`);
  }
  if (!unread) await ev(`${seed('copa:prueba', { K7Q2X: cup })} 1`);
  await b.go(`${SITE}/?test`);
  if (name.includes('big-text')) await ev(`document.head.insertAdjacentHTML('beforeend', '<style>* { -webkit-text-size-adjust: 126% !important; text-size-adjust: 126% !important; }</style>'); 1`), await sleep(500);
  ok(await waitFor(`new RegExp(${JSON.stringify(`^#${at}${TIME}${says}$`)}).test(${chip}?.textContent || '')`), `${width}px ${lang}: #${at}, ${unread ? 'as this phone kept it' : 'as the cup has it now'}, before the time left (${await ev(`${chip}?.textContent`)})`);
  ok(await ev(`(() => { const c = ${chip}, r = c.getBoundingClientRect(), p = c.querySelector('.copa-lugar').getBoundingClientRect(), t = c.querySelector('.copa-tiempo').getBoundingClientRect();
    return p.right <= t.left + 1 && [...c.querySelectorAll('span')].every(x => { const y = x.getBoundingClientRect(); return y.left >= r.left + 6 && y.right <= r.right - 6 && y.top >= r.top && y.bottom <= r.bottom && (x.classList.contains('copa-nombre') || x.scrollWidth <= x.clientWidth + 1); }); })()`), `${width}px ${lang}: the place at the left of the time, all inside the box`);
  if (width === 320 && at === 12) {
    // The longest wait: the figures shrink again, the unit no smaller than 11 px
    await ev(`(() => { const t = ${chip}.querySelector('.copa-tiempo'); t.firstChild.textContent = '1'; t.children[0].textContent = 'd '; t.append('23', Object.assign(document.createElement('small'), { textContent: 'h' })); ${chip}.style.minHeight = '61px'; })()`); await sleep(300);
    ok(await ev(`(() => { const c = ${chip}, r = c.getBoundingClientRect(); return [...c.children].every(x => { const y = x.getBoundingClientRect(); return y.left >= r.left + 6 && y.right <= r.right - 6; }) && parseFloat(getComputedStyle(c.querySelector('small')).fontSize) >= 11; })()`), `320px: «#12 1d 23h» fits, its units still read`);
    await ev(`${chip}.style.minHeight = ''`);
  }
  // One a Day played, its #2 box beside it: the same height (not with bigger text, where each figure fits its own box), figure and colours
  await ev(`(() => { const u = document.querySelector('.uad-card'); u.classList.add('hecho'); u.querySelector('.meta').innerHTML = '<a class="uad-card-chip"><span class="uad-card-pos">#2</span><span class="uad-card-sub"><b>1562 pts</b></span></a>'; })()`);
  ok(await ev(`(() => { const a = getComputedStyle(${chip}.querySelector('.copa-lugar')), b = getComputedStyle(document.querySelector('.uad-card-pos')); return ['backgroundImage', 'fontFamily', 'fontWeight', 'color'].every(k => a[k] === b[k]) && (${name.includes('big-text')} || Math.abs(${chip}.offsetHeight - document.querySelector('.uad-card-chip').offsetHeight) <= 2); })()`), `${width}px ${lang}: One a Day's figure, and as tall as its box`);
  await ev(`document.querySelector('.game-card.torneo').scrollIntoView({ block: 'center' })`); await sleep(300);
  await b.shot(name);
  b.close();
}
process.exit(failures ? 1 : 0);
