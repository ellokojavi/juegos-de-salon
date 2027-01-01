/**
 * Twelve Yards: the shaders (WebGL 2), one for each material, so that no pixel pays for another's. Night football: two
 * banks of floodlights cast shadows, two more only light; everything is worked out in linear light and toned at its end.
 */
/**
 * Before anything else, the three functions a phone's chip may answer with «infinite» or «not a number» where a computer says 0 (the owner's Pixel, 2027-01-01: exp() of −9801 turned the whole pitch white
 * and its glow the whole picture): every shader gets them held to what they can answer, so nobody has to remember it.
 */
const HEAD = `#version 300 es
precision highp float; precision highp int;
float heldExp(float x) { return exp(clamp(x, -40.0, 40.0)); }
float heldPow(float x, float y) { return pow(max(x, 0.000001), y); }
vec3 heldPow(vec3 x, vec3 y) { return pow(max(x, vec3(0.000001)), y); }
#undef exp
#undef pow
#define exp heldExp
#define pow heldPow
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
/** The film: ACES as Stephen Hill fitted it (it keeps a shirt's colour in the light and rolls the floodlights off), a little contrast, and the screen's curve. */
const TONE = `vec3 film(vec3 c) {
  c *= 1.12; c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
  return pow(c, vec3(1.0 / 2.2));
}`;
/** What every lit material shares: the floodlights, their shadows, the haze and the tone. */
const LIGHT = `
uniform vec3 uEye, uL0, uL1, uL2, uL3, uHaze; uniform mat4 uS0, uS1; uniform float uShade, uTime; uniform sampler2D uDots;
float dots(vec2 p) { return texture(uDots, p / 256.0).r; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uDots, (i + f + 0.5) / 256.0).r; }
${lit(0)}${lit(1)}
const vec3 LAMP = vec3(1.0, 0.97, 0.9);
// What comes from all round: the night above, the lit stands at the sides, and the pitch's own green from below
vec3 ambient(vec3 n) { vec3 side = vec3(0.105, 0.105, 0.115); return n.z > 0.0 ? mix(side, vec3(0.085, 0.1, 0.14), n.z) : mix(side, vec3(0.05, 0.085, 0.03), -n.z); }
// One bank of lights on a surface (GGX): wrap above 0, skin, where light goes in and comes out redder past the edge of the shade; below 0, cloth, whose fibres catch it at a slant
vec3 lamp(vec3 c, vec3 n, vec3 v, vec3 l, float m, float a2, float f0, float wrap) {
  vec3 h = normalize(l + v); float d = min(dot(n, l), 1.0), e = max(d, 0.0), nh = clamp(dot(n, h), 0.0, 1.0), nv = clamp(dot(n, v), 0.05, 1.0), lh = clamp(dot(l, h), 0.0, 1.0);
  float q = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.1416 * q * q), F = f0 + (1.0 - f0) * pow(1.0 - lh, 5.0), G = 0.5 / mix(2.0 * e * nv, e + nv, sqrt(a2) * 0.5 + 0.5);
  vec3 w = vec3(1.0, 0.42, 0.25) * max(wrap, 0.0), diffuse = clamp((d + w) / ((1.0 + w) * (1.0 + w)), 0.0, 1.0);
  return LAMP * m * (c * diffuse + vec3(min(D * G * F, 6.0) * e) + (c * 0.6 + 0.02) * max(-wrap, 0.0) * e * pow(1.0 - nh, 2.0));
}
vec3 shine(vec3 c, vec3 n, vec3 v, vec3 w, float rough, float spec, float wrap) {
  float a = max(rough * rough, 0.02), a2 = a * a, rim = pow(1.0 - max(dot(n, v), 0.0), 5.0);
  return c * ambient(n) * 1.25 + ambient(reflect(-v, n)) * (spec + (1.0 - rough) * rim) * 2.2 + 2.35 * (lamp(c, n, v, uL0, lit0(w, n), a2, spec, wrap) + lamp(c, n, v, uL1, 0.9 * lit1(w, n), a2, spec, wrap) + lamp(c, n, v, uL2, 0.2, a2, spec, wrap) + lamp(c, n, v, uL3, 0.2, a2, spec, wrap));
}
vec3 haze(vec3 c, vec3 w) { float d = distance(w, uEye); return mix(c, uHaze, 1.0 - exp(-max(d - 14.0, 0.0) * 0.0085)); }
// Out of the shader: as light, for the picture put together later; or already toned, where the phone draws straight to the screen
uniform float uHdr;
${TONE}
vec3 tone(vec3 c) { if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); return uHdr > 0.5 ? clamp(c, 0.0, 24.0) : film(c); }
vec3 lin(vec3 c) { return c * c * (0.3 + 0.7 * c); }
`;
/** Bones to a place: each point between four of them (the mesh's own numbers: 1/16000 m). */
const SKIN = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec2 aUv; layout(location = 3) in vec4 aBones; layout(location = 4) in vec4 aHow; layout(location = 5) in float aPart;
uniform mat4 uB[25]; uniform mat4 uVP;
`;
const BENT = `mat4 m = uB[int(aBones.x + 0.5)] * aHow.x + uB[int(aBones.y + 0.5)] * aHow.y + uB[int(aBones.z + 0.5)] * aHow.z + uB[int(aBones.w + 0.5)] * aHow.w; vec3 rest = aPos / 16000.0; vec3 w = (m * vec4(rest, 1.0)).xyz;`;

