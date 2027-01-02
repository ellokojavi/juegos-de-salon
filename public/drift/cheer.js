/**
 * Drift: the crowd comes alive as the car goes by (the owner, 2026-11-27: «agrega movimiento al
 * público y que además puedan lanzar serpentina … una sensación explosiva de alegría»). The same for
 * both views; each scene draws it its own way.
 *
 *   cheer() → { setup(fans, stands), update(car, dt, still), lift(fan, now), excite(x, y), state(fan), shown(fan), parts, flashes, smoke }
 *
 * `car` is { x, y, vx, vy } and, since the rally turn, what the crowd answers to: `drifting` (the car is
 * in a drift), `touches` (the run's count of hits on the barrier), `final` (the last lap, or the last
 * third of a road from A to B) and `colour` (the car's, a hex).
 *
 * - Every fan jumps, more the nearer the car is (`lift`: metres off the ground, 0 with reduced motion).
 * - A crowd (the fans at one bend, or one grandstand) bursts when the car comes near at speed:
 *   confetti thrown up from its people, fluttering down and turning, and a few streamers whose long
 *   tails follow them. Once per pass: it bursts again only after the car has gone away.
 * - The photographers among them (scenery.js `fanPose`, one fan in four) shoot as the car comes: a
 *   camera's flash, a white burst of FLASH_LIFE s at the camera, every FLASH_GAP s or so, faster the
 *   nearer the car (the owner, 2026-12-01: «público que saca fotos en las esquinas … con flashes,
 *   combinándolos con los que lanzan serpentina»).
 * - The crowd answers what the driver does (the owner, 2026-12-01: «que el público … se cambie en su forma
 *   de celebrar … para que sea más refrescante»): a drift in front of a crowd lifts it (`hype`: its
 *   people jump higher) and throws a second, bigger burst, once a pass; a hit on the barrier in front
 *   of it makes its people duck for DUCK s, hands on their heads (`state` 'duck'), and nobody jumps.
 * - The last lap is another crowd: the fans with `late` have come (`shown`), and one fan in eight
 *   holds up a flare, smoke in the car's colour rising from the hand while the car is near (`smoke`).
 * - Reduced motion: no jumping, no bursts, no flashes, no smoke; a crowd still ducks (a pose, not a movement).
 *
 * Particles live in world metres (x, y on the ground, z up), like the rest of the scenes.
 */
import { CROWD, fanPose, PHOTO, fanScale, HAND } from './scenery.js';

/** How near (m) the car must be for a crowd to burst, how fast (m/s), and how far it must go to arm it again. */
const BURST_NEAR = 55, BURST_SPEED = 8, REARM = 90;
const MAX_PARTS = 600, TAIL = 12;
/** A grandstand's raised hands, m over its ground on the first tier (props3d.js `addStand`: seat 1 m, arms to 1.19 m over it). */
export const STAND_HAND = 2.2;
/** How long a crowd that has thrown keeps its arms up, s. */
export const THROW = 1.2;
/** A flash lasts FLASH_LIFE s; a photographer within FLASH_NEAR m of the car shoots every FLASH_GAP s (a range), sooner when it is near. */
export const FLASH_LIFE = 0.15, FLASH_NEAR = 60, FLASH_GAP = [0.2, 0.8];
export const CONFETTI = [...CROWD.shirts, '#ffffff', '#ffd23f', '#3ad1ff'];
/** A drift within this many m of a crowd lifts it; its lift fades over HYPE_FADE s; a hit within HIT_NEAR m makes it duck for DUCK s. */
export const HYPE_NEAR = 45, HYPE_FADE = 1.4, HIT_NEAR = 45, DUCK = 0.9;
/** The flares: who holds one (one fan in eight), how near the car must be, puffs a second, and the most puffs alive. */
export const FLARE_NEAR = 80, FLARE_RATE = 7, MAX_SMOKE = 140;
export const holdsFlare = f => ((f.v || 0) & 7) === 5;

