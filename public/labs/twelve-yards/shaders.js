/**
 * Twelve Yards: the shaders (WebGL 2), one for each material. Everything is drawn, not imitated: flat colours in two tones with a clean edge between them, one sun, a line of ink round
 * whatever matters, and a painted sky. There is no light above white, no photograph and nothing a phone's chip may answer with what is not a number.
 */
const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
/** The same shader, plainer: no shadows, for a phone that does not take the full one. */
export const plain = src => src.replace('#version 300 es\n', '#version 300 es\n#define PLAIN\n');
/** What every material shares: the sun and what it does not reach, the far away going pale, and some dots to break a flat colour with. */
const SUN = `
uniform vec3 uEye, uSun, uHaze; uniform mat4 uS0; uniform float uShade, uTime; uniform sampler2D uDots;
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uDots, (i + f + 0.5) / 256.0).r; }
#ifdef PLAIN
float sunlit(vec3 w, vec3 n) { return 1.0; }
#else
uniform highp sampler2DShadow uD0;
float sunlit(vec3 w, vec3 n) {
  if (uShade < 0.5) return 1.0;
  vec3 q = (uS0 * vec4(w + n * 0.02 + uSun * 0.012, 1.0)).xyz * 0.5 + 0.5; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float o = 1.0 / 1024.0, z = q.z - 0.0008; return (texture(uD0, vec3(q.xy, z)) * 2.0 + texture(uD0, vec3(q.xy + vec2(o, o), z)) + texture(uD0, vec3(q.xy + vec2(-o, o), z)) + texture(uD0, vec3(q.xy + vec2(o, -o), z)) + texture(uD0, vec3(q.xy - vec2(o, o), z))) / 6.0;
}
#endif
// How much of a surface is in the light: all or nothing, with an edge as thin as a pen's
float lit(vec3 w, vec3 n, float at) { float d = dot(n, uSun), e = 0.025; return smoothstep(at - e, at + e, d) * smoothstep(0.38, 0.62, sunlit(w, n)); }
vec3 pale(vec3 c, vec3 w) { float d = distance(w, uEye); return mix(c, uHaze, clamp((d - 26.0) * 0.0062, 0.0, 0.62)); }
`;
/** Bones to a place: each point between four of them (the mesh's own numbers: 1/14000 m). */
const SKIN = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec2 aUv; layout(location = 3) in vec4 aBones; layout(location = 4) in vec4 aHow; layout(location = 5) in float aPart;
uniform mat4 uB[31]; uniform mat4 uVP;
`;
const BENT = `mat4 m = uB[int(aBones.x + 0.5)] * aHow.x + uB[int(aBones.y + 0.5)] * aHow.y + uB[int(aBones.z + 0.5)] * aHow.z + uB[int(aBones.w + 0.5)] * aHow.w; vec3 rest = aPos / 14000.0; vec3 w = (m * vec4(rest, 1.0)).xyz;`;
/** The colours of somebody, by what part of them it is: 0 skin, 1 shirt, 2 shorts, 3 socks, 4 boots, 6 gloves, 8 arms, 9 hands, 10 face, 11 ears, 20 on hair. */
const WEAR = `uniform vec3 uShirt, uTrim, uShorts, uSock, uBoot, uHair, uGlove, uSkin; uniform float uKeeper;
bool bare(float part) { return part < 0.5 || (part > 7.5 && part < 8.5 && uKeeper < 0.5) || (part > 8.5 && part < 12.5); }`;

export const PLAYER = [`${HEAD}${SKIN}
out vec3 vW, vN, vR; out vec2 vU; out float vBack; flat out float vPart;
void main() { ${BENT} vW = w; vN = mat3(m) * aNor; vR = rest; vU = aUv; vPart = aPart; vBack = dot(normalize(aNor), normalize(vec3(0.15, sign(aPos.y) * 0.75, 0.62))); gl_Position = uVP * vec4(w, 1.0); }`,
`${HEAD}${SUN}${WEAR}
in vec3 vW, vN, vR; in vec2 vU; in float vBack; flat in float vPart; out vec4 o;
uniform sampler2D uBack, uFaces; uniform vec2 uFace; uniform float uWarm;
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vW), p = vR, c, dark; float at = 0.12, glint = 0.0; if (!gl_FrontFacing) n = -n;
  const vec3 CLOTH = vec3(0.64, 0.58, 0.84);
  if (bare(vPart)) { c = uSkin; dark = uSkin * vec3(0.8, 0.6, 0.62); at = vPart > 9.5 && vPart < 10.5 ? -0.02 : 0.16; }
  else if (vPart < 1.5) {
    c = uShirt; float arm = step(0.215, abs(p.y)), side = step(abs(p.x + 0.01), 0.014) * step(0.1, abs(p.y)) * step(p.z, 1.38) * (1.0 - arm), cuff = arm * step(0.158, length(vec2(abs(p.y) - 0.206, p.z - 1.49))), neck = step(1.47, p.z) * step(length(vec2(p.x - 0.012, p.y * 0.92)), 0.084);
    c = mix(c, uTrim, max(max(side, cuff), neck));
    vec2 u = p.x < -0.01 ? vec2(0.5 - p.y / 0.3, 1.0 - (p.z - 1.13) / 0.36) : vec2(0.5 + (p.y - 0.085) / 0.11, 1.0 - (p.z - 1.36) / 0.13), t = texture(uBack, u, -0.5).rg;
    if (u.x > 0.02 && u.x < 0.98 && u.y > 0.02 && u.y < 0.98) { c = mix(c, vec3(0.1, 0.06, 0.16), t.g); c = mix(c, vec3(1.0), t.r); }
    dark = c * CLOTH;
  } else if (vPart < 2.5) { c = mix(uShorts, uTrim, step(abs(p.x + 0.005), 0.012) * step(0.11, abs(p.y))); dark = c * CLOTH; }
  else if (vPart < 3.5) { c = mix(uSock, uTrim, step(abs(p.z - 0.475), 0.014)); dark = c * CLOTH; }
  else if (vPart < 4.5) { bool sock = vU.x > 0.76 && vU.y > 0.84, sole = vU.y < 0.29 && vU.x > 0.24, laces = abs(vU.x - 0.5) < 0.1 && vU.y > 0.49 && vU.y < 0.74; c = sock ? uSock : sole ? vec3(0.16, 0.13, 0.22) : laces ? vec3(1.0) : uBoot; dark = c * CLOTH; glint = sock || sole ? 0.0 : 0.965; }
  else if (vPart < 6.5) { c = mix(vec3(0.98), uGlove, step(0.07, vBack)); dark = c * CLOTH; }
  else if (vPart < 8.5) { c = uTrim; dark = c * CLOTH + 0.03; }
  else {
    // Hair: its own colour, darker where the sun does not get, lighter at the tips, and the band of light that every drawn head has
    float along = vU.x; c = mix(uHair, uHair * 1.25 + 0.05, smoothstep(0.55, 1.0, along)); dark = uHair * vec3(0.55, 0.5, 0.72); at = 0.05;
    float up = n.z - 0.42 * dot(n, v); glint = 0.0; if (abs(up - 0.34) < 0.075 + 0.05 * sin(vW.x * 90.0 + vW.y * 110.0)) c = mix(c, uHair * 1.5 + 0.2, 0.75);
  }
  float k = lit(vW, n, at); vec3 s = mix(dark, c, k);
  if (glint > 0.0) s = mix(s, vec3(1.0), 0.85 * k * step(glint, dot(n, normalize(uSun + v))));
  if (vPart > 9.5 && vPart < 10.5 && vU.y < 0.999 && vU.x > 0.01 && vU.x < 0.99) { vec4 f = texture(uFaces, vec2((uFace.x + vU.x) / 6.0, (uFace.y + vU.y) / 4.0)); s = mix(s, f.rgb * mix(0.84, 1.0, k), f.a); }
  // A rim of sky on the side away from the sun: what parts a drawn body from a dark ground
  float rim = step(0.66, 1.0 - max(dot(n, v), 0.0)) * step(0.1, -dot(n, uSun)); s = mix(s, s * 1.1 + vec3(0.1, 0.12, 0.2), rim * 0.7);
  s = mix(s, s * vec3(1.08, 0.98, 0.86), uWarm);
  o = vec4(pale(s, vW), 1.0);
}`];
/** The line round him: his own shape, a little bigger, seen from inside, in ink. As thick on the screen as a pen's stroke at that distance. */
export const INK = [`${HEAD}${SKIN}${WEAR} uniform vec2 uPen; uniform vec3 uEye, uHaze; out vec3 vC;
void main() { ${BENT} vec3 n = normalize(mat3(m) * aNor); vec4 c = uVP * vec4(w, 1.0), d = uVP * vec4(w + n * 0.01, 1.0); vec2 s = d.xy / d.w - c.xy / c.w; float l = length(s * vec2(uPen.x / uPen.y, 1.0)); s = l > 0.00001 ? s / l : vec2(0.0);
  float far = c.w, thick = clamp(13.0 / far, 0.55, 3.4) * (aPart > 19.5 ? 1.0 - 0.95 * smoothstep(0.35, 1.0, aUv.x) : 1.0) * 2.0 / uPen.y; c.xy += s * thick * c.w; c.z += 0.0006 * c.w; gl_Position = c;
  vec3 ink = vec3(0.1, 0.06, 0.15); vC = bare(aPart) ? mix(ink, uSkin * vec3(0.5, 0.25, 0.25), 0.45) : ink; vC = mix(vC, uHaze, clamp((far - 30.0) * 0.006, 0.0, 0.5)); }`, `${HEAD}in vec3 vC; out vec4 o; void main() { o = vec4(vC, 1.0); }`];
export const PLAYER_SHADE = [`${HEAD}${SKIN}void main() { ${BENT} gl_Position = uVP * vec4(w, 1.0); }`, `${HEAD}out vec4 o; void main() { o = vec4(1.0); }`];

const FLAT_VS = `${HEAD}
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec4 aCol; uniform mat4 uVP, uM; out vec3 vW, vN, vP; out vec4 vC;
void main() { vec4 w = uM * vec4(aPos, 1.0); vW = w.xyz; vP = aPos; vN = mat3(uM) * aNor; vC = aCol; gl_Position = uVP * w; }`;
export const SOLID = [FLAT_VS, `${HEAD}${SUN}
in vec3 vW, vN, vP; in vec4 vC; out vec4 o;
void main() { vec3 n = normalize(vN); o = vec4(pale(mix(vC.rgb * vec3(0.62, 0.6, 0.82), vC.rgb, lit(vW, n, 0.08)), vW), 1.0); }`];
/** The line round a solid thing: the goal's wood and the ball. */
export const SOLID_INK = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; uniform mat4 uVP, uM; uniform vec2 uPen;
void main() { vec3 w = (uM * vec4(aPos, 1.0)).xyz, n = normalize(mat3(uM) * aNor); vec4 c = uVP * vec4(w, 1.0), d = uVP * vec4(w + n * 0.01, 1.0); vec2 s = d.xy / d.w - c.xy / c.w; float l = length(s * vec2(uPen.x / uPen.y, 1.0)); s = l > 0.00001 ? s / l : vec2(0.0); c.xy += s * clamp(12.0 / c.w, 0.5, 3.2) * 2.0 / uPen.y * c.w; c.z += 0.0004 * c.w; gl_Position = c; }`, `${HEAD}out vec4 o; void main() { o = vec4(0.1, 0.06, 0.15, 1.0); }`];
export const SOLID_SHADE = [`${HEAD}layout(location = 0) in vec3 aPos; uniform mat4 uVP, uM; void main() { gl_Position = uVP * uM * vec4(aPos, 1.0); }`, PLAYER_SHADE[1]];

