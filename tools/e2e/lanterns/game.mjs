// Faroles (lab): the cover solves a chandelier by itself; the hand that teaches the first time; the night's clock, played with
// a real finger (hang, take down, swap, undo, a hint that takes seconds), a pause that hides the board, a reload mid-chandelier,
// each new way with its card, time up and all eight solved, the result (C-22); the duel against the phone and for two; and the
// play screen fits a short phone in every language.
// Usage: node tools/e2e/lanterns/game.mjs <output-folder>
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ port: 0, dir: OUT + '/p', out: OUT, width: 390, height: 760 });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const ev = e => b.evaluate(e), G = 'window.__lanterns', URL_ = SITE + '/labs/lanterns/?lang=es';
const J = async e => JSON.parse(await ev(`JSON.stringify(${e})`));
const points = () => ev(`${G}.night().points`), stage = () => ev(`${G}.night().stage`);
const until = (e, ms = 6000) => b.until(e, ms), click = q => ev(`document.querySelector('${q}').click(); 1`);
const hung = () => ev(`${G}.view().tiles.filter(t => t.hang).length`);
/** The chandelier has come to rest: a finger finds its places where they are drawn. */
const rest = () => sleep(1100);
/** A real finger (cdp's own tap and drag are a mouse): down, through `steps`, up. */
const touch = (type, x, y) => b.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const finger = async (x0, y0, x1 = x0, y1 = y0, steps = 0) => {
  await touch('touchStart', x0, y0);
  for (let i = 1; i <= steps; i++) { await touch('touchMove', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); await sleep(25); }
  await touch('touchEnd'); await sleep(200);
};
/** Drags the lantern `tile` (an expression) to the place `to` ([hang, i] or null for off the board), with a real touch. */
const drag = async (tile, to) => {
  const p = await J(`(() => { const G = window.__lanterns, V = G.view(), S = G.scene(), r = document.getElementById('board').getBoundingClientRect(), t = ${tile}, a = t.hang ? S.placeOf(t.hang, t.i) : [t.x, t.y], o = ${to};
    const z = o ? S.placeOf(o[0], o[1]) : [r.width / 2, S.size().floor + 20]; return [r.left + a[0], r.top + a[1], r.left + z[0], r.top + z[1] + 34]; })()`);
  await finger(...p, 8);
};
const FREE = 'V.tiles.find(t => !t.hang)';
const E_ = "const E = await import('/labs/lanterns/engine.js');";
const inPage = body => ev(`(async () => { ${E_} const G = ${G}, V = G.view(); ${body} })()`);
/** A place where the first free lantern does not belong, kept in window.__at. */
const wrongPlace = () => inPage(`const v = V.tiles.find(t => !t.hang).v, a = E.solve(V.root, V.tiles.filter(t => !t.hang).map(t => t.v))[0]; const h = E.hangsOf(V.root).find(x => x.items.includes(null) && !(a.get(x) || []).includes(v)); window.__at = h && [h, h.items.indexOf(null)]; return !!h;`);
const solveAll = async () => { for (let i = 0; i < 9 && await ev(`!${G}.over()`); i++) { await ev(`${G}.solveOne(); 1`); await sleep(60); } };

await b.go(URL_); await ev('localStorage.clear(); 1'); await b.go(URL_); await sleep(600);

// The cover: its three modes and the stage that plays itself
ok(await ev("[...document.querySelectorAll('.mode')].map(m => m.dataset.mode).join() === 'solo,cpu,local' && /La noche de hoy/.test(document.querySelector('.mode').textContent)"), 'the cover offers tonight and the two duels');
const frame = "(() => { const c = document.getElementById('demo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 97) n = (n * 31 + d[i]) % 1e9; return n; })()";
const one = await ev(frame); await sleep(900);
ok(one && one !== await ev(frame), 'the chandelier on the cover plays itself');
await b.shot('cover');

