// The weekly report's numbers (D-352): node tools/reports/weekly-data.test.mjs
import assert from 'node:assert/strict';
import { semanaCerrada, diaSemana, fechaDia, versionesDeLaSemana, semana, nombreJuego, mensajeEn, tendencia, baseGame } from './weekly-data.mjs';
import { htmlDelInforme, destacados } from './weekly-html.mjs';

const DAY = 864e5;
let n = 0;
const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error(`✗ ${name}`); throw e; } };

test('the closed week: Sunday to Saturday, the one that ended before today', () => {
  const dom = Date.parse('2026-10-18T12:00:00Z'); // a Sunday
  const w = semanaCerrada(dom);
  assert.equal(diaSemana(w.from), 0);
  assert.equal(diaSemana(w.to), 6);
  assert.equal(fechaDia(w.from), 'Oct 11, 2026');
  assert.equal(fechaDia(w.to), 'Oct 17, 2026');
  assert.deepEqual(semanaCerrada(Date.parse('2026-10-17T23:00:00Z')), { from: w.from - 7, to: w.to - 7 }, 'on Saturday the week is not over yet');
});

test("the week's versions from CHANGELOG.md, with what each one changed", () => {
  const md = '# Changelog\n\n## 0.178.0 — 2026-10-18\n- **Not this week.**\n\n## 0.177.4 — 2026-10-17\n- **The panel, by domain.** More.\n- **Another thing:** x\n\n## 0.170.0 — 2026-10-01\n- **Old.**\n';
  const w = semanaCerrada(Date.parse('2026-10-18T12:00:00Z'));
  assert.deepEqual(versionesDeLaSemana(md, w), [{ v: '0.177.4', fecha: '2026-10-17', cambios: ['The panel, by domain', 'Another thing'] }]);
});

test('the numbers of the week against the one before', () => {
  const now = Date.parse('2026-10-18T12:00:00Z');
  const w = semanaCerrada(now);
  const days = {
    [w.from]: { local: { ahorcado: { solo: { 1: 4 } } }, fin: { ahorcado: { solo: 3 } }, entradas: { inicio: 10 }, juegan: { inicio: 4 }, activos: { aaaaaaaaaa: 2, bbbbbbbbbb: 1 }, comparte: { app: 2 } },
    [w.from - 7]: { local: { ahorcado: { solo: { 1: 2 } } }, fin: { ahorcado: { solo: 1 } }, entradas: { inicio: 5 } },
  };
  const r = semana({ days, feedback: { a: { at: w.from * DAY + 12 * 3600e3 }, b: { at: 0 } } }, now);
  const t = Object.fromEntries(r.titular.map(f => [f.nombre, f]));
  assert.deepEqual([t['Games finished (main metric)'].ahora, t['Games finished (main metric)'].antes, t['Games finished (main metric)'].cambio], [3, 1, 200]);
  assert.equal(t.Visits.cambio, 100);
  assert.equal(t['Browsers that visited'].ahora, 2);
  assert.ok(t['People who played'].ahora <= t['Browsers that visited'].ahora, 'who played is among who came (D-649)');
  assert.equal(r.trafico.juegan, 40);
  assert.equal(r.eventos.reportes, 1);
  assert.equal(r.porDia.length, 7);
  assert.match(r.individual.top[0].juego, /Hangman/);
  assert.equal(r.desde, 'Oct 11, 2026');
});

test("games by their English name, also La Copa's", () => {
  assert.match(nombreJuego('ahorcado'), /Hangman/);
  assert.match(nombreJuego('pintaminas:hard'), /· hard$/);
  assert.equal(nombreJuego('no-existe'), 'no-existe');
});

test('the page: Spanish load failures read in English, and it renders', () => {
  assert.equal(mensajeEn('módulo que no cargó (el de la página)'), "module that did not load (the page's own)");
  assert.equal(mensajeEn('TypeError: x'), 'TypeError: x');
  const html = htmlDelInforme(semana({}, Date.parse('2026-10-18T12:00:00Z')));
  assert.match(html, /Weekly report/);
  assert.match(html, /No versions released this week/);
});

