#!/usr/bin/env node
/**
 * The home page's order, refreshed every week (D-361): counts the games finished in the last four
 * weeks and rewrites `POPULARIDAD` and `POPULARIDAD_FECHA` in public/assets/js/games.js.
 *
 *   node tools/agents/popularity.mjs check     # today's count against the list, and whether it is due
 *   node tools/agents/popularity.mjs update    # rewrites the two lines (only if the order changed)
 *   … --report <file>                          # also writes last week's and this week's table (the PR's body)
 *
 * It reads Firebase as administrator (the owner's key, tools/firebase/firebase-admin.mjs) with the
 * panel's own accounts, so the order and the panel's "games finished" never disagree:
 *   - offline games finished, in every mode (group, solo, Uno al día): the per-game log
 *     (`live/<id>.fin`, D-210) or the `fin` counter (D-348, from v0.178.0), whichever says more for
 *     that game, so a game is never counted twice and the weeks before the counter still count;
 *   - rooms that ended (someone won or a tie): `embudoSalas`;
 *   - La Copa days played, under the game they played (`linea` → `linea-de-tiempo`), and all of
 *     them together as La Copa itself: `resumenCopas`.
 * The order is by people, not by games (D-649): how many different browsers finished it, and only then how many times. One
 * person had made 77% of the plays of a game and carried it up on their own.
 * Finished, not started (D-361): a game people often leave halfway should not be the first thing a
 * new player meets. A game with nothing finished keeps its old place among the others with nothing.
 * The Weekly popularity workflow (.github/workflows/popularity.yml, D-547) runs `update` every Monday,
 * opens the PR, runs its checks and merges it; a week with the same order leaves no PR. The processes
 * round only runs it by hand when `processes.mjs check` says the list is overdue (the workflow failed).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const FILE = join(ROOT, 'public/assets/js/games.js');
const DAY = 24 * 3600 * 1000;
/** How many days are counted, and how old the list may get before the round refreshes it. */
export const WINDOW = 28;
export const EVERY = 7;
/** The cup's day ids that are not the game's id. */
export const CUP_ALIAS = { linea: 'linea-de-tiempo', numero: 'toque-y-fama' };

/* ------------------------------------------------------------------ */
/* Pure logic (tested by popularity.test.mjs)                          */
/* ------------------------------------------------------------------ */

/** Offline games that ended, by game, from the per-game log of the days in the range (D-210). */
export function terminadasLog(days, { from, to }) {
  const n = {};
  for (let d = from; d <= to; d++) for (const x of Object.values((days || {})[String(d)]?.live || {})) {
    if (!x?.fin || !x.game || ['online', 'copa'].includes(x.mode)) continue;
    n[x.game] = (n[x.game] || 0) + 1;
  }
  return n;
}

/**
 * Games finished by id: offline (the larger of the log and the counter, per game), ended rooms and
 * cup days, each cup day also counted under La Copa.
 */
export function terminadas({ finales = {}, log = {}, salas = {}, copa = [] }) {
  const n = {};
  const add = (id, k) => { if (k > 0) n[id] = (n[id] || 0) + k; };
  for (const id of new Set([...Object.keys(finales), ...Object.keys(log)])) add(id, Math.max(Number(finales[id]?.terminadas) || 0, log[id] || 0));
  for (const [id, g] of Object.entries(salas)) add(id, Number(g?.terminadas) || 0);
  let dias = 0;
  for (const g of copa) {
    const base = String(g.id).split(':')[0];
    dias += Number(g.jugadas) || 0;
    if (base !== 'final') add(CUP_ALIAS[base] || base, Number(g.jugadas) || 0);
  }
  add('copa', dias);
  return n;
}

/**
 * The new order: every game the home page offers (`ofrecidos`, ids), the one most people finished first (`personas`,
 * D-649), then most games finished; a tie,
 * or a game with none, keeps its place in the old list (`viejo`), and one missing from it goes last.
 * Ids that the home page does not offer (lab games, the Gran Final) are dropped.
 */
