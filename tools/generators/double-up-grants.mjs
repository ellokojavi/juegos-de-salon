// Simulates four kinds of player on Double Up's real engine, to tune the moves each checkpoint gives (GRANTS in
// public/labs/double-up/engine.js; docs/games/double-up.md «Checkpoints»). For each scheme: how far each player gets,
// how many games the moves end, and how many are left on reaching each tile (many: the budget stopped mattering).
//
//   node tools/generators/double-up-grants.mjs [40/80/130/240/460 …]     the engine's own numbers, then each scheme given
//
// Takes about two minutes. Each game is played once with no limit; the schemes are then applied to it.
import * as E from '../../public/labs/double-up/engine.js';

let seed = 7;
const rnd = () => {
  seed = (seed + 0x6D2B79F5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** How good a board looks: big tiles along a snake from a corner, empty cells, and equal tiles side by side. */
const SNAKE = [15, 14, 13, 12, 8, 9, 10, 11, 7, 6, 5, 4, 3, 2, 1, 0];
function value(s) {
  let v = 0, empty = 0, pairs = 0;
  s.cells.forEach((t, i) => {
    if (!t) { empty++; return; }
    v += t.v * SNAKE[i];
    if (i % 4 < 3 && s.cells[i + 1]?.v === t.v) pairs += t.v;
    if (s.cells[i + 4]?.v === t.v) pairs += t.v;
  });
  return v + empty * s.top * 1.5 + pairs * 4;
}
const options = s => E.DIRS.map(d => ({ d, r: E.move({ ...s, limit: 0 }, d) })).filter(x => x.r.moved);
/** The board after a swipe, without the tile it drew: a player does not know where that one falls. */
function unseen(r) {
  const cells = r.state.cells.slice();
  if (r.spawned) cells[r.spawned.at] = null;
  return { ...r.state, cells };
}
/** The average, over `n` draws, of the best that can follow. */
function ahead(s, n, score) {
  let total = 0;
  for (let k = 0; k < n; k++) {
    const cells = s.cells.slice(), free = cells.flatMap((t, i) => (t ? [] : [i]));
    if (!free.length) return value(s);
    cells[free[Math.floor(rnd() * free.length)]] = { id: -1, v: rnd() < E.FOUR_ODDS ? 4 : 2 };
    const o = options({ ...s, cells, over: false });
    total += o.length ? Math.max(...o.map(x => score(unseen(x.r)))) : -1e5;
  }
  return total / n;
}
const any = o => o[Math.floor(rnd() * o.length)].d;
const best = (o, score) => o.map(x => [score(x.r), x.d]).sort((a, b) => b[0] - a[0])[0][1];
const HABIT = ['down', 'left', 'right', 'up'];
const PLAYERS = {
  novice: { games: 600, play: s => { const o = options(s); return rnd() < 0.3 ? any(o) : o.sort((a, b) => b.r.gained - a.r.gained || HABIT.indexOf(a.d) - HABIT.indexOf(b.d))[0].d; } },
  casual: { games: 600, play: s => { const o = options(s); return rnd() < 0.12 ? any(o) : best(o, r => value(unseen(r))); } },
  good: { games: 300, play: s => best(options(s), r => ahead(unseen(r), 6, value)) },
  expert: { games: 120, play: s => best(options(s), r => ahead(unseen(r), 5, t => ahead(t, 3, value))) },
};

const TILES = [64, 128, 256, 512, 1024, 2048];
const median = a => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : '-');
for (const p of Object.values(PLAYERS)) {
  p.runs = Array.from({ length: p.games }, (_, g) => {
    let s = E.newGame(`g${g}`, 0);
    const at = {}, scores = [0];
    while (!s.over && s.moves < 2600) {
      s = E.move(s, p.play(s)).state;
      scores[s.moves] = s.score;
      at[s.top] ??= s.moves;
    }
    return { at, scores, end: s.moves };
  });
}

const schemes = [Object.values(E.GRANTS), ...process.argv.slice(2).map(a => a.split('/').map(Number))];
for (const grants of schemes) {
  console.log(`\n${E.START} moves, then ${grants.join('/')}`);
  for (const [name, { runs }] of Object.entries(PLAYERS)) {
    const spare = Object.fromEntries(TILES.map(t => [t, []])), moves = [], points = [];
    let ranOut = 0;
    for (const r of runs) {
      let limit = E.START;
      TILES.forEach((t, i) => { if (r.at[t] <= limit) { spare[t].push(limit - r.at[t]); limit += grants[i] || 0; } });
      if (r.end > limit) ranOut++;
      const end = Math.min(limit, r.end);
      moves.push(end); points.push(r.scores[end]);
    }
    console.log(`  ${name.padEnd(7)} ${median(moves)} moves, ${median(points)} points (medians); the moves ended ${Math.round(100 * ranOut / runs.length)} %`);
    console.log(`          ${TILES.map(t => `${t}: ${Math.round(100 * spare[t].length / runs.length)} % (${median(spare[t])} to spare)`).join(' · ')}`);
  }
}