test('the trend: five weeks and three months, games finished, versions merged, lab plays out, n/a before launch', () => {
  const w = semanaCerrada(Date.parse('2026-11-15T12:00:00Z'));
  const days = {
    [w.from]: { local: { tango: { solo: { 1: 5 } }, letras: { solo: { 1: 2 } }, 'toque-y-fama': { solo: { 1: 1 } }, aletazo: { solo: { 1: 9 } }, 'no-publico': { solo: { 1: 50 } }, generala: { solo: { 1: 8 } } }, activos: { aaaaaaaaaa: 1 },
      fin: { tango: { solo: 3 }, letras: { solo: 2 }, 'toque-y-fama': { solo: 1 }, aletazo: { solo: 9 }, 'no-publico': { solo: 50 } } },
    [w.from - 7]: { local: { tango: { solo: { 1: 4 } }, aletazo: { solo: { 1: 7 } } }, fin: { tango: { solo: 4 }, aletazo: { solo: 7 } } },
  };
  const t = tendencia({ days, flags: { aletazo: { state: 'all', at: (w.from + 1) * DAY + 20 * 36e5 } } }, w);
  assert.equal(t.columnas.length, 8);
  assert.equal(t.columnas[0], 'Nov 8–14');
  assert.equal(t.columnas[5], 'Nov*');
  assert.equal(t.columnas[6], 'Oct');
  assert.equal(t.leyenda, '* Partial: the month up to Nov 14. † Counted for only part of those dates, so totals read low: games finished on one phone and browsers since Oct 18, visits since Oct 4.');
  assert.equal(baseGame('letras'), 'toque-y-fama');
  const por = Object.fromEntries(t.juegos.map(g => [g.juego, g]));
  assert.ok(!Object.keys(por).some(k => /no-publico/.test(k)), 'a game outside ALL_GAMES is a lab game');
  assert.equal(t.juegos.find(g => /Flap/.test(g.juego)), undefined, 'played only on its launch-week Sunday, before the flag');
  const bc = t.juegos.find(g => /Bulls and Cows/.test(g.juego));
  assert.equal(bc.valores[0], 3, 'Word and plain read as one');
  const tango = t.juegos.find(g => /Tango/.test(g.juego));
  assert.deepEqual([tango.valores[0], tango.valores[1], tango.cambio], [3, 4, -25], 'games finished, not started (5 started)');
  assert.equal(t.juegos.find(g => /Generala/.test(g.juego)), undefined, 'started 8 times, none finished: not in the top 10');
  assert.equal(tango.valores[2], null, 'n/a before the game was first seen');
  assert.equal(t.metricas.find(m => m.nombre === 'Browsers that visited').valores[1], null, 'n/a before the counter existed');
  assert.equal(t.metricas.find(m => m.nombre === 'Browsers that visited per day (average)').valores[0], 1);
  assert.equal(t.metricas.find(m => m.nombre === 'Games started per browser that visited').valores[0], 75, 'all 75 games started (as in the headline) by 1 active browser');
});

