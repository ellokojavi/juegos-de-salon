// Drift's board (lab, public/labs/drift/board.js): `driftTimes/<circuit>/<jid>` and `driftGhosts/<circuit>/<jid>`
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
  assert.equal(w(row(46000.5)), false, 'whole ms');
  assert.equal(w(row(9000)), false, 'no race is that short');
  assert.equal(w({ ...row(46000), [`driftGhosts/${k}/${jid}`]: { t: 46000, g: 'x'.repeat(60001) } }), false, 'a run of a sane size');
  assert.equal(w({ ...row(46000), [`driftTimes/${k}/${jid}`]: { t: 46000, n: 'Ana', at: T0 - 120000 } }), false, 'written now');
  assert.equal(db.update(Object.fromEntries(Object.entries(row(46000)).map(([p, v]) => [p.replace(k, 'C01_x'), v])), { uid: 'u1', now: T0 }), false, 'a circuit key is its id and length');
  assert.equal(w({ [`driftTimes/${k}/${jid}`]: null, [`driftGhosts/${k}/${jid}`]: null }), false, 'not deleted');
  assert.equal(db.get(`driftTimes/${k}/${jid}/t`), 47000);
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
  // The rows just under a time, the nearest last
  const DB = 'juegos-de-salon:prueba:records-db', d = JSON.parse(mem.get(DB));
  for (const [j, tt] of [['aaaa0001', 40000], ['aaaa0002', 44000], ['aaaa0003', 46000], ['aaaa0004', 52000]]) d.driftTimes[k][j] = { t: tt, n: j, at: t };
  mem.set(DB, JSON.stringify(d));
  assert.deepEqual((await almacen.debajo(`driftTimes/${k}`, 't', 48000, 2)).map(r => r.id), ['aaaa0002', 'aaaa0003']);
  assert.deepEqual((await almacen.debajo(`driftTimes/${k}`, 't', null, 2)).map(r => r.id), [yo.jid, 'aaaa0004'], 'with no time: the slowest');
}
console.log('✓ drift board: rules and test store');
