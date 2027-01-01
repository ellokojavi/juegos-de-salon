/**
 * Twelve Yards: the stadium at night, drawn (WebGL 2). Built on Derrape's renderer: its meshes, matrices and shader loader
 * (assets/js/stage3d/gl3d.js), its noise and the governor that steps the quality down on a phone that cannot keep up
 * (realism.js). Its own here: the
 * footballers (players.js, body.js) and a crowd of thousands made of their portraits, the floodlights with two shadows each, the pitch, the net and the ball (shaders.js).
 *
 *   createScene(canvas, { quiet }) → null without WebGL 2, or
 *     frame(S, dt)     draws S: { view: 'shooter' | 'keeper', play, kicker, guard, kits, hype, now }
 *     at(x, y)         the place of the goal's plane under a point of the canvas, px → { x, z }
 *     see(p)           where a place of the world is on the canvas, px
 *     fit()            after the canvas changes size
 */
import { mat4, Mesh, rgb, compile } from '../../assets/js/stage3d/gl3d.js';
import { pacer, dots, DOTS } from '../../assets/js/stage3d/realism.js';
import { GOAL, BALL, KEEPER, netAt } from './flight.js';
import { CROWD } from './rules.js';
import { skeleton, standing, BONES } from './body.js';
import * as X from './shaders.js';

const NEAR = 0.3, FAR = 240, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
/** Where the light comes from: the two banks that cast shadows (behind the shooter, behind the goal), and two that only light. */
const LAMPS = [[-0.5, -0.66, 0.62], [0.52, 0.6, 0.66], [0.62, -0.55, 0.55], [-0.6, 0.55, 0.6]].map(unit);
const HAZE = [0.03, 0.045, 0.085];
/** What each level of quality draws (realism.js `pacer` steps down through them; the first, with no crowd and few dots, is only for what cannot draw at all well, `keepUp`): `scale`, at most how many pixels a CSS px. */
const TIERS = [
  { scale: 0.6, shade: 0, post: false, grass: 0, crowd: 0 },
  { scale: 1.1, shade: 0, post: false, grass: 0, crowd: 3000 },
  { scale: 1.35, shade: 1, post: false, grass: 5000, crowd: 9000 },
  { scale: 1.35, shade: 1, post: true, corners: false, grass: 9000, crowd: 12000 },
  { scale: 1.7, shade: 1, post: true, corners: true, grass: 22000, crowd: 20000 },
];

/** The two places the eye sees a kick from. `half`: metres of the goal's plane the picture is wide each way. */
export const VIEWS = {
  shooter: { eye: [-0.12, -19, 2.35], to: [0, 0, 0.1], half: 3.9, plane: 0, focus: [22, 32, 0.8] },
  // (just behind his shoulders, under the bar and over his head: near enough to read the kicker's hips, and lower he hid the ball on its spot from whoever has to save it)
  keeper: { eye: [0, 1.95, 2.3], to: [0, -11, -1.0], half: 0.86, plane: 0, focus: [19, 55, 0.7] },
  // The replay's: set for each one (`stage`)
  again: { eye: [0, 4.4, 1.2], to: [0, 0, 1], half: 1.7, plane: 0, focus: [14, 26, 0.9] },
  // The cover's stage is wide and low: from nearer, between the ball and the bar
  cover: { eye: [-0.5, -18.2, 2.5], to: [0, 0, 0.05], tall: 0.165, plane: 0, focus: [22, 32, 0.8] },
};

