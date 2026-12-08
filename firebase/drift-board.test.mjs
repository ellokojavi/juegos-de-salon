// Drift's board (lab, public/drift/board.js): `driftTimes/<circuit>/<jid>` and `driftGhosts/<circuit>/<jid>`
// are written together by a phone seated as the player, only lower than the time kept, the name the
// player's own; anyone reads a circuit's times and one player's run. The test store (jugador-local.js)
// refuses the same, and board.js reads and writes through it. Runs the real rules in tools/firebase/rules-sim.mjs.
import assert from 'node:assert/strict';
import { createDb, loadRules } from '../tools/firebase/rules-sim.mjs';
import { crearAlmacenLocal } from '../public/assets/js/jugador-local.js';
import { crearJugador } from '../public/assets/js/jugador.js';

const T0 = 1_800_000_000_000;
const jid = 'abcd1234', k = 'c01-1043', G = 'x'.repeat(400);
const row = (t, extra = {}) => ({ [`driftTimes/${k}/${jid}`]: { t, n: 'Ana', at: T0, ...extra }, [`driftGhosts/${k}/${jid}`]: { t, g: G } });
{
  const db = createDb(undefined, { jugadores: { [jid]: { n: 'Ana', at: T0 } }, jugadorSeats: { [jid]: { u1: 'x'.repeat(64) } } });
  const w = (ch, uid = 'u1') => db.update(ch, { uid, now: T0 });
  assert.equal(w(row(48000, { co: 'CL' })), true, 'the seated phone keeps its time and run');
  assert.equal(w(row(47000)), true, 'a better one replaces it');
  assert.equal(w(row(47500)), false, 'never a worse one');
  assert.equal(w(row(47000)), false, 'nor the same');
  assert.equal(w(row(46000), 'u2'), false, 'another phone may not');
  assert.equal(w(row(46000), null), false, 'nor someone without a session');
  assert.equal(w({ [`driftTimes/${k}/${jid}`]: { t: 46000, n: 'Ana', at: T0 } }), false, 'the time alone, without its run');
  assert.equal(w({ [`driftGhosts/${k}/${jid}`]: { t: 46000, g: G } }), false, 'the run alone, without its time');
  assert.equal(w({ ...row(46000), [`driftGhosts/${k}/${jid}`]: { t: 45000, g: G } }), false, 'the run of another time');
  assert.equal(w(row(46000, { n: 'Bea' })), false, 'another name');
  assert.equal(w(row(46000, { co: 'chile' })), false, 'a country is two letters');
  assert.equal(w(row(46000, { x: 1 })), false, 'nothing else');
  // The car it was driven in: its colour, its design and its number (the ranking shows it, 2026-12-07)
  assert.equal(w(row(46000, { c: 'Pink' })), false, 'a colour is an id');
  assert.equal(w(row(46000, { p: 'x'.repeat(13) })), false, 'a design is a short id');
  assert.equal(w(row(46000, { num: 100 })), false, 'a number is 1 to 99');
  assert.equal(w(row(46000, { num: 7.5 })), false, 'a whole number');
  assert.equal(w(row(46000.5)), false, 'whole ms');
  assert.equal(w(row(9000)), false, 'no race is that short');
  // A run's size goes with its time, half a character a ms (they measure up to 0.33): a fixed 60,000
  // refused every race past about 185 s, and a beginner's time never reached the board (2026-12-07)
  assert.equal(w({ ...row(46000), [`driftGhosts/${k}/${jid}`]: { t: 46000, g: 'x'.repeat(25001) } }), false, 'a run of a sane size for its time');
  assert.equal(w({ ...row(46000), [`driftTimes/${k}/${jid}`]: { t: 46000, n: 'Ana', at: T0 - 120000 } }), false, 'written now');
  assert.equal(db.update(Object.fromEntries(Object.entries(row(46000)).map(([p, v]) => [p.replace(k, 'C01_x'), v])), { uid: 'u1', now: T0 }), false, 'a circuit key is its id and length');
  assert.equal(w({ [`driftTimes/${k}/${jid}`]: null, [`driftGhosts/${k}/${jid}`]: null }), false, 'not deleted');
  assert.equal(w(row(46900, { c: 'pink', p: 'flames', num: 7 })), true, 'with the car it was driven in');
  assert.deepEqual([46900, 'pink', 'flames', 7], ['t', 'c', 'p', 'num'].map(f => db.get(`driftTimes/${k}/${jid}/${f}`)));
}
{
  // A beginner's slow race goes up with its run (202 s, about 66,000 characters: refused before)
  const db = createDb(undefined, { jugadores: { [jid]: { n: 'Ana', at: T0 } }, jugadorSeats: { [jid]: { u1: 'x'.repeat(64) } } });
  const slow = { [`driftTimes/${k}/${jid}`]: { t: 202000, n: 'Ana', at: T0 }, [`driftGhosts/${k}/${jid}`]: { t: 202000, g: 'x'.repeat(66000) } };
  assert.equal(db.update(slow, { uid: 'u1', now: T0 }), true, 'a slow race and its run');
}
{
  const r = loadRules();
  assert.equal(r.driftTimes.$k['.read'], '$k.matches(/^[a-z0-9]{1,12}-[0-9]{2,5}$/)', 'anyone reads a circuit\'s times');
  assert.deepEqual(r.driftTimes.$k['.indexOn'], ['t'], 'by time');
  assert.equal(r.driftGhosts.$k['.read'], undefined, 'the runs are not listed…');
  assert.equal(r.driftGhosts.$k.$jid['.read'], '$k.matches(/^[a-z0-9]{1,12}-[0-9]{2,5}$/)', '…but read one by one');
}
{
  // The test store refuses what the rules refuse, and board.js goes through it
  const mem = new Map();
  const storage = { getItem: x => (mem.has(x) ? mem.get(x) : null), setItem: (x, v) => mem.set(x, String(v)), removeItem: x => mem.delete(x) };
  let t = T0;
  const now = () => t;
  const almacen = crearAlmacenLocal({ storage, now });
  const J = crearJugador({ almacen, storage, now, esperar: async ms => { t += ms; } });
  const yo = await J.crear('Ana', '1234');
  const kk = `driftTimes/${k}/${yo.jid}`, gk = `driftGhosts/${k}/${yo.jid}`;
  await almacen.update({ [kk]: { t: 48000, n: 'Ana', at: t }, [gk]: { t: 48000, g: G } });
  await assert.rejects(almacen.update({ [kk]: { t: 49000, n: 'Ana', at: t }, [gk]: { t: 49000, g: G } }), /permiso/, 'never worse');
  await assert.rejects(almacen.update({ [kk]: { t: 47000, n: 'Ana', at: t } }), /permiso/, 'never alone');
  await assert.rejects(almacen.update({ [kk]: { t: 47000, n: 'Bea', at: t }, [gk]: { t: 47000, g: G } }), /permiso/, 'never another name');
  await assert.rejects(almacen.update({ [kk]: { t: 47000, n: 'Ana', at: t, num: 100 }, [gk]: { t: 47000, g: G } }), /permiso/, 'never a number over 99');
  await assert.rejects(almacen.update({ [kk]: { t: 47000, n: 'Ana', at: t }, [gk]: { t: 47000, g: 'x'.repeat(25501) } }), /permiso/, 'never a run too big for its time');
  // The rows just under a time, the nearest last
  const DB = 'juegos-de-salon:prueba:records-db', d = JSON.parse(mem.get(DB));
  for (const [j, tt] of [['aaaa0001', 40000], ['aaaa0002', 44000], ['aaaa0003', 46000], ['aaaa0004', 52000]]) d.driftTimes[k][j] = { t: tt, n: j, at: t };
  mem.set(DB, JSON.stringify(d));
  assert.deepEqual((await almacen.debajo(`driftTimes/${k}`, 't', 48000, 2)).map(r => r.id), ['aaaa0002', 'aaaa0003']);
  assert.deepEqual((await almacen.debajo(`driftTimes/${k}`, 't', null, 2)).map(r => r.id), [yo.jid, 'aaaa0004'], 'with no time: the slowest');
  await almacen.update({ [kk]: { t: 47900, n: 'Ana', at: t, c: 'blue', p: 'checker', num: 9 }, [gk]: { t: 47900, g: G } });
  assert.deepEqual(await almacen.get(kk), { t: 47900, n: 'Ana', at: t, c: 'blue', p: 'checker', num: 9 }, 'with the car it was driven in');
}
console.log('✓ drift board: rules and test store');

// The car a run is kept with on the board (board.js carOf): only an id and a number from 1 to 99
{
  const { carOf } = await import('../public/drift/board.js');
  assert.deepEqual(carOf({ colour: 'pink', pattern: 'flames', number: 7 }), { c: 'pink', p: 'flames', num: 7 });
  assert.deepEqual(carOf({ colour: 'pink' }), { c: 'pink' }, 'a run kept before the number: its colour alone');
  assert.deepEqual(carOf({ colour: '<b>', pattern: 'x'.repeat(13), number: 0 }), {}, 'nothing odd');
  assert.deepEqual(carOf(null), {});
  console.log('✓ drift board: the car kept with the time');
}
