// The lab flag cover-anatomy (C-22, D-639): with it on, a game's own page says in one line what the game is
// under its title, a title under an animation carries the game's icon, and a result played with no profile
// offers «Crear perfil y subir mi puntaje» above its actions. The other scripts hold the flag off (flags-held.json).
// Usage: node tools/e2e/cover-anatomy.mjs /tmp/cover-anatomy
import { output } from './output.mjs';
import { launch, sleep } from './cdp.mjs';
import { coverAnatomyOff, resultAnatomyOff } from './anatomy.mjs';
import { PATHS } from './paths.mjs';
const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output('/tmp/cover-anatomy');
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? '✓' : '✗'} ${what}`); if (!ok) bad++; };
const b = await launch({ dir: `${OUT}/p`, out: OUT, clock: true });
const fresh = async url => { await b.go(url, 1200); await b.evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:lang', 'es'); 1`); await b.go(url, 1800); await b.settle(1000); };
const walk = async steps => { for (const s of steps) { await b.evaluate(`(()=>{ ${s} ; return 1})()`); await sleep(700); } await b.settle(1200); };

// Off (held): the covers as players see them today
await fresh(`${SITE}/queens/`);
check(!(await b.evaluate(`!!document.querySelector('.cover-tagline')`)), 'flag off: Reinas has no line under its title');

b.flags({ 'cover-anatomy': 'lab' });
await fresh(`${SITE}/queens/`);
check(await b.evaluate(`document.querySelector('.intro-hero .cover-tagline')?.textContent.length > 20`), 'flag on: Reinas says what the game is under its title');
check(JSON.parse(await b.evaluate(coverAnatomyOff)).length === 0, 'and its cover is the canon\'s');
await b.shot('queens');
await fresh(`${SITE}/bridges/`);
check(await b.evaluate(`!!document.querySelector('.intro-hero .display .titulo-icono')`), 'Tren en Vilo: its icon beside the title, under the animation');
check(JSON.parse(await b.evaluate(coverAnatomyOff)).length === 0, 'and its cover is the canon\'s');
await b.shot('bridges');
await fresh(`${SITE}/sudoku/`);
check(!(await b.evaluate(`!!document.querySelector('.titulo-icono')`)), 'Sudoku keeps its one icon: none is added beside the title');
await fresh(`${SITE}/flap/`);
check(!(await b.evaluate(`!!document.querySelector('.cover-tagline')`)), 'Aletazo already has its line: none is added');

// The result: the offer to save above the actions, in a game that placed it under them
await fresh(`${SITE}/generala/`);
await walk(PATHS.generala.final);
const off = JSON.parse(await b.evaluate(resultAnatomyOff));
check(!off.includes('order'), `Generala's solo result: «Crear perfil» above the actions${off.length ? ` (${off.join(', ')})` : ''}`);
check(await b.evaluate(`(() => { const e = document.querySelector('#fin-salidas .btn'); return !e || e.getBoundingClientRect().bottom <= innerHeight; })()`), 'and the way out still shows without scrolling');
await b.shot('generala-result');
check(!b.errors.length, `no console errors${b.errors.length ? `: ${b.errors[0].slice(0, 160)}` : ''}`);
b.close();
process.exit(bad ? 1 : 0);
