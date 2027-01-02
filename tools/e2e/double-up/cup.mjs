// 🔢 Doblete on La Copa's screen (cup/games/double-up/): the generic page (`/cup/suelto/?double-up`) frames the game's own
// page full screen on the seed's board (`?cup=<seed>`), with no cover; a finger moves its tiles; it ends on the cup's
// result with the score 0 to 100. Then Uno al día (`&today`): the day's attempt goes on where it was after a reload,
// and it is written down. 🛞 Derrape's day opens the same way (its own page knows nothing of ?today: found 2026-12-25).
// The flag pinned to all (as after the launch). Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { juegoDel, juegoDia, sumarDias } from '../../../public/assets/js/uno-al-dia.js';
const OUT = output('/tmp/double-up-cup');
const SITE = process.env.SITE || 'http://localhost:8765';
/** The first day a game comes out in Uno al día: `?today` plays that day's game and no other, so the clock is set there. */
const dayOf = id => { for (let d = juegoDia(id).desde; ; d = sumarDias(d, 1)) if (juegoDel(d) === id) return d; };
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const F = `document.getElementById('du-frame')?.contentWindow`;
const PLAY = `(() => { const D = ${F}.__doubleUp; for (let i = 0; i < 4000 && !D.state().over; i++) ['left', 'down', 'right', 'up'].some(d => D.swipe(d)); return 1; })()`;
for (const [w, h] of [[390, 844], [320, 568]]) {
  const b = await launch({ port: 0, dir: `${OUT}/p${w}`, out: OUT, width: w, height: h, clock: dayOf('double-up') });
  b.flags({ 'double-up': 'all', drift: 'all' });
  const ev = e => b.evaluate(e);
  const waitFor = async (expr, ms = 12000) => { for (let t = 0; t < ms; t += 150) { if (await ev(expr).catch(() => false)) return true; await sleep(150); } return false; };
  const start = async () => {
    ok(await waitFor(`!!document.getElementById('btn-empezar')`), `${w}: the waiting room has Empezar`);
    await ev(`document.getElementById('btn-empezar').click(); 1`);
    ok(await waitFor(`!!${F}?.__doubleUp?.state()`, 20000), `${w}: Empezar frames the game, its board dealt`);
  };
  const board = () => ev(`JSON.stringify(${F}.__doubleUp.state().cells.map(t => t ? t.v : 0))`);

  await b.go(`${SITE}/cup/suelto/?double-up&test`, 800); await ev('localStorage.clear(); 1');   // nothing left from another run

  // A practice on the generic page
  await b.go(`${SITE}/cup/suelto/?double-up&test&seed=KQRST`, 1500);
  await b.shot(`${w}-01-room`);
  ok(/Doblete/.test(await ev(`document.body.textContent`)), `${w}: it names Doblete`);
  if (w === 390) ok(await ev(`import('/cup/engine.js').then(async m => { const f = await import('/assets/js/flags.js'); await f.flag('double-up'); return m.refreshPool().includes('double-up') && m.POZO.includes('double-up'); })`), `${w}: launched, a new cup can pick it (POZO_ABIERTO)`);
  await start();
  ok(await ev(`${F}.document.querySelector('#screen-play.active') !== null && ${F}.__doubleUp.mode() === 'cup' && ${F}.__doubleUp.state().limit === 60`), `${w}: the board at once, no cover, with 60 moves`);
  await sleep(500);
  const room = JSON.parse(await ev(`JSON.stringify((() => { const d = ${F}.document, q = s => d.querySelector(s).getBoundingClientRect(), bar = document.querySelector('.topbar').getBoundingClientRect(); return { bar: bar.bottom, top: q('.scores').top, low: q('#play-actions').bottom, h: innerHeight, wide: d.documentElement.scrollWidth <= innerWidth }; })())`));
  ok(room.top >= room.bar, `${w}: the scores clear the cup's bar (${Math.round(room.top)} ≥ ${Math.round(room.bar)})`);
  ok(room.low <= room.h && room.wide, `${w}: the board and its buttons fit the screen (${Math.round(room.low)} of ${room.h})`);
  // A real finger on the framed board moves its tiles (the play screen lets taps through to it)
  const box = JSON.parse(await ev(`JSON.stringify(${F}.document.getElementById('board').getBoundingClientRect())`));
  for (const [dx, dy] of [[-90, 0], [0, 90], [90, 0], [0, -90]]) { const x = box.left + box.width / 2, y = box.top + box.height / 2; await b.drag(x, y, x + dx, y + dy); await sleep(250); }
  ok(await ev(`${F}.__doubleUp.state().moves > 0`), `${w}: a finger moves the tiles`);
  await b.shot(`${w}-02-play`);
  // The 🔊 in sight is the cup's: it silences the framed game too (it kept sounding, 2026-12-25)
  // Asked inside the frame, where the game's own copy of sound.js lives, through Chrome's protocol: a script written
  // into the page to ask it is what the site's Content Security Policy refuses
  const inner = async () => {
    const find = n => n.contentDocument || (n.children || []).map(find).find(Boolean);
    const { result: { root } } = await b.send('DOM.getDocument', { depth: -1, pierce: true });
    const { result: { object } } = await b.send('DOM.resolveNode', { backendNodeId: find(root).backendNodeId });
    const r = await b.send('Runtime.callFunctionOn', { objectId: object.objectId, awaitPromise: true, returnByValue: true, functionDeclaration: "async function () { return (await import('/assets/js/sound.js')).isMuted(); }" });
    return r.result?.result?.value;
  };
  const was = await inner();
  await ev(`document.querySelector('.topbar .sound-toggle').click(); 1`);
  ok(was === false && await inner() === true, `${w}: the cup's 🔊 mutes the framed game`);
  await ev(`document.querySelector('.topbar .sound-toggle').click(); 1`);
  await ev(PLAY);
  ok(await waitFor(`!document.getElementById('du-frame') && /\\d/.test(document.querySelector('.score-big')?.textContent || '')`, 15000), `${w}: the end goes to the cup's result`);
  const s = +(await ev(`document.querySelector('.score-big').textContent`));
  ok(s >= 1 && s <= 100, `${w}: its score is 0 to 100 (${s})`);
  ok(/Juntaste \d+ puntos en el tablero y llegaste a \d+/.test(await ev(`document.body.textContent`)), `${w}: it says the points and the tile`);
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${w}: no sideways scroll`);
  await b.shot(`${w}-03-result`);

  if (w === 320) { ok(!b.errors.length, `${w}: no console errors`); await b.close(); continue; }

  // Uno al día: the attempt is saved after each swipe, a reload goes on, the end is written down
  await b.go(`${SITE}/cup/suelto/?double-up&today&test`, 1500);
  ok(await waitFor(`!!document.getElementById('uad-intro')`), `${w}: Uno al día's waiting room`);
  await start();
  await ev(`(() => { const D = ${F}.__doubleUp; for (let i = 0; i < 6; i++) ['left', 'down', 'right', 'up'].some(d => D.swipe(d)); return 1; })()`);
  await sleep(500);
  const before = await board();
  await b.go(`${SITE}/cup/suelto/?double-up&today&test`, 1500);
  if (await waitFor(`!!document.getElementById('btn-empezar')`, 4000)) await ev(`document.getElementById('btn-empezar').click(); 1`);
  ok(await waitFor(`!!${F}?.__doubleUp?.state()`, 20000) && await board() === before, `${w}: a reload goes on with the same board`);
  await ev(PLAY);
  ok(await waitFor(`!document.getElementById('du-frame') && !!document.querySelector('.score-big')`, 15000), `${w}: the day ends on the result`);
  ok(await ev(`(() => { const d = Object.values(JSON.parse(localStorage.getItem('juegos-de-salon:uno-al-dia') || '{}').dias || {}); return d.some(x => x.j === 'double-up' && x.s >= 1 && x.s <= 100); })()`), `${w}: the day's attempt is written down`);
  await b.shot(`${w}-04-today`);

  if (w === 390) {
    // A duel offers it, and its round opens on the same screen
    ok(await ev(`import('/assets/js/duels-ui.js').then(m => m.DUEL_GAMES.some(g => g.id === 'double-up') && !m.DUEL_GAMES.some(g => g.id === 'drift'))`), 'Duels offers Doblete');
  }
  ok(!b.errors.length, `${w}: no console errors${b.errors.length ? ` (${b.errors.slice(0, 2).join(' | ')})` : ''}`);
  await b.close();
}
// Every manifest game La Copa frames opens its day as Uno al día, never its own cover (Derrape's)
for (const id of ['drift', 'double-up']) {
  const b = await launch({ port: 0, dir: `${OUT}/day-${id}`, out: OUT, width: 390, height: 844, clock: dayOf(id) });
  b.flags({ [id]: 'all' });
  await b.go(`${SITE}/today/?test`, 1500);
  const to = await b.evaluate(`import('/assets/js/uno-al-dia-ui.js').then(m => m.rutaHoy('${id}'))`);
  await b.go(`${SITE}/${to}&test`, 1500);
  ok(await b.until(`!!document.getElementById('uad-intro') && !!document.getElementById('btn-empezar')`, 12000), `${id}: its day of Uno al día (${dayOf(id)}) opens as Uno al día (${to})`);
  await b.close();
}
process.exit(failures ? 1 : 0);