/** The pitch: two greens in stripes, a few strokes of a brush in each, white lines and flat shadows. */
export const PITCH = [`${HEAD}layout(location = 0) in vec3 aPos; uniform mat4 uVP; out vec3 vW; void main() { vW = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${SUN}
in vec3 vW; out vec4 o; uniform vec4 uFeet[4]; uniform vec2 uGoal;
float line(float d, float w, float a) { return 1.0 - smoothstep(w - a, w + a, abs(d)); }
void main() {
  vec2 q = vW.xy; float far = length(uEye - vW), a = 0.003 + far * 0.0011, mow = smoothstep(-0.02, 0.02, sin(q.y * 1.1424 + 0.35)), w = 0.06;
  vec3 c = mix(vec3(0.31, 0.68, 0.27), vec3(0.42, 0.78, 0.31), mow);
  // (strokes of a brush: long ones across the stripes, and the trodden earth where goalkeepers stand)
  float near = 1.0 - clamp((far - 9.0) / 22.0, 0.0, 1.0), stroke = noise(vec2(q.x * 1.1, q.y * 5.0)) * 0.6 + noise(vec2(q.x * 3.1 + 9.0, q.y * 13.0)) * 0.4; c *= mix(1.0, 0.93 + 0.1 * step(0.52, stroke) + 0.05 * step(0.7, stroke), near);
  vec2 e = (q - vec2(0.0, -0.45)) * vec2(0.55, 1.6), s = (q - vec2(-0.25, -11.35)) * vec2(1.7, 1.2); float worn = max(1.0 - dot(e, e), 0.7 - dot(s, s)) + (stroke - 0.5) * 1.3; c = mix(c, vec3(0.74, 0.66, 0.36), 0.75 * smoothstep(0.42, 0.5, worn));
  float six = uGoal.x + 5.5, box = uGoal.x + 16.5, x = abs(q.x), field = step(q.y, 0.07);
  float L = line(q.y, w, a) * step(x, 34.0); L = max(L, line(q.y + 5.5, w, a) * step(x, six)); L = max(L, line(x - six, w, a) * step(-5.55, q.y) * field); L = max(L, line(q.y + 16.5, w, a) * step(x, box)); L = max(L, line(x - box, w, a) * step(-16.55, q.y) * field);
  float r = length(q - vec2(0.0, -11.0)); L = max(L, 1.0 - smoothstep(0.11, 0.11 + 2.0 * a, r)); L = max(L, line(r - 9.15, w, a) * step(q.y, -16.5)); L = max(L, line(q.y + 52.5, w, a)); L = max(L, line(length(q - vec2(0.0, -52.5)) - 9.15, w, a)); L = max(L, line(x - 34.0, w, a) * step(q.y, 0.0));
  c = mix(c, vec3(1.0), L);
  float foot = 0.0; for (int i = 0; i < 4; i++) { vec2 d = (q - uFeet[i].xy) / max(uFeet[i].z, 0.05); foot = max(foot, step(0.05, uFeet[i].w) * (1.0 - smoothstep(0.5, 0.56, dot(d, d)))); }
  float shade = max(1.0 - smoothstep(0.38, 0.62, sunlit(vW, vec3(0.0, 0.0, 1.0))), foot); c = mix(c, c * vec3(0.5, 0.62, 0.72), shade);
  o = vec4(pale(c, vW), 1.0);
}`];
/** The same pitch for a chip that does not draw the one above well (scene.js, judge): only stripes, and one green. */
export const PITCHES = [PITCH, [PITCH[0], `#version 300 es
precision highp float; in vec3 vW; out vec4 o;
void main() { vec3 c = fract(vW.y * 0.1818) < 0.5 ? vec3(0.31, 0.68, 0.27) : vec3(0.42, 0.78, 0.31); if (abs(vW.y) < 0.06 || abs(vW.y + 5.5) < 0.06 || abs(vW.y + 16.5) < 0.06) c = vec3(1.0); o = vec4(c, 1.0); }`], [PITCH[0], `#version 300 es
precision highp float; out vec4 o; void main() { o = vec4(0.37, 0.73, 0.29, 1.0); }`]];

