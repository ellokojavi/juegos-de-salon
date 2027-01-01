/**
 * Drift: Isla Mercenario's highway and the land north of it (the owner, 2026-12-12: «al norte de la isla …
 * incluye una autopista con autos que pasan de este a oeste … y agrega un poco de tierra al norte de esta pista
 * y al norte de la isla, pero que no es parte del circuito. Lo que estoy tratando de hacer es imitar un poco la
 * geografía de Mercer Island»; then, the same day: «justo en la cara norte de la pista, en el momento en que el
 * auto va de este a oeste o de oeste a este, la carretera pasa por debajo de la pista. Es como una autopista bajo
 * nivel. Y el auto pasa por encima … una autopista de 3 líneas por lado», and of the readings offered, «paralela,
 * en trinchera», replacing the first day's viaduct and floating bridge).
 *
 * As the real one's I-90 does, a highway of three lanes each way crosses the island's north end: it comes over
 * the lake from the east on a floating bridge, goes down into a trench along the circuit's north face, just
 * south of it, under the circuit where the circuit turns at the north-east and north-west corners, and comes up
 * again out of the trench onto the lake westward, on another floating bridge (the owner, the same day: «la
 * carretera que cruza la isla no va bajo el agua, va siempre por sobre ella»: never a tunnel). The car racing
 * the north face sees its traffic going both ways, a level down beside it. North of the island, across the
 * water, a shore of land with its firs: the mainland, not raced.
 *
 * Its axis (`u`, eastward, `v` across it, northward) follows the north face, gently; its road lies on the
 * trench's floor between the crossings and level on the water past them, ramps between.
 *
 *   highwayOf(track) → { dir, heading(u), half, wall, ua, ub, crossings, floor(u), lake, at(u, v), local(x, y),
 *                        cut(x, y, pad), crosses(points), north(x), land(x, y) } | null
 *     `dir` its general heading and `heading(u)` its heading at u (radians); `half` half its road's width and
 *     `wall` how far from the axis its walls stand, m; it runs from `ua` to `ub` (along u), out over the lake both
 *     ways; `crossings` where the circuit passes over it ({ u, west, east, e, s }, west first); `floor(u)` its
 *     road's height; `lake` the lake's level; `at(u, v)` → [x, y] and `local(x, y)` → [u, v]; `cut(x, y, pad)`
 *     whether (x, y) is on it (`pad` m more each way), `crosses(points)` whether a polygon may reach onto it;
 *     `north(x)` the far shore's line, `land(x, y)` 0 on the water, 1 on that shore's land. Null off the island.
 *   highwayMesh(at, hw, { groundZ, offRoad, road })   its road, walls (a trench's, a floating bridge's sides and
 *                                                 parapets), the circuit's bridges over it and its lamps, into the
 *                                                 world's chunks (`at(x, y)` the chunk's mesh)
 *   groundAround(m, hw, cell, col)                a grid cell it crosses (its ground, or the lake's water), but
 *                                                 for the highway
 *   northFirs(hw, trackId, x0, x1)                the firs of the far shore, as scenery.js's props
 *   traffic(hw, t, out)                           its cars at t seconds: { x, y, z, h, pitch, v }
 *   trafficMesh(m, v, lights)                     car variant v (TRAFFIC.paints), its lamps into `lights`
 */
import { rgb } from '../assets/js/stage3d/gl3d.js';
import { seeded } from './scenery.js';

/**
 * Its sizes, m: its lanes each way and their width, the median and the shoulders; the room between the circuit's
 * barrier on the north face and the trench's wall, and over how long its axis smooths the face's bends; how far
 * under the circuit its road lies at the crossings, and under the north face between them (where its cars are
 * seen from the race: the shallower, the more of them show); the ramps between those; how high over the lake it
 * floats past the island and the ramps up to that from the crossings; how far past the circuit it runs out over
 * the lake (out of sight); how far past the island's tip the far shore begins; the lamps' spacing; how far each
 * side of it no prop stands (so the trench is seen from the north face).
 */
