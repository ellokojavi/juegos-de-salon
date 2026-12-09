/**
 * Drift: Aletazo's bird crossing the road far ahead, once a race (the owner, 2026-12-06: «una vez por
 * carrera, se pueda ver el pájaro de aletazo pasando por encima de la pista desde lejos y cruzando la ruta»).
 * Pure: where each shows in a race (`planGuests`), where it is (`flybyPose`, `frogPose`) and its low-poly body (`birdMesh`), in
 * Aletazo's colours (cup/games/flap/scene.js): a yellow body, an orange beak, a pink tail, teal wings.
 */

/** How long the crossing takes, s; how far ahead of the car it crosses, m; half its path across, m. */
export const FLY_S = 3.2, AHEAD = 55, HALF = 40, SIZE = 1.4;
/** It comes in from behind: along the road it goes from BACK m before the crossing to FORE m past it (the owner, 2026-12-06: «un poco más desde atrás, para que se note»). */
export const BACK = 45, FORE = 25;
/**
 * It flies as in Aletazo, in hops (the owner, 2026-12-06): a beat of the wings throws it up, then it falls
 * in an arc as it goes on, and the next beat throws it up again. HOP s between beats, each rising HOP_H m.
 */
export const HOP = 0.8, HOP_H = 5;
/** Height over the hop's start `k` s after a beat: thrown up, then falling (a parabola back to 0 at HOP). */
export const hopZ = k => 4 * HOP_H * (k / HOP) * (1 - k / HOP);
/** The wing `k` s after a beat: down hard at the beat, then it settles up (Aletazo's wing, scene.js). */
export const hopWing = k => k < 0.12 ? -0.9 + 7 * k : Math.max(-0.06, 0.35 - 0.7 * (k - 0.12));


/**
 * Where it crosses: the road on from the car's point `idx` of `pts` ({ x, y, h }), far enough that the bird is
 * mid-road while still AHEAD m before a car going `speed` m/s, across the road there; `side` 1 flies from the road's left to its right, −1 the other way.
 */
export function flybyPlan(pts, idx, ground, side, speed = 0) {
  const far = AHEAD + speed * FLY_S / 2;
  let d = 0, i = idx;
  for (let n = 0; n < pts.length - 1 && d < far; n++) {
    const a = pts[i], b = pts[(i + 1) % pts.length]; d += Math.hypot(b.x - a.x, b.y - a.y); i = (i + 1) % pts.length;
  }
  const p = pts[i];
  // (the ground where it crosses, the road's height there, not the car's: on a stage that climbs, the frog
  // hung in the air over a dip ahead, the owner, 2026-12-09, Médanos del Alba)
  return { x: p.x, y: p.y, h: p.h, ground: Number.isFinite(p.e) ? p.e : ground, side };
}

/**
 * Where the bird is `t` s into its crossing: { x, y, z, h (its heading), pitch, flap (wing angle, rad) }.
 * It crosses the road and flies on, the same way and the same hops, never vanishing in sight: the scene drops
 * it once the camera no longer sees it (the owner, 2026-12-06).
 */
export function flybyPose(plan, t) {
  if (t < 0) return null;
  const u = t / FLY_S, c = Math.cos(plan.h), s = Math.sin(plan.h);
  const cx = plan.x, cy = plan.y;   // the point of the road it crosses (flybyPlan)
  const side = plan.side, across = (u * 2 - 1) * HALF * side, on = -BACK + (BACK + FORE) * u;
  const px = -s, py = c;                                                // the road's left
  const x = cx + px * across + c * on, y = cy + py * across + s * on;
  const dx = px * 2 * HALF * side + c * (BACK + FORE), dy = py * 2 * HALF * side + s * (BACK + FORE);   // its way
  const k = t % HOP, vz = 4 * HOP_H / HOP * (1 - 2 * k / HOP);
  const z = plan.ground + 8 - 2 * Math.min(u, 1) + 1.5 * Math.max(0, u - 1) + hopZ(k);
  // nose up as it is thrown, down as it falls (Aletazo's tilt)
  return { x, y, z, h: Math.atan2(dy, dx), pitch: Math.atan2(vz, Math.hypot(dx, dy) / FLY_S) * 0.8, flap: hopWing(k) };
}

