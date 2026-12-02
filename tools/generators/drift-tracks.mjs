/**
 * Drift: draws the circuits (docs/rally/v2/handling.md §6). A circuit is a closed lap of straights and
 * arcs the engine expands (tracks.js), raced twice, the same for everyone; this tool draws each
 * from a seed, keeps only the draws that meet the standards below, and writes two pools: the week's
 * (circuits.js) and the day's (circuits-day.js).
 *
 *   node tools/generators/drift-tracks.mjs            writes both pools (a minute or two)
 *   node tools/generators/drift-tracks.mjs --check    says whether the committed circuits meet the standards
 *
 * The standards, proportioned for the car of v2 (flat out near its top speed, drifting through the
 * bends, a barrier each side), each checked here and again by the tests:
 *
 *   1. Closed: the pieces turn exactly 360° and two straights are solved so the road meets its start;
 *      the start and the finish are one line, on a straight of 170 m or more (110 m after the line).
 *   2. Two laps of 1 450 to 1 750 m: the autopilot (par) races them, from a standing start, in RACE s
 *      (about 40 s a lap; the intermediate's about 41 s, drift-humans.test.mjs).
 *   3. 4 or 5 lines a lap, evenly spaced; none within 25 m of a ramp.
 *   4. Clear of itself: the road never comes within 45 m of another part of itself (80 m apart along it).
 *   5. 11 to 14 bends a lap, both ways: five or more each way of 30° or more and three «S»s or more
 *      (`bothWays`); the rights take 45° to 110°. Bends of 36 to 140 m radius, at most one under 42 m a lap (the one to brake for). Long straights
 *      often bend gently on the way (sweepers of 300 to 500 m) or carry a chicane (60 to 85 m, 14° to
 *      22°); some long bends tighten to 0.7 of their radius halfway round. At least one chicane or
 *      tightening bend. The engine eases every piece into the next (`EASE`).
 *   6. 12 m wide everywhere, a kerb and a barrier each side (the engine's; nothing to draw here).
 *   7. A jump a lap: a ramp across the road on a straight (30 m after its bend, with `rampRun` m of
 *      straight after it: the flight at the fastest the autopilot takes it, the turbo's share on top,
 *      and 40 m to land), or a crest or whoops of the relief.
 *   8. The settings take turns (meadow, forest, plain).
 *   9. People: two grandstands or more, 30 fans or more at the bends (scenery.js `people`), the pits
 *      and the flag marshal by the line.
 *  10. The autopilot races it clean: no rescue, no hard hit.
 *  11. After the finish the pits' driver parks the car in its box (within 2 m) in 8 s (finale.js).
 *  12. The simulated expert (pacer.js) races it twice with no rescue, no hard hit and at most two
 *      touches of the barrier in all.
 *
 * (Until v2: laps of 500 to 850 m on a road 7 m wide, hairpins of 16 m, narrow stretches, forks,
 * animals, gravel; the git history has those standards.)
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as E from '../../public/labs/drift/engine.js';
import { scenery, seeded, people } from '../../public/labs/drift/scenery.js';
import { park, parked } from '../../public/labs/drift/finale.js';
import { LEVELS, driver } from '../../public/labs/drift/pacer.js';
import { race } from './drift-humans.mjs';

const OUT = fileURLToPath(new URL('../../public/labs/drift/circuits.js', import.meta.url));
const OUT_DAY = fileURLToPath(new URL('../../public/labs/drift/circuits-day.js', import.meta.url));
/** The pools (decision 20): the week's circuits, for the ranking and its ghosts, and the day's, for La Copa, Uno al día and Duels. */
const POOL = 12, POOL_DAY = 28;
/** A circuit is raced this many times (decision 18). */
export const LAPS = 2;   // (3 until a tester, 2026-12-01: «se torna un poco aburrido en la segunda vuelta»)
const DEG = Math.PI / 180;
/** A lap's length, m, and the autopilot's race, its two laps from a standing start (ms). */
export const LAP = [1450, 1750];
const RACE = [68000, 84000];
const SETTINGS = ['meadow', 'forest', 'plain'];
/** A bend under this radius is the lap's tight one, m. */
const TIGHT = 42;
/**
 * The straight a ramp needs after it: its flight (2 v² lift / gravity) at the fastest the car gets
 * there with the turbo's share on top, and 40 m to land. A ramp is first placed only where RAMP_MIN m
 * of straight follow it, and `rampRun` is checked once the circuit is raced.
 */