/** Tufts of grass, a few strokes each, round where the eye is near the ground. */
export const BLADES = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 aAt; uniform mat4 uVP; uniform vec3 uPatch; uniform vec4 uFeet[4]; out vec3 vW; out float vH, vR;
void main() { float a = aAt.z * 6.2832, h = 0.03 + 0.045 * aAt.w; vec2 at = uPatch.xy + aAt.xy * uPatch.z; float bent = 0.0; for (int i = 0; i < 4; i++) { vec2 d = at - uFeet[i].xy; bent = max(bent, step(0.05, uFeet[i].w) * clamp(1.0 - dot(d, d) / (uFeet[i].z * uFeet[i].z * 0.5), 0.0, 1.0)); }
  h *= 1.0 - 0.8 * bent; vec2 lean = vec2(cos(a * 3.0), sin(a * 5.0)) * 0.02; vec3 w = vec3(at + vec2(cos(a), sin(a)) * aPos.x * 0.008 + lean * aPos.z * aPos.z, aPos.z * h); vW = w; vH = aPos.z; vR = aAt.w; gl_Position = uVP * vec4(w, 1.0); }`, `${HEAD}${SUN}
in vec3 vW; in float vH, vR; out vec4 o;
void main() { float mow = step(0.0, sin(vW.y * 1.1424 + 0.35)), r = length(vW.xy - vec2(0.0, -11.0)); if (r < 0.13 || abs(vW.y) < 0.07) discard; vec3 c = mix(vec3(0.31, 0.68, 0.27), vec3(0.42, 0.78, 0.31), mow); c = vR > 0.45 ? mix(c, vec3(0.62, 0.9, 0.38), step(0.3, vH)) : c * vec3(0.72, 0.8, 0.78); c = mix(c, c * vec3(0.5, 0.62, 0.72), 1.0 - step(0.5, sunlit(vW, vec3(0.0, 0.0, 1.0)))); o = vec4(pale(c, vW), 1.0); }`];

/** The ball: twelve dark pentagons and twenty white hexagons with their seams, by the nearest middle of each. `uHot`: a shot struck on the beat, and the ball burns. */
export const BALL_FS = `${HEAD}${SUN}
in vec3 vW, vN, vP; in vec4 vC; out vec4 o; uniform float uHot;
void main() {
  vec3 d = normalize(vP), n = normalize(vN); const float g = 1.6180339, k = 0.5257311; float a = -1.0, b = -1.0, kind = 0.0;
  for (int i = 0; i < 12; i++) { float s = float(i % 2) * 2.0 - 1.0, t = float((i / 2) % 2) * 2.0 - 1.0; vec3 c = vec3(0.0, s, t * g) * k; int z = i / 4; if (z == 1) c = c.yzx; if (z == 2) c = c.zxy; float q = dot(d, c) - 0.046; if (q > a) { b = a; a = q; kind = 1.0; } else if (q > b) b = q; }
  for (int i = 0; i < 20; i++) { vec3 c; if (i < 8) c = vec3(float(i % 2) * 2.0 - 1.0, float((i / 2) % 2) * 2.0 - 1.0, float((i / 4) % 2) * 2.0 - 1.0) * 0.57735; else { int j = i - 8; float s = float(j % 2) * 2.0 - 1.0, t = float((j / 2) % 2) * 2.0 - 1.0; c = vec3(s / g, t * g, 0.0) * 0.57735; int z = j / 4; if (z == 1) c = c.yzx; if (z == 2) c = c.zxy; } float q = dot(d, c); if (q > a) { b = a; a = q; kind = 0.0; } else if (q > b) b = q; }
  float px = clamp(fwidth(a - b), 0.003, 0.05), seam = smoothstep(0.0, 0.012 + px, a - b); vec3 c = mix(vec3(1.0), vec3(0.13, 0.1, 0.2), kind); c *= mix(0.3, 1.0, seam);
  vec3 s = mix(c * vec3(0.68, 0.66, 0.88), c, lit(vW, n, 0.0)); s = mix(s, mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.95, 0.55), step(0.35, n.z * 0.5 + 0.5)), uHot * 0.72 * (1.0 - 0.7 * kind)); o = vec4(pale(s, vW), 1.0);
}`;
export const BALL_VS = FLAT_VS;

/** The net: cords by formula on a sheet that the ball pushes out (`uHit` where, `uPush` how far) and that shivers after. */
export const NET = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aOut; layout(location = 2) in vec3 aUv; uniform mat4 uVP; uniform vec3 uHit, uPush; uniform float uTime, uSince; out vec2 vU; out vec3 vW;
void main() { vec3 p = aPos; float d = min(distance(p, uHit), 9.0), hold = aUv.z, t = clamp(uSince, 0.0, 8.0); p += uPush * exp(-d * d * 1.5) * hold; p += aOut * hold * (0.012 * sin(uTime * 1.3 + p.x * 2.0 + p.z * 3.0) + 0.14 * exp(-t * 2.6) * sin(t * 17.0 - d * 4.5) * exp(-d * 0.55) * step(0.0, uSince)); vU = aUv.xy; vW = p; gl_Position = uVP * vec4(p, 1.0); }`, `${HEAD}${SUN}
in vec2 vU; in vec3 vW; out vec4 o; uniform float uNear;
void main() { vec2 g = vU / 0.14, f = abs(fract(g) - 0.5), w = fwidth(g); vec2 a = smoothstep(0.5 - 0.05 - w, vec2(0.5) - 0.02, f) * clamp(0.11 / max(w, vec2(0.0001)), 0.25, 1.0); float k = max(a.x, a.y) * uNear; if (k < 0.01) discard; o = vec4(pale(vec3(0.95, 0.96, 1.0), vW), k * 0.9); }`];

