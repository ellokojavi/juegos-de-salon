/**
 * Fotón's pool of levels (public/labs/photon/levels.js): every level has exactly one answer.
 *
 *   node tools/generators/photon-levels.mjs [seed=1]                  writes the pool (PER levels a tier)
 *   node tools/generators/photon-levels.mjs [seed=1] --only 6,7       draws only those tiers, keeping the pool's others as they are
 *   node tools/generators/photon-levels.mjs check                      re-verifies the pool
 *
 * Each level is built forwards from a working board: a lantern on the edge, the tier's prism and
 * wormholes, a few asteroids, then the mirrors one by one on cells the beam crosses, so the answer
 * exists. The stars go on that beam, never before its first bounce. Then the exact search of engine.js (`solve`) looks for another
 * way to light them all; while there is one, the level gets an asteroid on that other beam (or a star
 * it misses), until the answer is the only one. A level that needs too many asteroids is dropped.
 * Each tier draws DRAWS[tier] boards for every level it keeps and keeps the hardest (`hardness`); each tier
 * has its own random stream (seed × 1000 + tier), so changing one never reshuffles the others.
 */
import fs from 'node:fs';
import { COLS, ROWS, DX, DY, inside, trace, solve, sameMirrors, fixedMap } from '../../public/labs/photon/engine.js';

const OUT = new URL('../../public/labs/photon/levels.js', import.meta.url);
/** What each tier asks: its label is in rules.js (`difficulty`). */
export const TIERS = {
  1: { mirrors: 2, stars: [1, 2], rocks: [1, 5] },
  2: { mirrors: 4, stars: [2, 3], rocks: [2, 9], deadEnds: 120 },
  3: { mirrors: 5, stars: [2, 3], rocks: [2, 12], deadEnds: 340 },
  4: { mirrors: 5, stars: [3, 4], rocks: [2, 10], prism: 1, deadEnds: 361 },
  5: { mirrors: 5, stars: [3, 4], rocks: [3, 10], prism: 1, portal: 1, deadEnds: 390 },
  // Above Experto, for the game without end (the owner, 2026-12-10): Maestro, six mirrors with the prism and the
  // portals (~386 dead ends, as Experto's but one mirror more); Leyenda, six mirrors and two prisms (~672). Seven
  // mirrors took about ten times as long to draw, for no more dead ends. `stream` keeps the random stream each was
  // first drawn with (they were drawn as 7 and 6, then swapped once measured), so the pool regenerates the same.
  6: { mirrors: 6, stars: [3, 5], rocks: [3, 12], prism: 1, portal: 1, stream: 7 },
  7: { mirrors: 6, stars: [3, 4], rocks: [3, 12], prism: 2, stream: 6 },
};
/** How many levels each tier keeps: twelve, and more above Experto, where an expert spends the rest of the game. */
export const PER = { 1: 12, 2: 12, 3: 12, 4: 12, 5: 12, 6: 40, 7: 20 };
/**
 * How many boards each tier draws for every level it keeps. A tier with `deadEnds` keeps the twelve in a row
 * (by dead ends) whose average is closest to it; the others keep the hardest (`hardness`). The owner,
 * 2026-12-08: stages 1–3 climb, 4 and 5 a big challenge; then 120 dead ends for stage 2, a little under
 * stage 4's 361 for stage 3; stage 5 a little over stage 4, as the one the owner played and liked (~390).
 */
// (Leyenda's two prisms are rare: about one usable board in 20,000 tries, so it draws fewer)
const DRAWS = { 1: 25, 2: 25, 3: 120, 4: 150, 5: 160, 6: 40, 7: 25 };

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const K = (c, r) => c + r * COLS;

