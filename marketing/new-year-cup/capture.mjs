// The three games of the New Year's cup, in play, for card.html: real screens of the site, in img/.
//   python3 -m http.server 8794 -d public ; SITE=http://localhost:8794 node marketing/new-year-cup/capture.mjs
import { fileURLToPath } from 'node:url';
import { mkdtempSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch, sleep } from '../../tools/e2e/cdp.mjs';
import { PATHS, routeOf } from '../../tools/e2e/paths.mjs';
import { PRESETS } from '../../public/cup/presets.js';
const SITE = process.env.SITE || 'http://localhost:8765';
const IMG = fileURLToPath(new URL('img/', import.meta.url)), tmp = mkdtempSync(`${tmpdir()}/new-year-cup-`);
const b = await launch({ dir: `${tmp}/p`, out: tmp, width: 390, height: 780, clock: true });
b.flags({ 'tester-ribbon': 'off', 'tester-note': 'off' });
for (const g of PRESETS['new-year'].games.filter(x => !['stick', 'aletazo'].includes(x))) { // Shinobi's and Aletazo's pictures are their splash stills (card.html)
  await b.go(`${SITE}/?test`, 300);
  await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', 'es'); 1`);
  await b.go(`${SITE}/${routeOf(g)}?test`, 1800);
  for (const step of PATHS[g].game) { await b.evaluate(`(()=>{ ${step} ; return 1})()`); await sleep(700); }
  await b.evaluate(`document.querySelectorAll('[class*=tester],[id*=tester]').forEach(x => x.remove()); 1`);
  await sleep(1200);
  await b.shot(g);
  renameSync(`${tmp}/${g}.png`, `${IMG}${routeOf(g).replace(/\/$/, '')}.png`);
}
b.close();
console.log(`✓ ${IMG}`);
