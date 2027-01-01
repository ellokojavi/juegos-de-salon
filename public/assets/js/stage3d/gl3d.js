/**
 * Drift: a small WebGL 1 renderer of our own (docs/rally/path-2-3d.md, option A): 4×4 matrices, a
 * mesh builder for flat-shaded low-poly shapes, and one shader (a colour per vertex, one sun, fog).
 * No textures, no model files, no library. scene3d.js builds the world with it.
 *
 * The shader's light (the owner, 2026-11-27: «más definición»): a sky-and-ground ambient that tells
 * up from down, the sun, a glossy highlight and a rim of light for what shines (`shine`: the car's
 * paint, its glass), and a fine grain computed from the world position (`grain`: the ground, the road,
 * the leaves) so surfaces show texture without any texture.
 *
 * Axes are the engine's: x east, y north, and z up. Matrices are column-major Float32Arrays, as
 * WebGL wants them.
 */

/* ---------------- Matrices ---------------- */
export const mat4 = {
  create: () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  perspective(out, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect; out[5] = f; out[10] = (far + near) * nf; out[11] = -1; out[14] = 2 * far * near * nf;
    return out;
  },
  lookAt(out, [ex, ey, ez], [tx, ty, tz], [ux, uy, uz]) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * ex + xy * ey + xz * ez); out[13] = -(yx * ex + yy * ey + yz * ez); out[14] = -(zx * ex + zy * ey + zz * ez); out[15] = 1;
    return out;
  },
  multiply(out, a, b) {
    const r = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let rw = 0; rw < 4; rw++) {
      r[c * 4 + rw] = a[rw] * b[c * 4] + a[4 + rw] * b[c * 4 + 1] + a[8 + rw] * b[c * 4 + 2] + a[12 + rw] * b[c * 4 + 3];
    }
    out.set(r);
    return out;
  },
  /** A pose: moved to (x, y, z), turned `yaw` about z, then `pitch` about its y and `roll` about its x. */
  pose(out, x, y, z, yaw = 0, pitch = 0, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    // R = Rz(yaw) · Ry(pitch) · Rx(roll)
    out[0] = cy * cp; out[1] = sy * cp; out[2] = -sp; out[3] = 0;
    out[4] = cy * sp * sr - sy * cr; out[5] = sy * sp * sr + cy * cr; out[6] = cp * sr; out[7] = 0;
    out[8] = cy * sp * cr + sy * sr; out[9] = sy * sp * cr - cy * sr; out[10] = cp * cr; out[11] = 0;
    out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
    return out;
  },
};

/** '#rrggbb' → [r, g, b] from 0 to 1, darkened or lightened by `k`. */
export function rgb(hex, k = 1) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255 * k, ((n >> 8) & 255) / 255 * k, (n & 255) / 255 * k].map(v => Math.min(1, v));
}

/* ---------------- Meshes ---------------- */
/**
 * A growing list of triangles, each with its own normal (flat shading: no vertex is shared between
 * faces) and a colour [r, g, b, a?], or three, one per corner. `vertices()` packs it as 6 floats + 4 bytes per vertex.
 */
