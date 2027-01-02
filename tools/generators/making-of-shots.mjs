// The player screenshots of the making-of page (/making-of/, "The product"): the home page, the Cup's
// board and its podium, as a player sees them today, in English at 390 px.
// "As a player sees them" means production's flags, read live from Firebase: the e2e browser holds
// some flags at a state of their own (tools/e2e/flags-held.json, e.g. `home-carousels` off), which
// once put the old home page on the making-of page. Every held flag is set back to its live state,
// and the shot fails if the home page does not show what its live flags promise (the carousels).
//
//   python3 -m http.server 8791 -d public &
//   SITE=http://localhost:8791 node tools/generators/making-of-shots.mjs
//
// Output: public/making-of/img/home.jpg, cup-board.jpg, cup-podium.jpg (462×1000, as the other shots).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch, sleep } from '../e2e/cdp.mjs';
import { held } from '../agents/flags-snapshot.mjs';

const SITE = process.env.SITE || 'http://localhost:8791';
const DEST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'making-of', 'img');
const WORK = mkdtempSync(join(tmpdir(), 'making-of-shots-'));
const DB = 'https://juegos-de-salon-default-rtdb.firebaseio.com';

// Production's state of every flag the e2e browser holds; a flag missing in Firebase is off
const live = {};
for (const id of Object.keys(held())) {
  const r = await fetch(`${DB}/flags/${id}.json`);
  if (!r.ok) throw new Error(`could not read flags/${id} (HTTP ${r.status})`);
  live[id] = (await r.json())?.state || 'off';
}
console.log('live flags:', Object.entries(live).filter(([, s]) => s === 'all').map(([id]) => id).join(', ') || 'none on for all');

const b = await launch({ port: 9790, dir: join(WORK, 'chrome'), out: WORK, width: 390, height: 844, clock: true });
b.flags(live);
const jpg = name => execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '1000',
  join(WORK, `${name}.png`), '--out', join(DEST, `${name}.jpg`)], { stdio: 'ignore' });

await b.go(`${SITE}/?test&lang=en`, 2500);
if (live['home-carousels'] === 'all' && !(await b.evaluate(`!!document.querySelector('.shelf')`)))
  throw new Error('home-carousels is on for all, but the home page shows no carousels: not the page players see');
await b.shot('home'); jpg('home');

// The Cup's demo cup is named in Spanish: in an English shot it is the "Office Cup"
const rename = `(()=>{const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())n.nodeValue=n.nodeValue.replace(/Copa de la oficina/i,'Office Cup');return 1})()`;
for (const [demo, name] of [['player', 'cup-board'], ['podium', 'cup-podium']]) {
  await b.go(`${SITE}/cup/?test&lang=en&demo=${demo}`, 2500);
  await b.evaluate(rename); await sleep(200);
  await b.shot(name); jpg(name);
}
console.log(`✓ ${DEST}/home.jpg, cup-board.jpg, cup-podium.jpg`);
process.exit(0);