export function attempt(tier, rnd, spec = TIERS[tier]) {
  const pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  // The lantern on the edge, looking in
  const edge = [];
  for (let c = 0; c < COLS; c++) { edge.push([c, 0, 1], [c, ROWS - 1, 3]); }
  for (let r = 1; r < ROWS - 1; r++) { edge.push([0, r, 0], [COLS - 1, r, 2]); }
  const level = { tier, emitter: pick(edge), stars: [], rocks: [], prisms: [], portals: [], mirrors: spec.mirrors, solution: [] };
  const free = () => { const f = fixedMap(level), out = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!f.has(K(c, r))) out.push([c, r]); return out; };
  for (let p = 0; p < (spec.prism || 0); p++) {
    // on the beam the ones before make, so each is always in play (a second one on a branch the first splits off, or on)
    const cells = trace(level).cells.filter(([c, r, t]) => t >= 2 && !level.prisms.some(q => Math.abs(q[0] - c) + Math.abs(q[1] - r) <= 1));
    if (!cells.length) return null;
    const [c, r] = pick(cells); level.prisms.push([c, r, int(0, 1)]);
  }
  if (spec.portal) {
    const a = pick(trace(level).cells.filter(([, , t]) => t >= 1)); if (!a) return null;
    const far = free().filter(([c, r]) => Math.abs(c - a[0]) + Math.abs(r - a[1]) >= 3 && !(c === a[0] && r === a[1]));
    if (!far.length) return null;
    const b = pick(far); level.portals.push([a[0], a[1], b[0], b[1]]);
  }
  // The mirrors, each on the beam the ones before it make
  const ms = [];
  for (let i = 0; i < spec.mirrors; i++) {
    // after the last mirror the light meets, as solve() walks it: one before it would cut the others off
    const t = trace(level, ms), first = new Map();
    for (const e of t.events) if (e.type === 'mirror' && !first.has(e.i)) first.set(e.i, e.t);
    const after = Math.max(0, ...first.values());
    const cells = t.cells.filter(([c, r, tc]) => tc > after && !ms.some(m => m[0] === c && m[1] === r));
    if (!cells.length) return null;
    const [c, r] = pick(cells); ms.push([c, r, int(0, 1)]);
    if (trace(level, ms).live.length < ms.length) return null;
  }
  const t = trace(level, ms);
  if (t.events.some(e => e.type === 'loop' || e.type === 'back')) return null;
  if (spec.portal && !t.events.some(e => e.type === 'portal')) return null;
  if (t.cells.length < spec.mirrors * 2 + 3) return null;
  // No two mirrors side by side: the beam needs room to read
  for (const a of ms) for (const b of ms) if (a !== b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1) return null;
  level.solution = ms.map(m => [...m]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  // The stars on the beam: one on its last stretch, the others spread by when the light gets there
  const firstBounce = t.events.find(e => e.type === 'mirror' || e.type === 'prism')?.t ?? Infinity;
  const onBeam = t.cells.filter(([c, r, tc]) => tc > firstBounce && !ms.some(m => m[0] === c && m[1] === r)).sort((a, b) => a[2] - b[2]);
  if (!onBeam.length) return null;
  const want = int(...spec.stars);
  const last = onBeam[onBeam.length - 1];
  level.stars.push([last[0], last[1]]);
  const rest = onBeam.slice(0, -1);
  while (level.stars.length < want && rest.length) {
    const [c, r] = rest.splice(Math.floor(rnd() * rest.length), 1)[0];
    if (level.stars.some(s => Math.abs(s[0] - c) + Math.abs(s[1] - r) <= 1)) continue;
    level.stars.push([c, r]);
  }
  if (level.stars.length < spec.stars[0]) return null;
  // A few asteroids off the beam, for the look and to close ways
  const beam = new Set(t.cells.map(([c, r]) => K(c, r)));
  const off = () => free().filter(([c, r]) => !beam.has(K(c, r)) && !ms.some(m => m[0] === c && m[1] === r));
  for (let i = 0; i < spec.rocks[0]; i++) { const o = off(); if (!o.length) break; level.rocks.push(pick(o)); }
  // Until the answer is the only one
  for (let round = 0; round < 24; round++) {
    const sols = solve(level, 3);
    if (!sols.some(s => sameMirrors(s, ms))) return null;
    const other = sols.find(s => !sameMirrors(s, ms));
    if (!other) return level;
    const ot = trace(level, other), theirs = ot.cells.filter(([c, r]) => !beam.has(K(c, r)) && !ms.some(m => m[0] === c && m[1] === r));
    const mine = onBeam.filter(([c, r]) => !ot.cells.some(o => o[0] === c && o[1] === r) && !other.some(m => m[0] === c && m[1] === r)
      && !level.stars.some(s => s[0] === c && s[1] === r));
    if (mine.length && level.stars.length < spec.stars[1] && (rnd() < 0.25 || !theirs.length || level.rocks.length >= spec.rocks[1])) {
      const [c, r] = pick(mine); level.stars.push([c, r]);
    } else if (theirs.length && level.rocks.length < spec.rocks[1]) {
      const [c, r] = pick(theirs); level.rocks.push([c, r]);
    } else return null;
  }
  return null;
}

/**
 * How hard a board reads: every way to place up to its mirrors with the light touching all of them,
 * walked as solve() walks it. A way that lights all the stars but one is a dead end that looks like the
 * answer until the last mirror (the best measure of a good puzzle); the stretches of the answer's beam
 * with no star on them are guessed, not read; and the ways tried at all count a little.
 */
