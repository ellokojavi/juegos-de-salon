// La Copa's card on the home page (flag copa-hoy, in the lab): with a day of this phone's cup left to
// play, ▶ Jugar hoy and a link to that day, at One a Day's height; once played, ✅ Día 3 en 5h on one line
// (flag copa-espera, in the lab), still at One a Day's height; with the final played, ✅ Cierra en….
// Prints ✗ if something fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { nuevaMeta, porJugar } from '../../../public/cup/engine.js';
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

for (const [width, cup, name, lang = 'es', icons = false] of [[390, L, 'pending'], [320, L, 'pending-320'], [390, jugada, 'played'], [320, jugada, 'played-320'], [390, final, 'final'], [320, final, 'final-320'], [375, final, 'final-en', 'en'], [320, final, 'final-pt-320', 'pt'], [390, final, 'icons', 'es', true], [320, final, 'icons-320', 'es', true], [320, jugada, 'icons-played-320', 'es', true]]) {
  const b = await launch({ dir: `${OUT}/p-${name}`, out: OUT, width, height: 800 });
  const ev = e => b.evaluate(e);
  const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
  // The home page players see since the icons came out: the tests hold it off by default (flags-held.json)
  if (icons) b.flags({ 'home-carousels': 'all', profile: 'all' });
  await b.go(`${SITE}/?test`);
  await ev(`localStorage.setItem('juegos-de-salon:lang', '${lang}'); localStorage.setItem('juegos-de-salon:copa:mias', ${JSON.stringify(JSON.stringify([{ code: 'K7Q2X', nombre: 'Ana', copa: 'Copa' }]))});
    localStorage.setItem('juegos-de-salon:copa:hoy:K7Q2X', ${JSON.stringify(JSON.stringify(porJugar(cup, 'aaaaaa', Date.now())))});
    localStorage.setItem('juegos-de-salon:copa:lista:K7Q2X', ${JSON.stringify(JSON.stringify(cup))}); 1`);
  await b.go(`${SITE}/?test`);
  await waitFor(`!!document.querySelector('.uad-card:not(.reserva)')`);
  const card = `document.querySelector('.game-card.torneo')`;
  if (cup === L) {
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
      ok(await waitFor(`/^✅ Día 3 en/.test(document.getElementById('copa-hoy-chip')?.textContent || '')`), 'back after playing: the card says ✅ Día 3, not ▶ Jugar');
      ok(await ev(`${card}.getAttribute('href').endsWith('cup/?K7Q2X')`), 'back after playing: it opens the cup, not the day played');
    }
  } else if (cup === final) {
    ok(await waitFor(`/^✅ (Cierra en|Closes in|Fecha em) \\d/.test(document.getElementById('copa-hoy-chip')?.textContent || '')`), `${width}px ${lang} final played: ✅ Cierra en…`);
    // The chip ran out of the card, over One a Day's (a player's iPhone)
    ok(await ev(`(() => { const c = document.getElementById('copa-hoy-chip'), k = ${card}, r = c.getBoundingClientRect(), q = k.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(c); const x = t.getBoundingClientRect(); return r.right <= q.right - 8 && r.left >= q.left + 8 && x.right <= r.right && x.height < 30; })()`), `${width}px ${lang} final played: the chip and its text stay inside the card`);
    ok(await ev(`${card}.getAttribute('href').endsWith('cup/?K7Q2X')`), 'final played: it opens the cup');
  } else {
    ok(await waitFor(`/^✅ Día 3 en \\d+[hm]/.test(document.getElementById('copa-hoy-chip')?.textContent || '')`), `${width}px played today: ✅ Día 3 en Xh`);
    // Small text (#1029), and inside the card: one line alone passed while it ran out of it
    ok(await ev(`(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('copa-hoy-chip')); const x = r.getBoundingClientRect(), q = ${card}.getBoundingClientRect(); return x.height < 30 && x.right <= q.right - 8; })()`), `${width}px played today: the chip is two lines at most, and inside the card`);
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
process.exit(failures ? 1 : 0);
