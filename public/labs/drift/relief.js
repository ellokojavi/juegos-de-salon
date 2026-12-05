/**
 * Drift: the relief of a stage (the owner, 2026-11-27: «Permite distintos tipos de relieves dentro de
 * la misma pista … el auto puede saltar, subir y bajar»). Pure, like the engine: no DOM, no clock, and
 * the same relief for everyone, from the track's own seed.
 *
 * The road's height is a sum of local features along its distance `s`, each one back to 0 at both
 * ends, so a stage starts and ends at the height it started at (a closed circuit closes on itself):
 *
 *   hill    a long rise and fall (as high as its length allows, up to 14 m over 280–520 m)
 *   valley  the same, down (up to 14 m deep): hills and valleys take turns round the whole lap (the
 *           owner, 2026-11-30: «distintos relieves … que haya subidas y bajadas, y no solamente
 *           pequeños bumps»), so a circuit climbs and drops 10 to 25 m; the car slows going up and
 *           gains coming down. On a closed circuit they run over the line too: the start may be on a slope
 *   crest   a short sharp bump (1.4–2 m over 34–44 m): fast, the car leaves the ground over its top
 *   whoops  three small bumps in a row (0.45 m, 12 m each): little hops at speed
 *   hump    a ford's small bridge (HUMP m over HUMP_LEN m round it, the owner, 2026-12-03: «un pequeño
 *           bump a modo de puente»): the stream runs under it. Fords lie near bends, so it never throws
 *           the car: its sharpest downward bend, with a hill's under it, stays under what a car at the
 *           top speed leaves the ground over (only the turbo's last metres per second lift it, by cm)
 *
 * (Until 2026-11-30 the hills were up to 6 m, between the jumps, with small dips: 2.5 m.)
 *
 * The jumps (crests, whoops) go first, wherever the road runs nearly straight from a little before
 * them to 90 m after (a crest as late on that straight as it fits: the bend comes right after the landing) (a crest at top speed throws the car some 60 m, and it must land with room; the car
 * barely steers in the air), never on a ramp, nor on a line or within 25 m before one, nor near the start or the end.
 * Hills and valleys never throw the car, even boosted: their sharpest downward bend is capped (CALM),
 * so their height is what their length allows. The jumps sit on top of them.
 *
 *   relief(track)        → the features, also kept as track.relief; puts `e` (height, m) and `g`
 *                          (grade, m per m) on every point of the road
 *   heightAt(track, s)   → the road's height at distance s (m)
 *   gradeAt(track, s)    → its slope there (m per m, + uphill going forward)
 */
import { seeded } from './scenery.js';
import { profileOf } from './profiles.js';

/** The kinds, with their heights (m, + up) and lengths (m) as [min, max]. */
const KINDS = {
  hill: { a: [0.75, 1], len: [280, 520], jumps: false },     // a: the share of the height its length allows
  valley: { a: [-1, -0.75], len: [280, 520], jumps: false },
  crest: { a: [1.4, 2], len: [34, 44], jumps: true },
  whoops: { a: [0.45, 0.45], len: [36, 36], jumps: true },
  hump: { a: [0.4, 0.4], len: [54, 54], jumps: false },
};
/** A ford's bridge: its height and its length, m (KINDS.hump; HUMP × BEND / HUMP_LEN² + CALM < gravity / top²). */
export const HUMP = KINDS.hump.a[0], HUMP_LEN = KINDS.hump.len[0];
/** The highest hill and the deepest valley, m. */
const TALLEST = 14;
const FLAT_START = 70, FLAT_END = 50, STRAIGHT_BEFORE = 20, STRAIGHT_AFTER = 90, STRAIGHT_K = 1 / 90;
/**
 * Over the flight itself (from the jump to FLIGHT m past its end) the road must be truly straight: with
 * the turbo (the redesign A2) a car hops whoops at 50 m/s and flies some 56 m, and a road bending
 * gently under it (a 280 m radius) landed it 3 m off its line, into a bend, off the road.
 */
const FLIGHT = 40, FLIGHT_K = 1 / 600;
/** Room between two jumps, m (and up to twice that). */
const JUMP_GAP = 160;
/** How far a crest is moved on along its straight toward the bend that ends it, m at most. */
const LATE = 200;
/**
 * The sharpest downward bend (1/m) a hill or a dip may have: the ground falls away from a car only
 * past √(gravity / bend), here about 90 m/s, more than a boosted car's top speed.
 */
