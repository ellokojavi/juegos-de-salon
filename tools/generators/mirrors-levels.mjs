/**
 * Mirrors' pool of levels (public/labs/mirrors/levels.js): every level has exactly one answer.
 *
 *   node tools/generators/mirrors-levels.mjs [perTier=12] [seed=1]     writes the pool
 *   node tools/generators/mirrors-levels.mjs check                      re-verifies the pool
 *
 * Each level is built forwards from a working board: a lantern on the edge, the tier's prism and
 * wormholes, a few asteroids, then the mirrors one by one on cells the beam crosses, so the answer
 * exists. The stars go on that beam. Then the exact search of engine.js (`solve`) looks for another
 * way to light them all; while there is one, the level gets an asteroid on that other beam (or a star
 * it misses), until the answer is the only one. A level that needs too many asteroids is dropped.
 */
import fs from 'node:fs';
import { COLS, ROWS, DX, DY, inside, trace, solve, sameMirrors, fixedMap } from '../../public/labs/mirrors/engine.js';

const OUT = new URL('../../public/labs/mirrors/levels.js', import.meta.url);
/** What each tier asks: its label is in rules.js (`difficulty`). */
export const TIERS = {
  1: { mirrors: 1, stars: [1, 2], rocks: [1, 3] },
  2: { mirrors: 2, stars: [2, 3], rocks: [1, 5] },
  3: { mirrors: 3, stars: [3, 4], rocks: [2, 7] },
  4: { mirrors: 3, stars: [3, 5], rocks: [2, 7], prism: 1 },
  5: { mirrors: 4, stars: [4, 5], rocks: [3, 9], prism: 1, portal: 1 },
};

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const K = (c, r) => c + r * COLS;

function attempt(tier, rnd) {
  const spec = TIERS[tier], pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  // The lantern on the edge, looking in
  const edge = [];
  for (let c = 0; c < COLS; c++) { edge.push([c, 0, 1], [c, ROWS - 1, 3]); }
  for (let r = 1; r < ROWS - 1; r++) { edge.push([0, r, 0], [COLS - 1, r, 2]); }
  const level = { tier, emitter: pick(edge), stars: [], rocks: [], prisms: [], portals: [], mirrors: spec.mirrors, solution: [] };
  const free = () => { const f = fixedMap(level), out = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!f.has(K(c, r))) out.push([c, r]); return out; };
  if (spec.prism) {
    // on the first beam, so it is always in play
    const cells = trace(level).cells.filter(([, , t]) => t >= 2);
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
    const t = trace(level, ms), cells = t.cells.filter(([c, r]) => !ms.some(m => m[0] === c && m[1] === r));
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
  const onBeam = t.cells.filter(([c, r]) => !ms.some(m => m[0] === c && m[1] === r)).sort((a, b) => a[2] - b[2]);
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
    if (mine.length && level.stars.length < spec.stars[1] && (rnd() < 0.5 || !theirs.length || level.rocks.length >= spec.rocks[1])) {
      const [c, r] = pick(mine); level.stars.push([c, r]);
    } else if (theirs.length && level.rocks.length < spec.rocks[1]) {
      const [c, r] = pick(theirs); level.rocks.push([c, r]);
    } else return null;
  }
  return null;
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
  const per = Number(process.argv[2]) || 12, seed = Number(process.argv[3]) || 1, rnd = seeded(seed), pool = [];
  for (const tier of Object.keys(TIERS).map(Number)) {
    const seen = new Set();
    let tries = 0;
    for (let n = 0; n < per;) {
      if (++tries > 200000) throw new Error(`tier ${tier}: no level after ${tries} tries`);
      const L = attempt(tier, rnd);
      if (!L) continue;
      const sig = JSON.stringify([L.emitter, L.solution]);
      if (seen.has(sig)) continue;
      seen.add(sig);
      L.stars.sort((a, b) => a[1] - b[1] || a[0] - b[0]); L.rocks.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      pool.push({ id: `t${tier}-${++n}`, ...L });
    }
    console.log(`tier ${tier}: ${per} levels in ${tries} tries`);
  }
  if (!check(pool)) process.exit(1);
  const body = pool.map(L => '  ' + JSON.stringify(L)).join(',\n');
  fs.writeFileSync(OUT, `// Generated by tools/generators/mirrors-levels.mjs ${per} ${seed}: do not edit by hand. One answer each (engine.test.mjs).\nexport const POOL = [\n${body},\n];\n`);
  console.log(`wrote ${pool.length} levels`);
}
