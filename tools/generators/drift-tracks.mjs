/**
 * Drift: draws the circuits (docs/rally/v2/handling.md §6). A circuit is a closed lap of straights and
 * arcs the engine expands (tracks.js), raced twice, the same for everyone; this tool draws each
 * from a seed, keeps only the draws that meet the standards below, and writes the week's pool
 * (circuits.js; La Copa, Uno al día and Duels race any course at random, tracks.js randomCourse); and, the special stages (specials.js): roads
 * from A to B raced once, with the same standards but the closing and the pits (the rally turn, 2026-12-01).
 *
 *   node tools/generators/drift-tracks.mjs            writes the pools (a minute or two)
 *   node tools/generators/drift-tracks.mjs --check    says whether the committed circuits meet the standards
 *   node tools/generators/drift-tracks.mjs --par      races the committed circuits again and writes only their pars
 *
 * The standards, proportioned for the car of v2 (flat out near its top speed, drifting through the
 * bends, a barrier each side), each checked here and again by the tests:
 *
 *   1. Closed: the pieces turn exactly 360° and two straights are solved so the road meets its start;
 *      every other circuit of a pool is mirrored, so half run clockwise (`mirror`);
 *      the start and the finish are one line, on a straight of 170 m or more (110 m after the line).
 *   2. Two laps of 1 500 to 2 150 m: the autopilot (par) races them, from a standing start, in RACE s
 *      (about 45 s a lap; an average player's race 1.5 to 2 minutes, the owner, 2026-12-05).
 *   3. 4 or 5 lines a lap, evenly spaced; none within 25 m of a ramp.
 *   4. Clear of itself: the road never comes within 45 m of another part of itself (80 m apart along it).
 *   5. 9 to 13 bends a lap (11 to 14 until the rally turn, which gave the lap its hairpin, its chicane
 *      and its sweeper instead), both ways: five or more each way of 30° or more and three «S»s or more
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
 *  13. Its own: three or more of a hairpin (one bend, either way, of 165° to 180° at HAIRPIN m, the
 *      one every driver brakes for), a chicane, a sweeper (a straight made long enough to carry it), a
 *      bridge (`narrow`: the road eases to 8 m), a ford on a dirt road (`fords`) and a ramp (`features`).
 *      A bridge and a ford stand on a straight stretch, away from the start, the lines, the ramp's
 *      landing and each other (`extras`).
 *  A special stage: 3 300 to 3 550 m, as long as a circuit's two laps (2 500 to 3 100 m until the one
 *  course a week, D-632: the expert raced it about as fast as a circuit), 6 or 7 lines, two boost pads
 *  or more, its finish SPECIAL_RUNOUT m before its end, where the car stops on its road; every standard
 *  above but 1 and 11. `--special` draws the special stages alone, the circuits left as they are.
 *
 * (Until v2: laps of 500 to 850 m on a road 7 m wide, hairpins of 16 m, narrow stretches, forks,
 * animals, gravel; the git history has those standards.)
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as E from '../../public/drift/engine.js';
import { scenery, seeded, people, lakeOf, SETTINGS as LOOKS } from '../../public/drift/scenery.js';
import { park, parked } from '../../public/drift/finale.js';
import { LEVELS, driver } from '../../public/drift/pacer.js';
import { race } from './drift-humans.mjs';
import { difficultyOf, outside } from './drift-difficulty.mjs';
import { paceNotes } from '../../public/drift/notes.js';
import { PROFILES, PROFILE_OF, VENUES, measure, breaks } from '../../public/drift/profiles.js';

const OUT = fileURLToPath(new URL('../../public/drift/circuits.js', import.meta.url));
const OUT_SPECIAL = fileURLToPath(new URL('../../public/drift/specials.js', import.meta.url));
const OUT_VENUES = fileURLToPath(new URL('../../public/drift/circuits-venues.js', import.meta.url));
/** The week's circuits, for the ranking and its ghosts (the day's pool of decision 20 went on 2026-12-05). */
const POOL = 12;
/** The special stages (the rally turn, 2026-12-01: a road from A to B, raced once, a trial in the lab). */
const POOL_SPECIAL = 3;
/** A special stage's length, m, the autopilot's time over it, ms, and the road it keeps past its finish to stop on, m. */
export const SPECIAL = [4150, 4550];   // (3 300 to 3 550 until the circuits' laps grew, 2026-12-05: a stage races as long as a circuit)
const SPECIAL_RACE = [86000, 108000];
export const SPECIAL_RUNOUT = 100;
/** The hairpin's radius, m: the one bend a lap that every driver brakes for (a drift holds 26 m/s round it). */
export const HAIRPIN = 26;
/** A circuit is raced this many times (decision 18). */
export const LAPS = 2;   // (3 until a tester, 2026-12-01: «se torna un poco aburrido en la segunda vuelta»)
const DEG = Math.PI / 180;
/** A lap's length, m, and the autopilot's race, its two laps from a standing start (ms). */
export const LAP = [1500, 2150];   // (1 450 to 1 750 until the owner, 2026-12-05: «una carrera promedio dure entre 1.5 y 2 minutos»)
const RACE = [78000, 104000];   // the autopilot's two laps: an average player's race, about 1.15 × it, 90 to 120 s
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
function pieces(rnd, open = false) {
  const pick = a => a[Math.floor(rnd() * a.length)];
  const RADII = [36, 45, 58, 75, 100, 140];
  for (let tries = 0; tries < 200; tries++) {
    // Bends both ways (the owner, 2026-12-01: «más curvas hacia los dos sentidos»), and full ones (the
    // owner, 2026-12-01: «dale más voluptuosidad a las curvas … curvas hacia la izquierda y curvas hacia
    // la derecha … alargar un poco cada una de las vueltas a 40 o 45 segundos»): 11 to 14 bends a lap,
    // about two in five to the right, each 45° to 110°; a bend often answers the one before it the other
    // way, an «S»; the lefts share what is left so the lap turns 360° (each within what its radius
    // allows). One bend a lap at most is the tight one (TIGHT), and only now and then
    // An open stage (`open`: a road from A to B) is as long as two laps, with twice the bends, and
    // closes on nothing: every bend takes its own angle, and the road only has to stay clear of itself
    const n = open ? 26 + Math.floor(rnd() * 7) : 9 + Math.floor(rnd() * 4), arcs = [];
    for (let i = 0; i < n; i++) {
      const prev = arcs[i - 1], left = prev && rnd() < 0.6 ? prev[0] !== 'L' : rnd() < (open ? 0.5 : 0.6);
      arcs.push([left ? 'L' : 'R', pick(RADII.slice(1)), left && !open ? 0 : 5 * Math.round((45 + rnd() * 65) / 5)]);
    }
    if (rnd() < 0.6) arcs[Math.floor(rnd() * n)][1] = RADII[0];
    // The hairpin (the rally turn, 2026-12-01: «horquilla de 180° que obligue a frenar»): on most laps
    // one bend, either way, turns 165° to 180° at HAIRPIN m. Its angle is its own: a left one is not
    // one of the lefts that share what closes the lap
    const hair = rnd() < 0.7 ? arcs[1 + Math.floor(rnd() * (n - 2))] : null;
    if (hair) { hair[1] = HAIRPIN; hair[2] = 165 + 5 * Math.floor(rnd() * 4); }
    const most = r => r < 50 ? 160 : r < 80 ? 140 : 120;
    if (!open) {
      const lefts = arcs.filter(a => a[0] === 'L' && a !== hair);
      const need = 360 + arcs.reduce((t, a) => t + (a[0] === 'R' ? a[2] : a === hair ? -a[2] : 0), 0);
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
    }
    // Straights: one before each arc and one after the last (with the first, the start straight); a
    // bend the other way from the one before follows it closely more often than not (an «S»)
    const S = Array.from({ length: arcs.length + 1 }, (_, k) => k > 0 && k < arcs.length && arcs[k][0] !== arcs[k - 1][0] && rnd() < 0.7
      ? Math.round(8 + rnd() * 22)
      // (one straight in five is a long one, 100 to 190 m: until 2026-12-01 none passed 92 m, so no
      // sweeper and no chicane, which need 100 m, was ever drawn)
      : rnd() < 0.1 ? Math.round(100 + rnd() * 90) : Math.round(12 + Math.pow(rnd(), 1.5) * 80));
    // Sweepers: a long straight (not the start's, not a solved one) often bends gently on its way, a
    // wide S that leaves it where it was heading (the owner, 2026-11-27: «más curvas suaves»).
    // Chicanes: one long straight in four becomes a quick left-right-left (or right-left-right) that
    // leaves the car on its line
    const chicaneOf = () => ({ r: pick([60, 70, 85]), wave: true, left: rnd() < 0.5, lead: rnd(), chicane: 14 + Math.floor(rnd() * 9) });
    const sweeperOf = () => ({ r: pick([300, 400, 500]), wave: rnd() < 0.5, left: rnd() < 0.5, lead: rnd() });
    const sweep = S.map(() => { const u = rnd(); return u < 0.25 ? chicaneOf() : u < 0.5 ? sweeperOf() : null; });
    // Most laps are given one of each on purpose (the rally turn, 2026-12-01: «chicana», «curva larga a
    // fondo»): a straight made long enough to carry it, kept out of the two that are solved to close the lap
    const forced = [];
    for (const [chance, make, len] of [[0.5, chicaneOf, () => 125 + Math.round(rnd() * 30)], [0.5, sweeperOf, () => 140 + Math.round(rnd() * 50)]]) {
      const m = 1 + Math.floor(rnd() * (arcs.length - 1));
      if (rnd() < chance && !forced.includes(m)) { forced.push(m); S[m] = len(); sweep[m] = make(); }
    }
    // Room out of every slow bend (the owner, 2026-12-05: «al menos 120 m de recta tras cada curva lenta»):
    // the straight after a bend under SLOW_EXIT m is EXIT_RUN m or more, plain (no chicane, no sweeper), so its
    // exit pad (pickups.js) has the room to push; on a circuit the last straight closes the lap and is left
    const roomy = new Set();
    arcs.forEach((a, k) => { if (a[1] < SLOW_EXIT && (open || k + 1 < arcs.length)) { S[k + 1] = Math.max(S[k + 1], EXIT_RUN + Math.round(rnd() * 15)); sweep[k + 1] = null; roomy.add(k + 1); } });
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
    if (open) {
      // 110 m after the start; the finish 60 m into a last straight that keeps SPECIAL_RUNOUT m past it to stop on
      S[0] = Math.max(S[0], 110); S[arcs.length] = 60 + SPECIAL_RUNOUT;
      const out = seq();
      if (out.filter(p => p[0] !== 'S' && p[1] < TIGHT && p[1] !== HAIRPIN).length > 1) continue;
      return [...out];
    }
    // Solve two straights (not the start's ones) whose headings differ enough, so the road closes
    const heads = []; let h = Math.PI / 2;
    arcs.forEach((a, i) => { heads.push(h); h += (a[0] === 'L' ? 1 : -1) * a[2] * DEG; });
    const cand = [];
    for (let i = 1; i < arcs.length; i++) for (let j = i + 1; j < arcs.length; j++) if (!open && !forced.includes(i) && !forced.includes(j) && Math.abs(Math.sin(heads[j] - heads[i])) > 0.6) cand.push([i, j]);
    if (!open && !cand.length) continue;
    const [i, j] = open ? [0, 0] : pick(cand);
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
    if (out.filter(p => p[0] !== 'S' && p[1] < TIGHT && p[1] !== HAIRPIN).length > 1) continue;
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
    const ds = t.loop ? Math.min(P[b].s - P[a].s, L - (P[b].s - P[a].s)) : P[b].s - P[a].s;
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
  // (on an open stage, none over its last stretch: the car lands before the finish and its run-out)
  const nearGate = (s, d) => gates.some(g => Math.abs(g - s) < d) || s < d || (!t.loop && s > t.length - SPECIAL_RUNOUT - 220);
  for (const st of straights(t).filter(st => st.to - st.from >= 34 + RAMP_MIN).sort(() => rnd() - 0.5)) {
    const a0 = st.from + 30, room = st.to - st.from - 34 - RAMP_MIN, start = rnd() * room;
    for (let k = 0; k <= room; k += 2) {
      const s = Math.round(a0 + (start + k) % (room + 1e-9));
      if (!nearGate(s, 27)) return [{ s }];
    }
  }
  return [];
}

/** A circuit the other way round: every bend mirrored, so the lap runs clockwise (the rally turn, 2026-12-01: every circuit ran anticlockwise). */
export const mirror = pieces => pieces.map(([k, a, b]) => (k === 'S' ? [k, a] : [k === 'L' ? 'R' : 'L', a, b]));

/**
 * A stage's ford and its bridge (the rally turn, 2026-12-01: «un tramo angosto (puente) y un vado con
 * agua»): `{ fords, narrow }`, each a list of one or none. Both stand on a straight stretch, away from
 * the start and its pits, the lines, the ramp and its landing, and from each other. A ford only on a
 * dirt road (scenery.js `surface`): no water runs across a paved one. The bridge is EXTRA.bridge m
 * long, the ford the engine's own length.
 */
const EXTRA = { from: 260, end: 140, gate: 45, ramp: [70, 170], apart: 150, bridge: 44, fordRun: 50, bridgeRun: 80 };
export function extras(stage, rnd) {
  const t = E.buildTrack({ ...stage, relief: false }), out = {};
  const gap = (a, b) => { const d = Math.abs(a - b); return t.loop ? Math.min(d, t.length - d) : d; };
  const taken = [];
  const ok = s => s > EXTRA.from && s < t.length - EXTRA.end - (t.loop ? 0 : SPECIAL_RUNOUT)
    && t.gates.every(g => gap(g.s, s) > EXTRA.gate) && t.ramps.every(r => s < r.s - EXTRA.ramp[0] || s > r.s + EXTRA.ramp[1])
    && taken.every(x => gap(x, s) > EXTRA.apart);
  // (the bridge where the road runs straight; the ford also on a gentle bend)
  const spot = (run, most = 1 / 300) => {
    for (const st of straights(t, most).filter(st => st.to - st.from >= run).sort(() => rnd() - 0.5)) {
      const s = Math.round((st.from + st.to) / 2);
      if (ok(s)) { taken.push(s); return s; }
    }
    return null;
  };
  if (rnd() < 0.7) { const s = spot(EXTRA.bridgeRun); if (s !== null) out.narrow = [{ s, len: EXTRA.bridge }]; }
  if (LOOKS[stage.setting]?.surface === 'dirt' && rnd() < 0.8) { const s = spot(EXTRA.fordRun, 1 / 130); if (s !== null) out.fords = [{ s }]; }
  return out;
}

/** Standard 11: after the finish of run `g`, the pits' driver parks the car in its box within 8 s. */
export function intoPits(g, pit) {
  if (!pit) return false;
  for (let i = 0; i < 120 * 8 && !parked(g, pit); i++) { E.step(g, park(g, pit)); g.events.length = 0; }
  return parked(g, pit) && Math.hypot(g.car.x - pit.stop.x, g.car.y - pit.stop.y) < 2;
}

/**
 * What makes a stage its own (standard 13), from its data: 'hairpin', 'chicane' (arcs of one radius
 * turning one way then the other with no straight between), 'sweeper' (the same at 300 m or more),
 * 'bridge', 'ford', 'ramp'.
 */
export function features(stage) {
  const out = new Set(), P = stage.pieces;
  for (let i = 0; i < P.length; i++) {
    const [k, r] = P[i], next = P[i + 1];
    if (k === 'S') continue;
    if (r === HAIRPIN) out.add('hairpin');
    if (next && next[0] !== 'S' && next[0] !== k && next[1] === r) out.add(r >= 300 ? 'sweeper' : 'chicane');
  }
  if (stage.narrow?.length) out.add('bridge');
  if (stage.fords?.length) out.add('ford');
  if (stage.ramps?.length) out.add('ramp');
  return [...out];
}
/** A stage has this many of them at least. */
export const FEATURES = 3;
/** The boost pads a circuit's lap has at least (pickups.js; 2026-12-05). */
export const PADS = 3;
/** A bend under SLOW_EXIT m (the pads' slow bends, pickups.js SLOW) opens onto EXIT_RUN m of straight or more. */
export const SLOW_EXIT = 50, EXIT_RUN = 110;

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
  const [LEN, TIME] = t.loop ? [LAP, RACE] : [SPECIAL, SPECIAL_RACE];
  if (features(stage).length < FEATURES && no('plain')) return null;
  if ((t.length < LEN[0] || t.length > LEN[1]) && no('len ' + Math.round(t.length / 200) * 200)) return null;
  if (!clear(t) && no('clear')) return null;
  // (a stage's boost pads, two or more: pickups.js places them where the road lets a push end clear)
  if (!t.loop && t.pickups.length < 2 && no('pads')) return null;
  // (a circuit's, PADS a lap or more: the slow bends open onto room for an exit pad; the owner, 2026-12-05,
  // «regenerar los circuitos … con al menos 120 m de recta tras cada curva lenta», so a pad is worth taking)
  if (t.loop && t.pickups.length < PADS && no('pads')) return null;
  // (and inside its profile's rules, profiles.js: what profiles.test.mjs holds every circuit to)
  if (t.loop && breaks(PROFILE_OF[stage.setting], measure(t)).length && no('profile')) return null;
  const gap = (a, b) => { const d = Math.abs(b - a); return t.loop ? Math.min(d, t.length - d) : d; };
  if (t.ramps.some(r => t.gates.some(gt => gap(gt.s, r.s) < 25)) && no('ramp line')) return null;
  if (!t.ramps.length && !t.relief.some(f => f.kind === 'crest' || f.kind === 'whoops') && no('jump')) return null;
  const { stands, crowd } = people(t);
  if ((stands.length < 2 || crowd.filter(c => c.kind === 'fan').length < 30) && no('people')) return null;
  const land = scenery(t, stage.setting);
  // (an open stage has no pits: its car stops on the road past the finish)
  if (t.loop && (!land.pit || !land.marshal) && no('pits')) return null;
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
  if ((g.t < TIME[0] || g.t > TIME[1]) && no('race ' + Math.round(g.t / 5000) * 5)) return null;
  const par = Math.round(g.t);
  if (t.loop && !intoPits(g, land.pit) && no('park')) return null;
  // An open stage: the car stops on the road it has left (the engine brakes it past the finish)
  if (!t.loop) {
    for (let i = 0; i < 120 * 10 && g.car.v > 0.2; i++) { E.step(g); g.events.length = 0; }
    if ((g.car.v > 0.2 || g.progress > t.length - 4) && no('runout')) return null;
  }
  if (expert && !expertClean(t) && no('expert')) return null;
  return par;
}

