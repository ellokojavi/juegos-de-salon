/**
 * Drift: Isla Mercenario's highway and the land north of it (the owner, 2026-12-12: «al norte de la isla,
 * atravesando el circuito, pero no tocándolo, sino que pasando por la cara norte de la isla, incluye una
 * autopista con autos que pasan de este a oeste … y agrega un poco de tierra al norte de esta pista y al norte
 * de la isla, pero que no es parte del circuito. Lo que estoy tratando de hacer es imitar un poco la geografía
 * de Mercer Island»). As the real one's I-90 does, a four-lane highway runs east to west across the island's
 * north end and out over the lake both ways: a viaduct high over the circuit where it crosses it (its piers
 * stand clear of the road, nothing of it touches the race), cars going both ways on it. North of the island,
 * across the water, a shore of land with its firs: the mainland, not raced.
 *
 *   highwayOf(track) → { y, z, low, deckZ(x), half, x0, x1, crossings, north(x), land(x, y), under(x, y, pad) } | null
 *     `y` the highway's middle line (it runs along x), `z` its deck's top over the island, `low` floating on the
 *     lake, `deckZ(x)` the deck's top there, `half` half its width, m; it runs
 *     from x0 to x1; `crossings` where the circuit passes under it ({ x, e, w, s }); `north(x)` the far
 *     shore's line; `land(x, y)` 0 on the water, 1 on that shore's land, between at its edge; `under` whether
 *     (x, y) is under the deck (with `pad` m more each side). Null off the island.
 *   highwayMesh(at, hw, { groundZ, offRoad })      its deck, walls, piers and lamps, into the world's chunks; → the piers' x
 *   northFirs(hw, groundZ)                          the firs of the far shore, as scenery.js's props
 *   traffic(hw, t, out)                             the cars on it at t seconds: { x, y, z, h, pitch, v } each
 *   trafficMesh(m, v, lights)                       car variant v (TRAFFIC.paints), its lamps into `lights`
 */
import { rgb } from './gl3d.js';
import { seeded } from './scenery.js';

/**
 * Its sizes, m: how far south of the island's north tip it crosses, its lanes each way and their width, the
 * median and the shoulders; its deck's clearance over the highest of the circuit under it and its depth; how
 * far past the circuit it stays high, and how long its ramps down to the water are (6 % or so); how high it
 * floats over the lake; the piers' spacing and how clear of the circuit's edge they stand; how far past the
 * island's tip the far shore begins; the lamps' spacing; how far out over the lake it runs past the island.
 */
