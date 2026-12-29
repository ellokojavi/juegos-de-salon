// The README's screenshots see the flags a player sees: on for all is on, held off or in the lab is off (cdp.mjs playerView)
import assert from 'node:assert/strict';
import { playerView } from './cdp.mjs';
import { snapshot, held } from '../agents/flags-snapshot.mjs';

const v = playerView({ a: { state: 'all' }, b: { state: 'lab' }, c: { state: 'off' } }, { a: { state: 'off' }, d: { state: 'lab' } });
assert.deepEqual(v, { a: { state: 'all' }, b: { state: 'off' }, c: { state: 'off' }, d: { state: 'off' } });

// A flag launched for all but held off for the tests is on in the README's shots (the home page as carousels, the profile)
const real = playerView(snapshot(), held());
for (const [id, row] of Object.entries(held())) if (snapshot()[id]?.state === 'all') assert.equal(real[id].state, 'all', id);
assert.ok(!Object.values(real).some(r => r.state === 'lab'), 'no flag stays in the lab for the README');
console.log('player-view: ok');