/** Circuit number `slot` of a pool (`c` the week's, `d` the day's), drawn from seed n, or null if no draw meets every standard. */
export function circuit(slot, n, kind = 'c', tries = 400) {
  const setting = SETTINGS[slot % 3], open = kind === 'ss';
  const rnd = seeded({ c: `drift:circuit:${n}`, d: `drift:day:${n}`, ss: `drift:special:${n}` }[kind]);
  const [LEN] = open ? [SPECIAL] : [LAP];
  for (let k = 0; k < tries; k++) {
    let p = pieces(rnd, open);
    if (!p && no('pieces')) continue;
    // Every other one the other way round: half the circuits run clockwise
    if (slot % 2) p = mirror(p);
    const stage = open
      ? { id: `${kind}${String(slot + 1).padStart(2, '0')}`, gates: 6 + Math.floor(rnd() * 2), runout: SPECIAL_RUNOUT, setting, pieces: p }
      : { id: `${kind}${String(slot + 1).padStart(2, '0')}`, loop: true, laps: LAPS, gates: 4 + Math.floor(rnd() * 2), setting, pieces: p };
    const t = E.buildTrack({ ...stage, relief: false });
    if ((t.length < LEN[0] || t.length > LEN[1]) && no('len ' + Math.round(t.length / 200) * 200)) continue;
    if (!clear(t) && no('clear')) continue;
    const ramps = ramp(stage, rnd);
    if (ramps.length) stage.ramps = ramps;
    Object.assign(stage, extras(stage, rnd));
    let par = standards(stage);
    // (a ramp without the room it needs: the circuit may still have its jump from the relief)
    if (par === null && stage.ramps) { delete stage.ramps; par = standards(stage); }
    // (or a ford or a bridge the drivers do not take clean: the circuit without them)
    if (par === null && stage.narrow) { delete stage.narrow; par = standards(stage); }
    if (par === null && stage.fords) { delete stage.fords; par = standards(stage); }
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
    if (c) { out.push(c); console.error(`${kind}: ${out.length}/${size} (seed ${n})`); }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The venues (the owner, 2026-12-04): four settings, each its own road */
/* ------------------------------------------------------------------ */

/**
 * How each venue's circuits are laid out (profiles.js says why each is so; `PROFILES[x].rules` the bounds
 * its circuits are held to). `n` bends a lap; their radii; `ang` the degrees a bend turns; straights between
 * bends `short` m (an S, linked to the bend before it the other way, `ess` of the time), else `plain` m, and
 * `long` of the time a long one; `chicane` / `sweeper` the share of long straights that carry one, `forceChicane`
 * and `forceSweeper` the chance a lap is given one on purpose; `hairpins` bends of HAIRPIN m turning 160° to
 * 180°; `tighten` the share of bends that close up halfway round; `red` the radii of the one bend a lap
 * tighter than TIGHT m where nothing else is (a red pace note, grade 1: every course has one).
 */
/** The difficulty band's share the venues are drawn inside of, at each end (drift-difficulty.mjs `outside`). */
const DRAW_MARGIN = 0.15;
export const LAYOUT = {
  // (the desert longer since 2026-12-09, the owner: its ace raced it in 1:15, «similar al de lomas suaves», 1:35, without it
  // getting easier: more bends, a hairpin, a chicane at times, longer straights, narrows on them, taller dunes;
  // until then n [5, 7], no hairpin nor chicane, plain [90, 150], longLen [170, 240])
  desert: { n: [6, 7], radii: [45, 50, 58, 66, 75], red: [32, 36, 40], redAng: [70, 110], ang: [50, 120], right: [40, 90], most: 150, short: [20, 40], plain: [105, 165], long: 0.45, longLen: [200, 270], ess: 0.3, chicane: 0.1, sweeper: 0.3, sweepR: [350, 500], sweepLen: [150, 200], forceChicane: 0.5, forceSweeper: 0.95, hairpins: 1, tighten: 0.2 },
  lakes: { n: [11, 14], radii: [55, 65, 75, 90], red: [32, 36, 38], redAng: [60, 100], ang: [40, 100], short: [4, 18], plain: [12, 45], long: 0.08, longLen: [100, 140], ess: 0.85, chicane: 0, sweeper: 0.5, sweepR: [300, 400], forceChicane: 0, forceSweeper: 0, hairpins: 0, tighten: 0.3 },
  city: { n: [8, 11], radii: [46, 50, 56, 62], red: [30, 34, 38], redAng: [80, 95], ang: [70, 95], short: [30, 55], plain: [35, 80], long: 0.25, longLen: [120, 170], ess: 0.5, chicane: 0.4, chicaneR: [45, 55], sweeper: 0, forceChicane: 1, forceSweeper: 0, hairpins: 0, tighten: 0 },
  woods: { n: [16, 20], radii: [56, 60, 64, 68], red: [32, 36, 40], redAng: [60, 100], ang: [30, 55], right: [30, 50], short: [2, 8], plain: [4, 12], long: 0.04, longLen: [60, 90], ess: 0.9, chicane: 0, sweeper: 0, forceChicane: 0, forceSweeper: 0, hairpins: 2, tighten: 0.2 },
};

/** A venue's pieces, closed (as `pieces`, by its LAYOUT): null when 200 draws do not close. */
export function piecesBy(lay, rnd) {
  const pick = a => a[Math.floor(rnd() * a.length)], span = ([a, b]) => a + rnd() * (b - a), int = r => Math.round(span(r));
  const most = r => lay.most || Math.min(lay.ang[1] + 40, r < 50 ? 160 : r < 80 ? 140 : 120);
  for (let tries = 0; tries < 200; tries++) {
    const n = lay.n[0] + Math.floor(rnd() * (lay.n[1] - lay.n[0] + 1)), arcs = [];
    for (let i = 0; i < n; i++) {
      const prev = arcs[i - 1], left = prev && rnd() < lay.ess ? prev[0] !== 'L' : rnd() < 0.6;
      arcs.push([left ? 'L' : 'R', pick(lay.radii), left ? 0 : 5 * Math.round(span(lay.right || lay.ang) / 5)]);
    }
    // (a bend each way at least: a lap of lefts alone is an oval)
    if (!arcs.some(a => a[0] === 'R')) { const a = arcs[1 + Math.floor(rnd() * (n - 1))]; a[0] = 'R'; a[2] = 5 * Math.round(span(lay.right || lay.ang) / 5); }
    // The red bend (the owner, 2026-12-04: «asegúrate que cada pista tenga una curva roja/cerrada al menos»):
    // where a layout has no hairpin and no tight radius of its own, one bend tightens under TIGHT m
    if (lay.red) { const a = arcs[1 + Math.floor(rnd() * (n - 1))]; a[1] = pick(lay.red); a[2] = Math.max(a[2], 5 * Math.round(span(lay.redAng || [60, 110]) / 5)); }
    // The hairpins: as far apart round the lap as they fall, each its own angle
    const hairs = [];
    for (let k = 0; k < lay.hairpins; k++) {
      const a = arcs[1 + Math.floor(((k + rnd() * 0.6 + 0.2) / lay.hairpins) * (n - 2))];
      if (!hairs.includes(a)) { a[1] = HAIRPIN; a[2] = 160 + 5 * Math.floor(rnd() * 5); hairs.push(a); }
    }
    const lefts = arcs.filter(a => a[0] === 'L' && !hairs.includes(a));
    const need = 360 + arcs.reduce((t, a) => t + (a[0] === 'R' ? a[2] : hairs.includes(a) ? -a[2] : 0), 0);
    if (lefts.length < 2 || lefts.reduce((t, a) => t + most(a[1]), 0) < need || lefts.length * lay.ang[0] > need) continue;
    const w = lefts.map(() => 0.5 + rnd()), W = w.reduce((t, x) => t + x, 0);
    lefts.forEach((a, k) => { a[2] = Math.max(lay.ang[0], Math.min(most(a[1]), 5 * Math.round(need * w[k] / W / 5))); });
    let rest = need - lefts.reduce((t, a) => t + a[2], 0);
    for (let guard = 0; rest !== 0 && guard < 400; guard++) {
      const a = lefts[guard % lefts.length];
      if (rest > 0 && a[2] + 5 <= most(a[1])) { a[2] += 5; rest -= 5; } else if (rest < 0 && a[2] - 5 >= lay.ang[0]) { a[2] -= 5; rest += 5; }
    }
    if (rest !== 0) continue;
    const S = Array.from({ length: n + 1 }, (_, k) => k > 0 && k < n && arcs[k][0] !== arcs[k - 1][0] && rnd() < lay.ess ? int(lay.short)
      : rnd() < lay.long ? int(lay.longLen) : int(lay.plain));
    const chicaneOf = () => ({ r: Math.round(span(lay.chicaneR || [60, 85])), wave: true, left: rnd() < 0.5, lead: rnd(), chicane: 14 + Math.floor(rnd() * 9) });
    const sweeperOf = () => ({ r: Math.round(span(lay.sweepR || [300, 500]) / 50) * 50, wave: rnd() < 0.5, left: rnd() < 0.5, lead: rnd() });
    const sweep = S.map(() => { const u = rnd(); return u < lay.chicane ? chicaneOf() : u < lay.chicane + lay.sweeper ? sweeperOf() : null; });
    const forced = [];
    for (const [chance, make, len] of [[lay.forceChicane, chicaneOf, () => 125 + Math.round(rnd() * 30)], [lay.forceSweeper, sweeperOf, () => Math.round(span(lay.sweepLen || [200, 280]))]]) {
      const m = 1 + Math.floor(rnd() * (n - 1));
      if (rnd() < chance && !forced.includes(m)) { forced.push(m); S[m] = Math.max(S[m], len()); sweep[m] = make(); }
    }
    const straightOf = (m, out) => {
      const L = S[m], w = sweep[m];
      const arcs4 = w && w.wave ? 4 : 2, d = !w ? 0 : w.chicane ? (arcs4 * w.r * w.chicane * DEG <= 0.7 * L ? w.chicane : 0) : Math.min(14, Math.floor(0.6 * L / (arcs4 * w.r * DEG)));
      if (!w || m === 0 || m === n || L < 100 || d < 3) { out.push(['S', L]); return; }
      const A = arcs4 * w.r * d * DEG, a = Math.round((L - A) * (0.2 + 0.6 * w.lead));
      const [one, two] = w.left ? ['L', 'R'] : ['R', 'L'];
      out.push(['S', a], [one, w.r, d], ...(w.wave ? [[two, w.r, 2 * d], [one, w.r, d]] : [[two, w.r, d]]), ['S', Math.round((L - A - a) * 10) / 10]);
    };
    const tighten = arcs.map(a => a[1] >= 60 && a[2] >= 50 && rnd() < lay.tighten);
    const arcOf = (i, out) => {
      const [k, r, d] = arcs[i];
      if (!tighten[i]) { out.push(arcs[i]); return; }
      const d1 = 5 * Math.round(d / 2 / 5);
      out.push([k, r, d1], [k, Math.round(r * 0.7), d - d1]);
    };
    const seq = () => { const out = []; arcs.forEach((a, i) => { straightOf(i, out); arcOf(i, out); }); straightOf(n, out); return out; };
    const heads = []; let h = Math.PI / 2;
    arcs.forEach(a => { heads.push(h); h += (a[0] === 'L' ? 1 : -1) * a[2] * DEG; });
    const cand = [];
    for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) if (!forced.includes(i) && !forced.includes(j) && Math.abs(Math.sin(heads[j] - heads[i])) > 0.6) cand.push([i, j]);
    if (!cand.length) continue;
    const [i, j] = pick(cand);
    sweep[i] = sweep[j] = null;
    S[0] = Math.max(S[0], 110); S[n] = Math.max(S[n], 60);
    S[i] = 0; S[j] = 0;
    const g = end(seq());
    const ui = [Math.cos(heads[i]), Math.sin(heads[i])], uj = [Math.cos(heads[j]), Math.sin(heads[j])];
    const det = ui[0] * uj[1] - ui[1] * uj[0];
    const Li = (-g.x * uj[1] + g.y * uj[0]) / det, Lj = (-ui[0] * g.y + ui[1] * g.x) / det;
    const [lo, hi] = [Math.max(3, lay.short[0]), Math.max(lay.longLen[1], lay.plain[1]) + 60];
    if (!(Li >= lo && Li <= hi && Lj >= lo && Lj <= hi)) continue;
    S[i] = Math.round(Li * 10) / 10; S[j] = Math.round(Lj * 10) / 10;
    return seq();
  }
  return null;
}

/** What only a venue has, from its built track: a list of what it lacks (empty: it has its own). */
export function ownOf(setting, stage, t) {
  const lacks = [];
  const f = features(stage);
  if (setting === 'lakes' && !stage.narrow?.length) lacks.push('a bridge over the lake');
  if (setting === 'city' && !stage.tunnels?.length) lacks.push('an underpass');
  if (setting === 'city' && !f.includes('chicane')) lacks.push('a chicane');
  if (setting === 'woods' && stage.pieces.filter(p => p[1] === HAIRPIN).length < 2) lacks.push('two hairpins');
  if (setting === 'desert' && !f.includes('sweeper')) lacks.push('a sweeper');
  // (bends both ways: a lap of lefts alone is an oval)
  if (!stage.pieces.some(p => p[0] === 'R' && p[2] >= 30) || !stage.pieces.some(p => p[0] === 'L' && p[2] >= 30)) lacks.push('a bend each way');
  return lacks;
}

/**
 * A lakes circuit's bridge (the owner, 2026-12-04: «cruza un terraplén o puente sobre el agua»): on the
 * straight stretch nearest the lake (scenery.js lakeOf), with extras' room from the start and the lines;
 * the stream under it runs out of the lake.
 */
function lakeBridge(stage) {
  const t = E.buildTrack({ ...stage, relief: false }), lake = lakeOf(t);
  if (!lake) return null;
  const gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, t.length - d); };
  let best = null;
  for (const st of straights(t, 1 / 300).filter(st => st.to - st.from >= EXTRA.bridgeRun)) {
    for (let s = st.from + EXTRA.bridge / 2 + 16; s <= st.to - EXTRA.bridge / 2 - 16; s += 4) {
      if (s < EXTRA.from || s > t.length - EXTRA.end || t.gates.some(g => gap(g.s, s) <= EXTRA.gate)) continue;
      const p = t.pts.reduce((a, q) => (Math.abs(q.s - s) < Math.abs(a.s - s) ? q : a)), d = Math.hypot(p.x - lake.x, p.y - lake.y) - lake.r;
      if (!best || d < best.d) best = { s: Math.round(s), d };
    }
  }
  return best && best.d < 60 ? { s: best.s, len: EXTRA.bridge } : null;
}

