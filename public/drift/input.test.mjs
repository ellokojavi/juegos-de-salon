/**
 * Drift: the controls' arithmetic (input.js): the throttle, the brake down and at the turn's end, the mark.
 *   node public/drift/input.test.mjs
 */
import assert from 'node:assert/strict';
import { steerOf, curve, goOf, brakeOf, brakeFull, BRAKE_FROM, BRAKE_FULL, AUTO_BRAKE, BRAKE_RANGE, BRAKE_REACH, ARC_MAX, sagOf, ringDrop, RING_BRAKE, DOT_R } from './input.js';

// The second way to accelerate (a tester, 2026-12-02: «me gustaría que acelerara siempre automático»)
assert.equal(goOf({ gas: 'hold', thumb: true }), true, 'held (only in the tests’ saves): a thumb down accelerates');
assert.equal(goOf({ gas: 'hold', armed: true }), false, 'held: lifted, it does not');
assert.equal(goOf({ gas: 'auto', armed: true }), true, 'auto: lifted, it goes on');
assert.equal(goOf({ gas: 'auto', armed: false }), false, 'auto: before the first touch (and after a pause) it waits');
assert.equal(goOf({ gas: 'auto', armed: true, thumb: true, brake: 0.5 }), false, 'auto: braking stops the throttle');
assert.equal(goOf({ key: true, brake: 1 }), false, 'never while braking');
console.log('✓ input: by itself, the car accelerates from the first touch, lifted or not, and never while braking');

// With the car accelerating by itself the brake begins further down (the owner, 2026-12-02: a thumb turning
// hard also slides down, and braked by mistake), where the panel puts it
assert.equal(brakeFull(BRAKE_FROM), BRAKE_FULL, 'held: the brake as it was');
assert.equal(brakeOf(0.5), brakeOf(0.5, BRAKE_FROM), 'held: the default');
assert.ok(AUTO_BRAKE > BRAKE_FROM + 0.2 && AUTO_BRAKE >= BRAKE_RANGE[0] && AUTO_BRAKE <= BRAKE_RANGE[1], 'by itself: further down by default');
assert.ok(brakeOf(0.5) > 0 && brakeOf(0.5, AUTO_BRAKE) === 0, 'by itself: half the travel down does not brake');
assert.equal(brakeOf(brakeFull(AUTO_BRAKE), AUTO_BRAKE), 1, 'by itself: full further down');
for (const f of BRAKE_RANGE) assert.ok(brakeFull(f) <= 1 && brakeFull(f) - f >= 0.15, `from ${f}: full within the mark, with room to grade it`);
console.log('✓ input: accelerating by itself, the brake begins further down, where the panel sets it, and is full within the mark');


// A thumb that sags down (a tester, 2026-12-03: «el dedo se le va para abajo … y frena»): the brake keeps
// its own travel whatever the steering's, and forgives part of the drop a sideways slide brings
assert.ok(AUTO_BRAKE * BRAKE_REACH > 45, 'by itself: the brake begins over 45 px down, even with a 40 px steering travel');
assert.equal(sagOf(0, 50), 50, 'straight down: all of it');
assert.equal(sagOf(-30, 50), 38, 'turning: 0.4 of the slide aside forgiven');
assert.equal(sagOf(200, 50), 50 - ARC_MAX, 'never more than ARC_MAX');
assert.equal(brakeOf(sagOf(40, 60) / BRAKE_REACH, AUTO_BRAKE), 0, 'by itself: 60 px down in a hard turn does not brake');
assert.ok(brakeOf(sagOf(0, 80) / BRAKE_REACH, AUTO_BRAKE) > 0.5, 'a pull straight down still does');
console.log('✓ input: the brake has its own travel and forgives the sag of a thumb turning');