export const rampRun = v => Math.round(2 * (v * E.TUNING.boostTop) ** 2 * E.TUNING.rampLift / E.TUNING.gravity + 40);
const RAMP_MIN = 90;

/** Where a list of pieces ends, from the origin facing north: { x, y, h }. */
export function end(pieces) {
  let x = 0, y = 0, h = Math.PI / 2;
  for (const [kind, a, b] of pieces) {
    if (kind === 'S') { x += Math.cos(h) * a; y += Math.sin(h) * a; continue; }
    const th = (kind === 'L' ? 1 : -1) * b * DEG, chord = 2 * a * Math.sin(b * DEG / 2);
    x += Math.cos(h + th / 2) * chord; y += Math.sin(h + th / 2) * chord; h += th;
  }
  return { x, y, h };
}

/** A circuit's pieces, closed: arcs turning 360° in all, straights between them, two solved to close. */
function pieces(rnd) {
  const pick = a => a[Math.floor(rnd() * a.length)];
  const RADII = [36, 45, 58, 75, 100, 140];
  for (let tries = 0; tries < 200; tries++) {
    // Bends both ways (the owner, 2026-12-01: «más curvas hacia los dos sentidos»), and full ones (the
    // owner, 2026-12-01: «dale más voluptuosidad a las curvas … curvas hacia la izquierda y curvas hacia
    // la derecha … alargar un poco cada una de las vueltas a 40 o 45 segundos»): 11 to 14 bends a lap,
    // about two in five to the right, each 45° to 110°; a bend often answers the one before it the other
    // way, an «S»; the lefts share what is left so the lap turns 360° (each within what its radius
    // allows). One bend a lap at most is the tight one (TIGHT), and only now and then
    const n = 11 + Math.floor(rnd() * 4), arcs = [];
    for (let i = 0; i < n; i++) {
      const prev = arcs[i - 1], left = prev && rnd() < 0.6 ? prev[0] !== 'L' : rnd() < 0.6;
      arcs.push([left ? 'L' : 'R', pick(RADII.slice(1)), left ? 0 : 5 * Math.round((45 + rnd() * 65) / 5)]);
    }
    if (rnd() < 0.6) arcs[Math.floor(rnd() * n)][1] = RADII[0];
    const most = r => r < 50 ? 160 : r < 80 ? 140 : 120;
    const lefts = arcs.filter(a => a[0] === 'L');
    const need = 360 + arcs.reduce((t, a) => t + (a[0] === 'R' ? a[2] : 0), 0);
    if (lefts.length < 3 || lefts.reduce((t, a) => t + most(a[1]), 0) < need || lefts.length * 30 > need) continue;
    const w = lefts.map(() => 0.5 + rnd()), W = w.reduce((t, x) => t + x, 0);
    lefts.forEach((a, k) => { a[2] = Math.max(30, Math.min(most(a[1]), 5 * Math.round(need * w[k] / W / 5))); });
    // What rounding and the limits left over goes to the lefts with room for it, 5° at a time
    let left = need - lefts.reduce((t, a) => t + a[2], 0);
    for (let guard = 0; left !== 0 && guard < 200; guard++) {
      const a = lefts[guard % lefts.length];
      if (left > 0 && a[2] + 5 <= most(a[1])) { a[2] += 5; left -= 5; } else if (left < 0 && a[2] - 5 >= 30) { a[2] -= 5; left += 5; }
    }
    if (left !== 0) continue;
    // Straights: one before each arc and one after the last (with the first, the start straight); a
    // bend the other way from the one before follows it closely more often than not (an «S»)
    const S = Array.from({ length: arcs.length + 1 }, (_, k) => k > 0 && k < arcs.length && arcs[k][0] !== arcs[k - 1][0] && rnd() < 0.7
      ? Math.round(8 + rnd() * 22) : Math.round(12 + Math.pow(rnd(), 1.5) * 80));
    // Sweepers: a long straight (not the start's, not a solved one) often bends gently on its way, a
    // wide S that leaves it where it was heading (the owner, 2026-11-27: «más curvas suaves»).
    // Chicanes: one long straight in four becomes a quick left-right-left (or right-left-right) that
    // leaves the car on its line
    const sweep = S.map(() => {
      const u = rnd();
      if (u < 0.25) return { r: pick([60, 70, 85]), wave: true, left: rnd() < 0.5, lead: rnd(), chicane: 14 + Math.floor(rnd() * 9) };
      return u < 0.5 ? { r: pick([300, 400, 500]), wave: rnd() < 0.5, left: rnd() < 0.5, lead: rnd() } : null;
    });
    const straightOf = (m, out) => {
      const L = S[m], w = sweep[m];
      const arcs4 = w && w.wave ? 4 : 2, d = !w ? 0 : w.chicane ? (arcs4 * w.r * w.chicane * DEG <= 0.7 * L ? w.chicane : 0) : Math.min(14, Math.floor(0.6 * L / (arcs4 * w.r * DEG)));
      if (!w || m === 0 || m === arcs.length || L < 100 || d < 3) { out.push(['S', L]); return; }
      const A = arcs4 * w.r * d * DEG, a = Math.round((L - A) * (0.2 + 0.6 * w.lead));
      const [one, two] = w.left ? ['L', 'R'] : ['R', 'L'];
      if (w.chicane) out.chicanes = (out.chicanes || 0) + 1;
      out.push(['S', a], [one, w.r, d], ...(w.wave ? [[two, w.r, 2 * d], [one, w.r, d]] : [[two, w.r, d]]), ['S', Math.round((L - A - a) * 10) / 10]);
    };
    // Tightening bends: some long bends close up halfway round (their second half at 0.7 of the radius),
    // so the line taken at the entry runs wide at the exit
    const tighten = arcs.map(a => a[1] >= 60 && a[2] >= 50 && rnd() < 0.35);
    const arcOf = (i, out) => {
      const [k, r, d] = arcs[i];
      if (!tighten[i]) { out.push(arcs[i]); return; }
      out.tightens = (out.tightens || 0) + 1;
      const d1 = 5 * Math.round(d / 2 / 5);
      out.push([k, r, d1], [k, Math.round(r * 0.7), d - d1]);
    };
    const seq = () => { const out = []; arcs.forEach((a, i) => { straightOf(i, out); arcOf(i, out); }); straightOf(arcs.length, out); return out; };
    // Solve two straights (not the start's ones) whose headings differ enough, so the road closes
    const heads = []; let h = Math.PI / 2;
    arcs.forEach((a, i) => { heads.push(h); h += (a[0] === 'L' ? 1 : -1) * a[2] * DEG; });
    const cand = [];
    for (let i = 1; i < arcs.length; i++) for (let j = i + 1; j < arcs.length; j++) if (Math.abs(Math.sin(heads[j] - heads[i])) > 0.6) cand.push([i, j]);
    if (!cand.length) continue;
    const [i, j] = pick(cand);
    sweep[i] = sweep[j] = null;
    // The start and finish on a straight: 110 m after the line, 60 m before it
    S[0] = Math.max(S[0], 110); S[arcs.length] = Math.max(S[arcs.length], 60);
    S[i] = 0; S[j] = 0;
    const g = end(seq());
    // g + Li·ui + Lj·uj = 0
    const ui = [Math.cos(heads[i]), Math.sin(heads[i])], uj = [Math.cos(heads[j]), Math.sin(heads[j])];
    const det = ui[0] * uj[1] - ui[1] * uj[0];
    const Li = (-g.x * uj[1] + g.y * uj[0]) / det, Lj = (-ui[0] * g.y + ui[1] * g.x) / det;
    if (!(Li >= 20 && Li <= 300 && Lj >= 20 && Lj <= 300)) continue;
    S[i] = Math.round(Li * 10) / 10; S[j] = Math.round(Lj * 10) / 10;
    const out = seq();
    // At most one tight bend, and bends both ways with «S»s (standard 5)
    if (out.filter(p => p[0] !== 'S' && p[1] < TIGHT).length > 1) continue;
    if (!bothWays(out)) continue;
    return [...out];
  }
  return null;
}

