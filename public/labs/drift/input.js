/**
 * Drift: the controls (docs/rally/core.md, section 6). Turns touch and keys into the numbers the engine
 * takes, { steer, throttle, brake, handbrake, onPurpose }, and knows nothing of the engine's state.
 *
 * One control, the circle (the owner, 2026-11-29: «solamente dejemos un círculo que permita acelerar,
 * desacelerar y doblar hacia los dos lados»): one finger lands anywhere and is the centre of a circle.
 * Slid up it accelerates, slid down it brakes (and the car stopped, it backs up: engine.js), slid sideways
 * it steers; all at once and analogue, so a bend can be braked into while turning. Held at the centre
 * the car rolls. The circle is drawn just above the finger, where the finger does not cover it, with a
 * dot that follows it (green above, red below).
 *
 * Simple (a finger held drove on, a second one braked) and Pro (a wheel and a pedal) are gone: with
 * Simple the finger could not ease off or brake, which the owner missed (the stick had it before the
 * redesign A3 chose Simple, 2026-11-28).
 *
 * The drift's way in (engine.js, the redesign A2) is a second finger: held, the handbrake; a tap of it
 * (lifted within TAP s) pulls the handbrake for PULL s after, so tapped while turning into a bend it
 * starts a drift. Drifts start only so, on purpose (`onPurpose`): a slide never becomes one by itself.
 * The keyboard is always on: ←/→ or A/D steer, ↑/W accelerates, ↓/S brakes, space is the handbrake.
 */

/** The second finger: a tap lifted within TAP s pulls the handbrake for PULL s after it. */
export const TAP = 0.2, PULL = 0.25;
/**
 * The circle's vertical travel, as shares of `reach`: a dead zone (DEAD) around where the finger landed,
 * so a finger held still only rolls, then full throttle up or full brake down at FULL (some 45 px: the
 * owner, 2026-11-28, «no permite reversa»: at the whole 75 px a thumb near the screen's edge rarely got
 * to full brake, and half a brake backed up too slowly to feel). Sideways, full lock at `reach`.
 * The brake comes in sooner (FULL_BRAKE, some 34 px): down is where a thumb in trouble goes, and it
 * should bite before the thumb runs out of screen (the owner, 2026-11-29: «mayor control … en la zona
 * roja del círculo»).
 */
export const DEAD = 0.1, FULL = 0.6, FULL_BRAKE = 0.45;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/**
 * The steering's curve (the owner, 2026-11-27: «Calibra los controles…»): a finger's offset x in
 * [−1, 1] steers x × (SOFT + (1 − SOFT) x²), so the first part of its travel turns half as much and full
 * travel is still full lock. A steady finger places the car finely; a shaky one wanders less
 * (tools/generators/drift-humans.mjs: with the straight line, a novice's tremor ran them off the road).
 */
export const SOFT = 0.5;
export const curve = x => x * (SOFT + (1 - SOFT) * x * x);
/** Throttle and brake for a finger `dy` (shares of reach, down positive) from where it landed. */
export const pedalOf = dy => ({
  throttle: clamp((-dy - DEAD) / (FULL - DEAD), 0, 1),
  brake: clamp((dy - DEAD) / (FULL_BRAKE - DEAD), 0, 1),
});

/** The gap between the finger and the near edge of its circle, px (about 1.5 cm: clear of the finger's pad). */
const LIFT = 56;

/**
 * @param {HTMLElement} stage   the element touched (it carries `touch-action: none` in the CSS)
 * @param {object} [o]
 * @param {number} [o.reach]    px of finger travel for full steering (the circle's radius)
 * @param {() => void} [o.onFirst]   called on the first input of a run (the hint leaves)
 */