/**
 * The desert's narrows (the owner, 2026-12-09: «angosturas de pista»): the road eases to a bridge's width on up to
 * two of its longest straights, mid-straight, away from the start, the lines and each other.
 */
function duneNarrows(stage) {
  const t = E.buildTrack({ ...stage, relief: false }), gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, t.length - d); };
  const out = [];
  for (const st of straights(t, 1 / 300).filter(st => st.to - st.from >= EXTRA.bridgeRun + 40).sort((a, b) => (b.to - b.from) - (a.to - a.from))) {
    const s = Math.round((st.from + st.to) / 2);
    if (s < EXTRA.from || s > t.length - EXTRA.end || t.gates.some(g => gap(g.s, s) <= EXTRA.gate) || out.some(o => gap(o.s, s) < EXTRA.apart)) continue;
    if ((stage.ramps || []).some(r => gap(r.s, s) < 90)) continue;
    out.push({ s, len: EXTRA.bridge });
    if (out.length === 2) break;
  }
  return out;
}

/** A city's underpass: a straight stretch of TUNNEL.len m, away from the start, the lines and the other things. */
export const TUNNEL = { len: 26, run: 70 };
function tunnel(stage, rnd) {
  const t = E.buildTrack({ ...stage, relief: false });
  const gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, t.length - d); };
  for (const st of straights(t, 1 / 600).filter(st => st.to - st.from >= TUNNEL.run).sort(() => rnd() - 0.5)) {
    const s = Math.round((st.from + st.to) / 2);
    if (s > 260 && s < t.length - 140 && t.gates.every(g => gap(g.s, s) > 40)) return [{ s, len: TUNNEL.len }];
  }
  return [];
}

