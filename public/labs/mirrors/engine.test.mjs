// Mirrors' engine: how the light travels, and every level of the pool with exactly one answer.
import assert from 'node:assert/strict';
import { POOL } from './levels.js';
import { STAGE_TIERS, LOCALES } from './rules.js';
import { COLS, ROWS, inside, trace, solve, sameMirrors, canPlace, fixedMap, starsOf, stagePoints, speedPoints, CLOCK_MS, FAST_MS, MAX_SCORE, JUMP } from './engine.js';

const level = over => ({ emitter: [0, 3, 0], stars: [], rocks: [], prisms: [], portals: [], mirrors: 2, ...over });

// The beam alone: straight out of the lantern to the far edge, lighting what it crosses
{
  const t = trace(level({ stars: [[3, 3]] }));
  assert.deepEqual(t.lit, [0]); assert.ok(t.won);
  assert.equal(t.segs.length, 1); assert.equal(t.segs[0].x2, COLS);
  assert.equal(t.events.at(-1).type, 'out');
  assert.equal(t.cells.length, COLS - 2, 'the free cells it crosses: not the lantern, not the star');
}
// «/» sends east to north, «\» east to south; a mirror is two-sided
{
  assert.ok(trace(level({ stars: [[2, 0]] }), [[2, 3, 0]]).won, '/ turns the light up');
  assert.ok(trace(level({ stars: [[2, 7]] }), [[2, 3, 1]]).won, '\\ turns the light down');
  assert.ok(!trace(level({ stars: [[2, 7]] }), [[2, 3, 0]]).won);
  const back = trace(level({ emitter: [5, 3, 2], stars: [[2, 7]] }), [[2, 3, 0]]);
  assert.ok(back.won, 'from the other side, / sends west to south');
  assert.deepEqual(back.live, [0]);
}
// An asteroid stops the light; a mirror the beam never reaches is not live
{
  const t = trace(level({ stars: [[4, 3]], rocks: [[2, 3]] }), [[4, 0, 0]]);
  assert.ok(!t.won); assert.equal(t.events.at(-1).type, 'rock'); assert.deepEqual(t.live, []);
}
// A prism lets the light through and also turns it, as a mirror would
{
  const t = trace(level({ stars: [[5, 3], [2, 0]], prisms: [[2, 3, 0]] }));
  assert.ok(t.won); assert.equal(t.events.filter(e => e.type === 'out').length, 2);
}
// A portal goes one way: into the black hole, out of the white one, the same way
{
  const t = trace(level({ stars: [[4, 6]], portals: [[2, 3, 1, 6]] }));
  assert.ok(t.won); assert.ok(t.events.some(e => e.type === 'portal'));
  // it crosses under the board for a moment, and emerges from the white hole
  const inE = t.events.find(e => e.type === 'portal'), outE = t.events.find(e => e.type === 'emerge');
  assert.equal(outE.t - inE.t, JUMP); assert.deepEqual([outE.c, outE.r], [1, 6]);
  assert.deepEqual(t.jumps, [{ x1: 2.5, y1: 3.5, x2: 1.5, y2: 6.5, t0: inE.t, t1: inE.t + JUMP }]);
  // through the white one the light just goes on, and no mirror fits there
  const back = trace(level({ stars: [[4, 3]], portals: [[1, 6, 2, 3]] }));
  assert.ok(back.won, 'the light crosses the white hole and lights the star past it');
  assert.ok(!back.events.some(e => e.type === 'portal'), 'and does not jump to the black one');
  assert.ok(!back.cells.some(([c, r]) => c === 2 && r === 3), 'the white hole is no cell for a mirror');
}
// Mirrors in a ring: the light stops instead of going round for ever
{
  const t = trace(level({ emitter: [0, 1, 0], mirrors: 4 }), [[3, 1, 1], [3, 4, 0], [1, 4, 1], [1, 1, 0]]);
  assert.ok(Number.isFinite(t.T)); assert.ok(t.events.some(e => e.type === 'mirror'));
}
// Back into the lantern: absorbed
assert.equal(trace(level({ mirrors: 4 }), [[3, 3, 0], [3, 1, 1], [0, 1, 0]]).events.at(-1).type, 'back');
// Where a mirror may go
{
  const L = level({ stars: [[3, 3]], rocks: [[1, 1]] });
  assert.ok(canPlace(L, 2, 2)); assert.ok(!canPlace(L, 0, 3)); assert.ok(!canPlace(L, 3, 3)); assert.ok(!canPlace(L, 1, 1)); assert.ok(!canPlace(L, -1, 0)); assert.ok(!canPlace(L, COLS, 0));
}
// The search: both ways to light this star with one mirror… there is only one
{
  const L = level({ stars: [[2, 0]], mirrors: 1 });
  assert.deepEqual(solve(L, 5), [[[2, 3, 0]]]);
  // with two mirrors there are more ways round
  assert.ok(solve({ ...L, mirrors: 2 }, 5).length > 1);
}