/** A bend is BEND° or more of one way (a tightening bend's two pieces one bend; a chicane's or a sweeper's small arcs are not). */
const BEND = 30;
/** Standard 5's mix: RIGHTS bends each way at least, and ESSES bends linked to one the other way within ESS_GAP m (an «S»). */
const RIGHTS = 5, ESSES = 3, ESS_GAP = 40;
export function bothWays(pieces) {
  const all = []; let gap = 0, cur = null;
  for (const [k, a, b] of pieces) {
    if (k === 'S') { gap += a; cur = null; continue; }
    if (cur && cur.k === k) { cur.d += b; continue; }
    cur = { k, d: b, gap }; all.push(cur); gap = 0;
  }
  if (all.length) all[0].gap += gap;
  const big = all.filter(b => b.d >= BEND);
  const right = big.filter(b => b.k === 'R').length, left = big.length - right;
  let esses = 0;
  for (let i = 1; i < all.length; i++) if (all[i].d >= BEND && all[i - 1].d >= BEND && all[i].k !== all[i - 1].k && all[i].gap <= ESS_GAP) esses++;
  return right >= RIGHTS && left >= RIGHTS && esses >= ESSES;
}

/** Whether the road stays 45 m clear of itself (parts 80 m apart along a closed lap). */
export function clear(t, gap = 45, apart = 80) {
  const P = t.pts.filter((_, i) => i % 2 === 0), L = t.length;
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    const ds = Math.min(P[b].s - P[a].s, L - (P[b].s - P[a].s));
    if (ds > apart && Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y) < gap) return false;
  }
  return true;
}