// The first time, a hand hangs the lantern that evens the low beam
await click('.mode[data-mode=solo]'); await sleep(1700); await b.shot('hand');
ok(await ev(`${G}.scene().drag.hand`), 'the first time, a hand shows how');
ok(await until(`!${G}.busy()`, 4000) && await hung() === 1 && await ev(`${G}.night().left`) > 239 && await inPage('return E.beamsOf(V.root)[0].even'), 'it hangs one lantern, off the clock, and the low beam is even');
await sleep(400); await b.shot('taught');

// The first chandelier, with the finger, against the clock: hanging, taking down and undoing are free
const left = () => ev(`${G}.night().left`), done = () => ev(`${G}.over()`), title = () => ev("document.getElementById('card').textContent");
await ev(`${G}.startNight(77); 1`); await rest();
ok(!await ev(`${G}.scene().drag.hand`) && await hung() === 0, 'the hand comes only once');
const t0 = await left(); await sleep(500);
ok(await points() === 0 && t0 <= 240 && await left() < t0 && await ev("/⏱ (4:00|3:5)/.test(document.getElementById('bar-mid').textContent)"), 'four minutes, running, and no points yet');
const total = await ev(`${G}.view().tiles.length`);
ok(await wrongPlace(), 'there is a wrong place to try');
await drag(FREE, 'window.__at'); ok(await hung() === 1, 'a lantern dragged to its place hangs');
await b.shot('hung'); await rest();
await drag('V.tiles.find(t => t.hang)', 'null'); ok(await hung() === 0, 'dragged off the chandelier it comes down'); await rest();
const tap = async e => { const [x, y] = await J(`(() => { const G = window.__lanterns, V = G.view(), S = G.scene(), r = document.getElementById('board').getBoundingClientRect(), p = ${e}; return [r.left + p[0], r.top + p[1]]; })()`); await finger(x, y); };
await tap(`(t => [t.x, t.y])(${FREE})`); await tap('S.placeOf(...window.__at)'); ok(await hung() === 1, 'a tap on it and a tap on its place hang it too');
const v0 = await ev(`${G}.view().tiles.find(t => t.hang).v`); await rest();
await drag(FREE, 'window.__at'); ok(await hung() === 1 && await ev(`${G}.view().tiles.find(t => t.hang) !== ${G}.view().tiles[0]`), `one from below dropped on it takes its place (the ${v0} goes down)`);
await click('#btn-undo'); ok(await ev(`${G}.view().tiles.find(t => t.hang).v`) === v0, 'undo brings it back');
await click('#btn-undo'); ok(await hung() === 0, 'and takes it down');
await click('#btn-hint'); ok(await hung() === 0, 'the hint asks first');
const l1 = await left(); await click('#btn-hint'); ok(await hung() === 1 && l1 - await left() >= 15, 'and on the second tap hangs one right, for 15 seconds');

// A reload mid-chandelier comes back as it was, paused with the board hidden, and starting another asks first
await b.go(URL_); await sleep(600);
await click('.mode[data-mode=solo]'); ok(await b.active() === 'screen-intro', 'a new game asks before it throws the saved one away');
await click('#btn-resume'); await sleep(400);
const l2 = await left(); await sleep(500);
ok(await hung() === 1 && await ev(`${G}.held()`) && await left() === l2 && l2 < 226 && await ev("document.getElementById('card').classList.contains('ln-blind')"), 'the night goes on where it was, paused, with the board hidden');
await b.shot('pause'); await click('#btn-card'); await sleep(400);
ok(await left() < l2 && await ev(`${G}.view().tiles.length`) === total, 'and its clock runs again');
await solveAll(); ok(await done() && await points() === 8, 'even everywhere: solved, 8 points');
const l3 = await left(); await sleep(700); await b.shot('solved'); ok(await left() === l3, 'the clock rests during the lights');
ok(await until(`${G}.night().stage === 1 && !${G}.over()`) && await ev("document.getElementById('card').hidden"), 'the second comes down on its own, with no card');
await sleep(900); await solveAll(); ok(await points() === 18, 'the second gives 10');