// The pool: twelve levels per tier, each inside the board, nothing on top of anything, its answer
// lights every star, the board alone does not, and the exact search finds that answer and no other
{
  const ids = new Set(), perTier = {};
  for (const L of POOL) {
    assert.ok(!ids.has(L.id), `${L.id} is unique`); ids.add(L.id);
    perTier[L.tier] = (perTier[L.tier] || 0) + 1;
    const cells = [[L.emitter[0], L.emitter[1]], ...L.stars, ...L.rocks, ...L.prisms.map(p => [p[0], p[1]]), ...L.portals.flatMap(p => [[p[0], p[1]], [p[2], p[3]]])];
    for (const [c, r] of cells) assert.ok(inside(c, r), `${L.id}: (${c}, ${r}) is on the board`);
    assert.equal(fixedMap(L).size, cells.length, `${L.id}: no two fixed pieces on one cell`);
    assert.equal(L.solution.length, L.mirrors, `${L.id}: the answer uses every mirror of the tray`);
    for (const [c, r] of L.solution) assert.ok(canPlace(L, c, r), `${L.id}: the answer's mirror fits at (${c}, ${r})`);
    assert.ok(!trace(L).won, `${L.id} must not light itself`);
    const t = trace(L, L.solution);
    assert.ok(t.won, `${L.id}: its answer lights every star`);
    assert.equal(t.live.length, L.mirrors, `${L.id}: the light touches every mirror of the answer`);
    const all = solve(L, 3);
    assert.ok(all.length === 1 && sameMirrors(all[0], L.solution), `${L.id}: one answer, not ${all.length}`);
  }
  for (const t of STAGE_TIERS) assert.equal(perTier[t], 12, `tier ${t} has its twelve levels`);
  assert.equal(POOL.length, 12 * STAGE_TIERS.length);
  for (const lang of Object.keys(LOCALES)) { assert.equal(LOCALES[lang].difficulty.length, 6); assert.equal(LOCALES[lang].meet.length, 6); }
}

// Stars and points: 3 on the first try, 2 by the third, then 1; a hint takes one; 85 at most
assert.deepEqual([1, 2, 3, 4, 9].map(n => starsOf(n)), [3, 2, 2, 1, 1]);
assert.equal(starsOf(1, 1), 2); assert.equal(starsOf(4, 3), 0);
assert.deepEqual([0, 1, 2, 3].map(stagePoints), [10, 11, 13, 15]);
assert.equal(speedPoints(CLOCK_MS - FAST_MS, 5), 10); assert.equal(speedPoints(CLOCK_MS, 5), 10);
assert.equal(speedPoints(0, 5), 0); assert.equal(speedPoints((CLOCK_MS - FAST_MS) / 2, 5), 5); assert.equal(speedPoints(CLOCK_MS, 2), 4);
assert.equal(MAX_SCORE, 85);
console.log('mirrors engine: ok');
