/**
 * Drift: what lies on the road to pick up (the owner, 2026-12-01: «obtener medallas o objetos en el
 * camino que permitan hacer una aceleración o bien ganar tiempo … Veamos la cantidad y el tipo de
 * incentivo correcto»). Three kinds, each lap, the same for everyone (placed from the circuit's own
 * shape, no randomness):
 *
 *   clock   ⏱️ −1 s off the race clock. One per 500 m of the lap (three or four), on the straighter stretches, 3.5 m
 *           off the centre, one side then the other: the car must be put there.
 *   gold    ⏱️ −3 s. One a lap, at the exit of the lap's tightest bend, on its outside, a metre from
 *           the kerb: where a car that came out of the bend too fast meets the barrier. The risk is
 *           the price: a hit costs about as much as it gives.
 *   arch    ⚡ a turbo (level 2's push for ARCH_TIME s). One a lap, at the start of its longest straight:
 *           an arch over part of the road, chevrons on the road under it, so a car that passes it speeds
 *           up (the owner, 2026-12-01: «cambia el anillo de velocidad por un arco de velocidad o algo que
 *           denote que al pasar debiese el auto acelerar»). It spans ARCH_HALF m either side of its
 *           middle, ARCH_OFF m off the centre on the inside of the bend that follows, so a car that does
 *           not go under it gets nothing (the owner, 2026-12-01: «debe cubrir parte de la pista, no
 *           completamente, para que un usuario que no pase por él no tenga el beneficio»).
 *
 * Why these amounts: a race is two laps of about 40 s, and the medals 25 % and 40 % behind the
 * simulated expert (pacer.js). Everything on the road is worth 6 s a lap (three or four clocks and the gold);
 * the simulated expert and intermediate drive for the clocks (pacer.js `grab`), so the medals' times
 * already count them: a player who leaves them on the road gives the medals away, and one who takes
 * them all, as the expert does, races for gold. −5 and −10 s pieces would be worth a medal each and
 * make the driving count for nothing. (Two clocks a lap until the laps grew to 1 450 to 1 750 m.)
 *
 * Each is taken once a lap, by driving through it (`R` m either side of it; under the arch, ARCH_HALF): it is back on the next lap. The race clock is the engine's `g.t` less `g.bonus` (engine.js `raceTime`).
 *
 *   place(track)   → [{ kind, s, side, x, y, h, e }], kept as track.pickups (a circuit's, and an open stage's since the rally turn)
 *   collect(g)     takes what the car drove through this step: g.bonus, the turbo, events `pickup`
 */

/** Each kind's worth: ms off the clock, or the turbo's push. */
export const WORTH = { clock: 1000, gold: 3000 };
/** The arch's turbo: level 2's push, this many s. */
export const ARCH_TIME = 1.1;
/** How far either side of a piece the car takes it, m (half the car's width and the piece's own). */
export const R = 1.7;
/** The arch's reach either side of its middle, m (5.2 m of the road's 12), and its middle off the centre, m. */
export const ARCH_HALF = 2.6, ARCH_OFF = 3;
/** How far from the lines, the ramps and the jumps a piece stays, m (a split is not a pickup's place). */
const CLEAR = 35;
/** The clocks' place: this far off the centre, m; the gold one this far inside the kerb. */
const OFF = 3.5, KERB_IN = 1.1;

/** An open stage shorter than this (m) carries nothing. */
const SHORT = 600;
const wrapGap = (L, a, b) => { const d = Math.abs(b - a) % L; return Math.min(d, L - d); };