export const PLAYER = [`${HEAD}${SKIN}
out vec3 vW, vN, vR; out vec2 vU; out float vBack; flat out float vPart;
void main() { ${BENT} vW = w; vN = mat3(m) * aNor; vR = rest; vU = aUv; vPart = aPart; vBack = dot(normalize(aNor), normalize(vec3(0.15, sign(aPos.y) * 0.75, 0.62))); gl_Position = uVP * vec4(w, 1.0); }`,
`${HEAD}${LIGHT}
in vec3 vW, vN, vR; in vec2 vU; in float vBack; flat in float vPart; out vec4 o;
uniform vec3 uShirt, uTrim, uShorts, uSock, uBoot, uHair, uGlove; uniform sampler2D uBack, uSkinT, uCloth, uHairT, uBootT; uniform float uMood, uKeeper;
/** The surface turned by a picture of slopes, with no tangents in the mesh: from how the picture runs across the screen. */
vec3 sloped(vec3 n, vec3 p, vec2 uv, vec2 s) {
  vec3 dx = dFdx(p), dy = dFdy(p); vec2 ux = dFdx(uv), uy = dFdy(uv); vec3 a = cross(dy, n), b = cross(n, dx), t = a * ux.x + b * uy.x, q = a * ux.y + b * uy.y;
  float k = inversesqrt(max(max(dot(t, t), dot(q, q)), 1e-12)); return normalize(n + (t * s.x - q * s.y) * k);
}
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vW), p = vR, c; float rough = 0.9, spec = 0.04, wrap = 0.0, dim = 1.0, far = distance(uEye, vW), fine = 1.0 - smoothstep(5.0, 14.0, far);
  if (!gl_FrontFacing) n = -n;
  vec3 skin = texture(uSkinT, vU).rgb, fold = texture(uCloth, vU).rgb; vec2 tilt = (fold.rg - 0.5) * 2.0; float alpha = 1.0;
  bool bare = vPart < 0.5 || vPart > 8.5 || (vPart > 7.5 && uKeeper < 0.5);
  if (bare) {
    c = pow(skin, vec3(2.0)) * 0.86; rough = 0.5; spec = 0.032; wrap = 0.55;
    // (pores: too small for the picture)
    n = normalize(n + (vec3(noise(vU * 900.0), noise(vU * 900.0 + 31.0), noise(vU * 900.0 + 77.0)) - 0.5) * 0.16 * fine);
  } else if (vPart < 1.5) {
    c = lin(uShirt); dim = mix(0.35, 1.0, fold.b);
    float arm = step(0.215, abs(p.y)), side = smoothstep(0.016, 0.011, abs(p.x + 0.01)) * step(0.1, abs(p.y)) * step(p.z, 1.38) * (1.0 - arm);
    float out_ = length(vec2(abs(p.y) - 0.206, p.z - 1.49)); c = mix(c, lin(uTrim), max(side, arm * smoothstep(0.158, 0.162, out_)));
    vec2 u = p.x < -0.01 ? vec2(0.5 - p.y / 0.3, 1.0 - (p.z - 1.13) / 0.36) : vec2(0.5 + (p.y - 0.085) / 0.11, 1.0 - (p.z - 1.36) / 0.13);
    vec2 t = texture(uBack, u, -0.5).rg; if (u.x > 0.02 && u.x < 0.98 && u.y > 0.02 && u.y < 0.98) { c = mix(c, lin(uTrim) * 0.25, t.g); c = mix(c, vec3(0.86), t.r); }
    n = sloped(n, vW, vU, tilt * 2.9); c *= 0.9 + 0.2 * fine * noise(vU * 1500.0); rough = 0.82; spec = 0.03; wrap = -0.5;
  } else if (vPart < 2.5) {
    c = lin(uShorts); dim = mix(0.5, 1.0, fold.b); c = mix(c, lin(uTrim), smoothstep(0.014, 0.009, abs(p.x + 0.005)) * step(0.11, abs(p.y)));
    n = sloped(n, vW, vU, tilt * 2.4); c *= 0.92 + 0.16 * fine * noise(vU * 1300.0); rough = 0.7; spec = 0.035; wrap = -0.4;
  } else if (vPart < 3.5) { c = lin(uSock); c = mix(c, lin(uTrim), smoothstep(0.004, 0.0, abs(p.z - 0.475) - 0.012)); c *= 0.86 + 0.28 * fine * noise(vec2(atan(p.x, abs(p.y) - 0.13) * 34.0, p.z * 190.0)); rough = 0.95; spec = 0.02; wrap = -0.6; }
  else if (vPart < 4.5) {
    // The boot: the light and dark of a real one, in the team's colour; its laces and its sole as they come
    float l = texture(uBootT, vU).r; bool sock = vU.x > 0.76 && vU.y > 0.84, sole = vU.y < 0.29 && vU.x > 0.24, laces = abs(vU.x - 0.5) < 0.1 && vU.y > 0.49 && vU.y < 0.74;
    c = lin(uBoot) * (0.12 + 1.15 * l * l); if (laces) c = vec3(0.75) * (0.25 + l); if (sole) c = vec3(0.05) * (0.4 + l); rough = 0.45; spec = 0.045;
    if (sock) { c = lin(uSock) * (0.6 + 0.5 * l); rough = 0.95; spec = 0.02; }
  } else if (vPart < 5.5) { vec4 h = texture(uHairT, vU); float strand = noise(vec2(vU.x * 420.0 + vU.y * 130.0, vU.y * 60.0)); c = lin(uHair) * (0.25 + 4.5 * h.g * h.g * h.g + 0.9 * strand * strand); n = normalize(n + (vec3(strand, noise(vU * 190.0), noise(vU * 260.0 + 9.0)) - 0.5) * 0.9); h.a -= 0.3 * (1.0 - strand) * (1.0 - smoothstep(0.45, 0.95, h.a)); rough = 0.62; spec = 0.035; alpha = clamp((h.a - 0.35) / max(fwidth(h.a), 0.02) + 0.5, 0.0, 1.0); if (alpha < 0.05) discard; }
  else if (vPart < 6.5) {
    // The gloves: latex where it grips, a colour on the back with its seams, a strap round the wrist
    float back = smoothstep(0.02, 0.12, vBack);
    c = mix(vec3(0.8, 0.81, 0.77), lin(uGlove), back); c *= 0.86 + 0.28 * noise(vU * 700.0) * fine; rough = 0.75; spec = 0.04;
  } else if (vPart < 7.5) { float r = length((vU - 0.5) * vec2(1.0, 1.0)); c = mix(vec3(0.5, 0.46, 0.43), mix(vec3(0.075, 0.032, 0.012), vec3(0.16, 0.08, 0.03), noise(vec2(atan(vU.y - 0.5, vU.x - 0.5) * 9.0, 3.0))), smoothstep(0.235, 0.215, r)); c = mix(c, vec3(0.004), smoothstep(0.1, 0.085, r)); c *= 0.55; rough = 0.08; spec = 0.04; }
  else { c = lin(uTrim) * 1.1 + 0.01; c *= 0.85 + 0.3 * fine * noise(vU * 1400.0); rough = 0.7; spec = 0.05; n = normalize(n + (vec3(noise(p.yz * 40.0), noise(p.xz * 46.0), noise(p.xy * 42.0)) - 0.5) * 0.35); }
  vec3 s = shine(c, n, v, vW, rough, spec, wrap) * dim;
  o = vec4(tone(haze(s, vW)), alpha);
}`];
export const PLAYER_SHADE = [`${HEAD}${SKIN}void main() { ${BENT} gl_Position = uVP * vec4(w, 1.0); }`, `${HEAD}out vec4 o; void main() { o = vec4(1.0); }`];