export const HIGHWAY = { lanes: 3, lane: 3.6, median: 1, shoulder: 1.5, room: 3.5, follow: 30, under: 6.5, below: 4.5, ramp: 170, float: 1.3, rise: 200, reach: 480, north: 175, lamp: 48, open: 6 };
/** The traffic: cars a lane over its whole length, their speed (m/s), and the paints. The last two kinds are a van and a truck. */
export const TRAFFIC = {
  perLane: 20, speed: [23, 30],
  paints: ['#e9e6dc', '#1c1f26', '#a7adb5', '#b3262e', '#2d5fa8', '#3e6b4a', '#f1eee6', '#d9a520'],
  kinds: ['car', 'car', 'car', 'car', 'car', 'car', 'van', 'truck'],
};
const LOOK = { asphalt: '#3d3e44', line: '#eeeeea', edge: '#f2d35a', wall: '#a6a7ab', cap: '#c9cacd', barrier: '#c4c5c8', slab: '#8f9196', post: '#6b6e75', lamp: '#fff1c4' };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KERB = 1.5;   // (engine.js TUNING.kerb: the circuit's barrier stands this far past its road's edge)

export function highwayOf(track) {
  if (track.setting !== 'island' || !track.loop) return null;
  const P = track.pts, top = Math.max(...P.map(p => p.y));
  // The north face: the stretch that runs east to west across the top (within 25° of due west). The highway's
  // axis follows it, gently (the face's line smoothed over HIGHWAY.follow m, its bends a highway's), as near
  // south of it as lets the trench's north wall stand HIGHWAY.room m past the face's barrier everywhere: the
  // nearer, the more of the trench the car sees down into (until a draft of 2026-12-12 it ran straight, up to
  // 21 m from the face's barrier, and from the road only the trench's far wall showed)
  const face = P.filter(p => p.y > top - 60 && Math.abs(Math.atan2(Math.sin(p.h - Math.PI), Math.cos(p.h - Math.PI))) < 0.45);
  const mx = face.reduce((a, p) => a + p.x, 0) / face.length, my = face.reduce((a, p) => a + p.y, 0) / face.length;
  let sxx = 0, sxy = 0;
  for (const p of face) { sxx += (p.x - mx) ** 2; sxy += (p.x - mx) * (p.y - my); }
  const dir = Math.atan(sxy / sxx), c = Math.cos(dir), sn = Math.sin(dir);
  const half = HIGHWAY.lanes * HIGHWAY.lane + HIGHWAY.median / 2 + HIGHWAY.shoulder, wall = half + 0.4;
  // (in the fitted line's frame: s along it, eastward, and t across it, northward)
  const frame = (x, y) => [(x - mx) * c + (y - my) * sn, -(x - mx) * sn + (y - my) * c];
  const F = face.map(p => { const [s, t] = frame(p.x, p.y); return { s, edge: t - p.w / 2 - KERB - HIGHWAY.room - wall, e: p.e || 0 }; });
  const smoothed = (key, s) => { let a = 0, n = 0; for (const f of F) { const k = Math.exp(-((s - f.s) ** 2) / (2 * HIGHWAY.follow ** 2)); a += k * f[key]; n += k; } return a / n; };
  const s0 = Math.min(...F.map(f => f.s)) - 500, STEP = 2, rows = Math.ceil((Math.max(...F.map(f => f.s)) + 500 - s0) / STEP);
  const T = [], Z = [];
  for (let i = 0; i <= rows; i++) { T.push(smoothed('edge', s0 + i * STEP)); Z.push(smoothed('e', s0 + i * STEP)); }
  const fall = Math.max(...F.map(f => T[Math.round((f.s - s0) / STEP)] - f.edge));
  const table = (A, s) => { const f = Math.min(rows, Math.max(0, (s - s0) / STEP)), i = Math.min(rows - 1, Math.floor(f)); return A[i] + (A[i + 1] - A[i]) * (f - i); };
  const axis = s => table(T, s) - fall;
  // (u along the axis, as s; v across it from the axis, as t)
  const local = (x, y) => { const [u, t] = frame(x, y); return [u, t - axis(u)]; };
  const at = (u, v) => { const t = v + axis(u); return [mx + u * c - t * sn, my + u * sn + t * c]; };
  const heading = u => dir + Math.atan((axis(u + 1) - axis(u - 1)) / 2);
  // Where the circuit crosses it: every point of it within the trench's width and its barriers', gathered into
  // the two crossings (the north-west corner and the north-east), each at its lowest
  const over = P.map(p => ({ p, l: local(p.x, p.y) })).filter(({ p, l }) => Math.abs(l[1]) <= wall + p.w / 2 + KERB);
  const crossings = [over.filter(q => q.l[0] < 0), over.filter(q => q.l[0] >= 0)].map(qs => ({
    u: qs.reduce((a, q) => (Math.abs(q.l[1]) < Math.abs(a.l[1]) ? q : a)).l[0],
    west: Math.min(...qs.map(q => q.l[0] - q.p.w / 2 - KERB)), east: Math.max(...qs.map(q => q.l[0] + q.p.w / 2 + KERB)),
    e: Math.min(...qs.map(q => q.p.e || 0)), s: qs[0].p.s,
  }));
  const [W, E] = crossings, us = P.map(p => local(p.x, p.y)[0]), ua = Math.min(...us) - HIGHWAY.reach, ub = Math.max(...us) + HIGHWAY.reach;
  // Its road's height: HIGHWAY.under m under the circuit across each crossing, up to HIGHWAY.below m under the
  // north face beside it between them (ramps HIGHWAY.ramp m long), and past the crossings up out of the trench
  // to float HIGHWAY.float m over the lake (ramps HIGHWAY.rise m long), as the island's water level is
  // (scene3d.js shoreZ: a little under the lowest of the road)
  const lake = Math.min(...P.map(p => p.e || 0)) - 1.2, afloat = lake + HIGHWAY.float;
  const zw = W.e - HIGHWAY.under, ze = E.e - HIGHWAY.under;
  const floor = u => {
    if (u < W.west) return zw + (afloat - zw) * smooth(W.west, W.west - HIGHWAY.rise, u);
    if (u > E.east) return ze + (afloat - ze) * smooth(E.east, E.east + HIGHWAY.rise, u);
    const k = smooth(W.east, W.east + HIGHWAY.ramp, u) * (1 - smooth(E.west - HIGHWAY.ramp, E.west, u));
    const base = u <= W.east ? zw : u >= E.west ? ze : zw + (ze - zw) * (u - W.east) / (E.west - W.east);
    return base + Math.max(0, table(Z, u) - HIGHWAY.below - base) * k;
  };
  const cut = (x, y, pad = 0) => { const [u, v] = local(x, y); return u >= ua - pad && u <= ub + pad && Math.abs(v) <= wall + pad; };
  // (whether the polygon of points [x, y, …] may reach onto it: its extent along and across it does)
  const crosses = ps => {
    const L = ps.map(q => local(q[0], q[1])), us = L.map(l => l[0]), vs = L.map(l => l[1]);
    return Math.min(...us) <= ub && Math.max(...us) >= ua && Math.min(...vs) <= wall && Math.max(...vs) >= -wall;
  };
  // The far shore: a gentle line of bays and points, HIGHWAY.north m past the island's tip
  const north = x => top + HIGHWAY.north + 26 * Math.sin(x / 130 + 1.3) + 11 * Math.sin(x / 53 + 0.4);
  const land = (x, y) => smooth(north(x) - 18, north(x) + 6, y);
  return { dir, heading, half, wall, ua, ub, crossings, floor, lake, at, local, cut, crosses, north, land };
}

