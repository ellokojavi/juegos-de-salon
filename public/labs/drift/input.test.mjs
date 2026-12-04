/**
 * Drift: the controls' arithmetic (input.js). The lab's point mode (a tester, 2026-12-01: «el control
 * es difícil»): the finger's place across the stage steers, the middle straight, POINT_FULL of the way
 * to an edge full lock, through the same soft curve as the thumb that slides.
 *   node public/labs/drift/input.test.mjs
 */
import assert from 'node:assert/strict';
import { pointSteer, POINT_FULL, steerOf, curve, MODES, GAS, goOf, brakeOf, brakeFull, BRAKE_FROM, BRAKE_FULL, AUTO_BRAKE, BRAKE_RANGE, BRAKE_REACH, ARC_MAX, sagOf, ringDrop, RING_BRAKE, DOT_R, sideSteer, sideAnchor, SIDE_REACH, SIDE_BASE, SIDE_MAX, sideIn } from './input.js';
import { TUNING } from './engine.js';

const W = 390;
assert.equal(pointSteer(W / 2, W), 0, 'the middle goes straight');
assert.equal(pointSteer(W, W), 1, 'the right edge is full lock right');
assert.equal(pointSteer(0, W), -1, 'the left edge is full lock left');
assert.equal(pointSteer(W / 2 + POINT_FULL * W / 2, W), 1, 'full lock from POINT_FULL of the way out');
assert.equal(pointSteer(W * 0.75, W), curve(0.25 / (POINT_FULL / 2)), 'between, the soft curve');
assert.equal(pointSteer(W * 0.75, W), steerOf(0.25 / (POINT_FULL / 2)), 'the same curve as the thumb that slides');
assert.deepEqual(MODES, ['drag', 'point', 'side'], 'the game’s way first');
console.log('✓ input: the point mode steers by the finger’s place, the middle straight, full lock near the edges');

// The second way to accelerate (a tester, 2026-12-02: «me gustaría que acelerara siempre automático»)
assert.deepEqual(GAS, ['hold', 'auto'], 'the game’s way first');
assert.equal(goOf({ thumb: true }), true, 'held: a thumb down accelerates');
assert.equal(goOf({ armed: true }), false, 'held: lifted, it does not');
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

// Beside the car (the owner, 2026-12-02: «doblar … manteniendo el dedo a la izquierda o la derecha del auto»;
// 40 px from the tap to full lock). The car is at x = 195
let a = sideAnchor({}, 100, 195);
assert.deepEqual([a.side, sideSteer(a.side, 0)], [-1, -SIDE_BASE], 'a touch left of the car turns left at once, base of the lock');
assert.equal(SIDE_REACH, 40, '40 px from the tap to full lock');
a = sideAnchor(a, 100 - SIDE_REACH, 195);
assert.equal(sideSteer(a.side, (100 - SIDE_REACH - a.x0) * a.side), -1, 'slid 40 px further out: full lock');
a = sideAnchor(a, 100 - SIDE_REACH - 30, 195);
assert.equal(a.x0, 100 - 30, 'past it the anchor follows…');
a = sideAnchor(a, 100 - SIDE_REACH - 30 + 10, 195);
assert.ok(Math.abs(sideSteer(a.side, (100 - SIDE_REACH - 30 + 10 - a.x0) * a.side) + (SIDE_BASE + (1 - SIDE_BASE) * 30 / 40)) < 1e-9, '…so 10 px back in already turns less');
a = sideAnchor(a, 150, 195);
assert.deepEqual([a.x0 + sideIn(), sideSteer(a.side, (150 - a.x0) * a.side)], [150, -0], 'back in toward the car: down to no turn at all, and the anchor follows past it');
assert.ok(Math.abs(sideSteer(-1, -sideIn() / 2) + SIDE_BASE / 2) < 1e-9, '…half way in, half the base: the same slope as out');
// A finger at rest must let a drift end (and fire its turbo): with 0.3 it never did, and the car went slower
assert.ok(SIDE_BASE <= SIDE_MAX && SIDE_MAX < TUNING.letGo, 'a touch turns less than a drift lets go at');
a = sideAnchor(a, 260, 195);
assert.deepEqual([a.side, a.x0, sideSteer(a.side, 0)], [1, 260, SIDE_BASE], 'over the car: the other way, from where the finger is');
assert.equal(sideSteer(1, 20, 0), 0.5, 'with no base, half way out is half the lock');
console.log('✓ input: beside the car, a touch turns that way at once, 40 px further out is full lock, over the car the other way');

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
  const { edgeBrakeOf, edgeDot, edgeBand, DOT_R: R, EDGE_PUSH, EDGE_SPAN, EDGE_RANGE, controls } = await import('./input.js');
  assert.equal(edgeBrakeOf(0), 0, 'at full lock: no brake, a sharp turn is not a brake');
  assert.equal(edgeBrakeOf(EDGE_PUSH), 0, 'pushed up to the threshold: still none');
  assert.equal(edgeBrakeOf(EDGE_PUSH + EDGE_SPAN), 1, 'further: full brake');
  assert.ok(edgeBrakeOf(EDGE_PUSH + EDGE_SPAN / 2) > 0 && edgeBrakeOf(EDGE_PUSH + EDGE_SPAN / 2) < 1, 'graded between');
  assert.ok(edgeBand(40) <= 6, 'the red rim is thin');
  assert.ok(edgeDot(1, 0, EDGE_PUSH, 40) + R < 40 - edgeBand(40), 'at full lock the dot is still short of the red');
  assert.equal(edgeDot(1, EDGE_PUSH, EDGE_PUSH, 40) + R, 40 - edgeBand(40), 'it touches the red as the brake begins');
  assert.equal(edgeDot(1, EDGE_PUSH + EDGE_SPAN, EDGE_PUSH, 40) + R, 40, 'and reaches the rim at full brake');
  assert.ok(EDGE_RANGE[0] <= EDGE_PUSH && EDGE_PUSH <= EDGE_RANGE[1]);

  // A thumb on a fake stage: slid all the way left it brakes and the wheel stays at full lock left; down does not brake
  const node = () => { const n = { style: { setProperty() {} }, classList: { add() {}, toggle() {} }, append() {}, remove() {} }; return n; };
  const listeners = {};
  const stage = { ...node(), clientWidth: 400, clientHeight: 700, addEventListener: (k, f) => { listeners[k] = f; },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 400, width: 400, height: 700 }), setPointerCapture() {} };
  const saved = { document: globalThis.document, addEventListener: globalThis.addEventListener };
  globalThis.document = { createElement: node, addEventListener() {} };
  globalThis.addEventListener = () => {};
  try {
    const c = controls(stage, { reach: 40, gas: 'auto', edgeBrake: true });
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
    listeners.pointermove(ev(130, 500));
    assert.equal(c.read().brake, 0, 'eased back in: the brake lets go at once');
    c.dispose();
  } finally { Object.assign(globalThis, saved); }
}
console.log('input edge brake ok');
