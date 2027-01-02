/**
 * Drift: the ghost (the owner, 2026-11-27: «seguir la mejor versión de uno mismo … el récord actual de
 * uno, como fantasma»; docs/rally/core.md §9). This phase races your own record on this phone: every
 * clean run is recorded, and the best one on each circuit comes back as a translucent car that drives
 * its line, with the gap to it on the clock. The three times just above the player's on the circuit's
 * board race as rivals (rivals.js, board.js; the owner, 2026-12-01).
 *
 * A run is recorded as the car's pose every SAMPLE_MS of the race clock (`g.t`): x, y, heading, height and progress along the race (v 2, the redesign A4: over its
 * laps; v 1, along one lap, is dropped; v 3 since the race is two laps, 2026-12-01: a three-lap record is dropped; v 4 since the pads on the road push instead of taking seconds off, 2026-12-02: a time with clocks taken off is dropped), and the race clock at each line (`gates`, the redesign A6;
 * a ghost kept before has none, and its lines are read off its poses). Poses, not the thumb's inputs, so
 * a ghost stays right when the car's handling is tuned. It is kept per circuit, with the circuit's
 * length, so a circuit drawn again drops its old ghost. A real player's run keeps their profile's name
 * (`name`), drawn over the ghost (ghost-label.js); a simulated driver's ghost (`sim`) has no name.
 *
 *   recorder() → { add(g), ghost(g) }      add a pose each frame; the finished run's ghost
 *   load(trackId, length) / keep(ghost)     the saved record of a circuit (localStorage)
 *   better(ghost, saved)                    whether a run beats the saved one
 *   poseAt(ghost, tMs, pace = 1)            where the ghost is at the race clock tMs (pace 1.01: 1 % faster),
 *                                           with the name to show over it (`ghostName`: none for a simulated driver)
 *   gapAt(ghost, progress, tMs, pace = 1)   seconds behind the ghost (negative: ahead) at this progress,
 *                                           tMs on the race clock
 *   lapProgress(g)                          the car's progress (m), 0 on the start line until the first gate
 *   raceProgress(g)                         the same over the race: the laps done and this one's (the redesign A4)
 */
import { doneShare } from './minimap.js';
import { leerYo } from '../assets/js/jugador.js';

export const SAMPLE_MS = 100;
/** The ghosts' version: 4 since the race clock is the crossing time (no clocks taken off it); 5 since the pads add to the turbo and sit at the bends' exits (2026-12-04). */
export const GHOST_V = 6;   // 6 since the circuits were drawn again (2026-12-05)
/** How far along the lap the car is (m), the start line counted as 0 until the first gate (as the minimap). */
export const lapProgress = g => doneShare(g) * g.track.length;
/** How far along the race (m): the laps behind the car and this one's progress. */
export const raceProgress = g => (g.mode === 'done' ? g.track.laps - 1 : g.lap || 0) * g.track.length + lapProgress(g);
const KEY = id => `juegos-de-salon:drift:ghost:${id}`;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

/**
 * A run's samples as a short text (the review of 2026-12-07: a run was ~29 KB of JSON, 6 of them on a cover):
 * each channel as whole tenths (the heading hundredths, the precision it is kept at), the change of its
 * change from one sample to the next (a car's speed changes little in 0.1 s), each number zigzagged into
 * one URL-safe character per 5 bits, the 6th saying "more follows". Lossless: `unpack(pack(s))` is s.
 */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const SCALE = [10, 10, 100, 10, 10];
export function pack(s) {
  const n = s.length / 5, last = [0, 0, 0, 0, 0], step = [0, 0, 0, 0, 0];
  let out = '';
  for (let i = 0; i < n; i++) for (let c = 0; c < 5; c++) {
    const k = Math.round(s[i * 5 + c] * SCALE[c]), d = k - last[c], dd = d - step[c];
    last[c] = k; step[c] = d;
    let z = dd < 0 ? -2 * dd - 1 : 2 * dd;
    do { const b = z & 31; z = Math.floor(z / 32); out += ABC[b | (z ? 32 : 0)]; } while (z);
  }
  return out;
}
export function unpack(text) {
  const out = [], last = [0, 0, 0, 0, 0], step = [0, 0, 0, 0, 0];
  let c = 0, z = 0, mul = 1;
  for (const ch of text) {
    const b = ABC.indexOf(ch);
    if (b < 0) return null;
    z += (b & 31) * mul; mul *= 32;
    if (b & 32) continue;
    const dd = z % 2 ? -(z + 1) / 2 : z / 2;
    step[c] += dd; last[c] += step[c];
    out.push(last[c] / SCALE[c]);
    c = (c + 1) % 5; z = 0; mul = 1;
  }
  return c === 0 && mul === 1 ? out : null;
}

export function recorder() {
  let s = [], next = 0;
  return {
    /** Adds the car's pose when the race clock has passed the next sample. */
    add(g) {
      if (g.mode !== 'play' && g.mode !== 'done') return;
      while (g.t >= next) {
        const c = g.car;
        s.push(r1(c.x), r1(c.y), r2(c.h), r1((c.e || 0) + Math.max(0, c.z || 0)), r1(raceProgress(g)));
        next += SAMPLE_MS;
      }
    },
    /** The finished run as a ghost: null for a run that did not finish. */
    ghost(g) {
      if (g.mode !== 'done') return null;
      const name = playerName();
      return { v: GHOST_V, track: g.track.id, len: Math.round(g.track.length), time: Math.round(g.t), clock: Math.round(g.t), s: s.slice(), gates: g.splits.slice(), ...(name ? { name } : {}) };
    },
    reset() { s = []; next = 0; },
  };
}