/**
 * A cell of the ground's grid (or of the lake's water) that the highway crosses (`cell` its two triangles, each
 * three [x, y, z]), clipped to what lies outside the highway, into `m` in colour `col`: the ground's mesh leaves
 * those cells out, so its trench is open from its floor to the sky. (Each triangle is clipped to the four regions
 * outside its strip: north of it, south of it, and past each end between its walls.)
 */
export function groundAround(m, hw, cell, col) {
  const { wall, ua, ub } = hw;
  // (each region as half-planes a·u + b·v + k ≥ 0)
  const regions = [[[0, 1, -wall]], [[0, -1, -wall]], [[-1, 0, ua], [0, 1, wall], [0, -1, wall]], [[1, 0, -ub], [0, 1, wall], [0, -1, wall]]];
  for (const tri of cell) {
    const L = tri.map(([x, y, z]) => [...hw.local(x, y), z]);
    for (const planes of regions) {
      let poly = L;
      for (const [a, b, k] of planes) {
        const out = [], f = q => a * q[0] + b * q[1] + k;
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
          if (fp >= 0) out.push(p);
          if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push(p.map((n, j) => n + (q[j] - n) * t)); }
        }
        poly = out;
        if (poly.length < 3) break;
      }
      if (poly.length < 3) continue;
      const W = poly.map(([u, v, z]) => [...hw.at(u, v), z]);
      for (let i = 1; i + 1 < W.length; i++) m.tri(W[0], W[i], W[i + 1], col);
    }
  }
}