/** The bird at a pose, into Mesh `m` (lit low-poly: a faceted ball, a beak, a tail and two flapping wings). */
export function birdMesh(m, p, col) {
  const R = SIZE, c = Math.cos(p.h), s = Math.sin(p.h);
  // local (forward a, left b, up u) to world
  const cp = Math.cos(p.pitch || 0), sp = Math.sin(p.pitch || 0);
  const W = (a0, b, u0) => { const a = a0 * cp - u0 * sp, u = a0 * sp + u0 * cp; return [p.x + c * a - s * b, p.y + s * a + c * b, p.z + u]; };
  const ring = 8, rows = [[-1, 0], [-0.6, 0.8], [0, 1], [0.6, 0.8], [1, 0]];   // the ball: lat rows (z, radius)
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < ring; i++) {
    const a0 = i / ring * Math.PI * 2, a1 = (i + 1) / ring * Math.PI * 2;
    const P = (row, a) => W(Math.cos(a) * rows[row][1] * R * 1.15, Math.sin(a) * rows[row][1] * R, rows[row][0] * R);
    const k = r < 2 ? col.body : col.belly;
    m.tri(P(r, a0), P(r, a1), P(r + 1, a1), r === 0 ? col.belly : col.body).tri(P(r, a0), P(r + 1, a1), P(r + 1, a0), k);
  }
  // the beak and the tail
  m.tri(W(R * 1.05, -R * 0.25, R * 0.15), W(R * 1.05, R * 0.25, R * 0.15), W(R * 1.8, 0, 0), col.beak)
   .tri(W(R * 1.05, R * 0.25, R * 0.15), W(R * 1.05, -R * 0.25, R * 0.15), W(R * 1.05, 0, -R * 0.2), col.beak)
   .tri(W(R * 1.0, 0, -R * 0.2), W(R * 1.8, 0, 0), W(R * 1.05, 0.25 * R, R * 0.15), col.beak);
  m.tri(W(-R * 1.0, 0, R * 0.1), W(-R * 1.8, -R * 0.55, R * 0.5), W(-R * 1.8, R * 0.55, R * 0.5), col.tail)
   .tri(W(-R * 1.0, 0, R * 0.1), W(-R * 1.8, R * 0.55, R * 0.5), W(-R * 1.8, -R * 0.55, R * 0.5), col.tail);
  // the eyes: white, on both sides
  for (const e of [-1, 1]) m.tri(W(R * 0.65, e * R * 0.78, R * 0.45), W(R * 0.95, e * R * 0.55, R * 0.45), W(R * 0.8, e * R * 0.68, R * 0.75), col.eye);
  // the wings: from the shoulders, beating up and down
  for (const e of [-1, 1]) {
    const lift = Math.sin(p.flap) * R * 2.2, span = R * 2.6;
    const root0 = W(R * 0.45, e * R * 0.7, R * 0.2), root1 = W(-R * 0.55, e * R * 0.7, R * 0.2);
    const tip = W(-R * 0.3, e * (R * 0.7 + span * Math.cos(p.flap * 0.8)), R * 0.2 + lift);
    const mid = W(R * 0.25, e * (R * 0.7 + span * 0.6 * Math.cos(p.flap * 0.8)), R * 0.2 + lift * 0.6);
    m.tri(root0, mid, tip, col.wing).tri(root0, tip, mid, col.wing).tri(root0, tip, root1, col.wing).tri(root0, root1, tip, col.wing);
  }
  return m;
}

/*
 * Croc's frog, the other guest (the owner, 2026-12-06: «croc, cruzando la pista… que no sea una amenaza, que se
 * vea desde el fondo»): on the ground, far ahead, it hops across the road as in Croc (a hop, a short rest) and is
 * gone before the car gets there. In Croc's colours (cup/games/croc/scene.js): a green frog in a winter sweater.
 */
