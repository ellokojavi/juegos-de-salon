// node public/labs/lanterns/engine.test.mjs — Farolitos' rules: the beams, the night's chandeliers (each with one answer),
// the duel. Prints the duel's balance, measured on simulated games (docs/games/lanterns.md).
import assert from 'node:assert/strict';
import * as E from './engine.js';

// Weight times distance, and what hangs below counts above
const item = v => ({ v }), low = { hangs: [{ pos: -1, items: [item(4)], child: null }, { pos: 2, items: [item(2)], child: null }] };
const top = { hangs: [{ pos: -1, items: [item(3)], child: low }, { pos: 3, items: [item(3)], child: null }] };
assert.equal(E.torque(low), 0); assert.equal(E.weight(top.hangs[0]), 9); assert.equal(E.side(top, 1), 9); assert.ok(E.solved(top));

// 150 nights: four chandeliers each, every one with a single answer, which leaves it even; the same seed is the same night
const leads = [[], [], [], []];
for (let k = 0; k < 150; k++) for (let i = 0; i < E.STAGES; i++) {
  const seed = 754000 + k * 13, special = i >= 2 ? E.specialOf(seed) : '', m = E.nightLevel(seed, i), answers = E.solve(m.root, m.values, 3);
  assert.equal(answers.length, 1, `night ${seed}, chandelier ${i + 1}: ${answers.length} answers`);
  assert.deepEqual(E.nightLevel(seed, i).values, m.values);
  assert.equal(E.hangsOf(m.root).flatMap(x => x.items).filter(q => q?.hidden).length, special === 'hidden' ? i : 0, 'two hide their weight in the third and three in the last, every other night');
  leads[i].push(E.traps(m)); assert.ok(leads[i].at(-1) >= [1, 4, 3, 4][i], 'each has false leads: none solves itself');
  assert.ok(!E.beamsOf(m.root).some(E.full), 'no beam comes already done');
  assert.equal(E.beamsOf(m.root).some(bm => bm.hangs.some(x => Math.abs(x.pos) > 1)), special === 'distance', 'distances on the other nights: one new idea a night');
  if (!i) assert.ok(E.beamsOf(m.root)[0].hangs.some(x => x.items[0]), 'the easy one has its low beam half done, for the hand that teaches');
  const hung = [];
  for (const [hg, vs] of answers[0]) for (const v of vs) { hg.items[hg.items.indexOf(null)] = { v }; hung.push(v); }
  assert.ok(E.solved(m.root)); assert.deepEqual(hung.sort((a, z) => a - z), m.values);
  // `fresh` finds it again whatever the player hung
  assert.equal(E.solve(m.root, m.values, 2, true).length, 1);
}

assert.equal(E.broken(top, 5), null);
assert.equal(E.card([{}, { moved: 2 }, { hints: 1, moved: 1 }, {}]), '🌟🏮💡🌟');
assert.notEqual(E.daySeed(new Date(2026, 11, 31)), E.daySeed(new Date(2027, 0, 1)));

// The duel: a safe move never brings it down; with none, the phone still hangs one. Whole games, the phone on both sides
const rnd = E.rngOf(7), won = [0, 0, 0]; let moves = 0; const GAMES = 300;
for (let g = 0; g < GAMES; g++) {
  let s = { c: [0, 0, 0, 0], n: [0, 0, 0, 0], hands: [E.duelHand(rnd), E.duelHand(rnd)], turn: 0 };
  for (;;) {
    if (!s.hands[s.turn].length) { won[2]++; break; }
    const safe = E.duelMoves(s), m = E.duelBest(s, rnd);
    assert.ok(s.hands[s.turn].includes(m[0]) && s.n[m[1]] < E.DEPTH);
    if (!safe.length) { won[1 - s.turn]++; break; }
    assert.ok(safe.some(q => q[0] === m[0] && q[1] === m[1]), 'the phone never brings it down when it can help it');
    s = E.duelPlay(s, m); moves++;
  }
}
assert.ok(won[2] / GAMES < 0.35, `few draws (${won[2]} of ${GAMES})`);
const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
console.log(`lanterns engine ok · 600 chandeliers with one answer · false leads, median: ${leads.map(mid).join(', ')} · duel: ${won.map(x => Math.round(x / GAMES * 100)).join('/')} % first/second/draw, ${(moves / GAMES).toFixed(1)} lanterns`);
