/**
 * Drift's realistic light (lab: #seccion-drift-realism, the flag `drift-realism`; the owner, 2026-12-27, from a
 * clip of eight techniques: «implementa todo»): the same world, meshes and race as scene3d.js, drawn with other
 * shaders. Only the look: never the engine, the camera or a time. Loaded only with the flag, so without it
 * nothing of this reaches the phone and gl3d.js draws as always.
 *
 *   air     the sun seen in the sky, the sky lit round it, the fog in the colour of the sky behind it
 *   clouds  painted in the sky with light and shade, and their shade crossing the ground
 *   smoke   a drift's puffs melt into the ground, break into billows and take the hour's light
 *   water   waves whose slope is worked out for each pixel (the surface stays flat), mirroring the sky
 *   paint   asphalt with stones, patches and a low sun on it; the car's lacquer mirroring the sky
 *   bloom   what glows (windows, lamps, brake lights, the turbo's flame) spreads its light
 *   blur    the edges of the picture run in a turbo down a straight (rushOf); the car and the road ahead stay sharp
 *
 * `bloom` and `blur` need the whole picture drawn again (a post pass, WebGL 2), so they run only when they show:
 * by a dark hour, or while a turbo burns. A phone that cannot keep up steps down by itself (`pacer`).
 */
import { compile } from './gl3d.js';
export { folk, act, dress, REACH, STAND_REACH } from './people.js';

/**
 * What each level of quality draws: 2 everything, 1 without the post pass, 0 only the air and the water. `scale`: at
 * most how many pixels a CSS px (the plain light draws up to 2): each pixel costs more here, and a race that runs
 * smoothly reads better than a sharper one that stutters (the owner on a phone, 2026-12-27: «se ve cortado»).
 */
export const TIERS = Object.freeze([
  Object.freeze({ air: 1, water: 1, paint: 0, clouds: 0, shade: 0, smoke: 0, shadows: 0, wind: 0, bloom: 0, blur: 0, scale: 1.4 }),
  Object.freeze({ air: 1, water: 1, paint: 1, clouds: 1, shade: 0.5, smoke: 1, shadows: 1, wind: 1, bloom: 0, blur: 0, scale: 1.6 }),
  Object.freeze({ air: 1, water: 1, paint: 1, clouds: 1, shade: 0.5, smoke: 1, shadows: 1, wind: 1, bloom: 1, blur: 0.09, scale: 1.6 }),
]);

/**
 * When a level is too much for the phone, over `window` frames (the first `settle` of a level do not count): they take
 * more than `slow` ms on average (under 54 a second), or more than a `share` of them take over `late` ms, the
 * stutter an average hides. Until 2026-12-27 only an average over 24 ms counted, so a phone at 45 a second stuttered for good.
 */
export const PACE = Object.freeze({ slow: 18.5, late: 25, share: 0.12, window: 60, settle: 30, hole: 250 });
/**
 * The level of quality, by how long the frames take: `frame(ms)` → the level now. It only goes down, one level
 * at a time, and stays there while the page is open: a picture that comes and goes would be worse than a plain one.
 * A hole (the page hidden, a pause) is not a slow frame.
 */
export function pacer(top = TIERS.length - 1, { fixed = false } = {}) {
  let tier = top, n = 0, sum = 0, late = 0, mean = 0;
  return {
    get tier() { return tier; },
    /** Frames a second, eased, for the reading `?realism=` shows. */
    get fps() { return mean ? Math.round(1000 / mean) : 0; },
    frame(ms) {
      if (!(ms > 0) || ms > PACE.hole) return tier;
      mean = mean ? mean + (ms - mean) * 0.05 : ms;
      if (fixed || !tier || ++n <= PACE.settle) return tier;
      sum += ms; if (ms > PACE.late) late++;
      if (n < PACE.settle + PACE.window) return tier;
      const slow = sum / PACE.window > PACE.slow || late / PACE.window > PACE.share;
      n = slow ? 0 : PACE.settle; sum = 0; late = 0;
      if (slow) tier--;
      return tier;
    },
  };
}

/**
 * How hard the picture's edges run, 0 to 1: only in a turbo and down a straight. In a drift or a bend the camera is
 * already turning, and the blur ran out from a point off the screen: it dragged the whole picture with it (the owner,
 * 2026-12-27: «cuando derrapa se deforma mucho la vista»). `ahead`: where the road is 60 m on, across the picture, 0 to 1.
 */
export function rushOf({ boost, speed, drifting, ahead, still = false }) {
  if (!(boost > 0) || drifting || still) return 0;
  const straight = 1 - Math.min(1, Math.max(0, (Math.abs(ahead - 0.5) - 0.06) / 0.12));
  return Math.min(1, Math.max(0, (speed - 22) / 30)) * straight;
}

/**
 * The car's weight (the owner, 2026-12-28): the body rides on springs over wheels that stay on the road. `step` takes
 * what the car feels (`along` and `across`, m/s²: speeding up and turning, to the left positive; `kerb`, whether a wheel
 * runs on it; `run`, m driven; `land`, m/s it falls at as it comes down) and moves `roll`, `pitch` (rad, as mat4.pose has
 * them) and `heave` (m): it dives as it brakes, squats as a turbo pushes, leans out of a bend, rattles on a kerb, sinks
 * as it lands, and each settles with one small swing back. Only the look: the engine knows nothing of it.
 */