const FLAT_VS = `${HEAD}
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec4 aCol; uniform mat4 uVP, uM; out vec3 vW, vN, vP; out vec4 vC;
void main() { vec4 w = uM * vec4(aPos, 1.0); vW = w.xyz; vP = aPos; vN = mat3(uM) * aNor; vC = aCol; gl_Position = uVP * w; }`;
export const SOLID = [FLAT_VS, `${HEAD}${LIGHT}
in vec3 vW, vN, vP; in vec4 vC; out vec4 o; uniform float uGloss, uGlow;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vW), c = lin(vC.rgb); if (uGlow > 0.0) { o = vec4(tone(haze(c * uGlow, vW)), 1.0); return; } o = vec4(tone(haze(shine(c, n, v, vW, mix(0.9, 0.2, uGloss), 0.03 + 0.3 * uGloss, 0.0), vW)), 1.0); }`];
export const SOLID_SHADE = [`${HEAD}layout(location = 0) in vec3 aPos; uniform mat4 uVP, uM; void main() { gl_Position = uVP * uM * vec4(aPos, 1.0); }`, PLAYER_SHADE[1]];

/**
 * The pitch: a photographed lawn read at two sizes, turned, so that it never shows it repeats; its own height lets the paint lie on the tips of the blades only. Mown stripes that shine one way
 * and the other, wear where goalkeepers stand, and a darker touch under who stands on it.
 */