// The mark's bottom fifth is the brake (the owner, 2026-12-03): the dot's edge touches the red as the
// brake begins («si el cursor toca la banda roja, obviamente frena»), never before, and the rim when full
assert.equal(RING_BRAKE, 0.6, 'the red begins at 80 % of the mark\'s height (0.6 of the radius below its middle)');
const fromPx = AUTO_BRAKE * BRAKE_REACH, fullPx = brakeFull(AUTO_BRAKE) * BRAKE_REACH;
for (const r of [25, 40, 85, 140]) {
  const edge = sag => ringDrop(sag, fromPx, fullPx, r) + DOT_R, red = RING_BRAKE * r;
  assert.equal(ringDrop(0, fromPx, fullPx, r), 0, `${r}: still, the dot in the middle`);
  for (let sag = 0; sag <= fullPx + 40; sag += 0.5) {
    const braking = brakeOf(sag / BRAKE_REACH, AUTO_BRAKE) > 0, touching = edge(sag) > red + 1e-9;
    if (r - DOT_R > red - DOT_R + 1) assert.equal(touching, braking, `${r} px mark, ${sag} px down: the dot touches the red ${touching}, the brake ${braking}`);
  }
  assert.ok(edge(fullPx + 40) <= r + 1e-9, `${r}: never past the rim`);
}
console.log('✓ input: the mark\'s bottom fifth is red, and the dot touches it exactly when the brake begins');