export const HIGHWAY = { back: 150, lanes: 2, lane: 3.6, median: 1.4, shoulder: 1.6, clear: 9.5, deep: 1.4, high: 14, ramp: 220, float: 1.3, span: 36, pierClear: 4, north: 175, lamp: 72, reach: 480 };
/** The traffic: cars a lane, their speed (m/s), and the paints. The last two variants are a van and a lorry. */
export const TRAFFIC = {
  perLane: 7, speed: [24, 30],
  paints: ['#e9e6dc', '#1c1f26', '#a7adb5', '#b3262e', '#2d5fa8', '#3e6b4a', '#f1eee6', '#d9a520'],
  kinds: ['car', 'car', 'car', 'car', 'car', 'car', 'van', 'lorry'],
};
const LOOK = { side: '#8c8f96', under: '#4f5157', asphalt: '#3d3e44', line: '#eeeeea', edge: '#f2d35a', wall: '#b9bbbf', wallTop: '#d4d5d8', pier: '#9a9ca2', pierDark: '#7d8086', post: '#6b6e75', lamp: '#fff1c4' };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function highwayOf(track) {
  if (track.setting !== 'island' || !track.loop) return null;
  const P = track.pts, ys = P.map(p => p.y), xs = P.map(p => p.x), es = P.map(p => p.e || 0), top = Math.max(...ys);
  const y = top - HIGHWAY.back, crossings = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    if ((a.y > y) !== (b.y > y)) { const t = (y - a.y) / (b.y - a.y); crossings.push({ x: a.x + (b.x - a.x) * t, e: (a.e || 0) + ((b.e || 0) - (a.e || 0)) * t, w: a.w, s: a.s }); }
  }
  const half = HIGHWAY.lanes * HIGHWAY.lane + HIGHWAY.median / 2 + HIGHWAY.shoulder;
  // High over the island, level, the highest of the circuit under it plus the clearance; past the circuit, down
  // ramps to the lake, where it floats (as the real one's floating bridges do), low enough that its cars are seen
  // from the shore road; the water's level is scene3d.js's `shoreZ`
  const z = Math.max(...crossings.map(c => c.e)) + HIGHWAY.clear, low = Math.min(...es) - 1.2 + HIGHWAY.float;
  const cx = crossings.map(c => c.x), w0 = Math.min(...cx) - HIGHWAY.high, w1 = Math.max(...cx) + HIGHWAY.high;
  const deckZ = x => low + (z - low) * (x < w0 ? smooth(w0 - HIGHWAY.ramp, w0, x) : x > w1 ? 1 - smooth(w1, w1 + HIGHWAY.ramp, x) : 1);
  const x0 = Math.min(...xs) - HIGHWAY.reach, x1 = Math.max(...xs) + HIGHWAY.reach;
  // The far shore: a gentle line of bays and points, HIGHWAY.north m past the island's tip
  const north = x => top + HIGHWAY.north + 26 * Math.sin(x / 130 + 1.3) + 11 * Math.sin(x / 53 + 0.4);
  const land = (x, yy) => smooth(north(x) - 18, north(x) + 6, yy);
  const under = (x, yy, pad = 0) => x >= x0 - pad && x <= x1 + pad && Math.abs(yy - y) <= half + pad;
  return { y, z, low, deckZ, half, x0, x1, crossings, north, land, under };
}

/**
 * Its structure, into the world's chunks (`at(x, y)` the mesh of the chunk there): the deck in 12 m spans
 * following its height, its asphalt and lines on top, a concrete wall each side and down the middle, its sides
 * and underside; where it stands high, a pier of two columns and a cap every HIGHWAY.span m down to the ground,
 * but none within HIGHWAY.pierClear m of the circuit's edge (`offRoad(x, y)`: how far (x, y) is from the road's
 * edge); lamp posts on the median. `groundZ(x, y)` the ground's height. Returns the piers' x.
 */