/**
 * A venue's standards: every standard of a circuit that is not about the rally's own shape (1–4, 6–12:
 * closed, two laps raced in RACE ms, the lines, clear of itself, the people, the pits, raced clean by the
 * autopilot and the expert), its profile's rules on the built track (`breaks`) in place of 5 and 13, and
 * what only it has (`ownOf`). Its par, or null.
 */
export function venueStandards(stage, { expert = true } = {}) {
  const t = E.buildTrack(stage), P = PROFILES[PROFILE_OF[stage.setting]];
  if ((t.length < P.lap[0] || t.length > P.lap[1]) && no(`${stage.setting} len ` + Math.round(t.length / 100) * 100)) return null;
  if (!clear(t, P.clear ?? 30 + P.width * 1.5) && no(`${stage.setting} clear`)) return null;
  const broken = breaks(PROFILE_OF[stage.setting], measure(t));
  if (broken.length && no(`${stage.setting} ${broken[0].split(' ')[0]}`)) return null;
  if (ownOf(stage.setting, stage, t).length && no(`${stage.setting} own`)) return null;
  // (a red pace note at least: a bend every driver brakes for, notes.js grade 1)
  if (!paceNotes(t).some(n => n.grade === 1) && no(`${stage.setting} red`)) return null;
  const gap = (a, b) => { const d = Math.abs(b - a); return Math.min(d, t.length - d); };
  if (t.ramps.some(r => t.gates.some(gt => gap(gt.s, r.s) < 25)) && no('ramp line')) return null;
  const { stands, crowd } = people(t);
  if ((stands.length < 2 || crowd.filter(c => c.kind === 'fan').length < 30) && no(`${stage.setting} people`)) return null;
  const land = scenery(t, stage.setting);
  if ((!land.pit || !land.marshal) && no(`${stage.setting} pits`)) return null;
  const g = E.newGame({ track: t });
  let hard = 0;
  const rampV = t.ramps.map(() => 0);
  for (let i = 0; i < 120 * 150 && g.mode !== 'done'; i++) {
    E.step(g, E.autopilot(g));
    for (const e of g.events) if (e.type === 'crash') hard++;
    g.events.length = 0;
    t.ramps.forEach((r, k) => { if (Math.abs(g.progress - r.s) < 3) rampV[k] = Math.max(rampV[k], g.car.speed); });
  }
  const runs = straights(t);
  if (t.ramps.some((r, k) => { const st = runs.find(x => r.s >= x.from && r.s <= x.to); return !st || st.to - r.s < rampRun(rampV[k]); }) && no('ramp run')) return null;
  if ((g.mode !== 'done' || g.rescues || hard) && no(`${stage.setting} clean`)) return null;
  if ((g.t < RACE[0] || g.t > RACE[1]) && no(`${stage.setting} race ` + Math.round(g.t / 5000) * 5)) return null;
  const par = Math.round(g.t);
  if (!intoPits(g, land.pit) && no(`${stage.setting} park`)) return null;
  if (expert && !expertClean(t) && no(`${stage.setting} expert`)) return null;
  return par;
}