export const PITCH = [`${HEAD}layout(location = 0) in vec3 aPos; uniform mat4 uVP; out vec3 vW; void main() { vW = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; out vec4 o; uniform vec4 uFeet[4]; uniform vec2 uGoal; uniform sampler2D uGrass, uSlope;
float line(float d, float w) { float a = fwidth(d) * 0.75 + 0.002; return 1.0 - smoothstep(w - a, w + a, abs(d)); }
float span(float x, float half_) { return step(abs(x), half_ + 0.05); }
void main() {
  vec2 q = vW.xy; vec3 v = normalize(uEye - vW); float far = distance(uEye, vW), near = 1.0 - smoothstep(6.0, 26.0, far), close = 1.0 - smoothstep(3.0, 11.0, far);
  float s = sin(q.y * 1.1424 + 0.35 + (noise(q * 0.6) - 0.5) * 0.12), mow = smoothstep(-0.05, 0.05, s), big = noise(q * 0.45) * 0.6 + noise(q * 1.7) * 0.4, mid = noise(q * 5.0);
  const mat2 T = mat2(0.8, 0.6, -0.6, 0.8); vec2 a = q / 1.35, b = T * q / 2.9 + 0.37;
  // (the blades stand up: what is nearer the eye is higher)
  float deep = (texture(uGrass, a).a - 0.5) * 0.02 * close; a += v.xy / max(v.z, 0.25) * deep / 1.35;
  vec4 g1 = texture(uGrass, a), g2 = texture(uGrass, b); vec3 photo = mix(g1.rgb, g2.rgb, 0.35 + 0.3 * mid); photo *= photo; float high = mix(g1.a, g2.a, 0.35);
  float lum = dot(photo, vec3(0.3, 0.6, 0.1)) / 0.115; vec3 c = mix(vec3(0.03, 0.073, 0.019), vec3(0.043, 0.096, 0.025), mow) * mix(1.0, lum, 0.35 + 0.5 * near) * (0.78 + 0.42 * big);
  c = mix(c, photo * vec3(0.62, 0.72, 0.6), 0.25 * near); c *= mix(1.0, 0.55 + 0.9 * high, near);
  float dry = smoothstep(0.55, 0.85, noise(q * 0.8 + 40.0)); c = mix(c, c * vec3(1.35, 1.1, 0.75), 0.3 * dry);
  float worn = exp(-dot((q - vec2(0.0, -0.45)) * vec2(0.55, 1.5), (q - vec2(0.0, -0.45)) * vec2(0.55, 1.5))) * 0.75 + exp(-dot((q - vec2(-0.25, -11.35)) * vec2(1.6, 1.1), (q - vec2(-0.25, -11.35)) * vec2(1.6, 1.1))) * 0.4;
  float earth = clamp(worn * (0.1 + 1.4 * smoothstep(0.35, 0.75, mid * 0.5 + big * 0.5)) * (1.5 - high), 0.0, 0.85); c = mix(c, vec3(0.115, 0.08, 0.045) * (0.5 + 0.9 * high), earth);
  float six = uGoal.x + 5.5, box = uGoal.x + 16.5, w = 0.055, L = line(q.y, w) * step(abs(q.x), 34.0);
  L = max(L, max(line(q.y + 5.5, w) * span(q.x, six), line(abs(q.x) - six, w) * step(-5.55, q.y) * step(q.y, 0.0)));
  L = max(L, max(line(q.y + 16.5, w) * span(q.x, box), line(abs(q.x) - box, w) * step(-16.55, q.y) * step(q.y, 0.0)));
  float r = length(q - vec2(0.0, -11.0)); L = max(L, line(r - 9.15, w) * step(q.y, -16.5)); L = max(L, 1.0 - smoothstep(0.1, 0.13, r));
  L = max(L, line(abs(q.x) - 34.0, w) * step(q.y, 0.0)); L = max(L, line(q.y + 52.5, w)); L = max(L, line(length(q - vec2(0.0, -52.5)) - 9.15, w));
  c = mix(c, vec3(0.6, 0.63, 0.6) * (0.55 + 0.6 * high), L * mix(0.86, smoothstep(0.22, 0.5, high + 0.12), near));
  float foot = 1.0; for (int i = 0; i < 4; i++) { vec2 d = q - uFeet[i].xy; foot *= 1.0 - uFeet[i].w * exp(-dot(d, d) / (uFeet[i].z * uFeet[i].z)); }
  vec2 sl = (texture(uSlope, a).rg - 0.5) * 1.5 * near; vec3 n = normalize(vec3(sl + vec2(0.0, (mow - 0.5) * 0.1), 1.0));
  vec3 l = shine(c, n, v, vW, 0.78, 0.022, -0.35) * foot * mix(1.0, texture(uSlope, a).b * 0.55 + 0.45, near);
  // (the blades lie one way and the other: a stripe shines toward who sees them from behind, more the lower he looks)
  l *= 1.0 + 0.24 * (mow * 2.0 - 1.0) * sign(v.y) * smoothstep(2.0, 12.0, far) * (1.0 - v.z);
  o = vec4(tone(haze(l, vW)), 1.0);
}`];
/**
 * The same pitch for a chip that does not draw the one above well (scene.js, judge): plainer each time, until it comes out green. The first keeps the light, the shadows and the lines, with no
 * photograph nor anything that could fail to be a number; the second is only stripes; the last, one green.
 */
