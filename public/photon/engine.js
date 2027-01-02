/**
 * Fotón (Photon): the rules as pure functions (C-2): no DOM, no global state, testable in node.
 *
 * A board of COLS × ROWS cells. A lantern fires one beam of light along its row or column; the player
 * places the level's mirrors (each a «/» or a «\») on free cells so that the beam lights every star.
 * Fixed on the board: stars (the beam goes through and lights them), asteroids (they stop it), a prism
 * (the beam goes on and also turns, as off a mirror), and a pair of portals that go one way: the light
 * goes into the black hole and comes out of the white one, the same way; through the white one it just
 * goes on (2026-12-08: the owner could not tell which end took the light in). The beam is traced cell by cell, so the same board always gives the same beam.
 *
 * A level: { id, tier, emitter: [c, r, dir], stars: [[c, r]…], rocks: [[c, r]…], prisms: [[c, r, d]…],
 * portals: [[c1, r1, c2, r2]…], mirrors: n, solution: [[c, r, d]…] }; dir is 0 east, 1 south, 2 west,
 * 3 north; d is 0 for «/» and 1 for «\».
 */
export const COLS = 6, ROWS = 8;
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
/** Where a beam going `dir` leaves a mirror `d`: «/» sends east to north, «\» sends east to south. */
export const TURN = [[3, 2, 1, 0], [1, 0, 3, 2]];
const key = (c, r) => c + r * COLS;
/** How long the light takes under the board from the black hole to the white one, in cells' time. */
export const JUMP = 5;
export const inside = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;

/** What is fixed on each cell of a level: Map of cell → { type, … }. */
export function fixedMap(level) {
  const m = new Map();
  m.set(key(level.emitter[0], level.emitter[1]), { type: 'emitter' });
  level.stars.forEach(([c, r], i) => m.set(key(c, r), { type: 'star', i }));
  for (const [c, r] of level.rocks || []) m.set(key(c, r), { type: 'rock' });
  for (const [c, r, d] of level.prisms || []) m.set(key(c, r), { type: 'prism', d });
  (level.portals || []).forEach(([c1, r1, c2, r2], i) => {
    m.set(key(c1, r1), { type: 'portal', i, to: [c2, r2] });
    m.set(key(c2, r2), { type: 'exit', i });
  });
  return m;
}

/** A mirror may go on any cell of the board with nothing fixed on it. */
export const canPlace = (level, c, r) => inside(c, r) && !fixedMap(level).has(key(c, r));

/**
 * The beam for these mirrors ([[c, r, d]…]).
 * → { segs: [{ x1, y1, x2, y2, t0, t1 }…] in cells (a cell's middle is c + 0.5), with the time the light
 *     takes (one per cell), for the drawing; jumps: the same for each crossing under the board, portal to portal;
 *     events: [{ t, type: 'mirror' | 'star' | 'rock' | 'out' | 'prism' | 'portal' | 'emerge' | 'back' | 'loop', c, r, … }…] by time;
 *     lit: the stars lit (indexes), live: the mirrors the beam touches (indexes),
 *     cells: the free cells the beam crosses ([c, r, t]), won: every star lit, T: when the light stops }
 */
