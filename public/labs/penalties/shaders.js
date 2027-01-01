/**
 * Penalties: the shaders (WebGL 2), one for each material, so that no pixel pays for another's. Night football: two
 * banks of floodlights cast shadows, two more only light; everything is worked out in linear light and toned at its end.
 */
const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
/** The same shader, plainer: no shadows, for a phone that does not take the full one. */
export const plain = src => src.replace('#version 300 es\n', '#version 300 es\n#define PLAIN\n');
/**
 * How much of a bank of lights reaches a place. Written out for each of the two: some phones' drivers refuse a shadow's
 * picture handed to a function. With PLAIN (what a program falls back to where the full one does not build) there are no shadows.
 */
const lit = i => `
#ifdef PLAIN
float lit${i}(vec3 w, vec3 n) { return 1.0; }
#else
uniform highp sampler2DShadow uD${i};
float lit${i}(vec3 w, vec3 n) {
  if (uShade < 0.5) return 1.0;
  vec3 q = (uS${i} * vec4(w + n * (0.012 + 0.03 * (1.0 - max(dot(n, uL${i}), 0.0))), 1.0)).xyz * 0.5 + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float o = 1.1 / 1024.0, z = q.z - 0.0008, s = texture(uD${i}, vec3(q.xy, z)) * 2.0;
  s += texture(uD${i}, vec3(q.xy + vec2(o, o), z)) + texture(uD${i}, vec3(q.xy + vec2(-o, o), z)) + texture(uD${i}, vec3(q.xy + vec2(o, -o), z)) + texture(uD${i}, vec3(q.xy - vec2(o, o), z));
  return s / 6.0;
}
#endif`;
/** What every lit material shares: the floodlights, their shadows, the haze and the tone. */
const LIGHT = `
uniform vec3 uEye, uL0, uL1, uL2, uL3, uHaze; uniform mat4 uS0, uS1; uniform float uShade, uTime; uniform sampler2D uDots;
float dots(vec2 p) { return texture(uDots, p / 256.0).r; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uDots, (i + f + 0.5) / 256.0).r; }
${lit(0)}${lit(1)}
const vec3 LAMP = vec3(1.0, 0.97, 0.9);
vec3 ambient(vec3 n) { return mix(vec3(0.05, 0.075, 0.05), vec3(0.13, 0.15, 0.2), n.z * 0.5 + 0.5); }
// The light that gets there, and its shine: rough 0 (glass) to 1, spec how much, wrap how far it goes round (skin)
vec3 lamp(vec3 c, vec3 n, vec3 v, vec3 l, float m, float p, float k, float wrap) {
  float d = dot(n, l), e = max((d + wrap) / (1.0 + wrap), 0.0);
  return LAMP * m * (c * mix(vec3(e), vec3(e, e * e, e * e), wrap * 0.5) + vec3(k * pow(max(dot(n, normalize(l + v)), 0.0), p) * max(d, 0.0)));
}
vec3 shine(vec3 c, vec3 n, vec3 v, vec3 w, float rough, float spec, float wrap) {
  float p = mix(220.0, 6.0, sqrt(rough)), k = (p + 8.0) / 25.0 * spec;
  return c * ambient(n) + lamp(c, n, v, uL0, lit0(w, n), p, k, wrap) + lamp(c, n, v, uL1, 0.95 * lit1(w, n), p, k, wrap) + lamp(c, n, v, uL2, 0.22, p, k, wrap) + lamp(c, n, v, uL3, 0.22, p, k, wrap);
}
vec3 haze(vec3 c, vec3 w) { float d = distance(w, uEye); return mix(c, uHaze, 1.0 - exp(-max(d - 14.0, 0.0) * 0.0085)); }
vec3 tone(vec3 c) { c *= 1.05; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
vec3 lin(vec3 c) { return c * c * (0.3 + 0.7 * c); }
`;
/** Bones to a place: each point between two of them. */
const SKIN = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec4 aKind;
uniform mat4 uB[13]; uniform mat4 uVP;
`;
const BENT = `mat4 m = uB[int(aKind.x * 255.0 + 0.5)] * (1.0 - aKind.z) + uB[int(aKind.y * 255.0 + 0.5)] * aKind.z; vec3 w = (m * vec4(aPos, 1.0)).xyz;`;

export const PLAYER = [`${HEAD}${SKIN}
out vec3 vW, vN, vR; flat out float vPaint;
void main() { ${BENT} vW = w; vN = mat3(m) * aNor; vR = aPos; vPaint = floor(aKind.w * 255.0 + 0.5); gl_Position = uVP * vec4(w, 1.0); }`,
`${HEAD}${LIGHT}
in vec3 vW, vN, vR; flat in float vPaint; out vec4 o;
uniform vec3 uShirt, uTrim, uShorts, uSock, uBoot, uSkin, uHair, uGlove; uniform sampler2D uBack; uniform float uMood, uSeed, uKeeper;
float spot(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return 1.0 - smoothstep(0.7, 1.15, length(q)); }
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vW), p = vR, c; float rough = 0.9, spec = 0.04, wrap = 0.0, far = distance(uEye, vW), fine = 1.0 - smoothstep(9.0, 22.0, far);
  if (!gl_FrontFacing) n = -n;
  if (vPaint < 0.5 || vPaint > 7.5) { c = lin(uSkin); rough = 0.55; spec = 0.05; wrap = 0.3; }
  else if (vPaint < 1.5) {
    // The shirt: a band on each side, a collar and cuffs in the trim, its number on the back and a small one in front
    c = lin(uShirt);
    float arm = step(0.2, abs(p.y)) * step(p.z, 1.3), side = smoothstep(0.02, 0.0, abs(p.x) - 0.035 - 0.02 * sin(p.z * 9.0)) * step(0.15, abs(p.y)) * step(p.z, 1.3) * (1.0 - arm);
    c = mix(c, lin(uTrim), max(max(side, step(1.452, p.z)), step(p.z, uKeeper > 0.5 ? 0.9 : 1.197) * step(0.187, abs(p.y)) * step(1.1, p.z + uKeeper)));
    {
      vec2 u = p.x < 0.0 ? vec2(0.5 - p.y / 0.27, 1.0 - (p.z - 1.0) / 0.38) : vec2(0.5 + (p.y - 0.005) / 0.13, 1.0 - (p.z - 1.13) / 0.17);
      vec2 t = texture(uBack, u, -0.5).rg; if (arm < 0.5 && u.x > 0.02 && u.x < 0.98 && u.y > 0.02 && u.y < 0.98) { c = mix(c, lin(uTrim) * 0.25, t.g); c = mix(c, vec3(0.9), t.r); }
    }
    // A knit, and the cloth's folds: the light tilted, more where it hangs
    c *= 0.94 + 0.12 * fine * noise(p.yz * 330.0);
    float hang = 1.0 - 0.5 * smoothstep(1.1, 1.4, p.z);
    n = normalize(n + (vec3(noise(p.yz * vec2(17.0, 9.0) + uSeed * 31.0), noise(p.xz * vec2(19.0, 8.0) + 7.0), noise(p.yx * 22.0 + p.z * 11.0)) - 0.5) * 0.75 * hang * (0.35 + 0.65 * fine));
    rough = 0.7; spec = 0.05;
  } else if (vPaint < 2.5) {
    c = mix(lin(uShorts), lin(uTrim), smoothstep(0.012, 0.0, abs(p.x) - 0.014) * step(0.13, abs(p.y)) + step(p.z, 0.618));
    n = normalize(n + (vec3(noise(p.yz * vec2(19.0, 10.0) + 3.0), noise(p.xz * vec2(23.0, 9.0) + 9.0), 0.5) - 0.5) * 0.7); rough = 0.7; spec = 0.05;
  } else if (vPaint < 3.5) { c = mix(lin(uSock), lin(uTrim), step(0.405, p.z) * step(p.z, 0.428)); c *= 0.9 + 0.2 * fine * noise(vec2(atan(p.x, p.y - sign(p.y) * 0.088) * 30.0, p.z * 90.0)); n = normalize(n + vec3(sin(atan(p.x, p.y) * 60.0)) * 0.03 * fine); }
  else if (vPaint < 4.5) {
    c = mix(lin(uBoot), vec3(0.85), smoothstep(0.004, 0.0, abs(p.x - 0.01 - (p.z - 0.04) * 0.9) - 0.008) * step(0.02, p.z)); c = mix(c, vec3(0.03), step(p.z, 0.014));
    c = mix(c, vec3(0.9), step(0.05, p.z) * step(0.02, p.x) * step(abs(abs(p.y) - 0.092), 0.016) * step(0.5, fract(p.x * 62.0)) * fine); rough = 0.25; spec = 0.25;
  } else if (vPaint < 5.5) { c = lin(uHair) * (0.55 + 0.9 * noise(vec2(atan(p.y, p.x) * 34.0, p.z * 46.0))); rough = 0.85; spec = 0.05; }
  else if (vPaint < 6.5) {
    // The gloves: latex on the palm's side, a colour on the back, seams between the fingers, a strap
    float back = step(0.0, (abs(p.y) - 0.191)); c = mix(vec3(0.82, 0.83, 0.8), lin(uGlove), back); c = mix(c, lin(uTrim) * 0.8, step(0.83, p.z) * step(0.5, fract(p.z * 26.0)));
    c *= 0.82 + 0.3 * noise(p.xz * 160.0) * fine; rough = 0.6; spec = 0.06;
  } else {
    // The face: brows, eyes, lips, a beard's shade; the mouth opens with joy or turns down with grief
    c = lin(uSkin); rough = 0.5; spec = 0.06; wrap = 0.3;
    if (p.x > 0.02) {
      vec2 f = vec2(abs(p.y), p.z); vec3 hair = lin(uHair);
      c = mix(c, hair, 0.38 * smoothstep(1.605, 1.57, p.z) * step(0.4, uSeed));
      c = mix(c, c * vec3(1.05, 0.7, 0.66), 0.5 * spot(f, vec2(0.042, 1.6), vec2(0.022, 0.018)));
      c *= 1.0 - 0.45 * spot(f, vec2(0.03, 1.652), vec2(0.024, 0.014));
      c = mix(c, hair, 0.9 * spot(f - vec2(0.0, uMood < 0.0 ? 0.004 * (1.0 - f.x / 0.03) : 0.0), vec2(0.032, 1.672), vec2(0.021, 0.0052)));
      c = mix(c, vec3(0.8), spot(f, vec2(0.031, 1.648), vec2(0.0135, 0.0068))); c = mix(c, vec3(0.012), spot(f, vec2(0.031, 1.648), vec2(0.0062, 0.0066)));
      vec2 m = vec2(f.x, f.y - f.x * f.x * (4.0 + 18.0 * uMood)); float gape = 0.014 * smoothstep(0.4, 0.9, abs(uMood));
      c = mix(c, vec3(0.3, 0.07, 0.06), 0.8 * spot(m, vec2(0.0, 1.562 - gape * 0.5), vec2(0.025 + 0.008 * uMood, 0.0062 + gape)));
      c = mix(c, vec3(0.05, 0.008, 0.01), step(0.002, gape) * spot(m, vec2(0.0, 1.561 - gape * 0.5), vec2(0.022, gape))); c = mix(c, vec3(0.8), step(0.004, gape) * spot(m, vec2(0.0, 1.564), vec2(0.018, gape * 0.34)));
    }
  }
  // (where little light gets in: under the chin and the arms, between the legs)
  float dim = 1.0 - 0.35 * smoothstep(0.08, 0.0, abs(p.y)) * smoothstep(0.86, 0.78, p.z) * step(p.z, 0.9) - 0.3 * smoothstep(1.535, 1.5, p.z) * smoothstep(1.44, 1.48, p.z) * step(vPaint, 0.5);
  vec3 s = shine(c, n, v, vW, rough, spec, wrap) * dim;
  s += (c * 0.5 + 0.05) * pow(1.0 - max(dot(n, v), 0.0), 3.5) * 0.55;
  o = vec4(tone(haze(s, vW)), 1.0);
}`];
export const PLAYER_SHADE = [`${HEAD}${SKIN}void main() { ${BENT} gl_Position = uVP * vec4(w, 1.0); }`, `${HEAD}out vec4 o; void main() { o = vec4(1.0); }`];

const FLAT_VS = `${HEAD}
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec4 aCol; uniform mat4 uVP, uM; out vec3 vW, vN, vP; out vec4 vC;
void main() { vec4 w = uM * vec4(aPos, 1.0); vW = w.xyz; vP = aPos; vN = mat3(uM) * aNor; vC = aCol; gl_Position = uVP * w; }`;
export const SOLID = [FLAT_VS, `${HEAD}${LIGHT}
in vec3 vW, vN, vP; in vec4 vC; out vec4 o; uniform float uGloss, uGlow;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vW), c = lin(vC.rgb); if (uGlow > 0.0) { o = vec4(tone(haze(c * uGlow, vW)), 1.0); return; } o = vec4(tone(haze(shine(c, n, v, vW, mix(0.9, 0.2, uGloss), 0.03 + 0.3 * uGloss, 0.0), vW)), 1.0); }`];
export const SOLID_SHADE = [`${HEAD}layout(location = 0) in vec3 aPos; uniform mat4 uVP, uM; void main() { gl_Position = uVP * uM * vec4(aPos, 1.0); }`, PLAYER_SHADE[1]];

/** The pitch: mown stripes that shine one way and the other, grass up close, the lines painted by formula, a darker touch under who stands on it. */
export const PITCH = [`${HEAD}layout(location = 0) in vec3 aPos; uniform mat4 uVP; out vec3 vW; void main() { vW = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; out vec4 o; uniform vec4 uFeet[4]; uniform vec2 uGoal;
float line(float d, float w) { float a = fwidth(d) * 0.75 + 0.002; return 1.0 - smoothstep(w - a, w + a, abs(d)); }
float span(float x, float half_) { return step(abs(x), half_ + 0.05); }
void main() {
  vec2 q = vW.xy; vec3 v = normalize(uEye - vW); float far = distance(uEye, vW), near = 1.0 - smoothstep(4.0, 20.0, far);
  float s = sin(q.y * 1.1424 + 0.35), mow = smoothstep(-0.06, 0.06, s);
  float big = noise(q * 0.45) * 0.6 + noise(q * 1.7) * 0.4, mid = noise(q * 7.0), small = noise(q * 31.0) * 0.55 + noise(vec2(q.x * 95.0, q.y * 38.0)) * 0.45;
  vec3 c = mix(vec3(0.026, 0.078, 0.018), vec3(0.046, 0.117, 0.026), mow);
  c *= 0.72 + 0.5 * big; c *= 1.0 + (mid - 0.5) * 0.35; c *= mix(1.0, 0.45 + 1.15 * small, 0.35 + 0.6 * near);
  c = mix(c, c * vec3(1.5, 1.15, 0.7), 0.45 * smoothstep(0.62, 0.8, noise(q * 0.9 + 40.0)));
  // Worn where the goalkeepers stand and where the kicks are taken
  float worn = exp(-dot((q - vec2(0.0, -0.45)) * vec2(0.55, 1.5), (q - vec2(0.0, -0.45)) * vec2(0.55, 1.5))) * 0.75 + exp(-dot((q - vec2(-0.25, -11.35)) * vec2(1.6, 1.1), (q - vec2(-0.25, -11.35)) * vec2(1.6, 1.1))) * 0.4;
  c = mix(c, vec3(0.13, 0.095, 0.045) * (0.6 + 0.7 * mid), clamp(worn * (0.2 + 1.3 * smoothstep(0.35, 0.75, mid * 0.6 + big * 0.5)), 0.0, 0.8));
  float six = uGoal.x + 5.5, box = uGoal.x + 16.5, w = 0.055;
  float L = line(q.y, w) * step(abs(q.x), 34.0);
  L = max(L, max(line(q.y + 5.5, w) * span(q.x, six), line(abs(q.x) - six, w) * step(-5.55, q.y) * step(q.y, 0.0)));
  L = max(L, max(line(q.y + 16.5, w) * span(q.x, box), line(abs(q.x) - box, w) * step(-16.55, q.y) * step(q.y, 0.0)));
  float r = length(q - vec2(0.0, -11.0)); L = max(L, line(r - 9.15, w) * step(q.y, -16.5)); L = max(L, 1.0 - smoothstep(0.1, 0.13, r));
  L = max(L, line(abs(q.x) - 34.0, w) * step(q.y, 0.0)); L = max(L, line(q.y + 52.5, w)); L = max(L, line(length(q - vec2(0.0, -52.5)) - 9.15, w));
  c = mix(c, vec3(0.66, 0.7, 0.66) * (0.75 + 0.4 * small), L * (0.72 + 0.28 * smoothstep(0.25, 0.5, small)));
  float foot = 1.0; for (int i = 0; i < 4; i++) { vec2 d = q - uFeet[i].xy; foot *= 1.0 - uFeet[i].w * exp(-dot(d, d) / (uFeet[i].z * uFeet[i].z)); }
  vec3 n = normalize(vec3((noise(q * 40.0) - 0.5) * 0.5 * near, (noise(q * 40.0 + 90.0) - 0.5) * 0.5 * near, 1.0));
  vec3 lit_ = shine(c, n, v, vW, 0.75, 0.012, 0.25) * foot;
  // (the blades lie one way and the other: a stripe shines toward who sees them from behind)
  lit_ *= 1.0 + 0.16 * (mow * 2.0 - 1.0) * sign(v.y) * smoothstep(2.0, 12.0, far);
  o = vec4(tone(haze(lit_, vW)), 1.0);
}`];
/** Blades of grass, thousands, round where the eye is near the ground. */
export const BLADES = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 aAt; uniform mat4 uVP; uniform vec3 uPatch; uniform float uTime; uniform vec4 uFeet[4]; out vec3 vW; out float vH, vR;
void main() { float a = aAt.z * 6.2832, h = 0.022 + 0.03 * aAt.w; vec2 at = uPatch.xy + aAt.xy * uPatch.z; float bent = 0.0; for (int i = 0; i < 4; i++) { vec2 d = at - uFeet[i].xy; bent = max(bent, uFeet[i].w * exp(-dot(d, d) / (uFeet[i].z * uFeet[i].z * 0.35))); }
  h *= 1.0 - 0.75 * bent; vec2 lean = vec2(cos(a * 3.0), sin(a * 5.0)) * 0.014 + vec2(0.0, sin(at.y * 1.1424 + 0.35) > 0.0 ? 0.012 : -0.012);
  vec3 w = vec3(at + vec2(cos(a), sin(a)) * aPos.x * 0.0052 + lean * aPos.z * aPos.z, aPos.z * h); vW = w; vH = aPos.z; vR = aAt.w; gl_Position = uVP * vec4(w, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; in float vH, vR; out vec4 o;
void main() { float mow = step(0.0, sin(vW.y * 1.1424 + 0.35)), r = length(vW.xy - vec2(0.0, -11.0)), white = max(1.0 - smoothstep(0.1, 0.13, r), 1.0 - smoothstep(0.05, 0.062, abs(vW.y)));
  vec3 c = mix(vec3(0.017, 0.05, 0.01), mix(vec3(0.05, 0.13, 0.024), vec3(0.1, 0.165, 0.04), vR), vH) * (0.8 + 0.35 * mow); c = mix(c, vec3(0.6, 0.64, 0.6) * (0.5 + 0.5 * vH), white * 0.85);
  o = vec4(tone(haze(shine(c, vec3(0.0, 0.0, 1.0), normalize(uEye - vW), vW, 0.6, 0.03 * vH, 0.3), vW)), 1.0); }`];