export const PITCHES = [PITCH, [PITCH[0], `${HEAD}${LIGHT}
in vec3 vW; out vec4 o; uniform vec4 uFeet[4]; uniform vec2 uGoal;
float line(float d, float w, float a) { return 1.0 - smoothstep(w - a, w + a, abs(d)); }
void main() {
  vec2 q = vW.xy; float far = length(uEye - vW), a = 0.004 + far * 0.0011, mow = step(0.0, sin(q.y * 1.1424 + 0.35)), big = noise(q * 0.45) * 0.6 + noise(q * 1.7) * 0.4, fine = noise(q * 31.0) * 0.5 + noise(q * 13.0) * 0.5, w = 0.055;
  vec3 c = mix(vec3(0.03, 0.073, 0.019), vec3(0.043, 0.096, 0.025), mow) * (0.8 + 0.4 * big) * (0.7 + 0.6 * fine); float six = uGoal.x + 5.5, box = uGoal.x + 16.5, x = abs(q.x), field = step(q.y, 0.06);
  float L = line(q.y, w, a) * step(x, 34.0); L = max(L, line(q.y + 5.5, w, a) * step(x, six)); L = max(L, line(x - six, w, a) * step(-5.55, q.y) * field); L = max(L, line(q.y + 16.5, w, a) * step(x, box)); L = max(L, line(x - box, w, a) * step(-16.55, q.y) * field);
  float r = length(q - vec2(0.0, -11.0)); L = max(L, 1.0 - smoothstep(0.1, 0.13, r)); L = max(L, line(r - 9.15, w, a) * step(q.y, -16.5)); c = mix(c, vec3(0.6, 0.63, 0.6), L * 0.9);
  float foot = 1.0; for (int i = 0; i < 4; i++) foot *= 1.0 - uFeet[i].w * (1.0 - smoothstep(0.0, 1.0, length(q - uFeet[i].xy) / max(uFeet[i].z * 1.7, 0.05)));
  vec3 n = vec3(0.0, 0.0, 1.0), l = c * (vec3(0.16, 0.17, 0.2) + 2.0 * (uL0.z * lit0(vW, n) + uL1.z * 0.9 * lit1(vW, n)) + 0.5) * foot; float fog = clamp((far - 14.0) * 0.006, 0.0, 0.5);
  o = vec4(tone(mix(l, uHaze, fog)), 1.0);
}`], [PITCH[0], `#version 300 es
precision highp float; in vec3 vW; out vec4 o; uniform float uHdr;
void main() { vec3 c = fract(vW.y * 0.1818) < 0.5 ? vec3(0.07, 0.17, 0.045) : vec3(0.1, 0.22, 0.06); o = vec4(uHdr > 0.5 ? c : sqrt(c), 1.0); }`], [PITCH[0], `#version 300 es
precision highp float; out vec4 o; uniform float uHdr; void main() { vec3 c = vec3(0.085, 0.195, 0.05); o = vec4(uHdr > 0.5 ? c : sqrt(c), 1.0); }`]];
/** The pitch's sums one by one, to ask a chip which of them it does not answer with a number: [name, the sum]. */
export const ASKED = Object.entries({ place: 'vW', look: 'v', far: 'vec3(far)', mow: 'vec3(mow)', noise: 'vec3(big)', coords: 'vec3(a, 0.0)', photo: 'photo', height: 'vec3(high)', lum: 'vec3(lum)', worn: 'vec3(worn)', earth: 'vec3(earth)', lines: 'vec3(L)', colour: 'c', feet: 'vec3(foot)', slope: 'vec3(sl, 0.0)', normal: 'n', shadow0: 'vec3(lit0(vW, n))', shadow1: 'vec3(lit1(vW, n))', around: 'ambient(n)', mirror: 'ambient(reflect(-v, n))', lamp0: 'lamp(c, n, v, uL0, 1.0, 0.37, 0.022, -0.35)', lamp2: 'lamp(c, n, v, uL2, 1.0, 0.37, 0.022, -0.35)', light: 'l', haze: 'haze(l, vW)' });
export const QUESTIONS = [PITCH[0], PITCH[1].replace('uniform vec2 uGoal;', 'uniform vec2 uGoal; uniform int uAsk;').replace('o = vec4(tone(haze(l, vW)), 1.0);', `vec3 x = vec3(0.0); ${ASKED.map(([, sum], i) => `${i ? 'else ' : ''}if (uAsk == ${i}) x = ${sum};`).join(' ')}
  float m = max(abs(x.x), max(abs(x.y), abs(x.z))); bool sound = m >= 0.0 && m < 1.0e6; o = vec4(sound ? 1.0 : 0.0, any(isnan(x)) ? 1.0 : 0.0, any(isinf(x)) ? 1.0 : 0.0, sound ? clamp(m * 0.05, 0.0, 1.0) : 1.0);`)];