/** The name of the player on this phone (their profile's), or null. */
export function playerName(storage = globalThis.localStorage) {
  try { const n = leerYo(storage)?.n; return typeof n === 'string' && n.trim() ? n.trim().slice(0, 20) : null; } catch (_) { return null; }
}

/**
 * The name to show over a ghost: a real player's run carries its driver's name; a record kept on this
 * phone before names were kept is this phone's player. A simulated driver's ghost (`sim`), a virtual
 * rival's too (rivals.js), has none: it races as a plain ghost.
 */
export function ghostName(ghost, storage = globalThis.localStorage) {
  if (!ghost) return null;
  if (ghost.sim) return null;
  return ghost.name || playerName(storage);
}

/** Each ghost's name, worked out once (the scenes ask every frame). */
const names = new WeakMap();
const nameOf = ghost => { if (!names.has(ghost)) names.set(ghost, ghostName(ghost)); return names.get(ghost); };

export function load(trackId, length, storage = globalThis.localStorage) {
  try {
    const o = JSON.parse(storage?.getItem(KEY(trackId)) || 'null');
    // (kept packed since 2026-12-07, `pack`; one kept before has its samples as `s`)
    if (o && typeof o.d === 'string') { o.s = unpack(o.d); delete o.d; }
    return o && o.v === GHOST_V && o.len === Math.round(length) && Array.isArray(o.s) && o.s.length >= 10 ? o : null;
  } catch (_) { return null; }
}

export function keep(ghost, storage = globalThis.localStorage) {
  try { const { s, ...rest } = ghost; storage?.setItem(KEY(ghost.track), JSON.stringify({ ...rest, d: pack(s) })); return true; } catch (_) { return false; }
}

/** A run beats the saved record with a lower time. */
export const better = (ghost, saved) => !!ghost && (!saved || ghost.time < saved.time);

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * The same race driven in `time` ms (a little less than its own): every sample taken that much sooner,
 * the line and the heading as they were (rivals.js: a virtual rival faster than a player who beat the
 * whole ladder, the owner, 2026-12-02).
 */
export function hastened(ghost, time) {
  const f = ghost.time / time, n = Math.floor(time / SAMPLE_MS) + 1, src = ghost.s, m = src.length / 5, s = [];
  for (let k = 0; k < n; k++) {
    const g = Math.min(m - 1, k * f), i = Math.floor(g), j = Math.min(m - 1, i + 1), u = g - i, a = i * 5, b = j * 5;
    s.push(...[0, 1, 2, 3, 4].map(c => Math.round((src[a + c] + (c === 2 ? wrap(src[b + c] - src[a + c]) : src[b + c] - src[a + c]) * u) * 100) / 100));
  }
  return { ...ghost, time: Math.round(time), clock: Math.round(time), s, gates: (ghost.gates || []).map(t => Math.round(t / f)) };
}

/** The ghost's pose at the race clock tMs; with pace above 1 it runs that much faster. Past its finish it stays there. */
export function poseAt(ghost, tMs, pace = 1) {
  const s = ghost.s, n = s.length / 5;
  const f = Math.max(0, (tMs * pace) / SAMPLE_MS), i = Math.min(n - 1, Math.floor(f)), j = Math.min(n - 1, i + 1), u = Math.min(1, f - i);
  const a = i * 5, b = j * 5;
  const x = s[a] + (s[b] - s[a]) * u, y = s[a + 1] + (s[b + 1] - s[a + 1]) * u;
  const h = s[a + 2] + wrap(s[b + 2] - s[a + 2]) * u, z = s[a + 3] + (s[b + 3] - s[a + 3]) * u;
  // Its nose follows the slope between the two samples
  const run = Math.hypot(s[b] - s[a], s[b + 1] - s[a + 1]);
  const pitch = run > 0.3 ? -Math.atan2(s[b + 3] - s[a + 3], run) : 0;
  return { x, y, h, z, pitch, done: f >= n - 1, name: nameOf(ghost) };
}

/**
 * How far behind the ghost (s) the car is at this progress: the race clock now minus the ghost's race
 * clock when it first got this far, so + means the ghost is ahead on the road right now (the live
 * standings, standings.js). Past the ghost's last sample it has finished: ahead by how long ago it did.
 * Null before the ghost has data for it.
 */
export function gapAt(ghost, progress, tMs, pace = 1) {
  const s = ghost.s, n = s.length / 5;
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    const p = s[i * 5 + 4];
    if (p > best) best = p;
    // The first sample that reaches this progress (the start line's wrap is before the first gate)
    if (best >= progress && progress > 1) {
      const prev = i ? s[(i - 1) * 5 + 4] : 0, k = p > prev ? (progress - prev) / (p - prev) : 1;
      const tg = (i - 1 + Math.max(0, Math.min(1, k))) * SAMPLE_MS / pace;
      return (tMs - tg) / 1000;
    }
  }
  return n && progress > 1 ? (tMs - (n - 1) * SAMPLE_MS / pace) / 1000 : null;
}
