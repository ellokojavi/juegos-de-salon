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
 * But a finger that slides is steering, whichever came first: past TAKE px sideways it takes the wheel, and
 * the one that had it rests; a thumb lifted leaves the wheel to the last finger still down (the owner,
 * 2026-12-28, who crashed twice turning with the left thumb: with the right one still resting on the screen the
 * left only drifted, and went on not steering once the right was lifted).
 * The keyboard is always on: ←/→ or A/D steer, ↑/W accelerates, ↓/S brakes, space drifts.
 *
 * The car accelerates by itself (a tester, 2026-12-02: «me gustaría que acelerara siempre automático…
 * tu dedo puede terminar en cualquier lado y obstruir tu visibilidad»; the only way since 2026-12-04, when the
 * owner kept the circle: «ya nos casamos con la opción del círculo»): the first touch starts the car and from
 * then on it accelerates by itself, the thumb only steers and brakes. Lifted, the wheel centres and the car
 * goes on at full throttle; the next touch is a new centre. A pause disarms it: the car waits for a touch again.
 * (`gas: 'hold'`, a finger held down, is kept for the engine's tests; the 🔧 panel no longer offers it, nor
 * the two other ways to steer it tried: by the finger's place across the stage, and beside the car.)
 *
 * (Until v2 this was a circle that read the same thumb for the throttle, the brake and the wheel; and
 * before it two halves, a wheel and a pedal, and Simple and Pro.)
 */

/** The second finger: a tap lifted within TAP s drifts for PULL s after it. */
export const TAP = 0.2, PULL = 0.25;
/** A finger other than the thumb that slides this far sideways, px, takes the wheel: past a held finger's tremble, short of a turn. */
export const TAKE = 16;
/** One down longer than SETTLED s is resting or holding a drift, and it tilts as the hand does: it must slide this far, px (the player agent, 2026-12-28). */
export const TAKE_SETTLED = 28, SETTLED = 0.4;
/** How long the second finger is down before it drifts, s: one about to slide and steer does not start a drift on its way (a tap still drifts, as it lifts). */
export const HOLD = 0.1;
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
 * of the radius below its middle, deeper red at its rim (`--brake-full`, style.css). The brake begins as the dot's lower edge
 * touches the red and is full as it reaches the rim, wherever those are in px (the owner, 2026-12-03:
 * «si el cursor toca la banda roja … frena»: until then its middle had to reach it, and the dot, DOT_R px
 * a side, showed in the red before the brake).
 */
export const RING_BRAKE = 0.6, DOT_R = 14;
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
/**
 * Whether the car accelerates: never while braking; with a thumb down or ↑; and in the `auto` way once
 * `armed` (a touch or a key since the start or the last pause), the thumb lifted or not.
 */
export const goOf = ({ gas = 'auto', armed = false, thumb = false, key = false, brake = 0 }) => brake === 0 && (thumb || key || (gas === 'auto' && armed));
/** The brake for a thumb `dy` (a share of reach) below where it landed, the brake beginning at `from`. */
export const brakeOf = (dy, from = BRAKE_FROM) => clamp((dy - from) / (brakeFull(from) - from), 0, 1);
/**
 * The brake at the turn's end (the owner, 2026-12-04: «en vez de hacer hacia abajo con el dedo para frenar,
 * el freno se active cuando una curva es extrema»), picked in the 🔧 panel (`edgeBrake`): past full lock, the
 * thumb pushed EDGE_PUSH px further out (140 by default since the owner's settings of 2026-12-04, 70 before; the panel sets it, EDGE_RANGE, up to 80 px the same day: «necesito más
 * rango») brakes, fully EDGE_SPAN px beyond, while the wheel stays at full lock that way, so the car brakes
 * without leaving the bend. A sharp turn alone never reaches it (the owner: «el esfuerzo hecho por el usuario
 * sea por sobre lo normal»). The brake down is off then (↓ still brakes).
 * The mark grows with the push (the owner: «aumenta el tamaño del círculo para que se vea la progresión»): its
 * radius is the thumb's whole way out, `edgeRadius`, the dot following it px for px: a faint line where the
 * wheel reaches full lock, the push beyond it, and a red rim, EDGE_SPAN px, the brake; its edge touches the red
 * as the brake begins, the rim as it is full, and the whole mark turns red while braking.
 */
export const EDGE_PUSH = 140, EDGE_RANGE = [10, 160], EDGE_SPAN = 15;
/** The brake for a thumb pushed `over` px past full lock, the brake beginning `push` px out. */
export const edgeBrakeOf = (over, push = EDGE_PUSH) => clamp((over - push) / EDGE_SPAN, 0, 1);
/** The mark's radius with the brake at the turn's end: full lock, the push, the brake's span. */
export const edgeRadius = (reach, push = EDGE_PUSH) => reach + push + EDGE_SPAN;
/**
 * Where the mark's dot sits aside from its middle, px (unsigned), for a thumb `out` px from where it landed
 * (past full lock, the steering's travel plus the push): its edge touches the red as the brake begins (`out`
 * = reach + push) and reaches the rim as it is full.
 */
export function edgeDot(out, push, reach, dotR = DOT_R) {
  const r = edgeRadius(reach, push), inner = reach + push, touch = Math.max(0, inner - dotR);
  if (out <= inner) return touch * Math.max(0, out) / inner;
  return touch + (r - dotR - touch) * Math.min(1, (out - inner) / EDGE_SPAN);
}
/**
 * The mark with the brake at the turn's end, an SVG `2 rad` wide and `tall` high: a circle of radius `rad` with
 * its poles cut flat, a faint line where the wheel reaches full lock (`reach` out), a red EDGE_SPAN at its sides.
 */
export function edgeShape(rad, reach, tall) {
  const h = Math.min(tall, 2 * rad), w = Math.sqrt(Math.max(0, rad * rad - (h / 2) ** 2)), W = 2 * rad;
  const f = n => +n.toFixed(2);
  const d = `M${f(rad - w)} 0H${f(rad + w)}A${rad} ${rad} 0 0 1 ${f(rad + w)} ${h}H${f(rad - w)}A${rad} ${rad} 0 0 1 ${f(rad - w)} 0Z`;
  const id = `dr-cut-${rad}-${h}`;
  return `<svg class="dr-shape" width="${W}" height="${h}" viewBox="-1 -1 ${W + 2} ${h + 2}" aria-hidden="true">`
    + `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>`
    + `<path class="dr-shape-fill" d="${d}"/>`
    + `<g clip-path="url(#${id})"><rect class="dr-shape-brake" x="0" y="0" width="${EDGE_SPAN}" height="${h}"/><rect class="dr-shape-brake" x="${W - EDGE_SPAN}" y="0" width="${EDGE_SPAN}" height="${h}"/>`
    + `<circle class="dr-shape-lock" cx="${rad}" cy="${h / 2}" r="${reach}"/></g>`
    + `<path class="dr-shape-line" d="${d}"/></svg>`;
}
/**
 * The brake's cue the panel offers (the owner, 2026-12-04: «una forma mucho más minimalista … un overlay rojo en
 * cada una de las direcciones de la pantalla … te estás acercando al freno, pero no lo estás, y una vez que estás
 * frenado, ya un rojo fuerte»): the thumb's mark (`ring`), or no mark and a red glow from the screen's edge on
 * the side of the bend (`glow`; the bottom edge with the brake down): it grows as the thumb nears the brake
 * and is strong red while braking.
 */
export const CUES = ['ring', 'glow', 'none'];
/**
 * The glow follows the thumb's way to the full brake with no jump; with the brake at the turn's end it starts at
 * full lock, so plain turning stays clear (a tester, 2026-12-04: «se prende todo el rato … sólo cuando está frenando
 * o a punto de frenar»). Before: the thumb's whole way, from the middle (the owner, 2026-12-04:
 * «más gradual … que no se encuentre con una sorpresa de rojo … reduce el radio … al 75 %»): its strength is
 * GLOW_ALPHA × way^curve (a higher curve keeps it faint longer), its reach into the screen `width` × (0.3 + 0.7 ×
 * way). The panel sets the width (GLOW_WIDTH, 0.2 by default since the owner, 2026-12-04; GLOW_WIDTHS) and the curve (GLOW_CURVE 7 by default, the same day; GLOW_CURVES).
 */
export const GLOW_ALPHA = 0.85, GLOW_WIDTH = 0.2, GLOW_WIDTHS = [0.1, 0.5], GLOW_CURVE = 7, GLOW_CURVES = [1, 8];
/** The glow for a thumb `way` (0…1) to the full brake: { alpha, width } (width a share of the screen). */
export function glowOf(way, width = GLOW_WIDTH, curve = GLOW_CURVE) {
  const k = clamp(way, 0, 1);
  return { alpha: GLOW_ALPHA * k ** curve, width: width * (0.3 + 0.7 * k) };
}
/** The mark's opacity the panel offers (the owner: «dale opacity al 50 % … permite variarlo»; 30 % by default since the same day). */
export const MARK_OPACITY = 0.3, OPACITY_RANGE = [0.2, 1];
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
 * @param {'hold' | 'auto'} [o.gas]  how the car accelerates (GAS)
 * @param {number} [o.autoBrake]  with `gas: 'auto'`, the share of the travel down where the brake begins
 * @param {boolean} [o.edgeBrake]  brake at the turn's end instead of sliding down
 * @param {'ring' | 'glow' | 'none'} [o.cue]  how the brake shows: the thumb's mark, a glow at the screen's edge, or nothing (CUES)
 * @param {number} [o.glowWidth]  the glow's reach into the screen at full brake, a share of it
 * @param {number} [o.glowCurve]  how long the glow stays faint (way^curve)
 * @param {number} [o.markOpacity]  the thumb's mark's opacity
 * @param {number} [o.edgePush]  then, the px pushed past full lock where the brake begins
 * @param {() => void} [o.onFirst]   called on the first input of a run (the hint leaves)
 */
export function controls(stage, { reach = 85, gas = 'auto', autoBrake = AUTO_BRAKE, edgeBrake = false, edgePush = EDGE_PUSH, markOpacity = MARK_OPACITY, cue = 'ring', glowWidth = GLOW_WIDTH, glowCurve = GLOW_CURVE, onFirst = () => {} } = {}) {
  edgePush = clamp(edgePush, EDGE_RANGE[0], EDGE_RANGE[1]);
  markOpacity = clamp(markOpacity, OPACITY_RANGE[0], OPACITY_RANGE[1]);
  // Where the brake begins and is full, as shares of the travel: further down with the car accelerating by itself
  const from = gas === 'auto' ? clamp(autoBrake, BRAKE_RANGE[0], BRAKE_RANGE[1]) : BRAKE_FROM, full = brakeFull(from);
  const drop = Math.max(reach, BRAKE_REACH);
  const edge = edgeBrake;
  const braking = t => edge ? edgeBrakeOf(t.over || 0, edgePush) : brakeOf(sagOf(t.x - t.x0, t.y - t.y0) / drop, from);
  const touches = new Map();   // id → { role: 'thumb' | 'hand' | 'rest', x0, y0, x, y, fx, fy, at, ring, dot, gx, gy }
  const keys = new Set();
  const off = new AbortController();
  const opt = { signal: off.signal };
  let touched = false, armed = false;
  const first = () => { if (!touched) { touched = true; onFirst(); } };

  /** The thumb's mark, drawn just above where it landed (below it when it lands near the top), kept inside the stage. */
  function mark(t) {
    // (`none`: no cue at all, the brake unannounced; the owner, 2026-12-04: «quiero ver qué pasa si no anuncia el freno»)
    if (cue === 'none') return;
    if (cue === 'glow') {
      const glow = document.createElement('div');
      glow.className = 'dr-glow';
      stage.append(glow);
      t.ring = glow; t.glow = true;
      return place(t);
    }
    const ring = document.createElement('div');
    ring.className = 'dr-touch dr-touch--circle';
    // (with the brake at the turn's end the mark spans the whole way out, the push and the brake included)
    // and only grows sideways: a circle with its poles cut flat, as tall as the plain one (the thumb only
    // moves across then; the owner, 2026-12-04: «círculos con los polos achatados»)
    const rad = edge ? edgeRadius(reach, edgePush) : reach;
    const wide = 2 * rad, tall = 2 * reach;
    Object.assign(ring.style, { width: `${wide}px`, height: `${tall}px`, opacity: String(markOpacity) });
    if (edge) { ring.classList.add('dr-touch--edge'); ring.innerHTML = edgeShape(rad, reach, tall); }
    // (its bottom fifth is red, the brake: the CSS's --brake-from; the dot's edge touches it as the brake begins, ringDrop)
    const dot = document.createElement('div');
    dot.className = 'dr-touch-dot';
    ring.append(dot);
    stage.append(ring);
    t.ring = ring; t.dot = dot;
    const r = box(), half = rad + 8;
    const x = clamp(t.x0 - r.left, half, Math.max(half, r.width - half));
    let y = t.y0 - r.top - LIFT - tall / 2;
    if (y - tall / 2 < 8) y = t.y0 - r.top + LIFT + tall / 2;
    t.gx = x; t.gy = clamp(y, tall / 2 + 8, Math.max(tall / 2 + 8, r.height - tall / 2 - 8));
    place(t);
  }
  function place(t) {
    if (!t.ring) return;
    if (t.glow) {
      // The thumb's way to the full brake: sideways, the turn then the push then the brake's span; down, the drop
      const brake = braking(t), dx = t.x - t.x0, side = (t.over || 0) > 0 ? t.overSide : Math.sign(dx) || t.overSide || 1;
      const way = edge ? (t.over || 0) / (edgePush + EDGE_SPAN) : sagOf(dx, t.y - t.y0) / (full * drop);
      const g = glowOf(way, clamp(glowWidth, GLOW_WIDTHS[0], GLOW_WIDTHS[1]), clamp(glowCurve, GLOW_CURVES[0], GLOW_CURVES[1]));
      t.ring.className = `dr-glow dr-glow--${edge ? (side < 0 ? 'left' : 'right') : 'bottom'}`;
      t.ring.classList.toggle('dr-touch--brake', brake > 0);
      t.ring.style.setProperty('--ga', String(g.alpha));
      t.ring.style.setProperty('--gw', `${g.width * 100}%`);
      return;
    }
    t.ring.style.left = `${t.gx}px`;
    t.ring.style.top = `${t.gy}px`;
    // The dot inside the mark: where the thumb is against its centre (up is not read); down, it enters the
    // red fifth as the brake begins and reaches its deep red as the brake is full
    const dx = edge ? Math.sign(t.x - t.x0) * edgeDot(Math.abs(t.x - t.x0), edgePush, reach) : clamp(t.x - t.x0, -reach, reach), dy = edge ? 0 : ringDrop(sagOf(t.x - t.x0, t.y - t.y0), from * drop, full * drop, reach);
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

  /** Finger `t` steers from now on; the thumb until now, if still down, rests: it neither steers nor drifts until it slides again. */
  function takeWheel(t) {
    for (const o of touches.values()) if (o.role === 'thumb') { o.role = 'rest'; o.fx = o.x; o.fy = o.y; unmark(o); o.ring = null; }
    t.role = 'thumb'; t.over = 0;
    t.x0 = follow(t.x0, t.x, reach);
    mark(t); armed = true;
  }

  stage.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || ev.target.closest?.('button, a')) return;
    ev.preventDefault();
    // (the first touch of all: any finger still listed was lifted without the phone saying so, and would keep the wheel)
    if (ev.isPrimary && ev.pointerType === 'touch') { touches.forEach(unmark); touches.clear(); }
    const all = [...touches.values()];
    // The first finger is the thumb; a second one drifts; more only rest, until they slide (takeWheel)
    const role = !all.some(t => t.role === 'thumb') ? 'thumb' : !all.some(t => t.role === 'hand') ? 'hand' : 'rest';
    try { stage.setPointerCapture(ev.pointerId); } catch (_) { /* an old browser: the move events still come */ }
    const p = at(ev), t = { role, x0: p.x, y0: p.y, x: p.x, y: p.y, fx: p.x, fy: p.y, at: performance.now() };
    touches.set(ev.pointerId, t);
    if (role === 'thumb') { mark(t); armed = true; }
    first();
  }, opt);
  stage.addEventListener('pointermove', ev => {
    const t = touches.get(ev.pointerId);
    if (!t) return;
    ({ x: t.x, y: t.y } = at(ev));
    // (from where it landed or came to rest: `fx`, `fy`)
    if (t.role !== 'thumb' && Math.abs(t.x - t.fx) > (performance.now() - t.at > SETTLED * 1000 ? TAKE_SETTLED : TAKE)) { t.x0 = t.fx; t.y0 = t.fy; takeWheel(t); }
    // The centre follows a thumb gone past its travel (sideways, and down past the full brake)
    if (t.role === 'thumb') {
      // (pushed past full lock: how far, for the brake at the turn's end; back inside, none)
      // The push is the thumb's way past full lock, read from a centre that only follows it past the full
      // brake: held at the edge, a thumb's tremble back eases the brake by as much, never drops it (a tester,
      // 2026-12-04: «frena, se activa el rojo, pero después se desactiva y sigue andando»)
      const dx = t.x - t.x0;
      if (edge) {
        t.x0 = follow(t.x0, t.x, reach + edgePush + EDGE_SPAN);
        const out = t.x - t.x0;
        t.over = Math.max(0, Math.abs(out) - reach); t.overSide = Math.sign(out) || t.overSide;
      } else {
        t.over = Math.max(0, Math.abs(dx) - reach); t.overSide = Math.sign(dx) || t.overSide;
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
    // The thumb gone, the last finger still down has the wheel, turned as far as it is from its own centre
    if (t.role === 'thumb') { const next = [...touches.values()].at(-1); if (next) takeWheel(next); }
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
      const hand = all.some(x => x.role === 'hand' && performance.now() - x.at > HOLD * 1000) || performance.now() < tapUntil;
      const L = keys.has('ArrowLeft') || keys.has('KeyA'), R = keys.has('ArrowRight') || keys.has('KeyD');
      const up = keys.has('ArrowUp') || keys.has('KeyW'), stop = keys.has('ArrowDown') || keys.has('KeyS');
      const pushed = t ? braking(t) : 0;
      const brake = Math.max(pushed, stop ? 1 : 0);
      // (braking at the turn's end, the wheel stays at full lock that way)
      const wheel = !t ? 0 : edge && pushed > 0 ? t.overSide : steerOf((t.x - t.x0) / reach);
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