export const FROG_HOP = 0.36, FROG_REST = 0.12, FROG_STEP = 4, FROG_UP = 2, FROG_HALF = 12, FROG_SIZE = 1.5;
const FROG_HOPS = Math.ceil(2 * FROG_HALF / FROG_STEP);
export const FROG_S = FROG_HOPS * (FROG_HOP + FROG_REST);

/** Where it crosses: far enough on that it is across before a car going `speed` m/s gets there. */
export function frogPlan(pts, idx, ground, side, speed = 0) {
  const p = flybyPlan(pts, idx, ground, side, 0);
  const far = 45 + speed * FROG_S;
  let d = 0, i = idx;
  for (let n = 0; n < pts.length - 1 && d < far; n++) { const a = pts[i], b = pts[(i + 1) % pts.length]; d += Math.hypot(b.x - a.x, b.y - a.y); i = (i + 1) % pts.length; }
  return { ...p, x: pts[i].x, y: pts[i].y, h: pts[i].h, w: pts[i].w, ground: Number.isFinite(pts[i].e) ? pts[i].e : ground };
}

/** The frog `t` s into its crossing: { x, y, z, h, air (0 resting, 1 mid-hop), squash }; across, it sits on the far side (never vanishing in sight). */
export function frogPose(plan, t) {
  if (t < 0) return null;
  t = Math.min(t, FROG_S - FROG_REST * 0.01);
  const n = Math.floor(t / (FROG_HOP + FROG_REST)), k = t - n * (FROG_HOP + FROG_REST);
  const u = Math.min(1, k / FROG_HOP), air = k < FROG_HOP ? Math.sin(u * Math.PI) : 0;
  const ease = u * u * (3 - 2 * u);
  const across = (-FROG_HALF + (n + ease) * FROG_STEP) * plan.side;
  const c = Math.cos(plan.h), s = Math.sin(plan.h), px = -s, py = c;
  // squashed as it lands and as it pushes off, stretched in the air
  const squash = k < FROG_HOP ? 1 + 0.25 * air : 1 - 0.2 * Math.sin(Math.min(1, (k - FROG_HOP) / FROG_REST) * Math.PI);
  return { x: plan.x + px * across, y: plan.y + py * across, z: plan.ground + FROG_UP * air, h: Math.atan2(py * plan.side, px * plan.side), air, squash };
}