/** Fans within `gap` metres of each other are one crowd. */
function groupsOf(fans, gap = 14) {
  const groups = [];
  for (const f of fans) {
    let g = groups.find(c => Math.hypot(c.x - f.x, c.y - f.y) < gap + c.r);
    if (!g) groups.push((g = { x: f.x, y: f.y, r: 0, fans: [] }));
    g.fans.push(f);
    g.x = g.fans.reduce((a, b) => a + b.x, 0) / g.fans.length;
    g.y = g.fans.reduce((a, b) => a + b.y, 0) / g.fans.length;
    g.r = Math.max(...g.fans.map(o => Math.hypot(o.x - g.x, o.y - g.y)));
  }
  return groups.map(g => ({ ...g, armed: true, hype: 0, duck: 0, drifted: false }));
}

export function cheer() {
  let groups = [], car = { x: 0, y: 0 }, quiet = false, shooters = [], final = false, seenTouches = 0, torches = [];
  const parts = [], flashes = [], smoke = [];
  const here = f => !f.late || final;

  /**
   * Where a throw leaves from: a fan's raised hand, the left or the right (props3d.js draws them, HAND),
   * lifted with the fan's jump; a grandstand's people, the point given.
   */
  function handOf(f, i) {
    if (f.hand !== undefined) return [f.x, f.y, f.hand];
    const k = fanScale(f.v || 0), side = i % 2 ? 1 : -1, h = f.h || 0;
    const jump = api.lift(f, globalThis.performance?.now() ?? 0);
    return [f.x - Math.sin(h) * side * HAND.out * k, f.y + Math.cos(h) * side * HAND.out * k, (f.z || 0) + jump + HAND.up * k];
  }

  /** A crowd bursts: confetti from its people, and a few streamers (`k` times as much: a drift's burst is bigger). */
  function burst(all, toward, k = 1) {
    const from = all.filter(here);
    if (!from.length) return;
    const n = Math.min(130, 30 + from.length * 4) * k, room = MAX_PARTS - parts.length;
    // (streamers only from those whose two hands go up: not the photographers nor the flags)
    const throwers = from.filter(f => f.hand !== undefined || (fanPose(f.v || 0) !== PHOTO && fanPose(f.v || 0) !== 2));
    for (let i = 0; i < Math.min(n, room); i++) {
      const streamer = i % 9 === 0 && throwers.length > 0;
      const f = (streamer ? throwers : from)[Math.floor(Math.random() * (streamer ? throwers : from).length)];
      // Up and a little toward the road, spread; a streamer thrown as by an arm, 2 to 3 m up and out
      // (the owner, 2026-12-03: «que la serpentina salga desde los brazos … y no desde muy arriba»;
      // until then 10 to 14 m/s up from over the head, its tail drawn only once it was high)
      const a = Math.random() * Math.PI * 2, out = streamer ? 1 + Math.random() * 1.5 : 1.5 + Math.random() * 3;
      const [x, y, z] = handOf(f, i);
      parts.push({
        kind: streamer ? 'streamer' : 'confetti',
        x, y, z,
        // (from a grandstand, under its roof: low and out toward the road)
        vx: Math.cos(a) * out + toward[0] * (f.roofed ? 6 : streamer ? 3.5 : 4.5), vy: Math.sin(a) * out + toward[1] * (f.roofed ? 6 : streamer ? 3.5 : 4.5),
        vz: f.roofed ? 2 + Math.random() * 2 : (streamer ? 6.5 : 7) + Math.random() * (streamer ? 1.5 : 4),
        spin: Math.random() * 6, rate: 4 + Math.random() * 8, w: streamer ? 0.12 : 0.16 + Math.random() * 0.08,
        col: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
        // (a streamer's tail starts in the hand: the ribbon unrolls from it)
        age: 0, life: streamer ? 3.6 : 3 + Math.random() * 1.8, tail: streamer ? [[x, y, z]] : null, tailT: 0,
      });
    }
  }

  const api = {
    parts, flashes, smoke,
    /** The fans (scenery's crowd) and the grandstands' front rows, once per track. */
    setup(fans, stands = []) {
      parts.length = 0; flashes.length = 0; smoke.length = 0; final = false; seenTouches = 0;
      groups = groupsOf(fans);
      // Each fan knows its crowd (what it answers to is the crowd's); the flares' holders, each with its own clock
      for (const g of groups) for (const f of g.fans) f.crowd = g;
      torches = fans.filter(holdsFlare).map((f, i) => ({ f, owed: (i * 0.41) % 1 }));
      // (the camera at the face, 0.3 m in front of it toward the road the fan faces)
      shooters = fans.filter(f => fanPose(f.v || 0) === PHOTO).map((f, i) => ({ f, wait: (i * 0.37) % 1 }));
      for (const st of stands) {
        // A grandstand's people, as points along its tiers (enough to throw from): a raised hand of each,
        // a side along the tier, as props3d.js `addStand` draws them on their feet (STAND_HAND m over the
        // tier's first seat, 1.2 m a tier); under the roof, they throw out over the road, not up
        const c = Math.cos(st.h), s = Math.sin(st.h), from = [];
        for (let t = 0; t < 3; t++) for (let a = -st.len / 2 + 1, i = 0; a < st.len / 2 - 0.5; a += 1.5, i++) {
          const o = (-st.dep / 2 + st.dep / 6 + t * st.dep / 3 - 0.05) * st.side, l = a + (i % 2 ? 0.24 : -0.24);
          from.push({ x: st.x + c * l - s * o, y: st.y + s * l + c * o, hand: (st.z || 0) + STAND_HAND + t * 1.2, roofed: true });
        }
        groups.push({ x: st.x, y: st.y, r: st.len / 2, fans: from, armed: true, hype: 0, duck: 0, drifted: false });
      }
    },
    /** Whether a fan is there now: those with `late` come for the last lap. */
    shown: here,
    /** What a fan does now: 'duck' (its crowd saw a hit), 'cheer' (the car is near), or 'calm'. */
    state(f) {
      if (f.crowd?.duck > 0) return 'duck';
      // (a crowd that has just thrown has its arms up: the streamers leave its hands, THROW s)
      return !quiet && (this.excite(f.x, f.y) > 0.25 || f.crowd?.thrown > 0) ? 'cheer' : 'calm';
    },
    /** 0…1: how excited a fan at (x, y) is, by the car's distance. */
    excite(x, y) { return Math.max(0, 1 - Math.hypot(x - car.x, y - car.y) / 40); },
    /** How high a fan is off the ground now (m): a jump with its own phase, bigger near the car. */
    lift(f, now) {
      if (quiet || f.crowd?.duck > 0) return 0;
      const e = this.excite(f.x, f.y);
      // (a crowd a drift has lifted jumps up to two thirds higher, and faster)
      const hype = f.crowd?.hype || 0;
      return e > 0 ? e * (0.45 + 0.3 * hype) * Math.abs(Math.sin(now / (150 - 40 * hype) + (f.ph || 0))) : 0;
    },
    update(c, dt, still) {
      car = c; quiet = !!still; final = !!c.final;
      const speed = Math.hypot(c.vx || 0, c.vy || 0);
      const hit = (c.touches || 0) > seenTouches;
      seenTouches = c.touches || 0;
      for (const g of groups) {
        const d = Math.hypot(g.x - c.x, g.y - c.y) - g.r, k = Math.hypot(c.x - g.x, c.y - g.y) || 1, toward = [(c.x - g.x) / k, (c.y - g.y) / k];
        g.hype = Math.max(0, g.hype - dt / HYPE_FADE); g.duck = Math.max(0, g.duck - dt); g.thrown = Math.max(0, (g.thrown || 0) - dt);
        if (d > REARM) { g.armed = true; g.drifted = false; }
        else if (g.armed && d < BURST_NEAR && speed > BURST_SPEED && !quiet) {
          g.armed = false; g.thrown = THROW;
          burst(g.fans, toward);
        }
        // A drift in front of them: they go wild, and throw again, more, once a pass
        if (c.drifting && d < HYPE_NEAR && speed > BURST_SPEED && !g.duck) {
          g.hype = 1;
          if (!g.drifted && !quiet) { g.drifted = true; g.thrown = THROW; burst(g.fans, toward, 1.5); }
        }
        // A hit in front of them: they duck, and whatever lifted them is gone
        if (hit && d < HIT_NEAR) { g.duck = DUCK; g.hype = 0; g.thrown = 0; }
      }
      // The flares of the last lap: smoke in the car's colour from the hand of whoever holds one, while the car is near
      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i];
        if ((p.age += dt) >= p.life) { smoke.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz *= 1 - 0.6 * dt;
      }
      if (final && !quiet) for (const t of torches) {
        const f = t.f;
        if (f.crowd?.duck > 0 || Math.hypot(f.x - c.x, f.y - c.y) > FLARE_NEAR) continue;
        t.owed += FLARE_RATE * dt;
        while (t.owed >= 1) {
          t.owed -= 1;
          if (smoke.length >= MAX_SMOKE) break;
          smoke.push({ x: f.x + (Math.random() - 0.5) * 0.2, y: f.y + (Math.random() - 0.5) * 0.2, z: (f.z || 0) + 2.3, vx: 0.5 + (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, vz: 1.6 + Math.random() * 0.9, age: 0, life: 1.8 + Math.random() * 1.2, r: 0.3 + Math.random() * 0.2, col: c.colour || '#ff2e88' });
        }
      }
      // The photographers: each near the car shoots now and then, sooner the nearer it is
      for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i].age += dt) >= FLASH_LIFE) flashes.splice(i, 1);
      if (!quiet) for (const sh of shooters) {
        // (only the car coming or alongside: the camera follows it from behind, so a flash behind is never seen)
        const dx = sh.f.x - c.x, dy = sh.f.y - c.y, d = Math.hypot(dx, dy), v = Math.hypot(c.vx || 0, c.vy || 0) || 1;
        if (d > FLASH_NEAR || (dx * (c.vx || 0) + dy * (c.vy || 0)) / v < -8) continue;
        if ((sh.wait -= dt) > 0) continue;
        const h = sh.f.h || 0, near = d / FLASH_NEAR;
        flashes.push({ x: sh.f.x + Math.cos(h) * 0.3, y: sh.f.y + Math.sin(h) * 0.3, z: (sh.f.z || 0) + 1.7, age: 0 });
        sh.wait = FLASH_GAP[0] + (FLASH_GAP[1] - FLASH_GAP[0]) * (0.3 + 0.7 * near) * (0.6 + 0.8 * Math.random());
      }
      // Confetti flutters: strong drag, a slow fall, a sideways wobble; streamers fall a bit faster
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age >= p.life) { parts.splice(i, 1); continue; }
        const drag = p.kind === 'streamer' ? 1.6 : 2.6;
        p.vx -= p.vx * drag * dt; p.vy -= p.vy * drag * dt;
        // Thrown up almost freely, then caught by the air on the way down
        p.vz -= (9.8 + p.vz * (p.vz > 0 ? 0.5 : drag)) * dt;
        const fall = p.kind === 'streamer' ? -2.2 : -1.1;
        if (p.vz < fall) p.vz = fall;
        p.spin += p.rate * dt;
        p.x += (p.vx + Math.sin(p.spin) * 0.6) * dt; p.y += (p.vy + Math.cos(p.spin * 0.7) * 0.6) * dt;
        p.z = Math.max(0.05, p.z + p.vz * dt);
        if (p.tail) {
          p.tailT += dt;
          if (p.tailT > 0.04) { p.tailT = 0; p.tail.unshift([p.x, p.y, p.z]); if (p.tail.length > TAIL) p.tail.pop(); }
        }
      }
    },
    /** A new run (`touches`: the hits it already counts, so a run resumed does not start with a crowd ducking). */
    reset(touches = 0) { parts.length = 0; flashes.length = 0; smoke.length = 0; seenTouches = touches; final = false; groups.forEach(g => { g.armed = true; g.hype = 0; g.duck = 0; g.drifted = false; }); },
  };
  return api;
}
