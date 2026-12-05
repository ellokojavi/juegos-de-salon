// Run: node public/assets/js/splash-launch.test.mjs
// The launch splash (splash-launch.js): a launch left unfinished comes back, at most RETRIES days, once a
// day; every launch campaign has its texts in the three languages and its files on disk, each clip under
// 5 MB (D-494). And no campaign whose flags are all on for everyone still sends players into /labs/.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leftUnfinished, retriesOf, RETRIES, LAUNCH_KEY } from './splash-launch.js';
import { CAMPAIGNS } from './splash.js';

const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

// Left unfinished: not seen the first days, seen on the RETRIES-th; a second time the same day is not counted
const s = store();
const day = i => `2026-12-${String(10 + i).padStart(2, '0')}`;
assert.equal(retriesOf('x', s), 0);
for (let i = 1; i < RETRIES; i++) {
  assert.equal(leftUnfinished('x', s, day(i)), false, `unfinished on day ${i}: it comes back`);
  assert.equal(leftUnfinished('x', s, day(i)), false, `again on day ${i}: it comes back`);
  assert.equal(retriesOf('x', s), i, `day ${i} counted once`);
}
assert.equal(leftUnfinished('x', s, day(RETRIES)), true, `unfinished on day ${RETRIES}: it now counts as seen`);
assert.equal(retriesOf('x', s), RETRIES);
// The first version's plain count is read as days
const old = store(); old.setItem(LAUNCH_KEY, JSON.stringify({ x: 1 }));
assert.equal(retriesOf('x', old), 1);
assert.equal(retriesOf('y', s), 0, 'each campaign counts apart');
// A broken store starts over; no store at all counts as seen at once (nobody is held at every visit)
const broken = store(); broken.setItem(LAUNCH_KEY, '{nope');
assert.equal(leftUnfinished('x', broken), false);
assert.equal(leftUnfinished('x', { getItem: () => null, setItem: () => { throw new Error('full'); } }), true);

// Every launch campaign: texts in es/en/pt, two clips, a poster and a still on disk
const PUBLIC = fileURLToPath(new URL('../../', import.meta.url));
const LANGS = ['es', 'en', 'pt'];
const launches = Object.entries(CAMPAIGNS).filter(([, c]) => c.look === 'launch');
assert.ok(launches.length, 'at least one launch campaign');
for (const [id, c] of launches) {
  for (const k of ['title', 'intro', 'ready', 'go']) for (const l of LANGS) assert.ok(c[k]?.[l]?.trim(), `${id}: ${k}.${l}`);
  assert.ok(c.points?.length >= 1, `${id}: its points`);
  for (const p of c.points) for (const l of LANGS) {
    assert.ok(p.text?.[l]?.trim(), `${id}: a point in ${l}`);
    assert.equal((p.text[l].match(/\*/g) || []).length % 2, 0, `${id}: a point's *bold* is closed in ${l}: ${p.text[l]}`);
  }
  assert.ok(c.href && c.emoji, `${id}: where Play goes, and its icon`);
  assert.equal(c.clips?.length, 2, `${id}: its clip in two (what the fall lands on, then the rest)`);
  for (const f of [...c.clips, c.poster, c.still]) {
    assert.ok(existsSync(PUBLIC + f), `${id}: ${f} is on disk`);
    assert.ok(statSync(PUBLIC + f).size < 5 * 1024 * 1024, `${id}: ${f} is under 5 MB (D-494)`);
  }
}
// Out of the lab: a campaign whose `requires` flags are all on for everyone (the tests' flags snapshot,
// refreshed by a PR after the owner flips one, D-578) sends Play to the game's own folder, never /labs/
const SNAP = JSON.parse(readFileSync(new URL('../../../tools/e2e/flags-snapshot.json', import.meta.url), 'utf8'));
for (const [id, c] of Object.entries(CAMPAIGNS)) {
  if (!c.requires?.length || !c.requires.every(f => SNAP[f]?.state === 'all')) continue;
  for (const href of [c.href, ...(c.items || []).map(i => i.href)].filter(Boolean)) {
    assert.ok(!/^\/?labs\//.test(href), `${id}: ${c.requires.join(', ')} is on for everyone, so ${href} must leave the lab (LAUNCH.md)`);
  }
}
console.log(`splash-launch ✓ (${launches.length} launch campaign${launches.length > 1 ? 's' : ''})`);