export function hardness(level) {
  const seen = new Set(), canon = ms => ms.map(m => m.join(',')).sort().join(';');
  let near = 0, nodes = 0;
  const need = level.stars.length;
  (function go(ms) {
    const k = canon(ms);
    if (seen.has(k)) return;
    seen.add(k);
    const t = trace(level, ms);
    if (t.live.length < ms.length) return;
    nodes++;
    if (!t.won && need > 1 && t.lit.length >= need - 1) near++;
    if (ms.length >= level.mirrors) return;
    const first = new Map();
    for (const e of t.events) if (e.type === 'mirror' && !first.has(e.i)) first.set(e.i, e.t);
    const after = Math.max(0, ...first.values());
    for (const [c, r, tc] of t.cells) if (tc >= after) for (const d of [0, 1]) go([...ms, [c, r, d]]);
  })([]);
  const ev = trace(level, level.solution).events, stretches = [0];
  for (const e of ev) { if (e.type === 'mirror' || e.type === 'prism' || e.type === 'portal') stretches.push(0); if (e.type === 'star') stretches[stretches.length - 1]++; }
  const silent = stretches.filter(n => !n).length;
  return { near, nodes, silent, score: near + 4 * silent + nodes / 200 };
}

function check(pool) {
  let bad = 0;
  for (const L of pool) {
    const sols = solve(L, 3);
    const ok = sols.length === 1 && sameMirrors(sols[0], L.solution) && trace(L, L.solution).won && !trace(L).won;
    if (!ok) { bad++; console.log(`✗ ${L.id}: ${sols.length} answers`); }
  }
  console.log(bad ? `${bad} levels fail` : `✓ ${pool.length} levels, one answer each`);
  return !bad;
}

if (process.argv[2] === 'check') {
  const { POOL } = await import(OUT.href);
  process.exit(check(POOL) ? 0 : 1);
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const seed = Number(process.argv[2]) || 1, pool = [], at = process.argv.indexOf('--only');
  const only = at > 0 ? process.argv[at + 1].split(',').map(Number) : null;
  const before = only ? (await import(OUT.href)).POOL : [];
  for (const tier of Object.keys(TIERS).map(Number)) {
    // a tier not asked for keeps its levels as they are (each tier draws from its own stream, so the result is the same)
    if (only && !only.includes(tier)) { pool.push(...before.filter(l => l.tier === tier)); continue; }
    const per = PER[tier];
    // each tier its own stream: a change to one tier never reshuffles the others
    const rnd = seeded(seed * 1000 + (TIERS[tier].stream ?? tier));
    const seen = new Set(), drawn = [];
    let tries = 0;
    while (drawn.length < per * DRAWS[tier]) {
      if (++tries > 12000000) throw new Error(`tier ${tier}: ${drawn.length} boards after ${tries} tries`);
      const L = attempt(tier, rnd);
      if (!L) continue;
      const sig = JSON.stringify([L.emitter, L.solution]);
      if (seen.has(sig)) continue;
      seen.add(sig);
      L.stars.sort((a, b) => a[1] - b[1] || a[0] - b[0]); L.rocks.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      drawn.push({ L, h: hardness(L) });
    }
    drawn.sort((a, b) => b.h.score - a.h.score);
    let kept = drawn.slice(0, per);
    const want = TIERS[tier].deadEnds;
    if (want) {
      const byNear = [...drawn].sort((a, b) => b.h.near - a.h.near), avg = w => w.reduce((s, d) => s + d.h.near, 0) / w.length;
      let best = null;
      for (let i = 0; i + per <= byNear.length; i++) { const w = byNear.slice(i, i + per); if (!best || Math.abs(avg(w) - want) < Math.abs(avg(best) - want)) best = w; }
      kept = best;
    }
    kept.forEach(({ L }, i) => pool.push({ id: `t${tier}-${i + 1}`, ...L }));
    const avg = k => (kept.reduce((s, d) => s + d.h[k], 0) / per).toFixed(1);
    console.log(`tier ${tier}: ${want ? `the ${per} nearest ${want} dead ends` : `the ${per} hardest`} of ${drawn.length} boards (${tries} tries): ${avg('near')} dead ends, ${avg('silent')} silent stretches, ${avg('nodes')} ways`);
  }
  if (!check(pool)) process.exit(1);
  const body = pool.map(L => '  ' + JSON.stringify(L)).join(',\n');
  fs.writeFileSync(OUT, `// Generated by tools/generators/photon-levels.mjs ${seed}: do not edit by hand. One answer each (engine.test.mjs).\nexport const POOL = [\n${body},\n];\n`);
  console.log(`wrote ${pool.length} levels`);
}