export const SPRING = Object.freeze({ stiff: 150, damp: 11, roll: 0.0046, rollMost: 0.12, pitch: 0.0042, pitchMost: 0.075, kerb: 0.022, heaveMost: 0.09 });
export function suspension() {
  const at = { roll: 0, pitch: 0, heave: 0 }, v = { roll: 0, pitch: 0, heave: 0 }, hold = (x, most) => Math.max(-most, Math.min(most, x));
  return {
    get roll() { return at.roll; }, get pitch() { return at.pitch; }, get heave() { return at.heave; },
    reset() { for (const k in at) at[k] = v[k] = 0; },
    step(dt, { along = 0, across = 0, kerb = false, run = 0, land = 0, still = false }) {
      const rattle = kerb && !still ? SPRING.kerb : 0;
      const want = {
        // (to the left, the body leans to its right: a positive roll)
        roll: hold(across * SPRING.roll, SPRING.rollMost) + rattle * 0.8 * Math.sin(run * 2.3),
        pitch: hold(-along * SPRING.pitch, SPRING.pitchMost) + rattle * 0.5 * Math.sin(run * 3.1),
        heave: rattle * Math.sin(run * Math.PI),
      };
      if (land > 0) v.heave -= Math.min(land * 0.12, 0.9);
      // (in small steps: a slow frame must not blow a spring up)
      for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 240) {
        const t = Math.min(left, 1 / 240);
        for (const k in at) { v[k] += ((want[k] - at[k]) * SPRING.stiff - v[k] * SPRING.damp) * t; at[k] += v[k] * t; }
      }
      at.heave = hold(at.heave, SPRING.heaveMost);
    },
  };
}

/**
 * How a fan moves now: `turn` (rad) the whole body toward the car, `lean` its weight from foot to foot, and `fan` for the
 * shader: the head's turn and nod, the arms' swing and the clap. `to` is where the car is from them, rad from the way they
 * face, `d` how far, m; `ph` their own beat; `state` calm, clap or cheer. With reduced motion they only look.
 */
export const LOOK_FAR = 95, CLAP_FAR = 85;
export function fanMoves({ to, d, now, ph = 0, state = 'calm', hype = 0, still = false }) {
  const k = Math.min(1, Math.max(0, (LOOK_FAR - d) / 25)), side = Math.max(-1.9, Math.min(1.9, to));
  const turn = Math.max(-0.6, Math.min(0.6, side * 0.45)) * k, t = now / 1000, beat = 0.85 + 0.3 * ((ph * 7.3) % 1);
  // (nobody near: a look around now and then)
  const idle = still ? 0 : Math.sin(t * 0.5 * beat + ph * 5) * 0.5 * (1 - k);
  const head = Math.max(-1.15, Math.min(1.15, side - turn)) * k + idle;
  if (still) return { turn, lean: 0, fan: [head, 0.06 * k, 0, 0] };
  const swing = state === 'cheer' ? 0.32 * Math.sin(t * (6 + 2 * hype) * beat + ph * 3) : state === 'clap' ? 0 : 0.05 * Math.sin(t * 1.4 * beat + ph);
  const clap = state === 'clap' ? 0.28 + 0.3 * Math.sin(t * 13 * beat + ph * 4) : 0;
  return { turn, lean: 0.035 * Math.sin(t * 1.7 * beat + ph * 2), fan: [head, 0.06 * k + 0.03 * Math.sin(t * 2.1 * beat + ph), swing, clap] };
}

/** The sun's colour at each hour (daylight.js); at night the moon's. */
const SUNS = { dawn: [1, 0.72, 0.5], morning: [1, 0.95, 0.85], midday: [1, 0.98, 0.92], afternoon: [1, 0.86, 0.6], sunset: [1, 0.62, 0.3], night: [0.45, 0.55, 0.8] };
/**
 * The light of a race: `sun` its colour (dimmed by the weather's veil, `hide`), `clouds` the lit and the shaded
 * side of a cloud (null in the dark: the stars show), `dusk` whether what glows is worth its bloom.
 */
export function lightOf({ hour, dark = false, hide = 0, top, low }) {
  const night = hour === 'night' || dark, sun = (night ? SUNS.night : SUNS[hour] || SUNS.morning).map(v => v * (1 - 0.8 * hide));
  const full = SUNS[hour] || SUNS.morning;
  return {
    sun, night, dusk: night || hour === 'sunset' || hour === 'dawn',
    clouds: night ? null : [full.map((v, i) => Math.min(1, 0.35 + 0.72 * v) * (1 - hide) + Math.min(1, low[i] * 1.05) * hide), low.map((v, i) => v * 0.45 + top[i] * 0.42)],
  };
}

/* ---------------- The shaders ---------------- */
export const PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
/**
 * The noise, read from a small picture of random dots (`dots`) instead of worked out for every pixel: smoothed between
 * four dots by the phone's own filter, one read each. It repeats every 256 cells, seamlessly.
 */