export function highwayMesh(at, hw, { groundZ, offRoad }) {
  const { y, half, deckZ } = hw, D = HIGHWAY.deep, C = Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, rgb(v)])), piers = [];
  const step = 12;
  for (let xa = hw.x0; xa < hw.x1; xa += step) {
    const xb = Math.min(hw.x1, xa + step), za = deckZ(xa), zb = deckZ(xb), m = at((xa + xb) / 2, y);
    // (a point at offset o across it, h over the deck, at either end)
    const A = (o, h) => [xa, y + o, za + h], B = (o, h) => [xb, y + o, zb + h];
    // A slab across it from o0 to o1 (o0 < o1), from h0 to h1 over the deck: its top and its two long sides
    const slab = (o0, o1, h0, h1, top, side) => {
      m.quad(A(o0, h1), B(o0, h1), B(o1, h1), A(o1, h1), top);
      if (side) { m.quad(A(o0, h0), B(o0, h0), B(o0, h1), A(o0, h1), side); m.quad(B(o1, h0), A(o1, h0), A(o1, h1), B(o1, h1), side); }
    };
    // The deck, its sides and its underside
    slab(-half, half, -D, 0, C.asphalt, C.side);
    m.quad(B(-half, -D), A(-half, -D), A(half, -D), B(half, -D), C.under);
    // The lines: a yellow one by the median, a white one by each edge, a white dash between the lanes each way
    const line = (o0, o1, col = C.line, b = xb) => { const k = (b - xa) / (xb - xa); m.quad(A(o0, 0.02), [b, y + o0, za + (zb - za) * k + 0.02], [b, y + o1, za + (zb - za) * k + 0.02], A(o1, 0.02), col); };
    for (const sd of [-1, 1]) {
      const o = HIGHWAY.median / 2 + 0.25, e = half - HIGHWAY.shoulder + 0.1, d = HIGHWAY.median / 2 + HIGHWAY.lane;
      if (sd < 0) { line(-o - 0.15, -o, C.edge); line(-e, -e + 0.15); line(-d - 0.08, -d + 0.08, C.line, Math.min(xb, xa + 4)); }
      else { line(o, o + 0.15, C.edge); line(e - 0.15, e); line(d - 0.08, d + 0.08, C.line, Math.min(xb, xa + 4)); }
      // Its walls: the parapets at the edges
      slab(sd < 0 ? -half : half - 0.4, sd < 0 ? -half + 0.4 : half, 0, 0.9, C.wallTop, C.wall);
    }
    // And down the median, lower
    slab(-0.25, 0.25, 0, 0.75, C.wallTop, C.wall);
  }
  // The piers, where it stands high
  for (let x = Math.ceil(hw.x0 / HIGHWAY.span) * HIGHWAY.span; x <= hw.x1; x += HIGHWAY.span) {
    const z = deckZ(x), cols = [-1, 1].map(sd => [x, y + sd * (half - 2.6)]);
    if (z - hw.low < 2.5) continue;
    // (clear of the circuit: every corner of the pier's footprint, with its cap's reach)
    if ([...cols, [x, y - half], [x, y + half]].some(([px, py]) => offRoad(px, py) < HIGHWAY.pierClear)) continue;
    const m = at(x, y);
    piers.push(x);
    for (const [px, py] of cols) {
      const z0 = groundZ(px, py) - 0.5;
      if (z0 > z - D - 0.5) continue;
      m.box(px, py, (z0 + z - D - 0.6) / 2, 0.8, 0.9, (z - D - 0.6 - z0) / 2, 0, [C.pier, C.pierDark]);
    }
    m.box(x, y, z - D - 0.3, 1.0, half - 1.2, 0.3, 0, [C.pier, C.pierDark]);
  }
  // The lamps on the median, their arms out over both ways
  for (let x = Math.ceil(hw.x0 / HIGHWAY.lamp) * HIGHWAY.lamp + HIGHWAY.lamp / 2; x <= hw.x1; x += HIGHWAY.lamp) {
    const m = at(x, y), z = deckZ(x);
    m.box(x, y, z + 0.75 + 4, 0.12, 0.12, 4, 0, C.post);
    for (const sd of [-1, 1]) {
      m.box(x, y + sd * 1.6, z + 8.7, 0.08, 1.6, 0.08, 0, C.post);
      m.box(x, y + sd * 3.1, z + 8.55, 0.3, 0.45, 0.1, 0, C.lamp);
    }
  }
  return piers;
}

/**
 * The firs of the far shore (the mainland north of the island), as scenery.js's props are, for addProp: in
 * rows back from the water, thinner near it, `HIGHWAY.north`'s shore a few metres in. Seeded by the track.
 */
export function northFirs(hw, trackId) {
  const rnd = seeded(`${trackId}:north`), out = [], cell = 15;
  for (let x = hw.x0; x <= hw.x1; x += cell) for (let k = 0; k < 11; k++) {
    const px = x + rnd() * cell, py = hw.north(px) + 10 + k * cell + rnd() * cell * 0.8, near = k < 2;
    if (rnd() < (near ? 0.35 : 0.6)) out.push({ kind: 'fir', x: px, y: py, r: 2.2 + rnd() * 1.1, v: Math.floor(rnd() * 8) });
  }
  return out;
}

/**
 * The cars on the highway at `t` s, into `out` (reused): each lane's cars evenly spread with a jitter, all
 * moving at the lane's speed, eastbound on the south side and westbound on the north (they keep right). Each
 * { x, y, z, h, pitch, v }: where its middle is on the deck, its heading and slope, its variant.
 */
