// 🔢 Doblete's launch splash (public/double-up/launch.js) at its own pace, over the home page: the player's last swipe, a
// real finger downwards, makes the 2048 that fills the screen; every number keeps a margin inside its tile, also on a
// phone that draws text 1.26 times bigger (the owner's Pixel, 2026-12-25: they ran out of their tiles); the last screen
// says «Nuevo juego: Doblete» with the credit to 2048 and everything in sight. Left alone, the last swipe plays by itself.
// splash/sequence.mjs checks what every game's sequence owes (seen, ✕, Not now, the page given back).
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/double-up-launch');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
/** The least room at a number's side, in % of its tile, over the tiles drawn now. */
const ROOM = `(() => { let m = 99; for (const n of document.querySelectorAll('.dl-stage .dl-tile, .dl.end .dl-tiles .dl-tile')) { const g = document.createRange(); g.selectNodeContents(n); const a = g.getBoundingClientRect(), b = n.getBoundingClientRect(); if (b.width) m = Math.min(m, (b.width - a.width) / 2 / b.width * 100); } return Math.round(m); })()`;
for (const [w, h, lang, zoom] of [[502, 950, 'es', 126], [320, 568, 'pt', 126]]) {
  const at = `${w}${zoom ? ` text ${zoom} %` : ''}`;
  const b = await launch({ port: 0, dir: `${OUT}/p${w}`, out: OUT, width: w, height: h, clock: true });
  b.flags({ 'double-up': 'all' });
  // Its notes, counted: this browser is told to refuse sound before a touch in the first run (a phone), and to allow it in the second
  const allows = w === 320;
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__notes = 0; { const A = AudioContext.prototype, make = A.createOscillator; A.createOscillator = function () { window.__notes++; return make.call(this); }; Object.defineProperty(A, 'state', { get: () => (${allows} || navigator.userActivation.hasBeenActive ? 'running' : 'suspended') }); }` });
  await b.go(`${SITE}/?test&lang=${lang}`, 1500);
  if (zoom) await b.evaluate(`document.head.insertAdjacentHTML('beforeend', '<style>* { -webkit-text-size-adjust: ${zoom}% !important; text-size-adjust: ${zoom}% !important }</style>'); 1`);
  await b.evaluate(`import('/assets/js/splash.js').then(m => { m.showSplash('doblete-ya', { lang: '${lang}', record: false }); return 1; })`);
  // The first merge is the player's too: two 2s and a hand that drags one to the other, with no word asking for it
  ok(await b.until(`document.querySelectorAll('.dl-stage .dl-tile').length === 2 && !!document.querySelector('.dl-hand')`, 6000), `${at}: two 2s, and a hand drags one over`);
  const left = `document.querySelector('.dl-stage .dl-tile').getBoundingClientRect()`, room = JSON.parse(await b.evaluate(`(async () => { const xs = []; for (let k = 0; k < 16; k++) { xs.push(Math.round(${left}.left)); await new Promise(r => setTimeout(r, 100)); } return JSON.stringify({ least: Math.min(...xs), most: Math.max(...xs), notes: window.__notes }); })()`));
  ok(room.most - room.least > 15 && room.least >= 0, `${at}: the tile goes over and comes back by itself (${JSON.stringify(room)})`);
  if (allows) {
    ok(room.notes > 0, `${at}: where the browser allows it, the 2s already sound as they land`);
    ok(await b.until(`!!document.querySelector('.dl-stage .dl-tile[data-v="4"]')`, 7000), `${at}: left alone, they merge by themselves`);
  } else {
    // A real finger: the tile follows it, waits against the other one, and they merge as it lifts, when a phone grants the sound
    const touch = (type, x) => b.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: h * 0.47 }] });
    // From its place at rest: until the finger lands the hand is still moving it
    const from = await b.evaluate(`parseFloat(document.querySelector('.dl-stage .dl-tile').style.getPropertyValue('--x'))`);
    await touch('touchStart', w * 0.35); await touch('touchMove', w * 0.38); await sleep(80);
    const by = await b.evaluate(`${left}.left`) - from;
    ok(!await b.evaluate(`!!document.querySelector('.dl-hand')`) && Math.abs(by - w * 0.03) < 8, `${at}: the hand leaves and the tile follows the finger (${Math.round(by)} px)`);
    for (const k of [0.42, 0.46, 0.5]) { await touch('touchMove', w * k); await sleep(30); }
    ok(room.notes === 0 && await b.evaluate(`window.__notes === 0 && document.querySelectorAll('.dl-stage .dl-tile[data-v="2"]').length === 2`), `${at}: pressed against the other, it waits, no note yet`);
    await touch('touchEnd');
    ok(await b.until(`!!document.querySelector('.dl-stage .dl-tile[data-v="4"]') && window.__notes > 0`, 1500), `${at}: the finger lifts and they merge, with sound`);
  }
  ok(await b.until(`document.querySelectorAll('.dl-stage .dl-tile[data-v="128"]').length === 16`, 20000), `${at}: the screen becomes a board of sixteen 128s`);
  ok(await b.evaluate(ROOM) >= 10, `${at}: the 128s keep a margin in their tiles`);
  ok(await b.until(`document.querySelector('.dl-tip.on') !== null`, 12000), `${at}: two 1024s wait for the player's swipe`);
  const notes = await b.evaluate('window.__notes');
  ok(notes >= 10, `${at}: it sounds all along, ${allows ? 'with no touch' : 'from that first merge'} (${notes} notes)`);
  if (w !== 320) await b.drag(w / 2, h * 0.3, w / 2, h * 0.6);
  ok(await b.until(`document.querySelectorAll('.dl-stage .dl-tile').length === 1 && document.querySelector('.dl-stage .dl-tile').dataset.v === '2048'`, w === 320 ? 6000 : 1500), `${at}: ${w === 320 ? 'left alone, it plays by itself' : 'a finger downwards'}: 2048`);
  await sleep(500);
  ok(await b.evaluate(ROOM) >= 10 && await b.evaluate(`(() => { const r = document.querySelector('.dl-stage .dl-tile').getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1; })()`), `${at}: it fills the screen, its number whole`);
  ok(await b.until(`!!document.querySelector('.dl.won')`, 8000), `${at}: the last screen`);
  await sleep(1300);
  const end = JSON.parse(await b.evaluate(`JSON.stringify((() => { const q = s => document.querySelector(s).getBoundingClientRect(), t = document.querySelector('.dl').innerText;
    return { fresh: document.querySelector('.dl-fresh').textContent, credit: document.querySelector('.dl-credit').textContent, link: document.querySelector('.dl-credit a').href, play: document.querySelector('.dl-play').getAttribute('href'),
      over: q('.dl-head').bottom <= q('.dl-board').top + 1 && q('.dl-board').bottom <= q('.dl-foot').top + 1, low: q('.dl-foot').bottom <= innerHeight, title: q('.dl-name h2').right <= q('.dl-x').left || q('.dl-name h2').top >= q('.dl-x').bottom }; })())`));
  ok(/^(Nuevo juego|Novo jogo):$/.test(end.fresh) && /2048.*Gabriele Cirulli/.test(end.credit) && end.link === 'https://play2048.co/', `${at}: «${end.fresh}» over the name, and «${end.credit}»`);
  ok(end.over && end.low && end.title, `${at}: the title, the board and the buttons each in their place, all in sight (${JSON.stringify(end)})`);
  ok(await b.evaluate(ROOM) >= 5, `${at}: the board's numbers fit`);
  if (w !== 320) await b.shot(`${w}-end`);   // (at 320 with big text the home page behind has a loose word of its own)
  ok(!b.errors.length, `${at}: no console errors${b.errors.length ? ` (${b.errors.slice(0, 2).join(' | ')})` : ''}`);
  await b.close();
}
process.exit(failures ? 1 : 0);
