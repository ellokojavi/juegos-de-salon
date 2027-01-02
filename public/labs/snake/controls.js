/**
 * Culebrita's controls, no DOM (C-2): how a finger's path becomes turns, and how much a turn that comes a moment late
 * is forgiven. Testers felt the swipe slow (2026-12-24): a turn made just after a square waited a whole step for the next.
 */
import { ahead, open, turn } from './engine.js';

/** Pixels before a swipe counts: few for the first turn of a stroke, more for the next ones, as a thumb travels in an arc. */
export const FIRST = 10, NEXT = 16;
/** How much longer one side of the path must be than the other to tell a turn from a diagonal. */
const SLANT_FIRST = 1.1, SLANT_NEXT = 1.25;

/** Reads each finger on its own, so a second thumb does not cut the first one's path. `move` says the direction, or null. */
export function createSwipes() {
  const fingers = new Map();
  return {
    down(id, x, y) { fingers.set(id, { x, y, turned: false }); },
    move(id, x, y) {
      const f = fingers.get(id);
      if (!f) return null;
      const dx = x - f.x, dy = y - f.y, long = Math.max(Math.abs(dx), Math.abs(dy)), short = Math.min(Math.abs(dx), Math.abs(dy));
      if (long < (f.turned ? NEXT : FIRST) || long < short * (f.turned ? SLANT_NEXT : SLANT_FIRST)) return null;
      Object.assign(f, { x, y, turned: true });
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    },
    up(id) { fingers.delete(id); },
  };
}

/** Milliseconds a turn may come late: what a swipe takes to be read and seen, never over 40 % of the step. */
export const graceMs = step => Math.min(60, step * 0.4);

/** Whether the last step, `before` → `after`, can be taken again with the turn `dir`: it went straight, nothing happened in it, and the way is free. */
export const canRetake = ({ before, after, events }, dir) => !events.length && after.dir === before.dir && dir !== before.dir
  && turn(before, dir) === dir && open(before, ahead(before, before.snake[0], dir));

/** Whether going straight on crashes: that step waits the grace for a turn that saves it. */
export const aboutToCrash = s => !open(s, ahead(s, s.snake[0], s.dir));
