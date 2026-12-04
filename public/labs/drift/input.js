/**
 * Drift: the controls (docs/rally/v2/handling.md §1). Turns touch and keys into the numbers the engine
 * takes, { steer, go, brake, drift }, and knows nothing of the engine's state.
 *
 * One thumb (the owner, 2026-12-01, decision 24): the first finger down, anywhere, is the thumb. While
 * it is down the car accelerates (`go`). Slid sideways it steers, analogue, through a curve; slid down
 * it brakes; up does nothing. Lifted, the car coasts. The centre follows the thumb: gone further than
 * its travel, the point it landed on moves with it, so turning back answers at once.
 *
 * The drift's way in by hand is a second finger: held, or for PULL s after it taps (lifted within
 * TAP s). The car also drifts by itself when the thumb is held near full lock (engine.js).
 * The keyboard is always on: ←/→ or A/D steer, ↑/W accelerates, ↓/S brakes, space drifts.
 *
 * The lab tries a second way to steer (a tester, 2026-12-01: «el control es difícil»), picked in the
 * 🔧 panel (`mode: 'point'`): the finger's place across the stage is the steering, its middle straight
 * ahead and POINT_FULL of the way to an edge full lock, wherever it landed; braking and drifting stay.
 * A bar across the stage, above the finger, shows where it is against the middle.
 *
 * And a second way to accelerate (a tester, 2026-12-02: «me gustaría que acelerara siempre automático…
 * tu dedo puede terminar en cualquier lado y obstruir tu visibilidad»), picked in the panel (`gas: 'auto'`):
 * the first touch starts the car and from then on it accelerates by itself, the thumb only steers and
 * brakes. Lifted, the wheel centres and the car goes on at full throttle; the next touch is a new centre.
 * A pause (or the panel) disarms it: the car waits for a touch again.
 *
 * With the car accelerating by itself the lab tries a third way (the owner, 2026-12-02: «doblar a la
 * izquierda o derecha manteniendo el dedo a la izquierda o la derecha del auto, en vez de mediante un
 * slider»), `mode: 'side'`: a finger down on one side of the car (the stage's middle) turns that way at
 * once, `base` of the lock, and slid further out, up to SIDE_REACH px from where it landed, up to full
 * lock; slid back in, the turn eases back through `base` to none, and over the middle it turns the other
 * way. Lifted, the car goes straight on. `base` stays under the drift's let-go (SIDE_MAX < TUNING.letGo):
 * with 0.3 a finger at rest never let a drift end, it went on dragging down the straights and its turbo
 * came late (the owner, 2026-12-02: «parece que lentifica al auto»). Down brakes as in the other ways. Its mark is a short bar just above the
 * finger: filled toward the turn as sharp as it is, red while braking.
 *
 * (Until v2 this was a circle that read the same thumb for the throttle, the brake and the wheel; and
 * before it two halves, a wheel and a pedal, and Simple and Pro.)
 */

/** The second finger: a tap lifted within TAP s drifts for PULL s after it. */
export const TAP = 0.2, PULL = 0.25;
/** The brake, as shares of `reach` slid down from where the thumb landed: none until BRAKE_FROM, full at BRAKE_FULL. */
export const BRAKE_FROM = 0.3, BRAKE_FULL = 0.75;
/**
 * With the car accelerating by itself (`gas: 'auto'`) the brake begins further down, at `brakeFrom` of
 * the travel (the 🔧 panel sets it; the owner, 2026-12-02: «the finger tends to go down in sharp curves,
 * unintentionally triggering the brakes»: a thumb turns about the hand, so a hard turn also slides it
 * down). AUTO_BRAKE is its default and BRAKE_RANGE what the panel offers.
 */
