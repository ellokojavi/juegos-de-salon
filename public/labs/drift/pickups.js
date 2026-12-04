/**
 * Drift: what lies on the road, the boost pads (the owner, 2026-12-02: «¿darle boosts de velocidad en la
 * carrera … o bonos de tiempo?»; boosts, so the time is the time the car crossed the line; option C, «una
 * placa pintada en el camino», «dark pad, glowing chevrons … the chevrons move in the direction of the
 * arrows»). Every pad fires the turbo (engine.js `g.boost`): the same push, for longer on a longer pad.
 * Three kinds, each lap, the same for everyone (placed from the circuit's own shape, no randomness):
 *
 *   short   ⚡ one chevron: the turbo for BOOST.short s. One per 500 m of the lap where the road allows,
 *           3.5 m off the centre, one side then the other: the car must be put there.
 *   long    ⚡ three chevrons: the turbo for BOOST.long s. One a lap, at the start of a long straight.
 *   arch    ⚡ a long pad under an arch over part of the road (the owner, 2026-12-01: «un arco de velocidad
 *           … que denote que al pasar debiese el auto acelerar»), at the start of the lap's longest
 *           straight, ARCH_OFF m off the centre on the inside of the bend that follows; ARCH_HALF m either
 *           side of its middle, so a car that does not go under it gets nothing («debe cubrir parte de la
 *           pista, no completamente»).
 *
 * Where (the owner: «un empujón que da hacia una curva y que genera un choque no sirve de nada … debemos
 * ser cuidadosos con la posición»): a pad lies only where the road ahead stays straight for the whole
 * push and a margin to brake after it (`need`): the boosted car's speed for the pad's seconds, plus
 * MARGIN m (braking from 56 m/s, about 27 m/s left for the bend that comes); nothing tighter than
 * STRAIGHT on the way, nor a line, a ramp, a ford or a bridge near it. The expert takes every pad and
 * never meets the barrier in that stretch (pickups.test.mjs).
 *
 * Each is taken once a lap, by driving over it (`R` m either side of its middle; under the arch,
 * ARCH_HALF): it is back on the next lap.
 *
 *   place(track)   → [{ kind, s, side, x, y, h, e, i, len }], kept as track.pickups
 *   collect(g, fire) fires the turbo of what the car drove over this step (fire(seconds)), events `pickup`
 *   need(kind)     m of straight a pad of this kind needs ahead of it
 */

/** Each kind's turbo, s (the arch is a long pad). */
export const BOOST = { short: 0.7, long: 1.5, arch: 1.5 };
/** Each kind's pad, m along the road (the arch's under it as long as a long one). */
export const PAD = { short: 3.6, long: 7.5, arch: 7.5 };
/** The boosted car's speed, m/s (engine.js TUNING top × boostTop, 44 × 1.28), and the room to brake after the push, m. */
export const BOOSTED = 56, MARGIN = 40;
/** m of straight road a pad of this kind needs ahead of it: the push and the margin. */
export const need = kind => Math.round(BOOSTED * BOOST[kind] + MARGIN + PAD[kind]);
/**
 * Straight enough for a push: a point bends less than this (1/m), a bend the boosted car takes with room
 * to spare (engine.js TUNING lat 22 m/s² holds 1/142 at 56 m/s; this asks for 70 % of it: 1/200).
 */
export const STRAIGHT = 1 / 200;
/** How far either side of a pad's middle the car takes it, m (half the car's width and the pad's own). */
export const R = 1.9;
/** The arch's reach either side of its middle, m (5.2 m of the road's 12), and its middle off the centre, m. */
export const ARCH_HALF = 2.6, ARCH_OFF = 3;
/** How far from the ramps and the jumps a pad stays, m; from a line, LINE_CLEAR m (a pad is not drawn over a line). */
const CLEAR = 35, LINE_CLEAR = 15;
/** m past a ramp where the car may still be in the air: no pad there (a car over it takes nothing). */
const AIR = 120;
/** The short pads' place: this far off the centre, m. */
const OFF = 3.5;
/** How far off the centre a pad of half-width `half` stands on a road of width `w`: `off`, or less where the road is narrower (2026-12-04). */
export const offOn = (w, off, half) => Math.min(off, w / 2 - half - 0.2);

/**
 * How a pad looks (the owner, 2026-12-02, treatment 3: «dark pad, glowing chevrons … make it animated, the
 * chevrons move in the direction of the arrows»), for both scenes: a dark plate with a coloured edge
 * (cyan on a short pad, magenta on a long one and under the arch), its chevrons pointing up the road
 * (+x) and sliding that way, each one's colour from where it is along the pad, cyan at the back to
 * violet and magenta at the front on a long pad (the push growing), fading in at the back and out at
 * the front. The chevrons never use lime, yellow, orange or red: those say how sharp a bend is.
 */
