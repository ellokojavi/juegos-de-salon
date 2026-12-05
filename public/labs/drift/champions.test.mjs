// Drift: the week's champion and the designs they win (champions.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_WEEK, weeksToCheck, msOfWeek, championOf, wins, prizesFor } from './champions.js';
import { weekOf, courseFor, TRACKS } from './tracks.js';
import { boardKey } from './rivals.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
/** A store whose week boards are `boards[wk]` = { jid: t }, counting its reads. */
const store = boards => {
  const J = { reads: 0, almacen: { async debajo(path) {
    J.reads++;
    const wk = Object.keys(boards).find(w => path === `driftTimes/${boardKey(TRACKS[courseFor(msOfWeek(+w))], msOfWeek(+w))}`);
    return Object.entries(boards[wk] || {}).map(([id, t]) => ({ id, t }));
  } } };
  return J;
};

test('a week is checked once it is over, from the first week of the boards', () => {
  assert.equal(weekOf(msOfWeek(FIRST_WEEK)), FIRST_WEEK);
  for (const wk of [FIRST_WEEK, FIRST_WEEK + 5]) assert.equal(weekOf(msOfWeek(wk)), wk);
  assert.deepEqual(weeksToCheck(msOfWeek(FIRST_WEEK)), []);
  assert.deepEqual(weeksToCheck(msOfWeek(FIRST_WEEK + 3)), [FIRST_WEEK, FIRST_WEEK + 1, FIRST_WEEK + 2]);
});

test('the champion is the fastest on the week\'s board', async () => {
  const J = store({ [FIRST_WEEK]: { aaaaaaaa: 70000, bbbbbbbb: 65000, cccccccc: 80000 } });
  assert.equal(await championOf(J, FIRST_WEEK), 'bbbbbbbb');
  assert.equal(await championOf(J, FIRST_WEEK + 1), null);
});

test('each week won gives the next prize, in order; closed weeks are read once', async () => {
  const me = 'aaaaaaaa', s = mem();
  const J = store({ [FIRST_WEEK]: { [me]: 1 }, [FIRST_WEEK + 1]: { bbbbbbbb: 1, [me]: 2 }, [FIRST_WEEK + 2]: { [me]: 1 } });
  const now = msOfWeek(FIRST_WEEK + 3);
  assert.equal(await wins(J, me, now, s), 2);
  assert.deepEqual(prizesFor(2), ['checker', 'gold']);
  const reads = J.reads;
  assert.equal(await wins(J, me, now, s), 2);
  assert.equal(J.reads, reads, 'kept, not read again');
  assert.equal(await wins(J, 'bbbbbbbb', now, s), 1);
  assert.deepEqual(prizesFor(0), []); assert.deepEqual(prizesFor(5), ['checker', 'gold', 'flag']);
  assert.equal(await wins(null, me, now, s), 0);
});