export function controls(stage, { reach = 75, onFirst = () => {} } = {}) {
  const touches = new Map();   // id → { role: 'circle' | 'hand', x0, y0, x, y, at, ring, dot, gx, gy }
  const keys = new Set();
  const off = new AbortController();
  const opt = { signal: off.signal };
  let touched = false;
  const first = () => { if (!touched) { touched = true; onFirst(); } };

  /** The circle, drawn just above where the finger landed (below it when it lands near the top), kept inside the stage. */
  function mark(t) {
    const ring = document.createElement('div');
    ring.className = 'dr-touch dr-touch--circle';
    Object.assign(ring.style, { width: `${2 * reach}px`, height: `${2 * reach}px` });
    const dot = document.createElement('div');
    dot.className = 'dr-touch-dot';
    ring.append(dot);
    stage.append(ring);
    t.ring = ring; t.dot = dot;
    const r = stage.getBoundingClientRect(), half = reach + 8, tall = 2 * reach;
    const x = clamp(t.x0 - r.left, half, Math.max(half, r.width - half));
    let y = t.y0 - r.top - LIFT - tall / 2;
    if (y - tall / 2 < 8) y = t.y0 - r.top + LIFT + tall / 2;
    t.gx = x; t.gy = clamp(y, tall / 2 + 8, Math.max(tall / 2 + 8, r.height - tall / 2 - 8));
    place(t);
  }
  function place(t) {
    if (!t.ring) return;
    t.ring.style.left = `${t.gx}px`;
    t.ring.style.top = `${t.gy}px`;
    // The dot inside the circle: where the finger is, held to its edge
    let dx = t.x - t.x0, dy = t.y - t.y0;
    const d = Math.hypot(dx, dy);
    if (d > reach) { dx *= reach / d; dy *= reach / d; }
    t.dot.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  const unmark = t => t.ring?.remove();

  stage.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || ev.target.closest?.('button, a')) return;
    ev.preventDefault();
    const all = [...touches.values()];
    // The first finger is the circle; a second one the handbrake; more do nothing
    const role = !all.some(t => t.role === 'circle') ? 'circle' : !all.some(t => t.role === 'hand') ? 'hand' : null;
    if (!role) return;
    try { stage.setPointerCapture(ev.pointerId); } catch (_) { /* an old browser: the move events still come */ }
    const t = { role, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, at: performance.now() };
    touches.set(ev.pointerId, t);
    if (role === 'circle') mark(t);
    first();
  }, opt);
  stage.addEventListener('pointermove', ev => {
    const t = touches.get(ev.pointerId);
    if (!t) return;
    t.x = ev.clientX; t.y = ev.clientY;
    place(t);
  }, opt);
  // A tap of the second finger pulls the handbrake for a moment after it
  let tapUntil = -1;
  const lift = ev => {
    const t = touches.get(ev.pointerId);
    if (!t) return;
    if (t.role === 'hand' && performance.now() - t.at < TAP * 1000) tapUntil = performance.now() + PULL * 1000;
    unmark(t); touches.delete(ev.pointerId);
  };
  stage.addEventListener('pointerup', lift, opt);
  stage.addEventListener('pointercancel', lift, opt);
  stage.addEventListener('lostpointercapture', lift, opt);
  // A long press must not open the phone's menu over the stage
  stage.addEventListener('contextmenu', ev => ev.preventDefault(), opt);

  const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space']);
  addEventListener('keydown', ev => {
    if (!KEYS.has(ev.code) || ev.target.closest?.('input, textarea, select')) return;
    if (ev.code === 'Space' && ev.target.closest?.('button, a')) return;
    ev.preventDefault();
    keys.add(ev.code);
    first();
  }, opt);
  addEventListener('keyup', ev => keys.delete(ev.code), opt);
  const release = () => { touches.forEach(unmark); touches.clear(); keys.clear(); };
  addEventListener('blur', release, opt);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); }, opt);

  /** The touch part of the input. */
  function fromTouch() {
    const all = [...touches.values()], c = all.find(t => t.role === 'circle');
    const handbrake = all.some(t => t.role === 'hand') || performance.now() < tapUntil;
    if (!c) return { steer: 0, throttle: 0, brake: 0, handbrake };
    return { steer: curve(clamp((c.x - c.x0) / reach, -1, 1)), ...pedalOf((c.y - c.y0) / reach), handbrake };
  }

  return {
    read() {
      const t = fromTouch();
      const L = keys.has('ArrowLeft') || keys.has('KeyA'), R = keys.has('ArrowRight') || keys.has('KeyD');
      const gas = keys.has('ArrowUp') || keys.has('KeyW'), stop = keys.has('ArrowDown') || keys.has('KeyS');
      return {
        steer: clamp(t.steer + (R ? 1 : 0) - (L ? 1 : 0), -1, 1),
        throttle: stop ? 0 : Math.max(t.throttle, gas ? 1 : 0),
        brake: Math.max(t.brake, stop ? 1 : 0),
        handbrake: keys.has('Space') || !!t.handbrake,
        // Drifts start only from the handbrake, never from a slide by itself (engine.js)
        onPurpose: true,
      };
    },
    /** Whether any finger or key is down. */
    active: () => touches.size > 0 || keys.size > 0,
    release,
    dispose() { release(); off.abort(); },
  };
}
