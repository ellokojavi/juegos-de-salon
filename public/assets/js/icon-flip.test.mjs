// The icon view's tiles turning over (lab flag home-icon-flip): which game turns next.
import assert from 'node:assert/strict';
import { pickNext, clipFile, toMiddle, lean, SHOTS, GAP, SHOW, TUNE, FIRST_AT } from './icon-flip.js';
import { existsSync } from 'node:fs';
import { clipsOf } from './welcome-clips.js';

const ids = ['aletazo', 'croc', 'zip', 'tango'];
// Never the one just shown, never one known to have no moving cover
for (let i = 0; i < 50; i++) {
  const id = pickNext(ids, { last: 'croc', none: new Set(['zip']) });
  assert.ok(['aletazo', 'tango'].includes(id), id);
}
// Random among the rest: the first and the last of the pool can both come out
assert.equal(pickNext(ids, { rand: () => 0 }), 'aletazo');
assert.equal(pickNext(ids, { rand: () => 0.999 }), 'tango');
// Nothing in sight to turn: nothing turns
assert.equal(pickNext([], {}), null);
assert.equal(pickNext(['croc'], { last: 'croc' }), null);
// One at a time, with a rest between: a tile shows its animation a few seconds, not a blink nor a loop
assert.ok(GAP >= 2000 && SHOW >= 3000 && TUNE < SHOW);
// The back is real play: a clip per language when the game shows words, Spanish when the language has none
assert.equal(clipFile({ video: 'a.mp4' }, 'pt'), 'a.mp4');
assert.equal(clipFile({ video: { es: 'a-es.mp4', en: 'a-en.mp4' } }, 'en'), 'a-en.mp4');
assert.equal(clipFile({ video: { es: 'a-es.mp4' } }, 'pt'), 'a-es.mp4');
assert.equal(clipFile(undefined, 'es'), null);
// Al Toque, Aletazo and Derrape turn over to their games being played (the owner, 2026-12-12)
for (const id of ['microgames', 'aletazo', 'drift', 'stick', 'stack', 'photon']) assert.ok(clipFile(clipsOf()[id], 'es'), id);
// The first turn three seconds after the home page opens (the owner, 2026-12-12)
assert.equal(FIRST_AT, 3000);
// Centred framing never shows an edge: a point in the middle stays; one at the edge moves only as far as the zoom spares
assert.equal(toMiddle(50, 2), 0);
assert.equal(toMiddle(10, 3), 20);
assert.equal(toMiddle(90, 3), -20);
assert.equal(toMiddle(10, 1), 0);
assert.equal(toMiddle(70, 3, 0.4), -30);
// Every clip a shot names is in the site
for (const [id, s] of Object.entries(SHOTS)) if (s.video) assert.ok(existsSync(new URL(`../../${s.video}`, import.meta.url)), `${id}: ${s.video}`);
// Lean in offline mode, offline, or saving data: nothing turns, no clip is fetched (the owner, 2026-12-12)
const page = c => ({ documentElement: { dataset: { connection: c } } });
assert.equal(lean(page('online'), { onLine: true }), false);
assert.equal(lean(page('offline'), { onLine: true }), true);
assert.equal(lean(page(undefined), { onLine: false }), true);
assert.equal(lean(page('online'), { onLine: true, connection: { saveData: true } }), true);
console.log('icon-flip: ok');