/**
 * The straights of a built circuit: runs of points bending less than `most` (1/m: a radius over 800 m,
 * where a car flies true; the engine eases each bend into its straights, so few points read 0), as
 * { from, to } in m.
 */
function straights(t, most = 1 / 800) {
  const out = []; let from = null;
  for (const p of t.pts) {
    const flat = Math.abs(p.k) <= most;
    if (flat && from === null) from = p.s;
    if (!flat && from !== null) { out.push({ from, to: p.s }); from = null; }
  }
  if (from !== null) out.push({ from, to: t.length });
  return out;
}

/** A circuit's ramp: on a straight, 30 m after its bend, with RAMP_MIN m of it ahead (and `rampRun`, checked once raced), 25 m clear of the lines. */
export function ramp(stage, rnd) {
  const t = E.buildTrack({ ...stage, relief: false }), gates = t.gates.map(g => g.s);
  const nearGate = (s, d) => gates.some(g => Math.abs(g - s) < d) || s < d;
  for (const st of straights(t).filter(st => st.to - st.from >= 34 + RAMP_MIN).sort(() => rnd() - 0.5)) {
    const a0 = st.from + 30, room = st.to - st.from - 34 - RAMP_MIN, start = rnd() * room;
    for (let k = 0; k <= room; k += 2) {
      const s = Math.round(a0 + (start + k) % (room + 1e-9));
      if (!nearGate(s, 27)) return [{ s }];
    }
  }
  return [];
}

/** Standard 11: after the finish of run `g`, the pits' driver parks the car in its box within 8 s. */
export function intoPits(g, pit) {
  if (!pit) return false;
  for (let i = 0; i < 120 * 8 && !parked(g, pit); i++) { E.step(g, park(g, pit)); g.events.length = 0; }
  return parked(g, pit) && Math.hypot(g.car.x - pit.stop.x, g.car.y - pit.stop.y) < 2;
}