/** The ball: twelve dark pentagons and twenty white hexagons with their seams, by the nearest middle of each. */
export const BALL_FS = `${HEAD}${LIGHT}
in vec3 vW, vN, vP; in vec4 vC; out vec4 o; uniform mat4 uM;
void main() {
  vec3 d = normalize(vP), n = normalize(vN), v = normalize(uEye - vW); const float g = 1.6180339, k = 0.5257311; float a = -1.0, b = -1.0, kind = 0.0;
  for (int i = 0; i < 12; i++) { float s = float(i % 2) * 2.0 - 1.0, t = float((i / 2) % 2) * 2.0 - 1.0; vec3 c = vec3(0.0, s, t * g) * k; int z = i / 4; if (z == 1) c = c.yzx; if (z == 2) c = c.zxy; float q = dot(d, c) - 0.0535; if (q > a) { b = a; a = q; kind = 1.0; } else if (q > b) b = q; }
  for (int i = 0; i < 20; i++) { vec3 c; if (i < 8) c = vec3(float(i % 2) * 2.0 - 1.0, float((i / 2) % 2) * 2.0 - 1.0, float((i / 4) % 2) * 2.0 - 1.0) * 0.57735; else { int j = i - 8; float s = float(j % 2) * 2.0 - 1.0, t = float((j / 2) % 2) * 2.0 - 1.0; c = vec3(s / g, t * g, 0.0) * 0.57735; int z = j / 4; if (z == 1) c = c.yzx; if (z == 2) c = c.zxy; } float q = dot(d, c); if (q > a) { b = a; a = q; kind = 0.0; } else if (q > b) b = q; }
  float px = clamp(fwidth(a - b) * 1.2, 0.004, 0.05), seam = smoothstep(0.0, 0.009 + px, a - b); vec3 c = mix(vec3(0.84), vec3(0.018, 0.02, 0.035), kind);
  c *= mix(0.35, 1.0, seam); c *= 0.93 + 0.1 * noise(d.xy * 40.0 + d.z * 30.0);
  vec3 s = shine(c, n, v, vW, 0.32, 0.12, 0.05); s += vec3(0.05, 0.06, 0.07) * pow(1.0 - max(dot(n, v), 0.0), 3.0); s *= 0.72 + 0.28 * smoothstep(-0.9, 0.1, n.z);
  o = vec4(tone(haze(s, vW)), 1.0);
}`;
export const BALL_VS = FLAT_VS;