test('the panel: the week in progress first, partial, every comparison still on the closed week', () => {
  const w = semanaCerrada(Date.parse('2026-11-15T12:00:00Z'));
  const actual = { from: w.to + 1, to: w.to + 4 };
  const days = {
    [actual.from]: { local: { tango: { solo: { 1: 2 } }, zip: { solo: { 1: 30 } } }, fin: { tango: { solo: 2 }, zip: { solo: 30 } } },
    [w.from]: { local: { tango: { solo: { 1: 5 } } }, fin: { tango: { solo: 5 } } },
    [w.from - 7]: { local: { tango: { solo: { 1: 4 } } }, fin: { tango: { solo: 4 } } },
  };
  const t = tendencia({ days }, w, { actual });
  assert.equal(t.cerrada, 1);
  assert.equal(t.columnas.length, 9);
  assert.equal(t.columnas[0], 'Nov 15–18*');
  assert.equal(t.columnas[3], 'Oct 25–31');
  assert.equal(tendencia({}, semanaCerrada(Date.parse('2026-10-05T12:00:00Z'))).columnas[0], 'Sep 27–Oct 3', 'a week across two months names both');
  assert.equal(t.leyenda, '* Partial: the week so far (to Nov 18) and the month up to Nov 18. † Counted for only part of those dates, so totals read low: games finished on one phone and browsers since Oct 18, visits since Oct 4.');
  const tango = t.juegos.find(g => /Tango/.test(g.juego));
  assert.deepEqual([tango.valores[0], tango.valores[1], tango.valores[2], tango.cambio], [2, 5, 4, 25]);
  assert.equal(t.juegos.length, 1, 'the top 10 is the closed week\'s, not the partial one\'s');
  assert.deepEqual(t.metricas.find(m => m.nombre === 'Games started').valores.slice(0, 3), [32, 5, 4]);
  assert.equal(t.metricas.find(m => m.nombre === 'Games started').cambio, 25);
  assert.deepEqual(t.totales.valores.slice(0, 3), [32, 5, 4], 'every public game, Zip too');
  assert.equal(t.totales.cambio, 25);
  assert.deepEqual(t.todos.map(g => g.juego.replace(/^\S+ /, '')), ['Tango', 'Zip'], 'every game: the closed week\'s order, then the week in progress');
  assert.deepEqual(t.totales.cuota[3].slice(0, 3), [100, 100, 100], 'two games: the top 3 hold them all');
  assert.deepEqual(t.totales.cuota[10], t.totales.cuota[20]);
  assert.equal(t.columnas[6], 'Nov*');
  assert.deepEqual(t.ritmo.esta, [32, 32, 32, 32], 'the pace: the week in progress added up from Sunday to today');
  assert.equal(t.ritmo.esta.at(-1), t.metricas.find(m => m.nombre === 'Games finished').valores[0], 'its last point is the headline\'s partial column');
  assert.equal(t.ritmo.pasada.at(-1), 5, 'the closed week, whole');
  assert.equal(t.ritmo.promedio.at(-1), 2.3, 'the four weeks before: (5 + 4 + 0 + 0) / 4');
  assert.deepEqual([t.ritmo.semana, t.ritmo.anterior, t.ritmo.parcial], ['Nov 15–18*', 'Nov 8–14', true]);
  assert.deepEqual(t.semanas, [true, true, true, true, true, true, false, false, false]);
  assert.equal(t.metricas.find(m => m.nombre === 'Games started').valores[6], 32 + 5 + 4, 'the month so far reaches today, the week in progress included');
});

test('active browsers by game: real from the counter (D-590), an estimate before it, months the average of their weeks', () => {
  const w = semanaCerrada(Date.parse('2026-11-15T12:00:00Z'));
  const days = {
    [w.from]: { activos: { aaaaaaaaaa: 2, bbbbbbbbbb: 2, cccccccccc: 1 }, local: { tango: { solo: { 1: 3 } }, zip: { solo: { 1: 1 } } }, fin: { tango: { solo: 3 }, zip: { solo: 1 } },
      jugadores: { tango: { aaaaaaaaaa: 2, bbbbbbbbbb: 2, cccccccccc: 1 }, zip: { aaaaaaaaaa: 2 }, 'no-publico': { cccccccccc: 2 }, generala: { aaaaaaaaaa: 1, bbbbbbbbbb: 1 } } },
    [w.from + 2]: { jugadores: { tango: { aaaaaaaaaa: 2 } } },
    [w.from - 7]: { activos: { aaaaaaaaaa: 2, bbbbbbbbbb: 2, dddddddddd: 1 }, local: { tango: { solo: { 1: 3 } }, zip: { solo: { 1: 1 } } }, fin: { tango: { solo: 3 }, zip: { solo: 1 } } },
  };
  const t = tendencia({ days }, w), u = t.usuariosJuego;
  assert.deepEqual(u.filas.map(f => f.juego.replace(/^\S+ /, '')), ['Tango', 'Zip'], 'by the closed week, most first; a lab game out');
  const tango = u.filas[0];
  assert.deepEqual(tango.valores.slice(0, 2), [2, 1.5], 'real: 2 distinct browsers; the week before, 2 that started a game × 3/4 of the games finished, one decimal');
  assert.equal(tango.valores[2], null, 'no browsers measured yet');
  assert.equal(tango.cambio, null, 'real against an estimate is not compared');
  assert.deepEqual(u.filas[1].valores.slice(0, 2), [1, 0.5], 'an estimate under one browser keeps its decimal');
  assert.deepEqual(u.estimado.slice(0, 3), [false, true, false]);
  assert.equal(tango.valores[5], 1.8, 'November so far: the average of its full weeks (2 and 1.5), one decimal');
  assert.equal(u.estimado[5], true, 'a month with an estimated week is an estimate');
  assert.equal(u.desdeReal, 'Nov 8, 2026');
  // Started (1 or 2) as well: Tango 3, Generala 2 that nobody finished
  const emp = Object.fromEntries(t.usuariosEmpiezan.filas.map(f => [f.juego.replace(/^\S+ /, ''), f.valores[0]]));
  assert.deepEqual(emp, { Tango: 3, Generala: 2, Zip: 1 });
  assert.deepEqual(t.sinTerminar.map(g => [g.juego.replace(/^\S+ /, ''), g.empiezan]), [['Generala', 2]], 'started by 2 browsers, finished by none: flagged');
});