/**
 * Its structure, into the world's chunks (`at(x, y)` the mesh of the chunk there): its road with its lines and a
 * concrete barrier down the median; a wall each side, from its road up to a little over what lies beside it (the
 * ground, `groundZ`, or the lake's water), at least a parapet's height, capped: in the trench a retaining wall,
 * on the water a floating bridge's side; where the circuit crosses over it, a concrete slab under the circuit's
 * road (`road`: its points; `offRoad(x, y)` how far from its edge), its sides seen from beside it; lamp posts on
 * the median.
 */
export function highwayMesh(at, hw, { groundZ, offRoad, road }) {
  const beside = (x, y) => Math.max(groundZ(x, y), hw.lake + 0.25), { half, wall, floor } = hw, C = Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, rgb(v)]));
  const W = (u, v, z) => [...hw.at(u, v), z];
  const step = 6;
  for (let u0 = hw.ua; u0 < hw.ub - 1e-6; u0 += step) {
    const u1 = Math.min(hw.ub, u0 + step), z0 = floor(u0), z1 = floor(u1), m = at(...hw.at((u0 + u1) / 2, 0));
    // (a strip across it, from v0 to v1 (v0 < v1), h over the road; up toward +z)
    const strip = (v0, v1, col, h = 0, uu1 = u1) => { const zz1 = floor(uu1); m.quad(W(u0, v0, z0 + h), W(uu1, v0, zz1 + h), W(uu1, v1, zz1 + h), W(u0, v1, z0 + h), col); };
    strip(-wall, wall, C.asphalt);
    for (const sd of [-1, 1]) {
      // Its lines: a yellow one by the median, a white one by each shoulder, dashes between the lanes
      const o = HIGHWAY.median / 2 + 0.25, e = half - HIGHWAY.shoulder;
      strip(sd < 0 ? -o - 0.15 : o, sd < 0 ? -o : o + 0.15, C.edge, 0.02);
      strip(sd < 0 ? -e : e - 0.15, sd < 0 ? -e + 0.15 : e, C.line, 0.02);
      for (let k = 1; k < HIGHWAY.lanes; k++) { const d = sd * (HIGHWAY.median / 2 + k * HIGHWAY.lane); strip(d - 0.08, d + 0.08, C.line, 0.02, Math.min(u1, u0 + 3)); }
      // Its wall, its face toward the road, a cap on top, its back down to what lies beside it
      const v = sd * wall, out0 = beside(...hw.at(u0, v + sd * 0.6)), out1 = beside(...hw.at(u1, v + sd * 0.6));
      const t0 = Math.max(out0 + 0.35, z0 + 0.9), t1 = Math.max(out1 + 0.35, z1 + 0.9);
      const f = [W(u0, v, z0), W(u1, v, z1), W(u1, v, t1), W(u0, v, t0)];
      if (sd > 0) m.quad(f[0], f[1], f[2], f[3], C.wall); else m.quad(f[1], f[0], f[3], f[2], C.wall);
      const g = [W(u0, v, t0), W(u1, v, t1), W(u1, v + sd * 0.6, t1), W(u0, v + sd * 0.6, t0)];
      if (sd > 0) m.quad(g[0], g[1], g[2], g[3], C.cap); else m.quad(g[1], g[0], g[3], g[2], C.cap);
      const b = [W(u0, v + sd * 0.6, t0), W(u1, v + sd * 0.6, t1), W(u1, v + sd * 0.6, Math.min(t1, out1) - 0.6), W(u0, v + sd * 0.6, Math.min(t0, out0) - 0.6)];
      if (sd > 0) m.quad(b[1], b[0], b[3], b[2], C.wall); else m.quad(b[0], b[1], b[2], b[3], C.wall);
    }
    // The barrier down the median: its two sloped faces and its top
    for (const sd of [-1, 1]) {
      const fa = [W(u0, sd * 0.5, z0), W(u1, sd * 0.5, z1), W(u1, sd * 0.15, z1 + 0.85), W(u0, sd * 0.15, z0 + 0.85)];
      if (sd > 0) m.quad(fa[1], fa[0], fa[3], fa[2], C.barrier); else m.quad(fa[0], fa[1], fa[2], fa[3], C.barrier);
    }
    strip(-0.15, 0.15, C.cap, 0.85);
  }
  // Where the circuit crosses it: under the circuit's road, across the trench, a slab, its sides down to 1.4 m
  // under the road, a little wider than the road and its kerbs
  for (let i = 0; i < road.length; i++) {
    const p = road[i], q = road[(i + 1) % road.length];
    if (!(hw.cut(p.x, p.y, 2) || hw.cut(q.x, q.y, 2))) continue;
    const m = at(p.x, p.y), r = p.w / 2 + KERB + 0.6, rq = q.w / 2 + KERB + 0.6;
    for (const sd of [-1, 1]) {
      const a = [p.x - Math.sin(p.h) * sd * r, p.y + Math.cos(p.h) * sd * r], b = [q.x - Math.sin(q.h) * sd * rq, q.y + Math.cos(q.h) * sd * rq];
      const pts = [[...a, (p.e || 0) - 1.4], [...b, (q.e || 0) - 1.4], [...b, (q.e || 0) - 0.1], [...a, (p.e || 0) - 0.1]];
      // (facing out from the road: left of it at sd 1)
      if (sd < 0) m.quad(pts[0], pts[1], pts[2], pts[3], C.slab); else m.quad(pts[1], pts[0], pts[3], pts[2], C.slab);
    }
  }
  // The lamps on the median, an arm out over each way
  for (let u = Math.ceil(hw.ua / HIGHWAY.lamp) * HIGHWAY.lamp + HIGHWAY.lamp / 2; u < hw.ub - 12; u += HIGHWAY.lamp) {
    const [x, y] = hw.at(u, 0);
    if (offRoad(x, y) < 8) continue;
    const z = floor(u), m = at(x, y);
    m.box(x, y, z + 0.85 + 3.6, 0.12, 0.12, 3.6, hw.heading(u), C.post);
    for (const sd of [-1, 1]) {
      const [ax, ay] = hw.at(u, sd * 1.8), [lx, ly] = hw.at(u, sd * 3.5);
      m.box(ax, ay, z + 8, 0.08, 1.8, 0.08, hw.heading(u), C.post);
      m.box(lx, ly, z + 7.85, 0.3, 0.45, 0.1, hw.heading(u), C.lamp);
    }
  }
}