// Each new way explains itself once, with the clock stopped and a small chandelier that shows it
const ways = { 2: ['far', /Más lejos/], 3: ['spare', /Sobra uno/], 4: ['secret', /peso secreto/], 5: ['mixed', /Cambiados/], 6: ['silent', /Sin totales/] };
const hidden = () => inPage("return E.hangsOf(V.root).flatMap(h => h.items).filter(t => t?.hidden).length");
for (let i = 2; i < 6; i++) {
  ok(await until(`${G}.night().stage === ${i} && ${G}.held()`) && ways[i][1].test(await title()), `chandelier ${i + 1} explains its new way`);
  await sleep(700); await b.shot(`card-${ways[i][0]}`);
  const still = "document.querySelector('.ln-idea canvas').toDataURL().length", c1 = await ev(still); await sleep(2300); await b.shot(`card-${ways[i][0]}-after`);
  ok(c1 !== await ev(still), 'with a small chandelier that shows it'); await click('#btn-card'); await sleep(900); await b.shot(`way-${ways[i][0]}`);
  if (i === 4) ok(await hidden() === 3, 'three lanterns hide their weight');
  if (i === 5) {
    ok(await ev(`${G}.view().tiles.every(t => t.hang)`), 'mixed up: they are all hung');
    await rest(); const pair = await inPage("const [a, z] = [V.tiles[0], V.tiles.find(t => t.hang !== V.tiles[0].hang)]; window.__pair = [a, z, z.hang, z.i, a.hang, a.i]; return 1");
    await drag('window.__pair[0]', '[window.__pair[2], window.__pair[3]]');
    ok(pair && await inPage("const [a, z, h, i, h0, i0] = window.__pair; return a.hang === h && a.i === i && z.hang === h0 && z.i === i0"), 'one dragged onto another changes places with it');
    await click('#btn-undo');
    await inPage("const a = E.solve(V.root, V.tiles.map(t => t.v), 1, true)[0]; for (const [h, vs] of a) { const want = [...vs]; for (let i = 0; i < h.items.length; i++) { const t = h.items[i]; if (!t || t.fixed) continue; const j = want.indexOf(t.v); if (j >= 0) { want.splice(j, 1); continue; } } } let n = 0; const wrong = () => { for (const [h, vs] of a) { const want = [...vs]; for (const t of h.items) { if (t.fixed) continue; const j = want.indexOf(t.v); if (j >= 0) want.splice(j, 1); else return [t, h, want]; } } return null; }; for (let w = wrong(); w && n++ < 20 && !G.over(); w = wrong()) { const [t, h, want] = w; const have = h.items.filter(q => !q.fixed).map(q => q.v); const need = a.get(h).find(v => have.filter(q => q === v).length < a.get(h).filter(q => q === v).length); const o = V.tiles.find(q => q.v === need && q.hang !== h && (() => { const g = q.hang.items.filter(x => !x.fixed && x.v === q.v).length, k = (a.get(q.hang) || []).filter(v => v === q.v).length; return g > k; })()); G.hangTile(o, h, t.i); } return n;");
  } else await solveAll();
  ok(await done(), `chandelier ${i + 1} solved`);
  if (i === 3) ok(await ev(`${G}.view().tiles.filter(t => !t.hang).length`) === 1, 'with one lantern left below');
}
ok(await points() === 68 && await until(`${G}.view().quarters[3] === 1`, 3000), 'the fourth lit the tower, and six give 68');
ok(await until(`${G}.night().stage === 6 && ${G}.held()`) && ways[6][1].test(await title()), 'the seventh explains that the bars keep silent');
await sleep(900); await b.shot('card-silent'); await click('#btn-card'); await sleep(900); await b.shot('seventh');
ok(await ev(`${G}.view().silent`), 'and it tells no totals');

