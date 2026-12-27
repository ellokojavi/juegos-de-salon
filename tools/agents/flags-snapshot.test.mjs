import assert from 'node:assert/strict';
import { states, diff, snapshot, held, undecided, staleLab, staleOff, toDrop } from './flags-snapshot.mjs';
import { STATES } from '../../public/assets/js/flags.js';

assert.deepEqual(states({ b: { state: 'all', at: 5 }, a: {} }), { a: { state: 'lab' }, b: { state: 'all' } }, 'only states, sorted, lab by default');
assert.deepEqual(diff({ a: { state: 'lab' } }, { a: { state: 'all' }, b: { state: 'off' } }), [{ id: 'a', from: 'lab', to: 'all' }, { id: 'b', from: '-', to: 'off' }]);
assert.deepEqual(diff({ a: { state: 'all' } }, { a: { state: 'all' } }), []);
for (const [id, v] of Object.entries(snapshot())) assert.ok(STATES.includes(v.state) && Object.keys(v).length === 1, `${id}: one valid state`);
const { FLAGS } = await import('../../public/assets/js/flag-list.js');
for (const [id, v] of Object.entries(held())) assert.ok(FLAGS[id] && STATES.includes(v.state) && Object.keys(v).length === 1, `flags-held.json: ${id} is a flag of FLAGS with one valid state (remove its row with its gate)`);

// Every flag has a state the tests know (#1662, #1777, #1812, #1829: a new flag, 'lab' by default, was on in every script)
assert.deepEqual(undecided(['a', 'b', 'c'], { a: { state: 'all' } }, { b: { state: 'off' } }), ['c'], 'neither in the snapshot nor held');
assert.deepEqual(staleLab({ a: { state: 'all' } }, { a: { state: 'lab' }, b: { state: 'lab' }, c: { state: 'off' } }), ['a'], 'a lab row the snapshot now knows');
const missing = undecided(Object.keys(FLAGS), snapshot(), held());
assert.deepEqual(missing, [], `new flag(s) ${missing.join(', ')}: the end-to-end scripts would see them on everywhere (a flag Firebase does not know is 'lab', and localhost holds the lab key). Add a row to tools/e2e/flags-held.json: "off" if it changes a page or screen other scripts open (its own script turns it on with browser.flags()), "lab" if every script may see it (tools/e2e/README.md)`);
const stale = staleLab(snapshot(), held());
assert.deepEqual(stale, [], `flags-held.json: ${stale.join(', ')} held at 'lab' but the snapshot knows them now: drop the row (flags-snapshot.mjs refresh does it)`);
// refresh drops what this test would refuse (#2037, #2435: the refresh PR went red until the rows were dropped by hand)
assert.deepEqual(toDrop({ a: { state: 'all' }, b: { state: 'all' }, c: { state: 'all' }, d: { state: 'lab' } },
  { a: { state: 'lab' }, b: { state: 'off' }, c: { state: 'off' }, d: { state: 'off' } }, ['c']), ['a', 'b'], 'lab rows known now, off rows launched and not owed');
console.log('✓ flags-snapshot: states, diff and a valid snapshot');

// A flag on for all but held off in the tests (📈, docs/flags-held-debt.json): every script tested a site no player
// sees, and two flags on for all (solo-result-compact, solo-result-today-card) met only in production (PR 2315)
assert.deepEqual(staleOff({ a: { state: 'all' }, b: { state: 'all' }, c: { state: 'lab' } }, { a: { state: 'off' }, b: { state: 'lab' }, c: { state: 'off' } }), ['a'], 'off here, all there');
{
  const { readFileSync } = await import('node:fs');
  const owed = JSON.parse(readFileSync(new URL('../../docs/flags-held-debt.json', import.meta.url), 'utf8')).entries;
  const now = staleOff(snapshot(), held());
  const added = now.filter(id => !owed.includes(id)), paid = owed.filter(id => !now.includes(id));
  assert.deepEqual(added, [], `${added.join(', ')}: on for all in production but held off in tools/e2e/flags-held.json, so the end-to-end scripts never see what players see. Drop its row there (its own script's browser.flags() can stay) and fix the scripts that assumed it off`);
  assert.deepEqual(paid, [], `docs/flags-held-debt.json: ${paid.join(', ')} no longer held off while on for all: remove it from the list (the debt only shrinks)`);
}
