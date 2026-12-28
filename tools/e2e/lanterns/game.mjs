// Farolitos (lab): the cover solves a chandelier by itself; a night played with the finger (hang, move, undo, hint, a candle
// that goes out), a reload mid-chandelier and mid-wind, the wind (a bar emptied, a fall, the pause), its result (C-22); the
// duel against the phone and for two, and its result; and the whole play screen fits a short phone in every language.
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
const candle = () => ev(`${G}.night().candle`), stage = () => ev(`${G}.night().stage`);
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

// The first chandelier, by hand: hanging is free, taking down costs 4, undoing too
await click('.mode[data-mode=solo]'); await rest();
ok(await b.active() === 'screen-play' && await stage() === 0 && await candle() === 100, 'the night opens on its first chandelier with a whole candle');
const total = await ev(`${G}.view().tiles.length`);
ok(await wrongPlace(), 'there is a wrong place to try');
await drag(FREE, 'window.__at');
ok(await hung() === 1 && await candle() === 100, 'a lantern dragged to its place hangs, for free');
await b.shot('hung'); await rest();
await drag('V.tiles.find(t => t.hang)', 'null');
ok(await hung() === 0 && await candle() === 96, 'dragged off the chandelier it comes down, and burns 4');
await rest();
const tap = async e => { const [x, y] = await J(`(() => { const G = window.__lanterns, V = G.view(), S = G.scene(), r = document.getElementById('board').getBoundingClientRect(), p = ${e}; return [r.left + p[0], r.top + p[1]]; })()`); await finger(x, y); };
await tap(`(t => [t.x, t.y])(${FREE})`); await tap('S.placeOf(...window.__at)');
ok(await hung() === 1 && await candle() === 96, 'a tap on it and a tap on its place hang it too');
await click('#btn-undo'); ok(await hung() === 0 && await candle() === 92, 'undo takes it down for the same 4');
await click('#btn-hint'); ok(await hung() === 0, 'the hint asks first');
await click('#btn-hint'); ok(await hung() === 1 && await candle() === 82, 'and on the second tap hangs one right, for 10');

// A reload mid-chandelier comes back as it was, and starting another asks first
await b.go(URL_); await sleep(600);
await click('.mode[data-mode=solo]'); ok(await b.active() === 'screen-intro', 'a new game asks before it throws the saved one away');
await click('#btn-resume'); await sleep(400);
ok(await hung() === 1 && await candle() === 82 && await ev(`${G}.view().tiles.length`) === total, 'the night goes on where it was');
await solveAll(); ok(await ev(`${G}.over()`), 'even everywhere: solved'); await sleep(1100); await b.shot('solved');
ok(await until(`${G}.night().stage === 1 && !${G}.over()`), 'the second chandelier comes down on its own');
ok(await ev("document.getElementById('card').hidden"), 'with no card: it has nothing new');

// A candle that goes out: another one, half as long
await sleep(900); await ev(`${G}.night().candle = 3; 1`); await wrongPlace();
await ev(`${G}.hangTile(${G}.view().tiles.find(t => !t.hang), ...window.__at); 1`); await rest(); await click('#btn-undo');
ok(await until("/Se apagó/.test(document.getElementById('card').textContent) && !document.getElementById('card').hidden"), 'at zero the candle goes out');
await b.shot('candle-out'); await click('#btn-card');
ok(await candle() === 50, 'another one lasts half');

// Each new idea has its card, once; the hidden weights show when their beam is even
await solveAll(); ok(await until(`${G}.night().stage === 2 && ${G}.held()`), 'the third explains the distances');
await b.shot('card'); await click('#btn-card'); await sleep(900); await b.shot('distances');
await solveAll(); await until(`${G}.night().stage === 3 && ${G}.held()`); await click('#btn-card');
const hidden = () => inPage("return E.hangsOf(V.root).flatMap(h => h.items).filter(t => t?.hidden).length");
ok(await hidden() === 2, 'the fourth hides two weights'); await sleep(900); await b.shot('unlit');
await solveAll(); ok(await hidden() === 0, 'and shows them once even');
await until(`${G}.night().stage === 4 && ${G}.held()`); await click('#btn-card'); await sleep(900); await b.shot('great');
await solveAll();