export const AUTO_BRAKE = 0.55, BRAKE_RANGE = [0.3, 0.85];
/** Where the brake is full for one beginning at `from`: the same 0.45 of travel further, never past the mark's rim (at least 0.15). */
export const brakeFull = from => Math.max(from + 0.15, Math.min(1, from + (BRAKE_FULL - BRAKE_FROM)));
/**
 * The brake's own travel, px: its shares are of the steering's `reach` or BRAKE_REACH, the longer. A short
 * steering travel (40 px since 2026-12-02) had brought the brake to 22 px under the thumb, and a tester
 * braked without meaning to (2026-12-03: «el dedo se le va para abajo … y frena sin que él lo quiera»).
 */
export const BRAKE_REACH = 85;
/**
 * A thumb turns about the hand, so sliding sideways also sags down: the brake reads the drop less ARC of
 * the sideways offset from the wheel's centre (at most ARC_MAX px), a deliberate pull down still brakes.
 */
export const ARC = 0.4, ARC_MAX = 20;
/**
 * The thumb's mark shows the brake as its bottom fifth, red (the owner, 2026-12-03: «el 20% de la parte
 * inferior del círculo de color rojo, para que denote que pasar por ahí significa frenar»): from RING_BRAKE
 * of the radius below its middle, deeper red from RING_FULL. The brake begins as the dot's lower edge
 * touches the red and is full as it reaches the rim, wherever those are in px (the owner, 2026-12-03:
 * «si el cursor toca la banda roja … frena»: until then its middle had to reach it, and the dot, DOT_R px
 * a side, showed in the red before the brake).
 */
export const RING_BRAKE = 0.6, RING_FULL = 0.84, DOT_R = 14;
/**
 * Where the mark's dot sits down from its middle, px, in a mark of radius `r`, for a drop of `sag` px: its
 * lower edge at the red as the brake begins (`fromPx`), at the rim as it is full (`fullPx`).
 */
export function ringDrop(sag, fromPx, fullPx, r, dotR = DOT_R) {
  const touch = Math.max(0, RING_BRAKE * r - dotR), rim = Math.max(touch, r - dotR);
  if (sag <= 0) return 0;
  if (sag <= fromPx) return touch * sag / fromPx;
  return touch + (rim - touch) * Math.min(1, (sag - fromPx) / (fullPx - fromPx));
}
/** The drop the brake reads, px, for a thumb `dx` px aside and `dy` px below where it landed. */
export const sagOf = (dx, dy) => dy - Math.min(ARC * Math.abs(dx), ARC_MAX);

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/**
 * The steering's curve (the owner, 2026-11-27: «Calibra los controles…»): a thumb's offset x in
 * [−1, 1] steers x × (SOFT + (1 − SOFT) x²), so the first part of its travel turns half as much and full
 * travel is still full lock. A steady thumb places the car finely; a shaky one wanders less.
 */
export const SOFT = 0.5;
export const curve = x => x * (SOFT + (1 - SOFT) * x * x);
/** The steering for a thumb `dx` (a share of reach) right of where it landed. */
export const steerOf = dx => curve(clamp(dx, -1, 1));
/** The steering of the point mode: the finger `x` px across a stage `width` px wide. */
export const POINT_FULL = 0.8;
export const pointSteer = (x, width) => curve(clamp((x - width / 2) / (POINT_FULL * width / 2), -1, 1));
/** The ways to steer the lab offers: slide the thumb from where it landed, put it where the car should turn, or on the car's side to turn (only accelerating by itself). */
export const MODES = ['drag', 'point', 'side'];
/** The side way: px out from where the finger landed to full lock, and the share of the lock a touch gives at once (the panel sets it, up to SIDE_MAX). */
export const SIDE_REACH = 40, SIDE_BASE = 0.15, SIDE_MAX = 0.2;
/** The side way's px in from where the finger landed to no turn at all: the same slope as out to full lock. */
export const sideIn = (base = SIDE_BASE) => SIDE_REACH * base / (1 - base);
/** The side way's steering: `side` −1 (left of the car) or 1, the finger `out` px out from its anchor (in, below 0). */
export const sideSteer = (side, out, base = SIDE_BASE) => side * clamp(base + (1 - base) * out / SIDE_REACH, 0, 1);
/**
 * The side way's anchor after the finger moved to `x` (px), the car at `cx`: on the other side of the car it
 * starts again where the finger is; slid back in past no turn (sideIn), it comes in with the finger;
 * slid further out than SIDE_REACH, it follows, so the way back answers at once.
 */