/** The frog at a pose, into Mesh `m`: a squat body in its sweater, a wide head, big eyes on top, legs that kick out. */
export function frogMesh(m, p, col) {
  const R = FROG_SIZE, c = Math.cos(p.h), s = Math.sin(p.h), q = p.squash;
  const W = (a, b, u) => [p.x + c * a - s * b, p.y + s * a + c * b, p.z + u * q];
  const ball = (a0, b0, u0, ra, rb, ru, top, bot, n = 8) => {
    const rows = [[-1, 0], [-0.5, 0.87], [0.2, 0.98], [0.75, 0.66], [1, 0]];
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) {
      const a1 = i / n * Math.PI * 2, a2 = (i + 1) / n * Math.PI * 2;
      const P = (row, a) => W(a0 + Math.cos(a) * rows[row][1] * ra, b0 + Math.sin(a) * rows[row][1] * rb, u0 + rows[row][0] * ru);
      const k = r < 2 ? bot : top;
      m.tri(P(r, a1), P(r, a2), P(r + 1, a2), k).tri(P(r, a1), P(r + 1, a2), P(r + 1, a1), k);
    }
  };
  // the hind legs: folded under it at rest, kicked out back in the air
  const kick = p.air * R * 1.3;
  for (const e of [-1, 1]) {
    m.tri(W(-R * 0.3, e * R * 0.5, R * 0.35), W(-R * 0.9 - kick, e * R * 0.85, R * 0.1), W(-R * 0.2, e * R * 0.75, R * 0.05), col.leg)
     .tri(W(-R * 0.3, e * R * 0.5, R * 0.35), W(-R * 0.2, e * R * 0.75, R * 0.05), W(-R * 0.9 - kick, e * R * 0.85, R * 0.1), col.leg);
    // the arms, reaching forward in the air
    m.tri(W(R * 0.3, e * R * 0.4, R * 0.4), W(R * 0.75 + p.air * R * 0.4, e * R * 0.55, R * 0.02), W(R * 0.5, e * R * 0.3, R * 0.02), col.arm)
     .tri(W(R * 0.3, e * R * 0.4, R * 0.4), W(R * 0.5, e * R * 0.3, R * 0.02), W(R * 0.75 + p.air * R * 0.4, e * R * 0.55, R * 0.02), col.arm);
  }
  ball(0, 0, R * 0.5, R * 0.6, R * 0.55, R * 0.45, col.shirt, col.band);        // the body, in its sweater
  ball(R * 0.25, 0, R * 1.05, R * 0.55, R * 0.7, R * 0.4, col.head, col.head);  // the head
  for (const e of [-1, 1]) {
    ball(R * 0.3, e * R * 0.38, R * 1.45, R * 0.24, R * 0.24, R * 0.24, col.eye, col.eye, 6);
    ball(R * 0.5, e * R * 0.4, R * 1.5, R * 0.1, R * 0.1, R * 0.12, col.pupil, col.pupil, 5);
    ball(R * 0.6, e * R * 0.55, R * 0.95, R * 0.05, R * 0.14, R * 0.1, col.cheek, col.cheek, 5);
  }
  return m;
}

/*
 * Where they show (the owner, 2026-12-06: «el pájaro debe poder aparecer en más de un lugar durante la carrera,
 * pero su aparición es una y de forma aleatoria… pueden aparecer la rana y el pájaro en la misma carrera, pero
 * nunca repetir la aparición»): each race draws, for each guest, one always and the other by chance (GUEST_CHANCE), and where, a
 * spot of the road with an open view ahead; a guest shows once at most, and two never close together.
 */
export const GUEST_CHANCE = 0.5, VIEW = 140, OPEN = 0.45, FROM = 0.12, TO = 0.85, APART = 0.25;

/** The road's points (`s` m along) from which the road ahead stays open, VIEW m on turning less than OPEN rad. */
export function guestSpots(pts, open = OPEN) {
  const len = pts.at(-1).s, out = [];
  let j = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.s < len * FROM || p.s > len * TO) continue;
    let turn = 0; j = Math.max(j, i);
    for (let k = i; k < pts.length - 1 && pts[k].s < p.s + VIEW; k++) turn += Math.abs(wrapA(pts[k + 1].h - pts[k].h));
    if (turn < open && (!out.length || p.s - out.at(-1) >= 20)) out.push(p.s);
  }
  // a twisty road (the city, the lakes) has few such views: there a wider bend counts as open too, so its guests still vary
  return out.length < 8 && open === OPEN ? guestSpots(pts, OPEN * 2) : out;
}
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * The race's guests: [{ kind: 'bird' | 'frog', s }], each at most once, at least one, drawn with `rnd` (Math.random
 * in play): which is sure, whether the other shows, then a spot among `guestSpots`, far from the other guest's (APART of the road).
 */
export function planGuests(pts, rnd = Math.random) {
  const spots = guestSpots(pts), len = pts.at(-1).s, out = [];
  // one of the two always shows (the owner, 2026-12-06: «always to see at least one»); the other, by chance
  for (const [n, kind] of (rnd() < 0.5 ? ['bird', 'frog'] : ['frog', 'bird']).entries()) {
    if (n > 0 && rnd() >= GUEST_CHANCE) continue;
    const free = spots.filter(s => out.every(o => Math.abs(o.s - s) >= len * APART));
    if (free.length) out.push({ kind, s: free[Math.floor(rnd() * free.length)] });
  }
  return out;
}