/** The net: cords by formula on a sheet that the ball pushes out (`uHit` where, `uPush` how far) and that shivers after. */
export const NET = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aOut; layout(location = 2) in vec3 aUv; uniform mat4 uVP; uniform vec3 uHit, uPush; uniform float uTime, uSince; out vec2 vU; out vec3 vW; out float vS;
void main() { vec3 p = aPos; float d = distance(p, uHit), hold = aUv.z; p += uPush * exp(-d * d * 1.5) * hold; p += aOut * hold * (0.012 * sin(uTime * 1.3 + p.x * 2.0 + p.z * 3.0) + 0.09 * exp(-uSince * 2.6) * sin(uSince * 17.0 - d * 4.5) * exp(-d * 0.55) * step(0.0, uSince)); vU = aUv.xy; vW = p; vS = 1.0; gl_Position = uVP * vec4(p, 1.0); }`, `${HEAD}${LIGHT}
in vec2 vU; in vec3 vW; in float vS; out vec4 o; uniform float uNear;
void main() { vec2 g = vU / 0.125, f = abs(fract(g) - 0.5), w = fwidth(g); vec2 a = smoothstep(0.5 - 0.045 - w, vec2(0.5) - 0.02, f) * clamp(0.1 / max(w, vec2(0.0001)), 0.22, 1.0); float k = max(a.x, a.y) * uNear; if (k < 0.01) discard;
  vec3 l = vec3(0.5, 0.52, 0.55); o = vec4(tone(haze(l, vW)), k * 0.85); }`];

/** The boards round the pitch: lit dots that run. */
export const BOARDS = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main() { vW = aPos; vU = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; in vec2 vU; out vec4 o; uniform sampler2D uText; uniform float uCheer;
void main() { vec2 u = vec2(vU.x - uTime * 0.018, vU.y); vec3 c = lin(texture(uText, u).rgb); vec2 px = vec2(vU.x * 1024.0, vU.y * 64.0) * 0.5, f = abs(fract(px) - 0.5), w = fwidth(px); float dotty = mix(1.0, smoothstep(0.5, 0.3, max(f.x, f.y)) * 1.5, clamp(1.0 - max(w.x, w.y) * 1.6, 0.0, 1.0));
  c *= 1.35 * dotty; c *= 1.0 + uCheer * (0.5 + 0.5 * sin(uTime * 16.0)) * 0.7; o = vec4(tone(haze(c + 0.004, vW)), 1.0); }`];

