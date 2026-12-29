// node public/labs/lanterns/engine.test.mjs — Faroles' rules: the beams, the night's chandeliers (each with one answer),
// the duel. Prints the duel's balance, measured on simulated games (docs/games/lanterns.md).
import assert from 'node:assert/strict';
import * as E from './engine.js';

// Weight times distance, and what hangs below counts above
const item = v => ({ v }), low = { hangs: [{ pos: -1, items: [item(4)], child: null }, { pos: 2, items: [item(2)], child: null }] };
const top = { hangs: [{ pos: -1, items: [item(3)], child: low }, { pos: 3, items: [item(3)], child: null }] };
assert.equal(E.torque(low), 0); assert.equal(E.weight(top.hangs[0]), 9); assert.equal(E.side(top, 1), 9); assert.ok(E.solved(top));

// 80 nights: eight chandeliers each, every one with a single answer, which leaves it even; the same seed is the same night
const leads = E.NIGHT.map(() => []);
for (let k = 0; k < 80; k++) for (let i = 0; i < E.STAGES; i++) {
  const seed = 754000 + k * 13, st = E.NIGHT[i], m = E.nightLevel(seed, i), at = `night ${seed}, ${st.id}`, answers = E.solve(m.root, m.values, 3);
  assert.equal(answers.length, 1, `${at}: ${answers.length} answers`);
  assert.deepEqual(E.nightLevel(seed, i).values, m.values); assert.deepEqual(E.nightLevel(seed, i).start, m.start);
  leads[i].push(E.traps(m)); assert.ok(leads[i].at(-1) >= st.traps, `${at}: it has its false leads, so none solves itself`);
  assert.ok(!E.beamsOf(m.root).some(E.full), 'no beam comes already done');
  const places = E.hangsOf(m.root).flatMap((x, h) => x.items.map((t, n) => (t ? null : [h, n])).filter(Boolean)), hangs = E.hangsOf(m.root);
  assert.equal(m.values.length, places.length + (st.spare ? 1 : 0), `${at}: one more lantern than places only where one is left over`);
  assert.equal(hangs.flatMap(x => x.items).filter(q => q?.hidden).length, st.hidden || 0);
  assert.equal(E.beamsOf(m.root).some(bm => bm.hangs.some(x => Math.abs(x.pos) > 1)), !!st.far);
  if (!i) assert.ok(E.beamsOf(m.root)[0].hangs.some(x => x.items[0]), 'the easy one has its low beam half done, for the hand that teaches');
  // Mixed: every lantern is up, each place once, and no beam is even
  assert.equal(!!m.start, !!st.mixed);
  if (m.start) {
    assert.deepEqual([...m.start].sort().join('|'), [...places].sort().join('|'));
    m.start.forEach(([h, n], q) => { hangs[h].items[n] = { v: m.values[q] }; });
    assert.ok(E.beamsOf(m.root).every(bm => E.torque(bm) !== 0));
    m.start.forEach(([h, n]) => { hangs[h].items[n] = null; });
  }
  let hung = 0;
  for (const [hg, vs] of answers[0]) for (const v of vs) { hg.items[hg.items.indexOf(null)] = { v }; hung++; }
  assert.ok(E.solved(m.root)); assert.equal(hung, places.length);
  assert.equal(E.solve(m.root, m.values, 2, true).length, 1, '`fresh` finds it again whatever the player hung');
}
assert.equal(E.WORTH.length, E.STAGES); assert.equal(E.WORTH.reduce((s, x) => s + x, 0), 100, 'the eight add up to 100');
assert.ok(E.WORTH.every((x, i) => !i || x > E.WORTH[i - 1]), 'each gives more than the one before');
{ // Halfway: nothing with no even beam, up to half with all but the last, always less than solving it
  const m = E.nightLevel(754000, 4); assert.equal(E.partial(m.root, 4), 0);
  const [low] = E.beamsOf(m.root), a = E.solve(m.root, m.values)[0]; for (const hg of low.hangs) for (const v of a.get(hg)) hg.items[hg.items.indexOf(null)] = { v };
  const half = E.partial(m.root, 4); assert.ok(half > 0 && half <= E.WORTH[4] / 2, `one even beam: ${half}`);
}
// What each card shows ends even
for (const st of E.NIGHT.filter(q => ['far', 'spare', 'secret', 'silent'].includes(q.id))) { const { root, move: [v, h, n] } = E.example(st.id); root.hangs[h].items[n] = { v }; assert.equal(E.torque(root), 0, st.id); }
{ const { root } = E.example('mixed'); root.hangs[0].items[0] = { v: 4 }; root.hangs[1].items[0] = { v: 6 }; assert.equal(E.torque(root), 0); }

assert.equal(E.broken(top, 5), null);
assert.equal(E.card([{ done: true }, { done: true, hints: 1 }, { done: false }]), '🏮💡⚫⚫⚫⚫⚫⚫');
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
console.log(`lanterns engine ok · 640 chandeliers with one answer · false leads, median: ${leads.map(mid).join(', ')} · duel: ${won.map(x => Math.round(x / GAMES * 100)).join('/')} % first/second/draw, ${(moves / GAMES).toFixed(1)} lanterns`);
