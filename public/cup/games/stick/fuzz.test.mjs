// Shinobi fuzzing (docs/REPLAY.md): random runs with good and bad holds, pauses in the middle of a hold or
// a run, with and without the secret skip. Usage: node public/cup/games/stick/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { GROW, HOLD_X, LIVES, LIVES_ENSAYO, MAX_BONUS, MAX_STICK, MIN_GAP, PERFECT, VIEW, advance, current, holdFor, newGame, next, pause, pillarAt, press, puntaje, puntajeDia, release, restX, revive, runX, stickAt, suspend, walkEnd } from './engine.js';

const GAMES = 150;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

/** The game changes in place: each step gives it back in a new wrapper, with the clock `t` and the course's twin. */
function start() {
  const seed = int(2 ** 32), lives = random() < 0.2 ? LIVES_ENSAYO : LIVES, skip = random() < 0.5;
  return { g: newGame(seed, 0, lives, { skip }), t: 0, lives, miss: pick([0.02, 0.1, 0.4]) };
}

/** An offset from the pillar's center: near it, on its edge, or a miss. */
function aim({ g, miss }) {
  const w = next(g).w;
  if (random() < miss) return (random() < 0.5 ? -1 : 1) * (w / 2 + 1 + int(60));
  return random() < 0.4 ? (random() - 0.5) * 2 * PERFECT * 0.9 : (random() - 0.5) * w * 0.9;
}

function legal(s) {
  const { g, t } = s;
  switch (g.phase) {
    case 'ready': return [{ press: int(2000) }];
    case 'held': return [{ press: int(3000) }];
    case 'growing': {
      const off = aim(s), hold = holdFor(g, off, g.hold);
      return random() < 0.1 ? [{ suspend: int(hold) }] : [{ release: hold, off }];
    }
    case 'walking': return [{ advance: Math.ceil(walkEnd(g) - t) }, { advance: 1 + int(200) }, { pause: int(5000) }];
    case 'lost': return [{ revive: int(1000) }];
    default: return [];
  }
}

function step(s, a) {
  const { g } = s;
  if ('press' in a) { const t = s.t + a.press; return press(g, t) ? { ...s, t } : s; }
  if ('suspend' in a) { const t = g.hold + a.suspend; suspend(g, t); return { ...s, t }; }
  if ('revive' in a) { const t = s.t + a.revive; return revive(g, t) ? { ...s, t } : s; }
  if ('pause' in a) { pause(g, a.pause); return { ...s, t: s.t + a.pause }; }
  if ('release' in a) {
    const t = g.hold + a.release, r = release(g, t);
    if (!r) return s;
    // A hold cut short by the longest stick or that would have had to shrink (after a pause) is judged where it fell
    const exact = Math.abs(r.offset - a.off) < 0.01, half = next(g).w / 2;
    if (exact && Math.abs(Math.abs(a.off) - half) > 0.01 && r.kind !== 'skip') {
      const want = Math.abs(a.off) <= PERFECT ? 'perfect' : a.off < -half ? 'short' : a.off > half ? 'long' : 'land';
      assert.equal(r.kind, want, `a tip ${a.off} from the center of a pillar ${half * 2} wide`);
    }
    return { ...s, t };
  }
  const t = s.t + Math.max(1, a.advance), was = { score: g.score, lives: g.lives, bridges: g.bridges };
  const [e] = advance(g, t);
  if (e?.type === 'arrive') {
    assert.equal(g.score, was.score + e.gain);
    assert.equal(g.bridges, was.bridges + (e.kind === 'skip' ? 2 : 1));
    assert.ok(e.gain <= 1 + MAX_BONUS && g.lives === was.lives);
  } else if (e) assert.deepEqual([g.score, g.lives, g.streak], [was.score, was.lives - 1, 0]);
  return { ...s, t };
}

function invariant({ g, t, lives }) {
  if (g.lives < 0 || g.lives > lives || (g.lives === 0) !== (g.phase === 'over')) return `${g.lives} lives in ${g.phase}`;
  if (g.kinds.filter(k => k === 'fall').length !== lives - g.lives) return 'the falls';
  if (g.bridges !== g.i || g.score !== g.bridges + g.bonus + g.skips) return `score ${g.score}: ${g.bridges} bridges, ${g.bonus} bonus, ${g.skips} skips`;
  if (g.kinds.filter(k => k === 'perfect').length !== g.perfects || g.bestStreak > g.perfects) return 'the flags';
  if (!Number.isFinite(t) || stickAt(g, t) < 0 || stickAt(g, t) > MAX_STICK) return `a stick of ${stickAt(g, t)}`;
  if (puntaje(g) !== g.score || puntajeDia(g.score) < 0 || puntajeDia(g.score) > 100) return 'the day score';
  if (g.phase !== 'ready') {
    const x = g.phase === 'walking' ? runX(g.walk, t) : null;
    return x !== null && (x < g.walk.from || x > g.walk.to) ? 'the ninja runs off its stick' : '';
  }
  // There is always a way over: the next pillar on the screen, apart from this one, and within the stick's reach
  const cur = current(g), edge = cur.x + cur.w;
  for (const at of [t, t + 700, t + 1900]) {
    const p = pillarAt(g, g.i + 1, at);
    if (p.x - edge < MIN_GAP - 1 || p.x + p.w - edge > VIEW - HOLD_X) return `a pillar out of place: ${JSON.stringify(p)} from ${edge}`;
  }
  const hold = holdFor(g, 0, t), len = hold * GROW / 1000;
  if (!(hold > 0) || len > MAX_STICK) return `a hold of ${hold} ms`;
  if (g.walk && Math.abs(restX(cur) - g.walk.to) > 0.01) return 'the ninja stands off its pillar';
  return '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'stick-fuzz', start, legal, step, invariant, maxSteps: 20000,
  illegal: ({ g }) => ({ ready: { release: 0 }, held: { release: 0 }, growing: { press: 0 }, walking: { press: 0 }, lost: { press: 0 } })[g.phase],
  finalCheck: ({ g }) => (g.phase === 'over' ? '' : 'stuck'),
});
assert.equal(res.games, GAMES);

// The run follows the timestamps, not how often it is drawn: a phone at 120 frames a second and one that
// draws once at the end of each run get the same game
for (let k = 0; k < 30; k++) {
  const runs = [16, 1e9].map(frame => {
    const g = newGame(k * 7919, 0, 1, { skip: k % 2 === 0 });
    for (let n = 0, t = 0; n < 40 && g.phase !== 'over'; n++) {
      press(g, t);
      release(g, t + holdFor(g, (n * 13) % 9 - 4, t));
      const end = walkEnd(g);
      for (let f = t; f < end; f += frame) advance(g, f);
      advance(g, end); t = end + 100;
    }
    return JSON.stringify({ ...g, rand: null });
  });
  assert.equal(runs[0], runs[1], `course ${k * 7919} depends on the frames`);
}
console.log(`✓ Shinobi fuzz: ${GAMES} random runs, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
