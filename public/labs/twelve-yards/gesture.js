/**
 * Twelve Yards: what the finger asks for, as a shot or a dive (pure; testable in node). Points are { x, y }: CSS px.
 *
 * The shot has two things, both in sight: its DIRECTION, a mark on the goal that goes where the finger drags it, and its POWER, a bar that fills while the finger is down and
 * empties again. Lifting the finger sends him on his run, and then comes the second beat: a tap as the boot meets the ball (a ring closes on it). Nothing is added at random: the mark sways where
 * everybody sees it, and a tap off the beat sends the ball off by as much.
 */
import { BALL } from './flight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/** `gain`: metres the mark moves for a metre of finger; where it begins and how far it goes; how wide it sways at first and after `late` s. */
export const AIM = Object.freeze({ gain: 1.5, from: [0, 1.05], wide: 4.2, high: 3.4, sway: [0.12, 0.5], late: 1.8 });
/** The bar: s to fill (and to empty), m/s with it empty and full, and from where it is too much: the ball climbs, `climb` m at the very top. */
export const POWER = Object.freeze({ fill: 0.85, min: 11, max: 26, red: 0.86, climb: 1.3 });
/** Less than this, s, is a tap. */
export const TAP = 0.14;

/** Where the finger has taken the mark: `from` where it touched, `to` where it is, `metre` how many px a metre of the goal is. */
export const aimOf = (from, to, metre) => ({ x: clamp((to.x - from.x) / metre * AIM.gain, -AIM.wide, AIM.wide), z: clamp(AIM.from[1] + (from.y - to.y) / metre * AIM.gain, BALL, AIM.high) });
/** The mark's sway after `held` s: two rhythms that never meet, so it cannot be learnt by heart. */
export function swayOf(held, seed = 0) { const a = AIM.sway[0] + (AIM.sway[1] - AIM.sway[0]) * smooth(held / AIM.late); return { x: a * Math.sin(held * 5.3 + seed * 6.28), z: a * 0.7 * Math.sin(held * 7.1 + seed * 17) }; }
/** The bar after `held` s: up and down, 0 to 1. */
export const powerOf = held => { const k = (held / POWER.fill) % 2; return k < 1 ? k : 2 - k; };
/** The mark where it is now, sway and all. */
export const markOf = (aim, held, seed) => { const s = swayOf(held, seed); return { x: aim.x + s.x, z: Math.max(BALL, aim.z + s.z) }; };
/** The kick: to the mark, as hard as the bar says; in its red the ball climbs over it. */
export function shotOf(mark, power) { const over = clamp((power - POWER.red) / (1 - POWER.red), 0, 1); return { x: mark.x, z: mark.z + over * POWER.climb, v: POWER.min + (POWER.max - POWER.min) * power ** 0.85, c: 0 }; }

/**
 * The second beat, in s of the run (0 is the boot on the ball): `at` when the tap should come, a hair after the ring has closed, since a finger and a screen take that long; how far off is still `perfect`,
 * and still `good`; from `ready` on a touch is the strike, before it a swipe may change the side.
 */
export const BEAT = Object.freeze({ at: -0.05, ring: -0.09, perfect: 0.05, good: 0.12, ready: -0.34, opens: -0.8 });
/** The beat gets tighter as the shootout goes on (`heat`, 0 to 1). */
export const offBeat = (t, heat = 0) => { const e = (t ?? 0.22) - BEAT.at, p = BEAT.perfect * (1 - 0.25 * heat); return { e, grade: Math.abs(e) <= p ? 'perfect' : e < 0 ? (-e <= BEAT.good ? 'good' : 'early') : e <= BEAT.good ? 'good' : 'late', k: clamp((Math.abs(e) - p) / 0.2, 0, 1) }; };
/** The kick as it was struck: on the beat, to the mark and a little harder; early, the ball is pulled wide and low; late, it goes up and in. */
export function struck(shot, { e, grade, k }) {
  const side = Math.sign(shot.x) || 1, wide = e < 0 ? 1.0 : -0.75, up = e < 0 ? -0.35 : 1.0;
  return { ...shot, x: shot.x + side * wide * k, z: Math.max(BALL, shot.z + up * k), v: shot.v * (grade === 'perfect' ? 1.07 : 1 - 0.24 * k) };
}
/** Changing one's mind in the run: the other side, as high, and a little softer. */
export const otherSide = shot => ({ ...shot, x: -shot.x, v: shot.v * 0.93 });

/** Waiting in goal, the finger moves him along his line: how far to a side, from where it went down. */
export const shuffleOf = (from, to, width) => -clamp((to.x - from.x) / (Math.min(width, 460) * 0.24), -1, 1);

/** The dive of a swipe (from its first point to where the finger is): `wide` px reach a post. The goalkeeper faces the other way: his right is the goal's left. */
export const DIVE = Object.freeze({ start: 12, wide: 0.27, high: 0.2, low: 0.13 });
export function diveOf(from, to, width) {
  const w = Math.min(width, 460), dx = to.x - from.x, dy = to.y - from.y;
  if (Math.hypot(dx, dy) < DIVE.start) return null;
  const x = -clamp(dx / (w * DIVE.wide), -1, 1) * 3, z = dy < 0 ? 1.02 + clamp(-dy / (w * DIVE.high), 0, 1) * 1.4 : 1.02 - clamp(dy / (w * DIVE.low), 0, 1) * 0.88;
  // (straight to a side, the body goes a little down: what most low shots need)
  return { x, z: z - 0.25 * Math.abs(x) / 3 * (dy > -8 ? 1 : 0) };
}
