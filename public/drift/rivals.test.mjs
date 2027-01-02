/**
 * Drift: the three rivals (rivals.js): who is picked from the board and the virtual drivers, and which
 * real runs are believed.
 *   node public/drift/rivals.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { TRACKS, ROTATION, WEEKS, weekOf, courseName } from './tracks.js';
import { LOCALES } from './rules.js';
const RULES_ES = LOCALES.es.ui, RULES_EN = LOCALES.en.ui;
import { SPREAD, EASY, BEYOND, SPREAD_BEYOND, ladder, floorOf, realistic, choose, encode, decode, boardKey, everKey, thisWeek, rivalsWords, RIVALS, LADDER, FLOOR, ERA, TOP_SPEED, SPAN, STEP } from './rivals.js';
import { pacerGhost, raceOf, ACE } from './pacer.js';
import { hastened, SAMPLE_MS } from './ghost.js';

let n = 0;
const ok = async (name, fn) => { await fn(); n++; console.log('✓', name); };

// A board of nine players, 40 to 56 s, and a ladder of virtual drivers every second from 38 to 70 s
const rows = Array.from({ length: 9 }, (_, i) => ({ jid: `p000000${i + 1}`, n: `P${i + 1}`, co: 'CL', t: 40000 + i * 2000 }));
const virtual = Array.from({ length: 33 }, (_, i) => ({ q: i, ghost: { time: 70000 - i * 1000 } }));
const who = list => list.map(r => r.kind === 'real' ? r.n : `v${r.t / 1000}`);

await ok('sixth on the board: the fifth, the fourth and the third (the owner’s example), fastest first', () => {
  assert.deepEqual(who(choose({ rows, me: { jid: rows[5].jid, t: rows[5].t }, virtual })), ['P3', 'P4', 'P5']);
  // A time not on the board yet (no profile): the same, from where it would be
  assert.deepEqual(who(choose({ rows, me: { t: 49000 }, virtual })), ['P3', 'P4', 'P5']);
});

await ok('second: the first and virtual drivers just above the player; first: virtual drivers only', () => {
  // (one virtual driver 5 % behind the player, to leave behind; the other 3.5 % or more from the first)
  assert.deepEqual(who(choose({ rows, me: { jid: rows[1].jid, t: rows[1].t }, virtual })), ['v38', 'P1', 'v44']);
  const first = choose({ rows, me: { jid: rows[0].jid, t: rows[0].t }, virtual });
  assert.ok(first.every(r => r.kind === 'virtual'), JSON.stringify(first));
  assert.deepEqual(who(first), ['v38', 'v39', 'v42'], 'the two virtual times under 40 s here, and one behind');
});

await ok('nobody faster, real or virtual: three virtual rivals beyond the ladder, all faster, at random, apart', () => {
  // (the owner, 2026-12-02: «agrega 3 IAs realistas con tiempos aleatorios, que corran mejor que yo»)
  for (const r of [0, 0.5, 0.999]) {
    const out = choose({ rows, me: { jid: 'zzzzzzzz', t: 30000 }, virtual, rnd: () => r });
    assert.equal(out.length, RIVALS);
    assert.ok(out.every(o => o.kind === 'virtual' && o.beyond && o.q === 32 && o.t < 30000 * (1 - BEYOND[0]) + 1 && o.t > 30000 * 0.94), JSON.stringify(out));
    for (let i = 1; i < out.length; i++) assert.ok(out[i].t - out[i - 1].t >= SPREAD_BEYOND[0] * out[i].t - 1, JSON.stringify(out));
  }
  const a = choose({ rows, me: { t: 30000 }, virtual, rnd: () => 0.1 }), b = choose({ rows, me: { t: 30000 }, virtual, rnd: () => 0.9 });
  assert.notDeepEqual(a.map(o => o.t), b.map(o => o.t), 'random times');
  // No ladder at all (it did not finish): nobody, the run races the record
  assert.deepEqual(choose({ rows: [], me: { t: 30000 }, virtual: [] }), []);
});

await ok('a hastened race: the same line, every sample sooner, finishing at the time asked', () => {
  const s = []; for (let i = 0; i <= 100; i++) s.push(i, 0, 0, 0, i);
  const h = hastened({ time: 10000, clock: 10000, s, gates: [5000, 10000] }, 9000);
  assert.deepEqual([h.time, h.clock, h.gates, h.s.length / 5], [9000, 9000, [4500, 9000], 91]);
  assert.ok(Math.abs(h.s[90 * 5] - 100) < 0.5 && Math.abs(h.s[45 * 5] - 50) < 0.1, 'it gets as far, sooner');
});

await ok('no time yet: the three slowest on the board; an empty board: the slowest virtual drivers', () => {
  assert.deepEqual(who(choose({ rows, me: {}, virtual })), ['P7', 'P8', 'P9']);
  // (each 3.5 % of the race from the others: on a ladder a second apart, every third one)
  assert.deepEqual(who(choose({ rows: [], me: {}, virtual })), ['v64', 'v67', 'v70']);
  assert.equal(choose({ rows, me: {}, virtual }).length, RIVALS);
});

await ok('the virtual rivals finish apart from each other, and one is behind the player, to leave behind', () => {
  // A ladder as dense as the real one near a player's level: a step of 0.3 s
  const dense = Array.from({ length: 60 }, (_, i) => ({ q: i, ghost: { time: 80000 - i * 300 } }));
  const picked = choose({ rows: [], me: { t: 71000 }, virtual: dense }).map(r => r.t);
  assert.equal(picked.length, RIVALS);
  const [fast, near, easy] = picked;
  assert.ok(easy > 71000 * (1 + EASY) - 300 && easy < 71000 * (1 + EASY) + 300, `one about 5 % behind: ${picked}`);
  assert.ok(near < 71000 && near > 71000 - 500, 'the nearest is just above the player');
  assert.ok(near - fast >= SPREAD * fast && near - fast < 3500, `${picked}`);
  // Nobody slower within reach (the player is behind the whole ladder): three above, apart
  const last = choose({ rows: [], me: { t: 95000 }, virtual: dense }).map(r => r.t);
  assert.ok(last.length === RIVALS && last.every(t => t < 95000));
  for (let i = 1; i < last.length; i++) assert.ok(last[i] - last[i - 1] >= SPREAD * last[i - 1], `${last}`);
  // Nobody ahead, real or virtual: three beyond the ladder, none behind
  assert.ok(choose({ rows: [], me: { t: 60000 }, virtual: dense }).every(r => r.beyond && r.t < 60000));
  // Three real players above: the board's own, no virtual driver at all
  assert.ok(choose({ rows, me: { t: 49000 }, virtual: dense }).every(r => r.kind === 'real'));
});

await ok('a virtual driver a hair from a real rival is skipped for the next', () => {
  const near = [...virtual, { q: 99, ghost: { time: 42100 } }];
  assert.deepEqual(who(choose({ rows: rows.slice(0, 2), me: { t: 43000 }, virtual: near })), ['P1', 'P2', 'v45']);
  // (and above the player: 42.1 s is a hair from P2, 41 s is not)
  assert.deepEqual(who(choose({ rows: rows.slice(1, 2), me: { t: 43000 }, virtual: near })), ['v40', 'P2', 'v45']);
});

const track = E.buildTrack(TRACKS[ROTATION[0]]);
const L = await ladder(track);
const floor = floorOf(L);

await ok('the ladder: every virtual driver a real race of the circuit, slowest first, none faster than the ace', () => {
  assert.ok(L.length >= LADDER.length - 2, `${L.length} of ${LADDER.length} finished`);
  assert.ok(L.every((v, i) => !i || v.ghost.time <= L[i - 1].ghost.time));
  const ace = raceOf(track, ACE, { seed: `rival:3:${track.id}` });
  // (each a single race on its own seed: on laps of 40 s those near the top land either side of the ace,
  // by up to 2.5 % since the hairpins, 2026-12-01, where a braking point a metre late is worth tenths;
  // what a real run is held to is FLOOR × the ladder's own fastest, `floorOf`)
  assert.ok(L.every(v => v.ghost.time >= ace.time * 0.97), 'none faster than the ace');
  assert.ok(L.every(v => realistic(v.ghost, track, floor)), 'each one believed');
  // From about the novice's time to the ace's, with no step over 12 % between two (a rival is near)
  const novice = pacerGhost(track, { level: 'novice' }).time;
  assert.ok(Math.abs(L[0].ghost.time - novice) < novice * 0.08, `${L[0].ghost.time} ${novice}`);
  for (let i = 1; i < L.length; i++) assert.ok(L[i - 1].ghost.time / L[i].ghost.time < 1.12, `${L[i - 1].ghost.time} → ${L[i].ghost.time}`);
  assert.equal(floor, Math.round(L.at(-1).ghost.time * FLOOR));
});

await ok('a real run is believed only if it could have been driven', () => {
  const real = pacerGhost(track, { level: 'expert' });
  const kept = decode(encode({ ...real, name: 'Ana' }));
  assert.equal(kept.name, undefined, 'the board keeps no name in the run');
  assert.ok(realistic(kept, track, floor));
  const bad = (change, why) => assert.equal(realistic({ ...kept, ...change(structuredClone(kept)) }, track, floor), false, why);
  bad(g => ({ time: g.time - 5000 }), 'a time that is not its clock less its clocks');
  bad(g => ({ time: Math.round(floor * 0.9), clock: Math.round(floor * 0.9) }), 'faster than the ace could');
  bad(g => { g.s[50] += 30; return { s: g.s }; }, 'a jump no car makes in 0.1 s');
  bad(g => ({ s: g.s.slice(0, g.s.length / 2) }), 'half a race');
  bad(g => ({ b: [1000, 99000], time: g.clock - 99000 }), 'more clocks than the road holds');
  bad(() => ({ len: 99 }), 'another circuit');
  bad(() => ({ track: 'c02' }), 'another circuit’s id');
  assert.equal(realistic(null, track, floor), false);
});

await ok('a course’s key on the board is its id, the era, the week and its length: each week a board of its own', () => {
  const now = Date.UTC(2026, 11, 2, 18), week = weekOf(now), next = now + 7 * 864e5;
  assert.equal(boardKey(track, now), `${track.id}${ERA}${week}-${Math.round(track.length)}`);
  assert.notEqual(boardKey(track, now), boardKey(track, next), 'next week, another board');
  assert.equal(boardKey(track, now), boardKey(track, now + 864e5), 'the same week, the same board');
  // The board of all time: the same course, no week, a key the rules take
  assert.equal(everKey(track), `${track.id}${ERA}-${Math.round(track.length)}`);
  assert.match(everKey(track), /^[a-z0-9]{1,12}-[0-9]{2,5}$/);
  assert.notEqual(everKey(track), boardKey(track, now));
  // (the longest id, a week of 4 digits until 2161: the rules' key)
  for (const id of [...WEEKS, 'mercer']) assert.match(boardKey(E.buildTrack(TRACKS[id]), Date.UTC(2161, 0, 1)), /^[a-z0-9]{1,12}-[0-9]{2,5}$/, id);
  // (only a run of this week goes on the week's board)
  assert.ok(thisWeek({ wk: week }, now) && !thisWeek({ wk: week - 15 }, now) && !thisWeek({}, now) && !thisWeek(null, now));
});

await ok('every course of the weeks has a name for the cover', () => {
  for (const id of [...WEEKS, 'mercer']) assert.ok(courseName(id).length >= 4, id);
  assert.equal(courseName('mercer'), 'Isla Mercenario');
  assert.equal(new Set(WEEKS.map(courseName)).size, WEEKS.length, 'no two alike');
});

await ok('who the rivals are, in words: the players by name, the computers counted', () => {
  const p = n => ({ kind: 'real', n }), s = n => ({ kind: 'stand', n }), v = { kind: 'virtual' };
  const es = list => rivalsWords(list, RULES_ES.rivalsBots, 'es');
  assert.equal(es([p('Daddy'), p('Juanjo'), v]), 'Daddy, Juanjo y un computador');
  assert.equal(es([p('Daddy'), v, v]), 'Daddy y dos computadores con niveles distintos');
  assert.equal(es([v, v, v]), 'tres computadores con niveles distintos');
  assert.equal(es([p('Luis'), s('Pedro'), s('Jiri')]), 'Luis, Pedro y Jiri');
  assert.equal(rivalsWords([p('Daddy'), v, v], RULES_EN.rivalsBots, 'en'), 'Daddy and two computers at different levels');
  assert.ok(!/🤖/.test(es([v, v, v])) && !/ [,.]/.test(es([p('A'), v, v])), 'no robot, no space before a comma');
});

console.log(`\n${n} tests, all green`);

await ok('beside the own record (easy: false): two rivals, never one slower than the player', () => {
  // (the owner, 2026-12-04: «de no haber 2 jugadores mejores, 2 fantasmas que le representen algún tipo de desafío»)
  const second = choose({ rows, me: { jid: rows[1].jid, t: rows[1].t }, virtual, n: 2, easy: false });
  assert.equal(second.length, 2);
  assert.ok(second.every(r => r.t < rows[1].t), JSON.stringify(second));
  assert.deepEqual(who(choose({ rows, me: { jid: rows[5].jid, t: rows[5].t }, virtual, n: 2, easy: false })), ['P4', 'P5']);
});

// Honest runs: no stored one went past 64 m/s over half a second, but a late frame made a single gap read
// 81–86 m/s (Tomas and Sebastian, 2026-12-07): both kept; a car held at 75 m/s, or one jump across the map, dropped
assert.ok(TOP_SPEED >= 66 && TOP_SPEED <= 75 && SPAN * SAMPLE_MS === 500 && STEP >= 8.7, `${TOP_SPEED} ${STEP}`);
await ok('the speed check keeps a late frame and drops a car faster than it goes', () => {
  const real = decode(encode(pacerGhost(track, { level: 'expert' })));
  assert.ok(realistic(real, track, floor));
  const at = 300, s = real.s.slice(), dx = s[(at + 1) * 5] - s[at * 5], dy = s[(at + 1) * 5 + 1] - s[at * 5 + 1], d = Math.hypot(dx, dy) || 1;
  // A sample taken a frame late: this gap 8.6 m long, the next one shorter by as much
  s[at * 5 + 5] = Math.round((s[at * 5] + dx / d * 8.6) * 10) / 10; s[at * 5 + 6] = Math.round((s[at * 5 + 1] + dy / d * 8.6) * 10) / 10;
  assert.ok(realistic({ ...real, s }, track, floor), 'a late frame is an honest run');
  const fast = real.s.slice();
  for (let i = 0; i < real.s.length / 5; i++) { fast[i * 5] = i * 7.5; fast[i * 5 + 1] = 0; }
  assert.equal(realistic({ ...real, s: fast }, track, floor), false, '75 m/s held');
});
console.log('ok · TOP_SPEED leaves room for honest runs');

{
const M = await import('./season.js'), RV = await import('./rivals.js');
ok('the floor stays under the ace: a run that beats the ace is never thrown out (2026-12-10)', () => {
  const { floorOf, FLOOR } = RV;
  const v = [{ ghost: { time: 96000 } }, { ghost: { time: 98000 } }];
  assert.equal(floorOf(v), Math.round(96000 * FLOOR));
  assert.equal(floorOf(v, 93000), Math.round(93000 * FLOOR), 'an ace faster than the ladder lowers the floor');
  assert.equal(floorOf(v, 99000), Math.round(96000 * FLOOR), 'a slower ace does not raise it');
  assert.equal(floorOf([], 93000), 0);
});
}

// The leader (the owner, 2026-12-15): nobody above on the board, the medals faster than the record, the nearest
// three; past every medal, three drivers about the ace's time, a little faster and slower
ok('the leader races the medals faster than the record, then three near the ace', () => {
  const medals = [62000, 55000, 48000, 46560].map((t, level) => ({ level, t }));
  const lead = t => choose({ rows: rows.filter(r => r.t > t), me: { jid: 'me', t }, virtual, medals, n: 2, easy: false });
  const lv = list => list.map(r => r.kind === 'medal' ? ['bronce', 'plata', 'oro', 'as'][r.level] : `v${r.t / 1000}`);
  assert.deepEqual(lv(lead(58000)), ['as', 'oro', 'plata'], 'slower than silver: silver, gold and the ace');
  assert.deepEqual(lv(lead(65000)), ['oro', 'plata', 'bronce'], 'slower than bronze: the nearest three');
  assert.deepEqual(lv(lead(47000)), ['as'], 'only the ace is faster');
  const near = lead(46000);
  assert.ok(near.length === 3 && near.every(r => r.kind === 'virtual' && r.near && Math.abs(r.t - 46560) <= 46560 * 0.01), `past the ace: three near it (${near.map(r => r.t)})`);
  assert.ok(near.some(r => r.t < 46560) && near.some(r => r.t > 46560), 'a little faster and slower than the ace');
  for (const r of lead(58000)) assert.ok(virtual.some(v => v.q === r.q) && Math.abs(virtual.find(v => v.q === r.q).ghost.time - r.t) <= 500, 'each races the ladder driver nearest its time');
  // (a real player above: no medals, the board's rivals as before)
  assert.ok(choose({ rows, me: { jid: rows[3].jid, t: rows[3].t }, virtual, medals, n: 2, easy: false }).every(r => r.kind !== 'medal'));
  // (no time yet: not a leader)
  assert.ok(choose({ rows: [], me: {}, virtual, medals, n: 2, easy: false }).every(r => r.kind !== 'medal'));
});
