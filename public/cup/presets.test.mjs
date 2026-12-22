// The cups ready to create from a link (presets.js): complete in every language and playable as written
import assert from 'node:assert/strict';
import { PRESETS, presetOf, openCup, OPEN_MAX, OPEN_POINTS } from './presets.js';
import { posicionesDelDia, pointsOf, capOf, POZO, COPA_MAX, DIAS_MIN, DIAS_MAX } from './engine.js';
import { IDIOMAS } from '../assets/js/i18n.js';

for (const [id, p] of Object.entries(PRESETS)) {
  assert.match(p.start, /^\d{4}-\d{2}-\d{2}$/, `${id}: its first day`);
  assert.ok(p.days >= DIAS_MIN && p.days <= DIAS_MAX, `${id}: a length the create screen offers`);
  assert.equal(p.games.length, p.days, `${id}: one game a day (a preset has no Grand Final)`);
  assert.equal(new Set(p.games).size, p.games.length, `${id}: no game twice`);
  for (const g of p.games) assert.ok(POZO.includes(g), `${id}: ${g} is in La Copa's pool`);
  for (const l of IDIOMAS) {
    assert.ok(p.name[l] && p.note[l], `${id}: its texts in ${l}`);
    assert.ok(p.name[l].length <= COPA_MAX, `${id}: its name fits in ${l}`);
  }
}
const ny = PRESETS['new-year'];
assert.equal(presetOf('new-year', '2026-12-22'), ny);
assert.equal(presetOf('new-year', '2026-12-29'), ny, 'still on its first day');
assert.equal(presetOf('new-year', '2026-12-30'), null, 'late: the ordinary entrance');
assert.equal(presetOf('constructor', '2026-12-22'), null);
assert.equal(presetOf(null, '2026-12-22'), null);
// An open cup is told by its link and its first day together
const open = PRESETS['new-year-open'];
assert.ok(openCup({ alias: open.alias, start: open.start }));
assert.ok(!openCup({ alias: open.alias, start: '2027-02-01' }), 'a later cup with the same link is an ordinary one');
assert.ok(!openCup({ start: open.start }) && !openCup(null));
assert.equal(OPEN_POINTS.length, 40);
assert.ok(OPEN_POINTS.every((p, i) => !i || p < OPEN_POINTS[i - 1]) && OPEN_POINTS.at(-1) === 1, 'each place is worth less than the one above, down to 1');
const day = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`p${i}`, { s: 100 - i, ms: 1000 }]));
const pos = posicionesDelDia(day, Object.keys(day), pointsOf(open));
assert.deepEqual([pos.p0.pts, pos.p7.pts, pos.p39.pts, pos.p49.pts], [50, 33, 1, 1]);
assert.equal(posicionesDelDia(day, Object.keys(day)).p0.pts, 10, 'an ordinary cup keeps its points');
assert.equal(capOf(open), OPEN_MAX);
console.log('✓ presets.test.mjs');