// Time up: the night ends with what was lit, and its result
// …and a beam left even counts
await inPage("const [low] = E.beamsOf(V.root).filter(bm => bm !== V.root), a = E.solve(V.root, V.tiles.map(t => t.v))[0]; for (const h of low.hangs) for (const v of a.get(h)) G.hangTile(V.tiles.find(t => !t.hang && t.v === v), h, h.items.indexOf(null)); return 1");
const half = await inPage('return E.partial(V.root, 6)'); ok(half > 0 && half <= 7, `one even beam of the seventh is worth ${half}`);
await ev(`${G}.night().left = 0.3; 1`);
ok(await until(`${G}.over()`, 3000) && await ev("/Se acabó/.test(document.getElementById('rule').textContent)"), 'the four minutes end it'); await sleep(2200); await b.shot('sky');
ok(await until("document.getElementById('screen-result').classList.contains('active')", 9000), 'and go to the result');
ok(await ev("parseInt(document.getElementById('result-score').textContent)") === 68 + half && await ev("/6.de.8/.test(document.getElementById('result-how').textContent)") && await ev("document.getElementById('village').naturalWidth > 200"), 'with the points, how many were solved and a picture of the village');
ok(await ev("!!document.getElementById('new-best') && JSON.parse(localStorage.getItem('juegos-de-salon:lanterns:record-solo')).race") === 68 + half, 'the best night is kept');
ok(await ev("!document.getElementById('night-detail').open && document.querySelectorAll('#night-detail tbody tr').length === 7"), 'chandelier by chandelier, folded');
await sleep(2000); await b.shot('result');
failures += await checkResult(b, 'lanterns');

// All eight: 100, the most; and a tap cuts the end short
await ev(`${G}.startNight(78); ${G}.night().stats = Array.from({ length: 7 }, () => ({ t: 9, hints: 0, done: true })); ${G}.night().points = 83; ${G}.night().left = 60; ${G}.openStage(7); 1`); await rest(); await b.shot('great');
await solveAll(); ok(await points() === 100, 'all eight are 100');
await until("/los ocho/.test(document.getElementById('rule').textContent)", 4000); await tap('[60, 60]');
ok(await until("document.getElementById('screen-result').classList.contains('active')", 1500) && await ev("parseInt(document.getElementById('result-score').textContent)") === 100, 'a tap goes on to the result');
// A night saved with other chandeliers (`LEVELS`) is not offered
await ev(`localStorage.setItem('juegos-de-salon:lanterns:session', JSON.stringify({ v: 1, game: 'lanterns', at: Date.now(), night: { levels: 3, seed: 5, stage: 2, points: 80, stats: [], now: null } })); 1`);
await b.go(URL_); await sleep(600); ok(!await ev("!!document.getElementById('btn-resume')"), 'a night made with other chandeliers is not offered');
await ev(`${G}.result(); 1`); await sleep(400); await ev("localStorage.setItem('juegos-de-salon:lanterns:record-solo', JSON.stringify({ day: (d => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate())(new Date()) })); 1");

// Tonight's is played once: the cover now offers another
await click('#btn-mode'); ok(await b.active() === 'screen-intro' && await ev("/Otra noche/.test(document.querySelector('.mode').textContent)"), 'tonight was played: the cover offers another night');