/** Blades of grass, thousands, round where the eye is near the ground. */
export const BLADES = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 aAt; uniform mat4 uVP; uniform vec3 uPatch; uniform float uTime; uniform vec4 uFeet[4]; out vec3 vW; out float vH, vR;
void main() { float a = aAt.z * 6.2832, h = 0.018 + 0.026 * aAt.w; vec2 at = uPatch.xy + aAt.xy * uPatch.z; float bent = 0.0; for (int i = 0; i < 4; i++) { vec2 d = at - uFeet[i].xy; bent = max(bent, uFeet[i].w * exp(-dot(d, d) / (uFeet[i].z * uFeet[i].z * 0.35))); }
  h *= 1.0 - 0.75 * bent; vec2 lean = vec2(cos(a * 3.0), sin(a * 5.0)) * 0.014 + vec2(0.0, sin(at.y * 1.1424 + 0.35) > 0.0 ? 0.012 : -0.012);
  vec3 w = vec3(at + vec2(cos(a), sin(a)) * aPos.x * 0.0034 + lean * aPos.z * aPos.z, aPos.z * h); vW = w; vH = aPos.z; vR = aAt.w; gl_Position = uVP * vec4(w, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; in float vH, vR; out vec4 o;
void main() { float mow = step(0.0, sin(vW.y * 1.1424 + 0.35)), r = length(vW.xy - vec2(0.0, -11.0)), white = max(1.0 - smoothstep(0.1, 0.13, r), 1.0 - smoothstep(0.05, 0.062, abs(vW.y)));
  vec3 c = mix(vec3(0.014, 0.033, 0.009), mix(vec3(0.036, 0.085, 0.02), vec3(0.08, 0.12, 0.035), vR), vH) * (0.8 + 0.35 * mow); c = mix(c, vec3(0.6, 0.64, 0.6) * (0.5 + 0.5 * vH), white * 0.85);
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

/** The steps people stand on, where nobody hides them. */
export const STAND = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; uniform mat4 uVP; out vec3 vW; out vec2 vU; void main() { vW = aPos; vU = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}${LIGHT}
in vec3 vW; in vec2 vU; out vec4 o;
void main() { float row = fract(vU.y), far = smoothstep(0.3, 1.0, fwidth(vU.y)), seat = step(0.15, fract(vU.x)) * step(row, 0.55); vec3 c = mix(mix(vec3(0.012, 0.013, 0.018), vec3(0.07, 0.008, 0.014), seat), vec3(0.035, 0.008, 0.012), far); o = vec4(tone(haze(c, vW)), 1.0); }`];
/**
 * The crowd: each person a sheet with a portrait of a real body (scene.js, portraits), standing in their place. Everybody has their own rhythm: still until something happens, then arms up or
 * clapping, each leap their own; now and then the flash of a phone.
 */
export const CROWD = [`${HEAD}layout(location = 0) in vec2 aPos; layout(location = 1) in vec4 aAt; layout(location = 2) in vec4 aWho; uniform mat4 uVP; uniform vec3 uRight; uniform float uTime; uniform vec2 uHype; out vec2 vU; out vec3 vW; out float vLight, vFlash;
void main() {
  float r = aAt.w, look = aWho.x, slow = aWho.y, keen = aWho.z, t = uTime * (0.8 + 0.5 * r) + r * 40.0, hype = look > 1.5 && look < 3.5 ? uHype.y : uHype.x, wild = smoothstep(keen * 0.75, keen * 0.75 + 0.2, hype), pose;
  if (wild < 0.5) pose = fract(t * 0.07) < 0.25 ? 1.0 : 0.0; else pose = slow < 0.5 ? (fract(t * 1.3) < 0.5 ? 2.0 : 3.0) : (fract(t * 2.9) < 0.5 ? 4.0 : 5.0);
  float leap = wild * step(slow, 0.5) * 0.3 * max(0.0, sin(t * 7.0)), sway = (0.02 + 0.05 * wild) * sin(t * 2.1);
  vec3 p = aAt.xyz + uRight * (aPos.x * 0.525 * aWho.w + sway * aPos.y) + vec3(0.0, 0.0, aPos.y * 2.1 * aWho.w + leap); vW = p; vU = vec2((look + aPos.x * 0.5 + 0.5) / 8.0, (pose + aPos.y) / 6.0);
  vLight = (0.36 + 0.4 * fract(r * 7.7)) * mix(1.0, 0.7, smoothstep(2.0, 9.0, aAt.z)); float n = floor(uTime * 5.0), f = fract(sin(r * 917.0 + n * 3.1) * 4375.5); vFlash = step(0.9992 - 0.0022 * max(uHype.x, uHype.y), f); gl_Position = uVP * vec4(p, 1.0); }`, `${HEAD}${LIGHT}
in vec2 vU; in vec3 vW; in float vLight, vFlash; out vec4 o; uniform sampler2D uFaces;
void main() { vec4 t = texture(uFaces, vU); vec2 k = vec2(fract(vU.x * 8.0) - 0.5, fract(vU.y * 6.0) - 0.74); float flash = vFlash * (1.0 - smoothstep(0.008, 0.028, length(k * vec2(0.5, 1.0)))); if (t.a < 0.4 && flash < 0.1) discard;
  vec3 c = t.rgb / max(t.a, 0.4); c *= c * 1.6 * vLight; o = vec4(tone(haze(c, vW) + vec3(26.0, 28.0, 32.0) * flash), 1.0); }`];
/** The night over the stand, lit from below. */
export const SKY = [`${HEAD}layout(location = 0) in vec2 aPos; out vec2 vP; void main() { vP = aPos; gl_Position = vec4(aPos, 0.99999, 1.0); }`, `${HEAD}${LIGHT}
in vec2 vP; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uLens;
void main() { vec3 d = normalize(uF + uR * vP.x * uLens.x + uU * vP.y * uLens.y); float z = max(d.z, 0.0); vec3 c = mix(uHaze * 0.9, vec3(0.004, 0.006, 0.018), smoothstep(0.0, 0.55, z)); c += vec3(0.008, 0.01, 0.016) * noise(d.xy / (z + 0.25) * 3.0 + uTime * 0.01) * smoothstep(0.05, 0.3, z); o = vec4(tone(c), 1.0); }`];
/** What only adds light: a lamp's glare, a streak behind the ball, turf kicked up (`uKind` 0, 1, 2). */
export const GLARE = [`${HEAD}layout(location = 0) in vec3 aPos; layout(location = 1) in vec2 aUv; layout(location = 2) in vec4 aCol; uniform mat4 uVP; out vec2 vU; out vec4 vC; void main() { vU = aUv; vC = aCol; gl_Position = uVP * vec4(aPos, 1.0); }`, `${HEAD}
in vec2 vU; in vec4 vC; out vec4 o; uniform float uKind;
void main() { float k; if (uKind < 0.5) { float r = length(vU); k = exp(-r * r * 26.0) * 1.2 + exp(-r * 5.5) * 0.32 + exp(-abs(vU.y) * 60.0) * exp(-abs(vU.x) * 3.6) * 0.35; k *= smoothstep(1.0, 0.6, r); } else if (uKind < 1.5) k = (1.0 - abs(vU.y)) * (1.0 - abs(vU.y)) * vU.x; else if (uKind < 2.5) k = step(length(vU), 0.7); else k = (1.0 - vU.y) * (1.0 - vU.y) * pow(max(1.0 - abs(vU.x), 0.0), 1.6) * smoothstep(0.0, 0.12, vU.y); bool solid = uKind > 1.5 && uKind < 2.5; o = vec4(vC.rgb * (solid ? 1.0 : k), vC.a * k); }`];

const WHOLE = `${HEAD}layout(location = 0) in vec2 aPos; out vec2 vT; void main() { vT = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
export const BRIGHT = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT; void main() { vec3 c = clamp(texture(uT, vT).rgb, 0.0, 16.0); float l = max(c.r, max(c.g, c.b)); o = vec4(c * max(l - 1.25, 0.0) / max(l, 0.001), 1.0); }`];
export const SOFT = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT; uniform vec2 uD; void main() { o = vec4(texture(uT, vT).rgb * 0.227 + (texture(uT, vT + uD * 1.385).rgb + texture(uT, vT - uD * 1.385).rgb) * 0.316 + (texture(uT, vT + uD * 3.231).rgb + texture(uT, vT - uD * 3.231).rgb) * 0.0703, 1.0); }`];
const DEPTH = `uniform highp sampler2D uZ; uniform vec2 uNearFar; float away(vec2 t) { float z = texture(uZ, t).r * 2.0 - 1.0; return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x)); }`;
/** Where little light gets in (ambient occlusion): how much of what surrounds each point stands nearer the eye than it. At half the size, then softened. */
export const CORNERS = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; ${DEPTH} uniform vec2 uLens; uniform vec2 uSize;
void main() { float d = away(vT); if (d > 32.0) { o = vec4(1.0); return; } float turn = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) * 6.2832, r = 0.42 / (d * uLens.y), sum = 0.0; r = min(r, 0.12);
  // (the surface's own slope, so that the ground does not shade itself)
  vec2 px = 1.0 / uSize; float dx = away(vT + vec2(px.x, 0.0)) - away(vT - vec2(px.x, 0.0)), dy = away(vT + vec2(0.0, px.y)) - away(vT - vec2(0.0, px.y)); if (abs(dx) > d * 0.04) dx = 0.0; if (abs(dy) > d * 0.04) dy = 0.0;
  for (int i = 0; i < 11; i++) { float k = (float(i) + 0.5) / 11.0, a = turn + float(i) * 2.39996; vec2 off = vec2(cos(a) * uSize.y / uSize.x, sin(a)) * r * k; float flat_ = d + (dx * off.x * uSize.x + dy * off.y * uSize.y) * 0.5, gap = flat_ - away(vT + off); sum += smoothstep(0.015, 0.16, gap) * (1.0 - smoothstep(0.45, 1.1, gap)); }
  o = vec4(vec3(1.0 - sum / 11.0), 1.0); }`];
/**
 * The picture put together, in light: its corners darkened, what is out of focus softened as a long lens does (uFocus: from where, how far on, and how much), its glow, then the film, the lens's darker
 * edges and a grain.
 */
export const FINAL = [WHOLE, `${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT, uA, uB, uSoft, uAo; uniform float uSeed, uFull; uniform vec3 uFocus; ${DEPTH} ${TONE}
void main() { vec3 c = texture(uT, vT).rgb; { float d = away(vT); if (uFull > 0.8) { float ao = texture(uAo, vT).r; c *= mix(1.0, ao * ao, 0.85 * (1.0 - smoothstep(14.0, 30.0, d))); } c = mix(c, texture(uSoft, vT).rgb, smoothstep(uFocus.x, uFocus.y, d) * uFocus.z); }
  c += texture(uA, vT).rgb * 0.16 + texture(uB, vT).rgb * 0.14; vec2 e = vT - 0.5; c *= 1.0 - 0.7 * dot(e, e); c = film(c); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.04); c += (1.0 - l) * (1.0 - l) * vec3(-0.004, 0.0, 0.014);
  c += (fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5) - 0.5) * 0.02 * (1.0 - 0.5 * l); o = vec4(c, 1.0); }`];