// The brake at the turn's end (the owner, 2026-12-04): only a push past full lock brakes, EDGE_PUSH px out, full EDGE_SPAN further
{
  const { edgeBrakeOf, edgeDot, edgeRadius, DOT_R: R, EDGE_PUSH, EDGE_SPAN, EDGE_RANGE, MARK_OPACITY, controls } = await import('./input.js');
  assert.equal(edgeBrakeOf(0), 0, 'at full lock: no brake, a sharp turn is not a brake');
  assert.equal(edgeBrakeOf(EDGE_PUSH), 0, 'pushed up to the threshold: still none');
  assert.equal(edgeBrakeOf(EDGE_PUSH + EDGE_SPAN), 1, 'further: full brake');
  assert.ok(edgeBrakeOf(EDGE_PUSH + EDGE_SPAN / 2) > 0 && edgeBrakeOf(EDGE_PUSH + EDGE_SPAN / 2) < 1, 'graded between');
  assert.deepEqual(EDGE_RANGE, [10, 160], 'the push goes up to 160 px (the owner, 2026-12-04: more than 80)');
  for (const push of [10, EDGE_PUSH, 160]) {
    const r = edgeRadius(40, push);
    assert.equal(r, 40 + push + EDGE_SPAN, `the mark grows with the push (${push} px)`);
    assert.ok(edgeDot(40, push, 40) + R < r - EDGE_SPAN, `${push} px: at full lock the dot is short of the red`);
    assert.ok(edgeDot(40 + push / 2, push, 40) > edgeDot(40, push, 40), `${push} px: pushing, the dot goes on out`);
    assert.equal(edgeDot(40 + push, push, 40) + R, r - EDGE_SPAN, `${push} px: it touches the red as the brake begins`);
    assert.equal(edgeDot(40 + push + EDGE_SPAN, push, 40) + R, r, `${push} px: and reaches the rim at full brake`);
  }
  assert.equal(MARK_OPACITY, 0.3, 'the mark at 30 % by default (the owner, 2026-12-04)');
  assert.equal(EDGE_PUSH, 140, 'the push 140 px by default (the owner, 2026-12-04)');

  // A thumb on a fake stage: slid all the way left it brakes and the wheel stays at full lock left; down does not brake
  const node = () => { const n = { style: { setProperty() {} }, classList: { add() {}, toggle() {} }, append() {}, remove() {} }; return n; };
  const listeners = {};
  const stage = { ...node(), clientWidth: 400, clientHeight: 700, addEventListener: (k, f) => { listeners[k] = f; },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 400, width: 400, height: 700 }), setPointerCapture() {} };
  const saved = { document: globalThis.document, addEventListener: globalThis.addEventListener };
  globalThis.document = { createElement: node, addEventListener() {} };
  globalThis.addEventListener = () => {};
  try {
    const c = controls(stage, { reach: 40, gas: 'auto', edgeBrake: true, edgePush: 20 });
    const ev = (x, y) => ({ pointerId: 1, button: 0, clientX: x, clientY: y, target: {}, preventDefault() {} });
    listeners.pointerdown(ev(200, 500));
    listeners.pointermove(ev(200, 600));
    assert.equal(c.read().brake, 0, 'with the turning brake, down does not brake');
    listeners.pointermove(ev(150, 500));
    assert.equal(c.read().brake, 0, 'full lock left and 10 px past it: steering, no brake');
    assert.equal(c.read().steer, -1);
    listeners.pointermove(ev(140, 500));
    assert.equal(c.read().brake, 0, '20 px past: the threshold, no brake yet');
    listeners.pointermove(ev(120, 500));
    const r = c.read();
    assert.equal(r.brake, 1, 'pushed 40 px past: full brake');
    assert.equal(r.steer, -1, 'and the wheel stays at full lock left');
    assert.equal(r.go, false);
    listeners.pointermove(ev(110, 500)); listeners.pointermove(ev(100, 500));
    listeners.pointermove(ev(101, 500));
    assert.ok(c.read().brake > 0.9, 'held at the edge, a 1 px tremble back keeps the brake (a tester, 2026-12-04)');
    for (let i = 0; i < 30; i++) listeners.pointermove(ev(100 + (i % 2), 500));
    assert.ok(c.read().brake > 0.9, 'and it holds while the thumb stays there');
    listeners.pointermove(ev(110, 500));
    assert.ok(c.read().brake > 0 && c.read().brake < 1, 'eased back 10 px: the brake eases by as much');
    listeners.pointermove(ev(130, 500));
    assert.equal(c.read().brake, 0, 'back under the threshold: no brake');
    assert.equal(c.read().steer, -1, 'still at full lock');
    listeners.pointermove(ev(170, 500));
    assert.ok(c.read().steer > -1, 'back past full lock: it steers back');
    c.dispose();
  } finally { Object.assign(globalThis, saved); }
}
{
  const { glowOf, CUES, GLOW_WIDTH, GLOW_CURVE, GLOW_ALPHA } = await import('./input.js');
  assert.deepEqual(CUES, ['ring', 'glow', 'none'], 'the mark first, the game\u2019s way; none to try the brake unannounced');
  assert.equal(glowOf(0).alpha, 0, 'the thumb in the middle: no glow');
  const steps = [0.2, 0.4, 0.6, 0.8, 0.9, 1].map(k => glowOf(k, GLOW_WIDTH, 2).alpha);
  assert.ok(steps.every((a, i) => i === 0 || a > steps[i - 1]), 'it grows all the way');
  assert.ok(steps.every((a, i) => i === 0 || a - steps[i - 1] < 0.3), 'with no jump to strong red at a gentle curve (the owner, 2026-12-04)');
  assert.ok(glowOf(0.5).alpha < 0.25, 'half way, still faint');
  assert.equal(glowOf(1).alpha, GLOW_ALPHA, 'strong at the full brake');
  assert.ok(GLOW_WIDTH === 0.2 && GLOW_CURVE === 7 && glowOf(1).width === GLOW_WIDTH, 'the owner\u2019s defaults: width 0.2, curve 7 (2026-12-04)');
  assert.ok(glowOf(0.5, 0.28, 3).alpha < glowOf(0.5, 0.28, 1).alpha, 'a higher curve keeps it faint longer');
}
console.log('input edge brake ok');

