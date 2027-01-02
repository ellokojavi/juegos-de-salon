// The duels' «your duel ended» pop-up (duel-result.js): which ended duels it announces, once each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dueResults, ending, ago, markSeen, WINDOW, PLAYING } from './duel-result.js';
import { TEXTS } from './duels-texts.js';

const H = 3600000, now = Date.now();
const r = (s, horas) => ({ s, ms: 50000, at: now - horas * H });
// A best of 3 started `horas` ago; `rs`: { jid: { round: result } }
const duel = (id, horas, rs = {}) => ({ id, a: 'yo', b: 'ana', an: 'YO', bn: 'ANA', f: 'bo3', g: 'reinas', at: now - horas * H, r: rs });

test('a duel my rival finished while I was away is announced; one I finished is not', () => {
  const rivalLast = duel('d1', 10, { yo: { 0: r(90, 9), 1: r(90, 8) }, ana: { 0: r(10, 3), 1: r(10, 2) } });
  const mineLast = duel('d2', 10, { yo: { 0: r(90, 2), 1: r(90, 1) }, ana: { 0: r(10, 4), 1: r(10, 3) } });
  assert.deepEqual(dueResults([rivalLast, mineLast], 'yo').map(x => x.d.id), ['d1']);
  assert.equal(dueResults([rivalLast], 'yo')[0].e.gano, 1);
});

test('a duel ended by its three days is announced, at the end of its clock', () => {
  const d = duel('d3', 80, { yo: { 0: r(90, 79) } });
  const x = ending(d, 'yo');
  assert.equal(x.sawIt, false);
  assert.equal(x.at, d.at + 3 * 86400000);
  assert.equal(dueResults([d], 'yo').length, 1);
});

test('never an open duel, one already seen, a demo or one older than the window', () => {
  assert.equal(dueResults([duel('d4', 2, { ana: { 0: r(10, 1) } })], 'yo').length, 0);
  const done = duel('d5', 10, { yo: { 0: r(90, 9), 1: r(90, 8) }, ana: { 0: r(10, 3), 1: r(10, 2) } });
  assert.equal(dueResults([done], 'yo', { d5: 1 }).length, 0);
  assert.equal(dueResults([{ ...done, id: 'demo1' }], 'yo').length, 0);
  assert.equal(dueResults([done], 'yo', {}, now + WINDOW + H).length, 0);
});

test('several are announced newest first', () => {
  const a = duel('d6', 80, { yo: { 0: r(90, 79) } });
  const b = duel('d7', 10, { yo: { 0: r(90, 9), 1: r(90, 8) }, ana: { 0: r(10, 3), 1: r(10, 2) } });
  assert.deepEqual(dueResults([a, b], 'yo').map(x => x.d.id), ['d7', 'd6']);
});

test('how long ago, in every language', () => {
  for (const T of Object.values(TEXTS)) {
    assert.match(ago(T, now - 5 * 60000, now), /5/);
    assert.match(ago(T, now - 3 * H, now), /3/);
    // By the calendar: two nights ago is not yesterday, though it is under 48 hours
    const evening = new Date(2026, 10, 18, 20).getTime();
    assert.equal(ago(T, new Date(2026, 10, 17, 19).getTime(), evening), T.agoYesterday);
    assert.match(ago(T, new Date(2026, 10, 16, 23).getTime(), evening), /2/);
  }
});

test('a round still being played ends nothing yet; once left for good, or out of time, it does', () => {
  const rs = { yo: { 0: r(90, 9), 1: r(10, 8), 2: r(90, 7) }, ana: { 0: r(10, 6), 1: r(90, 5) } };
  const begun = h => ({ ...duel('d8', 10, rs), e: { ana: { 2: now - h * H } } });
  assert.equal(dueResults([begun(0.1)], 'yo').length, 0, 'Ana may still win it');
  assert.equal(dueResults([begun(PLAYING / H + 1)], 'yo').length, 1);
  // I left the last round myself: I never saw how it ended
  const mine = { ...duel('d9', 10, { ana: rs.yo, yo: rs.ana }), e: { yo: { 2: now - 3 * H } } };
  assert.equal(dueResults([mine], 'yo')[0]?.e.gano, -1);
});

test('marks are kept a month', () => {
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  markSeen(['old'], store, now - 40 * 86400000); markSeen(['a', 'b'], store, now);
  assert.deepEqual(Object.keys(JSON.parse([...m.values()][0])), ['a', 'b']);
});