const CALM = 0.0014;
/** The sharpest downward bend of a hill's or a valley's shape, for a height of 1 over a length of 1 (a valley bends down at its rims). */
const BEND = 2 * Math.PI ** 2;

/**
 * The shape of each kind over u in [0, 1], and its slope (per unit of u). Each is 0 with a zero
 * slope at both ends, so features meet the flat road smoothly.
 */
const S2 = u => Math.sin(Math.PI * u) ** 2;
const dS2 = u => Math.PI * Math.sin(2 * Math.PI * u);
const SHAPE = {
  hill: [S2, dS2], valley: [S2, dS2], crest: [S2, dS2], hump: [S2, dS2],
  // Three bumps: the same small crest three times over the length
  whoops: [u => S2((u * 3) % 1), u => 3 * dS2((u * 3) % 1)],
};

/** The road's distance wrapped on a closed circuit, kept inside the road on an open stage. */
const along = (track, s) => (track.loop ? ((s % track.length) + track.length) % track.length : s);

/** Where s falls along feature f, as a share of it (a feature on a circuit may run over the line). */
const share = (track, f, s) => { const u = (s - f.from) / f.len; return u <= 0 && track.loop ? (s + track.length - f.from) / f.len : u; };

export function heightAt(track, s) {
  let e = 0;
  s = along(track, s);
  for (const f of track.relief || []) {
    const u = share(track, f, s);
    if (u > 0 && u < 1) e += f.a * SHAPE[f.kind][0](u);
  }
  return e;
}

export function gradeAt(track, s) {
  let d = 0;
  s = along(track, s);
  for (const f of track.relief || []) {
    const u = share(track, f, s);
    if (u > 0 && u < 1) d += f.a * SHAPE[f.kind][1](u) / f.len;
  }
  return d;
}

/** The lap's longest nearly-straight run kept for a pad, [from, to] m: the longest not over the start line on a circuit, else the longest; null if none is 150 m. */
export function padRun(track) {
  const P = track.pts, L = track.length, runs = [];
  let a = -1;
  for (let i = 0; i <= P.length; i++) {
    const flat = i < P.length && Math.abs(P[i].k) < 1 / 200;
    if (flat && a < 0) a = i;
    if (!flat && a >= 0) { runs.push([P[a].s, P[i - 1].s]); a = -1; }
  }
  // (a circuit's run over the line: its two ends joined)
  if (track.loop && runs.length > 1 && runs[0][0] <= P[1].s && runs.at(-1)[1] >= P.at(-2).s) { const last = runs.pop(); runs[0] = [last[0], runs[0][1] + L]; runs[0].line = true; }
  const long = runs.filter(r => r[1] - r[0] >= 150).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]));
  return long.find(r => !r.line) || long[0] || null;
}

