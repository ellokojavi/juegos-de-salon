// Matiz (at /hue/, out of the lab behind flags/hue): its card in the lab points at the page; the cover's palette marbles by itself; the daily colour played with a real finger (a hold pours, a tap is
// exactly one drop, a double tap on Mezclar stirs once), a daily colour's sheet with its score, hint and recipe, a reload
// mid-pour that comes back with the same paint, the third colour's own sheet and then the day's result (D-663, C-22), practice's
// result, a retry that does not count, and the recipe that ends the colour. Usage: node tools/e2e/hue/game.mjs <output-folder>
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';
import { doubleTap } from '../double-tap.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ port: 0, dir: OUT + '/p', out: OUT, width: 390, height: 844 });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const ev = e => b.evaluate(e), G = 'window.__hue', URL_ = SITE + '/hue/?lang=es';
const J = async e => JSON.parse(await ev(`JSON.stringify(${e})`));
const until = (e, ms = 15000) => b.until(e, ms), click = q => ev(`document.querySelector('${q}').click(); 1`);
const amounts = () => J(`${G}.state().amounts`);
/** A real finger on a paint button: down, held for `ms`, up. */
const touch = (type, x, y) => b.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const hold = async (pi, ms) => {
  const [x, y] = await J(`(() => { const r = document.querySelector('.hu-pot[data-i="${pi}"] .hu-blob').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await touch('touchStart', x, y); await sleep(ms); await touch('touchEnd'); await sleep(200);
};
/** Mixes with an impatient thumb and waits for what the mix leads to. */
// Mezclar opens a frame after the paint lands, late on a slow machine
const ready = () => until("!document.getElementById('btn-mix').disabled", 5000);
const mix = async done => { await ready(); await doubleTap(b, '#btn-mix'); return until(done, 20000); };

// Its card in the lab points at the page, ready to launch, and the old address still opens it
await b.go(SITE + '/labs/'); await sleep(300);
ok(await ev("document.querySelector('#seccion-hue #btn-hue')?.getAttribute('href') === '../hue/'"), 'the lab\'s card points at /hue/');
await b.go(SITE + '/labs/hue/?lang=es'); await sleep(600);
ok(await ev("location.pathname === '/hue/'"), 'the old /labs/hue/ link opens it');
await ev('localStorage.clear(); 1'); await b.go(URL_); await sleep(700);

// The cover: its two modes, and the palette on its stage marbling by itself
ok(await ev("[...document.querySelectorAll('.mode')].map(m => m.dataset.mode).join() === 'daily,practice' && /Color del día/.test(document.querySelector('.mode').textContent)"), 'the cover offers the daily colour and practice');
const frame = "(() => { const c = document.getElementById('demo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 97) n = (n * 31 + d[i]) % 1e9; return n; })()";
const one = await ev(frame); await sleep(900);
ok(one && one !== await ev(frame), 'the palette on the cover marbles by itself');
await b.shot('cover');

// The daily's first colour, with the finger: a hold pours more the longer it is held, a tap is one drop
await click('.mode[data-mode=daily]'); await sleep(700);
ok(await b.active() === 'screen-play' && /Color 1 de 3/.test(await ev("document.getElementById('t-sub').textContent")), 'the daily starts on its first colour');
const big = await ev(`(a => a.indexOf(Math.max(...a)))(${G}.state().target.amounts)`);
await hold(big, 1200); await sleep(600);
const a1 = await amounts();
ok(a1[big] > 0.3 && await ev(`/\\d+ gotas/.test(document.querySelector('.hu-pot[data-i="${big}"] .hu-pc').textContent)`), `a hold pours (${a1[big].toFixed(2)} units, its drops counted)`);
await b.shot('pour');
const other = (big + 3) % 5, before = (await amounts())[other];
await hold(other, 60); await sleep(900);
ok(Math.abs((await amounts())[other] - before - 0.05) < 1e-9, 'a tap is exactly one drop');
ok(await ev(`${G}.bowl().front()`) === other, 'the machine turned that paint to the front');
// Two quick taps on two paints: the machine turns to each in turn and drops one of each, the last at the front
const [p1, p2] = [(big + 1) % 5, (big + 2) % 5], b1 = (await amounts())[p1], b2 = (await amounts())[p2];
await hold(p1, 40); await hold(p2, 40); await sleep(1500);
const a2 = await amounts();
ok(Math.abs(a2[p1] - b1 - 0.05) < 1e-9 && Math.abs(a2[p2] - b2 - 0.05) < 1e-9 && await ev(`${G}.bowl().front()`) === p2, 'two quick taps on two paints drop one of each, in order');
// The streak chip says what it counts, and a tap on it explains it
ok(/Racha 0/.test(await ev("document.getElementById('streak').textContent")) === false && /0/.test(await ev("document.getElementById('streak').textContent")), 'the daily chip counts days');
await click('#streak'); await sleep(200);
ok(await ev("!document.getElementById('streak-what').hidden && /días seguidos/.test(document.getElementById('streak-what').textContent)"), 'a tap on the chip explains what it counts');
ok(await ev("(() => { const r = document.getElementById('streak-what').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && e.closest('#streak-what') !== null; })()"), 'the note floats over the machine, not under its drawing');
await hold((big + 4) % 5, 40); await sleep(300);
ok(await ev("document.getElementById('streak-what').hidden"), 'pouring closes the note');

// A reload mid-pour comes back with the same paint in the bowl
await b.go(URL_); await sleep(700);
ok(await ev("!!document.getElementById('btn-resume') && /mezcla a medias/.test(document.getElementById('resume-title').textContent)"), 'the cover offers the mix left halfway');
await click('#btn-resume'); await sleep(600);
const back = await amounts();
ok(Math.abs(back[big] - a1[big]) < 1e-9 && Math.abs(back[other] - before - 0.05) < 1e-9, 'continuing puts the same paint back');

// Mezclar, tapped twice: one stir, the colour flies to its swatch, the sheet says how it went
await ev(`(() => { const t = ${G}.state().target.amounts, a = ${G}.state().amounts; t.forEach((v, i) => { if (v > a[i]) ${G}.pour(i, v - a[i]); }); })(); 1`);
ok(await mix(`document.getElementById('sheet').classList.contains('hu-open') && !!document.getElementById('btn-next')`), 'a double tap on Mezclar stirs once and opens the sheet');
await sleep(2600);
ok(await ev(`${G}.memory().days[Object.keys(${G}.memory().days)[0]].rounds.length === 1`), 'one colour counted, not two');
ok(await ev("/^\\d+$/.test(document.querySelector('#sheet .hu-n').textContent) && !!document.querySelector('#sheet .hu-tip') && !!document.querySelector('#sheet .hu-bars i')"), 'the sheet shows the score, the hint and the recipe');
ok(await ev("!!document.querySelector('#sw-yours').style.background"), 'the mix landed on its swatch');
ok(await ev("getComputedStyle(document.getElementById('sheet')).visibility === 'visible'"), 'the open sheet shows');
ok(await ev("(() => { const k = document.querySelector('#sheet .hu-key'); return k.innerText.replace(/\\s+/g, ' ').trim() === 'Objetivo Tu mezcla' && !!k.querySelector('.hu-key-t') && !!k.querySelector('.hu-key-y'); })()"), 'the compass says which mark is the target and which is your mix');
await b.shot('sheet');
await click('#btn-next'); await sleep(700);
ok(/Color 2 de 3/.test(await ev("document.getElementById('t-sub').textContent")), 'on to the second colour');
await sleep(600); ok(await ev("getComputedStyle(document.getElementById('sheet')).visibility === 'hidden'"), 'a closed sheet does not peek out under the buttons');

// One mix a colour: closed on the sheet, the next colour opens with an empty bowl, not with the paint just mixed;
// closed while it stirs, the mix counts all the same
await b.go(URL_); await sleep(700);
ok(await ev("document.getElementById('resume-title').textContent === '⏯ Te quedan 2 colores de hoy' && !/Borrar/.test(document.getElementById('resume-slot').textContent)"), 'with no paint in the bowl the cover says how many of the day\'s colours are left, with nothing to delete');
await click('#btn-resume'); await sleep(500);
ok(/Color 2 de 3/.test(await ev("document.getElementById('t-sub').textContent")) && (await amounts()).every(v => v === 0), 'a reload after a mix goes on to the next colour with an empty bowl');

// The second, then the third: told like the others, sheet and all, and its button opens the day's result (D-663)
await ev(`${G}.pourRecipe(); 1`); await ready(); await click('#btn-mix'); await sleep(900);
await b.go(URL_); await sleep(700); await click('#btn-resume'); await sleep(500);
ok(/Color 3 de 3/.test(await ev("document.getElementById('t-sub').textContent")) && (await amounts()).every(v => v === 0), 'a reload while it stirs does not give the mix back');
await ev(`${G}.pourRecipe((a => a.indexOf(Math.max(...a)))(${G}.state().target.amounts), 1.6); 1`);
ok(await mix(`document.getElementById('sheet').classList.contains('hu-open') && !!document.getElementById('btn-next')`), 'the third mix opens its sheet too, like the first two');
await sleep(2600);
ok(await ev("document.getElementById('btn-next').textContent === 'Ver resultado' && /Era el último color/.test(document.querySelector('#sheet .hu-run').textContent) && !!document.querySelector('#sheet .hu-tip') && !!document.querySelector('#sheet .hu-key') && document.getElementById('sheet').innerText.match(/^\\d+/)[0] > 0"), 'with its score, compass and hint, and «Ver resultado»');
ok(await ev("(() => { const m = JSON.parse(localStorage.getItem('juegos-de-salon:hue:record-solo')); return m.run.cur === 1 && Object.values(m.days).some(d => d.due && d.rounds.length === 3); })()"), 'the day already counts for the streak, its score still to be saved');
await b.shot('sheet-third');
// A double tap at the same place: its second tap must not press what the result has there (C-14)
const [nx, ny] = await J("(() => { const r = document.getElementById('btn-next').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
await touch('touchStart', nx, ny); await touch('touchEnd'); await sleep(120); await touch('touchStart', nx, ny); await touch('touchEnd');
for (let t = 0; t < 40 && await b.active() !== 'screen-result'; t++) await sleep(100);
ok(await b.active() === 'screen-result', '«Ver resultado» opens the day\'s result');
await sleep(1800);
ok(await ev("/\\/300/.test(document.getElementById('result-score').textContent) && /Color del día #/.test(document.getElementById('result-title').textContent)"), 'the result says the day and its total of 300');
ok(await ev("!!document.querySelector('#fin-salidas a[href$=\"../\"]')"), 'the result goes back to the menu (C-19)');
ok(await ev("!!document.querySelector('#screen-result .rk-ranking')"), 'the result ends with the daily ranking');
await b.shot('result-daily');
ok(await ev("!Object.values(JSON.parse(localStorage.getItem('juegos-de-salon:hue:record-solo')).days).some(d => d.due)"), 'shown once, its score is no longer waiting');
failures += await checkResult(b, 'hue');

// Practice: a mistake, its hint in words, a retry that does not count, and the recipe that ends the colour
await click('#btn-again'); await sleep(700);
ok(/saca 85 o más para (empezar|seguir)/.test(await ev("document.getElementById('t-sub').textContent")), 'practice says what the colour needs for the streak');
ok(/^🔥Racha \d+\?$/.test(await ev("document.getElementById('streak').textContent")), 'the practice chip says Racha');
await ev(`${G}.pourRecipe((a => a.indexOf(Math.max(...a)))(${G}.state().target.amounts), 0.5); 1`);
ok(await mix(`!!document.querySelector('#screen-result.active #btn-retry')`), 'a practice colour ends on its result');
await sleep(2600);
const hint = await ev("document.querySelector('#screen-result .hu-tip').textContent");
ok(hint && !/\d/.test(hint), `the hint names no number («${hint}»)`);
await b.shot('result-practice');
failures += await checkResult(b, 'hue');
ok(await ev("!/Idéntica/.test(document.querySelector('#screen-result .hu-tags').textContent)"), 'a mix short of 100 is never called identical');
await click('#btn-retry'); await sleep(600);
ok(/Reintento/.test(await ev("document.getElementById('t-sub').textContent")), 'a retry says it does not count');
await ev(`${G}.pourRecipe(); 1`);
await mix(`!!document.querySelector('#screen-result.active #btn-retry')`); await sleep(2400);
ok(/no cuenta/.test(await ev("document.getElementById('result-how').textContent")), 'its result says so too');
await ev("document.getElementById('recipe-detail').open = true; 1"); await sleep(300);
ok(!await ev("!!document.getElementById('btn-retry')"), 'seeing the recipe ends the colour: no retry');

// A short phone (320×568), in every language: the card, the machine, the bowl and Mezclar all in sight, nothing scrolls
await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
for (const lang of ['es', 'en', 'pt']) {
  await b.go(SITE + `/hue/?lang=${lang}`); await sleep(500); await ev(`${G}.startPractice(); 1`); await sleep(600);
  const fit = await J("(() => { const m = document.getElementById('btn-mix').getBoundingClientRect(), c = document.getElementById('board').getBoundingClientRect(); return { mix: m.bottom <= innerHeight, board: c.height, scroll: document.documentElement.scrollWidth > innerWidth }; })()");
  ok(fit.mix && fit.board >= 140 && !fit.scroll, `320×568 ${lang}: Mezclar in sight and the bowl ${Math.round(fit.board)} px tall`);
  if (lang === 'es') await b.shot('play-320x568');
}
await b.send('Emulation.clearDeviceMetricsOverride');
await b.go(URL_); await sleep(500);

// Back on the cover, today's daily is played: its mode shows the day's result
await ev(`${G}.toIntro(); 1`); await sleep(400);
ok(await ev("/Ver el de hoy/.test(document.querySelector('.mode[data-mode=daily]').textContent)"), 'the cover now offers to see today\'s');
// Closed on the third colour's sheet, its result comes back with the offer to save the score still there
await ev("(() => { const k = 'juegos-de-salon:hue:record-solo', m = JSON.parse(localStorage.getItem(k)); Object.values(m.days).pop().due = true; localStorage.setItem(k, JSON.stringify(m)); return 1; })()");
await b.go(URL_); await sleep(700); await click('.mode[data-mode=daily]'); await sleep(600);
ok(await ev("document.querySelector('.screen.active').id === 'screen-result' && !!document.querySelector('#screen-result .rk-resultado')"), 'closed on the third sheet, the result comes back with its score to save');
await b.go(URL_); await sleep(700);
// A practice colour left halfway survives a look at the day's result, and another practice asks before deleting it
await ev(`${G}.startPractice(); 1`); await sleep(500); await ev(`${G}.pour(2, 1); 1`); await sleep(900);
await b.go(URL_); await sleep(700); await click('.mode[data-mode=daily]'); await sleep(500);
ok(await b.active() === 'screen-result', 'one tap sees today\'s result with a practice colour halfway');
await b.go(URL_); await sleep(700);
ok(await ev("/mezcla a medias/.test(document.getElementById('resume-title')?.textContent || '')"), 'the practice colour is still there');
await click('.mode[data-mode=practice]'); await sleep(200);
ok(await b.active() === 'screen-intro' && /se borra la mezcla/.test(await ev("document.querySelector('.mode[data-mode=practice]').textContent")), 'another practice asks before deleting it');
// Never opened again that day, its score is queued for the ranking on the next visit (a player signed in on this phone)
await ev("(() => { const k = 'juegos-de-salon:hue:record-solo', m = JSON.parse(localStorage.getItem(k)), d = Object.values(m.days).pop(); m.days['2026-12-31'] = { ...d, t0: Date.now() - 864e5, due: 60000 }; localStorage.setItem(k, JSON.stringify(m)); return 1; })()");
const TEST = URL_ + '&test';   // the test store, never a real player
await b.go(TEST); await sleep(700);   // signed out: nothing to send, and the mark goes
ok(await ev("!JSON.parse(localStorage.getItem('juegos-de-salon:hue:record-solo')).days['2026-12-31'].due"), 'a past day left on its sheet is settled on the next visit');
await ev("(async () => { const J = await (await import('../assets/js/jugador.js')).jugador(); await J.crear('Matizta', '1234'); const k = 'juegos-de-salon:hue:record-solo', m = JSON.parse(localStorage.getItem(k)); m.days['2026-12-31'].due = 60000; localStorage.setItem(k, JSON.stringify(m)); return 1; })()");
await b.go(TEST);
ok(await b.until("import('../assets/js/jugador.js').then(async m => { const J = await m.jugador(); const t = await J.tabla('hue_daily', 'siempre'); return (t.filas || t).some(f => f.s > 0 && JSON.stringify(f).includes('Matizta')); }).catch(() => false)", 12000, 400), 'and with a player its score reaches the ranking');
ok(!b.errors.length, 'no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
b.close();
// The tallest sheet on the shortest phone (the longest verdict, two long tags, a hint with its paint on three lines, in Portuguese) stops under the target card
const s = await launch({ port: 0, dir: OUT + '/short', out: OUT, width: 320, height: 568 });
s.flags({ hue: 'all' });
await s.go(URL_.replace('lang=es', 'lang=pt'), 1200);
await s.evaluate("window.__hue.sheet(); 1"); await sleep(2200);
const gap = await s.evaluate("(() => { document.querySelector('#sheet .hu-n').textContent = '48'; document.querySelector('#sheet .hu-tier').textContent = 'Continue tentando'; document.querySelector('#sheet .hu-tags').innerHTML = '<span>Um pouco escura</span><span>Puxa para o amarelo</span>'; document.querySelector('#sheet .hu-hint').innerHTML = '<span class=\"hu-dot\"></span><div class=\"hu-tip\">Você exagerou <b>bastante</b> no <b>amarelo</b></div>'; return document.getElementById('sheet').getBoundingClientRect().top - document.querySelector('.hu-target').getBoundingClientRect().bottom; })()");
ok(gap >= 8, `320×568: the tallest sheet stays off the target card (${Math.round(gap)} px)`);
await s.shot('sheet-320-tallest');
s.close();
process.exit(failures ? 1 : 0);