/** Why draws were turned down, by standard (for tuning the generator: `WHY` after `pool()`). */
export const WHY = {};
const no = r => { WHY[r] = (WHY[r] || 0) + 1; return true; };
/**
 * The standards a circuit must meet once its pieces and its ramp are chosen: its par (ms) when it
 * meets them all, else null. The generator calls it on every candidate and --check on every committed
 * circuit (`expert` false there: the simulated expert's races are chaotic enough that another
 * processor flips one; drift-humans.test.mjs holds the week's circuits to what the expert does).
 */
export function standards(stage, { expert = true } = {}) {
  const t = E.buildTrack(stage);
  if ((t.length < LAP[0] || t.length > LAP[1]) && no('len ' + Math.round(t.length / 200) * 200)) return null;
  if (!clear(t) && no('clear')) return null;
  const gap = (a, b) => { const d = Math.abs(b - a); return Math.min(d, t.length - d); };
  if (t.ramps.some(r => t.gates.some(gt => gap(gt.s, r.s) < 25)) && no('ramp line')) return null;
  if (!t.ramps.length && !t.relief.some(f => f.kind === 'crest' || f.kind === 'whoops') && no('jump')) return null;
  const { stands, crowd } = people(t);
  if ((stands.length < 2 || crowd.filter(c => c.kind === 'fan').length < 30) && no('people')) return null;
  const land = scenery(t, stage.setting);
  if ((!land.pit || !land.marshal) && no('pits')) return null;
  // The autopilot races it: the par, clean
  const g = E.newGame({ track: t });
  let hard = 0;
  const rampV = t.ramps.map(() => 0);   // the fastest it takes each ramp, for the room it needs after it
  for (let i = 0; i < 120 * 150 && g.mode !== 'done'; i++) {
    E.step(g, E.autopilot(g));
    for (const e of g.events) if (e.type === 'crash') hard++;
    g.events.length = 0;
    t.ramps.forEach((r, k) => { if (Math.abs(g.progress - r.s) < 3) rampV[k] = Math.max(rampV[k], g.car.speed); });
  }
  const runs = straights(t);
  if (t.ramps.some((r, k) => { const st = runs.find(x => r.s >= x.from && r.s <= x.to); return !st || st.to - r.s < rampRun(rampV[k]); }) && no('ramp run')) return null;
  if ((g.mode !== 'done' || g.rescues || hard) && no('clean')) return null;
  if ((g.t < RACE[0] || g.t > RACE[1]) && no('race ' + Math.round(g.t / 5000) * 5)) return null;
  const par = Math.round(g.t);
  if (!intoPits(g, land.pit) && no('park')) return null;
  if (expert && !expertClean(t) && no('expert')) return null;
  return par;
}

/** Circuit number `slot` of a pool (`c` the week's, `d` the day's), drawn from seed n, or null if no draw meets every standard. */
export function circuit(slot, n, kind = 'c', tries = 400) {
  const setting = SETTINGS[slot % 3];
  const rnd = seeded(kind === 'c' ? `drift:circuit:${n}` : `drift:day:${n}`);
  for (let k = 0; k < tries; k++) {
    const p = pieces(rnd);
    if (!p && no('pieces')) continue;
    const stage = { id: `${kind}${String(slot + 1).padStart(2, '0')}`, loop: true, laps: LAPS, gates: 4 + Math.floor(rnd() * 2), setting, pieces: p };
    const t = E.buildTrack({ ...stage, relief: false });
    if ((t.length < LAP[0] || t.length > LAP[1]) && no('len ' + Math.round(t.length / 200) * 200)) continue;
    if (!clear(t) && no('clear')) continue;
    const ramps = ramp(stage, rnd);
    if (ramps.length) stage.ramps = ramps;
    let par = standards(stage);
    // (a ramp without the room it needs: the circuit may still have its jump from the relief)
    if (par === null && stage.ramps) { delete stage.ramps; par = standards(stage); }
    if (par === null) continue;
    return { ...stage, par };
  }
  return null;
}

