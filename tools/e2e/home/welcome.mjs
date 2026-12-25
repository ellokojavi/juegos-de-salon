// The first-visit welcome on the home page (flag `welcome`, the owner 2026-12-11): a phone that has never been
// here, or has only played a game from a shared link, gets «Bienvenido a Juegos de Salón» by itself on its first visit to the home page, once, and `?welcome` shows it on any phone with the flag
// on. From it, «Ver los juegos» opens the row of games, a card's Play goes to the game's cover and ✕ gives the
// page back. With the flag off, nothing opens. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch } from '../cdp.mjs';
const OUT = output('/tmp/home-welcome');
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 760, clock: true });
const ev = e => b.evaluate(e);
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const open = `document.querySelectorAll('.welcome .welcome-puntos li').length === 4`;

// Off: neither the first visit nor `?welcome` opens it
b.flags({ welcome: 'off' });
await b.go(`${SITE}/?test`, 800);
await ev(`localStorage.clear(); sessionStorage.clear(); 1`);
await b.go(`${SITE}/?welcome`, 2500);
ok(!(await ev(`!!document.querySelector('.splash-capa')`)), 'flag off: `?welcome` opens nothing');
ok(await ev(`localStorage.getItem('juegos-de-salon:splash-visto') === null`), 'and nothing is marked');

// On, a phone that has never been here: it opens by itself, and is marked as it opens
// welcome-direct (on for all since 2026-12-24) skips the introduction: off here while its gate is in the code (D-651); its own part is below
b.flags({ welcome: 'all', 'welcome-direct': 'off' });
await ev(`localStorage.clear(); sessionStorage.clear(); 1`);
// The home page opens none of its own windows under a script (navigator.webdriver, home-windows.js): for this one
// visit the browser says it is a person's, so the gate runs as it does on a phone
const person = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false })` });
await b.go(`${SITE}/`, 800);
// The first draw knows no flags: the page loads again with them, and the welcome opens on that load, with every game
ok(await b.until(open, 10000), 'a first visit: the welcome opens by itself');
ok(await ev(`localStorage.getItem('juegos-de-salon:splash-visto') === '["welcome"]'`), 'marked as it opens, in the list of what this phone has seen');
await b.settle();
await b.shot('home-welcome-1');
ok(await ev(`(() => { const r = document.querySelector('.welcome').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`), 'it fits the screen over the home page');
await ev(`document.querySelector('.welcome .btn--yellow').click()`);
ok(await b.until(`document.querySelectorAll('.vitrina-carta').length > 20`, 4000), '«Ver los juegos» opens the row of games');
await b.settle();
await b.shot('home-welcome-2');
const href = await ev(`document.querySelector('.vitrina-carta.activa a.btn').href`);
ok(new URL(href).pathname.split('/').filter(Boolean).length === new URL(SITE).pathname.split('/').filter(Boolean).length + 1, `a card's Play goes to the game's cover (${href})`);
await ev(`document.querySelector('.vitrina .splash-x').click()`);
ok(await b.until(`!document.querySelector('.splash-capa')`, 2000), '✕ gives the page back');
ok(await ev(`!document.querySelector('main')?.inert && document.elementFromPoint(195, 400) !== null`), 'and the home page is there to tap');

// The next visit: not again
await b.go(`${SITE}/`, 3000);
ok(!(await ev(`!!document.querySelector('.welcome, .vitrina')`)), 'the next visit: no welcome');
// Invited by a link (the owner, 2026-12-11): a new phone opens a game first, plays it (here its finished games and
// visit days are written as a game writes them), and gets the welcome the first time it reaches the home page
await b.go(`${SITE}/tango/`, 1500);
await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:partidas', '2'); localStorage.setItem('juegos-de-salon:dias', String(Math.floor(Date.now() / 864e5) - 1) + ',' + Math.floor(Date.now() / 864e5)); 1`);
await b.go(`${SITE}/tango/`, 1500);
ok(!(await ev(`!!document.querySelector('.welcome')`)), 'invited to a game: the game opens, no welcome on its page');
await b.go(`${SITE}/`, 800);
ok(await b.until(open, 10000), 'then the first time on the home page: the welcome, though a game was played');
await b.go(`${SITE}/`, 3000);
ok(!(await ev(`!!document.querySelector('.welcome, .vitrina')`)), 'and not again');
await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: person.identifier });
// `?welcome`: on demand, on a phone that already was
await b.go(`${SITE}/?welcome`, 800);
ok(await b.until(open, 8000), '`?welcome` shows it on a phone that was already here');
// Straight on the games (flag welcome-direct): a first visit opens on the row, Aletazo in front and playing, with what the
// site is in the title; everything fits the shortest phones, and closing it counts nobody as having read an introduction
b.flags({ welcome: 'all', 'welcome-direct': 'all' });
const again = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false })` });
await ev(`localStorage.clear(); sessionStorage.clear(); 1`);
await b.go(`${SITE}/`, 800);
ok(await b.until(`document.querySelector('.vitrina--directa .vitrina-carta.activa')?.dataset.game === 'aletazo'`, 10000), 'welcome-direct: a first visit opens on the games, Aletazo in front');
ok(await ev(`!document.querySelector('.welcome') && document.getElementById('vitrina-title').textContent === 'Bienvenido a Juegos de Salón'`), 'no introduction before: the title says where they are');
ok(await b.until(`document.querySelector('.vitrina-carta.activa video')?.currentTime > 0.2`, 8000), 'and its clip plays');
await b.shot('home-welcome-direct');
await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: again.identifier });
// The open cup's line (`?invite=demo`, for a lab key) is one more button under 🎲: it fits too
await ev(`localStorage.setItem('juegos-de-salon:copa-key', 'test'); 1`);
for (const [width, height] of [[390, 664], [320, 568]]) for (const lang of ['es', 'en', 'pt']) for (const invite of ['', '&invite=demo']) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await b.go(`${SITE}/?welcome&lang=${lang}${invite}`, 800);
  await b.until(`!!document.querySelector('.vitrina--directa .activa')`, 8000);
  await b.settle();
  ok(await ev(`(() => { const v = document.querySelector('.vitrina--directa'), r = s => v.querySelector(s).getBoundingClientRect(); const t = document.createRange(); t.selectNodeContents(v.querySelector('h2')); return r('h2').top >= 0 && t.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(v.querySelector('h2')).fontSize) && r('${invite ? '#open-cup-invite' : '.vitrina-azar'}').bottom <= innerHeight && r('h2').right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; })()`), `${width}×${height} ${lang}${invite}: from the title, on one line, to ${invite ? 'the open cup' : '🎲'}, all in sight`);
}
ok(!b.errors.length, `no console errors${b.errors.length ? `: ${b.errors.slice(0, 3).join(' | ')}` : ''}`);
b.close();
console.log(failures ? `\n✗ ${failures} failed` : '\n✓ home welcome');
process.exit(failures ? 1 : 0);
