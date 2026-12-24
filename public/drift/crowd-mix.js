/**
 * Drift: how the crowds sound from the car, recorded applause in place of the filtered noise (the lab's
 * `drift-crowd`; the owner, 2026-12-05: «cada vez que el auto pasara cerca de una gradería con gente, parte de
 * este sonido apareciera y desapareciera a la distancia, simulando el efecto Doppler»). Pure, for node; audio.js
 * plays it.
 *
 * Two kinds of crowd, each its own looped recording (sounds/):
 *   stands   the grandstands (scenery.js `stands`, 22 m along the road): a big crowd's applause
 *            (stand.mp3, 15 s of a freesound crowd, the loop's end faded into its start)
 *   groups   the fans by the road (scenery.js `crowd`, kind 'fan'), gathered in groups of the fans within
 *            GROUP_GAP of each other: two cuts of small groups (group-1…2.mp3, the owner's own, 2026-12-06), each group one at random, from a random point;
 *            louder the bigger it is. In the lab (`drift-handfuls`; the owner, 2026-12-24: «cheering sounds for
 *            smaller groups … depending on the group size»), a handful (fewer than HANDFUL fans) sings one of two
 *            recordings of a few voices instead (handful-1…2.mp3), and the clapping ones stay with the bigger groups
 * For each, the one nearest the car: loud by the distance to its nearest point (so a stand sounds the same
 * all along it), higher as the car closes in and lower as it leaves (Doppler), muffled far, and in the ear
 * on its side.
 *
 *   fanGroups(fans, { handfuls, rnd }) → [{ x, y, n, clip }]
 *   nearestStand(stands, x, y) → { d, px, py } | null
 *   heard({ d, px, py }, car, half) → { gain 0…1, rate, cutoff Hz, pan -1…1 }
 */

/** Fans closer than this (m) are one group. */
export const GROUP_GAP = 10;
/** The speed of sound (m/s), for the Doppler shift. */
export const SOUND = 343;
/** Beyond this (m) a crowd is not heard. */
export const FAR = 140;
/** Where each is half as loud (m past its first few metres): a stand carries further than a group. */
export const HALF = { stand: 22, group: 20 };
/** The groups' level against the stands' (the owner, 2026-12-05: «usa 150 % para volumen de grupo»; then
 * 2026-12-06: «bájale el volumen al público de tamaño pequeño … un 20 % más tenue»: 1.5 × 0.8). */
export const GROUP_LEVEL = 1.2;
/** How many group recordings there are. */
export const GROUP_CLIPS = 2;
/** How many recordings of a handful there are (their clips are numbered after the groups'). */
export const HANDFUL_CLIPS = 2;
/** Fewer fans than this are a handful: on the 20 courses a group is 1 to 5 fans (two of 13 and 14) or 15 to 36. */
export const HANDFUL = 15;

/** The fans gathered into groups (single link within GROUP_GAP): their middle, how many, and which recording each sings (`handfuls`: the small ones their own). */
export function fanGroups(fans, { handfuls = false, rnd = Math.random } = {}) {
  const id = new Array(fans.length).fill(-1), groups = [];
  for (let i = 0; i < fans.length; i++) {
    if (id[i] >= 0) continue;
    const k = groups.length, todo = [i], mem = [];
    id[i] = k;
    while (todo.length) {
      const a = todo.pop(); mem.push(a);
      for (let j = 0; j < fans.length; j++) if (id[j] < 0 && Math.hypot(fans[a].x - fans[j].x, fans[a].y - fans[j].y) < GROUP_GAP) { id[j] = k; todo.push(j); }
    }
    const x = mem.reduce((s, a) => s + fans[a].x, 0) / mem.length, y = mem.reduce((s, a) => s + fans[a].y, 0) / mem.length;
    const few = handfuls && mem.length < HANDFUL, of = few ? HANDFUL_CLIPS : GROUP_CLIPS;
    groups.push({ x, y, n: mem.length, clip: (few ? GROUP_CLIPS : 0) + Math.floor(rnd() * of) % of });
  }
  return groups;
}

/** The nearest point of the nearest stand (each a segment `len` m long along its heading `h`). */
export function nearestStand(stands, x, y) {
  let best = null;
  for (const s of stands || []) {
    const ux = Math.cos(s.h), uy = Math.sin(s.h), half = (s.len || 0) / 2;
    const t = Math.max(-half, Math.min(half, (x - s.x) * ux + (y - s.y) * uy));
    const px = s.x + ux * t, py = s.y + uy * t, d = Math.hypot(x - px, y - py);
    if (!best || d < best.d) best = { d, px, py };
  }
  return best;
}

/** The nearest group singing recording `clip`, or null. */
export function nearestGroup(groups, clip, x, y) {
  let best = null;
  for (const g of groups || []) if (g.clip === clip) { const d = Math.hypot(x - g.x, y - g.y); if (!best || d < best.d) best = { d, px: g.x, py: g.y, n: g.n }; }
  return best;
}

/**
 * How a crowd at its nearest point (px, py), d m away, sounds from the car at (x, y) heading h moving (vx, vy) m/s:
 * the gain (0…1), the playback rate (Doppler), the low-pass cutoff (Hz) and the pan (-1 left … 1 right).
 */
export function heard({ d, px, py }, { x, y, h, vx, vy }, half) {
  if (!(d < FAR)) return { gain: 0, rate: 1, cutoff: 700, pan: 0 };
  const rx = x - px, ry = y - py, vr = d > 0.1 ? (vx * rx + vy * ry) / d : 0;   // + the car moving away
  const rate = Math.max(0.75, Math.min(1.3, SOUND / (SOUND + vr)));
  const gain = 1 / (1 + (Math.max(0, d - 6) / half) ** 2);
  // The crowd's side of the car: + on its left (the heading turns counter-clockwise)
  const side = d > 0.1 ? Math.sin(Math.atan2(-ry, -rx) - h) : 0;
  return { gain, rate, cutoff: 700 + 11000 * gain ** 1.5, pan: Math.max(-1, Math.min(1, -side * (0.3 + 0.6 * gain))) };
}

/** A group's size as a share of a full one's level: a handful still heard (the owner: «siguen sintiéndose un poco suaves»). */
export const groupSize = n => Math.min(1, 0.65 + n / 40);