export const DOTS = 256;
export function dots() {
  const d = new Uint8Array(DOTS * DOTS);
  let r = 20261227;
  for (let i = 0; i < d.length; i++) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; d[i] = r >>> 24; }
  return d;
}
export const NOISE = `
uniform sampler2D uDots;
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return texture2D(uDots, (i + f + 0.5) / ${DOTS}.0).r; }
`;
export const SKY = `
uniform vec3 uFogColour; uniform vec3 uSkyTop; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uTime;
float fbm3(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + vec2(17.1, 9.2)) * 0.29 + noise(p * 4.12 + vec2(5.3, 31.7)) * 0.16; }
// The sky seen that way: from the horizon's colour up, and the air lit round the sun
vec3 skyOf(vec3 d) {
  float up = max(d.z, 0.0), s = max(dot(d, uSunDir), 0.0), s2 = s * s, s6 = s2 * s2 * s2;
  vec3 c = mix(uFogColour, uSkyTop, 1.0 - exp(-up * 3.6));
  float s24 = s6 * s6 * s6 * s6;
  return c + uSunCol * (s6 * 0.28 + s24 * s24 * 0.45) * (0.35 + 0.65 * exp(-up * 3.0));
}
`;
const VS = kind => `#define ${kind.toUpperCase()}
attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aCol;
uniform mat4 uVP; uniform mat4 uM; uniform vec3 uEye; uniform vec4 uTint;
uniform vec2 uFog; uniform float uFogK;
uniform mat4 uShadeM; uniform mat4 uCarM; uniform vec3 uShadeTo; uniform float uWind; uniform float uClock; uniform vec3 uPass;
varying vec4 vCol; varying float vFog; varying vec3 vNor; varying vec3 vW; varying vec3 vShade; varying vec3 vCarShade;
// (the same place in every pass: a ghost lays its depth and then its colour, and a rounding apart tore holes in it)
invariant gl_Position;
#ifdef PERSON
uniform vec4 uFan; uniform float uTall;
vec3 turn(vec3 v, vec3 a, float t) { float c = cos(t), s = sin(t); return v * c + cross(a, v) * s + a * dot(a, v) * (1.0 - c); }
#endif
void main() {
  vec3 pos = aPos, nor = aNor;
#ifdef PERSON
  // Which part this is, by its normal's length (gl3d.js Mesh.part): the head turns on the neck, each arm on its shoulder.
  // uFan: the head's turn and nod, the arms' swing from side to side, and how far a clap brings them together
  float part = floor((length(aNor) - 1.0) * 4.0 + 0.5);
  nor = normalize(aNor);
  if (part > 0.5) {
    vec3 joint = part < 1.5 ? vec3(0.0, 0.0, 1.55) : vec3(0.0, part < 2.5 ? 0.25 : -0.25, 1.42);
    joint *= uTall;
    if (part < 1.5) { pos = joint + turn(turn(pos - joint, vec3(0.0, 1.0, 0.0), uFan.y), vec3(0.0, 0.0, 1.0), uFan.x); nor = turn(turn(nor, vec3(0.0, 1.0, 0.0), uFan.y), vec3(0.0, 0.0, 1.0), uFan.x); }
    else {
      float in_ = (part < 2.5 ? -1.0 : 1.0) * uFan.w;
      pos = joint + turn(turn(pos - joint, vec3(0.0, 0.0, 1.0), in_), vec3(1.0, 0.0, 0.0), uFan.z); nor = turn(turn(nor, vec3(0.0, 0.0, 1.0), in_), vec3(1.0, 0.0, 0.0), uFan.z);
    }
  }
#endif
  vec4 w = uM * vec4(pos, 1.0);
  vNor = normalize((uM * vec4(nor, 0.0)).xyz);
  // What sways says so with its normal's length (gl3d.js Mesh.sway): the wind in slow gusts, and the air the car pushes aside
  float sway = length(nor) - 1.0;
  if (sway > 0.01 && uWind > 0.0) {
    float ph = dot(w.xy, vec2(0.11, 0.07));
    vec2 d = w.xy - uPass.xy; float by = exp(-dot(d, d) * 0.018) * uPass.z;
    w.xy += (vec2(0.8, 0.6) * (0.35 + 0.65 * sin(uClock * 1.2 + ph)) + vec2(-0.6, 0.8) * 0.4 * sin(uClock * 2.7 + ph * 5.0)) * sway * uWind * 0.32;
    w.xy += (d / (length(d) + 0.5) * 0.7 + vec2(0.35) * sin(uClock * 17.0 + ph * 9.0)) * by * sway * uWind;
  }
  // (read a little off the face: a face lit at a slant would shade itself in stripes)
  float slant = 1.0 - max(dot(vNor, uShadeTo), 0.0);
  vShade = (uShadeM * vec4(w.xyz + vNor * (0.06 + 0.28 * slant), 1.0)).xyz;
  vCarShade = (uCarM * vec4(w.xyz + vNor * 0.03, 1.0)).xyz;
  vW = w.xyz;
  vCol = vec4(aCol.rgb * uTint.rgb, aCol.a * uTint.a);
  vFog = clamp((distance(w.xyz, uEye) - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0) * uFogK;
  gl_Position = uVP * w;
}`;
/** The asphalt says so with its alpha (a byte of 250: nothing else in the world is that see-through). */
export const ROAD_MARK = 0.98;
/** The shadows' picture: how wide it reaches either side of its middle, m, its size, how far the car goes before it is drawn again, m; and the car's own. */
export const SHADE = Object.freeze({ reach: 80, size: 1536, step: 9, depth: 140, car: 4.6, carSize: 512, low: 0.42 });
/** Where the shadows fall from: the sun's way, never lower than about 23° (`SHADE.low`), or a sunset's would cover the road. */
export function shadeFrom([x, y, z]) {
  const flat = Math.hypot(x, y) || 1, up = Math.max(z, flat * SHADE.low), l = Math.hypot(x, y, up);
  return [x / l, y / l, up / l];
}
/** The view from the sun of a square `reach` m either side of `c`, as a column-major matrix; its middle moves by whole dots, so an edge never crawls. */
export function shadeView(c, d, reach, depth, size) {
  const fl = Math.hypot(d[0], d[1]) || 1, r = [-d[1] / fl, d[0] / fl, 0], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
  const dot = 2 * reach / size, on = a => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], whole = v => Math.round(v / dot) * dot;
  return new Float32Array([r[0] / reach, u[0] / reach, -d[0] / depth, 0, r[1] / reach, u[1] / reach, -d[1] / depth, 0, r[2] / reach, u[2] / reach, -d[2] / depth, 0, -whole(on(r)) / reach, -whole(on(u)) / reach, on(d) / depth, 1]);
}
export const SHADED = `
uniform sampler2D uShadeT; uniform sampler2D uCarT; uniform float uShadows; varying vec3 vShade; varying vec3 vCarShade;
// How much sun gets there: four dots of the picture weighed by how near they are, so an edge is soft
float open(sampler2D t, vec3 p, float size) {
  vec3 q = p * 0.5 + 0.5; vec2 at = q.xy * size - 0.5, f = fract(at), b = (floor(at) + 0.5) / size; float o = 1.0 / size;
  vec4 s = step(vec4(q.z), vec4(texture2D(t, b).r, texture2D(t, b + vec2(o, 0.0)).r, texture2D(t, b + vec2(0.0, o)).r, texture2D(t, b + vec2(o, o)).r));
  return mix(mix(s.x, s.y, f.x), mix(s.z, s.w, f.x), f.y);
}
float sunlight() {
  float s = 1.0, e = max(abs(vShade.x), abs(vShade.y));
  if (e < 1.0) s = mix(open(uShadeT, vShade, ${SHADE.size}.0), 1.0, smoothstep(0.84, 0.98, e));
#ifndef CAR
  if (max(abs(vCarShade.x), abs(vCarShade.y)) < 0.98 && abs(vCarShade.z) < 1.0) s = min(s, open(uCarT, vCarShade, ${SHADE.carSize}.0));
#endif
  return s;
}
`;
const DEPTH_VS = `attribute vec3 aPos; uniform mat4 uVP; uniform mat4 uM; void main() { gl_Position = uVP * uM * vec4(aPos, 1.0); }`;
const DEPTH_FS = `precision mediump float; void main() { gl_FragColor = vec4(1.0); }`;
/** One program a material, so no pixel pays for another's: `ground` (with the asphalt), `earth` (the ground at the plainest level), `car`, `water`, `smoke`, `person` (its head and arms move), `plain`. */
export const KINDS = ['plain', 'ground', 'earth', 'car', 'water', 'smoke', 'person'];
export const realFs = kind => `#define ${kind.toUpperCase()}
${PRECISION}
uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uSky; uniform vec3 uGround;
uniform float uLit; uniform float uShine; uniform float uCar; uniform float uShade; uniform float uWet; uniform float uFloor; uniform float uClear;
varying vec4 vCol; varying float vFog; varying vec3 vNor; varying vec3 vW;
${NOISE}${SKY}${SHADED}
void main() {
  vec3 n = normalize(vNor), col = vCol.rgb, to = uEye - vW;
  float alpha = vCol.a, far = length(to), shade = 1.0;
  vec3 V = to / far;
#if defined(GROUND) || defined(EARTH)
  vec2 q = vW.xy;
  bool road = abs(alpha - ${ROAD_MARK}) < 0.008;
  float rough = 1.0;
  if (road) alpha = 1.0;
  float g = noise(q * 7.3) * 0.35 + noise(q * 2.1) * 0.35 + noise(q * 0.45) * 0.3;
  col *= 1.0 + (g - 0.5) * 0.42 * (0.4 + 0.6 * abs(n.z)) * (1.0 - vFog);
#endif
#ifdef GROUND
  if (uShade > 0.0) shade = 1.0 - uShade * smoothstep(0.47, 0.63, fbm3(q * 0.011 + vec2(uTime * 0.03, 0.0))) * (1.0 - vFog);
  // Asphalt: stones that tilt the light, patches smoother than others, a fine crack here and there
  if (road) {
    float near = 1.0 - smoothstep(10.0, 45.0, far);
    if (near > 0.0) {
      float st = noise(q * 19.0);
      col *= 1.0 + (st - 0.5) * 0.5 * near;
      col *= mix(1.0, mix(0.8, 1.0, smoothstep(0.0, 0.02, abs(noise(q * 0.7) - 0.5))), near);
      n = normalize(n + vec3(noise(q * 19.0 + 3.7) - 0.5, st - 0.5, 0.0) * 0.2 * near);
    }
    col *= 0.88 + 0.24 * noise(q * 0.22);
    rough = 0.35 + 0.65 * noise(q * 0.35 + 40.0);
  }
#endif
#if !defined(EARTH) && !defined(SMOKE) && !defined(WATER)
  float lee = 1.0;
  if (uShadows > 0.0 && uLit > 0.0) { float s = sunlight(); shade *= s; lee = 0.66 + 0.34 * s; }
#else
  const float lee = 1.0;
#endif
  // (a shadow loses some of the sky's light too: with a low sun it was all but gone)
  vec3 amb = mix(uGround, uSky, n.z * 0.5 + 0.5) * lee;
  float sun = max(dot(n, uSun), 0.0) * shade;
  vec3 lit = col * (amb + vec3(0.62) * sun);
#if !defined(CAR) && !defined(WATER) && !defined(SMOKE)
  if (uShine > 0.0) {
    float spec = pow(max(dot(n, normalize(uSun + V)), 0.0), 48.0), rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    lit += vec3(spec * 0.9 + rim * 0.18) * uShine;
  }
#endif
#ifdef GROUND
  if (road) {
    // The low sun and the sky on the road, seen along it; far more of both when it is wet
    vec3 r = reflect(-V, n); r.z = abs(r.z);
    float fr = pow(1.0 - max(V.z, 0.0), 4.0), gl = pow(max(dot(n, normalize(uSunDir + V)), 0.0), 26.0);
    lit += (uSunCol * gl * 0.8 * shade + skyOf(r) * fr * (0.2 + uWet * 0.8)) * rough;
  }
#endif
#ifdef CAR
  // The lacquer: the sky in the paint, more at its edges, and the ground under the horizon
  vec3 r = reflect(-V, n);
  float fr = 0.09 + 0.75 * pow(1.0 - max(dot(n, V), 0.0), 3.0);
  vec3 env = mix(uGround * 0.7, skyOf(r) * 1.15, smoothstep(-0.08, 0.08, r.z));
  lit = lit * (1.0 - fr * uCar * 0.5) + env * fr * uCar + uSunCol * pow(max(dot(n, normalize(uSunDir + V)), 0.0), 90.0) * 1.4 * uCar * shade;
#endif
#ifdef WATER
  // Four trains of waves, each its own way and speed, and ripples: their slope, softer far away
  vec2 q = vW.xy; float soft = 1.0 / (1.0 + far * 0.012);
  const vec2 A = vec2(0.86, 0.5); const vec2 B = vec2(-0.42, 0.91); const vec2 C = vec2(0.97, -0.24); const vec2 D = vec2(0.2, 0.98);
  vec2 sl = A * 0.16 * cos(dot(q, A) * 0.55 + uTime * 1.5 + 2.0 * noise(q * 0.12)) + B * 0.13 * cos(dot(q, B) * 0.95 + uTime * 2.0 + 2.5 * noise(q * 0.2))
    + C * 0.10 * cos(dot(q, C) * 2.1 + uTime * 2.9) + D * 0.08 * cos(dot(q, D) * 3.7 + uTime * 3.7 + 3.0 * noise(q * 0.5));
  sl += (vec2(noise(q * 1.7 + uTime * 0.7), noise(q * 1.7 + 31.0 - uTime * 0.6)) - 0.5) * 0.5;
  vec3 wn = normalize(vec3(-sl * soft, 1.0)), r = reflect(-V, wn); r.z = abs(r.z);
  float fr = 0.04 + 0.96 * pow(1.0 - max(dot(wn, V), 0.0), 4.0);
  lit = mix(vCol.rgb * (amb * 0.75 + 0.25 * sun), skyOf(r), min(fr, 0.85));
  lit += uSunCol * pow(max(dot(r, uSunDir), 0.0), 140.0) * 1.7 + vec3(0.35) * smoothstep(0.30, 0.42, length(sl)) * soft * (amb.g + 0.2);
  alpha = max(alpha, 0.93);
#endif
  vec3 c = mix(col, lit, uLit);
#ifdef SMOKE
  float bil = fbm3(vW.xy * 0.75 + vec2(vW.z * 1.3, vW.z * 0.9 - uTime * 0.8));
  alpha *= smoothstep(0.0, 0.9, vW.z - uFloor) * (0.35 + 0.65 * smoothstep(0.25, 0.62, bil)) * 1.15;
  c = col * mix(vec3(1.0), max(mix(uSky * 1.05, uSunCol, smoothstep(0.35, 0.75, bil) * 0.75), vec3(0.4)) * 1.12, 0.85);
#endif
  c *= mix(vec3(1.0), vec3(1.0) + (uSunCol - 0.6) * 0.22, uLit);
  // The air: the fog in the colour of the sky behind it, thicker towards the sun
  if (vFog > 0.0) {
    float s = max(dot(normalize(-V.xy), normalize(uSunDir.xy)), 0.0);
    // (a haze over the distance in clear weather only: in mist or rain the road is seen as far as it always was)
    c = mix(c, skyOf(normalize(vec3(-V.xy, max(-V.z, 0.02)))), max((1.0 - exp(-vFog * (0.7 + 0.8 * s))) * uClear, vFog * vFog));
  }
  gl_FragColor = vec4(c, alpha);
}`;
const SKY_VS = `attribute vec2 aPos; varying vec2 vP; void main() { vP = aPos; gl_Position = vec4(aPos, 0.9999, 1.0); }`;
export const SKY_FS = `${PRECISION}
uniform vec3 uR; uniform vec3 uU; uniform vec3 uF; uniform vec4 uLens; uniform float uClouds; uniform float uDisc; uniform vec3 uCloudLit; uniform vec3 uCloudDark; varying vec2 vP;
${NOISE}${SKY}
void main() {
  vec3 d = normalize(uF + uR * (vP.x + uLens.z) / uLens.x + uU * (vP.y + uLens.w) / uLens.y), c = skyOf(d);
  float s = max(dot(d, uSunDir), 0.0), disc = smoothstep(0.9988, 0.9994, s) * uDisc, cov = 0.0;
  c = mix(c, uSunCol * 1.25, disc);
  if (uClouds > 0.0 && d.z > 0.015) {
    // How much cloud there is here, and how much of it stands between here and the sun
    vec2 p = (d.xy / (d.z + 0.10) * 0.62 + vec2(uTime * 0.006, 3.0)) * 1.5, to = normalize(uSunDir.xy) * 0.26;
    cov = smoothstep(0.50, 0.68, fbm3(p) + (noise(p * 8.4) - 0.5) * 0.07);
    if (cov > 0.0) {
      float th = smoothstep(0.47, 0.75, fbm3(p + to)) + 1.6 * smoothstep(0.47, 0.75, fbm3(p + to * 2.4));
      vec3 cl = mix(uCloudDark, uCloudLit, exp(-th * 0.85)) + uSunCol * pow(s, 9.0) * 0.55 * (1.0 - cov * 0.65);
      c = mix(c, cl, cov * smoothstep(0.015, 0.11, d.z) * uClouds * 0.94);
    }
  }
  gl_FragColor = vec4(c, disc * (1.0 - cov));
}`;
const POST_VS = `attribute vec2 aPos; varying vec2 vT; void main() { vT = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
const GLOW_FS = `precision mediump float; uniform sampler2D uT; varying vec2 vT; void main() { vec4 c = texture2D(uT, vT); gl_FragColor = vec4(c.rgb * c.a, 1.0); }`;
// (nine dots' worth in five reads: each falls between two, and the phone's filter weighs them)
const SOFT_FS = `precision mediump float; uniform sampler2D uT; uniform vec2 uD; varying vec2 vT;
void main() {
  gl_FragColor = vec4(texture2D(uT, vT).rgb * 0.227 + (texture2D(uT, vT + uD * 1.385).rgb + texture2D(uT, vT - uD * 1.385).rgb) * 0.316 + (texture2D(uT, vT + uD * 3.231).rgb + texture2D(uT, vT - uD * 3.231).rgb) * 0.0703, 1.0);
}`;
const POST_FS = `${PRECISION}
uniform sampler2D uT; uniform sampler2D uNear; uniform sampler2D uWide; uniform float uBloom; uniform float uBlur; uniform vec2 uAt; uniform vec2 uCarAt; uniform float uAspect; varying vec2 vT;
void main() {
  vec2 v = vT - uAt; vec3 c = texture2D(uT, vT).rgb;
  float k = uBlur * smoothstep(0.30, 0.72, length(v * vec2(min(uAspect, 1.6) / 1.6 * 1.25, 1.0))) * smoothstep(0.13, 0.27, length((vT - uCarAt) * vec2(uAspect, 1.0)));
  if (k > 0.001) {
    float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
    for (int i = 0; i < 6; i++) c += texture2D(uT, vT - v * k * (float(i) + j) / 6.0).rgb;
    c /= 7.0;
  }
  vec3 b = texture2D(uNear, vT).rgb * 0.75 + texture2D(uWide, vT).rgb * 1.35;
  gl_FragColor = vec4(c + b * uBloom * (1.0 - c * 0.45), 1.0);
}`;

/* ---------------- The renderer ---------------- */
/**
 * `R`, a gl3d.js renderer, drawing with these shaders: the same calls, plus `begin`'s `look` (one of TIERS),
 * `view`, `proj`, `light` (lightOf), `time` (s), `wet` and `post` (whether this frame wants its post pass), and
 * `end`, which closes the frame. `setup()` again when the phone gives the context back.
 */
export function realistic(R, canvas) {
  const gl = R.gl, two = typeof gl.renderbufferStorageMultisample === 'function';
  let made, sky, depth, S = null, glow, soft, post, square, grain, T = null, look = TIERS[0], light = null, posting = false, F = null, stamp = 0, now = null;
  function setup() {
    made = Object.fromEntries(KINDS.map(k => [k, compile(gl, VS(k), realFs(k))]));
    sky = compile(gl, SKY_VS, SKY_FS); depth = compile(gl, DEPTH_VS, DEPTH_FS); S = null;
    glow = compile(gl, POST_VS, GLOW_FS); soft = compile(gl, POST_VS, SOFT_FS); post = compile(gl, POST_VS, POST_FS);
    square = gl.createBuffer(); T = null; now = null;
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    grain = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, DOTS, DOTS, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, dots());
    // (smaller copies for what is far: its dots average out instead of sparkling)
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
  }
  setup();

  function drop() {
    if (!T) return;
    gl.deleteFramebuffer(T.f); gl.deleteRenderbuffer(T.c); gl.deleteRenderbuffer(T.d);
    for (const t of [T.full, ...T.near, ...T.wide]) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); }
    T = null;
  }
  /** The picture off the screen (its edges smoothed, 4 samples), and what glows at a sixth and a sixteenth of its size. */
  function targets() {
    const w = canvas.width, h = canvas.height;
    if (T && T.w === w && T.h === h) return T;
    drop();
    gl.activeTexture(gl.TEXTURE0);
    const tex = n => {
      const t = gl.createTexture(), f = gl.createFramebuffer(), W = Math.max(1, w / n | 0), H = Math.max(1, h / n | 0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w: W, h: H };
    };
    const f = gl.createFramebuffer(), store = (format, at) => {
      const b = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b);
      return b;
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const c = store(gl.RGBA8, gl.COLOR_ATTACHMENT0), d = store(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    return T = { w, h, f, c, d, full: tex(1), near: [tex(6), tex(6)], wide: [tex(16), tex(16)] };
  }
  /** The two pictures of the shadows (WebGL 2: only its depth is kept), made once. */
  function shades() {
    const one = size => {
      const t = gl.createTexture(), f = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return { t, f, size, m: null };
    };
    return S = { world: one(SHADE.size), car: one(SHADE.carSize), key: null, at: null, dir: null };
  }
  /** Points the vertex attribute of a full-screen program at the square and draws it. */
  function fill(p) {
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.enableVertexAttribArray(p.a.aPos);
    gl.vertexAttribPointer(p.a.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    now = null;
  }
  function pass(p, into, texs, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, into ? into.f : null);
    gl.viewport(0, 0, into ? into.w : canvas.width, into ? into.h : canvas.height);
    gl.useProgram(p.p);
    Object.entries(texs).forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(p.u[k], i); });
    set?.(p.u);
    fill(p);
  }
  /** What every program of a frame shares, the sky's too. */
  function share(u) {
    gl.uniform3fv(u.uFogColour, F.fogColour); gl.uniform3fv(u.uSkyTop, F.skyTop); gl.uniform3fv(u.uSunDir, F.dir); gl.uniform3fv(u.uSunCol, light.sun);
    gl.uniform1f(u.uTime, F.time); gl.uniform1i(u.uDots, 0);
  }
  /** This frame's light, view and shadows, for a program of the world's (people.js has its own). */
  function tell(u) {
    share(u);
    gl.uniformMatrix4fv(u.uVP, false, F.vp);
    gl.uniform3fv(u.uEye, F.eye); gl.uniform3fv(u.uSun, F.sun);
    gl.uniform3fv(u.uSky, F.ambient[0]); gl.uniform3fv(u.uGround, F.ambient[1]);
    gl.uniform2fv(u.uFog, F.fog);
    gl.uniform1f(u.uWind, F.still ? 0 : look.wind); gl.uniform1f(u.uClock, F.time); gl.uniform3fv(u.uPass, F.pass);
    const on = !!S?.world.m && look.shadows > 0;
    gl.uniform1f(u.uShadows, on ? 1 : 0); gl.uniform1i(u.uShadeT, 1); gl.uniform1i(u.uCarT, 2);
    if (on) { gl.uniformMatrix4fv(u.uShadeM, false, S.world.m); gl.uniformMatrix4fv(u.uCarM, false, S.car.m); gl.uniform3fv(u.uShadeTo, S.dir); }
    gl.uniform1f(u.uWet, F.wet); gl.uniform1f(u.uClear, Math.max(0, 1 - F.hide * 2));
    gl.uniform1f(u.uShade, light.clouds ? look.shade * (1 - F.hide) : 0);
  }
  /** The program of a material, told of this frame the first time the frame uses it. */
  function use(kind) {
    const p = made[kind];
    if (now !== p) {
      gl.useProgram(p.p);
      if (!now) for (const k of ['aPos', 'aNor', 'aCol']) gl.enableVertexAttribArray(p.a[k]);
      now = p;
    }
    if (p.stamp !== stamp) { p.stamp = stamp; tell(p.u); }
    return p.u;
  }

  const WHITE = [1, 1, 1, 1], STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  // The world is drawn first, near to far, then the mountains and the sky only where nothing hides them: each its
  // own slice of the depth
  const NEAR = 0.98, FAR = 0.99;
  return Object.assign(Object.create(R), {
    setup, tell,
    /** Another program drew: the next draw sets its own again. */
    forget() { now = null; },
    /**
     * Draws the shadows, before `begin`: `world(draw, middle, reach, view)` what stands round `at`, again only once `at` has
     * moved SHADE.step m (or the track or the sun changed), and `mine(draw)` the car, every frame.
     */
    shadows({ key, at, car, sun, world: around, mine }) {
      if (!two) return;
      const s = S || shades(), dir = shadeFrom(sun);
      gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.depthRange(0, 1);
      const draw = (b, m = null) => {
        if (!b?.count) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.vertexAttribPointer(depth.a.aPos, 3, gl.FLOAT, false, 28, 0);
        gl.uniformMatrix4fv(depth.u.uM, false, m || STILL);
        gl.drawArrays(gl.TRIANGLES, 0, b.count);
      };
      const shoot = (p, m, fn) => {
        p.m = m;
        gl.useProgram(depth.p);
        for (let i = 0; i < 16; i++) gl.disableVertexAttribArray(i);
        gl.enableVertexAttribArray(depth.a.aPos);
        gl.bindFramebuffer(gl.FRAMEBUFFER, p.f); gl.viewport(0, 0, p.size, p.size); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(depth.u.uVP, false, m);
        fn(draw, m);
      };
      const same = s.key === key && s.dir && s.dir.every((v, i) => v === dir[i]) && Math.hypot(at[0] - s.at[0], at[1] - s.at[1]) < SHADE.step;
      s.dir = dir;
      if (!same) { s.key = key; s.at = at; shoot(s.world, shadeView(at, dir, SHADE.reach, SHADE.depth, SHADE.size), (d, m) => around(d, at, SHADE.reach * 1.25, m)); }
      shoot(s.car, shadeView(car, dir, SHADE.car, 12, SHADE.carSize), mine);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.BLEND);
      now = null;
    },
    /** Whether the shadows' picture reaches a circle of the world. */
    shadowed: (x, y, r) => !!S?.at && Math.hypot(x - S.at[0], y - S.at[1]) < SHADE.reach * 0.9 + r,
    /** Whether this frame goes through the post pass. */
    posting: () => posting,
    begin({ vp, eye, sun, fog, fogColour, skyTop, ambient, look: want, view, proj, light: L, time, wet = 0, hide = 0, pass: by = [0, 0, 0], still = false, post: wanted = false }) {
      look = want; light = L; stamp++; now = null;
      const l = Math.hypot(...sun) || 1;
      F = { vp, eye, sun, fog, fogColour, skyTop, ambient, view, proj, time, wet, hide, pass: by, still, dir: sun.map(v => v / l) };
      // (made before the first turbo asks for them: making them then would be a stutter of its own)
      const off = two && look.bloom > 0 ? targets() : null;
      posting = !!off && wanted;
      gl.bindFramebuffer(gl.FRAMEBUFFER, posting ? off.f : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...fogColour, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S?.world.t || grain);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, S?.car.t || grain);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grain);
      gl.depthRange(0, NEAR);
    },
    /** What stands behind the world: `solid()` draws the mountains, then the sky, then `soft()` what is seen through (stars, plume). */
    behind(solid, through) {
      gl.depthRange(NEAR, FAR);
      solid();
      gl.depthRange(0, 1);
      gl.useProgram(sky.p); gl.depthMask(false); gl.disable(gl.BLEND);
      const u = sky.u, { view, proj } = F;
      share(u);
      gl.uniform3f(u.uR, view[0], view[4], view[8]); gl.uniform3f(u.uU, view[1], view[5], view[9]); gl.uniform3f(u.uF, -view[2], -view[6], -view[10]);
      gl.uniform4f(u.uLens, proj[0], proj[5], proj[8], proj[9]);
      gl.uniform1f(u.uDisc, 1 - F.hide);
      gl.uniform1f(u.uClouds, light.clouds ? look.clouds : 0);
      gl.uniform3fv(u.uCloudLit, light.clouds?.[0] || F.fogColour); gl.uniform3fv(u.uCloudDark, light.clouds?.[1] || F.fogColour);
      fill(sky);
      gl.enable(gl.BLEND);
      gl.disableVertexAttribArray(sky.a.aPos);
      gl.depthMask(true);
      gl.depthRange(NEAR, FAR);
      through();
      gl.depthRange(0, NEAR);
    },
    /**
     * As gl3d.js `draw`, and: `glow` (it gives light: the bloom spreads it), `add` (added to what is behind it, as
     * a flame), `water`, `car` (how much lacquer), `smoke` (with `floor`, the ground's height under it) and `fan` (a person's
     * head and arms, fanMoves, with how tall they are).
     */
    draw(b, { m = null, tint = WHITE, lit = 1, shine = 0, grain: grainy = 0, depth = true, colour = true, fog = 1, glow: glows = false, add = false, water = 0, car = 0, smoke = 0, floor = 0, fan = null, tall = 1 } = {}) {
      if (!b || !b.count) return;
      const u = use(fan ? 'person' : grainy ? (look.paint ? 'ground' : 'earth') : water ? 'water' : car && look.paint ? 'car' : smoke ? 'smoke' : 'plain'), a = now.a;
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(a.aNor, 3, gl.FLOAT, false, 28, 12);
      gl.vertexAttribPointer(a.aCol, 4, gl.UNSIGNED_BYTE, true, 28, 24);
      gl.uniformMatrix4fv(u.uM, false, m || STILL);
      gl.uniform4fv(u.uTint, tint.length === 4 ? tint : [...tint, 1]);
      gl.uniform1f(u.uLit, lit); gl.uniform1f(u.uShine, shine); gl.uniform1f(u.uFogK, fog);
      gl.uniform1f(u.uCar, car); gl.uniform1f(u.uFloor, floor);
      if (fan) { gl.uniform4fv(u.uFan, fan); gl.uniform1f(u.uTall, tall); }
      // The picture's alpha keeps how much each pixel glows: what gives light writes it, what is drawn over it hides it
      gl.blendFuncSeparate(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, glows ? gl.ONE : gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      if (!depth) gl.depthMask(false);
      if (!colour) gl.colorMask(false, false, false, false);
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
      if (!depth) gl.depthMask(true);
      if (!colour) gl.colorMask(true, true, true, true);
    },
    /** Closes the frame: `at` where the road goes and `car` where the car is (0 to 1 across and up the picture), `rush` how hard the turbo pushes, 0 to 1. */
    end({ at, car, rush = 0 }) {
      if (!posting) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.full.f);
      gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      // (a phone keeps the picture in small tiles: told that nobody reads these again, it does not write them out)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      const blur = ([a, b]) => {
        pass(soft, b, { uT: a }, u => gl.uniform2f(u.uD, 1 / a.w, 0));
        pass(soft, a, { uT: b }, u => gl.uniform2f(u.uD, 0, 1 / a.h));
      };
      pass(glow, T.near[0], { uT: T.full }); blur(T.near);
      pass(soft, T.wide[0], { uT: T.near[0] }, u => gl.uniform2f(u.uD, 1 / T.wide[0].w, 0)); blur(T.wide);
      pass(post, null, { uT: T.full, uNear: T.near[0], uWide: T.wide[0] }, u => {
        gl.uniform1f(u.uBloom, look.bloom); gl.uniform1f(u.uBlur, look.blur * rush);
        gl.uniform2fv(u.uAt, at); gl.uniform2fv(u.uCarAt, car); gl.uniform1f(u.uAspect, T.w / T.h);
      });
      gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    },
    dispose() { drop(); if (S) for (const p of [S.world, S.car]) { gl.deleteFramebuffer(p.f); gl.deleteTexture(p.t); } R.dispose(); },
  });
}
