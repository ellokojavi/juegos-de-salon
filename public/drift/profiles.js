/**
 * Drift: what kind of road each setting has (the owner, 2026-12-04: «NO PUEDE SER LA MISMA PISTA CON OTRA
 * SKIN»). A setting is a place and the road that belongs there, not a colour: the generator draws a
 * circuit by its setting's profile (tools/generators/drift-tracks.mjs `piecesBy`), the engine builds it
 * with its road (width, grip, what lies beside it) and the relief raises it by its ground.
 *
 *   rally   meadow, forest, plain: the circuits as they were drawn until 2026-12-04, every value as it was
 *   desert  fast and open: long straights into hard corners, a sweeper, crests to fly; a wide road with
 *           loose sand beside it that drags hard (a wheel off the line pays)
 *   lakes   flowing, up and down: bends linked one into the next round a lake, the road over the water
 *           on a bridge, hills twice the rally's
 *   city    streets: sharp corners near 90° between blocks, a chicane, an underpass; a narrower road with
 *           more grip, concrete walls for barriers, flat
 *   woods   narrow and twisting: S after S, two hairpins and a red bend, earth, trees at the road's edge,
 *           low hills
 *   island  Mercer Island (the owner, 2026-12-04): the shore road round the island, raced once and
 *           anticlockwise so the lake runs along the car's right the whole lap, the big houses between the
 *           road and the water; a residential road (paved, narrower, no jumps), nearly flat, winding with
 *           the shore's coves: more bends a lap than any circuit, the lap being the island's
 *
 * And every course, whatever its profile, as hard to drive as the rally's: drift-difficulty.mjs.
 *
 * Only the road's own numbers live here; how each is drawn is scenery.js and scene3d.js. Each profile's
 * `rules` are the bounds its circuits are held to (`measure` below), and the tests hold every pair of
 * profiles apart in three measures at least (profiles.test.mjs).
 */

/** The rally's values are the engine's own (engine.js ROAD_WIDTH, TUNING), so its circuits are what they were. */
export const PROFILES = {
  rally: {
    width: 12, grip: 1, sand: 1, surface: null, walls: false,
    relief: { tallest: 14, jumps: true, jumpGap: 160 },
    lap: [1500, 2150],   // (1 450 to 1 750 until 2026-12-05: a race of 1.5 to 2 minutes)
    // (measured on the 40 circuits of the week and the day, 2026-12-04, with a little room)
    rules: { bends: [8, 11], straight: [0.22, 0.415], radius: [60, 110], tight: [1, 2], rise: [10, 28], width: [12, 12], jumps: [1, 2] },
  },
  desert: {
    width: 14, grip: 1, sand: 3.2, surface: 'dirt', walls: false,
    // (longer and harder since 2026-12-09, drift-tracks.mjs LAYOUT: tallest 9, a lap of 1 600 to 1 950 m, 5 to 7 bends before)
    relief: { tallest: 14, jumps: true, jumpGap: 80, crests: true },
    lap: [2000, 2200],
    rules: { bends: [5, 7], straight: [0.42, 0.72], radius: [26, 90], tight: [1, 4], rise: [6, 30], width: [14, 14], jumps: [2, 9] },
  },
  lakes: {
    width: 12, grip: 1, sand: 1, surface: 'tarmac', walls: false,
    relief: { tallest: 24, jumps: false, hillLen: [480, 700] },
    lap: [1500, 1850],
    rules: { bends: [12, 16], straight: [0.12, 0.3], radius: [62, 95], tight: [1, 2], rise: [32, 60], width: [12, 12], jumps: [0, 0] },
  },
  city: {
    width: 11, grip: 1.12, sand: 1, surface: 'tarmac', walls: true, clear: 36,
    // (street corners: the road eases into a bend over a third of the rally's length, engine.js EASE)
    ease: 2,
    relief: { tallest: 1.5, jumps: false },
    lap: [1400, 1900],
    rules: { bends: [8, 13], straight: [0.33, 0.6], radius: [42, 68], tight: [1, 3], rise: [0, 4], width: [11, 11], jumps: [0, 0] },
  },
  woods: {
    width: 9.5, grip: 1, sand: 1, surface: 'dirt', walls: false,
    relief: { tallest: 11, jumps: false, hillLen: [420, 640] },
    lap: [1250, 1650],
    rules: { bends: [7, 16], straight: [0.1, 0.3], radius: [55, 80], tight: [3, 6], rise: [10, 30], width: [9.5, 9.5], jumps: [0, 0] },
  },
  island: {
    width: 10.5, grip: 1, sand: 1, surface: 'tarmac', walls: false,
    relief: { tallest: 5, jumps: false, hillLen: [500, 800] },
    lap: [2800, 4200],
    rules: { bends: [21, 40], straight: [0.15, 0.35], radius: [80, 125], tight: [1, 4], rise: [0, 9.8], width: [10.5, 10.5], jumps: [0, 0] },
  },
};