export function trace(level, mirrors = []) {
  const fixed = fixedMap(level), placed = new Map();
  mirrors.forEach(([c, r, d], i) => placed.set(key(c, r), { d, i }));
  const segs = [], jumps = [], events = [], lit = new Set(), live = new Set(), cells = new Map(), seen = new Set();
  const [ec, er, edir] = level.emitter;
  const rays = [{ c: ec, r: er, dir: edir, t: 0 }];
  let T = 0;
  while (rays.length) {
    let { c, r, dir, t } = rays.shift();
    let x1 = c + 0.5, y1 = r + 0.5, t0 = t;
    const end = (x2, y2, t1) => { if (t1 > t0) segs.push({ x1, y1, x2, y2, t0, t1 }); T = Math.max(T, t1); };
    for (;;) {
      const nc = c + DX[dir], nr = r + DY[dir];
      if (!inside(nc, nr)) { end(c + 0.5 + DX[dir] * 0.5, r + 0.5 + DY[dir] * 0.5, t + 0.5); events.push({ t: t + 0.5, type: 'out', c, r, dir }); break; }
      const k = key(nc, nr), f = fixed.get(k), m = placed.get(k);
      if (f && (f.type === 'rock' || f.type === 'emitter')) {
        end(nc + 0.5 - DX[dir] * 0.34, nr + 0.5 - DY[dir] * 0.34, t + 0.66);
        events.push({ t: t + 0.66, type: f.type === 'rock' ? 'rock' : 'back', c: nc, r: nr, dir }); break;
      }
      c = nc; r = nr; t += 1;
      if (seen.has(k * 4 + dir)) { end(c + 0.5, r + 0.5, t); events.push({ t, type: 'loop', c, r }); break; }
      seen.add(k * 4 + dir);
      if (f && f.type === 'star') { if (!lit.has(f.i)) { lit.add(f.i); events.push({ t, type: 'star', c, r, i: f.i }); } continue; }
      if (m) {
        live.add(m.i); end(c + 0.5, r + 0.5, t); events.push({ t, type: 'mirror', c, r, i: m.i, d: m.d, from: dir });
        dir = TURN[m.d][dir]; x1 = c + 0.5; y1 = r + 0.5; t0 = t; continue;
      }
      if (f && f.type === 'prism') {
        end(c + 0.5, r + 0.5, t); events.push({ t, type: 'prism', c, r, dir, out: TURN[f.d][dir] });   // the two ways it leaves
        rays.push({ c, r, dir: TURN[f.d][dir], t });
        x1 = c + 0.5; y1 = r + 0.5; t0 = t; continue;
      }
      if (f && f.type === 'exit') continue;   // the white hole only gives light out: through it, the light goes on
      if (f && f.type === 'portal') {
        // swallowed: the light crosses under the board for a moment (`jumps`, drawn in the background) and emerges
        end(c + 0.5, r + 0.5, t); events.push({ t, type: 'portal', c, r, to: f.to });
        jumps.push({ x1: c + 0.5, y1: r + 0.5, x2: f.to[0] + 0.5, y2: f.to[1] + 0.5, t0: t, t1: t + JUMP });
        [c, r] = f.to; t += JUMP; events.push({ t, type: 'emerge', c, r, dir });
        x1 = c + 0.5; y1 = r + 0.5; t0 = t; continue;
      }
      if (!cells.has(k)) cells.set(k, [c, r, t]);
    }
  }
  events.sort((a, b) => a.t - b.t);
  return { segs, jumps, events, lit: [...lit], live: [...live], cells: [...cells.values()], won: lit.size === level.stars.length, T };
}

const canon = ms => ms.map(m => m.join(',')).sort().join(';');

/**
 * Every way to light all the stars with at most the level's mirrors, each as its mirrors the beam
 * touches (a mirror off the beam changes nothing): up to `limit` of them. Exact: a mirror only matters
 * on a cell the beam crosses, so the search walks the beam, one mirror at a time, in the order the light
 * meets them; a board with a mirror the beam no longer touches is the same as a smaller one.
 */
export function solve(level, limit = 2) {
  const found = new Map(), seen = new Set();
  (function go(ms) {
    if (found.size >= limit) return;
    const k = canon(ms);
    if (seen.has(k)) return;
    seen.add(k);
    const t = trace(level, ms);
    if (t.live.length < ms.length) return;
    if (t.won) found.set(k, ms);
    if (ms.length >= level.mirrors) return;
    // the next mirror the light meets comes after the last one it met: the beam up to there is the same
    // (when it first met each: a mirror the light comes back to later does not count twice)
    const first = new Map();
    for (const e of t.events) if (e.type === 'mirror' && !first.has(e.i)) first.set(e.i, e.t);
    const after = Math.max(0, ...first.values());
    for (const [c, r, tc] of t.cells) if (tc >= after) for (const d of [0, 1]) go([...ms, [c, r, d]]);
  })([]);
  return [...found.values()];
}

/** The same mirrors, whatever their order. */
export const sameMirrors = (a, b) => canon(a) === canon(b);

/*
 * A game: stages without end against a clock that the player earns (the owner, 2026-12-10, after a fixed five
 * stages left an expert nothing to reach for): it starts at 2:30; each stage lit gives 45 s back, 15 s more
 * when lit on the first Encender; an Encender that leaves stars dark costs 10 s, a hint 20 s, skipping the
 * stage for another of the same difficulty 30 s. The easy stages are lit in less than they give, the hard
 * ones take more, so the bank grows early and drains late, and the game ends on its own at 0:00. The score
 * is the stages lit; between two alike, the one who lit the last of them sooner.
 */
export const START_MS = 150000, LIT_MS = 45000, FIRST_TRY_MS = 15000, MISS_MS = 10000, HINT_MS = 20000, SKIP_MS = 30000;
/** The time a stage lit gives back, by how many times Encender was tapped on it. */
export const gainOf = tries => LIT_MS + (tries <= 1 ? FIRST_TRY_MS : 0);
/** The difficulty (the pool's tier) of the n-th stage to light, from 0: Fácil to Difícil one each, Experto and Maestro two each, then Leyenda, which stays. */
export const TIER_AT = [1, 2, 3, 4, 5, 5, 6, 6, 7];
export const tierFor = n => TIER_AT[Math.min(n, TIER_AT.length - 1)];