// The duel against the phone: it answers on its own, never bringing it down if it can help it
await click('.mode[data-mode=cpu]'); await sleep(400);
if (await ev(`${G}.view().turn`) === 1) await until(`${G}.view().turn === 0 && !${G}.busy()`);
await rest(); const played = await ev(`${G}.duel().played`);
await inPage("const s = E.strings(V.root), c = s.map(x => E.weight(x)), n = s.map(x => x.items.filter(Boolean).length), hands = [0, 1].map(o => V.tiles.filter(t => t.owner === o && !t.hang && !t.gone).map(t => t.v)); const m = E.duelMoves({ c, n, hands, turn: 0 })[0]; window.__m = [V.tiles.find(t => t.owner === 0 && !t.hang && t.v === m[0]), s[m[1]], n[m[1]]]; return 1");
await drag('window.__m[0]', '[window.__m[1], window.__m[2]]');
ok(await ev(`${G}.duel().played`) === played + 1, 'a lantern of mine hangs');
ok(await until(`${G}.duel().played === ${played + 2} && ${G}.view().turn === 0`, 5000), 'and the phone answers');
await b.shot('duel');
await b.go(URL_); await sleep(600); await click('#btn-resume'); await sleep(300);
ok(await ev(`${G}.duel().played`) === played + 2 && await inPage('return E.strings(V.root).flatMap(s => s.items).filter(Boolean).length') === played + 2, 'the duel goes on after a reload');

// For two: whoever brings it down loses
await ev(`${G}.startDuel('local'); ${G}.setTurn(0); 1`); await sleep(300);
await inPage("const s = E.strings(V.root); s[0].items[0] = { v: 5, kind: 'a', owner: 0, hang: s[0], i: 0 }; G.hangTile(V.tiles.find(t => t.owner === 0), s[0], 1); return 1");
ok(await until("document.getElementById('screen-result').classList.contains('active')", 6000) && await ev("/Celeste/.test(document.getElementById('result-title').textContent)"), 'pink brings it down: blue wins');
ok(await ev("/Rosado/.test(document.getElementById('result-how').textContent)"), 'and the result says whose lantern did it');
await sleep(1500); await b.shot('result-duel');
failures += await checkResult(b, 'lanterns');

// The whole play screen fits with no scroll on a short phone, in every language, whatever is on it
await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 2, mobile: true });
for (const lang of ['es', 'en', 'pt']) {
  await b.go(`${SITE}/labs/lanterns/?lang=${lang}`); await sleep(500);
  for (const [name, open] of [...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [77, i]).map(([n, i]) => [`night ${n}, chandelier ${i + 1}`, `${G}.startNight(${n}); ${G}.openStage(${i})`]), ['duel', `${G}.startDuel('local')`]]) {
    await ev(`localStorage.removeItem('juegos-de-salon:lanterns:record-solo'); ${open}; 1`); await sleep(700);
    const fit = await J(`(() => { const s = document.getElementById('screen-play').getBoundingClientRect(), c = document.getElementById('board').getBoundingClientRect(), bar = document.querySelector('.ln-bar'), d = document.querySelector('#card > div');
      const out = d && !document.getElementById('card').hidden ? d.getBoundingClientRect() : null, st = document.getElementById('stage').getBoundingClientRect();
      const end = Math.max(st.bottom, document.getElementById('play-actions').getBoundingClientRect().bottom);
      return { end, board: c.height, bar: bar.scrollWidth <= bar.clientWidth, side: document.documentElement.scrollWidth <= innerWidth, card: !out || (out.top >= st.top && out.bottom <= st.bottom && d.scrollWidth <= d.clientWidth) }; })()`);
    ok(fit.end <= 568 && fit.bar && fit.side && fit.card && fit.board >= 280, `320×568 ${lang}, ${name}: the board (${Math.round(fit.board)} px), its counters, its card and its buttons fit (end at ${Math.round(fit.end)}${fit.card ? '' : ', the card does not'})`);
    if (lang === 'es') await b.shot(`short-${name.replace(/\W+/g, '-')}`);
    const hint = await J("(() => { const h = document.getElementById('btn-hint'); if (!h || !document.getElementById('card').hidden) return true; h.click(); const fits = h.scrollWidth <= h.clientWidth; return fits; })()");
    ok(hint, `320×568 ${lang}, ${name}: the hint's question fits its button`);
  }
}

ok(!b.errors.length, `no console errors ${JSON.stringify(b.errors).slice(0, 300)}`);
b.close();
if (failures) { console.log(`✗ ${failures} failures`); process.exit(1); }
console.log('✓ lanterns/game.mjs');