export function createScene(canvas, { quiet = false, level = null, players } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false }) || canvas.getContext('webgl2');
  if (!gl) return null;
  // Light above white, kept as it is until the film: where the phone can draw to such a picture
  let hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  /** What this phone did not take, in its driver's own words: the game goes on without it, and says so. */
  const notes = [];
  const pace = pacer(level ?? TIERS.length - 2, { fixed: level !== null });
  let P, B, T = null, crowd = null;
  /**
   * The level drawn: what the governor says, or less. It takes a frame of over 250 ms for a pause, not for a slow one, so a phone (or a test's machine, which
   * draws with no graphics card) that slow would stay at the top for good: three such frames in a row and this lowers it, a level each time.
   */
  let most = TIERS.length - 1, slow = 0;
  // A machine with no graphics card draws with its processor: the plainest picture from the first frame
  { const x = level === null && gl.getExtension('WEBGL_debug_renderer_info'); if (x && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL))) most = 0; }
  const tier = () => Math.min(pace.tier + 1, most);
  function keepUp(ms) {
    pace.frame(ms);
    if (level !== null || !(ms > 0)) return;
    slow = ms > 110 && ms < 4000 ? slow + 1 : 0;
    if (slow >= 3 && tier() > 0) { most = tier() - 1; slow = 0; }
  }

  /* ---------------- What is built once ---------------- */
  const buffer = (data, target = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, use); return b; };
  /** A list of vertices with its attributes [[place, size, type, normalised, offset]…], ready to draw. */
  const shape = (data, stride, attrs, count, { index = null, use } = {}) => {
    const a = gl.createVertexArray(); gl.bindVertexArray(a);
    const buf = buffer(data, gl.ARRAY_BUFFER, use);
    for (const [at, size, type, norm, off] of attrs) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, type, norm, stride, off); }
    if (index) buffer(index, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { a, buf, count, index: !!index };
  };
  const F = gl.FLOAT, U = gl.UNSIGNED_BYTE, SOLID = [[0, 3, F, false, 0], [1, 3, F, false, 12], [2, 4, U, true, 24]];
  const solid = mesh => { const v = mesh.vertices(); return shape(v.data, 28, SOLID, v.count); };
  const draw = s => { gl.bindVertexArray(s.a); if (s.index) gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_SHORT, 0); else gl.drawArrays(gl.TRIANGLES, 0, s.count); };
  const flat = list => new Float32Array(list.flat(Infinity));
  /** A quad of [pos, uv] corners for a surface that only needs a place and a picture's coordinates. */
  const sheet = quads => shape(flat(quads.map(([a, b, c, d]) => [a, b, c, a, c, d])), 20, [[0, 3, F, false, 0], [1, 2, F, false, 12]], quads.length * 6);
  const texture = (w, h, paint, { repeat = false } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  const ROWS = 15, TREAD = 0.86, RISE = 0.44, FRONT = 7.6, FLOOR = 1.05;
  function goalMesh() {
    const m = new Mesh(), white = [0.95, 0.95, 0.96], r = GOAL.post, h = GOAL.half + r, n = 14;
    /** A round bar between two places. */
    const bar = (a, b, rr, col) => { const d = unit([0, 1, 2].map(i => b[i] - a[i])), s = unit(Math.abs(d[2]) > 0.9 ? [d[2], 0, -d[0]] : [d[1], -d[0], 0]), u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
      for (let i = 0; i < n; i++) { const p = k => { const t = k / n * TAU, o = [0, 1, 2].map(j => s[j] * Math.cos(t) + u[j] * Math.sin(t)); return [a.map((v, j) => v + o[j] * rr), b.map((v, j) => v + o[j] * rr), o]; }, [a0, b0, o0] = p(i), [a1, b1, o1] = p(i + 1); m.round = 1; m.soft(a0, b1, b0, col, o0, o1, o0); m.soft(a0, a1, b1, col, o0, o1, o1); } m.round = 0; };
    for (const s of [-1, 1]) { bar([s * h, 0, 0], [s * h, 0, GOAL.high + r], r, white); bar([s * h, 0.02, GOAL.high + r], [s * h, netAt(GOAL.high), GOAL.high + 0.02], 0.022, [0.5, 0.52, 0.55]); bar([s * h, netAt(GOAL.high), GOAL.high], [s * h, GOAL.deep, 0], 0.022, [0.5, 0.52, 0.55]); }
    bar([-h - r, 0, GOAL.high + r], [h + r, 0, GOAL.high + r], r, white); bar([-h, GOAL.deep, 0.02], [h, GOAL.deep, 0.02], 0.022, [0.5, 0.52, 0.55]);
    return m;
  }
  function netMesh() {
    const v = [], H = GOAL.half + 0.03, Z = GOAL.high + 0.03, grid = (nu, nv, at) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = (a, b) => at(a / nu, b / nv), A = q(i, j), C = q(i + 1, j), D = q(i + 1, j + 1), E = q(i, j + 1); v.push(A, C, D, A, D, E); } };
    const hold = (...e) => Math.min(1, ...e.map(x => x * 2.2));
    // Back, roof and the two sides: [place, outward, [u, v, how free it hangs]]
    grid(28, 12, (a, b) => { const x = (a * 2 - 1) * H, z = b * Z; return [x, netAt(z), z, 0, 1, 0.3, x, z * 1.06, hold(H - Math.abs(x), z + 0.1, Z - z + 0.1)]; });
    grid(28, 5, (a, b) => { const x = (a * 2 - 1) * H, y = b * netAt(Z); return [x, y, Z, 0, 0, 1, x, y, hold(H - Math.abs(x), y, netAt(Z) - y)]; });
    for (const s of [-1, 1]) grid(8, 10, (a, b) => { const z = b * Z, y = a * netAt(z); return [s * H, y, z, s, 0, 0, y, z, hold(y, netAt(z) - y, z + 0.1, Z - z)]; });
    return shape(flat(v), 36, [[0, 3, F, false, 0], [1, 3, F, false, 12], [2, 3, F, false, 24]], v.length);
  }
  function standMesh() {
    const m = new Mesh(), step = [0.1, 0.11, 0.14], dark = [0.06, 0.065, 0.085], seat = [[0.42, 0.06, 0.1], [0.34, 0.05, 0.09]];
    m.box(0, FRONT - 0.25, FLOOR / 2, 40, 0.1, FLOOR / 2, 0, [0.16, 0.17, 0.2]);
    for (let r = 0; r < ROWS; r++) { const y = FRONT + r * TREAD, z = FLOOR + r * RISE; m.box(0, y + TREAD / 2, z - 0.3, 40, TREAD / 2, 0.3, 0, [step, dark]); for (let x = -12; x <= 12; x += 0.56) m.box(x, y + TREAD * 0.8, z + 0.3, 0.21, 0.04, 0.24, 0, seat[(r + Math.round(x / 0.56)) & 1]); }
    const back = FRONT + ROWS * TREAD, top = FLOOR + ROWS * RISE;
    // The gap under the second tier, with its lit doorways, and the roof with its beam of lamps
    m.box(0, back + 1.4, top + 1.1, 60, 0.3, 1.5, 0, [0.09, 0.1, 0.13]); m.box(0, back + 0.6, top + 2.75, 60, 1.4, 0.22, 0, [0.2, 0.21, 0.26]);
    m.box(0, 36, 22.6, 62, 15, 0.3, 0, [0.05, 0.055, 0.07]); m.box(0, 20.8, 22.1, 62, 0.35, 0.55, 0, [0.16, 0.17, 0.21]);
    for (const s of [-1, 1]) { m.box(s * 46, -26, 18.5, 13, 62, 0.3, 0, [0.05, 0.055, 0.07]); m.box(s * 33.4, -26, 18, 0.35, 62, 0.5, 0, [0.16, 0.17, 0.21]); }
    m.box(0, -100, 21, 62, 13, 0.3, 0, [0.05, 0.055, 0.07]); m.box(0, -86.8, 20.5, 62, 0.35, 0.6, 0, [0.16, 0.17, 0.21]);
    // The dugouts' line and the far goal, so that the other end is a pitch too
    for (const s of [-1, 1]) m.box(s * 3.26, -105, 1.22, 0.06, 0.06, 1.22, 0, [0.9, 0.9, 0.92]); m.box(0, -105, 2.5, 3.3, 0.06, 0.06, 0, [0.9, 0.9, 0.92]);
    return m;
  }
  /** The lamps on the roofs' edges: [x, y, z, size]. */
  const LIGHTS = [...[-21, -12.5, -4.2, 4.2, 12.5, 21].map(x => [x, 20.3, 21.7, 3.2]), ...[-36, -24, -12, 0, 12, 24, 36].map(x => [x, -86.2, 20, 6.5]), ...[-1, 1].flatMap(s => [-70, -52, -34, -16].map(y => [s * 32.9, y, 17.6, 4.6]))];
  function lampMesh() { const m = new Mesh(); for (const [x, y, z] of LIGHTS) { const side = Math.abs(x) > 32 && y > -80; for (let i = -2; i <= 2; i++) m.box(side ? x : x + i * 0.62, side ? y + i * 0.62 : y, z, side ? 0.08 : 0.26, side ? 0.26 : 0.08, 0.24, 0, [1, 0.98, 0.92]); } return m; }
  function ballMesh() {
    const v = [], n = 36, k = 24, p = (i, j) => { const a = i / n * TAU, b = j / k * Math.PI; return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]; }, one = q => v.push([...q.map(x => x * BALL), ...q, 0]);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) for (const q of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) one(p(...q));
    return shape(flat(v), 28, SOLID, v.length);
  }
  /** The stands painted from afar: a slope with its seats as coordinates, half a metre a seat. */
  function standsSheet() {
    const q = [], slope = (a, b, c, d, w, h) => q.push([[...a, 0, 0], [...b, w / 0.52, 0], [...c, w / 0.52, h / 0.8], [...d, 0, h / 0.8]]);
    slope([-60, 21.6, 10.6], [60, 21.6, 10.6], [60, 36, 21], [-60, 36, 21], 120, 18);
    for (const s of [-1, 1]) { slope([s * 35.5, 8, 1.3], [s * 35.5, -88, 1.3], [s * 46, -88, 9], [s * 46, 8, 9], 96, 13); slope([s * 46.5, 8, 10.6], [s * 46.5, -88, 10.6], [s * 57, -88, 18], [s * 57, 8, 18], 96, 13); }
    slope([-60, -109, 1.3], [60, -109, 1.3], [60, -97 - 24, 9], [-60, -97 - 24, 9], 120, 14); slope([-60, -121, 10.6], [60, -121, 10.6], [60, -135, 20], [-60, -135, 20], 120, 17);
    return sheet(q);
  }
  function boardsSheet() {
    const q = [], board = (a, b, h, n) => q.push([[...a, 0, 0, 1], [...b, 0, n, 1], [...b, h, n, 0], [...a, h, 0, 0]].map(([x, y, z, u, v]) => [x, y, z, u, v]));
    board([-26, 5.1], [26, 5.1], 0.95, 3.4); for (const s of [1, -1]) board(...(s > 0 ? [[30.5, 5], [30.5, -84]] : [[-30.5, -84], [-30.5, 5]]), 0.95, 6); board([30.5, -107], [-30.5, -107], 1.0, 4);
    return sheet(q);
  }

  /** Eight people in six poses each, drawn once with the footballers' own bodies on a picture with nothing behind: what every one of the crowd is a copy of. */
  function portraits() {
    const cw = 128, ch = 256, W_ = cw * 8, H_ = ch * 6, t = gl.createTexture(), f = gl.createFramebuffer(), m = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, W_, H_); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, m); for (const [b, format, spot] of [[c, gl.RGBA8, gl.COLOR_ATTACHMENT0], [d, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, W_, H_); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, spot, gl.RENDERBUFFER, b); }
    gl.viewport(0, 0, W_, H_); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const keep = { eye: cam.eye, S: S_, vp: new Float32Array(vp) }, leg = o => ({ f: 0.06, k: 0.1, o }), stand = { x: 0, y: 0, z: standing(leg(0), leg(0)), yaw: -Math.PI / 2, legL: leg(0.08), legR: leg(0.06) };
    const POSES = [
      { ...stand, armL: { f: 0.1, o: 0.12, e: 0.35 }, armR: { f: 0.05, o: 0.14, e: 0.3 } }, { ...stand, waist: [0.05, 0.1, 0], armL: { f: 0.75, o: -0.1, e: 1.7, i: 0.75 }, armR: { f: 0.7, o: -0.1, e: 1.75, i: 0.75 } },
      { ...stand, waist: [-0.08, 0, 0], head: [-0.12, 0, 0], armL: { f: 2.75, o: -0.3, e: 0.2 }, armR: { f: 2.6, o: -0.4, e: 0.35 } }, { ...stand, waist: [-0.03, 0.12, 0], head: [-0.1, 0, 0], armL: { f: 2.45, o: -0.5, e: 0.55 }, armR: { f: 2.85, o: -0.2, e: 0.15 } },
      { ...stand, armL: { f: 0.7, o: 0.1, e: 1.3, i: 0.2 }, armR: { f: 0.7, o: 0.1, e: 1.3, i: 0.2 } }, { ...stand, armL: { f: 0.75, o: -0.02, e: 1.3, i: 0.62 }, armR: { f: 0.75, o: -0.02, e: 1.3, i: 0.62 } },
    ];
    const team = CROWD, LOOKS = [[team[0], '#f5f5f5', 0, '#1d1611'], [team[0], '#f5f5f5', 1, '#15130f'], [team[1], '#1b2340', 1, '#15130f'], [team[1], '#1b2340', 0, '#4a3020'], ['#e6e6e4', '#8a8f99', 0, '#2f2118'], ['#20252f', '#20252f', 0, '#8a6a3c'], ['#2b4a7c', '#2b4a7c', 1, '#15130f'], ['#5d6650', '#5d6650', 0, '#1d1611']];
    S_ = { now: 0 }; cam.eye = [0, -40, 1.2]; posting = false; const u = tell(P.player), bones = new Float32Array(BONES * 16); gl.uniform1f(u.uShade, 0); gl.uniform1f(u.uHdr, 0);
    LOOKS.forEach(([shirt, trim, who, hair], i) => POSES.forEach((pose, k) => {
      skeleton({ ...pose, who }, bones);
      // (a flat view from the front, his feet at the foot of his square: 1.05 m wide, 2.1 m tall... and his arms up need a little more)
      const sx = 2 / (1.05 * 8), sz = 2 / (2.1 * 6), cx = (i + 0.5) / 4 - 1, cz = k / 3 - 1; gl.uniformMatrix4fv(u.uVP, false, new Float32Array([sx * 0.93, 0, 0, 0, 0, 0, 0.2, 0, 0, sz * 0.86, 0, 0, cx, cz, 0, 1]));
      kit(u, { shirt, trim, shorts: i % 2 ? '#2f3e5c' : '#27272d', sock: '#2b2b30', boot: '#dddddd', hair, glove: '#ffffff', number: ' ', who }); gl.uniform1f(u.uKeeper, i > 4 ? 1 : 0); gl.uniform1f(u.uMood, 0); gl.uniformMatrix4fv(u['uB[0]'], false, bones);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(i * cw, k * ch, cw, ch); draw(B.kicker[who]); gl.disable(gl.SCISSOR_TEST);
    }));
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f); gl.blitFramebuffer(0, 0, W_, H_, 0, 0, W_, H_, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); gl.deleteFramebuffer(m); gl.deleteFramebuffer(f); gl.enable(gl.BLEND); cam.eye = keep.eye; S_ = keep.S; vp.set(keep.vp);
    return t;
  }
  /** Where everybody stands: the stand behind the goal first, then its second tier and the other three, [x, y, z, own number, look, temper, how soon they rise, size]. */
  function gather(roll) {
    const near = [], far = [], add = (list, x, y, z, home) => { const r = roll(), side = roll(); list.push(x, y, z, roll(), side < 0.34 ? (r < 0.5 ? 0 : 1) + home : side < 0.55 ? (r < 0.5 ? 2 : 3) : 4 + Math.floor(r * 4), roll() < 0.55 ? 0 : 1, 0.15 + roll(), 0.92 + 0.14 * roll()); };
    for (let row = 0; row < ROWS; row++) for (let x = -15; x <= 15; x += 0.54) if (roll() > 0.06) add(near, x + (roll() - 0.5) * 0.12, FRONT + row * TREAD + TREAD * 0.55, FLOOR + row * RISE - (row ? 0.05 : 0), 0);
    for (let row = 0; row < 17; row++) for (let x = -17; x <= 17; x += 0.56) if (roll() > 0.06) add(near, x + (roll() - 0.5) * 0.12, 21.8 + row * 0.85, 10.3 + row * 0.61, 0);
    const slope = (rows, from, to, line) => { for (let row = 0; row < rows; row++) { const k = row / rows; line((a, z0) => add(far, from[0] + (to[0] - from[0]) * k + (a[0] || 0), from[1] + (to[1] - from[1]) * k + (a[1] || 0), from[2] + (to[2] - from[2]) * k + z0, 0)); } };
    for (const s of [-1, 1]) for (const [x0, x1, z0, z1] of [[35.5, 46, 1.2, 8.6], [46.5, 57, 10.4, 17.6]]) slope(12, [s * x0, 0, z0], [s * x1, 0, z1], put => { for (let y = 4; y > -88; y -= 0.95) if (roll() > 0.08) put([(roll() - 0.5) * 0.3, y + roll() * 0.3], 0); });
    for (const [y0, y1, z0, z1] of [[-109, -121, 1.2, 8.6], [-121.5, -135, 10.4, 19.6]]) slope(14, [0, y0, z0], [0, y1, z1], put => { for (let x = -50; x < 50; x += 0.95) if (roll() > 0.08) put([x + roll() * 0.3, 0], 0); });
    const list = new Float32Array([...near, ...far]), a = gl.createVertexArray(); gl.bindVertexArray(a);
    buffer(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buffer(list); for (const at of [1, 2]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, (at - 1) * 16); gl.vertexAttribDivisor(at, 1); } gl.bindVertexArray(null);
    return { a, near: near.length / 8, all: list.length / 8, faces: portraits() };
  }

  function build() {
    notes.length = 0;
    const say = (name, e) => { const why = gl.isContextLost() ? 'context lost' : String(e?.message || e).replace(/\s+/g, ' ').trim().slice(0, 220); notes.push(`${name}: ${why || 'refused, no reason given'}`); };
    // A phone's driver may refuse what others take: the plainer shader then, and without it, the picture goes without that piece
    const make = ([name, [vs, fs]]) => {
      try { return [name, compile(gl, vs, fs)]; } catch (e) { say(name, e); }
      try { return [name, compile(gl, X.plain(vs), X.plain(fs))]; } catch (e) { say(`${name} (plain)`, e); return [name, null]; }
    };
    P = Object.fromEntries(Object.entries({ player: X.PLAYER, playerShade: X.PLAYER_SHADE, solid: X.SOLID, solidShade: X.SOLID_SHADE, pitch: X.PITCH, blades: X.BLADES, ball: [X.BALL_VS, X.BALL_FS], net: X.NET, boards: X.BOARDS, stand: X.STAND, crowd: X.CROWD, sky: X.SKY, glare: X.GLARE, bright: X.BRIGHT, soft: X.SOFT, corners: X.CORNERS, final: X.FINAL }).map(make));
    if (['player', 'solid', 'ball', 'pitch'].some(k => !P[k])) throw new Error(notes.join(' · '));
    // A footballer: the same points for everybody, with the shape of each person and the triangles of each role
    const body = (role, who) => { const index = players.index(role, who); return shape(players.data, players.stride, [[0, 3, gl.SHORT, false, who * 8], [1, 3, gl.BYTE, true, 16 + who * 4], [2, 2, gl.UNSIGNED_SHORT, true, 24], [3, 4, U, false, 28], [4, 4, U, true, 32], [5, 1, gl.SHORT, false, 6]], index.length, { index }); };
    B = {
      kicker: [0, 1].map(who => body('kicker', who)), guard: [0, 1].map(who => body('guard', who)),
      goal: solid(goalMesh()), net: netMesh(), stand: solid(standMesh()), lamps: solid(lampMesh()), ball: ballMesh(), stands: standsSheet(), boards: boardsSheet(),
      // (in pieces of a few metres: two triangles of 137 m that pass under the eye and behind it ask too much of some chips)
      pitch: (() => { const v = [], nx = 20, ny = 26, at = (i, j_) => [-70 + 140 * i / nx, -125 + 137 * j_ / ny, 0]; for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) v.push(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k), at(i + 1, k + 1), at(i, k + 1)); return shape(flat(v), 12, [[0, 3, F, false, 0]], v.length); })(),
      whole: shape(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), 8, [[0, 2, F, false, 0]], 6),
      glow: shape(new Float32Array(9 * 6 * 160), 36, [[0, 3, F, false, 0], [1, 2, F, false, 12], [2, 4, F, false, 20]], 0, { use: gl.DYNAMIC_DRAW }),
    };
    // The blades: a triangle drawn thousands of times, each with its place, its turn and its height
    const g = gl.createVertexArray(), most = TIERS.at(-1).grass, at = new Float32Array(most * 4); let r = 7; const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < most; i++) at.set([roll() * 2 - 1, roll() * 2 - 1, roll(), roll()], i * 4);
    gl.bindVertexArray(g); buffer(new Float32Array([-1, 0, 0, 1, 0, 0, 0.2, 0, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, F, false, 0, 0);
    buffer(at); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, F, false, 0, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null); B.grass = g;
    B.noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, B.noise); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, DOTS, DOTS, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, dots()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    B.text = texture(1024, 64, (c, w, h) => {
      c.fillStyle = '#12062a'; c.fillRect(0, 0, w, h);
      const parts = [['#ff2e88', '#fff', 'JUEGOS DE SALÓN', 372], ['#12062a', '#ffd23f', '⚽', 92], ['#2ee6d6', '#06302d', 'juegosdesalon.cl', 372], ['#12062a', '#ffd23f', '🎲 🃏', 188]]; let x = 0;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const [back, ink, t, wide] of parts) { c.fillStyle = back; c.fillRect(x, 0, wide, h); c.fillStyle = ink; c.font = '46px Bangers, Impact, sans-serif'; c.fillText(t, x + wide / 2, h / 2 + 3, wide - 24); x += wide; }
    }, { repeat: true });
    B.numbers = {};
    const photo = (name, repeat) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, players.pictures[name]); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const s = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, s); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    B.photos = Object.fromEntries(Object.keys(players.pictures).map(k => [k, photo(k, /grass/.test(k))]));
    // The two shadows: a depth picture each, read with the phone's own smoothing
    B.shades = [0, 1].map(() => {
      const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1024, 1024, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { t, f, m: mat4.create() };
    });
    try { crowd = P.crowd && P.player && TIERS[tier()].crowd ? gather(roll) : null; } catch (e) { crowd = null; say('crowd', e); }
    T = null;
  }

  /* ---------------- The camera ---------------- */
  const view = mat4.create(), proj = mat4.create(), vp = mat4.create();
  const cam = { eye: [...VIEWS.shooter.eye], to: [...VIEWS.shooter.to], tan: 0.25, name: '', slide: 0, lift: 0, push: 0, side: 0 };
  let W = 1, H = 1, scale = 1;
  function fit() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    const s = Math.min(globalThis.devicePixelRatio || 1, TIERS[tier()].scale), w = Math.round(W * s), h = Math.round(H * s);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    scale = s;
  }
  function aim(S, dt) {
    const V = VIEWS[S.view], fresh = cam.name !== S.view || (S.view === 'again' && cam.cut),  k = S.play?.k, soft = fresh ? 1 : 1 - Math.exp(-dt * 7), slow = fresh ? 1 : 1 - Math.exp(-dt * 2.2), flying = S.play && S.play.t > 0;
    cam.name = S.view; cam.cut = false;
    // The eye goes along with whoever dives, but not as far; with the shooter it leans in a little after the kick (it never rushes)
    const want = S.view === 'keeper' && k ? k.hands[0] * 0.8 : 0, up = S.view === 'keeper' && k ? (k.hands[1] - 1.02) * 0.1 : 0;
    cam.slide += (want - cam.slide) * soft; cam.lift += (up - cam.lift) * soft; cam.push += ((S.view === 'shooter' && flying ? 0.07 : 0) - cam.push) * slow; // (as he runs up the eye swings to his right, out of his way: at the blow the ball, the goalkeeper and the goal are all in sight)
    cam.side += ((S.view === 'shooter' && S.running ? 1.25 : 0) - cam.side) * (fresh ? 1 : 1 - Math.exp(-dt * 3.4)); if (fresh) { trail.length = 0; if (S.view === 'again') cam.slide = cam.lift = cam.push = cam.side = 0; }
    const breath = quiet ? 0 : Math.sin(S.now * 0.7) * 0.02, e = V.eye, t = V.to;
    cam.eye = [e[0] + cam.slide + cam.side + breath, e[1] + cam.push * 11, e[2] + cam.lift + cam.push * 3 + breath * 0.5];
    cam.to = [t[0] + cam.slide * (S.view === 'keeper' ? 1.3 : 1), t[1], t[2] + cam.lift];
    // As wide as the goal asks on an upright phone; on a wide screen, as tall
    const aspect = W / H, d = Math.abs(V.eye[1] - V.plane), tan = V.tall ? V.tall * aspect : Math.max(V.half / d, (S.view === 'keeper' ? 0.6 : S.view === 'again' ? 0.3 : 0.36) * aspect);
    cam.tan = tan;
    mat4.lookAt(view, cam.eye, cam.to, [0, 0, 1]); mat4.perspective(proj, 2 * Math.atan(tan / aspect), aspect, NEAR, FAR); mat4.multiply(vp, proj, view);
  }
  const ray = (x, y) => { const a = (x / W * 2 - 1) / proj[0], b = (1 - y / H * 2) / proj[5]; return [0, 1, 2].map(i => view[i * 4] * a + view[i * 4 + 1] * b - view[i * 4 + 2]); };
  const at = (x, y, plane = 0) => { const d = ray(x, y), k = (plane - cam.eye[1]) / (d[1] || 1e-6); return { x: cam.eye[0] + d[0] * k, z: cam.eye[2] + d[2] * k }; };
  const see = ([x, y, z]) => { const q = [0, 1, 2, 3].map(i => vp[i] * x + vp[4 + i] * y + vp[8 + i] * z + vp[12 + i]); return { x: (q[0] / q[3] + 1) / 2 * W, y: (1 - q[1] / q[3]) / 2 * H, near: q[3] }; };

  /* ---------------- A frame ---------------- */
  let S_ = null, posting = false, feet = new Float32Array(16);
  const shadeOn = () => (P.playerShade && P.solidShade ? TIERS[tier()].shade : 0);
  function tell(p) {
    const u = p.u; gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uHaze, HAZE); gl.uniform1f(u.uTime, S_.now);
    gl.uniform1f(u.uHdr, posting ? 1 : 0); LAMPS.forEach((l, i) => gl.uniform3fv(u[`uL${i}`], l)); gl.uniform1f(u.uShade, shadeOn()); gl.uniform1i(u.uDots, 0); gl.uniform1i(u.uD0, 1); gl.uniform1i(u.uD1, 2);
    gl.uniformMatrix4fv(u.uS0, false, B.shades[0].m); gl.uniformMatrix4fv(u.uS1, false, B.shades[1].m);
    return u;
  }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  /** The number on a shirt: red its figure, green the line round it. */
  const number = n => (B.numbers[n] ||= (() => { const t = texture(128, 160, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.font = '900 150px Nunito, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#0f0'; c.strokeText(n, w / 2, h / 2 + 8, w - 16); c.fillStyle = '#f00'; c.fillText(n, w / 2, h / 2 + 8, w - 16); }); return t; })());
  const IDENTITY = mat4.create(), ballM = mat4.create(), bonesK = new Float32Array(BONES * 16), bonesG = new Float32Array(BONES * 16);
  /** How the ball has turned: a 3 × 3 that rolls with its speed. */
  let spun = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function roll(v, c, dt) {
    const ax = [-v[1], v[0], c * 9], l = Math.hypot(...ax), a = Math.min(l, 60) * dt * 0.9; if (a < 1e-5) return;
    const [x, y, z] = ax.map(q => q / l), s = Math.sin(a), k = Math.cos(a), t = 1 - k, R = [t * x * x + k, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + k, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + k], o = new Array(9);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o[j * 3 + i] = R[i] * spun[j * 3] + R[3 + i] * spun[j * 3 + 1] + R[6 + i] * spun[j * 3 + 2];
    // (kept square: rounding adds up over a match)
    const X1 = unit(o.slice(0, 3)), d = o[3] * X1[0] + o[4] * X1[1] + o[5] * X1[2], Y1 = unit([o[3] - d * X1[0], o[4] - d * X1[1], o[5] - d * X1[2]]);
    spun = [...X1, ...Y1, X1[1] * Y1[2] - X1[2] * Y1[1], X1[2] * Y1[0] - X1[0] * Y1[2], X1[0] * Y1[1] - X1[1] * Y1[0]];
  }

  function shadows(ball) {
    const reach = 7.5, mid = [0, -5.6, 1], depth = 24;
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.BLEND);
    B.shades.forEach((s, i) => {
      const l = LAMPS[i], r = unit([-l[1], l[0], 0]), u = [l[1] * r[2] - l[2] * r[1], l[2] * r[0] - l[0] * r[2], l[0] * r[1] - l[1] * r[0]], on = a => a[0] * mid[0] + a[1] * mid[1] + a[2] * mid[2];
      s.m.set([r[0] / reach, u[0] / reach, -l[0] / depth, 0, r[1] / reach, u[1] / reach, -l[1] / depth, 0, r[2] / reach, u[2] / reach, -l[2] / depth, 0, -on(r) / reach, -on(u) / reach, on(l) / depth, 1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P.playerShade.p); gl.uniformMatrix4fv(P.playerShade.u.uVP, false, s.m);
      for (const [b, m] of [[B.kicker[S_.kits.kicker.who], bonesK], [B.guard[S_.kits.guard.who], bonesG]]) { gl.uniformMatrix4fv(P.playerShade.u['uB[0]'], false, m); draw(b); }
      gl.useProgram(P.solidShade.p); gl.uniformMatrix4fv(P.solidShade.u.uVP, false, s.m); gl.uniformMatrix4fv(P.solidShade.u.uM, false, IDENTITY); draw(B.goal); gl.uniformMatrix4fv(P.solidShade.u.uM, false, ball); draw(B.ball);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.BLEND);
  }
  function targets() {
    const w = canvas.width, h = canvas.height; if (T && T.w === w && T.h === h) return T;
    if (T) { for (const x of [T.f, T.full.f, ...[T.soft, T.a, T.b, T.ao].flat().map(q => q.f)]) gl.deleteFramebuffer(x); gl.deleteRenderbuffer(T.c); gl.deleteRenderbuffer(T.d); for (const x of [T.full.t, T.z, ...[T.soft, T.a, T.b, T.ao].flat().map(q => q.t)]) gl.deleteTexture(x); }
    const set = (smooth) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, smooth], [gl.TEXTURE_MAG_FILTER, smooth], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    const tex = (n, light = true) => { const t = gl.createTexture(), f = gl.createFramebuffer(), tw = Math.max(1, w / n | 0), th = Math.max(1, h / n | 0); gl.bindTexture(gl.TEXTURE_2D, t); if (light) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, tw, th, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); set(gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w: tw, h: th }; };
    gl.activeTexture(gl.TEXTURE0); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const store = (format, spot) => { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, spot, gl.RENDERBUFFER, b); return b; };
    const c = store(gl.RGBA16F, gl.COLOR_ATTACHMENT0), d = store(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT), good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, full = tex(1), z = gl.createTexture();
    // (how far everything is, kept as a picture: for the corners' shade and the focus)
    gl.bindTexture(gl.TEXTURE_2D, z); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); set(gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, full.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0);
    return T = { w, h, f, c, d, good, full, z, soft: [tex(2.5), tex(2.5)], a: [tex(4), tex(4)], b: [tex(14), tex(14)], ao: [tex(2, false), tex(2, false)] };
  }
  function pass(p, into, texs, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, into ? into.f : null); gl.viewport(0, 0, into ? into.w : canvas.width, into ? into.h : canvas.height); gl.useProgram(p.p);
    Object.entries(texs).forEach(([k, t], i) => { bind(i, t.t); gl.uniform1i(p.u[k], i); }); set?.(p.u); draw(B.whole);
  }
  function kit(u, k) { for (const [n, c] of Object.entries({ uShirt: k.shirt, uTrim: k.trim, uShorts: k.shorts, uSock: k.sock, uBoot: k.boot, uHair: k.hair, uGlove: k.glove || '#ffffff' })) gl.uniform3fv(u[n], rgb(c)); bind(4, number(k.number)); gl.uniform1i(u.uBack, 4); bind(5, B.photos[`skin-${k.who}`]); gl.uniform1i(u.uSkinT, 5); bind(6, B.photos.cloth); gl.uniform1i(u.uCloth, 6); bind(7, B.photos.hair); gl.uniform1i(u.uHairT, 7); bind(8, B.photos.boot); gl.uniform1i(u.uBootT, 8); }

  /** Glare, the ball's streak and the turf kicked up, all in one list: [place, u, v, colour]. */
  const trail = []; let turf = [];
  function billboards(list) {
    const r = [view[0], view[4], view[8]], u = [view[1], view[5], view[9]], out = [];
    for (const { p, w, h, c } of list) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) out.push(p[0] + r[0] * a * w + u[0] * b * h, p[1] + r[1] * a * w + u[1] * b * h, p[2] + r[2] * a * w + u[2] * b * h, a, b, ...c);
    return out;
  }
  function glows(list, kind) { if (!list.length) return; const data = new Float32Array(list.slice(0, 9 * 6 * 160)); gl.bindBuffer(gl.ARRAY_BUFFER, B.glow.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); gl.uniform1f(P.glare.u.uKind, kind); gl.bindVertexArray(B.glow.a); gl.drawArrays(gl.TRIANGLES, 0, data.length / 9); }

  /** Whether the eye looks to the other end of the pitch, or to the goal. */
  const back = S => VIEWS[S.view].to[1] < VIEWS[S.view].eye[1];
  /** What is only light, over all the rest: the turf kicked up, the ball's streak, the lamps' glare. */
  function glares(q, p, fly, S, dt) {
    gl.useProgram(P.glare.p); gl.uniformMatrix4fv(P.glare.u.uVP, false, vp);
    if (turf.length) { for (const g of turf) { g.t += dt; g.v[2] -= 9.8 * dt; for (let i = 0; i < 3; i++) g.p[i] += g.v[i] * dt; } turf = turf.filter(g => g.p[2] > 0 && g.t < 1.2); glows(billboards(turf.map(g => ({ p: g.p, w: g.s, h: g.s, c: g.c }))), 2); }
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    if (fly && !q.k.held && !q.touched) trail.push([...p]); else if (trail.length) trail.shift();
    if (!fly) trail.length = 0; if (trail.length > 9) trail.shift();
    if (trail.length > 2) { const out = []; for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i], ka = (i - 1) / trail.length, kb = i / trail.length, toEye = unit([cam.eye[0] - b[0], cam.eye[1] - b[1], cam.eye[2] - b[2]]), d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2] || 1e-4]), w = unit([d[1] * toEye[2] - d[2] * toEye[1], d[2] * toEye[0] - d[0] * toEye[2], d[0] * toEye[1] - d[1] * toEye[0]]), c = [1, 1, 1, 0.3], P0 = (m, k, e) => [...m.map((v, j) => v + w[j] * e * BALL * 0.85 * (0.4 + 0.6 * k)), k, e, ...c]; out.push(...P0(a, ka, -1), ...P0(b, kb, -1), ...P0(b, kb, 1), ...P0(a, ka, -1), ...P0(b, kb, 1), ...P0(a, ka, 1)); } glows(out, 1); }
    gl.disable(gl.DEPTH_TEST);
    glows(billboards(LIGHTS.filter(l => see(l).near > 1 && (back(S) ? l[1] < 0 : l[1] > 0)).map(([x, y, z, s]) => ({ p: [x, y - 0.3 * Math.sign(y), z], w: s * 1.9, h: s * 1.9, c: [0.95, 0.97, 1, posting ? 1.6 : 0.55] }))), 0);
    // The air they light: a faint beam from each down to the pitch
    if (back(S)) { const out = []; for (const [x, y, z, s] of LIGHTS) { if (y > 0) continue; const to = [x * 0.35, y * 0.45 - 6, 0], r = [view[0], view[4], view[8]], q = (p, e, k) => [...p.map((v, j) => v + r[j] * e * s * (0.25 + 2.6 * k)), e, k, 0.75, 0.85, 1, posting ? 0.1 : 0.05], top = [x, y, z]; out.push(...q(top, -1, 0), ...q(top, 1, 0), ...q(to, 1, 1), ...q(top, -1, 0), ...q(to, 1, 1), ...q(to, -1, 1)); } glows(out, 3); }
  }

  /** A pitch's program, told all it may ask (the plainer ones ask for less). */
  function grass(p) { const u = tell(p); bind(5, B.photos.grass); gl.uniform1i(u.uGrass, 5); bind(6, B.photos['grass-slope']); gl.uniform1i(u.uSlope, 6); if (u['uFeet[0]']) gl.uniform4fv(u['uFeet[0]'], feet); gl.uniform2f(u.uGoal, GOAL.half, GOAL.high); return u; }

  /**
   * `S`: `play` (flight.js, its ball and its goalkeeper), `poses` { kicker, guard } (body.js), `kits` the same, `moods` the same (-1 to 1),
   * `hype` 0 to 1, `now` s, `real` ms since the last frame.
   */
  function frame(S, dt) {
    if (gl.isContextLost()) return;
    S_ = S; keepUp(S.real || 0); fit(); aim(S, dt);
        const look = S.view === 'cover' ? TIERS[Math.min(tier(), 3)] : TIERS[tier()], post = look.post && hdr && P.bright && P.soft && P.final, q = S.play, p = q?.p || [0, -GOAL.spot, BALL], fly = q && q.t > 0;
    if (fly) roll(q.v, q.free ? 0 : q.shot.c || 0, dt);
    ballM.set([spun[0], spun[1], spun[2], 0, spun[3], spun[4], spun[5], 0, spun[6], spun[7], spun[8], 0, p[0], p[1], p[2], 1]);
    S.poses.kicker.who = S.kits.kicker.who; S.poses.guard.who = S.kits.guard.who; skeleton(S.poses.kicker, bonesK); skeleton(S.poses.guard, bonesG);
    feet.set([S.poses.kicker.x, S.poses.kicker.y, 0.42, 0.5, S.poses.guard.x, S.poses.guard.y, 0.55, 0.5 * clamp(1.6 - S.poses.guard.z, 0.3, 1), p[0], p[1], 0.14, clamp(0.75 - (p[2] - BALL) * 1.4, 0, 0.75), 0, 99, 1, 0]);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
    if (shadeOn()) shadows(ballM);
    let off = post ? targets() : null;
    if (off && !off.good) { hdr = false; off = null; }
    posting = !!off;
    gl.bindFramebuffer(gl.FRAMEBUFFER, off ? off.f : null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...HAZE, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bind(3, B.noise); bind(1, B.shades[0].t); bind(2, B.shades[1].t); bind(0, B.noise);

    // The two of them, the ball and the goal first: what they hide is not painted
    let u = tell(P.player);
    for (const who of ['kicker', 'guard']) { kit(u, S.kits[who]); gl.uniform1f(u.uKeeper, who === 'guard' ? 1 : 0); gl.uniform1f(u.uMood, S.moods?.[who] || 0); gl.uniformMatrix4fv(u['uB[0]'], false, who === 'kicker' ? bonesK : bonesG); draw(B[who][S.kits[who].who]); }
    u = tell(P.ball); gl.uniformMatrix4fv(u.uM, false, ballM); draw(B.ball);
    u = tell(P.solid); gl.uniformMatrix4fv(u.uM, false, IDENTITY); gl.uniform1f(u.uGlow, 0); gl.uniform1f(u.uGloss, 0.7); draw(B.goal);
    if (look.grass && P.blades) { u = tell(P.blades); const patch = S.view === 'keeper' ? [0.9 * cam.slide, -1.0, 2.6] : S.view === 'again' ? [cam.to[0], -0.6, 2.6] : [0.15, -12.4, 2.6]; gl.uniform3fv(u.uPatch, patch); gl.uniform4fv(u['uFeet[0]'], feet); gl.bindVertexArray(B.grass); gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, look.grass); }
    grass(P.pitch); draw(B.pitch);
    if (P.boards) { u = tell(P.boards); bind(4, B.text); gl.uniform1i(u.uText, 4); gl.uniform1f(u.uCheer, quiet ? 0 : S.cheer || 0); draw(B.boards); }
    u = tell(P.solid); gl.uniformMatrix4fv(u.uM, false, IDENTITY); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uGlow, 0); draw(B.stand); gl.uniform1f(u.uGlow, 9); draw(B.lamps);
    if (P.stand) { tell(P.stand); draw(B.stands); }
    if (crowd && look.crowd) { u = tell(P.crowd); bind(4, crowd.faces); gl.uniform1i(u.uFaces, 4); gl.uniform2f(u.uHype, quiet ? 0 : S.hype, quiet ? 0 : S.away ?? S.hype); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.bindVertexArray(crowd.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.min(crowd.all, back(S) ? look.crowd : crowd.near)); }
    // The sky where nothing hides it
    gl.depthMask(false);
    if (P.sky) { u = tell(P.sky); gl.uniform3f(u.uR, view[0], view[4], view[8]); gl.uniform3f(u.uU, view[1], view[5], view[9]); gl.uniform3f(u.uF, -view[2], -view[6], -view[10]); gl.uniform2f(u.uLens, 1 / proj[0], 1 / proj[5]); draw(B.whole); }

    // What is seen through: the net, then what only adds light
    const net = q?.netted, push = q?.crossed === 'in' && p[1] > 0.3 ? [Math.max(0, Math.abs(p[0]) + BALL - GOAL.half) * Math.sign(p[0]), Math.max(0, p[1] + BALL - netAt(p[2])), Math.max(0, p[2] + BALL - GOAL.high)] : [0, 0, 0];
    if (P.net) { u = tell(P.net); gl.uniform3fv(u.uHit, net ? (push.some(v => v) ? p : net.at) : [0, 99, 0]); gl.uniform3fv(u.uPush, push.map(v => v * 1.15)); gl.uniform1f(u.uSince, net ? q.t - net.t : -1); gl.uniform1f(u.uNear, S.view === 'keeper' ? 0 : back(S) ? 0.75 : 1); draw(B.net); }
    if (P.glare) glares(q, p, fly, S, dt);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (off) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, off.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, off.full.f); gl.blitFramebuffer(0, 0, off.w, off.h, 0, 0, off.w, off.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      const blur = ([a, b]) => { pass(P.soft, b, { uT: a }, v => gl.uniform2f(v.uD, 1 / a.w, 0)); pass(P.soft, a, { uT: b }, v => gl.uniform2f(v.uD, 0, 1 / a.h)); };
      pass(P.soft, off.soft[0], { uT: off.full }, v => gl.uniform2f(v.uD, 1 / off.w, 0)); blur(off.soft);
      pass(P.bright, off.a[0], { uT: off.soft[0] }); blur(off.a); pass(P.soft, off.b[0], { uT: off.a[0] }, v => gl.uniform2f(v.uD, 1 / off.b[0].w, 0)); blur(off.b);
      const lens = v => gl.uniform2f(v.uNearFar, NEAR, FAR), z = { t: off.z }, deep = !!P.corners;
      const shaded = deep && look.corners;
      if (shaded) { pass(P.corners, off.ao[0], { uZ: z }, v => { lens(v); gl.uniform2f(v.uLens, 1 / proj[0], 1 / proj[5]); gl.uniform2f(v.uSize, off.ao[0].w, off.ao[0].h); }); blur(off.ao); }
      pass(P.final, null, { uT: off.full, uA: off.a[0], uB: off.b[0], uSoft: off.soft[0], uAo: off.ao[0], uZ: z }, v => { lens(v); gl.uniform1f(v.uSeed, (S.now * 61) % 97); gl.uniform1f(v.uFull, shaded ? 1 : 0.6); gl.uniform3fv(v.uFocus, VIEWS[S.view].focus || [40, 60, 0]); });
    }
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); judge(S.view);
  }
  /**
   * The picture looks at itself a few times in each view: where the grass is, it must be green. If it is not (white, black: some sum is not a number in this chip), the next plainer pitch is drawn instead,
   * until one comes out green, and the chip is asked which sum it was. The owner's phone showed it white, then black, where every computer had it right (2027-01-01).
   */
  const looked = {}; let plainer = 0;
  function judge(name) {
    if (name === 'again') return; // (the replay sees more net and people than grass)
    const n = looked[name] = (looked[name] || 0) + 1; if (n !== 3 && n !== 30 && n !== 150 || plainer >= X.PITCHES.length) return;
    const px = new Uint8Array(4), seen = []; let green = 0;
    for (const x of [0.06, 0.3, 0.7, 0.94]) for (const y of [0.03, 0.1, 0.17]) { gl.readPixels(canvas.width * x | 0, canvas.height * y | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const [r, g, b] = px; seen.push(`${r},${g},${b}`); if (g > r && g > b * 1.05 && g > 14 && Math.min(r, g, b) < 215) green++; }
    if (green * 2 >= seen.length) return;
    notes.push(`${name}: pitch ${plainer} not green (${seen.filter((_, i) => i % 3 === 1).join(' ')}), level ${tier() - 1}${hdr ? '' : ', plain range'}`);
    if (!plainer) try { notes.push(`asked: ${ask()}`); } catch (e) { notes.push(`asked: ${String(e.message || e).slice(0, 120)}`); }
    for (plainer++; plainer < X.PITCHES.length; plainer++) try { P.pitch = compile(gl, ...X.PITCHES[plainer]); break; } catch (_) { /* the next */ }
    // (no pitch comes out green: then it is not the pitch but how the picture is put together. Without the high range, from the first one again)
    if (plainer >= X.PITCHES.length && hdr) { hdr = false; plainer = 0; notes.push('high range off'); P.pitch = compile(gl, ...X.PITCHES[0]); }
    looked[name] = 0; api.told?.(notes);
  }
  /** Which of the pitch's sums this chip does not answer with a number, in the view being drawn: read at four places of a small picture. */
  function ask() {
    const p = compile(gl, ...X.QUESTIONS), t = gl.createTexture(), f = gl.createFramebuffer(), px = new Uint8Array(4), bad = [], W_ = 64, H_ = 64;
    bind(9, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W_, H_, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, W_, H_); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); bind(1, B.shades[0].t); bind(2, B.shades[1].t); bind(0, B.noise); const u = grass(p);
    X.ASKED.forEach(([name], i) => { gl.uniform1i(u.uAsk, i); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); draw(B.pitch); let said = ''; for (const [x, y] of [[6, 4], [40, 9], [58, 14]]) { gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (px[0] < 128) said = px[3] === 0 ? 'not drawn' : px[1] > 127 ? 'NaN' : px[2] > 127 ? 'infinite' : 'huge'; } if (said) bad.push(`${name} ${said}`); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.deleteProgram(p.p); gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    return bad.join(', ') || 'every sum is a number';
  }
  /** Where the replay is seen from: 'net', from behind the net, the ball coming at whoever looks; 'save', from in front, low, his face and his gloves against the stand. `at`: where the ball is then. */
  function stage(kind, { x, z }) {
    const V = VIEWS.again, side = Math.sign(x) || 1;
    if (kind === 'net') Object.assign(V, { eye: [x * 0.35 - side * 0.5, 4.5, 1.15], to: [x * 0.8, 0, 0.35 + z * 0.55], half: 1.75, plane: 0, focus: [16, 40, 0.8] });
    else Object.assign(V, { eye: [x * 0.45 - side * 0.9, -5.0, 1.0], to: [x * 0.85, 0, 0.3 + z * 0.55], half: 1.55, plane: 0, focus: [7.5, 14, 0.9] });
    cam.cut = true;
  }
  /** Turf and drops torn up where the boot went through, or where a body landed. */
  function kickUp([x, y], n = 22, power = 1) { if (quiet) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.random(); turf.push({ t: 0, p: [x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1, 0.02], v: [Math.cos(a) * s * 1.6 * power, Math.sin(a) * s * 1.2 + 1.4 * power, (1 + 2.2 * Math.random()) * power], s: 0.008 + 0.014 * Math.random(), c: Math.random() < 0.7 ? [0.16, 0.36, 0.09, 1] : [0.28, 0.2, 0.11, 1] }); } }

  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { try { build(); } catch (e) { console.warn('twelve-yards: the stadium did not come back', e); } });
  build(); fit();
  const api = { frame, fit, at, see, kickUp, stage, aim: S => { S_ = S; fit(); aim(S, 0); }, get tier() { return tier() - 1; }, get fps() { return pace.fps; }, notes, size: () => ({ W, H }), cam, told: null };
  return api;
}
export { KEEPER };