/** The venue `setting`'s circuit drawn from seed n (id `v0<k>`), or null if no draw meets its standards. */
export function venueCircuit(setting, n, tries = 400) {
  const k = VENUES.indexOf(setting), lay = LAYOUT[setting];
  const rnd = seeded(`drift:venue:${setting}:${n}`);
  for (let a = 0; a < tries; a++) {
    let p = piecesBy(lay, rnd);
    if (!p && no(`${setting} pieces`)) continue;
    if (k % 2) p = mirror(p);
    const stage = { id: `v${String(k + 1).padStart(2, '0')}`, loop: true, laps: LAPS, gates: 4 + Math.floor(rnd() * 2), setting, pieces: p };
    const t = E.buildTrack({ ...stage, relief: false });
    const P = PROFILES[PROFILE_OF[setting]];
    if ((t.length < P.lap[0] || t.length > P.lap[1]) && no(`${setting} len ` + Math.round(t.length / 100) * 100)) continue;
    if (!clear(t, P.clear ?? 30 + P.width * 1.5) && no(`${setting} clear`)) continue;
    if (setting === 'desert') { const r = ramp(stage, rnd); if (r.length) stage.ramps = r; const nw = duneNarrows(stage); if (nw.length) stage.narrow = nw; }
    if (setting === 'city') { const tn = tunnel(stage, rnd); if (tn.length) stage.tunnels = tn; }
    if (setting === 'lakes') { const b = lakeBridge(stage); if (b) stage.narrow = [b]; }
    if (setting === 'woods') { const x = extras(stage, rnd); if (x.fords) stage.fords = x.fords; }
    let par = venueStandards(stage);
    if (par === null && stage.ramps) { delete stage.ramps; par = venueStandards(stage); }
    if (par === null && stage.fords) { delete stage.fords; par = venueStandards(stage); }
    if (par === null) continue;
    // (as hard to drive as the rally's courses, not only as long: drift-difficulty.mjs BAND)
    const off = outside(difficultyOf(E.buildTrack(stage)), DRAW_MARGIN);
    if (off.length && no(`${setting} difficulty ${off[0].split(' ')[0]}`)) continue;
    return { ...stage, par };
  }
  return null;
}