export function traffic(hw, t, out = []) {
  out.length = 0;
  const L = hw.x1 - hw.x0, rnd = seeded('traffic');
  for (const dir of [1, -1]) for (let lane = 0; lane < HIGHWAY.lanes; lane++) {
    const speed = TRAFFIC.speed[0] + (TRAFFIC.speed[1] - TRAFFIC.speed[0]) * (lane ? 0.85 : 0.35) + rnd() * 2;
    // (eastbound, heading +x, keeps right: the south side; the inner lane the faster)
    const ly = hw.y - dir * (HIGHWAY.median / 2 + HIGHWAY.lane * (HIGHWAY.lanes - lane - 0.5));
    for (let k = 0; k < TRAFFIC.perLane; k++) {
      const off = (k + 0.6 * rnd()) / TRAFFIC.perLane * L, u = ((off + dir * speed * t) % L + L) % L;
      // (on the ramps, its nose up or down the slope: gl3d.js's pitch, positive nose down)
      const x = hw.x0 + u, slope = (hw.deckZ(x + 1) - hw.deckZ(x - 1)) / 2;
      out.push({ x, y: ly, z: hw.deckZ(x), h: dir > 0 ? 0 : Math.PI, pitch: -dir * Math.atan(slope), v: Math.floor(rnd() * TRAFFIC.paints.length) });
    }
  }
  return out;
}

/**
 * A car of the traffic, built round its middle at the deck's height, heading +x: variant `v`'s paint and
 * kind (a car, a van, a lorry); its headlights and tail lights into `lights` (drawn unlit, they glow at night).
 */
export function trafficMesh(m, v, lights) {
  const kind = TRAFFIC.kinds[v % TRAFFIC.kinds.length], paint = rgb(TRAFFIC.paints[v % TRAFFIC.paints.length]);
  const dark = rgb('#1b1c22'), glass = rgb('#2e3a48'), head = [...rgb('#fff4cc'), 1], tail = [...rgb('#ff3b30'), 1];
  const L = kind === 'lorry' ? 5.2 : kind === 'van' ? 2.6 : 2.25, W = kind === 'car' ? 0.9 : 1.1;
  // (the wheels, four dark boxes)
  for (const a of [-L * 0.62, L * 0.62]) for (const sd of [-1, 1]) m.box(a, sd * (W - 0.1), 0.34, 0.34, 0.12, 0.34, 0, dark);
  if (kind === 'lorry') {
    m.box(L - 1.1, 0, 1.35, 1.1, W, 1.0, 0, [paint, paint]);
    m.box(L - 0.6, 0, 1.75, 0.5, W * 0.92, 0.35, 0, glass);
    m.box(-1.2, 0, 1.9, L - 1.3, W * 1.05, 1.5, 0, [rgb('#e9e9e6'), rgb('#d2d3d6')]);
  } else if (kind === 'van') {
    m.box(0, 0, 1.25, L, W, 0.9, 0, [paint, paint]);
    m.box(L - 0.35, 0, 1.5, 0.4, W * 0.95, 0.4, 0, glass);
  } else {
    m.box(0, 0, 0.72, L, W, 0.38, 0, [paint, paint]);
    m.box(-0.15, 0, 1.28, L * 0.55, W * 0.9, 0.2, 0, [paint, glass]);
    m.box(-0.15, 0, 1.28, L * 0.56, W * 0.86, 0.18, 0, glass);
  }
  const rear = kind === 'lorry' ? -(L - 0.1) : -L, base = kind === 'car' ? 0.75 : 0.9;
  for (const sd of [-1, 1]) {
    lights.box(L + 0.02, sd * (W - 0.25), base, 0.03, 0.18, 0.1, 0, head);
    lights.box(rear - 0.02, sd * (W - 0.2), base, 0.03, 0.16, 0.1, 0, tail);
  }
  return m;
}
