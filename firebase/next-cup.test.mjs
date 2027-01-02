// The finished cup keeps which cup its group plays next (D-654): torneos/<code>/next = { code, by, at }, written with the
// new cup, once, by a player of the finished one. Runs the real rules in tools/firebase/rules-sim.mjs.
import assert from 'node:assert/strict';
import { createDb } from '../tools/firebase/rules-sim.mjs';

const NOW = 1_800_000_000_000, DAY = 86400000, ts = { '.sv': 'timestamp' };
const OLD = 'ABCDE', NEW = 'FGHJK', ANA = 'aaaaaa', BETO = 'bbbbbb', HASH = 'a'.repeat(64);
const win = a => Object.fromEntries([1, 2, 3].map(d => [d, { a: a + (d - 1) * DAY, b: a + (d + 1) * DAY, h: a + d * DAY }]));
const meta = (admin, a, extra = {}) => ({ v: 1, name: 'Oficina', days: 3, start: '2027-01-10', tz: 'America/Santiago', admin, cal: 'aletazo,tango,stick', win: win(a), end: a + 4 * DAY, joinUntil: a + 2 * DAY, final: '0', createdAt: a - DAY, ...extra });
/** A cup of Ana's (the admin) and Beto's, over since yesterday unless `end` says otherwise. */
const fresh = ({ end = NOW - DAY, fin, next, out, other } = {}) => createDb(undefined, {
  torneos: {
    [OLD]: { meta: { ...meta(ANA, end - 4 * DAY), end }, players: { [ANA]: { name: 'Ana', at: 1 }, [BETO]: { name: 'Beto', at: 1, ...(out ? { out: true } : {}) } }, ...(fin ? { fin } : {}), ...(next ? { next } : {}) },
    ...(other ? { [other.code]: { meta: other.meta, players: { cccccc: { name: 'Caro', at: 1 } } } } : {}),
  },
  torneoSeats: { [OLD]: { [ANA]: { uana: 'h' }, [BETO]: { ubeto: 'h' } } },
});
const create = (code = NEW, { from = OLD, by = BETO, uid = 'ubeto', cup = true, at = ts, extra } = {}) => [{
  ...(cup ? {
    [`torneos/${code}/meta`]: { ...meta('dddddd', NOW + DAY), createdAt: ts },
    [`torneos/${code}/players/dddddd`]: { name: 'Beto', at: ts },
    [`torneoKeys/${code}/dddddd`]: HASH,
    [`torneoSeats/${code}/dddddd/${uid}`]: HASH,
  } : {}),
  [`torneos/${from}/next`]: { code, by, at, ...extra },
}, { uid, now: NOW }];
const can = (db, args) => db.update(...args);

{ const db = fresh(); assert.equal(can(db, create()), true, `any player of a finished cup sets up the next one (${db.why?.join(', ')})`); }
assert.equal(can(fresh(), create(NEW, { by: ANA, uid: 'uana' })), true, 'its admin too');
assert.equal(can(fresh({ end: NOW + DAY, fin: NOW - 1000 }), create()), true, 'and when the admin ended it early');
assert.equal(can(fresh({ end: NOW + DAY }), create()), false, 'not while the cup is on');
assert.equal(can(fresh(), create(NEW, { uid: 'uzoe' })), false, 'nobody who was not in it');
assert.equal(can(fresh(), create(NEW, { by: ANA })), false, 'nor in another player\'s name');
assert.equal(can(fresh({ out: true }), create()), false, 'nor a player the admin took out');
assert.equal(can(fresh(), create(NEW, { cup: false })), false, 'never a cup that does not exist');
const live = { code: 'LMNPQ', meta: meta('cccccc', NOW + DAY) };
assert.equal(can(fresh({ other: live }), create('LMNPQ', { cup: false })), false, 'nor somebody else\'s cup that already was');
assert.equal(can(fresh({ other: live, next: { code: 'LMNPQ', by: ANA, at: 1 } }), create()), false, 'one next cup at a time: the first one stands');
assert.equal(can(fresh({ next: { code: 'LMNPQ', by: ANA, at: 1 } }), create()), true, 'its next cup was deleted: another may follow');
assert.equal(can(fresh({ other: { code: 'LMNPQ', meta: meta('cccccc', NOW - 9 * DAY) }, next: { code: 'LMNPQ', by: ANA, at: 1 } }), create()), true, 'or is over');
assert.equal(can(fresh(), create(NEW, { extra: { x: 1 } })), false, 'nothing else is kept');
assert.equal(can(fresh(), create(NEW, { at: 5 })), false, 'the time is the server\'s');
assert.equal(fresh({ next: { code: NEW, by: ANA, at: 1 } }).update({ [`torneos/${OLD}/next`]: null }, { uid: 'uana', now: NOW }), false, 'nobody takes it back');
console.log('next-cup rules: ok');