export class Mesh {
  /** `lift`: metres added to every z from now on (a prop stands on the ground's height: its own z stay from 0). */
  constructor() { this.p = []; this.c = []; this.lift = 0; this.round = 0; this.sway = null; this.part = 0; this.n = null; this.w = null; }
  /**
   * For the realistic light (realism.js), nothing without it: `round` (0 to 1) turns the light on a cone, a blob or a
   * rounded box round its sides instead of flat on each face; `sway` ({ z0, h, k }) lets what is added now move in the
   * wind, `k` at `h` m over `z0` and nothing at its foot. A vertex carries its sway as its normal's length, 1 to 2;
   * a person's (`part`: 0 the body, 1 the head, 2 and 3 the left and the right arm) says which part it is of the same way.
   */
  soft(a, b, c, col, na, nb, nc) {
    const t = this.p.length / 9;
    this.tri(a, b, c, col);
    if (this.round) (this.n ||= new Map()).set(t, [na, nb, nc, this.round]);
    return this;
  }
  get count() { return this.p.length / 9; }
  tri(a, b, c, col) {
    const l = this.lift;
    this.p.push(a[0], a[1], a[2] + l, b[0], b[1], b[2] + l, c[0], c[1], c[2] + l);
    if (this.sway) (this.w ||= new Map()).set(this.c.length, { ...this.sway, z0: this.sway.z0 + l });
    else if (this.part) (this.w ||= new Map()).set(this.c.length, { part: this.part });
    this.c.push(col);
    return this;
  }
  quad(a, b, c, d, col) { return this.tri(a, b, c, col).tri(a, c, d, col); }
  /** A box from its centre, half sizes and turn about z; `cols` is one colour, or [top, sides]. */
  box(x, y, z, hx, hy, hz, h, cols) {
    const [top, side] = Array.isArray(cols[0]) ? cols : [cols, cols];
    const c = Math.cos(h), s = Math.sin(h);
    const v = (a, b, u) => [x + c * a * hx - s * b * hy, y + s * a * hx + c * b * hy, z + u * hz];
    const P = [v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1), v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)];
    this.quad(P[4], P[5], P[6], P[7], top);
    this.quad(P[0], P[1], P[5], P[4], side); this.quad(P[1], P[2], P[6], P[5], side);
    this.quad(P[2], P[3], P[7], P[6], side); this.quad(P[3], P[0], P[4], P[7], side);
    return this;
  }
  /** A cone or a frustum with `n` sides around z: radius r0 at z0, r1 at z1 (0 is a point). */
  cone(x, y, z0, z1, r0, r1, n, col, twist = 0, lid = false) {
    for (let i = 0; i < n; i++) {
      const a0 = twist + i / n * Math.PI * 2, a1 = twist + (i + 1) / n * Math.PI * 2;
      const b0 = [x + Math.cos(a0) * r0, y + Math.sin(a0) * r0, z0], b1 = [x + Math.cos(a1) * r0, y + Math.sin(a1) * r0, z0];
      const t0 = [x + Math.cos(a0) * r1, y + Math.sin(a0) * r1, z1], t1 = [x + Math.cos(a1) * r1, y + Math.sin(a1) * r1, z1];
      const k = Math.hypot(z1 - z0, r0 - r1) || 1, side = a => [Math.cos(a) * (z1 - z0) / k, Math.sin(a) * (z1 - z0) / k, (r0 - r1) / k], n0 = side(a0), n1 = side(a1);
      if (r1 > 0) this.soft(b0, b1, t1, col, n0, n1, n1).soft(b0, t1, t0, col, n0, n1, n0); else this.soft(b0, b1, t0, col, n0, n1, side((a0 + a1) / 2));
      if (lid && r1 > 0) this.tri([x, y, z1], t0, t1, col);
    }
    return this;
  }
  /** A faceted blob: a squashed octahedron-like ball of `n` sides, for bushes and rocks. */
  blob(x, y, z, r, hz, n, col, twist = 0) {
    const ring = Array.from({ length: n }, (_, i) => { const a = twist + i / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + hz * 0.35]; });
    const top = [x, y, z + hz], bot = [x, y, z];
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const out = q => { const dx = (q[0] - x) / r, dy = (q[1] - y) / r, l = Math.hypot(dx, dy, 0.25); return [dx / l, dy / l, 0.25 / l]; };
      this.soft(a, b, top, col, out(a), out(b), [0, 0, 1]);
      this.soft(b, a, bot, col, out(b), out(a), [0, 0, -1]);
    }
    return this;
  }
  /** A box with its upright edges and its top rounded off, `n` sides: a head, a body, an arm (props3d.js, the people). */
  pill(x, y, z, hx, hy, hz, h, cols, n = 8) {
    const [top, side] = Array.isArray(cols[0]) ? cols : [cols, cols], c = Math.cos(h), s = Math.sin(h), cap = Math.min(hz * 0.6, Math.min(hx, hy) * 0.7);
    // (a squared circle: fuller than an ellipse, so it takes about the box's room)
    const at = (i, k, u) => { const a = (i + 0.5) / n * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), q = (C ** 4 + S ** 4) ** -0.25 * 0.96 * k; const a1 = C * q * hx, b1 = S * q * hy; return [x + c * a1 - s * b1, y + s * a1 + c * b1, z + u]; };
    const nor = (i, up) => { const a = (i + 0.5) / n * Math.PI * 2, nx = Math.cos(a) / hx, ny = Math.sin(a) / hy, l = Math.hypot(nx, ny) || 1, f = Math.sqrt(1 - up * up); return [(c * nx - s * ny) / l * f, (s * nx + c * ny) / l * f, up]; };
    for (let i = 0; i < n; i++) {
      const j = i + 1, a = at(i, 1, -hz), b = at(j, 1, -hz), d = at(i, 1, hz - cap), e = at(j, 1, hz - cap), f = at(i, 0.62, hz), g = at(j, 0.62, hz);
      this.soft(a, b, e, side, nor(i, 0), nor(j, 0), nor(j, 0)).soft(a, e, d, side, nor(i, 0), nor(j, 0), nor(i, 0));
      this.soft(d, e, g, top, nor(i, 0.35), nor(j, 0.35), nor(j, 0.9)).soft(d, g, f, top, nor(i, 0.35), nor(j, 0.9), nor(i, 0.9));
      this.soft(f, g, [x, y, z + hz], top, nor(i, 0.9), nor(j, 0.9), [0, 0, 1]);
    }
    return this;
  }
  /** Rounds the light over the whole mesh: at each corner, the faces that meet there under `crease` degrees share it (a car's panels, not its edges). */
  weld(crease = 40, k = 1) {
    const P = this.p, T = P.length / 9, F = [], at = new Map(), lim = Math.cos(crease * Math.PI / 180), key = o => `${Math.round(P[o] * 500)},${Math.round(P[o + 1] * 500)},${Math.round(P[o + 2] * 500)}`;
    for (let t = 0; t < T; t++) {
      const o = t * 9, u = [0, 1, 2].map(i => P[o + 3 + i] - P[o + i]), v = [0, 1, 2].map(i => P[o + 6 + i] - P[o + i]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      F.push({ n, l, d: l ? n.map(q => q / l) : [0, 0, 1] });
      for (let c = 0; c < 3; c++) { const q = key(o + c * 3); (at.get(q) || at.set(q, []).get(q)).push(t); }
    }
    this.n ||= new Map();
    for (let t = 0; t < T; t++) {
      const d = F[t].d;
      this.n.set(t, [...[0, 1, 2].map(c => {
        const s = [0, 0, 0];
        for (const q of at.get(key(t * 9 + c * 3))) if (F[q].d[0] * d[0] + F[q].d[1] * d[1] + F[q].d[2] * d[2] > lim) for (let i = 0; i < 3; i++) s[i] += F[q].n[i];
        const l = Math.hypot(...s); return l ? s.map(q => q / l) : d;
      }), k]);
    }
    return this;
  }
  /** Interleaved: x y z nx ny nz (floats) then r g b a (bytes); 28 bytes a vertex. */
  vertices() {
    const n = this.p.length / 3, buf = new ArrayBuffer(n * 28), f = new Float32Array(buf), u = new Uint8Array(buf);
    for (let t = 0; t < n / 3; t++) {
      const o = t * 9, P = this.p;
      const ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2];
      const vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      // One colour a face, or one per corner ([c0, c1, c2]: a puff that fades to its rim)
      const each = Array.isArray(this.c[t][0]), round = this.n?.get(t), sway = this.w?.get(t);
      for (let k = 0; k < 3; k++) {
        const v = t * 3 + k, col = each ? this.c[t][k] : this.c[t];
        let ax = nx, ay = ny, az = nz;
        if (round) {
          const q = round[k], m = round[3];
          ax = nx * (1 - m) + q[0] * m; ay = ny * (1 - m) + q[1] * m; az = nz * (1 - m) + q[2] * m;
          const s = Math.hypot(ax, ay, az) || 1; ax /= s; ay /= s; az /= s;
        }
        if (sway) { const w = 1 + (sway.part ? sway.part / 4 : sway.k * Math.min(1, Math.max(0, (P[o + k * 3 + 2] - sway.z0) / sway.h)) ** 1.5); ax *= w; ay *= w; az *= w; }
        f.set([P[o + k * 3], P[o + k * 3 + 1], P[o + k * 3 + 2], ax, ay, az], v * 7);
        u.set([col[0] * 255, col[1] * 255, col[2] * 255, (col[3] ?? 1) * 255], v * 28 + 24);
      }
    }
    return { data: buf, count: n };
  }
}

