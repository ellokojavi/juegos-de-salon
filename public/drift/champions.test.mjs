// Drift: the week's champion and the designs they win (champions.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_WEEK, weeksToCheck, msOfWeek, championOf, wins, prizesFor } from './champions.js';
import { weekOf, courseFor, TRACKS } from './tracks.js';
import { boardKey, encode } from './rivals.js';
import { buildTrack } from './engine.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const keyOf = wk => boardKey(buildTrack(TRACKS[courseFor(msOfWeek(wk))]), msOfWeek(wk));
/**
 * A store whose week boards are `boards[wk]` = { jid: t } and whose runs say whether they are believable
 * (`real: true`, read by the stub check below), counting its board reads.
 */
const store = (boards, fake = new Set()) => {
  const J = { reads: 0, almacen: {
    async debajo(path) {
      J.reads++;
      const wk = Object.keys(boards).find(w => path === `driftTimes/${keyOf(+w)}`);
      return Object.entries(boards[wk] || {}).map(([id, t]) => ({ id, t }));
    },
    async get(path) {
      const wk = Object.keys(boards).find(w => path.startsWith(`driftGhosts/${keyOf(+w)}/`)), jid = path.split('/').pop();
      const t = boards[wk]?.[jid];
      return t === undefined ? null : { t, g: JSON.stringify({ time: t, real: !fake.has(jid) }) };
    },
  } };
  return J;
};
const opts = { floorFor: async () => 0, check: g => g.real === true };

test('the board read is the one the game writes: the built course\'s key, a real length', () => {
  const key = keyOf(FIRST_WEEK);
  assert.match(key, /^[a-z0-9]{1,12}-[0-9]{2,5}$/, key);
});

test('a week is checked once it is over, from the first week of the boards', () => {
  assert.equal(weekOf(msOfWeek(FIRST_WEEK)), FIRST_WEEK);
  for (const wk of [FIRST_WEEK, FIRST_WEEK + 5]) assert.equal(weekOf(msOfWeek(wk)), wk);
  assert.deepEqual(weeksToCheck(msOfWeek(FIRST_WEEK)), []);
  assert.deepEqual(weeksToCheck(msOfWeek(FIRST_WEEK + 3)), [FIRST_WEEK, FIRST_WEEK + 1, FIRST_WEEK + 2]);
});

test('the champion is the fastest whose run is believable', async () => {
  const J = store({ [FIRST_WEEK]: { aaaaaaaa: 70000, bbbbbbbb: 65000, cccccccc: 80000 } });
  assert.equal(await championOf(J, FIRST_WEEK, opts), 'bbbbbbbb');
  assert.equal(await championOf(J, FIRST_WEEK + 1, opts), null);
});

test('a made-up time is passed over for the next believable one; none believable, no champion', async () => {
  const J = store({ [FIRST_WEEK]: { zzzzzzzz: 10000, aaaaaaaa: 70000, bbbbbbbb: 72000 } }, new Set(['zzzzzzzz']));
  assert.equal(await championOf(J, FIRST_WEEK, opts), 'aaaaaaaa');
  const K = store({ [FIRST_WEEK]: { zzzzzzzz: 10000 } }, new Set(['zzzzzzzz']));
  assert.equal(await championOf(K, FIRST_WEEK, opts), null);
});

test('with the real check: a run that is only a number never wins', async () => {
  const wk = FIRST_WEEK, track = buildTrack(TRACKS[courseFor(msOfWeek(wk))]);
  const forged = encode({ v: 99, track: track.id, len: Math.round(track.length), time: 10000, clock: 10000, s: [] });
  const J = { almacen: {
    async debajo() { return [{ id: 'zzzzzzzz', t: 10000 }]; },
    async get() { return { t: 10000, g: forged }; },
  } };
  assert.equal(await championOf(J, wk, { floorFor: async () => 0 }), null);
});

test('each week won gives the next prize, in order; closed weeks are read once', async () => {
  const me = 'aaaaaaaa', s = mem();
  const J = store({ [FIRST_WEEK]: { [me]: 1 }, [FIRST_WEEK + 1]: { bbbbbbbb: 1, [me]: 2 }, [FIRST_WEEK + 2]: { [me]: 1 } });
  const now = msOfWeek(FIRST_WEEK + 3);
  assert.equal(await wins(J, me, now, s, opts), 2);
  assert.deepEqual(prizesFor(2), ['checker', 'gold']);
  const reads = J.reads;
  assert.equal(await wins(J, me, now, s, opts), 2);
  assert.equal(J.reads, reads, 'kept, not read again');
  assert.equal(await wins(J, 'bbbbbbbb', now, s, opts), 1);
  assert.deepEqual(prizesFor(0), []); assert.deepEqual(prizesFor(5), ['checker', 'gold', 'flag']);
  assert.equal(await wins(null, me, now, s), 0);
});

test('with the real check: a run the engine really drove wins', async () => {
  const wk = FIRST_WEEK, track = buildTrack(TRACKS[courseFor(msOfWeek(wk))]);
  const { raceOf, levelAt } = await import('./pacer.js');
  const run = raceOf(track, levelAt(1), { seed: 'champion-test' });
  assert.ok(run, 'the engine drove the course');
  const J = { almacen: {
    async debajo() { return [{ id: 'aaaaaaaa', t: run.time }]; },
    async get() { return { t: run.time, g: encode(run) }; },
  } };
  assert.equal(await championOf(J, wk), 'aaaaaaaa');
});