export function nuevoOrden(conteo, ofrecidos, viejo, personas = {}) {
  const antes = id => { const i = viejo.indexOf(id); return i < 0 ? viejo.length + ofrecidos.indexOf(id) : i; };
  return [...ofrecidos].sort((a, b) => (personas[b] || 0) - (personas[a] || 0) || (conteo[b] || 0) - (conteo[a] || 0) || antes(a) - antes(b));
}

/**
 * How many different browsers finished each game in the range (D-649, from `juegosPt/`, D-590): one person who plays a game all
 * day counts once. La Copa keeps no ending there, so it counts who started a day of it. Pure.
 */
export function people(days, { from, to }) {
  const by = {};
  for (const bucket of Object.values(days || {})) for (const [day, games] of Object.entries(bucket?.juegosPt || {})) {
    if (!(Number(day) >= from && Number(day) <= to)) continue;
    for (const [g, ids] of Object.entries(games || {})) for (const [id, level] of Object.entries(ids || {})) if (level === 2 || g === 'copa') (by[CUP_ALIAS[g] || g] ||= new Set()).add(id);
  }
  return Object.fromEntries(Object.entries(by).map(([g, s]) => [g, s.size]));
}

/** Days since the list was written (its `POPULARIDAD_FECHA`), and whether the round should refresh it. */
export function vence(fecha, hoy = Date.now()) {
  const dias = Math.floor((hoy - Date.parse(`${fecha}T00:00:00Z`)) / DAY);
  return { dias, toca: !(dias < EVERY) };
}

/**
 * The weekly PR's table: each game's place and games finished this week and last week, so the PR
 * itself shows what moved. Last week's place is the list games.js held (`viejo`), its count the same
 * four-week window a week earlier (`previo`). `nombre(id)` gives the name the player reads.
 */
export function informe({ orden, viejo, conteo, previo, personas = {}, nombre = id => id, ahora, antes }) {
  const sube = (i, was) => was < 0 ? '🆕' : was > i ? `⬆️ ${was - i}` : was < i ? `⬇️ ${i - was}` : '=';
  const filas = orden.map((id, i) => {
    const was = viejo.indexOf(id);
    return `| ${i + 1} | ${nombre(id)} | ${personas[id] || 0} | ${conteo[id] || 0} | ${was < 0 ? '—' : was + 1} | ${previo[id] || 0} | ${sube(i, was)} |`;
  });
  return [`People who finished it, then games finished, in four weeks (D-649): **this week** ${ahora}, **last week** ${antes}.`, '',
    '| This week | Game | People | Finished | Last week | Finished | Move |', '|---:|---|---:|---:|---:|---:|:---:|', ...filas].join('\n') + '\n';
}

/** games.js with the two generated lines rewritten. Throws if either line is not where it should be. */
export function reescribir(src, orden, fecha) {
  const fl = /^export const POPULARIDAD_FECHA = '\d{4}-\d{2}-\d{2}';$/m, ll = /^export const POPULARIDAD = \[.*\];$/m;
  if (!fl.test(src) || !ll.test(src)) throw new Error('games.js lost the POPULARIDAD_FECHA or POPULARIDAD line');
  return src.replace(fl, `export const POPULARIDAD_FECHA = '${fecha}';`)
    .replace(ll, `export const POPULARIDAD = [${orden.map(id => `'${id}'`).join(', ')}];`);
}

/* ------------------------------------------------------------------ */
/* The count (network)                                                 */
/* ------------------------------------------------------------------ */

/** The counted days: the last four whole days up to yesterday, today left out (UTC day numbers). */
export function ventana(ahora = Date.now()) {
  const hoy = Math.floor(ahora / DAY);
  return { from: hoy - WINDOW, to: hoy - 1 };
}

