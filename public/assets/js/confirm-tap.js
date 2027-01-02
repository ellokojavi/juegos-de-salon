/**
 * A button that asks for a second tap before it acts («🧹 Clear all» → «Sure?»): the first tap arms it,
 * a second tap within CONFIRM_MS confirms, and the arm lapses on its own after that. One place for the
 * small state machine every game used to write by hand (idle → armed → confirmed or lapsed), so a fix
 * to it reaches every game at once.
 *
 * One arm holds at most one key: arming another key disarms the first, so two buttons that share
 * one arm are never armed together. Buttons that should arm independently each take their own.
 *
 * Only the lapse happens on its own: `onLapse` is called then, for the game to redraw the button.
 * Every other change comes from the game's own code, which redraws as it always does.
 */
export const CONFIRM_MS = 3000;

export function createConfirm({ ms = CONFIRM_MS, onLapse = () => {}, timers = globalThis } = {}) {
  let armed = null;
  let timer = null;
  const stop = () => { if (timer !== null) timers.clearTimeout(timer); timer = null; };
  const api = {
    /** The armed key, or null. */
    get armed() { return armed; },
    is: (key = true) => armed === key,
    /** Arms `key` (restarting the wait if it already was). */
    arm(key = true) {
      stop();
      armed = key;
      timer = timers.setTimeout(() => { timer = null; armed = null; onLapse(key); }, ms);
    },
    /** Disarms with no lapse callback: the game redraws itself. Returns whether something was armed. */
    disarm() {
      const was = armed !== null;
      stop();
      armed = null;
      return was;
    },
    /**
     * A tap on the button of `key`: true when it was armed with that key (the confirming tap, the arm
     * is cleared), false when this tap only armed it.
     */
    tap(key = true) {
      if (armed === key) { api.disarm(); return true; }
      api.arm(key);
      return false;
    },
  };
  return api;
}
