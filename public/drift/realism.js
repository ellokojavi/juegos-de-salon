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
 *   blur    the edges of the picture run while the turbo lasts; the car and the road ahead stay sharp
 *
 * `bloom` and `blur` need the whole picture drawn again (a post pass, WebGL 2), so they run only when they show:
 * by a dark hour, or while a turbo burns. A phone that cannot keep up steps down by itself (`pacer`).
 */
import { compile, NOISE } from './gl3d.js';

/** What each level of quality draws: 2 everything, 1 without the post pass, 0 only the air and the water. */
export const TIERS = Object.freeze([
  Object.freeze({ air: 1, water: 1, paint: 0, clouds: 0, shade: 0, smoke: 0, bloom: 0, blur: 0 }),
  Object.freeze({ air: 1, water: 1, paint: 1, clouds: 1, shade: 0.5, smoke: 1, bloom: 0, blur: 0 }),
  Object.freeze({ air: 1, water: 1, paint: 1, clouds: 1, shade: 0.5, smoke: 1, bloom: 1, blur: 0.15 }),
]);

/** A frame slower than SLOW ms on average over WINDOW frames steps the quality down; the first SETTLE frames of a level do not count. */
export const PACE = Object.freeze({ slow: 24, window: 90, settle: 45, hole: 250 });
/**
 * The level of quality, by how long the frames take: `frame(ms)` → the level now. It only goes down, one level
 * at a time, and stays there while the page is open: a picture that comes and goes would be worse than a plain one.
 * A hole (the page hidden, a pause) is not a slow frame.
 */