export function sideAnchor(a, x, cx, base = SIDE_BASE) {
  const side = x < cx ? -1 : x > cx ? 1 : a.side || 1;
  if (side !== a.side) return { side, x0: x };
  const out = (x - a.x0) * side, inward = sideIn(base);
  return { side, x0: out < -inward ? x + side * inward : out > SIDE_REACH ? x - side * SIDE_REACH : a.x0 };
}
/** The ways to accelerate the lab offers: a finger held down (the game's), or by itself from the first touch. */
export const GAS = ['hold', 'auto'];
/**
 * Whether the car accelerates: never while braking; with a thumb down or ↑; and in the `auto` way once
 * `armed` (a touch or a key since the start or the last pause), the thumb lifted or not.
 */
export const goOf = ({ gas = 'hold', armed = false, thumb = false, key = false, brake = 0 }) => brake === 0 && (thumb || key || (gas === 'auto' && armed));
/** The brake for a thumb `dy` (a share of reach) below where it landed, the brake beginning at `from`. */
export const brakeOf = (dy, from = BRAKE_FROM) => clamp((dy - from) / (brakeFull(from) - from), 0, 1);
/**
 * The brake at the turn's end (the owner, 2026-12-04: «en vez de hacer hacia abajo con el dedo para frenar,
 * el freno se active cuando una curva es extrema»), picked in the 🔧 panel (`edgeBrake`), with the thumb
 * that slides: past full lock, the thumb pushed EDGE_PUSH px further out (the panel sets it, EDGE_RANGE)
 * brakes, fully EDGE_SPAN px beyond, while the wheel stays at full lock that way, so the car brakes without
 * leaving the bend. A sharp turn alone never reaches it: it takes a push over the normal (the owner, the
 * same day: «el esfuerzo hecho por el usuario sea por sobre lo normal»). The brake down is off then (↓ still
 * brakes). The mark shows it: a thin red rim at its sides (EDGE_BAND of the radius, at least EDGE_BAND_MIN
 * px); the dot nears it as the push grows, its edge touches it as the brake begins, and the whole mark
 * turns red while braking.
 */
export const EDGE_PUSH = 20, EDGE_RANGE = [10, 40], EDGE_SPAN = 15, EDGE_BAND = 0.12, EDGE_BAND_MIN = 5;
/** The brake for a thumb pushed `over` px past full lock, the brake beginning `push` px out. */
export const edgeBrakeOf = (over, push = EDGE_PUSH) => clamp((over - push) / EDGE_SPAN, 0, 1);
/** The red rim's width, px, in a mark of radius `r`. */
export const edgeBand = r => Math.max(EDGE_BAND_MIN, EDGE_BAND * r);
/** The dot's last px of travel before the red, shown while the thumb pushes past full lock. */
const EDGE_NEAR = 6;
/**
 * Where the mark's dot sits aside from its middle, px (unsigned), in a mark of radius `r`: `share` of the way
 * to full lock, then `over` px past it: its edge EDGE_NEAR px shy of the red at full lock, touching it as the
 * brake begins (`push`), at the rim as it is full.
 */
export function edgeDot(share, over, push, r, dotR = DOT_R) {
  const inner = r - edgeBand(r), touch = Math.max(0, inner - dotR), near = Math.max(0, touch - EDGE_NEAR);
  if (over <= 0) return near * Math.min(1, Math.abs(share));
  if (over <= push) return near + (touch - near) * over / push;
  return touch + (r - dotR - touch) * Math.min(1, (over - push) / EDGE_SPAN);
}
/**
 * Where the thumb's landing point is after the thumb moved to `p` (px): it follows a thumb gone further
 * than `most` px from it, so the way back answers at once.
 */
