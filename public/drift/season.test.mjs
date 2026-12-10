// The championship (season.js, lab `drift-championship`): rounds by course, points by place, the season's table.
import assert from 'node:assert/strict';
import { SEASON, POINTS, pointsOf, rounds, seasonAt, midWeek, best, standings, levelOf, boardKeyOf } from './season.js';
import { weekOf, courseFor } from './tracks.js';

const ok = (name, fn) => { fn(); console.log('✓ ' + name); };
const at = d => Date.parse(d);

ok('a week\'s middle is in that week, before and after the weeks began on Sunday', () => {
  for (const w of [2968, 2970, 2971, 2972, 3000]) assert.equal(weekOf(midWeek(w)), w);
});

ok('Lomas Suaves is one round, though it was raced two weeks (the owner, 2026-12-09)', () => {
  const r = rounds(at('2026-12-09T20:00:00Z'));
  assert.deepEqual(r.map(x => [x.n, x.course, x.weeks, x.closed]), [[1, 'c07', [2970, 2971], false]]);
  const s = seasonAt(at('2026-12-09T20:00:00Z'));
  assert.equal(s.live.n, 1); assert.equal(s.next.n, 2); assert.equal(s.next.course, courseFor(midWeek(2972)));
  assert.notEqual(s.next.course, 'c07');
});

ok('the next course opens round 2 and closes round 1; a round is a course, whatever its weeks', () => {
  const r = rounds(midWeek(2972));
  assert.deepEqual(r.map(x => [x.n, x.weeks, x.closed]), [[1, [2970, 2971], true], [2, [2972], false]]);
  const far = rounds(midWeek(2972 + 40));
  for (let i = 1; i < far.length; i++) assert.notEqual(far[i].course, far[i - 1].course, 'two rounds in a row never race the same course');
  assert.ok(far.every(x => x.weeks.every(w => courseFor(midWeek(w)) === x.course)));
});

ok(`a season is ${SEASON.rounds} rounds: the ninth is the first of season 2`, () => {
  const far = rounds(midWeek(2972 + 20));
  assert.deepEqual(far.slice(0, 9).map(x => [x.season, x.n]), [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [2, 1]]);
  const s = seasonAt(midWeek(far[7].weeks[0]));
  assert.equal(s.live.n, 8); assert.equal(s.next, null); assert.equal(s.rounds.length, 8);
  assert.equal(seasonAt(midWeek(far[8].weeks[0])).rounds.length, 1);
});

ok('points: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1, then 1 for everyone who finished', () => {
  assert.deepEqual([1, 2, 3, 10, 11, 40].map(pointsOf), [25, 18, 15, 1, 1, 1]);
  assert.equal(pointsOf(0), 0);
  assert.ok(POINTS.every((p, i) => i === 0 || p < POINTS[i - 1]));
});

ok('a round\'s rows: each player\'s best over its weeks\' boards, fastest first', () => {
  const a = [{ jid: 'a', t: 100 }, { jid: 'b', t: 120 }], b = [{ jid: 'b', t: 90 }, { jid: 'c', t: 130 }, { jid: 'a', t: 105 }];
  assert.deepEqual(best([a, b]).map(r => [r.jid, r.t]), [['b', 90], ['a', 100], ['c', 130]]);
  assert.deepEqual(best([[], []]), []);
});

ok('the season\'s table: the sum of each round\'s points; level, whoever raced more rounds', () => {
  const t = standings([
    { n: 1, rows: [{ jid: 'a', n: 'Ana', t: 1 }, { jid: 'b', n: 'Beto', t: 2 }, { jid: 'c', n: 'Caro', t: 3 }] },
    { n: 2, rows: [{ jid: 'd', n: 'Dani', t: 1 }, { jid: 'b', n: 'Beto', t: 2 }, { jid: 'a', n: 'Ana', t: 3 }] },
  ]);
  assert.deepEqual(t.map(p => [p.n, p.pts]), [['Ana', 40], ['Beto', 36], ['Dani', 25], ['Caro', 15]]);
  assert.deepEqual(t[0].by, { 1: { place: 1, t: 1, pts: 25, of: 3 }, 2: { place: 3, t: 3, pts: 15, of: 3 } });
  // Level on 25: Beto raced two rounds (a third and a fifth), Ana one (a win): more rounds first
  const rows = n => Array.from({ length: n }, (_, i) => ({ jid: 'p' + i, n: 'P' + i, t: i + 1 }));
  const r2 = rows(5); r2[2] = { jid: 'b', n: 'Beto', t: 3 };
  const r3 = rows(5); r3[4] = { jid: 'b', n: 'Beto', t: 5 };
  const tie = standings([{ n: 1, rows: [{ jid: 'a', n: 'Ana', t: 1 }] }, { n: 2, rows: r2 }, { n: 3, rows: r3 }]);
  const ana = tie.find(p => p.jid === 'a'), beto = tie.find(p => p.jid === 'b');
  assert.equal(ana.pts, 25); assert.equal(beto.pts, 25);
  assert.ok(tie.indexOf(beto) < tie.indexOf(ana), 'level on points, whoever raced more rounds is ahead');
});

ok('a time\'s level: bronze, silver, gold, the ace, each only past the one before', () => {
  const m = { bronze: 120, silver: 105, gold: 97 };
  assert.deepEqual([130, 120, 110, 105, 97, 96, 95].map(t => levelOf(t, m, 95)), [0, 1, 1, 2, 3, 3, 4]);
  assert.equal(levelOf(90, m, null), 3, 'no ace yet: gold at most');
  assert.equal(levelOf(NaN, m, 95), 0);
});

ok('a week\'s board key, as rivals.js writes it', () => {
  assert.equal(boardKeyOf({ id: 'c07', length: 2138.2 }, 2971), 'c07d2971-2138');
});

{
const M = await import('./season.js'), RV = await import('./rivals.js');
ok('the ace is 3 % under gold from round 2 of season 1; round 1 keeps the old one (the owner, 2026-12-10)', () => {
  const { aceOf, OLD_ACE, ACE_SHARE } = M;
  assert.equal(ACE_SHARE, 0.97);
  assert.equal(aceOf({ bronze: 120000, silver: 105000, gold: 96900 }), 93993);
  assert.ok(Number.isNaN(aceOf(null)));
  assert.equal(OLD_ACE({ season: 1, n: 1 }), true);
  assert.equal(OLD_ACE({ season: 1, n: 2 }), false);
  assert.equal(OLD_ACE({ season: 2, n: 1 }), false);
});
}