test('active browsers by game: a month averages only the weeks a game was out, not zeros before its launch', () => {
  const w = semanaCerrada(Date.parse('2026-11-15T12:00:00Z'));
  const days = {
    [w.from + 1]: { activos: { aaaaaaaaaa: 2, bbbbbbbbbb: 2 }, local: { aletazo: { solo: { 1: 2 } }, tango: { solo: { 1: 1 } } }, fin: { aletazo: { solo: 2 }, tango: { solo: 1 } },
      jugadores: { aletazo: { aaaaaaaaaa: 2, bbbbbbbbbb: 2 }, tango: { aaaaaaaaaa: 2 } } },
    [w.from - 7]: { activos: { cccccccccc: 2 }, jugadores: { tango: { cccccccccc: 2 } }, local: { tango: { solo: { 1: 1 } } }, fin: { tango: { solo: 1 } } },
  };
  const t = tendencia({ days, flags: { aletazo: { state: 'all', at: (w.from + 1) * DAY + 20 * 36e5 } } }, w), u = t.usuariosJuego;
  const por = Object.fromEntries(u.filas.map(f => [f.juego.replace(/^\S+ /, ''), f]));
  assert.deepEqual([por.Flap.valores[0], por.Flap.valores[5]], [2, 2], 'Flap, out on Monday of the closed week: November is that week alone, not (0 + 2) / 2');
  assert.deepEqual([por.Tango.valores[0], por.Tango.valores[1], por.Tango.valores[5]], [1, 1, 1], 'a game out all along still averages every full week');
});

test('games: every one, and the share the top 3, 5, 10 and 20 take of the games finished', () => {
  const w = semanaCerrada(Date.parse('2026-11-15T12:00:00Z'));
  const days = { [w.from]: { local: {}, fin: {} } };
  ['tango', 'zip', 'dudo', 'ahorcado', 'generala'].forEach((id, i) => { days[w.from].local[id] = { solo: { 1: 5 - i } }; days[w.from].fin[id] = { solo: 5 - i }; });
  const t = tendencia({ days }, w);
  assert.equal(t.todos.length, 5);
  assert.equal(t.totales.valores[0], 15);
  assert.deepEqual([3, 5, 10, 20].map(nn => t.totales.cuota[nn][0]), [80, 100, 100, 100], '5 + 4 + 3 of 15, then all of them');
  // The week in progress ranks its own games: Generala, last in the closed week, leads it
  const a = { from: w.to + 1, to: w.to + 3 };
  days[a.from] = { local: { generala: { solo: { 1: 10 } }, tango: { solo: { 1: 1 } }, zip: { solo: { 1: 1 } }, dudo: { solo: { 1: 1 } }, ahorcado: { solo: { 1: 1 } } }, fin: { generala: { solo: 10 }, tango: { solo: 1 }, zip: { solo: 1 }, dudo: { solo: 1 }, ahorcado: { solo: 1 } } };
  const p = tendencia({ days }, w, { actual: a });
  assert.equal(p.totales.cuota[3][0], 85.7, 'the partial week: 10 + 1 + 1 of 14, not the closed week\'s top 3 (3 of 14)');
  assert.equal(p.totales.cuota[3][1], 80, 'the closed week keeps its own');
});