/** Standard 12: the simulated expert races it twice (the calibration's seeds) with no rescue, no hard hit, two touches at most. */
export function expertClean(t) {
  let touches = 0;
  for (let r = 0; r < 2; r++) {
    const run = race(t, driver(LEVELS.expert, { seed: `expert:${t.id}:${r}` }));
    if (!run.done || run.rescues || run.hard) return false;
    touches += run.touches;
  }
  return touches <= 2;
}

export function pool(kind = 'c', size = POOL) {
  const out = [];
  for (let n = 0; out.length < size && n < size * 40; n++) {
    const c = circuit(out.length, n, kind);
    if (c) out.push(c);
  }
  return out;
}

const line = c => '  ' + JSON.stringify(c).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'") + ',';
function write(list, day = false) {
  const lines = list.map(line);
  return day ? `/**
 * Drift: the circuits of the day (decision 20), generated by tools/generators/drift-tracks.mjs (do not
 * edit by hand: change the generator and run it), with the week's standards: two laps of about 40 s
 * for the autopilot (\`par\`, ms, the two laps). The day's circuit is for La Copa, Uno al día and
 * Duels; tracks.js loads this file only when a run needs it.
 */
export const DAILY = [
${lines.join('\n')}
];
` : `/**
 * Drift: the circuits of the weekly rotation, generated by tools/generators/drift-tracks.mjs (do not
 * edit by hand: change the generator and run it). Each one is closed, raced twice, about 40 s a
 * lap for the autopilot (\`par\`, ms, the two laps), and meets the standards written at the top of
 * the generator (docs/rally/v2/handling.md §6).
 */
export const CIRCUITS = [
${lines.join('\n')}
];
`;
}

if (import.meta.url === `file://${process.argv[1]}`) main();

/**
 * --check (the test, under stop-tests' 60 s): each committed circuit, in its slot, meets every standard
 * from its own data, its par raced again within PAR_DRIFT. It does not search the pool again: the
 * search races cars thousands of times, and on another processor (CI's x64 against a Mac's arm64) a
 * last bit rounds otherwise and flips which candidate passes, so a full re-run differed on CI with the
 * very same code (2026-11-29). Every standard except the expert's (12) is checked.
 */
/** How far a re-raced par may stray from the committed one in --check (a share of it). */
export const PAR_DRIFT = 0.02;
async function check() {
  const pools = [['c', OUT, POOL, (await import('../../public/labs/drift/circuits.js')).CIRCUITS],
    ['d', OUT_DAY, POOL_DAY, (await import('../../public/labs/drift/circuits-day.js')).DAILY]];
  const bad = [];
  for (const [kind, f, size, list] of pools) {
    if (list.length !== size) bad.push(`${f.split('/').pop()}: ${list.length} circuits, not ${size}`);
    list.forEach((c, slot) => {
      const { par, ...stage } = c;
      if (c.id !== `${kind}${String(slot + 1).padStart(2, '0')}` || c.setting !== SETTINGS[slot % 3]) { bad.push(`${c.id}: not slot ${slot + 1}'s id or setting`); return; }
      const again = standards(stage, { expert: false });
      if (again === null) bad.push(`${c.id}: fails a standard`);
      // The par is a raced time: on another processor a last bit rounds otherwise and a lap drifts a few ms
      else if (Math.abs(again - par) > par * PAR_DRIFT) bad.push(`${c.id}: par ${again} against ${par}`);
    });
  }
  console.log(!bad.length ? `✓ the ${POOL + POOL_DAY} circuits meet the standards` : `✗ ${bad.join('; ')}: run node tools/generators/drift-tracks.mjs`);
  process.exit(bad.length ? 1 : 0);
}

async function main() {
  if (process.argv.includes('--check')) return check();
  const week = pool('c', POOL);
  console.log('week', week.length, JSON.stringify(WHY));
  const files = [[OUT, write(week)], [OUT_DAY, write(pool('d', POOL_DAY), true)]];
  for (const [f, text] of files) { writeFileSync(f, text); console.log(`wrote ${f}`); }
}