/** The boards round the pitch, painted, that run. */
export const BOARDS = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main() { vW = aPos; vU = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${SUN}
in vec3 vW; in vec2 vU; out vec4 o; uniform sampler2D uText; uniform float uCheer;
void main() { vec3 c = texture(uText, vec2(vU.x - uTime * 0.018, vU.y)).rgb; if (vU.y < 0.05 || vU.y > 0.95) c = vec3(0.1, 0.06, 0.15); c = mix(c, vec3(1.0), uCheer * 0.25 * step(0.0, sin(uTime * 16.0))); o = vec4(pale(c, vW), 1.0); }`];

/** The steps people stand on, where nobody hides them. */
export const STAND = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main() { vW = aPos; vU = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${SUN}
in vec3 vW; in vec2 vU; out vec4 o;
void main() { float row = fract(vU.y), far = smoothstep(0.3, 1.0, fwidth(vU.y)), seat = step(0.15, fract(vU.x)) * step(row, 0.55); vec3 c = mix(mix(vec3(0.36, 0.34, 0.5), vec3(0.78, 0.26, 0.38), seat), vec3(0.55, 0.3, 0.45), far); o = vec4(pale(c, vW), 1.0); }`];
/**
 * The crowd: each person a sheet with a portrait of one of the players' drawn bodies (scene.js, portraits), standing in their place. Everybody has their own rhythm: still until something happens, then
 * arms up or clapping, each leap their own.
 */