// The wind: it waits for the player; a low bar evened out empties and gives light; a fall costs time, not the night
ok(await until(`${G}.night().stage === 5 && ${G}.held()`), 'then the wind, which waits');
const left = () => ev(`${G}.night().left`), t0 = await left(); await sleep(600);
ok(await left() === t0, 'its clock does not run under the card');
await click('#btn-card'); await rest(); ok(await left() < t0, 'it runs once it blows');
const inHand = await ev(`${G}.view().tiles[0].v`), was = await candle();
await inPage(`const s = E.strings(V.root); s[0].items[0] = { v: ${inHand}, kind: 'free', hang: s[0], i: 0 }; G.hangTile(V.tiles[0], s[1], 0); return 1`);
ok(await until(`${G}.night().wind === 5`, 3000) && await candle() === was + 5, 'a low bar evened out gives 5 of light');
ok(await inPage('return E.strings(V.root).every(s => s.items.every(i => !i))'), 'and empties');
await b.shot('wind');
await b.go(URL_); await sleep(600); await click('#btn-resume'); await sleep(300);
ok(await ev(`${G}.held()`) && await candle() === was + 5 && await left() < 60, 'a reload in the wind comes back paused, with its time and light');
await click('#btn-card'); await sleep(200);
await inPage("const s = E.strings(V.root); s[0].items[0] = { v: 9, kind: 'free', hang: s[0], i: 0 }; s[0].items[1] = { v: 9, kind: 'free', hang: s[0], i: 1 }; G.hangTile(V.tiles[0], s[0], 2); return 1");
await sleep(1000); await b.shot('fall');
ok(await until(`!${G}.busy() && ${G}.night().stat.falls === 1`, 5000) && !await ev(`${G}.over()`), 'too much on one side brings it down, and another comes');
await ev(`${G}.night().left = 0.2; 1`);
ok(await until(`${G}.over()`, 3000), 'the night ends when the wind does'); await sleep(1700); await b.shot('sky');
ok(await until("document.getElementById('screen-result').classList.contains('active')", 8000), 'and goes to its result');
ok(await ev("+document.getElementById('result-score').textContent") === was + 5 && await ev("document.getElementById('village').naturalWidth > 200"), 'with the light left and a picture of the village');
ok(await ev("!!document.getElementById('new-best') && JSON.parse(localStorage.getItem('juegos-de-salon:lanterns:record-solo')).best") === was + 5, 'the best night is kept');
ok(await ev("!document.getElementById('night-detail').open && document.querySelectorAll('#night-detail tbody tr').length === 6"), 'part by part, folded');
await sleep(2000); await b.shot('result');
failures += await checkResult(b, 'lanterns');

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
  for (const [name, open] of [...[0, 1, 2, 3, 4, 5].map(i => [`part ${i + 1}`, `${G}.startNight(77); ${G}.openStage(${i})`]), ['duel', `${G}.startDuel('local')`]]) {
    await ev(`localStorage.removeItem('juegos-de-salon:lanterns:record-solo'); ${open}; 1`); await sleep(700);
    const fit = await J(`(() => { const s = document.getElementById('screen-play').getBoundingClientRect(), c = document.getElementById('board').getBoundingClientRect(), bar = document.querySelector('.ln-bar'), d = document.querySelector('#card > div');
      const out = d && !document.getElementById('card').hidden ? d.getBoundingClientRect() : null, st = document.getElementById('stage').getBoundingClientRect();
      const end = Math.max(st.bottom, document.getElementById('play-actions').getBoundingClientRect().bottom);
      return { end, board: c.height, bar: bar.scrollWidth <= bar.clientWidth, side: document.documentElement.scrollWidth <= innerWidth, card: !out || (out.top >= st.top && out.bottom <= st.bottom && d.scrollWidth <= d.clientWidth) }; })()`);
    ok(fit.end <= 568 && fit.bar && fit.side && fit.card && fit.board >= 280, `320×568 ${lang}, ${name}: the board (${Math.round(fit.board)} px), its counters, its card and its buttons fit (end at ${Math.round(fit.end)}${fit.card ? '' : ', the card does not'})`);
    if (lang === 'es' && (name === 'part 5' || name === 'part 6')) { await b.shot(`short-${name.replace(' ', '-')}-card`); await ev("document.getElementById('btn-card')?.click(); 1"); await sleep(400); await b.shot(`short-${name.replace(' ', '-')}`); }
  }
}

ok(!b.errors.length, `no console errors ${JSON.stringify(b.errors).slice(0, 300)}`);
b.close();
if (failures) { console.log(`✗ ${failures} failures`); process.exit(1); }
console.log('✓ lanterns/game.mjs');