export function place(track) {
  // (a short open stage, the test's three lines, has none: under SHORT m there is no room to drive for one)
  if (!track.loop && track.length < SHORT) return [];
  const P = track.pts, L = track.length;
  // (on an open stage a distance is a distance: nothing wraps round a line; and nothing before the start's first metres)
  const gapOf = track.loop ? (a, b) => wrapGap(L, a, b) : (a, b) => Math.abs(b - a);
  const banned = s => track.gates.some(g => gapOf(g.s, s) < CLEAR) || track.ramps.some(r => gapOf(r.s, s) < CLEAR + 10)
    || (!track.loop && (s < 100 || s > track.gates.at(-1).s - CLEAR))
    // (nor in the water of a ford, nor where the road narrows to a bridge: a clock 3.5 m off the centre has no room there)
    || (track.fords || []).some(f => s > f.from - CLEAR && s < f.to + CLEAR)
    || (track.narrow || []).some(n => gapOf(n.s, s) < n.len / 2 + CLEAR)
    || (track.relief || []).some(f => (f.kind === 'crest' || f.kind === 'whoops') && s > f.from - CLEAR && s < f.from + f.len + CLEAR);
  const out = [];
  const free = s => !banned(s) && out.every(o => gapOf(o.s, s) >= 40);
  const put = (kind, i, side) => {
    const p = P[i];
    out.push({ kind, s: p.s, side, x: p.x - Math.sin(p.h) * side, y: p.y + Math.cos(p.h) * side, h: p.h, e: p.e || 0, i });
  };
  // The arch: 20 m into the longest straight that has room for it (its points nearly straight, |k| < 1/400)
  const straights = [];
  for (let i = 0; i < P.length - 1; i++) {
    if (Math.abs(P[i].k) >= 1 / 400 || (i && Math.abs(P[i - 1].k) < 1 / 400)) continue;
    let j = i;
    while (j < P.length - 1 && Math.abs(P[j].k) < 1 / 400) j++;
    straights.push({ i, len: P[j].s - P[i].s });
  }
  for (const st of straights.sort((a, b) => b.len - a.len)) {
    let i = st.i;
    while (i < P.length - 1 && (P[i].s - P[st.i].s < 20 || !free(P[i].s))) i++;
    if (P[i].s - P[st.i].s > st.len - 30) continue;
    // (on the inside of the bend the straight leads to: a k over 0 turns left, and a side over 0 is left)
    let j = i;
    while (j < P.length - 1 && Math.abs(P[j].k) < 1 / 400) j++;
    put('arch', i, (Math.sign(P[j].k) || 1) * ARCH_OFF);
    break;
  }
  // The gold clock: on the outside of the tightest bend's exit, 10 m past where the bend opens out
  const order = P.map((p, i) => i).filter(i => Math.abs(P[i].k) > 0).sort((a, b) => Math.abs(P[b].k) - Math.abs(P[a].k));
  for (const peak of order) {
    let i = peak;
    const sign = Math.sign(P[peak].k);
    while (i < P.length - 1 && Math.sign(P[i].k) === sign && Math.abs(P[i].k) > 1 / 400) i++;
    const exit = P[i].s + 10;
    while (i < P.length - 1 && P[i].s < exit) i++;
    if (i >= P.length - 1 || !free(P[i].s)) continue;
    put('gold', i, -sign * (P[i].w / 2 - KERB_IN));
    break;
  }
  // The clocks: one per 500 m, each near its share of the lap, on a straighter stretch
  const n = Math.max(1, Math.round(L / 500));
  for (let c = 0; c < n; c++) {
    const want = L * (c + 0.5) / n;
    const near = P.map((p, i) => i).filter(i => i < P.length - 1 && Math.abs(P[i].k) < 1 / 250 && free(P[i].s))
      .sort((a, b) => gapOf(P[a].s, want) - gapOf(P[b].s, want));
    if (near.length) put('clock', near[0], (c % 2 ? -1 : 1) * OFF);
  }
  return out.sort((a, b) => a.s - b.s);
}

/**
 * Takes what the car drove through this step (crossed its line going forward, within R m of it, on
 * the ground or just over it), once a lap each.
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
    if (pk.kind === 'arch') fire();
    else {
      g.bonus = (g.bonus || 0) + WORTH[pk.kind];
      // (how many of each kind the run took: the result's sum, game.js)
      g.picked ||= {}; g.picked[pk.kind] = (g.picked[pk.kind] || 0) + 1;
    }
    g.events.push({ type: 'pickup', kind: pk.kind, ms: WORTH[pk.kind] || 0, k });
  }
}