export const CROWD = [`${HEAD}layout(location = 0) in vec2 aPos; layout(location = 1) in vec4 aAt; layout(location = 2) in vec4 aWho; uniform mat4 uVP; uniform vec3 uRight; uniform float uTime; uniform vec2 uHype; out vec2 vU; out vec3 vW; out float vLight;
void main() {
  float r = aAt.w, look = aWho.x, slow = aWho.y, keen = aWho.z, t = uTime * (0.8 + 0.5 * r) + r * 40.0, hype = look > 1.5 && look < 3.5 ? uHype.y : uHype.x, wild = smoothstep(keen * 0.75, keen * 0.75 + 0.2, hype), pose;
  if (wild < 0.5) pose = fract(t * 0.07) < 0.25 ? 1.0 : 0.0; else pose = slow < 0.5 ? (fract(t * 1.3) < 0.5 ? 2.0 : 3.0) : (fract(t * 2.9) < 0.5 ? 4.0 : 5.0);
  float leap = wild * step(slow, 0.5) * 0.34 * max(0.0, sin(t * 7.0)), sway = (0.02 + 0.05 * wild) * sin(t * 2.1);
  vec3 p = aAt.xyz + uRight * (aPos.x * 0.525 * aWho.w + sway * aPos.y) + vec3(0.0, 0.0, aPos.y * 2.1 * aWho.w + leap); vW = p; vU = vec2((look + aPos.x * 0.5 + 0.5) / 8.0, (pose + aPos.y) / 6.0);
  vLight = 0.8 + 0.2 * fract(r * 7.7); gl_Position = uVP * vec4(p, 1.0); }`, `${HEAD}${SUN}
in vec2 vU; in vec3 vW; in float vLight; out vec4 o; uniform sampler2D uPeople;
void main() { vec4 t = texture(uPeople, vU); if (t.a < 0.4) discard; vec3 c = t.rgb / max(t.a, 0.4); float d = distance(vW, uEye); c = mix(c * vLight * 1.12, vec3(0.8, 0.78, 0.95), clamp(0.2 + (d - 20.0) * 0.011, 0.2, 0.6)); o = vec4(c, 1.0); }`];
/**
 * The sky: a painted afternoon with its clouds. Behind somebody seen from near, when something is felt (`uRush`), lines that rush to the middle of the picture in his colours instead, as in any comic.
 */