/* ---------------- The shader ---------------- */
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
/** The grain's noise. */
const NOISE = `// (no sin: a phone's GPU takes sin of a large number roughly, and the grain went flat and dark where the
// world's coordinates were large, the left half of the road at the start, x < 0, on a tester's phone,
// 2026-12-02. The lattice wraps every 289 cells, so the hash only ever sees small numbers, seamlessly)
float hash(vec2 p) {
  p = mod(p, 289.0);
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;
export const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uFogColour; uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uSky; uniform vec3 uGround;
uniform float uLit; uniform float uShine; uniform float uGrain;
varying vec4 vCol; varying float vFog; varying vec3 vNor; varying vec3 vW;
${NOISE}void main() {
  vec3 n = normalize(vNor);
  vec3 col = vCol.rgb;
  // The grain: two scales of noise in the world, strongest on what faces up, gone in the fog
  if (uGrain > 0.0) {
    // (the world's own position, not wrapped: a wrap at 4096 m cut the grain along x = 0, through the start)
    vec2 q = vW.xy;
    float g = noise(q * 7.3) * 0.35 + noise(q * 2.1) * 0.35 + noise(q * 0.45) * 0.3;
    col *= 1.0 + (g - 0.5) * 0.42 * uGrain * (0.4 + 0.6 * abs(n.z)) * (1.0 - vFog);
  }
  // Ambient from the sky above and the ground below, then the sun
  vec3 amb = mix(uGround, uSky, n.z * 0.5 + 0.5);
  float sun = max(dot(n, uSun), 0.0);
  vec3 lit = col * (amb + vec3(0.62) * sun);
  // What shines: a highlight where the sun reflects to the eye, and a rim at grazing angles
  if (uShine > 0.0) {
    vec3 v = normalize(uEye - vW);
    float spec = pow(max(dot(n, normalize(uSun + v)), 0.0), 48.0);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    lit += vec3(spec * 0.9 + rim * 0.18) * uShine;
  }
  vec3 c = mix(col, lit, uLit);
  gl_FragColor = vec4(mix(c, uFogColour, vFog * vFog), vCol.a);
}`;
// The sky: a gradient over the whole screen, from the horizon's colour up
const SKY_VS = `attribute vec2 aPos; varying float vY; void main() { vY = aPos.y; gl_Position = vec4(aPos, 0.9999, 1.0); }`;
const SKY_FS = `precision mediump float; uniform vec3 uTop; uniform vec3 uLow; uniform float uHorizon; varying float vY;
void main() { gl_FragColor = vec4(mix(uLow, uTop, smoothstep(uHorizon, 1.0, vY)), 1.0); }`;

