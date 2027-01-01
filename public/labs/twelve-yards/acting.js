/**
 * Twelve Yards: what each of them does with what he feels (pure): which gesture, towards where, and what the camera shows once the kick has ended. The gestures are
 * people's own, recorded (moves.js). Nobody does the same twice running, and a goal that decides is not lived like the first one.
 *
 *   actOf(good, r, { big, last })          → { name, turn, good }   a gesture of joy or of grief
 *   showOf(verdict, r, { big, replay })    → [{ kind: 'live' | 'again' | 'close', lasts, who }…]   what is seen, in order
 */
/** `big` is for what matters; `turn` how far round he goes as he does it, rad: to the corner, or a little aside (more, and he would spin on his heels); `at` where the gesture is at its best, s, for a close picture to begin. */
const JOY = [{ name: 'skip', big: 1, turn: 0.35, goes: true }, { name: 'star', big: 1, turn: 0.5 }, { name: 'fists', big: 1, turn: 0.6, goes: true }, { name: 'roar', turn: 0.7, at: 0.1 }, { name: 'sky', turn: 0.25, at: 0.15 }, { name: 'open', turn: 0.9 }, { name: 'skip', turn: 0.6, goes: true }];
const GRIEF = [{ name: 'hands', turn: 0.3, at: 0.05 }, { name: 'face', big: 1, turn: 0.5 }, { name: 'crouch', big: 1, turn: 0.2 }, { name: 'again', turn: 0.7, at: 0.05 }, { name: 'no', turn: 0.8 }];

export function actOf(good, r, { big = false, last = null } = {}) {
  const all = (good ? JOY : GRIEF).filter(a => a.name !== last && (!big || a.big)), a = all[Math.floor(r() * all.length) % all.length];
  // (who runs off goes to the right: to the left he would be out of the picture at once)
  return { name: a.name, at: a.at ?? 0.3, turn: a.turn * (a.goes || r() < 0.5 ? -1 : 1), good };
}
/** `who` a close picture is of: the one who has more to tell, and sometimes the other. */
export function showOf(verdict, r, { big = false, replay = true } = {}) {
  const goal = verdict === 'goal' || verdict === 'great', strong = big || verdict === 'great' || verdict === 'save', close = { kind: 'close', lasts: big ? 2 : 1.4, who: verdict === 'save' ? (r() < 0.7 ? 'guard' : 'kicker') : goal ? (r() < 0.75 ? 'kicker' : 'guard') : 'kicker' };
  if (!replay) return r() < 0.75 || big ? [{ kind: 'live', lasts: 0.95 }, close] : [{ kind: 'live', lasts: 1.7 }];
  const again = { kind: 'again' };
  if (!(strong ? r() < 0.8 || big : r() < 0.35)) return [{ kind: 'live', lasts: 1.3 }, again];
  return r() < 0.35 ? [{ kind: 'live', lasts: 0.8 }, close, again] : [{ kind: 'live', lasts: 1.1 }, again, close];
}