/** The venues' pool: one circuit each, in VENUES' order. */
export function venuePool() {
  return VENUES.map(setting => {
    for (let n = 0; n < 40; n++) { const c = venueCircuit(setting, n); if (c) return c; }
    throw new Error(`no ${setting} circuit meets its standards: ${JSON.stringify(WHY)}`);
  });
}

const line = c => '  ' + JSON.stringify(c).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'") + ',';
function write(list, day = false) {
  const lines = list.map(line);
  if (day === 'venues') return `/**
 * Drift: the venues' circuits (the owner, 2026-12-04), generated by tools/generators/drift-tracks.mjs (do
 * not edit by hand: change the generator and run it with --venues). One a venue, each drawn by its own
 * profile (profiles.js: desert, lakes, city, woods), with the standards of every circuit but the rally's
 * own shape, and its profile's rules in their place. In the lab only: the 🔧 panel offers them.
 */
export const VENUE_CIRCUITS = [
${lines.join('\n')}
];
`;
  if (day === 'special') return `/**
 * Drift: the special stages (the rally turn, 2026-12-01), generated by tools/generators/drift-tracks.mjs
 * (do not edit by hand: change the generator and run it). Each is a road from A to B raced once, about
 * as long as a circuit's two laps (\`par\`, ms, the autopilot's time), with the circuits' standards but
 * the closing: no lap, no pits; \`runout\` m of road past the finish to stop on. A trial in the lab.
 */
export const SPECIALS = [
${lines.join('\n')}
];
`;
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
/**
 * --par: races each committed circuit again and writes only its new par, the circuits kept as they are (an
 * engine change that makes the autopilot faster, such as the pads of 2026-12-04, moves the pars, not the roads).
 * A circuit that no longer meets a standard is reported and left; the full run picks new ones.
 */
async function repar() {
  const { readFileSync } = await import('node:fs');
  const files = [[OUT, 'circuits.js', 'CIRCUITS', standards], [OUT_SPECIAL, 'specials.js', 'SPECIALS', standards],
    [OUT_VENUES, 'circuits-venues.js', 'VENUE_CIRCUITS', venueStandards]];
  for (const [f, name, key, std] of files) {
    let text = readFileSync(f, 'utf8'), moved = 0;
    for (const c of (await import(`../../public/drift/${name}`))[key]) {
      const { par, ...stage } = c, again = std(stage, { expert: false });
      if (again === null) { console.log(`✗ ${c.id}: fails a standard, left as it is`); continue; }
      if (again === par) continue;
      const at = text.indexOf(`{id:'${c.id}'`), end = text.indexOf('\n', at);
      const line = text.slice(at, end), next = line.replace(`par:${par}`, `par:${again}`);
      if (at < 0 || next === line) { console.log(`✗ ${c.id}: its par not found`); continue; }
      text = text.slice(0, at) + next + text.slice(end); moved++;
    }
    writeFileSync(f, text); console.log(`${f.split('/').pop()}: ${moved} pars raced again`);
  }
}

async function check() {
  const pools = [['c', OUT, POOL, (await import('../../public/drift/circuits.js')).CIRCUITS],
    ['ss', OUT_SPECIAL, POOL_SPECIAL, (await import('../../public/drift/specials.js')).SPECIALS]];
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
  // The venues' circuits: each its venue's, by its own standards (venueStandards)
  const { VENUE_CIRCUITS } = await import('../../public/drift/circuits-venues.js');
  if (VENUE_CIRCUITS.map(c => c.setting).join() !== VENUES.join()) bad.push('circuits-venues.js: not one circuit of each venue in order');
  for (const c of VENUE_CIRCUITS) {
    const { par, ...stage } = c, again = venueStandards(stage, { expert: false });
    if (again === null) bad.push(`${c.id}: fails a standard of the ${c.setting}`);
    else if (Math.abs(again - par) > par * PAR_DRIFT) bad.push(`${c.id}: par ${again} against ${par}`);
  }
  console.log(!bad.length ? `✓ the ${POOL} circuits, the ${POOL_SPECIAL} special stages and the ${VENUE_CIRCUITS.length} venues' circuits meet the standards` : `✗ ${bad.join('; ')}: run node tools/generators/drift-tracks.mjs`);
  process.exit(bad.length ? 1 : 0);
}

async function main() {
  if (process.argv.includes('--check')) return check();
  if (process.argv.includes('--par')) return repar();
  if (process.argv.includes('--venues')) { writeFileSync(OUT_VENUES, write(venuePool(), 'venues')); console.log(`wrote ${OUT_VENUES}`); return; }
  // (--special: the special stages alone, the circuits as they are)
  const only = process.argv.includes('--special');
  const week = only ? null : pool('c', POOL);
  if (week) console.log('week', week.length, JSON.stringify(WHY));
  const files = [...(only ? [] : [[OUT, write(week)]]), [OUT_SPECIAL, write(pool('ss', POOL_SPECIAL), 'special')]];
  for (const [f, text] of files) { writeFileSync(f, text); console.log(`wrote ${f}`); }
}