/** Games finished by id in `range`, from the stats days and the cups already read from Firebase. */
export async function contarDe(days, torneos, range) {
  const { finales, embudoSalas } = await import('../../public/panel/dominios.js');
  const { resumenCopas } = await import('../../public/panel/copas.js');
  return terminadas({ finales: finales(days, range).porJuego, log: terminadasLog(days, range), salas: embudoSalas(days, range), copa: resumenCopas(torneos, range, (range.to + 1) * DAY).porJuego });
}

async function contar() {
  const { firebaseConfig } = await import('../../public/assets/js/firebase-config.js');
  const { token } = await import('../firebase/firebase-admin.mjs');
  const t = await token();
  const leer = async (ruta, q = {}) => {
    const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(q).map(([k, v]) => [k, JSON.stringify(v)])), access_token: t });
    const r = await fetch(`${firebaseConfig.databaseURL}/${ruta}.json?${qs}`);
    if (!r.ok) throw new Error(`could not read ${ruta}/ (HTTP ${r.status})`);
    return (await r.json()) || {};
  };
  const range = ventana();
  const prev = { from: range.from - EVERY, to: range.to - EVERY };
  const [days, torneos] = await Promise.all([leer('stats/prod/days', { orderBy: '$key', startAt: String(prev.from) }), leer('torneos')]);
  return { range, prev, conteo: await contarDe(days, torneos, range), personas: people(days, range), previo: await contarDe(days, torneos, prev) };
}

async function main([command, ...rest]) {
  if (!['check', 'update'].includes(command)) { console.error('Usage: node tools/agents/popularity.mjs check | update [--report <file>]'); process.exit(2); }
  const report = rest[rest.indexOf('--report') + 1];
  const { POPULARIDAD, POPULARIDAD_FECHA, ALL_GAMES } = await import('../../public/assets/js/games.js');
  const ofrecidos = ALL_GAMES.filter(g => !g.labs).map(g => g.id);
  const { dias, toca } = vence(POPULARIDAD_FECHA);
  const { range, prev, conteo, previo, personas } = await contar();
  const orden = nuevoOrden(conteo, ofrecidos, POPULARIDAD, personas);
  const fecha = d => new Date(d * DAY).toISOString().slice(0, 10);
  if (rest.includes('--report')) {
    if (!report) throw new Error('--report needs a file');
    const nombres = Object.fromEntries(ALL_GAMES.map(g => [g.id, g.name?.es || g.id]));
    writeFileSync(report, informe({ orden, viejo: POPULARIDAD, conteo, previo, personas, nombre: id => nombres[id] || id,
      ahora: `${fecha(range.from)} to ${fecha(range.to)}`, antes: `${fecha(prev.from)} to ${fecha(prev.to)}` }));
  }
  console.log(`Games finished, ${fecha(range.from)} to ${fecha(range.to)} (UTC days). The list is from ${POPULARIDAD_FECHA}, ${dias} day(s) ago${toca ? ': due' : ''}.`);
  orden.forEach((id, i) => {
    const was = POPULARIDAD.indexOf(id);
    console.log(`${String(i + 1).padStart(2)}. ${id} — ${personas[id] || 0} people, ${conteo[id] || 0} finished${was === i ? '' : was < 0 ? ' · new in the list' : ` · was ${was + 1}`}`);
  });
  const igual = orden.join() === POPULARIDAD.join();
  if (command === 'check') return console.log(igual ? 'Same order: nothing to refresh.' : toca ? 'The order changed: run update in the round\'s PR.' : 'The order changed, but the list is less than a week old.');
  if (igual) return console.log('Same order: games.js untouched.');
  writeFileSync(FILE, reescribir(readFileSync(FILE, 'utf8'), orden, new Date().toISOString().slice(0, 10)));
  console.log('Rewrote POPULARIDAD and POPULARIDAD_FECHA in public/assets/js/games.js.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { await main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
}
