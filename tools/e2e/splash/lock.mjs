// The page behind a splash stays still (flag splash-lock, the owner, 2026-12-04): from the moment a
// campaign is chosen until its window has gone, the home page does not scroll either way and a tap on a
// game does nothing; once the window closes the page moves again. With the flag off, nothing changes.
// Usage: node tools/e2e/splash/lock.mjs <output-folder>
import { mkdirSync } from 'node:fs';
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';

const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output('/tmp/splash-lock');
mkdirSync(OUT, { recursive: true });
const ID = 'tres-juegos-demo';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };

// What the page behind allows right now
const state = b => b.evaluate(`JSON.stringify((() => {
  const main = document.querySelector('main') || document.body.firstElementChild;
  return {
    overflow: getComputedStyle(document.documentElement).overflow,
    inert: !!main?.closest('[inert]'),
    layer: !!document.querySelector('.splash-capa'),
    url: location.pathname,
  };
})())`).then(JSON.parse);
// The first game on the home page, where a finger would land on it
const gameAt = b => b.evaluate(`JSON.stringify((() => {
  const a = [...document.querySelectorAll('main a[href]')].find(x => { const r = x.getBoundingClientRect(); return r.width > 40 && r.top > 0 && r.bottom < innerHeight; });
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
})())`).then(JSON.parse);

const b = await launch({ port: 9496, dir: `${OUT}/profile`, out: OUT, width: 390, height: 844, clock: true });
for (const on of [true, false]) {
  b.flags({ 'splash-lock': on ? 'all' : 'off' });
  await b.open(`${SITE}/?test`, 1500);
  await b.settle(600);
  // The gap: a campaign is chosen and its window comes 1.5 s later (the home page waits 350 ms; longer here to tap in it)
  await b.evaluate(`import('/assets/js/splash.js').then(m => { m.openSplash('${ID}', { record: false }, 1500); return 1; })`);
  await sleep(400);
  const gap = await state(b);
  ok(!gap.layer, `${on ? 'on' : 'off'}: the window has not shown yet`);
  ok((gap.overflow === 'hidden') === on, `${on ? 'on' : 'off'}: before the window, the page ${on ? 'does not scroll' : 'scrolls as always'} (overflow ${gap.overflow})`);
  ok(gap.inert === on, `${on ? 'on' : 'off'}: before the window, the page ${on ? 'takes no tap' : 'takes taps as always'}`);
  if (on) {
    // A real tap on a game in that gap opens nothing
    const at = await gameAt(b);
    ok(!!at, 'on: a game is on screen to tap');
    if (at) { await b.tap(at.x, at.y); await sleep(500); }
    ok((await state(b)).url === gap.url, 'on: a tap on a game before the window stays on the home page');
  }
  await b.until(`!!document.querySelector('.splash-capa')`, 4000);
  await sleep(500);
  const open = await state(b);
  ok(open.layer, `${on ? 'on' : 'off'}: the window shows`);
  if (on) {
    ok(open.overflow === 'hidden' && open.inert, 'on: while the window shows, the page does not scroll and takes no tap');
    await b.shot('open-390');
    // The keyboard does not reach the page: Tab stays in the window
    const out = await b.evaluate(`(() => { for (const a of document.querySelectorAll('main a, main button')) { a.focus(); if (document.activeElement === a) return a.outerHTML.slice(0, 80); } return ''; })()`);
    ok(!out, `on: nothing on the page behind takes the focus${out ? ': ' + out : ''}`);
  }
  // Closed with ✕: the page moves again
  await b.evaluate(`document.querySelector('.splash-x').click(); 1`);
  await sleep(600);
  const after = await state(b);
  ok(!after.layer && after.overflow !== 'hidden' && !after.inert, `${on ? 'on' : 'off'}: once closed, the page scrolls and takes taps again (overflow ${after.overflow})`);
}
b.close?.();
console.log(failures ? `✗ ${failures} failed` : '✓ the page behind a splash stays still while it shows');
process.exit(failures ? 1 : 0);