export function relief(track) {
  const P = track.pts, L = track.length;
  let rnd = seeded(`${track.id}:relief`);
  // (how high its ground rises and whether it jumps are its setting's: profiles.js; the rally's are TALLEST, JUMP_GAP)
  const R = profileOf(track.setting).relief, tallest = R.tallest ?? TALLEST, gapJ = R.jumpGap ?? JUMP_GAP;
  const between = ([a, b]) => a + rnd() * (b - a);
  // Where a jump may not go: the ramps (with room around them)
  const busy = (track.ramps || []).map(r => [r.s - 40, r.s + 60]);
  // …and the first metres of the lap's longest straight (not the one over the start line, if another has room):
  // kept clear for the long pad or the arch (pickups.js; the review of 2026-12-04: the jumps had taken every
  // long straight, so the arch ended on the start straight, pushing into the first bend's brake)
  // (unless that leaves the lap no jump at all: then the jumps keep it)
  const run = padRun(track), kept = run ? [run[0] - 20, run[0] + 170] : null;
  // Whether the road runs nearly straight from `from` to `to` m (round the start line on a circuit)
  const inside = (x, from, to) => (x >= from && x <= to) || (track.loop && (x + L <= to || x - L >= from));
  const straight = (from, to, most = STRAIGHT_K) => P.every(p => !inside(p.s, from, to) || Math.abs(p.k) <= most);
  const free = (from, to) => busy.every(([a, b]) => to < a || from > b);
  // No jump into the water of a ford, nor onto a bridge (a narrow stretch): the car lands where it lands
  const wetOrTight = [...(track.fords || []).map(f => [f.from, f.to]), ...(track.narrow || []).map(n => [n.s - n.len / 2 - 20, n.s + n.len / 2 + 20])];
  const dry = (from, to) => wetOrTight.every(([a, b]) => to < a || from > b);
  const features = [];
  const add = (kind, from, len, a) => features.push({ kind, from: Math.round(from * 10) / 10, len: Math.round(len * 10) / 10, a: Math.round(a * 100) / 100 });
  // First the jumps, wherever the road runs straight enough, crests and whoops in turn, apart from each other
  const placeJumps = () => {
    let jumps = Math.floor(rnd() * 2);
    for (let s = FLAT_START; R.jumps !== false && s < L - FLAT_END;) {
      s = Math.round(s * 10) / 10;
      const kind = jumps % 2 && !R.crests ? 'whoops' : 'crest', K = KINDS[kind], len = Math.round(between(K.len) * 10) / 10, to = s + len;
      // …and no gate on it or just past it: a car hopping cannot steer through the posts
      const gateFree = (track.gates || []).every(g => g.s < s - 10 || g.s > to + 25);
      const fits = at => at + len <= L - FLAT_END && (track.gates || []).every(g => g.s < at - 10 || g.s > at + len + 25)
        && straight(at - STRAIGHT_BEFORE, at + len + STRAIGHT_AFTER) && straight(at, at + len + FLIGHT, FLIGHT_K) && free(at, at + len + STRAIGHT_AFTER) && dry(at - 20, at + len + STRAIGHT_AFTER);
      if (gateFree && fits(s)) {
        // As near the bend that ends its straight as it may stand (the rally turn, 2026-12-01: «cresta
        // antes de una curva»): the car lands and the bend is there, instead of a jump lost in the middle
        // of a straight. A crest only: whoops stay where they fall
        if (kind === 'crest') for (let k = 0; k < LATE / 10 && fits(Math.round((s + 10) * 10) / 10); k++) s = Math.round((s + 10) * 10) / 10;
        add(kind, s, len, between(K.a));
        const to = s + len;
        jumps++;
        s = to + gapJ + rnd() * gapJ;
      } else s += 10;
    }
  };
  // (the run is kept unless the lap is then left with fewer jumps than its setting asks for)
  const attempt = keep => { features.length = 0; rnd = seeded(`${track.id}:relief`); if (keep) busy.push(kept); placeJumps(); if (keep) busy.pop(); return features.length; };
  if (kept && R.jumps !== false) { const least = Math.max(1, profileOf(track.setting).rules?.jumps?.[0] ?? 1); if (attempt(true) < least) attempt(false); }
  else placeJumps();
  // Then the hills and valleys under them, in turn, end to end: round the whole lap on a circuit (from a
  // seeded point, over the line), from FLAT_START to FLAT_END on an open stage. As many as fit at
  // their lengths, each as high as its length allows (its sharpest downward bend is |a| × BEND / len²)
  const loop = !!track.loop, from0 = loop ? rnd() * L : FLAT_START, span = loop ? L : L - FLAT_START - FLAT_END;
  const n = Math.max(2, Math.round(span / between(R.hillLen ?? KINDS.hill.len)));
  const lens = Array.from({ length: n }, () => 0.8 + rnd() * 0.4), sum = lens.reduce((a, b) => a + b, 0);
  let s = from0, up = rnd() < 0.5;
  for (const w of lens) {
    const kind = up ? 'hill' : 'valley', len = (span * w) / sum;
    const a = Math.min(tallest, CALM * len * len / BEND) * between(KINDS[kind].a);
    add(kind, loop ? s % L : s, len, a);
    s += len; up = !up;
  }
  // Last, a ford's bridge: a hump round it, the stream under it (on a circuit it may run over the line)
  for (const f of track.fords || []) add('hump', loop ? ((f.s - HUMP_LEN / 2) % L + L) % L : f.s - HUMP_LEN / 2, HUMP_LEN, HUMP);
  features.sort((a, b) => a.from - b.from);
  track.relief = features;
  for (const p of P) { p.e = heightAt(track, p.s); p.g = gradeAt(track, p.s); }
  return features;
}
