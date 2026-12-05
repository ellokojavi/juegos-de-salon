/**
 * Drift: upright or sideways (the owner, 2026-12-03: «El uso del teléfono horizontal es voluntario»; then,
 * the turn waited for by a screen having stuck: «pongamos el control que decida si se juega vertical u
 * horizontal en la portada … mantén el menú en pantalla vertical y solamente cambia a horizontal una vez
 * que empieza la cuenta regresiva»).
 *
 * - The cover's choice, `pickRow`, beside «Empezar»: a phone upright (Vertical) or on
 *   its side (Horizontal, picked on a new phone: the owner, 2026-12-05), each drawn as an outline over its name, the one picked lit, kept on this phone
 *   (ORIENT_KEY). In «Empezar»'s row:
 *   a row of its own pushed «Empezar» below the fold of a short phone (landing-fold, 27 to 63 px).
 * - Horizontal, `sideways(on)`: from the countdown on, the race is drawn on its side. A page cannot turn a
 *   phone, and one whose rotation is locked never turns the page, so the page turns itself: while the
 *   screen is taller than wide, `body.dr-turned` (style.css) turns it a quarter clockwise, for a phone held
 *   with its top to the left. A phone that does turn the page (rotation unlocked) makes it wider than tall:
 *   the class goes and the browser's own landscape shows, the same picture. The menus (cover, result) stay
 *   upright: the class asks for `body.jugando` too, and leaving the race clears it.
 *
 *   load() → { pick: 'portrait' | 'landscape' }      keep(o)
 *   pickRow({ T, onPick }) → the cover's two buttons
 *   turnedNow(on, upright) → whether the page turns itself
 *   sideways(on, onChange)   on/off; onChange() each time the page turns or turns back (the scene resizes)
 *   upright() → whether the screen is taller than wide
 */
import { el } from '../../assets/js/ui.js';

export const ORIENT_KEY = 'juegos-de-salon:drift:orient';
export const PICKS = ['portrait', 'landscape'];

export function load() {
  let o = {};
  try { o = JSON.parse(globalThis.localStorage?.getItem(ORIENT_KEY) || '{}') || {}; } catch (_) { o = {}; }
  return { pick: PICKS.includes(o.pick) ? o.pick : 'landscape' };
}
export function keep(o) {
  try { globalThis.localStorage?.setItem(ORIENT_KEY, JSON.stringify({ pick: PICKS.includes(o.pick) ? o.pick : 'landscape' })); } catch (_) { /* private mode: this visit */ }
}

export const upright = () => !!globalThis.matchMedia?.('(orientation: portrait)').matches;

/** Whether the page draws the race on its side itself: Horizontal, and the screen still taller than wide. */
export const turnedNow = (on, up) => !!on && !!up;

let want = false, changed = null, wired = false;
function fit() {
  const t = turnedNow(want, upright()), body = document.body;
  if (body.classList.contains('dr-turned') === t) return;
  body.classList.toggle('dr-turned', t);
  changed?.();
}
/** Horizontal on (from the countdown) or off (leaving the race); `onChange` after each turn of the page. */
export function sideways(on, onChange) {
  want = !!on; if (onChange) changed = onChange;
  if (!wired) {
    wired = true;
    // (every signal a browser may give of a turn: some give the media query's change late or not at all)
    addEventListener('resize', fit); addEventListener('orientationchange', fit);
    globalThis.matchMedia?.('(orientation: portrait)').addEventListener?.('change', fit);
  }
  fit();
}

/** The cover's choice: two buttons, a phone's outline over its name, the one kept lit. */
export function pickRow({ T, onPick }) {
  const row = el('div', { class: 'seg dr-orient-pick', id: 'orient-pick', role: 'group', 'aria-label': T.orientLabel });
  const paint = () => {
    const now = load().pick;
    row.replaceChildren(...PICKS.map(k => el('button', {
      type: 'button', class: now === k ? 'on' : '', 'aria-pressed': String(now === k), 'data-pick': k,
      onClick: () => { keep({ pick: k }); paint(); onPick?.(k); },
      'aria-label': k === 'landscape' ? T.orientLandscape : T.orientPortrait, title: k === 'landscape' ? T.orientLandscape : T.orientPortrait,
    }, el('span', { class: 'dr-orient-phone' + (k === 'landscape' ? ' dr-orient-phone--side' : ''), 'aria-hidden': 'true' }),
      el('span', { class: 'dr-orient-cap', 'aria-hidden': 'true' }, k === 'landscape' ? T.orientLandscape : T.orientPortrait))));
  };
  paint();
  return row;
}