// Two thumbs (the owner, 2026-12-28: «He chocado ya 2 veces tratando de utilizar el lado izquierdo de la pantalla
// para doblar sin poder hacerlo»): the finger that slides steers, whichever came first
{
  const { controls, TAKE, TAKE_SETTLED, SETTLED, HOLD, TAP } = await import('./input.js');
  const node = () => ({ style: { setProperty() {} }, classList: { add() {}, toggle() {} }, append() {}, remove() {} });
  let on = {}, now = 1000;
  const stage = { ...node(), clientWidth: 800, clientHeight: 400, addEventListener: (k, f) => { on[k] = f; }, getBoundingClientRect: () => ({ left: 0, top: 0, right: 800, width: 800, height: 400 }), setPointerCapture() {} };
  const saved = { document: globalThis.document, addEventListener: globalThis.addEventListener }, clock = performance.now;
  globalThis.document = { createElement: node, addEventListener() {} }; globalThis.addEventListener = () => {}; performance.now = () => now;
  const ev = (id, x, y = 300, more = {}) => ({ pointerId: id, button: 0, clientX: x, clientY: y, target: {}, preventDefault() {}, ...more });
  const down = (id, x, more) => on.pointerdown(ev(id, x, 300, more)), move = (id, x) => on.pointermove(ev(id, x)), up = id => on.pointerup(ev(id, 0));
  try {
    const start = () => { on = {}; return controls(stage, { reach: 70 }); };
    let c = start();
    down(1, 640); move(1, 670); assert.ok(c.read().steer > 0, 'the right thumb steers right');
    down(2, 200); now += 20; assert.equal(c.read().drift, false, 'the left one lands: no drift on its way to steer');
    move(2, 170); assert.ok(c.read().steer < 0, 'it slides left with the right one still down: the car turns left');
    now += 500; assert.equal(c.read().drift, false, 'and the thumb at rest does not drift');
    move(2, 130); assert.equal(c.read().steer, -1, 'full left');
    move(1, 672); assert.equal(c.read().steer, -1, 'the tremble of the one at rest changes nothing');
    up(1); assert.equal(c.read().steer, -1, 'it is lifted: still full left');
    up(2); assert.equal(c.read().steer, 0); assert.equal(c.active(), false);

    c = start();
    down(1, 640); move(1, 680); down(2, 200); up(1); assert.equal(c.read().steer, 0, 'the thumb lifted before the other slid: straight');
    move(2, 195); assert.ok(c.read().steer < 0, 'and the one left has the wheel at once, with no slide to take it');
    up(2);

    c = start();
    down(1, 640); move(1, 700); down(2, 200); move(2, 130); assert.equal(c.read().steer, -1);
    move(1, 700 - TAKE_SETTLED - 2); assert.ok(c.read().steer < 0 && c.read().steer > -1, 'back to the first thumb as it slides: from where it rested');
    up(1); assert.equal(c.read().steer, -1, 'lifted, the wheel goes back to the other, turned as it was');
    up(2);

    c = start();
    down(1, 640); down(2, 200); now += HOLD * 1000 + 10; assert.equal(c.read().drift, true, 'a second finger held still drifts, as always');
    move(2, 200 + TAKE); assert.equal(c.read().drift, true, 'its tremble does not take the wheel');
    now += SETTLED * 1000; move(2, 200 + TAKE_SETTLED); assert.equal(c.read().drift, true, 'held a while, a wider one does not either');
    move(2, 200 + TAKE_SETTLED + 2); assert.ok(c.read().steer > 0, 'a slide does'); move(2, 200); up(2); down(2, 200);
    now += 300; down(3, 400); up(3); up(2); assert.equal(c.read().drift, false);
    down(2, 200); now += TAP * 500; up(2); assert.equal(c.read().drift, true, 'a tap still drifts');
    up(1);

    c = start();
    down(1, 640, { isPrimary: true, pointerType: 'touch' }); move(1, 700);
    down(5, 200, { isPrimary: true, pointerType: 'touch' }); assert.equal(c.read().steer, 0, 'a finger the phone never said was lifted is forgotten at the next first touch');
    move(5, 130); assert.equal(c.read().steer, -1);
    up(5); assert.equal(c.active(), false);
  } finally { performance.now = clock; Object.assign(globalThis, saved); }
  console.log('✓ input: two thumbs, the one that slides steers; a held or tapped second finger drifts');
}
