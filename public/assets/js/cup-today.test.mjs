// La Copa's ▶ Jugar hoy on the home page (flag copa-hoy): which cup and day it opens, from what La Copa kept
import assert from 'node:assert/strict';
import { nuevaMeta, porJugar, recorteLista } from '../../cup/engine.js';
import { pendingCup, cupLabel, nextCupDay, untilText, finalPlayed, activeCups, calendarIds, cupPlace } from './cup-today.js';
import { calendario } from '../../cup/engine.js';

const H = 60 * 60 * 1000;
const meta = nuevaMeta({ nombre: 'Copa', dias: 7, inicio: '2026-09-28', tz: 'America/Santiago', admin: 'aaaaaa', creada: 0 });
const dia = k => meta.win[1].a + k * 24 * H + 12 * H;
const players = { aaaaaa: { name: 'Ana', at: 1 }, bbbbbb: { name: 'Beto', at: 2 } };
const L = { meta, players, results: { 1: { aaaaaa: { s: 5, ms: 1 } } } };

// What La Copa keeps (engine `porJugar`)
assert.deepEqual(porJugar(L, 'aaaaaa', dia(0)).map(x => x[0]), [2, 3, 4, 5, 6, 7], 'day 1 played: the rest');
assert.deepEqual(porJugar(L, 'bbbbbb', dia(0))[0], [1, meta.win[1].a, meta.win[1].b], 'each with when it opens and closes');
assert.deepEqual(porJugar(L, 'zzzzzz', dia(0)), [], 'not in the cup');
assert.deepEqual(porJugar({ ...L, players: { ...players, bbbbbb: { ...players.bbbbbb, out: 1 } } }, 'bbbbbb', dia(0)), [], 'taken out');
assert.deepEqual(porJugar(L, 'bbbbbb', meta.end), [], 'over');
assert.ok(porJugar({ ...L, fin: dia(1) }, 'bbbbbb', dia(0)).every(([, , b]) => b <= dia(1)), 'an early close cuts the days');

// What the home page reads
const store = (pid, cups = [{ code: 'K7Q2X' }]) => {
  const m = { 'juegos-de-salon:copa:mias': JSON.stringify(cups), 'juegos-de-salon:copa:hoy:K7Q2X': JSON.stringify(porJugar(L, pid, dia(0))) };
  return { getItem: k => m[k] ?? null };
};
assert.deepEqual(pendingCup(store('bbbbbb'), dia(0)), { code: 'K7Q2X', dia: 1 }, 'day 1 not played: play it');
assert.equal(pendingCup(store('aaaaaa'), dia(0)), null, 'played today: nothing on the card');
assert.deepEqual(pendingCup(store('aaaaaa'), dia(1)), { code: 'K7Q2X', dia: 2 }, 'the next day, once it opens');
assert.deepEqual(pendingCup(store('bbbbbb'), dia(1)), { code: 'K7Q2X', dia: 1 }, 'yesterday in its grace day goes first');
assert.equal(pendingCup(store('bbbbbb'), meta.win[1].a - H), null, 'before the cup starts');
assert.equal(pendingCup(store('bbbbbb', []), dia(0)), null, 'no cups');
assert.equal(pendingCup({ getItem: () => '{bad' }, dia(0)), null, 'a broken storage');
assert.equal(pendingCup(null, dia(0)), null, 'no storage');
assert.deepEqual(nextCupDay(store('aaaaaa'), dia(0)), { code: 'K7Q2X', dia: 2, at: meta.win[2].a }, 'played today: day 2 is next');
assert.equal(nextCupDay(store('bbbbbb', []), dia(0)), null, 'no cups: no countdown');
assert.equal(untilText(5 * H + 12 * 60000), '5h');
assert.equal(untilText(27 * H), '1d 3h');
assert.equal(untilText(71 * H), '2d 23h');
assert.equal(untilText(80 * H), '3d', 'three days or more: only the days');
assert.equal(untilText(30000), '1m');
assert.equal(untilText(5 * H + 40 * 60000), '5h');
assert.equal(untilText(25 * 60000), '25m');
assert.equal(untilText(45 * 60000), '45m');
// The final played: nothing to come, the cup still open
const fin = meta.win[7].a + H;
const todo = { meta, players: { aaaaaa: players.aaaaaa }, results: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(d => [d, { aaaaaa: 1 }])) };
const lista = (x, cups = [{ code: 'K7Q2X' }]) => { const m = { 'juegos-de-salon:copa:mias': JSON.stringify(cups), 'juegos-de-salon:copa:lista:K7Q2X': JSON.stringify(x) }; return { getItem: k => m[k] ?? null }; };
assert.deepEqual(finalPlayed(lista(todo), fin), { code: 'K7Q2X', at: meta.end }, 'final played: closes at the end');
assert.equal(finalPlayed(lista({ ...todo, results: { 1: { aaaaaa: 1 } } }), fin), null, 'final not played: nothing');
assert.equal(finalPlayed(lista(todo), meta.end), null, 'closed: nothing');
assert.equal(finalPlayed(lista(todo), meta.win[6].a + H), null, 'not the last day yet');
assert.equal(finalPlayed(lista(todo, []), fin), null, 'no cups');
// A cup of the Rankings player joined on another phone: kept here, not in "Tus copas" (D-220)
const full = m => ({ getItem: k => m[k] ?? null, get length() { return Object.keys(m).length; }, key: i => Object.keys(m)[i] ?? null });
const otra = full({ 'juegos-de-salon:copa:mias': '[]', 'juegos-de-salon:copa:hoy:MENYF': JSON.stringify(porJugar(L, 'aaaaaa', dia(0))) });
assert.deepEqual(nextCupDay(otra, dia(0)), { code: 'MENYF', dia: 2, at: meta.win[2].a }, "a Rankings player's cup counts too");
assert.deepEqual(pendingCup(otra, dia(1)), { code: 'MENYF', dia: 2 }, "and its day to play");
console.log('cup-today: ok');

