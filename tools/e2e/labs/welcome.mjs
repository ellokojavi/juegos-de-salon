// The first-visit welcome's prototype (/labs/welcome/, the owner 2026-12-11): the window opens over the home
// page, says what the site is, asks who plays and what kind of game, and the dice lands on ONE game with
// Play; «Otra opción» rolls another, ‹ Atrás goes back, ✕ closes. Measured at 390, 502 (the owner's phone)
// and 320 px: the window fits the screen without scrolling inside, and no option is under 44 px.
// Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/labs-welcome');
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 760 });
const ev = e => b.evaluate(e);
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const click = sel => ev(`document.querySelector(${JSON.stringify(sel)}).click()`);
const fits = async (w, what) => {
  const m = JSON.parse(await ev(`(() => { const s = document.querySelector('.welcome'), r = s.getBoundingClientRect();
    const small = [...s.querySelectorAll('button, a')].filter(n => n.offsetParent && n.getBoundingClientRect().height < 44).map(n => n.textContent.trim());
    return JSON.stringify({ top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, scrolls: s.scrollHeight > s.clientHeight + 1, wide: document.documentElement.scrollWidth > innerWidth, small }); })()`));
  ok(!m.scrolls && m.top >= 0 && m.bottom <= m.h && !m.wide, `${w} px, ${what}: the window fits the screen (${m.top}–${m.bottom} of ${m.h})`);
  ok(!m.small.length, `${w} px, ${what}: nothing to tap under 44 px${m.small.length ? ` (${m.small.join(', ')})` : ''}`);
};

for (const [w, h] of [[390, 760], [502, 1010], [320, 568]]) {
  await b.resize(w, h);
  await b.go(`${SITE}/labs/welcome/`, 800);
  ok(await b.until(`document.querySelectorAll('.welcome .welcome-opcion').length === 2`, 8000), `${w} px: the welcome opens with its two answers`);
  await b.settle();
  const lead = await ev(`document.querySelector('.welcome .splash-lead').textContent`);
  ok(/más de \d+ juegos cortos/.test(lead) && /Gratis/.test(lead), `it says what the site is (${JSON.stringify(lead)})`);
  await fits(w, 'the welcome');
  await b.shot(`welcome-1-hello-${w}`);

  // With someone: only the kinds that have a game for two or more, and back
  await click('.welcome-opcion:nth-child(2)');
  await b.settle();
  const group = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('.welcome-opcion')].map(n => n.textContent))`));
  ok(group.length >= 3 && !group.some(t => /Pulso/.test(t)) && /Sorpréndeme/.test(group.at(-1)), `with someone, no kind without a game (${group.join(' · ')})`);
  if (w === 390) await b.shot(`welcome-2-kind-group-${w}`);
  await click('.welcome .splash-luego');
  await b.settle();
  ok(await ev(`document.querySelectorAll('.welcome-opcion').length === 2`), '‹ Atrás goes back to the first question');

  // Alone: every kind, then the dice
  await click('.welcome-opcion:nth-child(1)');
  await b.settle();
  const solo = await ev(`document.querySelectorAll('.welcome-opcion').length`);
  ok(solo >= 5, `alone, the kinds and «Sorpréndeme» (${solo} answers)`);
  await fits(w, 'the kinds');
  await b.shot(`welcome-2-kind-${w}`);
  await click('.welcome-opcion:nth-child(2)');
  await sleep(700);
  ok(await ev(`!!document.querySelector('.welcome-dado') && !document.querySelector('.welcome-resultado.listo')`), 'the dice rolls before the game shows');
  ok(await b.until(`document.querySelector('.welcome-resultado.listo')`, 5000), 'the dice stops on a game');
  await b.settle(1200);
  const first = await ev(`document.querySelector('.welcome-nombre').textContent`);
  const href = await ev(`document.querySelector('.welcome-resultado a.btn').getAttribute('href')`);
  ok(first && /^\.\.\/\.\.\/[a-z-]+\/$/.test(href), `one game with its Play (${first} → ${href})`);
  await fits(w, 'the game');
  await b.shot(`welcome-4-game-${w}`);
  await click('.welcome-otra');
  ok(await b.until(`document.querySelector('.welcome-resultado.listo')`, 5000), '«Otra opción» rolls again');
  const second = await ev(`document.querySelector('.welcome-nombre').textContent`);
  ok(second && second !== first, `and lands on another game (${second})`);
  await click('.welcome .splash-x');
  ok(await b.until(`!document.querySelector('.splash-capa') && !document.getElementById('barra').hidden`, 2000), '✕ closes it and gives the page back');
}
ok(!b.errors.length, `no console errors${b.errors.length ? `: ${b.errors.slice(0, 3).join(' | ')}` : ''}`);
b.close();
console.log(failures ? `\n✗ ${failures} failed` : '\n✓ labs welcome');
process.exit(failures ? 1 : 0);