export const follow = (p0, p, most) => (p - p0 > most ? p - most : p0 - p > most ? p + most : p0);

/** The gap between the thumb and the near edge of its mark, px (about 1.5 cm: clear of the finger's pad). */
const LIFT = 56;

/**
 * @param {HTMLElement} stage   the element touched (it carries `touch-action: none` in the CSS)
 * @param {object} [o]
 * @param {number} [o.reach]    px of thumb travel for full steering
 * @param {'drag' | 'point' | 'side'} [o.mode]  how the thumb steers (MODES; 'side' only with gas 'auto', else 'drag')
 * @param {number} [o.sideBase]  the side way's share of the lock a touch gives at once
 * @param {'hold' | 'auto'} [o.gas]  how the car accelerates (GAS)
 * @param {number} [o.autoBrake]  with `gas: 'auto'`, the share of the travel down where the brake begins
 * @param {boolean} [o.edgeBrake]  brake at the turn's end instead of sliding down
 * @param {number} [o.edgePush]  then, the px pushed past full lock where the brake begins
 * @param {() => void} [o.onFirst]   called on the first input of a run (the hint leaves)
 */
export function controls(stage, { reach = 85, mode = 'drag', gas = 'hold', autoBrake = AUTO_BRAKE, sideBase = SIDE_BASE, edgeBrake = false, edgePush = EDGE_PUSH, onFirst = () => {} } = {}) {
  edgePush = clamp(edgePush, EDGE_RANGE[0], EDGE_RANGE[1]);
  // (on the car's side to turn needs the car accelerating by itself: a finger down always turns)
  if (mode === 'side' && gas !== 'auto') mode = 'drag';
  // (a touch's turn stays under the drift's let-go, whatever an older panel saved)
  sideBase = clamp(sideBase, 0, SIDE_MAX);
  // Where the brake begins and is full, as shares of the travel: further down with the car accelerating by itself
  const from = gas === 'auto' ? clamp(autoBrake, BRAKE_RANGE[0], BRAKE_RANGE[1]) : BRAKE_FROM, full = brakeFull(from);
  const drop = Math.max(reach, BRAKE_REACH);
  // (the brake at the turn's end reads the thumb that slides; the other ways keep the brake down)
  const edge = edgeBrake && mode === 'drag';
  const braking = t => edge ? edgeBrakeOf(t.over || 0, edgePush) : brakeOf(sagOf(t.x - t.x0, t.y - t.y0) / drop, from);
  const touches = new Map();   // id → { role: 'thumb' | 'hand', x0, y0, x, y, at, ring, dot, gx, gy }
  const keys = new Set();
  const off = new AbortController();
  const opt = { signal: off.signal };
  let touched = false, armed = false;
  const first = () => { if (!touched) { touched = true; onFirst(); } };

  /** The thumb's mark, drawn just above where it landed (below it when it lands near the top), kept inside the stage. */
  function mark(t) {
    if (mode === 'point') return bar(t);
    if (mode === 'side') return sideMark(t);
    const ring = document.createElement('div');
    ring.className = 'dr-touch dr-touch--circle';
    Object.assign(ring.style, { width: `${2 * reach}px`, height: `${2 * reach}px` });
    if (edge) { ring.classList.add('dr-touch--edge'); ring.style.setProperty('--edge', `${edgeBand(reach) / (2 * reach) * 100}%`); }
    // (its bottom fifth is red, the brake: the CSS's --brake-from; the dot's edge touches it as the brake begins, ringDrop)
    const dot = document.createElement('div');
    dot.className = 'dr-touch-dot';
    ring.append(dot);
    stage.append(ring);
    t.ring = ring; t.dot = dot;
    const r = box(), half = reach + 8, tall = 2 * reach;
    const x = clamp(t.x0 - r.left, half, Math.max(half, r.width - half));
    let y = t.y0 - r.top - LIFT - tall / 2;
    if (y - tall / 2 < 8) y = t.y0 - r.top + LIFT + tall / 2;
    t.gx = x; t.gy = clamp(y, tall / 2 + 8, Math.max(tall / 2 + 8, r.height - tall / 2 - 8));
    place(t);
  }
  /** The point mode's mark: a bar across the stage above the finger, its middle marked, a dot where the finger is. */
  function bar(t) {
    const ring = document.createElement('div');
    ring.className = 'dr-touch-bar';
    const dot = document.createElement('div');
    dot.className = 'dr-touch-dot';
    ring.append(dot);
    stage.append(ring);
    t.ring = ring; t.dot = dot; t.bar = true;
    const r = box();
    t.left = r.left; t.width = r.width;
    let y = t.y0 - r.top - LIFT;
    if (y < 40) y = t.y0 - r.top + LIFT;
    ring.style.top = `${y}px`;
    place(t);
  }
  /** The side way's mark: a short bar just above the finger, filled from its middle toward the turn. */
  function sideMark(t) {
    const r = box();
    t.cx = r.left + r.width / 2; t.left = r.left; t.top = r.top;
    Object.assign(t, sideAnchor({}, t.x, t.cx, sideBase));
    const ring = document.createElement('div');
    ring.className = 'dr-touch-side';
    const dot = document.createElement('div');
    dot.className = 'dr-touch-side-fill';
    ring.append(dot);
    stage.append(ring);
    t.ring = ring; t.dot = dot; t.sideMark = true;
    place(t);
  }
  function place(t) {
    if (!t.ring) return;
    if (t.sideMark) {
      let y = t.y - t.top - LIFT;
      if (y < 40) y = t.y - t.top + LIFT;
      Object.assign(t.ring.style, { left: `${t.x - t.left}px`, top: `${y}px` });
      const s = sideSteer(t.side, (t.x - t.x0) * t.side, sideBase);
      Object.assign(t.dot.style, { width: `${Math.abs(s) * 50}%`, left: s < 0 ? 'auto' : '50%', right: s < 0 ? '50%' : 'auto' });
      t.ring.classList.toggle('dr-touch--brake', braking(t) > 0);
      return;
    }
    if (t.bar) {
      t.dot.style.left = `${clamp(t.x - t.left, 0, t.width)}px`;
      t.ring.classList.toggle('dr-touch--brake', braking(t) > 0);
      return;
    }
    t.ring.style.left = `${t.gx}px`;
    t.ring.style.top = `${t.gy}px`;
    // The dot inside the mark: where the thumb is against its centre (up is not read); down, it enters the
    // red fifth as the brake begins and reaches its deep red as the brake is full
    const dx = edge ? Math.sign(t.x - t.x0) * edgeDot((t.x - t.x0) / reach, t.over || 0, edgePush, reach) : clamp(t.x - t.x0, -reach, reach), dy = edge ? 0 : ringDrop(sagOf(t.x - t.x0, t.y - t.y0), from * drop, full * drop, reach);
    t.dot.style.transform = `translate(${dx}px, ${dy}px)`;
    t.ring.classList.toggle('dr-touch--brake', braking(t) > 0);
  }
  const unmark = t => t.ring?.remove();

  /**
   * A touch in the stage's own frame (its top-left 0, 0), and the stage's box in it. Horizontal on an upright
   * screen draws the race on its side (orient.js, style.css body.dr-turned: a quarter clockwise), so a touch
   * read on the screen is turned back: the stage's laid-out width is then its box's height on the screen.
   */
  const box = () => ({ left: 0, top: 0, width: stage.clientWidth, height: stage.clientHeight });
  const at = ev => {
    const r = stage.getBoundingClientRect();
    const turned = Math.abs(r.width - stage.clientWidth) > 1 && Math.abs(r.width - stage.clientHeight) <= 1;
    return turned ? { x: ev.clientY - r.top, y: r.right - ev.clientX } : { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };

  stage.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || ev.target.closest?.('button, a')) return;
    ev.preventDefault();
    const all = [...touches.values()];
    // The first finger is the thumb; a second one drifts; more do nothing
    const role = !all.some(t => t.role === 'thumb') ? 'thumb' : !all.some(t => t.role === 'hand') ? 'hand' : null;
    if (!role) return;
    try { stage.setPointerCapture(ev.pointerId); } catch (_) { /* an old browser: the move events still come */ }
    const p = at(ev), t = { role, x0: p.x, y0: p.y, x: p.x, y: p.y, at: performance.now() };
    touches.set(ev.pointerId, t);
    if (role === 'thumb') { mark(t); armed = true; }
    first();
  }, opt);
  stage.addEventListener('pointermove', ev => {
    const t = touches.get(ev.pointerId);
    if (!t) return;
    ({ x: t.x, y: t.y } = at(ev));
    // The centre follows a thumb gone past its travel (sideways, and down past the full brake)
    if (t.role === 'thumb') {
      if (t.sideMark) { const a = sideAnchor(t, t.x, t.cx, sideBase); t.side = a.side; t.x0 = a.x0; }
      else {
        // (pushed past full lock: how far, for the brake at the turn's end; back inside, none)
        const dx = t.x - t.x0, side = Math.sign(dx);
        if (Math.abs(dx) >= reach) { t.over = (side === t.overSide ? t.over || 0 : 0) + Math.abs(dx) - reach; t.overSide = side; }
        else t.over = 0;
        t.x0 = follow(t.x0, t.x, reach);
      }
      // (the arc's allowance kept, or a thumb turning hard could never reach the full brake)
      const give = t.y - t.y0 - sagOf(t.x - t.x0, t.y - t.y0);
      t.y0 = Math.max(t.y0, t.y - drop * full - give);
    }
    place(t);
  }, opt);
  // A tap of the second finger drifts for a moment after it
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
    armed = true;
    first();
  }, opt);
  addEventListener('keyup', ev => keys.delete(ev.code), opt);
  const release = () => { touches.forEach(unmark); touches.clear(); keys.clear(); armed = false; };
  addEventListener('blur', release, opt);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); }, opt);

  return {
    read() {
      const all = [...touches.values()], t = all.find(x => x.role === 'thumb');
      const hand = all.some(x => x.role === 'hand') || performance.now() < tapUntil;
      const L = keys.has('ArrowLeft') || keys.has('KeyA'), R = keys.has('ArrowRight') || keys.has('KeyD');
      const up = keys.has('ArrowUp') || keys.has('KeyW'), stop = keys.has('ArrowDown') || keys.has('KeyS');
      const pushed = t ? braking(t) : 0;
      const brake = Math.max(pushed, stop ? 1 : 0);
      // (braking at the turn's end, the wheel stays at full lock that way)
      const wheel = !t ? 0 : edge && pushed > 0 ? t.overSide : t.sideMark ? sideSteer(t.side, (t.x - t.x0) * t.side, sideBase) : t.bar ? pointSteer(t.x - t.left, t.width) : steerOf((t.x - t.x0) / reach);
      return {
        steer: clamp(wheel + (R ? 1 : 0) - (L ? 1 : 0), -1, 1),
        go: goOf({ gas, armed, thumb: !!t, key: up, brake }),
        brake,
        drift: keys.has('Space') || hand,
      };
    },
    /** Whether any finger or key is down. */
    active: () => touches.size > 0 || keys.size > 0,
    release,
    dispose() { release(); off.abort(); },
  };
}