export function pacer(top = TIERS.length - 1, fixed = false) {
  let tier = top, n = 0, sum = 0;
  return {
    get tier() { return tier; },
    frame(ms) {
      if (fixed || !tier || !(ms > 0) || ms > PACE.hole) return tier;
      n++;
      if (n <= PACE.settle) return tier;
      sum += ms;
      if (n < PACE.settle + PACE.window) return tier;
      const slow = sum / PACE.window > PACE.slow;
      n = slow ? 0 : PACE.settle; sum = 0;
      return slow ? --tier : tier;
    },
  };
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
const PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const SKY = `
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
const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aCol;
uniform mat4 uVP; uniform mat4 uM; uniform vec3 uEye; uniform vec4 uTint;
uniform vec2 uFog; uniform float uFogK;
varying vec4 vCol; varying float vFog; varying vec3 vNor; varying vec3 vW;
void main() {
  vec4 w = uM * vec4(aPos, 1.0);
  vNor = normalize((uM * vec4(aNor, 0.0)).xyz);
  vW = w.xyz;
  vCol = vec4(aCol.rgb * uTint.rgb, aCol.a * uTint.a);
  vFog = clamp((distance(w.xyz, uEye) - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0) * uFogK;
  gl_Position = uVP * w;
}`;
/** The asphalt says so with its alpha (a byte of 250: nothing else in the world is that see-through). */
export const ROAD_MARK = 0.98;
export const REAL_FS = `${PRECISION}
uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uSky; uniform vec3 uGround;
uniform float uLit; uniform float uShine; uniform float uGrain;
uniform float uPaint; uniform float uWater; uniform float uCar; uniform float uSmoke; uniform float uShade; uniform float uWet; uniform float uFloor; uniform float uClear;
varying vec4 vCol; varying float vFog; varying vec3 vNor; varying vec3 vW;
${NOISE}${SKY}
void main() {
  vec3 n = normalize(vNor), col = vCol.rgb, V = normalize(uEye - vW);
  float alpha = vCol.a, road = 0.0, rough = 1.0, shade = 1.0, far = distance(uEye, vW);
  if (uGrain > 0.0) {
    if (abs(alpha - ${ROAD_MARK}) < 0.008) { road = uPaint; alpha = 1.0; }
    vec2 q = vW.xy;
    float g = noise(q * 7.3) * 0.35 + noise(q * 2.1) * 0.35 + noise(q * 0.45) * 0.3;
    col *= 1.0 + (g - 0.5) * 0.42 * uGrain * (0.4 + 0.6 * abs(n.z)) * (1.0 - vFog);
    if (uShade > 0.0) shade = 1.0 - uShade * smoothstep(0.47, 0.63, fbm3(q * 0.011 + vec2(uTime * 0.03, 0.0))) * (1.0 - vFog);
  }
  // Asphalt: stones that tilt the light, patches smoother than others, a fine crack here and there
  if (road > 0.0) {
    vec2 q = vW.xy; float near = 1.0 - smoothstep(10.0, 45.0, far);
    if (near > 0.0) {
      float st = noise(q * 19.0);
      col *= 1.0 + (st - 0.5) * 0.5 * near;
      col *= mix(1.0, mix(0.8, 1.0, smoothstep(0.0, 0.02, abs(noise(q * 0.7) - 0.5))), near);
      n = normalize(n + vec3(noise(q * 19.0 + 3.7) - 0.5, st - 0.5, 0.0) * 0.2 * near);
    }
    col *= 0.88 + 0.24 * noise(q * 0.22);
    rough = 0.35 + 0.65 * noise(q * 0.35 + 40.0);
  }
  vec3 amb = mix(uGround, uSky, n.z * 0.5 + 0.5);
  float sun = max(dot(n, uSun), 0.0) * shade;
  vec3 lit = col * (amb + vec3(0.62) * sun);
  float lacquer = uCar * uPaint;
  if (uShine > 0.0 && lacquer <= 0.0 && uWater <= 0.0) {
    float spec = pow(max(dot(n, normalize(uSun + V)), 0.0), 48.0), rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    lit += vec3(spec * 0.9 + rim * 0.18) * uShine;
  }
  if (road > 0.0) {
    // The low sun and the sky on the road, seen along it; far more of both when it is wet
    vec3 r = reflect(-V, n); r.z = abs(r.z);
    float fr = pow(1.0 - max(V.z, 0.0), 4.0), gl = pow(max(dot(n, normalize(uSunDir + V)), 0.0), 26.0);
    lit += (uSunCol * gl * 0.8 * shade + skyOf(r) * fr * (0.2 + uWet * 0.8)) * rough * road;
  }
  if (lacquer > 0.0) {
    // The lacquer: the sky in the paint, more at its edges, and the ground under the horizon
    vec3 r = reflect(-V, n);
    float fr = 0.09 + 0.75 * pow(1.0 - max(dot(n, V), 0.0), 3.0);
    vec3 env = mix(uGround * 0.7, skyOf(r) * 1.15, smoothstep(-0.08, 0.08, r.z));
    lit = lit * (1.0 - fr * lacquer * 0.5) + env * fr * lacquer + uSunCol * pow(max(dot(n, normalize(uSunDir + V)), 0.0), 90.0) * 1.4 * lacquer;
  }
  if (uWater > 0.0) {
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
  }
  vec3 c = mix(col, lit, uLit);
  if (uSmoke > 0.0) {
    float bil = fbm3(vW.xy * 0.75 + vec2(vW.z * 1.3, vW.z * 0.9 - uTime * 0.8));
    alpha *= smoothstep(0.0, 0.9, vW.z - uFloor) * (0.35 + 0.65 * smoothstep(0.25, 0.62, bil)) * 1.15;
    c = col * mix(vec3(1.0), max(mix(uSky * 1.05, uSunCol, smoothstep(0.35, 0.75, bil) * 0.75), vec3(0.4)) * 1.12, 0.85);
  }
  // The air: the fog in the colour of the sky behind it, thicker towards the sun
  float f = 0.0; vec3 air = uFogColour;
  if (vFog > 0.0) {
    float s = max(dot(normalize(-V.xy), normalize(uSunDir.xy)), 0.0);
    air = skyOf(normalize(vec3(-V.xy, max(-V.z, 0.02))));
    // (a haze over the distance in clear weather only: in mist or rain the road is seen as far as it always was)
    f = max((1.0 - exp(-vFog * (0.7 + 0.8 * s))) * uClear, vFog * vFog);
  }
  c *= mix(vec3(1.0), vec3(1.0) + (uSunCol - 0.6) * 0.22, uLit);
  gl_FragColor = vec4(mix(c, air, f), alpha);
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
const SOFT_FS = `precision mediump float; uniform sampler2D uT; uniform vec2 uD; varying vec2 vT;
void main() {
  vec3 c = texture2D(uT, vT).rgb; float w = 1.0;
  for (int i = 1; i < 8; i++) { float x = float(i), k = exp(-x * x / 22.0); c += (texture2D(uT, vT + uD * x).rgb + texture2D(uT, vT - uD * x).rgb) * k; w += 2.0 * k; }
  gl_FragColor = vec4(c / w, 1.0);
}`;
const POST_FS = `${PRECISION}
uniform sampler2D uT; uniform sampler2D uNear; uniform sampler2D uWide; uniform float uBloom; uniform float uBlur; uniform vec2 uAt; uniform vec2 uCarAt; uniform float uAspect; varying vec2 vT;
void main() {
  vec2 v = vT - uAt; vec3 c = texture2D(uT, vT).rgb;
  float k = uBlur * smoothstep(0.16, 0.62, length(v * vec2(min(uAspect, 1.6) / 1.6 * 1.25, 1.0))) * smoothstep(0.13, 0.27, length((vT - uCarAt) * vec2(uAspect, 1.0)));
  if (k > 0.001) {
    float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
    for (int i = 0; i < 9; i++) c += texture2D(uT, vT - v * k * (float(i) + j) / 9.0).rgb;
    c /= 10.0;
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
  let world, sky, glow, soft, post, square, T = null, look = TIERS[0], light = null, posting = false;
  function setup() {
    world = compile(gl, VS, REAL_FS); sky = compile(gl, SKY_VS, SKY_FS);
    glow = compile(gl, POST_VS, GLOW_FS); soft = compile(gl, POST_VS, SOFT_FS); post = compile(gl, POST_VS, POST_FS);
    square = gl.createBuffer(); T = null;
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  }
  setup();

  function drop() {
    if (!T) return;
    gl.deleteFramebuffer(T.f); gl.deleteRenderbuffer(T.c); gl.deleteRenderbuffer(T.d);
    for (const t of [T.full, ...T.near, ...T.wide]) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); }
    T = null;
  }
  /** The picture off the screen (its edges smoothed, 4 samples), and what glows at a quarter and a tenth of its size. */
  function targets() {
    const w = canvas.width, h = canvas.height;
    if (T && T.w === w && T.h === h) return T;
    drop();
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
    return T = { w, h, f, c, d, full: tex(1), near: [tex(4), tex(4)], wide: [tex(10), tex(10)] };
  }
  /** Points the vertex attribute of a full-screen program at the square and draws it. */
  function fill(p) {
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.enableVertexAttribArray(p.a.aPos);
    gl.vertexAttribPointer(p.a.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function pass(p, into, texs, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, into ? into.f : null);
    gl.viewport(0, 0, into ? into.w : canvas.width, into ? into.h : canvas.height);
    gl.useProgram(p.p);
    Object.entries(texs).forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(p.u[k], i); });
    set?.(p.u);
    fill(p);
  }

  const WHITE = [1, 1, 1, 1], STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return Object.assign(Object.create(R), {
    setup,
    /** Whether this frame goes through the post pass. */
    posting: () => posting,
    begin({ vp, eye, sun, fog, fogColour, skyTop, ambient, look: want, view, proj, light: L, time, wet = 0, hide = 0, post: wanted = false }) {
      look = want; light = L;
      posting = two && wanted && (look.bloom > 0 || look.blur > 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, posting ? targets().f : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...fogColour, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const l = Math.hypot(...sun) || 1, dir = sun.map(v => v / l);
      const share = u => { gl.uniform3fv(u.uFogColour, fogColour); gl.uniform3fv(u.uSkyTop, skyTop); gl.uniform3fv(u.uSunDir, dir); gl.uniform3fv(u.uSunCol, light.sun); gl.uniform1f(u.uTime, time); };
      gl.useProgram(sky.p); gl.depthMask(false); gl.disable(gl.BLEND);
      share(sky.u);
      gl.uniform3f(sky.u.uR, view[0], view[4], view[8]); gl.uniform3f(sky.u.uU, view[1], view[5], view[9]); gl.uniform3f(sky.u.uF, -view[2], -view[6], -view[10]);
      gl.uniform4f(sky.u.uLens, proj[0], proj[5], proj[8], proj[9]);
      gl.uniform1f(sky.u.uDisc, 1 - hide);
      gl.uniform1f(sky.u.uClouds, light.clouds ? look.clouds : 0);
      gl.uniform3fv(sky.u.uCloudLit, light.clouds?.[0] || fogColour); gl.uniform3fv(sky.u.uCloudDark, light.clouds?.[1] || fogColour);
      fill(sky);
      gl.depthMask(true); gl.enable(gl.BLEND);
      gl.disableVertexAttribArray(sky.a.aPos);
      gl.useProgram(world.p);
      share(world.u);
      gl.uniformMatrix4fv(world.u.uVP, false, vp);
      gl.uniform3fv(world.u.uEye, eye); gl.uniform3fv(world.u.uSun, sun);
      gl.uniform3fv(world.u.uSky, ambient[0]); gl.uniform3fv(world.u.uGround, ambient[1]);
      gl.uniform2fv(world.u.uFog, fog);
      gl.uniform1f(world.u.uPaint, look.paint); gl.uniform1f(world.u.uWet, wet); gl.uniform1f(world.u.uClear, Math.max(0, 1 - hide * 2));
      gl.uniform1f(world.u.uShade, light.clouds ? look.shade * (1 - hide) : 0);
      for (const k of ['aPos', 'aNor', 'aCol']) gl.enableVertexAttribArray(world.a[k]);
    },
    /**
     * As gl3d.js `draw`, and: `glow` (it gives light: the bloom spreads it), `add` (added to what is behind it, as
     * a flame), `water`, `car` (how much lacquer) and `smoke` (with `floor`, the ground's height under it).
     */
    draw(b, { m = null, tint = WHITE, lit = 1, shine = 0, grain = 0, depth = true, colour = true, fog = 1, glow: glows = false, add = false, water = 0, car = 0, smoke = 0, floor = 0 } = {}) {
      if (!b || !b.count) return;
      const u = world.u;
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      gl.vertexAttribPointer(world.a.aPos, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(world.a.aNor, 3, gl.FLOAT, false, 28, 12);
      gl.vertexAttribPointer(world.a.aCol, 4, gl.UNSIGNED_BYTE, true, 28, 24);
      gl.uniformMatrix4fv(u.uM, false, m || STILL);
      gl.uniform4fv(u.uTint, tint.length === 4 ? tint : [...tint, 1]);
      gl.uniform1f(u.uLit, lit); gl.uniform1f(u.uShine, shine); gl.uniform1f(u.uGrain, grain); gl.uniform1f(u.uFogK, fog);
      gl.uniform1f(u.uWater, water); gl.uniform1f(u.uCar, car); gl.uniform1f(u.uSmoke, smoke); gl.uniform1f(u.uFloor, floor);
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
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      for (const [a, b] of [T.near, T.wide]) {
        pass(glow, a, { uT: T.full });
        pass(soft, b, { uT: a }, u => gl.uniform2f(u.uD, 1 / a.w, 0));
        pass(soft, a, { uT: b }, u => gl.uniform2f(u.uD, 0, 1 / a.h));
      }
      pass(post, null, { uT: T.full, uNear: T.near[0], uWide: T.wide[0] }, u => {
        gl.uniform1f(u.uBloom, look.bloom); gl.uniform1f(u.uBlur, look.blur * rush);
        gl.uniform2fv(u.uAt, at); gl.uniform2fv(u.uCarAt, car); gl.uniform1f(u.uAspect, T.w / T.h);
      });
      gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    },
    dispose() { drop(); R.dispose(); },
  });
}
