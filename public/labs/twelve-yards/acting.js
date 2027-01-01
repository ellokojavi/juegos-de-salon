/**
 * Twelve Yards: what each of them does with what he feels (pure): which gesture, towards where, and what the camera shows once the kick has ended. The gestures are the ones
 * football is full of (dances.js). Nobody does what was done in the last kicks (`last`), and a goal that decides is not lived like the first one.
 *
 *   actOf(good, r, { who, big, last })     → { name, turn, pose, lasts, at, spins, good }   a gesture of joy or of grief, for who kicks or who keeps goal
 *   showOf(verdict, r, { big, replay })    → [{ kind: 'live' | 'again' | 'close', lasts, who }…]   what is seen, in order
 */
import { DANCES, danced } from './dances.js';

/** [name, how far round he goes as he does it (rad; who runs off goes to the right, where he is seen), only when it matters]. */
const JOY = {
  kicker: [['floss', 0.9], ['spin', Math.PI, 1], ['slide', -0.5, 1], ['plane', -0.5, 1], ['cross', 0.9], ['cradle', 0.8], ['sky', 0.3, 1], ['pump', 0.7], ['floss', -0.9, 1]],
  guard: [['roar', 0.3, 1], ['pump', 0.4], ['cross', 0.3], ['floss', 0.3, 1], ['sky', 0.2, 1], ['roar', -0.3]],
};
/** Who fails makes himself small: he covers his head or his face, goes down, looks at the ground. */
const GRIEF = { kicker: [['head', 0.4], ['face', 0.3, 1], ['knees', 0.2, 1], ['hips', 0.8], ['squat', 0.3, 1]], guard: [['pound', 0.2, 1], ['hips', 0.3], ['knees', 0.2, 1], ['head', 0.3]] };

export function actOf(good, r, { who = 'kicker', big = false, last = [] } = {}) {
  const all = (good ? JOY : GRIEF)[who].filter(([name, , strong]) => !last.includes(name) && (!big || strong)), [name, turn] = all[Math.floor(r() * all.length) % all.length], { lasts, at = 0.1, spins = false, goes = false } = DANCES[name];
  return { name, turn: turn * (goes || r() < 0.5 ? 1 : -1), pose: (t, place) => danced(name, t, place), lasts, at, spins, good };
}
/** `who` a close picture is of: the one who has more to tell, and sometimes the other. */
export function showOf(verdict, r, { big = false, replay = true } = {}) {
  const goal = verdict === 'goal' || verdict === 'great', strong = big || verdict === 'great' || verdict === 'save', close = { kind: 'close', who: verdict === 'save' ? (r() < 0.7 ? 'guard' : 'kicker') : goal ? (r() < 0.8 ? 'kicker' : 'guard') : 'kicker' };
  if (!replay) return [{ kind: 'live', lasts: 0.95 }, close];
  const again = { kind: 'again' };
  if (!(strong ? r() < 0.85 || big : r() < 0.5)) return [{ kind: 'live', lasts: 1.3 }, again];
  return r() < 0.35 ? [{ kind: 'live', lasts: 0.8 }, close, again] : [{ kind: 'live', lasts: 1.1 }, again, close];
}