export const SKY = [`${HEAD}layout(location = 0) in vec2 aPos; out vec2 vP; void main() { vP = aPos; gl_Position = vec4(aPos, 0.99999, 1.0); }`, `${HEAD}${SUN}
in vec2 vP; out vec4 o; uniform vec3 uR, uU, uF, uInk0, uInk1; uniform vec2 uLens; uniform float uRush; uniform sampler2D uClouds;
void main() {
  if (uRush > 0.5) { vec2 p = vP * vec2(uLens.x / uLens.y, 1.0) - vec2(0.0, 0.05); float a = atan(p.y, p.x) * 15.9155, r = length(p), beat = floor(uTime * 12.0), i = floor(a), f = fract(a), h = noise(vec2(i * 7.3 + beat * 3.7, 3.0)), k = step(abs(f - 0.5), 0.5 * clamp((r - 0.28 - 0.5 * h) * 1.1, 0.0, 0.48)); o = vec4(mix(mix(uInk0, uInk0 * 1.18, 1.0 - smoothstep(0.2, 1.1, r)), uInk1, k), 1.0); return; }
  vec3 d = normalize(uF + uR * vP.x * uLens.x + uU * vP.y * uLens.y); float z = clamp(d.z, 0.0, 1.0); vec3 c = mix(vec3(0.74, 0.92, 1.0), vec3(0.16, 0.5, 0.92), smoothstep(0.02, 0.62, z));
  vec4 t = textureLod(uClouds, vec2(atan(d.x, d.y) * 0.3183 + uTime * 0.0006, 1.0 - clamp(z * 1.55, 0.0, 1.0)), 0.0); c = mix(c, t.rgb, t.a); o = vec4(c, 1.0); }`];
/** What flies over it all, flat and with an edge: the ball's streak and its fire, turf and dust, the star of a blow (`uKind` 1, 2, 3, 4). */
export const SPARK = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; layout(location = 2) in vec4 aCol; uniform mat4 uVP; out vec2 vU; out vec4 vC; void main() { vU = aUv; vC = aCol; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}
in vec2 vU; in vec4 vC; out vec4 o; uniform float uKind;
void main() { float r = length(vU), k;
  if (uKind < 1.5) k = step(abs(vU.y), 0.15 + 0.85 * vU.x);
  else if (uKind < 2.5) k = step(r, 0.8);
  else if (uKind < 3.5) { float a = atan(vU.y, vU.x); k = step(r, 0.68 + 0.2 * abs(sin(a * 2.5))); }
  else { float a = atan(vU.y, vU.x), s = abs(fract(a * 1.5915) - 0.5) * 2.0, t = abs(fract(a * 1.5915 + 0.5) - 0.5) * 2.0; k = step(r, mix(0.3, 1.0, s * s) * mix(0.75, 1.0, step(0.5, fract(a * 0.79577)))); }
  if (k < 0.5) discard; o = vC; }`];