// Two cups: the day that closes first is the one to play, and the card names its cup
{
  const other = nuevaMeta({ nombre: 'Oficina', dias: 7, inicio: '2026-09-27', tz: 'America/Santiago', admin: 'aaaaaa', creada: 0 });
  const L2 = { meta: other, players, results: { 1: { bbbbbb: 1 } } };
  const both = (pid, at, codes = ['K7Q2X', 'MENYF']) => full({
    'juegos-de-salon:copa:mias': JSON.stringify(codes.map(code => ({ code, copa: 'Copa' }))),
    ...(codes.includes('K7Q2X') ? { 'juegos-de-salon:copa:hoy:K7Q2X': JSON.stringify(porJugar(L, pid, at)) } : {}),
    'juegos-de-salon:copa:hoy:MENYF': JSON.stringify(porJugar(L2, pid, at)), 'juegos-de-salon:copa:lista:MENYF': JSON.stringify({ meta: other }),
  });
  const at = other.win[2].a + 12 * H;
  const late = dia(1); // day 1 of K7Q2X (grace) and day 2 of MENYF
  const closes = { K7Q2X: porJugar(L, 'bbbbbb', late), MENYF: porJugar(L2, 'bbbbbb', late) };
  const first = Object.entries(closes).flatMap(([code, ds]) => ds.filter(([, a, b]) => late >= a && late < b).map(([d, , b]) => ({ code, d, b }))).sort((x, y) => x.b - y.b)[0];
  for (const order of [['K7Q2X', 'MENYF'], ['MENYF', 'K7Q2X']]) {
    const p = pendingCup(both('bbbbbb', late, order), late);
    assert.equal(closes[p.code].find(([d]) => d === p.dia)[2], first.b, 'whatever the list order, the day that closes first');
  }
  assert.equal(cupLabel('MENYF', both('bbbbbb', at), at), 'Oficina', 'two active: its name');
  assert.equal(cupLabel('K7Q2X', both('bbbbbb', at), at), 'Copa', 'without the kept copy, the name in «Tus copas»');
  assert.equal(cupLabel('MENYF', both('bbbbbb', at, ['MENYF']), at), '', 'one cup: no name');
  assert.equal(cupLabel('MENYF', both('bbbbbb', at), meta.end + H), '', 'the other one is over: no name');
}

// A day the kept copy of the cup shows played is not offered, even if the days to play are older
{
  const m = {
    'juegos-de-salon:copa:mias': JSON.stringify([{ code: 'K7Q2X' }]),
    'juegos-de-salon:copa:hoy:K7Q2X': JSON.stringify(porJugar(L, 'bbbbbb', dia(0))),
    'juegos-de-salon:copa:sesion:K7Q2X': JSON.stringify({ pid: 'bbbbbb' }),
    'juegos-de-salon:copa:lista:K7Q2X': JSON.stringify({ results: { 1: { bbbbbb: 1 } } }),
  };
  assert.equal(pendingCup({ getItem: k => m[k] ?? null }, dia(0)), null, 'played per the kept copy: no ▶ Jugar hoy');
}