export const PAD_COLOURS = { base: '#1b2233', edge: { short: '#4ff5e6', long: '#ff4fd8', arch: '#ff4fd8' }, glow: ['#4ff5e6', '#9b7bff', '#ff4fd8'] };
/** A chevron, m: its length along the road and its arms' thickness; a pad's half width, m. */
export const CHEV = { len: 1.4, arm: 0.7 }, PAD_HALF = 1.6;
/** ms a chevron takes to slide the length of its pad. */
export const SLIDE_MS = 900;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
/**
 * A pad's look at `now` (ms; a fixed `now` draws it still): { len, half, x0 (its back, m from its middle), edge, base, chevrons: [{ x, colour }] },
 * the colours [r, g, b] 0…1, each chevron's x its back. The arch's pad lies before it, ending under it.
 */
export function padLook(kind, now = 0) {
  const len = PAD[kind] || PAD.short, half = kind === 'arch' ? ARCH_HALF : PAD_HALF, n = kind === 'short' ? 1 : 3;
  const x0 = kind === 'arch' ? -len : -len / 2, run = len - CHEV.len - 0.4, base = hex(PAD_COLOURS.base);
  const stops = PAD_COLOURS.glow.map(hex), phase = (now / SLIDE_MS) % 1;
  const chevrons = Array.from({ length: n }, (_, c) => {
    const u = (c / n + phase) % 1;
    // (a short pad keeps its one colour, cyan; a long one goes cyan, violet, magenta toward the front)
    const at = n === 1 ? stops[0] : u < 0.5 ? mix(stops[0], stops[1], u * 2) : mix(stops[1], stops[2], u * 2 - 1);
    const fade = Math.min(1, u / 0.18, (1 - u) / 0.18);
    return { x: x0 + 0.2 + u * run, colour: mix(base, at, fade) };
  });
  return { len, half, x0, edge: hex(PAD_COLOURS.edge[kind] || PAD_COLOURS.edge.short), base, chevrons };
}

/** An open stage shorter than this (m) carries nothing. */
const SHORT = 600;
const wrapGap = (L, a, b) => { const d = Math.abs(b - a) % L; return Math.min(d, L - d); };

export function place(track) {
  // (a short open stage, the test's three lines, has none: under SHORT m there is no room to drive for one)
  if (!track.loop && track.length < SHORT) return [];
  const P = track.pts, L = track.length;
  // (on an open stage a distance is a distance: nothing wraps round a line; nothing before the start's first metres,
  // nor in the last 100 m before the finish, where a push would end past it)
  const gapOf = track.loop ? (a, b) => wrapGap(L, a, b) : (a, b) => Math.abs(b - a);
  const banned = s => track.gates.some(g => gapOf(g.s, s) < LINE_CLEAR) || track.ramps.some(r => { const past = track.loop ? ((s - r.s) % L + L) % L : s - r.s, before = track.loop ? L - past : -past; return before < CLEAR + 10 && before > 0 || (past >= 0 && past < AIR); })
    || (!track.loop && (s < 100 || s > track.gates.at(-1).s - 100))
    // (nor in the water of a ford, nor where the road narrows to a bridge)
    || (track.fords || []).some(f => s > f.from - CLEAR && s < f.to + CLEAR)
    || (track.narrow || []).some(n => gapOf(n.s, s) < n.len / 2 + CLEAR)
    // (a crest can throw the car too: none in the flight after it)
    || (track.relief || []).some(f => (f.kind === 'crest' || f.kind === 'whoops') && s > f.from - CLEAR && s < f.from + f.len + (f.kind === 'crest' ? AIR : CLEAR));
  const ahead = straightAhead(track);
  // (and how far each point is into its straight, m)
  const since = P.map(() => 0);
  for (let i = 1; i < P.length; i++) since[i] = Math.abs(P[i].k) < STRAIGHT && Math.abs(P[i - 1].k) < STRAIGHT ? since[i - 1] + (P[i].s - P[i - 1].s) : 0;
  const out = [];
  const free = (s, apart = 40) => !banned(s) && out.every(o => gapOf(o.s, s) >= apart);
  const fits = (i, kind) => i < P.length - 1 && ahead[i] >= need(kind) && free(P[i].s);
  const put = (kind, i, side) => {
    const p = P[i];
    out.push({ kind, s: p.s, side, x: p.x - Math.sin(p.h) * side, y: p.y + Math.cos(p.h) * side, h: p.h, e: p.e || 0, i, len: PAD[kind] });
  };
  // The straights, longest first: where each starts (a point nearly straight after a bending one)
  const starts = [];
  for (let i = 0; i < P.length - 1; i++) if (Math.abs(P[i].k) < STRAIGHT && (!i || Math.abs(P[i - 1].k) >= STRAIGHT)) starts.push(i);
  starts.sort((a, b) => ahead[b] - ahead[a]);
  // The first point 20 m into a straight where a pad of this kind fits (a driver has come out of the bend and lined up)
  const into = (st, kind) => { let i = st; while (i < P.length - 1 && P[i].s - P[st].s < 20) i++; while (i < P.length - 1 && Math.abs(P[i].k) < STRAIGHT && !fits(i, kind)) i++; return fits(i, kind) ? i : -1; };
  // The arch: on the longest straight that has room for it, on the inside of the bend the straight leads to
  for (const st of starts) {
    const i = into(st, 'arch');
    if (i < 0) continue;
    // (no further out than leaves it on the road: the island's and the woods' roads are narrower, 2026-12-04)
    put('arch', i, (Math.sign(P[bendAfter(track, i)].k) || 1) * offOn(P[i].w, ARCH_OFF, ARCH_HALF));
    break;
  }
  // The long pad: on the next long straight, on the centre line
  for (const st of starts) {
    const i = into(st, 'long');
    if (i < 0 || !free(P[i].s, 150)) continue;
    put('long', i, 0);
    break;
  }
  // The short pads: one per 500 m, each near its share of the lap, where the road ahead allows
  const n = Math.max(1, Math.round(L / 500));
  for (let c = 0; c < n; c++) {
    const want = L * (c + 0.5) / n;
    // (25 m into its straight at least, and 120 m from another pad: a driver has the room to move over to its side)
    const near = P.map((p, i) => i).filter(i => Math.abs(P[i].k) < STRAIGHT && since[i] >= 25 && fits(i, 'short') && free(P[i].s, 120))
      .sort((a, b) => gapOf(P[a].s, want) - gapOf(P[b].s, want));
    if (near.length && gapOf(P[near[0]].s, want) < L / n / 2) put('short', near[0], (c % 2 ? -1 : 1) * offOn(P[near[0]].w, OFF, PAD_HALF));
  }
  return out.sort((a, b) => a.s - b.s);
}

