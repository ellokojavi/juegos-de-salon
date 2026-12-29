// Run: node public/assets/js/fresh-table.test.mjs
// A result's table shows the score just made from its first drawing: `tabla` and `tablaAmigos`, asked while `anotar`
// is still saving, already carry it (the owner, 2026-12-29: 8696 on top, the table under it still at 7772).
import assert from 'node:assert/strict';
import { crearAlmacenLocal } from './jugador-local.js';
import { crearJugador, LEER } from './jugador.js';
import { normalizar, semana, SIEMPRE } from './records.js';

const ls = new Map();
const storage = { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) };
const now = () => Date.UTC(2026, 11, 29, 17);
const local = crearAlmacenLocal({ storage, uid: 'uid1', now });
let gate = null, refuse = null;   // the saves wait here, or are refused
const almacen = { ...local, update: async c => { if (gate) await gate; if (refuse) throw refuse; return local.update(c); } };
const J = crearJugador({ almacen, storage, now, juegos: [] });
const me = await J.crear('Joseto', '1234');
const sem = semana(now());
const T = 'double-up_checkpoints2', game = { juego: 'double-up', variante: 'checkpoints2' };
const mine = async (p = SIEMPRE) => (await J.tabla(T, p)).yo;

// The very order of a result: the table is asked for, then the game is saved, and the save is slow
await J.anotar({ ...game, s: 7772, ms: 840443 });
let open; gate = new Promise(ok => { open = ok; });
const first = J.tabla(T, SIEMPRE);
const saving = J.anotar({ ...game, s: 8696, ms: 638000 });
assert.equal((await first).yo.s, 8696, 'the first drawing has the new score, before the save lands');
assert.equal((await local.get(`records/${T}/${SIEMPRE}/${me.jid}`)).s, 7772, 'the server still had the old one');
assert.equal((await J.tabla(T, SIEMPRE)).top.filter(f => f.jid === me.jid).length, 1, 'one row, not two');
assert.equal((await mine(sem)).s, 8696, 'the week too');
assert.equal((await J.tablaAmigos(T, SIEMPRE)).find(f => f.jid === me.jid).s, 8696, 'and among friends');
open(); gate = null;
const out = await saving;
assert.deepEqual([out.siempre.nuevo, out.siempre.antes.s], [true, 7772], 'the record is still told against the old one');
assert.equal((await local.get(`records/${T}/${SIEMPRE}/${me.jid}`)).s, 8696);

// A worse game changes nothing, and a 0 never enters
await J.anotar({ ...game, s: 100, ms: 1000 });
assert.equal((await mine()).s, 8696);
await J.anotar({ juego: 'zip', s: 0, ms: 1000 });
assert.equal((await J.tabla('zip', SIEMPRE)).yo, null);

// What the server refuses leaves the table; a network cut does not (it is tried again, then queued)
refuse = Object.assign(new Error('cut'), { code: 'red' });
await assert.rejects(J.anotar({ ...game, s: 9000, ms: 1000 }));
assert.equal((await mine()).s, 9000);
refuse = Object.assign(new Error('no'), { code: 'pin' });
await assert.rejects(J.anotar({ ...game, s: 9500, ms: 1000 }));
assert.equal((await mine()).s, 8696, 'refused: back to what the server has');
refuse = null;

// A full table: a score past the rows read shows among its neighbours, one inside them takes its place
const rows = Array.from({ length: LEER + 5 }, (_, i) => ({ jid: `p${String(i).padStart(7, '0')}`, n: `P${i}`, ...normalizar({ s: 5000 - i * 10, ms: 1000 }) })).sort((a, b) => a.k - b.k);
const full = { ...local, top: async () => rows.slice(0, LEER), get: async r => (r.startsWith('records/') ? null : local.get(r)), update: () => new Promise(() => {}), vecinos: async () => ({ arriba: [], abajo: [] }) };
const K = crearJugador({ almacen: full, storage, now, juegos: [] });
K.anotar({ juego: 'full', s: 10, ms: 1000 });
let v = await K.tabla('full', SIEMPRE);
assert.deepEqual([v.fuera, v.yo.s], [true, 10]);
K.anotar({ juego: 'full', s: 4995, ms: 1000 });
v = await K.tabla('full', SIEMPRE);
assert.deepEqual([v.fuera, v.yo.s, v.yo.puesto], [false, 4995, 2]);
console.log('fresh-table: ok');