/** Which profile each setting's road follows. */
export const PROFILE_OF = { meadow: 'rally', forest: 'rally', plain: 'rally', desert: 'desert', lakes: 'lakes', city: 'city', woods: 'woods', island: 'island' };
/** A setting's profile (an unknown setting, and none, the rally's). */
export const profileOf = setting => PROFILES[PROFILE_OF[setting] || 'rally'];
/** The settings with a profile of their own (the four of 2026-12-04), in the order the lab offers them. */
export const VENUES = ['desert', 'lakes', 'city', 'woods'];

/** A bend is this many degrees or more of one way; a tight one is under TIGHT_R m of radius. */
const BEND_DEG = 30, TIGHT_R = 42;

/**
 * A built track's measures, for the rules above and the tests: `bends` (bends of BEND_DEG° or more a lap),
 * `straight` (the share of the lap that runs nearly straight, under 1/400 of curvature), `radius` (the mean
 * radius of those bends, weighted by their length), `tight` (bends under TIGHT_R m), `rise` (the road's
 * highest less its lowest, m), `width` (the road's usual width, m), `jumps` (ramps, crests and whoops).
 */
export function measure(track) {
  const P = track.pts, DEG = 180 / Math.PI;
  const bends = []; let cur = null, flat = 0;
  for (let i = 1; i < P.length; i++) {
    const p = P[i], ds = p.s - P[i - 1].s, k = p.k || 0;
    if (Math.abs(k) < 1 / 400) { flat += ds; if (cur) { bends.push(cur); cur = null; } continue; }
    const way = Math.sign(k);
    if (cur && cur.way !== way) { bends.push(cur); cur = null; }
    cur ||= { way, turn: 0, len: 0, kmax: 0 };
    cur.turn += Math.abs(k) * ds; cur.len += ds; cur.kmax = Math.max(cur.kmax, Math.abs(k));
  }
  if (cur) bends.push(cur);
  const big = bends.filter(b => b.turn * DEG >= BEND_DEG);
  const len = big.reduce((t, b) => t + b.len, 0);
  const radius = len ? big.reduce((t, b) => t + b.len * (b.len / b.turn), 0) / len : 0;
  const es = P.map(p => p.e || 0), widths = P.map(p => p.w).sort((a, b) => a - b);
  return {
    bends: big.length,
    straight: Math.round(flat / track.length * 1000) / 1000,
    radius: Math.round(radius),
    tight: big.filter(b => 1 / b.kmax < TIGHT_R).length,
    rise: Math.round((Math.max(...es) - Math.min(...es)) * 10) / 10,
    width: widths[widths.length >> 1],
    jumps: (track.ramps || []).length + (track.relief || []).filter(f => f.kind === 'crest' || f.kind === 'whoops').length,
  };
}

/** The measures a profile's rules hold, and whether `m` keeps inside them (a list of what it breaks). */
export function breaks(profile, m) {
  const rules = PROFILES[profile].rules || {};
  return Object.entries(rules).filter(([k, [a, b]]) => m[k] < a - 1e-9 || m[k] > b + 1e-9).map(([k, [a, b]]) => `${k} ${m[k]} not in ${a}…${b}`);
}
