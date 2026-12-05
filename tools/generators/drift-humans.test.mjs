/**
 * Drift's calibration (the owner, 2026-11-27; redone for v2, docs/rally/v2/handling.md §6): simulated
 * people of three levels race every weekly circuit, twice each, through the real controls' curve, and
 * the game must give each what the plan asks:
 *   - everyone finishes every race with no rescue, a finger down the whole lap, near the top speed;
 *   - the expert laps in 30 to 41 s (the owner, 2026-12-01: laps of «40 o 45 segundos» for most, the
 *     intermediate about 41 s with the clocks off its time; about 44 s on the race clock since the pads) and barely touches the barrier; the intermediate and the novice
 *     are some 12 and 20 per cent slower (the medals' gaps), touch it now and then, and still drift and fire turbos every lap
 *     (the car drifts by itself): nobody is left out of the game's own mechanic;
 *   - riding the barrier never pays: a driver who meets it at every bend is far slower, and a thumb
 *     that never steers (the car used to steer itself round, a tester, 2026-12-01) slower still.
 * A change to the car, the controls or the circuits that breaks this is a change in how the game
 * plays for people: run drift-humans.mjs for the table and look at why.
 *   node tools/generators/drift-humans.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from '../../public/labs/drift/engine.js';
import { races, summary, race, armed, WALL_RIDER } from './drift-humans.mjs';
import { ROTATION } from '../../public/labs/drift/tracks.js';

const top = E.TUNING.top;
const S = Object.fromEntries(['expert', 'intermediate', 'novice'].map(level => [level, summary(races(level))]));
/** What each level must get: [least, most] of the expert's lap, the most touches and hard hits a lap, the least median speed (of the top), share of the lap drifting and turbos a lap. */
const ASK = {
  // (the expert moves over for the short pads: pickups.js)
  expert: { lap: [1, 1], touches: 0.5, hard: 0.02, median: 0.88, drift: 0.4, turbos: 3 },
  // (a few per cent behind until a tester, 2026-12-01: «no hay mucha optimización que hacer»; a hit
  // costs more and the car steers itself less since, so the hands are worth more)
  // (further behind with the clocks on the road, which the expert took and the others left; nearer again
  // since the pads, 2026-12-02: nothing comes off the clock, and a pad pushes everyone who crosses it)
  // (touches and hits a lap half again since the laps of 1 450 to 1 750 m with 11 to 14 bends, from
  // 950 to 1 200 m with 8 to 10: the owner, 2026-12-01, «más voluptuosidad a las curvas»; the same a bend)
  intermediate: { lap: [1.08, 1.25], touches: 4.8, hard: 2.4, median: 0.85, drift: 0.2, turbos: 2 },
  novice: { lap: [1.15, 1.35], touches: 6.8, hard: 2.7, median: 0.8, drift: 0.15, turbos: 1 },
};
// (on the race clock)
assert.ok(S.expert.lap >= 36 && S.expert.lap <= 54, `the expert laps in ${S.expert.lap.toFixed(1)} s`);
for (const [level, a] of Object.entries(ASK)) {
  const s = S[level], of = s.lap / S.expert.lap;
  assert.equal(s.unfinished, 0, `${level}: a race not finished`);
  assert.equal(s.rescues, 0, `${level}: rescued ${s.rescues} times`);
  assert.ok(of >= a.lap[0] - 1e-9 && of <= a.lap[1], `${level}: its lap is ${of.toFixed(2)}× the expert's, not ${a.lap.join(' to ')}`);
  assert.ok(s.touches <= a.touches, `${level}: ${s.touches.toFixed(1)} touches of the barrier a lap`);
  assert.ok(s.hard <= a.hard, `${level}: ${s.hard.toFixed(2)} hard hits a lap`);
  assert.ok(s.median >= a.median * top, `${level}: a median speed of ${(s.median / top).toFixed(2)} of the top`);
  assert.ok(s.full >= 0.9, `${level}: on the throttle ${(s.full * 100).toFixed(0)} % of the lap`);
  assert.ok(s.drift >= a.drift, `${level}: drifting ${(s.drift * 100).toFixed(0)} % of the lap`);
  assert.ok(s.turbos >= a.turbos, `${level}: ${s.turbos.toFixed(1)} turbos a lap`);
  console.log(`✓ the ${level}: a lap of ${s.lap.toFixed(1)} s (${of.toFixed(2)}× the expert's), ${s.touches.toFixed(1)} touches and ${s.turbos.toFixed(1)} turbos a lap, drifting ${(s.drift * 100).toFixed(0)} %, at ${(s.median / top).toFixed(2)} of the top speed`);
}
const rider = summary(races('rider', { hands: WALL_RIDER }));
assert.equal(rider.unfinished, 0, 'the wall rider still finishes: the barrier never ends a run');
assert.ok(rider.lap >= S.intermediate.lap * 1.08, `riding the barrier pays: a lap of ${rider.lap.toFixed(1)} s against the intermediate's ${S.intermediate.lap.toFixed(1)}`);
console.log(`✓ riding the barrier never pays: ${rider.touches.toFixed(1)} touches a lap cost ${((rider.lap / S.intermediate.lap - 1) * 100).toFixed(0)} % of the lap`);
const still = summary(ROTATION.filter((_, i) => i % 3 === 0).map(id => ({ id, ...race(armed(id), () => ({ steer: 0, go: true, brake: 0, drift: false }), 400) })));
assert.ok(still.lap >= S.expert.lap * 1.8, `a thumb that never steers laps in ${still.lap.toFixed(1)} s, ${(still.lap / S.expert.lap).toFixed(2)}× the expert's`);
console.log(`✓ a thumb that never steers is far behind: ${(still.lap / S.expert.lap).toFixed(2)}× the expert's lap`);
