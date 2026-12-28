// node public/labs/lanterns/engine.test.mjs — Farolitos' rules: the beams, the night's chandeliers (each with one answer),
// the wind and the duel. Prints the duel's balance, measured on simulated games (docs/games/lanterns.md).
import assert from 'node:assert/strict';
import * as E from './engine.js';

// Weight times distance, and what hangs below counts above
const item = v => ({ v }), low = { hangs: [{ pos: -1, items: [item(4)], child: null }, { pos: 2, items: [item(2)], child: null }] };
const top = { hangs: [{ pos: -1, items: [item(3)], child: low }, { pos: 3, items: [item(3)], child: null }] };
assert.equal(E.torque(low), 0); assert.equal(E.weight(top.hangs[0]), 9); assert.equal(E.side(top, 1), 9); assert.ok(E.solved(top));

// 120 nights: five chandeliers each, every one with a single answer, which leaves it even; the same seed is the same night
for (let k = 0; k < 120; k++) for (let i = 0; i < E.STAGES; i++) {
  const seed = 754000 + k * 13, m = E.nightLevel(seed, i), answers = E.solve(m.root, m.values, 3);
  assert.equal(answers.length, 1, `night ${seed}, chandelier ${i + 1}: ${answers.length} answers`);
  assert.deepEqual(E.nightLevel(seed, i).values, m.values);
  assert.equal(E.hangsOf(m.root).flatMap(x => x.items).filter(q => q?.hidden).length, i >= 3 ? 2 : 0, 'two hide their weight in the last two');
  assert.ok(!E.beamsOf(m.root).some(E.full), 'no beam comes already done');
  assert.equal(E.beamsOf(m.root).some(bm => bm.hangs.some(x => Math.abs(x.pos) > 1)), i === 2 || i === 4, 'distances in the third and the fifth');
  const hung = [];
  for (const [hg, vs] of answers[0]) for (const v of vs) { hg.items[hg.items.indexOf(null)] = { v }; hung.push(v); }
  assert.ok(E.solved(m.root)); assert.deepEqual(hung.sort((a, z) => a - z), m.values);
  // `fresh` finds it again whatever the player hung
  assert.equal(E.solve(m.root, m.values, 2, true).length, 1);
}

// The wind: the top beam bears more than the low ones, an even low beam is told apart, and its lanterns repeat with the seed
const w = E.arena(), S = E.strings(w);
assert.equal(S.length, E.STRINGS); assert.equal(E.evenLow(w).length, 0);
S[0].items[0] = item(8); S[1].items[0] = item(8);
assert.equal(E.broken(w, E.WIND_LIMIT, E.WIND_TOP), null, 'two of 8 on one side: 16 at the top still holds'); assert.equal(E.evenLow(w).length, 1);
S[0].items[1] = item(1);
assert.equal(E.broken(w, E.WIND_LIMIT, E.WIND_TOP), w, '17 at the top gives way');
S[2].items[0] = item(9); S[2].items[1] = item(2);
assert.notEqual(E.broken(w, E.WIND_LIMIT, E.WIND_TOP), w, '11 on a low beam gives way there');
const rain = n => Array.from({ length: 60 }, (_, i) => E.windPiece(n, i));
assert.deepEqual(rain(5), rain(5)); assert.notDeepEqual(rain(5), rain(6)); assert.ok(rain(5).every(v => v >= 1 && v <= 9)); assert.equal(new Set(rain(5)).size, 9);

assert.equal(E.nextCandle(100), 50); assert.equal(E.nextCandle(14), 12);
assert.equal(E.card([{}, { moved: 2 }, { hints: 1, moved: 1 }, {}, {}, { wind: 5 }]), '🌟🏮💡🌟🌟');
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
console.log(`lanterns engine ok · 600 chandeliers with one answer · duel: ${won.map(x => Math.round(x / GAMES * 100)).join('/')} % first/second/draw, ${(moves / GAMES).toFixed(1)} lanterns`);
