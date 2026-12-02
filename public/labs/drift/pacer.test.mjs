/**
 * Drift's simulated drivers in the game (pacer.js): the intermediate's race, the ghost a run races
 * until the player has a record of their own (the owner, 2026-11-27), the expert's, and the medals.
 *   node public/labs/drift/pacer.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { TRACKS, STAGES } from './tracks.js';
import { pacerGhost, LEVELS, MEDALS, medalsOf, medalFor } from './pacer.js';
import { better, poseAt } from './ghost.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const armed = id => E.buildTrack(TRACKS[id]);

ok('on every circuit the three drivers finish with no rescue, each near its par, their ghosts marked as simulated', () => {
  for (const id of STAGES) for (const level of Object.keys(LEVELS)) {
    const gh = pacerGhost(armed(id), { level });
    assert.ok(gh, `${id}: the ${level} finishes with no rescue`);
    assert.equal(gh.sim, level);
    // (the par is the autopilot's, which takes what lies on its way; the drivers go for the clocks: pickups.js)
    const r = gh.time / TRACKS[id].par;
    assert.ok(r > 0.75 && r < 1.6, `${id}: the ${level} at ${r.toFixed(2)}× par`);
    assert.ok(poseAt(gh, 0).x !== undefined && poseAt(gh, gh.clock).done, `${id}: a ghost to follow`);
  }
});

ok('the same drivers for everyone: driven twice, the same ghost', () => {
  assert.deepEqual(pacerGhost(armed(STAGES[0])), pacerGhost(armed(STAGES[0])));
});

ok('a player\'s race faster than the pace driver beats it', () => {
  const gh = pacerGhost(armed(STAGES[0]));
  assert.ok(better({ time: gh.time - 1 }, gh) && !better({ time: gh.time + 1 }, gh));
});

ok('the expert is the fastest of the three on every circuit, and its race sets the medals: silver 7 % and bronze 14 % behind it', () => {
  for (const id of STAGES) {
    const t = armed(id), ex = pacerGhost(t, { level: 'expert' }), mid = pacerGhost(t), nov = pacerGhost(t, { level: 'novice' });
    assert.ok(ex.time < mid.time && ex.time < nov.time, `${id}: the expert ${ex.time} against ${mid.time} and ${nov.time}`);
    const m = medalsOf(ex);
    assert.ok(m.gold === ex.time && m.gold < m.silver && m.silver < m.bronze, id);
    assert.ok(m.silver - m.gold > 2500 && m.bronze - m.silver > 3000, `${id}: seconds between the medals`);
    assert.equal(medalFor(m.gold, m), 'gold'); assert.equal(medalFor(m.silver, m), 'silver');
    assert.equal(medalFor(m.bronze, m), 'bronze'); assert.equal(medalFor(m.bronze + 1, m), null);
  }
  assert.deepEqual(MEDALS, { silver: 1.13, bronze: 1.21 });
  assert.equal(medalsOf(null), null);
});

console.log(`\n${n} tests, all green`);