// Flag copa-contexto: what the card says of each cup, from the copy La Copa keeps with the place
{
  const L2 = { meta, players, results: { 1: { aaaaaa: { s: 5, ms: 1 }, bbbbbb: { s: 3, ms: 1 } } } };
  const r = recorteLista(L2, 'bbbbbb', dia(1));
  assert.deepEqual(r.place, { at: 2, of: 2, leader: 'Ana', gap: r.place.gap }, 'second of two, behind Ana');
  assert.ok(r.place.gap > 0, 'by some points');
  assert.equal(r.games.length, 7, "each day's game");
  assert.equal(recorteLista(L2, 'bbbbbb').place, undefined, 'without now, as before');
  const kept = (pid, at) => {
    const m = {
      'juegos-de-salon:copa:mias': JSON.stringify([{ code: 'K7Q2X' }]),
      'juegos-de-salon:copa:sesion:K7Q2X': JSON.stringify({ pid }),
      'juegos-de-salon:copa:hoy:K7Q2X': JSON.stringify(porJugar(L2, pid, at)),
      'juegos-de-salon:copa:lista:K7Q2X': JSON.stringify(recorteLista(L2, pid, at)),
    };
    return { getItem: k => m[k] ?? null };
  };
  const [c] = activeCups(kept('bbbbbb', dia(1)), dia(1));
  assert.equal(c.code, 'K7Q2X');
  assert.equal(c.day, 2, 'day 2 open');
  assert.ok(c.open, 'to play');
  assert.deepEqual(c.played, [1]);
  assert.equal(c.final, false);
  assert.equal(c.place.at, 2);
  assert.equal(activeCups(kept('bbbbbb', dia(1)), meta.end + 1).length, 0, 'over: no cup');
  assert.equal(activeCups({ getItem: () => null }, dia(1)).length, 0, 'no cups: nothing');
  const [f] = activeCups(kept('bbbbbb', dia(6)), dia(6));
  assert.ok(f.final && f.day === 7, 'the last day is the final');
}

// A copy kept before `games` was saved: the ids come from the calendar, read as La Copa reads it
for (const cal of ['linea,numero,agentes,reinas,letras,anio,final', 'solitario,dudo:x,a+b+c,final', '']) {
  assert.deepEqual(calendarIds(cal), cal ? calendario({ cal }) : [], `calendar ${cal || '(none)'}`);
}

// Flag cup-card-place: the player's place beside the time left, from the copy La Copa keeps
{
  const kept = L => ({ getItem: k => (k === 'juegos-de-salon:copa:lista:K7Q2X' ? JSON.stringify(L) : null) });
  const two = { meta, players, results: { 1: { aaaaaa: { s: 5, ms: 1 }, bbbbbb: { s: 3, ms: 1 } } } };
  assert.deepEqual(cupPlace('K7Q2X', kept(recorteLista(two, 'bbbbbb', dia(0)))), { at: 2, of: 2 }, 'second of two');
  assert.equal(cupPlace('K7Q2X', kept(recorteLista({ ...two, results: {} }, 'bbbbbb', dia(0)))), null, 'nobody played: a shared 1st with 0 points is no place');
  assert.equal(cupPlace('K7Q2X', kept(recorteLista({ ...two, players: { aaaaaa: players.aaaaaa } }, 'aaaaaa', dia(0)))), null, 'alone in the cup');
  assert.equal(cupPlace('K7Q2X', kept({ meta, results: two.results })), null, 'a copy kept before the place was');
  assert.equal(cupPlace('K7Q2X', { getItem: () => '{bad' }), null, 'a broken storage');
  assert.equal(cupPlace('K7Q2X', null), null, 'no storage');
}

// Flag copa-jugar: the gold «🏆 Jugar» has its word in every language, one short line
{
  const { COMMON } = await import('./i18n.js');
  for (const l of ['es', 'en', 'pt']) assert.ok(COMMON[l].cupToday.enter && COMMON[l].cupToday.enter.length <= 8, `copa-jugar's word in ${l}`);
}