/**
 * The firs of the far shore (the mainland north of the island) from x0 to x1, as scenery.js's props are, for
 * addProp: in rows back from the water, thinner near it. Seeded by the track.
 */
export function northFirs(hw, trackId, x0, x1) {
  const rnd = seeded(`${trackId}:north`), out = [], cell = 15;
  for (let x = x0; x <= x1; x += cell) for (let k = 0; k < 11; k++) {
    const px = x + rnd() * cell, py = hw.north(px) + 10 + k * cell + rnd() * cell * 0.8, near = k < 2;
    if (rnd() < (near ? 0.35 : 0.6)) out.push({ kind: 'fir', x: px, y: py, r: 2.2 + rnd() * 1.1, v: Math.floor(rnd() * 8) });
  }
  return out;
}

/**
 * Its cars at `t` s, into `out` (reused): each lane's spread over its length, all at the lane's speed, eastbound
 * on the south side and westbound on the north (they keep right), going round from one end to the other out of
 * sight; each { x, y, z, h, pitch, v } (h its heading, pitch nose down positive as mat4.pose takes it).
 */
export function traffic(hw, t, out = []) {
  out.length = 0;
  const u0 = hw.ua, L = hw.ub - u0, rnd = seeded('traffic');
  for (const dir of [1, -1]) for (let lane = 0; lane < HIGHWAY.lanes; lane++) {
    // (the inner lanes the faster)
    const speed = TRAFFIC.speed[0] + (TRAFFIC.speed[1] - TRAFFIC.speed[0]) * (1 - lane / Math.max(1, HIGHWAY.lanes - 1) * 0.8) + rnd() * 1.4;
    const v = -dir * (HIGHWAY.median / 2 + HIGHWAY.lane * (lane + 0.5));
    for (let k = 0; k < TRAFFIC.perLane; k++) {
      const off = (k + 0.6 * rnd()) / TRAFFIC.perLane * L, u = u0 + ((off + dir * speed * t) % L + L) % L, paint = Math.floor(rnd() * TRAFFIC.paints.length);
      const [x, y] = hw.at(u, v), slope = (hw.floor(u + 1) - hw.floor(u - 1)) / 2;
      out.push({ x, y, z: hw.floor(u), h: dir > 0 ? hw.heading(u) : hw.heading(u) + Math.PI, pitch: -dir * Math.atan(slope), v: paint });
    }
  }
  return out;
}