export function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, a = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const { name } = gl.getActiveAttrib(p, i); a[name] = gl.getAttribLocation(p, name); }
  return { p, u, a };
}

/**
 * The renderer on `canvas`, or null when the phone has no WebGL. `lost`/`restored` are called when
 * the phone takes the context away and gives it back (every buffer must then be built again). `two` asks for
 * WebGL 2 first (realism.js, its post pass); WebGL 1 does for the rest.
 */
export function renderer(canvas, { lost = () => {}, restored = () => {}, two = false } = {}) {
  const opts = { antialias: true, alpha: false, depth: true, powerPreference: 'default' };
  let gl = null;
  try { gl = (two && canvas.getContext('webgl2', opts)) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts); } catch (_) { gl = null; }
  if (!gl) return null;
  let prog, sky, skyBuf;
  function setup() {
    prog = compile(gl, VS, FS);
    sky = compile(gl, SKY_VS, SKY_FS);
    skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);   // a second pass over the same faces still draws (the ghost: its depth first, then its colour)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  try { setup(); } catch (_) { return null; }
  const onLost = e => { e.preventDefault(); lost(); };
  const onBack = () => { setup(); restored(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  /** A buffer on the GPU from a Mesh (static) or for vertices written every frame (dynamic). */
  function buffer(mesh, dynamic = false) {
    const b = { buf: gl.createBuffer(), count: 0 };
    if (mesh) upload(b, mesh, dynamic);
    return b;
  }
  function upload(b, mesh, dynamic = true) {
    const { data, count } = mesh.vertices();
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    b.count = count;
  }
  const IDENTITY = mat4.create();
  const WHITE = [1, 1, 1, 1];
  let frameState = null;

  return {
    gl, buffer, upload,
    get lost() { return gl.isContextLost(); },
    /** Clears to the sky and sets what every draw of this frame shares. */
    begin({ vp, eye, sun, fog, fogColour, skyTop, horizon = 0, ambient = [[0.62, 0.64, 0.7], [0.42, 0.4, 0.36]] }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(fogColour[0], fogColour[1], fogColour[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // The sky, behind everything
      gl.useProgram(sky.p);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
      gl.enableVertexAttribArray(sky.a.aPos);
      gl.vertexAttribPointer(sky.a.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(sky.u.uTop, skyTop); gl.uniform3fv(sky.u.uLow, fogColour); gl.uniform1f(sky.u.uHorizon, horizon);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true);
      gl.disableVertexAttribArray(sky.a.aPos);
      // The world's program
      gl.useProgram(prog.p);
      gl.uniformMatrix4fv(prog.u.uVP, false, vp);
      gl.uniform3fv(prog.u.uEye, eye);
      gl.uniform3fv(prog.u.uSun, sun);
      gl.uniform3fv(prog.u.uSky, ambient[0]); gl.uniform3fv(prog.u.uGround, ambient[1]);
      gl.uniform2fv(prog.u.uFog, fog);
      gl.uniform3fv(prog.u.uFogColour, fogColour);
      gl.enableVertexAttribArray(prog.a.aPos); gl.enableVertexAttribArray(prog.a.aNor); gl.enableVertexAttribArray(prog.a.aCol);
      frameState = { boundM: null };
    },
    /**
     * Draws a buffer with a model matrix (null: as built), a tint, lit or not, how glossy and how grainy,
     * writing depth or not, writing colour or not (`colour: false` lays only its depth, so a see-through
     * body drawn again over it shows only its nearest faces), and how much the fog takes it (`fog`: 0 for
     * the far backdrop, its haze already in its colours).
     */
    draw(b, { m = null, tint = WHITE, lit = 1, shine = 0, grain = 0, depth = true, colour = true, fog = 1 } = {}) {
      if (!b || !b.count) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      gl.vertexAttribPointer(prog.a.aPos, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(prog.a.aNor, 3, gl.FLOAT, false, 28, 12);
      gl.vertexAttribPointer(prog.a.aCol, 4, gl.UNSIGNED_BYTE, true, 28, 24);
      const mm = m || IDENTITY;
      if (frameState.boundM !== mm || m) { gl.uniformMatrix4fv(prog.u.uM, false, mm); frameState.boundM = mm; }
      gl.uniform4fv(prog.u.uTint, tint.length === 4 ? tint : [...tint, 1]);
      gl.uniform1f(prog.u.uLit, lit);
      gl.uniform1f(prog.u.uShine, shine);
      gl.uniform1f(prog.u.uGrain, grain);
      gl.uniform1f(prog.u.uFogK, fog);
      if (!depth) gl.depthMask(false);
      if (!colour) gl.colorMask(false, false, false, false);
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
      if (!depth) gl.depthMask(true);
      if (!colour) gl.colorMask(true, true, true, true);
    },
    /** Forgets the depth drawn so far: what comes next is drawn over it (the backdrop is behind everything). */
    clearDepth() { gl.clear(gl.DEPTH_BUFFER_BIT); },
    free(b) { if (b) gl.deleteBuffer(b.buf); },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
    },
  };
}