/** A stand full of people seen from afar, painted: each seat a head and a body, its colour, its own bounce; and the flashes of their phones. */
export const STAND = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main() { vW = aPos; vU = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; in vec2 vU; out vec4 o; uniform float uHype; uniform vec3 uTeamA, uTeamB;
float h1(vec2 p) { return fract(sin(dot(mod(p, 311.0), vec2(12.98, 78.23))) * 437.5); }
void main() {
  vec2 w = fwidth(vU); float fine = 1.0 - smoothstep(0.25, 0.7, max(w.x, w.y)); vec2 id = floor(vU), f = fract(vU); vec3 c = vec3(0.012, 0.014, 0.022);
  // (seen from below a row is lower than who stands in it: each hides the two behind, so three rows are looked at, the nearest last)
  for (int k = 0; k < 3; k++) { vec2 q = id - vec2(0.0, float(k)); float r = h1(q), r2 = h1(q + 7.7), r3 = h1(q + 3.1); if (r3 > 0.94) continue;
    float y = (f.y + float(k)) / 2.15, hop = max(0.0, sin(uTime * (6.0 + 3.0 * r) + r2 * 6.28)) * 0.3 * uHype * step(r3, 0.35 + uHype); vec2 p = vec2(f.x - 0.5 + (r - 0.5) * 0.25, y - hop - 0.15 * r2);
    float body = smoothstep(0.36, 0.3, abs(p.x)) * smoothstep(0.72, 0.66, p.y), head = 1.0 - smoothstep(0.15, 0.2, length((p - vec2(0.0, 0.86)) * vec2(1.0, 0.95))), arm = uHype > 0.3 ? step(r, 0.5) * smoothstep(0.08, 0.04, abs(abs(p.x) - 0.33)) * step(0.4, p.y) * step(p.y, 1.25) : 0.0;
    vec3 shirt = r2 < 0.38 ? uTeamA : r2 < 0.6 ? uTeamB : r2 < 0.75 ? vec3(0.75) : mix(vec3(0.05, 0.06, 0.1), vec3(0.3, 0.27, 0.22), r); vec3 skin = mix(vec3(0.5, 0.3, 0.2), vec3(0.16, 0.08, 0.05), r3);
    c = mix(c, lin(shirt) * (0.55 + 0.5 * r), body); c = mix(c, skin * 0.6, max(head, arm)); c = mix(c, vec3(0.02), head * step(0.9, p.y)); }
  vec3 mean = (lin(uTeamA) * 0.3 + lin(uTeamB) * 0.18 + 0.1) * (0.45 + 0.5 * h1(id)); c = mix(mean, c, fine);
  c *= 0.42 + 0.25 * noise(id * 0.11); float t = floor(uTime * 7.0), fl = step(0.99955 - 0.0016 * uHype, h1(id + t * 3.3)); c += vec3(3.0, 3.2, 3.6) * fl * (1.0 - smoothstep(0.1, 0.6, length(f - 0.5)) * fine);
  o = vec4(tone(haze(c, vW)), 1.0);
}`];
/** The night over the stand, lit from below. */
export const SKY = [`${HEAD}layout(location = 0) in vec2 aPos; out vec2 vP; void main() { vP = aPos; gl_Position = vec4(aPos, 0.99999, 1.0); }`, `${HEAD}${LIGHT}
in vec2 vP; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uLens;
void main() { vec3 d = normalize(uF + uR * vP.x * uLens.x + uU * vP.y * uLens.y); float z = max(d.z, 0.0); vec3 c = mix(uHaze * 0.9, vec3(0.004, 0.006, 0.018), smoothstep(0.0, 0.55, z)); c += vec3(0.008, 0.01, 0.016) * noise(d.xy / (z + 0.25) * 3.0 + uTime * 0.01) * smoothstep(0.05, 0.3, z); o = vec4(tone(c), 1.0); }`];
/** What only adds light: a lamp's glare, a streak behind the ball, turf kicked up (`uKind` 0, 1, 2). */
export const GLARE = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; layout(location = 2) in vec4 aCol; uniform mat4 uVP; out vec2 vU; out vec4 vC; void main() { vU = aUv; vC = aCol; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}
in vec2 vU; in vec4 vC; out vec4 o; uniform float uKind;
void main() { float k; if (uKind < 0.5) { float r = length(vU); k = exp(-r * r * 26.0) * 1.2 + exp(-r * 5.5) * 0.32 + exp(-abs(vU.y) * 60.0) * exp(-abs(vU.x) * 3.6) * 0.35; k *= smoothstep(1.0, 0.6, r); } else if (uKind < 1.5) k = (1.0 - abs(vU.y)) * (1.0 - abs(vU.y)) * vU.x; else k = step(length(vU), 0.7); o = vec4(vC.rgb * (uKind > 1.5 ? 1.0 : k), uKind > 1.5 ? k * vC.a : vC.a * k); }`];

const WHOLE = `${HEAD}layout(location = 0) in vec2 aPos; out vec2 vT; void main() { vT = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
export const BRIGHT = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT; void main() { vec3 c = texture(uT, vT).rgb; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(0.78, 1.0, l), 1.0); }`];
export const SOFT = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT; uniform vec2 uD; void main() { o = vec4(texture(uT, vT).rgb * 0.227 + (texture(uT, vT + uD * 1.385).rgb + texture(uT, vT - uD * 1.385).rgb) * 0.316 + (texture(uT, vT + uD * 3.231).rgb + texture(uT, vT - uD * 3.231).rgb) * 0.0703, 1.0); }`];
/** The picture put together: its glow, its corners darker and a grain of film. */
export const FINAL = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT, uA, uB; uniform float uSeed;
void main() { vec3 c = texture(uT, vT).rgb;
  vec3 g = texture(uA, vT).rgb * 0.42 + texture(uB, vT).rgb * 0.6; c = c + g * (1.0 - c * 0.5); vec2 e = vT - 0.5; c *= 1.0 - 0.55 * dot(e, e); c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 1.1);
  c += (fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5) - 0.5) * 0.022; o = vec4(c, 1.0); }`];