/** The first point that bends after point i (round the lap on a circuit; the last point on an open stage). */
export function bendAfter(track, i) {
  const P = track.pts, n = P.length;
  for (let k = 1; k < n; k++) {
    const j = track.loop ? (i + k) % n : i + k;
    if (j >= n) return n - 1;
    if (Math.abs(P[j].k) >= STRAIGHT) return j;
  }
  return i;
}

/**
 * For each point of the road, how far it stays nearly straight ahead of it (m): to the first point that
 * bends (|k| ≥ STRAIGHT), round the lap on a circuit, to the finish on an open stage.
 */
export function straightAhead(track) {
  const P = track.pts, n = P.length, L = track.length, out = new Array(n).fill(0);
  // From the end back: a straight point carries the next one's reach
  let next = -1;
  const bend = i => Math.abs(P[i].k) >= STRAIGHT;
  // (on a circuit, the reach past the end goes on from the start: find the first bend after the wrap)
  const wrapTo = track.loop ? P.findIndex((p, i) => bend(i)) : -1;
  for (let i = n - 1; i >= 0; i--) {
    if (bend(i)) { next = i; out[i] = 0; continue; }
    if (next >= 0) out[i] = P[next].s - P[i].s;
    else out[i] = track.loop && wrapTo >= 0 ? L - P[i].s + P[wrapTo].s : P[n - 1].s - P[i].s;
  }
  return out;
}

/**
 * Fires the turbo of what the car drove over this step (crossed its middle going forward, within R m
 * of it, on the ground or just over it), once a lap each: `fire(seconds)`.
 */
export function collect(g, fire) {
  const list = g.track.pickups;
  if (!list?.length || g.mode !== 'play') return;
  const car = g.car;
  g.taken ||= [];
  for (let k = 0; k < list.length; k++) {
    const pk = list[k];
    if (g.taken[k] === g.lap) continue;
    const c = Math.cos(pk.h), s = Math.sin(pk.h);
    const along = (car.x - pk.x) * c + (car.y - pk.y) * s, before = (car.px - pk.x) * c + (car.py - pk.y) * s;
    if (!(before < 0 && along >= 0)) continue;
    const side = -(car.x - pk.x) * s + (car.y - pk.y) * c;
    if (Math.abs(side) > (pk.kind === 'arch' ? ARCH_HALF : R) || car.z > 1.5) continue;
    g.taken[k] = g.lap;
    fire(BOOST[pk.kind] || 0);
    g.events.push({ type: 'pickup', kind: pk.kind, k });
  }
}