test('👋 the welcome in the weekly review: new players reached and games finished from it, empty before it existed (D-645)', () => {
  const w = semanaCerrada(Date.parse('2026-12-20T12:00:00Z'));
  const days = { [w.from + 2]: { splash: { welcome: { reach: 7, finish: 3 } } }, [w.to]: { splash: { welcome: { reach: 5, finish: 1 } } } };
  const t = tendencia({ days }, w);
  const fila = nombre => t.metricas.find(m => m.nombre === nombre);
  assert.equal(fila('👋 New players welcomed').valores[0], 12);
  assert.equal(fila('👋 Games finished from the welcome').valores[0], 4);
  assert.equal(fila('👋 New players welcomed').valores[1], null, 'the week before it existed: empty, not zero');
});

test('the WBR adds up: the games table is the headline, the Grand Final and retired cup games included', () => {
  const w = semanaCerrada(Date.parse('2026-11-15T12:00:00Z')), a = w.from * DAY + 10 * 36e5;
  const win = Object.fromEntries([1, 2, 3].map(d => [d, { a: a + (d - 1) * DAY, b: a + d * DAY }]));
  const r = { p1: { s: 50, ms: 1000, at: a + 36e5 } };
  const torneos = { ABCDE: { meta: { name: 'X', days: 3, start: '2026-11-08', tz: 'America/Santiago', createdAt: a, end: a + 3 * DAY, win, games: ['trio', 'tango', 'final'], cal: ['trio', 'tango', 'final'] }, players: { p1: { name: 'A', at: a } }, results: { 1: r, 2: r, 3: r } } };
  const days = { [w.from]: { local: { zip: { solo: { 1: 2 } } }, fin: { zip: { solo: 2 } } } };
  const t = tendencia({ days, torneos }, w), fin = t.metricas.find(m => m.nombre === 'Games finished');
  assert.equal(fin.valores[0], 5);
  assert.deepEqual(t.totales.valores, fin.valores);
  assert.match(destacados(semana({ days: { ...days, [w.from - 7]: { local: { zip: { solo: { 1: 1 } } }, fin: { zip: { solo: 1 } } } }, torneos }, Date.parse('2026-11-15T12:00:00Z')))[0], /Games finished rose 400% \(5 vs\. 1\)/, 'the email\'s first line reads games, not the row that goes first');
});

test('browsers and visits are not compared across the day robots left Live (D-649), people who played are', () => {
  const w = semanaCerrada(Date.parse('2026-12-27T12:00:00Z'));
  const dia = n => ({ activos: Object.fromEntries(Array.from({ length: n }, (_, i) => [`aaaaaaaaa${i}`, 2])), entradas: { inicio: n } });
  const cambio = (t, m) => t.metricas.find(x => x.nombre === m).cambio;
  const t = tendencia({ days: { [w.from]: dia(2), [w.from - 7]: dia(4), [w.from - 14]: dia(8) } }, w);
  assert.deepEqual(['People who played', 'Browsers that visited', 'Visits'].map(m => cambio(t, m)), [-50, null, null]);
  assert.match(t.leyenda, /include robots until Dec 22/);
  const antes = tendencia({ days: { [w.from - 7]: dia(4), [w.from - 14]: dia(8) } }, { from: w.from - 7, to: w.to - 7 });
  assert.equal(cambio(antes, 'Visits'), -50, 'two weeks before it compare');
  assert.match(htmlDelInforme(semana({ days: { [w.from]: dia(2), [w.from - 7]: dia(4) } }, Date.parse('2026-12-27T12:00:00Z'))), /not compared/);
});

console.log(`reports/weekly-data: ${n} tests OK`);