/**
 * A car of the traffic, built round its middle at the road's height, heading +x: variant `v`'s paint and kind
 * (a car, a van, a truck); its headlights and tail lights into `lights` (drawn unlit, they glow at night).
 */
export function trafficMesh(m, v, lights) {
  const kind = TRAFFIC.kinds[v % TRAFFIC.kinds.length], paint = rgb(TRAFFIC.paints[v % TRAFFIC.paints.length]);
  const dark = rgb('#1b1c22'), glass = rgb('#2e3a48'), head = [...rgb('#fff4cc'), 1], tail = [...rgb('#ff3b30'), 1];
  const L = kind === 'truck' ? 5.2 : kind === 'van' ? 2.6 : 2.25, W = kind === 'car' ? 0.9 : 1.1;
  // (the wheels, four dark boxes)
  for (const a of [-L * 0.62, L * 0.62]) for (const sd of [-1, 1]) m.box(a, sd * (W - 0.1), 0.34, 0.34, 0.12, 0.34, 0, dark);
  if (kind === 'truck') {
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
  const rear = kind === 'truck' ? -(L - 0.1) : -L, base = kind === 'car' ? 0.75 : 0.9;
  for (const sd of [-1, 1]) {
    lights.box(L + 0.02, sd * (W - 0.25), base, 0.03, 0.18, 0.1, 0, head);
    lights.box(rear - 0.02, sd * (W - 0.2), base, 0.03, 0.16, 0.1, 0, tail);
  }
  return m;
}
