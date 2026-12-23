// The making-of page's Traction numbers (/making-of/#traction), counted once a day and written as
// five public totals to `controls/traction`, so the page shows them fresh without the owner's access.
// It counts with the panel's own functions (the panel's "games finished" and its different browsers),
// over the last whole UTC day: games finished in all (rooms with an ending, offline games finished,
// La Copa games), in the last 7 days, the best day so far, and different browsers in 7 and 30 days,
// plus the records the page shows (the best 7 days of games, the most browsers in 1, 7 and 30 days),
// the different browsers since the first day counted, and the most played game.
// Only these totals and the top game's id go out: no player id, country or time.
//
//   node tools/firebase/traction.mjs           # print what it would write
//   node tools/firebase/traction.mjs --write   # write it (the `traction` workflow, every day)
import { fileURLToPath } from 'node:url';
import { finales, embudoSalas, usuarios } from '../../public/panel/dominios.js';
import { resumenCopas } from '../../public/panel/copas.js';
import { dayOf } from '../../public/panel/aggregate.js';

const finished = (days, torneos, d, now) => {
  const r = { from: d, to: d };
  return finales(days, r).terminadas
    + Object.values(embudoSalas(days, r)).reduce((k, g) => k + g.terminadas, 0)
    + resumenCopas(torneos, r, now).jugadas;
};
const iso = d => new Date(d * 864e5).toISOString().slice(0, 10);

/** The five totals, up to the last whole UTC day before `now`. */
export function traction(days = {}, torneos = {}, now = Date.now()) {
  const to = dayOf(now) - 1;
  const ks = Object.keys(days).map(Number).filter(d => d <= to);
  const first = ks.length ? Math.min(...ks) : to;
  let total = 0, week = 0, best = 0, bestDay = null;
  const perDay = {};
  for (let d = first; d <= to; d++) {
    const n = perDay[d] = finished(days, torneos, d, now);
    total += n;
    if (d > to - 7) week += n;
    if (n > best) { best = n; bestDay = d; }
  }
  // The records (D-554, the owner's ask): the best 7 days of games and the most different browsers
  // in any 7 and 30 days so far. A record never drops, so a slow week never undersells the reach.
  let bestWeek = 0, peak7 = 0, peak30 = 0;
  for (let e = first; e <= to; e++) {
    let w = 0;
    for (let d = e - 6; d <= e; d++) w += perDay[d] || 0;
    bestWeek = Math.max(bestWeek, w);
    const u = usuarios(days, { from: e, to: e });
    peak7 = Math.max(peak7, u.juegan.semana);
    peak30 = Math.max(peak30, u.juegan.mes);
  }
  const u = usuarios(days, { from: to - 29, to });
  // Activity (the owner's ask): the most different browsers on one day, and the game with the most
  // games finished in all (on one phone and in rooms), as its id; the page shows its name and emoji.
  const all = { from: first, to };
  const ever = usuarios(days, all);
  const peakDay = Math.max(0, ...ever.porDia.map(r => r.jugaron));
  // Players since the start (the owner's ask): the different browsers that started a game (D-649): a page opened is not a player
  const phonesAll = ever.juegan.rango;
  const byGame = {};
  for (const [g, c] of Object.entries(finales(days, all).porJuego)) byGame[g] = (byGame[g] || 0) + c.terminadas;
  for (const [g, c] of Object.entries(embudoSalas(days, all))) byGame[g] = (byGame[g] || 0) + c.terminadas;
  const [topGame = null, topGameGames = 0] = Object.entries(byGame).filter(([g]) => g !== '?').sort((a, b) => b[1] - a[1])[0] || [];
  return {
    total, week, best, bestDay: bestDay === null ? null : iso(bestDay),
    phones7: u.juegan.semana, phones30: u.juegan.mes, phonesAll, bestWeek, peak7, peak30, peakDay,
    topGame: topGameGames > 0 ? topGame : null, topGameGames, asOf: iso(to), at: now,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { token, read, write } = await import('./firebase-admin.mjs');
  const t = await token();
  const [days, torneos] = await Promise.all([read('stats/prod/days', t), read('torneos', t)]);
  const out = traction(days || {}, torneos || {});
  console.log(JSON.stringify(out));
  if (process.argv.includes('--write')) {
    await write('controls/traction', 'PUT', out, t);
    console.log('✓ controls/traction');
  }
}
