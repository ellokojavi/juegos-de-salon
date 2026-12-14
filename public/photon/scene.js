/**
 * Fotón's drawing: all on the canvas, no image files, in the site's flat neon with Cosmic Marble's
 * depth (a glowing tube round the board, soft shadows under what floats, light that spills).
 *
 * Deep space behind, going by as if we travelled through it (a gradient per stage, drifting nebulae, two layers of twinkling stars, a comet now
 * and then) under a faint grid; the board framed by a neon tube in the stage's colour; the lantern, a
 * dark capsule with a glowing lens and chevrons that say where it fires; the stars to light, pale
 * outlines in a turning dashed ring that burst into gold; asteroids, each its own rock, slowly rocking;
 * a glass prism with a rainbow edge; a black hole (cyan) that takes the light in and a white hole (pink) that gives it out, joined by a thread of dots; and the player's mirrors,
 * glass slabs with pink joints (Tren en Vilo's) and a sheen that sweeps across. The beam is light added
 * on top: a wide halo, a golden body, a white core with energy running along it and a flare at its head;
 * where it lands there are sparks, a ring, a flash. Colours are read from the tokens of base.css.
 */
import { COLS, ROWS, DX, DY, TURN } from './engine.js';

/** The room the frame takes round the board, in cells. */
export const PAD = 0.4;
const SKIES = [
  ['#16245f', '#23125c', '#330f55'],
  ['#0f3a5c', '#1a1f5e', '#2d1054'],
  ['#2a1a72', '#45126a', '#300b4a'],
  ['#3a1060', '#5a0f55', '#2c0a45'],
  ['#4a1238', '#3d0d52', '#1d0a3e'],
];
const ACCENTS = ['cyan', 'lime', 'purple', 'pink', 'orange'];
const TAU = Math.PI * 2;
const hash = (c, r, n = 0) => { let h = Math.imul((c + 1) * 73856093 ^ (r + 1) * 19349663 ^ (n + 1) * 83492791, 2654435761) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; return (h % 100000) / 100000; };
const ease = x => 1 - (1 - x) ** 3;

/**
 * `view`: { c, r, w, h } draws only that window of the board, filling the canvas (the instructions' small
 * pictures: a few cells of the real board, drawn by the same code as the game).
 */
export function escena(canvas, { view = null } = {}) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let px = 40, dpr = 1, clock = 0;
  const C = {};
  const sparks = [], rings = [];
  const pops = new Map();      // a mirror's cell → seconds since it was placed
  const flips = new Map();     // a mirror's cell → seconds since it was turned
  const gone = [];             // mirrors taken off: { c, r, d, t }
  const glints = new Map();    // a mirror's cell → seconds of flash left
  const heat = new Map();      // an asteroid's cell → seconds of glow left
  const ignited = new Map();   // a star's index → seconds since it lit
  const flashes = new Map();   // a prism's or wormhole's cell → seconds of flash left
  let charge = 0, comet = null, nextComet = 4;
  /*
   * The prism's look, tried in the lab (flag photon-prism, lab: #seccion-photon-prism): players met a glass
   * diamond and could not tell what it does before trying it. 'today' is that diamond; 'a' a striped mirror
   * (the player's own mirror, its glass cut in stripes: the light bounces off the stripes and goes through
   * the gaps); 'b' the same with a spark that, now and then, comes in from a side and splits in two;
   * 'c' the same with a show the first time it appears: the board dims round it and a beam splits on it twice.
   */
  let prismLook = 'today', intro = null;
  const sky = [];
  { let a = 20261208; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < 70; i++) sky.push({ x: rnd() * COLS, y: rnd() * ROWS, s: 0.012 + rnd() * 0.03, ph: rnd() * TAU, far: i % 3 > 0 }); }
  colours();

  function colours() {
    const s = getComputedStyle(document.documentElement);
    for (const k of ['yellow', 'cyan', 'pink', 'lime', 'orange', 'purple', 'ink', 'red', 'bg1']) C[k] = s.getPropertyValue(`--${k}`).trim() || '#fff';
  }
  function size() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return false;
    dpr = devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    px = canvas.width / (view ? view.w : COLS + PAD * 2); colours();
    return true;
  }
  const X = v => v * px;
  const glow = (colour, blur) => { ctx.shadowColor = colour; ctx.shadowBlur = blur * px; };
  const noGlow = () => { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; };
  const K = (c, r) => c + r * COLS;

  /* ---------------- Space ---------------- */
  /*
   * We travel through space (the owner, 2026-12-09: slow, but you notice it): everything behind the board drifts
   * down and a little left, each layer at its own speed by how far it is (parallax), and wraps round out of
   * sight: the nebulae 0.03 cells a second, the planet 0.06, the far stars 0.14, the near ones 0.32. The board,
   * its grid and its pieces stay put. Still under reduced motion.
   */
  const DRIFT = [-0.24, 0.97];
  const wrap = (v, lo, hi) => lo + ((((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));
  const travel = speed => (reducedMotion ? 0 : clock * speed);
  function space(stage) {
    const [a, b, c] = SKIES[stage % SKIES.length];
    const g = ctx.createLinearGradient(0, 0, 0, X(ROWS));
    g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, X(COLS), X(ROWS));
    // Nebulae: three soft clouds that drift
    ctx.globalCompositeOperation = 'lighter';
    const clouds = [[1.2, 1.6, 2.6, C.pink, 0.13, 0.05], [4.8, 4.2, 3.1, C.cyan, 0.1, 0.037], [2.2, 6.8, 2.8, C.purple, 0.2, 0.043]];
    clouds.forEach(([x, y, r, col, al, sp], i) => {
      const d = travel(0.03), cx = X(wrap(x + DRIFT[0] * d + Math.sin(clock * sp + i * 2) * 0.5, -r, COLS + r)), cy = X(wrap(y + DRIFT[1] * d + Math.cos(clock * sp * 1.3 + i) * 0.4, -r, ROWS + r));
      const n = ctx.createRadialGradient(cx, cy, 0, cx, cy, X(r));
      n.addColorStop(0, col); n.addColorStop(1, 'transparent');
      ctx.globalAlpha = al; ctx.fillStyle = n; ctx.fillRect(0, 0, X(COLS), X(ROWS));
    });
    ctx.globalAlpha = 1;
    planet(stage);
    ctx.globalCompositeOperation = 'lighter';
    // Stars: two layers going by, the near ones faster, all twinkling
    ctx.fillStyle = '#ffffff';
    for (const s of sky) {
      const tw = 0.45 + 0.55 * Math.sin(clock * (s.far ? 1.1 : 1.9) + s.ph), d = travel(s.far ? 0.14 : 0.32);
      const x = X(wrap(s.x + DRIFT[0] * d, -0.2, COLS + 0.2)), y = X(wrap(s.y + DRIFT[1] * d, -0.2, ROWS + 0.2)), r = X(s.s) * (s.far ? 0.7 : 1.15);
      ctx.globalAlpha = (s.far ? 0.35 : 0.75) * (0.4 + 0.6 * tw);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      if (!s.far && s.s > 0.034) { ctx.fillRect(x - r * 3, y - r * 0.25, r * 6, r * 0.5); ctx.fillRect(x - r * 0.25, y - r * 3, r * 0.5, r * 6); }
    }
    ctx.globalAlpha = 1;
    if (comet) {
      const k = comet.life / comet.max, tx = comet.x - comet.vx * 0.5, ty = comet.y - comet.vy * 0.5;
      const cg = ctx.createLinearGradient(X(comet.x), X(comet.y), X(tx), X(ty));
      cg.addColorStop(0, `rgba(255,255,255,${0.8 * Math.sin(k * Math.PI)})`); cg.addColorStop(1, 'transparent');
      ctx.strokeStyle = cg; ctx.lineWidth = X(0.03); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(comet.x), X(comet.y)); ctx.lineTo(X(tx), X(ty)); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    // The grid: a faint rounded tile per cell, so a mirror's place reads
    ctx.strokeStyle = 'rgba(255,255,255,0.055)'; ctx.lineWidth = Math.max(1, X(0.012));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { ctx.beginPath(); ctx.roundRect(X(c + 0.06), X(r + 0.06), X(0.88), X(0.88), X(0.16)); ctx.stroke(); }
  }
  /** A ringed planet far away, starting in a corner that changes with the stage and drifting by: half in shadow, its ring tilted. */
  function planet(stage) {
    const spots = [[4.9, 6.6, 0.62], [1.1, 6.9, 0.5], [5.0, 1.3, 0.55], [0.9, 1.2, 0.66], [4.7, 4.1, 0.46]], tints = [C.purple, C.cyan, C.pink, C.orange, C.lime];
    const [x0, y0, r] = spots[stage % spots.length], col = tints[stage % tints.length], d = travel(0.06), m = r * 1.9;
    const x = wrap(x0 + DRIFT[0] * d, -m, COLS + m), y = wrap(y0 + DRIFT[1] * d, -m, ROWS + m);
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.translate(X(x), X(y)); ctx.rotate(-0.42);
    ctx.globalAlpha = 0.36;
    const ringHalf = front => { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = X(0.05); ctx.beginPath(); ctx.ellipse(0, 0, X(r * 1.75), X(r * 0.42), 0, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke(); };
    ringHalf(false);
    const g = ctx.createRadialGradient(X(-r * 0.35), X(-r * 0.4), X(r * 0.1), 0, 0, X(r));
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, '#0a0418');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, X(r), 0, TAU); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = X(r * 0.14);
    for (const yy of [-0.45, 0.05, 0.5]) { ctx.beginPath(); ctx.ellipse(0, X(r * yy), X(r * 1.2), X(r * 0.22), 0, 0, Math.PI); ctx.stroke(); }
    ctx.restore();
    ringHalf(true);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  /*
   * The stage lit: when the light leaves the board with every star lit, the whole neon tube takes the beam's
   * gold, running both ways round from where the light touched it until it closes, then breathing while the
   * summary shows (the owner, 2026-12-08). `win` is { s0: where along the tube it starts, t: seconds }.
   */
  let win = null, lastLevel = null, tube = null;
  /** The tube's middle line as points every ~0.05 cell, with the distance along it: [[x, y, s]…], P. */
  function tubePath() {
    const o = 0.13, rr = 0.55, x0 = -o, y0 = -o, x1 = COLS + o, y1 = ROWS + o, pts = [];
    const corner = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } };
    const line = (xa, ya, xb, yb) => { const n = Math.max(1, Math.round(Math.hypot(xb - xa, yb - ya) / 0.05)); for (let i = 1; i < n; i++) pts.push([xa + (xb - xa) * i / n, ya + (yb - ya) * i / n]); };
    corner(x1 - rr, y0 + rr, -Math.PI / 2); line(x1, y0 + rr, x1, y1 - rr);
    corner(x1 - rr, y1 - rr, 0); line(x1 - rr, y1, x0 + rr, y1);
    corner(x0 + rr, y1 - rr, Math.PI / 2); line(x0, y1 - rr, x0, y0 + rr);
    corner(x0 + rr, y0 + rr, Math.PI); line(x0 + rr, y0, x1 - rr, y0);
    let s = 0;
    const out = pts.map((q, i) => { if (i) s += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); return [q[0], q[1], s]; });
    return { pts: out, P: s + Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) };
  }
  /** Lights the tube from the point of the board's edge nearest (x, y). */
  function winFrame(x, y, dir = null) {
    if (win) return;
    tube = tube || tubePath();
    let best = tube.pts[0], bd = Infinity;
    for (const q of tube.pts) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = q; } }
    win = { s0: best[2], t: 0, x: best[0], y: best[1], dir };
  }
  /** The gold over the tube: the part reached so far, a flare at each running end, then a slow breath. */
  function frameGold() {
    if (!win) return;
    frameLight();
  }
  /**
   * The beam's own light enters the tube where it touches it and flows both ways, slowing as
   * it goes round (ease-out), a flare at each running front, until the two fronts meet; then it breathes. The
   * same colours as the beam, so it reads as the same light (the owner, 2026-12-09: before, a deeper gold).
   */
  function frameLight() {
    const { pts, P } = tube, run = 1.1, k = reducedMotion ? 1 : Math.min(1, win.t / run), reach = ease(k) * P / 2;
    const n = pts.length, i0 = pts.reduce((bi, q, i) => Math.abs(q[2] - win.s0) < Math.abs(pts[bi][2] - win.s0) ? i : bi, 0);
    const half = dir => { const out = []; for (let j = 0; j < n; j++) { const q = pts[((i0 + dir * j) % n + n) % n], d = Math.abs(q[2] - win.s0), dd = Math.min(d, P - d); if (dd > reach + 0.001) break; out.push(q); } return out; };
    const A = half(1), B = half(-1);
    const path = () => { ctx.beginPath(); for (const h of [A, B]) h.forEach((q, j) => ctx[j ? 'lineTo' : 'moveTo'](X(q[0]), X(q[1]))); };
    const breath = k < 1 ? 1 : 0.88 + 0.12 * Math.sin((win.t - run) * 3);
    light(path, breath, 1 + 0.06 * Math.sin(clock * 7));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // the flash where it entered, fading to a warm spot
    const hot = Math.max(0, 1 - win.t / 0.6), rr = X(0.5 + 0.5 * hot);
    const hg = ctx.createRadialGradient(X(win.x), X(win.y), 0, X(win.x), X(win.y), rr);
    hg.addColorStop(0, `rgba(255,255,255,${0.35 + 0.6 * hot})`); hg.addColorStop(0.35, `rgba(255,220,110,${0.25 + 0.4 * hot})`); hg.addColorStop(1, 'transparent');
    ctx.fillStyle = hg; ctx.fillRect(X(win.x) - rr, X(win.y) - rr, rr * 2, rr * 2);
    if (k < 1) for (const h of [A, B]) {
      const q = h[h.length - 1]; if (!q) continue;
      const fg = ctx.createRadialGradient(X(q[0]), X(q[1]), 0, X(q[0]), X(q[1]), X(0.5));
      fg.addColorStop(0, 'rgba(255,255,255,0.95)'); fg.addColorStop(0.3, 'rgba(255,220,110,0.55)'); fg.addColorStop(1, 'transparent');
      ctx.fillStyle = fg; ctx.fillRect(X(q[0] - 0.5), X(q[1] - 0.5), X(1), X(1));
    }
    ctx.restore();
  }
  /** The neon tube round the board, in the stage's colour, with the shadow it casts inwards. */
  function frame(stage, off) {
    // a mirror dragged off the board would go back to the tray: the frame turns red, as Artefactos' edge
    const col = off ? C.red : C[ACCENTS[stage % ACCENTS.length]], o = 0.13, rr = X(0.55);
    const path = () => { ctx.beginPath(); ctx.roundRect(X(-o), X(-o), X(COLS + o * 2), X(ROWS + o * 2), rr); };
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, X(COLS), X(ROWS), X(0.42)); ctx.clip();
    path(); ctx.strokeStyle = 'rgba(4,1,14,0.5)'; ctx.lineWidth = X(0.62); ctx.stroke();
    ctx.restore();
    path(); ctx.strokeStyle = 'rgba(8,3,20,0.95)'; ctx.lineWidth = X(0.25); ctx.stroke();
    glow(col, 0.32); path(); ctx.strokeStyle = col; ctx.lineWidth = X(0.14); ctx.stroke(); ctx.stroke();
    noGlow(); path(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = X(0.035); ctx.stroke();
  }

  /* ---------------- The fixed pieces ---------------- */
  function lantern(c, r, dir, idle) {
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5)); ctx.rotate(dir * Math.PI / 2);
    const pulse = 0.5 + 0.5 * Math.sin(clock * 3), hot = Math.min(1, charge * 2.5);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(X(0.02), X(0.07), X(0.36), X(0.3), 0, 0, TAU); ctx.fill();
    // light spilling from the lens
    ctx.globalCompositeOperation = 'lighter';
    const sp = ctx.createRadialGradient(X(0.2), 0, 0, X(0.2), 0, X(0.75 + hot * 0.4));
    sp.addColorStop(0, `rgba(255,210,63,${0.28 + 0.12 * pulse + 0.4 * hot})`); sp.addColorStop(1, 'transparent');
    ctx.fillStyle = sp; ctx.fillRect(X(-0.8), X(-1.2), X(2.4), X(2.4));
    ctx.globalCompositeOperation = 'source-over';
    glow(C.yellow, 0.14);
    ctx.fillStyle = '#1c0c38'; ctx.strokeStyle = C.yellow; ctx.lineWidth = X(0.055);
    ctx.beginPath(); ctx.roundRect(X(-0.36), X(-0.27), X(0.56), X(0.54), X(0.15)); ctx.fill(); ctx.stroke();
    noGlow();
    ctx.strokeStyle = 'rgba(255,210,63,0.5)'; ctx.lineWidth = X(0.03);
    for (const y of [-0.11, 0, 0.11]) { ctx.beginPath(); ctx.moveTo(X(-0.26), X(y)); ctx.lineTo(X(-0.08), X(y)); ctx.stroke(); }
    ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.moveTo(X(0.18), X(-0.2)); ctx.lineTo(X(0.34), X(-0.26)); ctx.lineTo(X(0.34), X(0.26)); ctx.lineTo(X(0.18), X(0.2)); ctx.closePath(); ctx.fill();
    glow('#fff6c8', 0.22 + 0.2 * hot);
    const lg = ctx.createRadialGradient(X(0.3), 0, 0, X(0.3), 0, X(0.17));
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.6, '#fff1a8'); lg.addColorStop(1, C.yellow);
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(X(0.3), 0, X(0.15 + 0.015 * pulse + 0.03 * hot), 0, TAU); ctx.fill();
    noGlow();
    // chevrons that say where it fires, while it waits
    if (idle) for (let i = 0; i < 3; i++) {
      const k = (clock * 1.2 + i / 3) % 1, x = 0.56 + k * 0.5;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.strokeStyle = C.yellow; ctx.lineWidth = X(0.045); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(X(x - 0.06), X(-0.09)); ctx.lineTo(X(x), 0); ctx.lineTo(X(x - 0.06), X(0.09)); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function sparkle(R, inner) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? inner : R; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
  function star(c, r, i, lit) {
    const ph = hash(c, r) * TAU, since = ignited.get(i);
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5 + Math.sin(clock * 1.4 + ph) * 0.025));
    if (!lit) {
      ctx.save(); ctx.rotate(clock * 0.5 + ph);
      ctx.strokeStyle = 'rgba(217,184,255,0.55)'; ctx.lineWidth = X(0.03); ctx.setLineDash([X(0.09), X(0.08)]);
      ctx.beginPath(); ctx.arc(0, 0, X(0.36), 0, TAU); ctx.stroke(); ctx.restore();
      const s = 1 + 0.05 * Math.sin(clock * 2 + ph);
      ctx.scale(s, s); glow('#b07bff', 0.12);
      sparkle(X(0.27), X(0.1)); ctx.fillStyle = 'rgba(176,123,255,0.22)'; ctx.fill();
      ctx.strokeStyle = '#d9b8ff'; ctx.lineWidth = X(0.04); ctx.lineJoin = 'round'; ctx.stroke();
    } else {
      const pop = since === undefined ? 0 : Math.max(0, 1 - since / 0.45), s = 1 + 0.7 * pop * pop + 0.06 * Math.sin(clock * 4 + ph);
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, X(0.85));
      hg.addColorStop(0, 'rgba(255,210,63,0.55)'); hg.addColorStop(1, 'transparent');
      ctx.fillStyle = hg; ctx.fillRect(X(-0.9), X(-0.9), X(1.8), X(1.8));
      ctx.save(); ctx.rotate(-clock * 0.7 + ph); ctx.strokeStyle = 'rgba(255,236,160,0.5)'; ctx.lineWidth = X(0.025); ctx.lineCap = 'round';
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r1 = 0.4, r2 = 0.5 + 0.06 * Math.sin(clock * 5 + k); ctx.beginPath(); ctx.moveTo(Math.cos(a) * X(r1), Math.sin(a) * X(r1)); ctx.lineTo(Math.cos(a) * X(r2), Math.sin(a) * X(r2)); ctx.stroke(); }
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
      ctx.scale(s, s); glow(C.yellow, 0.3);
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, X(0.32));
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.45, '#fff0a0'); sg.addColorStop(1, C.orange);
      sparkle(X(0.33), X(0.13)); ctx.fillStyle = sg; ctx.fill();
      noGlow(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = X(0.025); ctx.lineJoin = 'round'; ctx.stroke();
    }
    ctx.restore(); noGlow();
  }
  /*
   * Asteroids are faceted rocks tumbling slowly in 3D (the owner chose it among five treatments,
   * 2026-12-08): an icosahedron whose corners each sit at their own distance, stretched a little, turning
   * on its own tilted axis; each flat face lit by where it looks, the light fixed up-left; craters lying on
   * the faces, turning with them, squashed as a face leans and hidden when it turns away, their rim lit on
   * the side away from the light. The shadow is the rock's own outline, a little down-right, never wider
   * than the rock (the first 3D try, smooth potatoes over a round shadow, did not please). Everything comes
   * from the cell, so a rock is always the same rock; under reduced motion it holds still.
   */
  const spinOf = (c, r) => (hash(c, r, 73) < 0.5 ? -1 : 1);
  const heatOver = hot => { if (hot > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,122,26,${0.75 * hot})`; ctx.fillRect(X(-0.5), X(-0.5), X(1), X(1)); ctx.restore(); } };
  /** Turns a point by `a` round a unit axis (Rodrigues). */
  function spin([x, y, z], [ux, uy, uz], a) {
    const co = Math.cos(a), si = Math.sin(a), d = (ux * x + uy * y + uz * z) * (1 - co);
    return [x * co + (uy * z - uz * y) * si + ux * d, y * co + (uz * x - ux * z) * si + uy * d, z * co + (ux * y - uy * x) * si + uz * d];
  }
  /** The outline of points seen from the front: their convex hull (monotone chain). */
  function hull(ps) {
    const p = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  /** The twenty faces of an icosahedron, by its twelve corners. */
  const ICO_F = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  const lowpoly = new Map();
  function lowpolyBody(c, r) {
    const k = K(c, r); if (lowpoly.has(k)) return lowpoly.get(k);
    const t = (1 + Math.sqrt(5)) / 2, raw = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
    const st = [1.15 + hash(c, r, 80) * 0.15, 0.95, 0.85];
    const v = raw.map((p, i) => { const n = Math.hypot(...p), j = 0.82 + hash(c, r, 90 + i) * 0.3; return p.map((q, a) => q / n * j * st[a]); });
    const sc = 0.37 / Math.max(...v.map(p => Math.hypot(...p)));
    const h = i => hash(c, r, 60 + i), z = 2 * (0.25 + h(0) * 0.5) - 1, tt = Math.sqrt(1 - z * z);
    const b = { v: v.map(p => p.map(q => q * sc)), axis: [tt * Math.cos(h(1) * TAU), tt * Math.sin(h(1) * TAU), z], speed: (0.22 + h(2) * 0.2) * spinOf(c, r), phase: h(3) * TAU };
    // craters: each on its own face, near its middle, a little smaller than the face can hold
    const order = ICO_F.map((_, i) => i).sort((x, y) => hash(c, r, 100 + x) - hash(c, r, 100 + y));
    b.craters = order.slice(0, 7).map((f, i) => ({ f, u: 0.28 + hash(c, r, 120 + i) * 0.16, w: 0.28 + hash(c, r, 130 + i) * 0.16, k: 0.55 + hash(c, r, 140 + i) * 0.35 }));
    lowpoly.set(k, b); return b;
  }
  /** A crater lying on a face: a circle in the face's plane, seen at its angle; the floor in shade, the rim lit on the far side from the light. */
  function crater(f, cr, k, L) {
    const [p, q, w] = f.pts, n = f.n;
    // its middle at the face's barycentric point, its size what the face can hold (its inradius)
    const ctr = [0, 1, 2].map(a => p[a] * (1 - cr.u - cr.w) + q[a] * cr.u + w[a] * cr.w);
    const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), A = len(p, q), B = len(q, w), Cc = len(w, p), sp = (A + B + Cc) / 2;
    const inr = Math.sqrt(Math.max(0, sp * (sp - A) * (sp - B) * (sp - Cc))) / sp, rad = inr * cr.k * 0.75;
    let t1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const m1 = Math.hypot(...t1); t1 = t1.map(x => x / m1);
    const t2 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]];
    const rim = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, co = Math.cos(a) * rad, si = Math.sin(a) * rad; return [ctr[0] + t1[0] * co + t2[0] * si, ctr[1] + t1[1] * co + t2[1] * si, ctr[2] + t1[2] * co + t2[2] * si]; });
    const shade = m => `rgb(${Math.round((36 + 125 * k) * m)},${Math.round((26 + 105 * k) * m)},${Math.round((64 + 140 * k) * m)})`;
    ctx.beginPath(); rim.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), X(y))); ctx.closePath();
    ctx.fillStyle = shade(0.62); ctx.fill();
    // the rim lit where its inner wall faces the light: the side away from it (the light along the face)
    const lx = L[0] - n[0] * (L[0] * n[0] + L[1] * n[1] + L[2] * n[2]), ly = L[1] - n[1] * (L[0] * n[0] + L[1] * n[1] + L[2] * n[2]), lz = L[2] - n[2] * (L[0] * n[0] + L[1] * n[1] + L[2] * n[2]);
    ctx.lineWidth = X(0.018); ctx.lineCap = 'round';
    for (let i = 0; i < rim.length; i++) {
      const a = rim[i], b2 = rim[(i + 1) % rim.length], dx = a[0] - ctr[0], dy = a[1] - ctr[1], dz = a[2] - ctr[2];
      const facing = -(dx * lx + dy * ly + dz * lz) / (rad || 1);   // the rim's far side from the light catches it
      if (facing <= 0.1) continue;
      ctx.strokeStyle = `rgba(215,200,250,${Math.min(0.75, facing * 0.8)})`;
      ctx.beginPath(); ctx.moveTo(X(a[0]), X(a[1])); ctx.lineTo(X(b2[0]), X(b2[1])); ctx.stroke();
    }
  }
  /** An asteroid: its faces back to front, its craters on them, its outline, and its glow where the beam hits. */
  function asteroid(c, r) {
    const hot = Math.max(0, (heat.get(K(c, r)) || 0) / 0.7), b = lowpolyBody(c, r), a = b.phase + (reducedMotion ? 0 : clock * b.speed);
    const v = b.v.map(p => spin(p, b.axis, a)), L = [-0.45, -0.6, 0.66];
    const faces = ICO_F.map((f, fi) => {
      const [p, q, w] = f.map(i => v[i]), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e = [w[0] - p[0], w[1] - p[1], w[2] - p[2]];
      let n = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]; const m = Math.hypot(...n) || 1; n = n.map(x => x / m);
      const cz = (p[2] + q[2] + w[2]) / 3, out = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] < 0 ? -1 : 1; n = n.map(x => x * out);
      return { pts: [p, q, w], n, cz, fi };
    }).filter(f => f.n[2] > 0).sort((x, y) => x.cz - y.cz);
    const sil = hull(v);
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5));
    ctx.save(); ctx.translate(X(0.05), X(0.08)); ctx.beginPath(); sil.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), X(y))); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fill(); ctx.restore();
    for (const f of faces) {
      const lit = Math.max(0, f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2]), k = 0.22 + 0.78 * lit;
      const col = `rgb(${Math.round(36 + 125 * k)},${Math.round(26 + 105 * k)},${Math.round(64 + 140 * k)})`;
      ctx.beginPath(); f.pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), X(y))); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = X(0.008); ctx.lineJoin = 'round'; ctx.stroke();
      for (const cr of b.craters) if (cr.f === f.fi) crater(f, cr, k, L);
    }
    ctx.beginPath(); sil.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), X(y))); ctx.closePath();
    ctx.strokeStyle = 'rgba(8,3,20,0.9)'; ctx.lineWidth = X(0.04); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.clip(); heatOver(hot); ctx.restore();
    ctx.restore();
  }
  function prism(c, r, d) {
    if (prismLook !== 'today') { striped(c, r, d); return; }
    const fl = Math.max(0, (flashes.get(K(c, r)) || 0) / 0.5);
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5));
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(X(0.04), X(0.08), X(0.3), X(0.3), 0, 0, TAU); ctx.fill();
    const R = X(0.36), path = () => { ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(R, 0); ctx.lineTo(0, R); ctx.lineTo(-R, 0); ctx.closePath(); };
    const g = ctx.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.5, 'rgba(46,230,214,0.2)'); g.addColorStop(1, 'rgba(138,77,255,0.4)');
    path(); ctx.fillStyle = g; ctx.fill();
    const rb = ctx.createLinearGradient(-R, 0, R, 0), hue = (clock * 40) % 360;
    for (let i = 0; i <= 5; i++) rb.addColorStop(i / 5, `hsl(${(hue + i * 72) % 360} 100% 68%)`);
    glow('#ffffff', 0.1 + 0.3 * fl); path(); ctx.strokeStyle = rb; ctx.lineWidth = X(0.05); ctx.lineJoin = 'round'; ctx.stroke(); noGlow();
    // the face it turns the light off: a bright line across, the way a mirror would lie
    ctx.rotate(d ? Math.PI / 4 : -Math.PI / 4);
    ctx.strokeStyle = `rgba(255,255,255,${0.75 + 0.25 * fl})`; ctx.lineWidth = X(0.04); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X(-0.21), 0); ctx.lineTo(X(0.21), 0); ctx.stroke();
    ctx.restore();
  }
  /** The striped mirror: the player's mirror lying the same way, its glass in stripes, fixed by two square bolts. */
  function striped(c, r, d) {
    const fl = Math.max(0, (flashes.get(K(c, r)) || 0) / 0.5);
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5)); ctx.rotate((d ? 1 : -1) * Math.PI / 4);
    const L = X(0.4), bar = (w, fill, dy = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(-L - w / 2, -w / 2 + dy, L * 2 + w, w, w / 2); ctx.fill(); };
    bar(X(0.2), 'rgba(0,0,0,0.3)', X(0.07));
    // the frame: a thin dark outline, the glass inside it see-through
    ctx.strokeStyle = 'rgba(233,255,252,0.55)'; ctx.lineWidth = X(0.025);
    ctx.beginPath(); ctx.roundRect(-L - X(0.06), -X(0.085), L * 2 + X(0.12), X(0.17), X(0.085)); ctx.stroke();
    ctx.fillStyle = 'rgba(46,230,214,0.12)'; ctx.fill();
    // the stripes: mirror where they are, nothing between them
    const n = 5, w = (L * 2) / (n * 2 - 1);
    glow(C.cyan, 0.16 + 0.3 * fl);
    for (let i = 0; i < n; i++) {
      const x0 = -L + i * 2 * w, g = ctx.createLinearGradient(0, -X(0.06), 0, X(0.06));
      g.addColorStop(0, '#e9fffc'); g.addColorStop(1, C.cyan);
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0, -X(0.0625), w, X(0.125), X(0.02)); ctx.fill();
    }
    noGlow();
    if (fl) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fl; bar(X(0.2), '#ffffff'); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    // fixed: two square bolts, not the pink joints of the mirrors the player moves
    for (const sg of [-1, 1]) {
      ctx.save(); ctx.translate(sg * (L + X(0.02)), 0); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X(-0.07), X(-0.07), X(0.14), X(0.14));
      ctx.fillStyle = C.yellow; ctx.fillRect(X(-0.045), X(-0.045), X(0.09), X(0.09));
      ctx.restore();
    }
    ctx.restore();
  }
  /** A path of the light inside one picture: from (x1, y1) to (x2, y2), drawn up to `k` of its length. */
  const stretch = (x1, y1, x2, y2, k) => () => { ctx.beginPath(); ctx.moveTo(X(x1), X(y1)); ctx.lineTo(X(x1 + (x2 - x1) * k), X(y1 + (y2 - y1) * k)); };
  /**
   * 'b': every 2.4 s a spark comes into the striped mirror from the next side round, and at its middle splits
   * in two: one goes straight on, one turns as off a mirror. Small, a cell and a quarter each way; only while
   * the lantern waits (no beam on the board), and not under reduced motion.
   */
  function prismSparks(c, r, d) {
    const P = 2.4, n = Math.floor((clock + hash(c, r, 3) * P) / P), f = ((clock + hash(c, r, 3) * P) % P) / P;
    if (f > 0.62) return;
    const dir = n % 4, x = c + 0.5, y = r + 0.5, inK = Math.min(1, f / 0.26), outK = Math.max(0, (f - 0.26) / 0.3);
    const a = f < 0.5 ? 1 : 1 - (f - 0.5) / 0.12, R = 1.25;
    const sx = x - DX[dir] * R, sy = y - DY[dir] * R;
    // the tail behind the head: the last 0.5 cell of the way
    const seg = (x1, y1, x2, y2, k) => { const len = Math.hypot(x2 - x1, y2 - y1), t0 = Math.max(0, k - 0.7 / len); return stretch(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 1); };
    if (outK === 0) light(seg(sx, sy, x, y, inK), a, 0.7);
    else {
      const t = TURN[d][dir];
      light(seg(x, y, x + DX[dir] * R, y + DY[dir] * R, outK), a, 0.7);
      light(seg(x, y, x + DX[t] * R, y + DY[t] * R, outK), a, 0.7);
    }
  }
  /**
   * 'c': the first time a striped mirror shows up, the board dims round it and a beam comes in from two cells
   * away and splits on it into two that run two cells on, twice from two sides: 4.2 s, then it is gone.
   */
  function prismIntro() {
    const { c, r, d, t } = intro, x = c + 0.5, y = r + 0.5;
    const fade = Math.min(1, t / 0.3, (4.2 - t) / 0.4);
    ctx.save(); ctx.globalAlpha = 0.62 * fade; ctx.fillStyle = '#07031a';
    ctx.beginPath(); ctx.rect(0, 0, X(COLS), X(ROWS));
    // the window round it: its row and its column, two cells each way
    // (three windows that do not overlap: an overlap would be dimmed again under the even-odd fill)
    ctx.rect(X(c - 2), X(r + 0.04), X(5), X(0.92)); ctx.rect(X(c + 0.04), X(r - 2), X(0.92), X(2.04)); ctx.rect(X(c + 0.04), X(r + 0.96), X(0.92), X(2.04));
    ctx.fill('evenodd'); ctx.restore();
    const pass = t < 2.1 ? 0 : 1, f = (t - pass * 2.1) / 2.1, dir = pass ? 1 : 0, R = 2.4;
    const inK = Math.min(1, f / 0.32), outK = Math.max(0, Math.min(1, (f - 0.32) / 0.36)), a = fade * Math.min(1, (1 - f) / 0.2);
    light(stretch(x - DX[dir] * R, y - DY[dir] * R, x, y, inK), a);
    if (outK > 0) {
      const tn = TURN[d][dir];
      light(stretch(x, y, x + DX[dir] * R, y + DY[dir] * R, outK), a);
      light(stretch(x, y, x + DX[tn] * R, y + DY[tn] * R, outK), a);
    }
  }
  /*
   * The portals go one way (engine.js): the light goes into the black hole and out of the white one. Each
   * says it by its own motion: the black one is a sink (specks and rings fall into it), the white one a
   * source (specks, rays and rings thrown out). Between them only a faint dotted line on the background;
   * the light swallowed crosses under the board along it and emerges (the owner, 2026-12-08: the way must
   * read from the holes themselves, not from an arrow on the way).
   */
  /** The black hole, where the light goes in: a dark core that swallows specks spiralling into it. */
  function blackHole(c, r, col) {
    const fl = Math.max(0, (flashes.get(K(c, r)) || 0) / 0.5), ph = hash(c, r, 5) * TAU;
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5));
    ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createRadialGradient(0, 0, X(0.16), 0, 0, X(0.58));
    hg.addColorStop(0, col); hg.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.3 + 0.4 * fl; ctx.fillStyle = hg; ctx.fillRect(X(-0.6), X(-0.6), X(1.2), X(1.2)); ctx.globalAlpha = 1;
    // specks falling in: each goes round as it nears the core, and fades into it
    for (let k = 0; k < 10; k++) {
      const f = ((clock * 0.55 + k / 10 + ph) % 1), rr = X(0.46 - f * 0.3), a = ph + k * 2.4 + f * 4.2;
      ctx.fillStyle = k % 3 ? col : '#ffffff'; ctx.globalAlpha = 0.9 * Math.min(1, f * 4) * (1 - f * 0.6);
      ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, X(0.035 * (1 - f * 0.5)), 0, TAU); ctx.fill();
    }
    // rings falling in: wide and faint, then tighter and brighter, then gone into the core
    for (let k = 0; k < 2; k++) {
      const f = (clock * 0.6 + k / 2) % 1;
      ctx.globalAlpha = 0.65 * Math.sin(f * Math.PI); ctx.strokeStyle = col; ctx.lineWidth = X(0.02 + f * 0.025);
      ctx.beginPath(); ctx.arc(0, 0, X(0.5 - f * 0.3), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // the swirl winding in, and the core darker than space
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 3; arm++) {
      ctx.save(); ctx.rotate(clock * 2.2 + ph + arm * TAU / 3);
      ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.lineWidth = X(0.04);
      ctx.beginPath();
      for (let k = 0; k <= 14; k++) { const a = -k / 14 * 3.2, rr = X(0.38 - k / 14 * 0.2); ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(0, 0, X(0.19), 0, TAU); ctx.fill();
    glow(col, 0.2); ctx.strokeStyle = col; ctx.lineWidth = X(0.03); ctx.beginPath(); ctx.arc(0, 0, X(0.19), 0, TAU); ctx.stroke();
    ctx.restore(); noGlow(); ctx.globalAlpha = 1;
  }
  /** The white hole, where the light comes out: a bright core that throws rays and rings outwards. */
  function whiteHole(c, r, col) {
    const fl = Math.max(0, (flashes.get(K(c, r)) || 0) / 0.5), ph = hash(c, r, 6) * TAU;
    ctx.save(); ctx.translate(X(c + 0.5), X(r + 0.5));
    ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, X(0.58));
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.3, col); hg.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.45 + 0.4 * fl; ctx.fillStyle = hg; ctx.fillRect(X(-0.6), X(-0.6), X(1.2), X(1.2));
    // rings going out, and specks thrown outwards
    for (let k = 0; k < 2; k++) {
      const f = (clock * 0.6 + k / 2) % 1;
      ctx.globalAlpha = 0.7 * (1 - f); ctx.strokeStyle = col; ctx.lineWidth = X(0.03);
      ctx.beginPath(); ctx.arc(0, 0, X(0.18 + f * 0.3), 0, TAU); ctx.stroke();
    }
    for (let k = 0; k < 8; k++) {
      const f = ((clock * 0.7 + k / 8 + ph) % 1), rr = X(0.16 + f * 0.32), a = ph + k * TAU / 8;
      ctx.fillStyle = k % 2 ? col : '#ffffff'; ctx.globalAlpha = 0.9 * (1 - f);
      ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, X(0.03), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // the rays, turning slowly the other way
    ctx.save(); ctx.rotate(-clock * 0.6 + ph); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = X(0.03);
    for (let k = 0; k < 6; k++) { ctx.rotate(TAU / 6); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(X(0.2), 0); ctx.lineTo(X(0.34), 0); ctx.stroke(); }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    glow(col, 0.35); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, X(0.15), 0, TAU); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = X(0.035); ctx.stroke();
    ctx.restore(); noGlow(); ctx.globalAlpha = 1;
  }
  /** The way under the board, from the black hole to the white one: a gentle curve, `at(0…1)` → [x, y]. */
  function underway(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    // bent sideways a little, so it never reads as a beam along a row
    const bx = (x1 + x2) / 2 - dy / len * 0.5, by = (y1 + y2) / 2 + dx / len * 0.5;
    return { len, at: t => [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * bx + t * t * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * by + t * t * y2] };
  }
  /**
   * On the background, under every piece: the faint dotted line between the two holes, and the light crossing
   * along it while it is swallowed (`jumps` of the beam), a soft glow with a short tail; once across, the line
   * stays faintly gold, so the path reads after the try.
   */
  function underground(c1, r1, c2, r2, b) {
    const { len, at } = underway(c1 + 0.5, r1 + 0.5, c2 + 0.5, r2 + 0.5), n = Math.max(6, Math.round(len * 3)), skip = 0.45 / len;
    const jump = b && b.tr.jumps && b.tr.jumps.find(j => Math.floor(j.x1) === c1 && Math.floor(j.y1) === r1);
    const k = jump ? Math.max(0, Math.min(1, (b.t - jump.t0) / (jump.t1 - jump.t0))) : -1, crossed = jump && b.t >= jump.t0;
    ctx.save();
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (t < skip || t > 1 - skip) continue;
      const [x, y] = at(t), passed = crossed && t <= k;
      ctx.fillStyle = passed ? C.yellow : '#ffffff'; ctx.globalAlpha = passed ? 0.4 * (b.ghost ? 0.7 : 1) : 0.2;
      ctx.beginPath(); ctx.arc(X(x), X(y), X(passed ? 0.03 : 0.022), 0, TAU); ctx.fill();
    }
    if (crossed && k < 1 && !b.ghost) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 6; i >= 0; i--) {
        const t = Math.max(0, k - i * 0.035), [x, y] = at(t), rr = X(0.32 - i * 0.03);
        const g = ctx.createRadialGradient(X(x), X(y), 0, X(x), X(y), rr);
        g.addColorStop(0, 'rgba(255,240,190,0.55)'); g.addColorStop(0.5, 'rgba(255,170,60,0.22)'); g.addColorStop(1, 'transparent');
        ctx.globalAlpha = 1 - i / 7; ctx.fillStyle = g; ctx.fillRect(X(x) - rr, X(y) - rr, rr * 2, rr * 2);
      }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  /* ---------------- The player's mirror ---------------- */
  function mirror(x, y, d, { scale = 1, turn = 0, alpha = 1, glint = 0, phase = 0, hint = false } = {}) {
    ctx.save(); ctx.translate(X(x), X(y)); ctx.globalAlpha = alpha;
    ctx.rotate((d ? 1 : -1) * Math.PI / 4 + turn); ctx.scale(scale, scale);
    const L = X(0.4), bar = (w, fill, dy = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(-L - w / 2, -w / 2 + dy, L * 2 + w, w, w / 2); ctx.fill(); };
    if (hint) {
      ctx.setLineDash([X(0.08), X(0.07)]); ctx.strokeStyle = C.cyan; ctx.lineWidth = X(0.05); ctx.lineCap = 'round';
      glow(C.cyan, 0.15); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.restore(); noGlow(); return;
    }
    bar(X(0.2), 'rgba(0,0,0,0.35)', X(0.07));
    bar(X(0.21), 'rgba(8,3,20,0.95)');
    const g = ctx.createLinearGradient(-L, 0, L, 0);
    g.addColorStop(0, C.cyan); g.addColorStop(0.5, '#e9fffc'); g.addColorStop(1, C.cyan);
    glow(C.cyan, 0.16 + 0.3 * glint); bar(X(0.125), g); noGlow();
    // the sheen: a slant of white that sweeps along the glass
    ctx.save(); ctx.beginPath(); ctx.roundRect(-L - X(0.06), -X(0.0625), L * 2 + X(0.12), X(0.125), X(0.06)); ctx.clip();
    const k = ((clock * 0.45 + phase) % 1.8) / 1.8, sx = -L * 1.6 + k * L * 3.2;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(sx, -X(0.1)); ctx.lineTo(sx + X(0.1), -X(0.1)); ctx.lineTo(sx + X(0.02), X(0.1)); ctx.lineTo(sx - X(0.08), X(0.1)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-L, -X(0.055), L * 2, X(0.028));
    ctx.restore();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s * L, 0, X(0.085), 0, TAU); ctx.fill();
      ctx.fillStyle = C.pink; ctx.beginPath(); ctx.arc(s * L, 0, X(0.055), 0, TAU); ctx.fill();
    }
    if (glint > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * glint; bar(X(0.2), '#ffffff'); }
    ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------------- The beam ---------------- */
  /** The one light: orange halo, gold body, cream core, white thread (beam and lit tube alike). */
  function light(path, a = 1, breathe = 1) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22 * a; ctx.strokeStyle = C.orange; ctx.lineWidth = X(0.42 * breathe); path(); ctx.stroke();
    ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = C.yellow; ctx.lineWidth = X(0.2 * breathe); path(); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = X(0.09); path(); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = X(0.04); path(); ctx.stroke();
    ctx.restore();
  }
  /** The part of a segment's stroke on its own side of each mirror it ends or starts at, cut at the glass's face. */
  function cutPoly(x1, y1, x2, y2, mm) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux, H = 0.6, g = 0.065;
    const end = (ex, ey, sgn) => {
      const d = mm.get(`${ex},${ey}`);
      if (d === undefined) return [[ex + sgn * ux * H + nx * H, ey + sgn * uy * H + ny * H], [ex + sgn * ux * H - nx * H, ey + sgn * uy * H - ny * H]];
      const r2 = Math.SQRT1_2, mx = r2, my = d ? -r2 : r2;           // the mirror's normal: «/» (1,1), «\\» (1,-1)
      const side = Math.sign((ex - sgn * ux - ex) * mx + (ey - sgn * uy - ey) * my) || 1;   // the segment's side of it
      const px = ex + mx * g * side, py = ey + my * g * side, um = ux * mx + uy * my;
      const at = h => { const qx = ex + nx * h, qy = ey + ny * h, lam = ((px - qx) * mx + (py - qy) * my) / um; return [qx + ux * lam, qy + uy * lam]; };
      return [at(H), at(-H)];
    };
    const [a1, a2] = end(x1, y1, -1), [b1, b2] = end(x2, y2, 1);
    return [a1, b1, b2, a2];
  }
  function beam(b, mirrorsList = []) {
    const { tr, t } = b, parts = [], heads = [];
    for (const s of tr.segs) {
      if (s.t0 >= t) continue;
      const k = Math.min(1, (t - s.t0) / (s.t1 - s.t0));
      let x2 = s.x1 + (s.x2 - s.x1) * k, y2 = s.y1 + (s.y2 - s.y1) * k;
      // the light leaving the board runs on into the middle of the tube
      if (k >= 1 && (s.x2 <= 0 || s.x2 >= COLS || s.y2 <= 0 || s.y2 >= ROWS)) { const l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1; x2 += (s.x2 - s.x1) / l * 0.13; y2 += (s.y2 - s.y1) / l * 0.13; }
      parts.push([s.x1, s.y1, x2, y2]);
      if (k < 1) heads.push([x2, y2]);
    }
    if (!parts.length) return;
    const path = () => { ctx.beginPath(); for (const [x1, y1, x2, y2] of parts) { ctx.moveTo(X(x1), X(y1)); ctx.lineTo(X(x2), X(y2)); } };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (!b.ghost) {
      const mm = new Map(mirrorsList.map(([c, r, d]) => [`${c + 0.5},${r + 0.5}`, d]));
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of parts) { const q = cutPoly(x1, y1, x2, y2, mm); const area = q.reduce((s2, p, i) => { const n = q[(i + 1) % 4]; return s2 + p[0] * n[1] - n[0] * p[1]; }, 0); (area < 0 ? q.reverse() : q).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), X(y))); ctx.closePath(); }
      ctx.clip();
    }
    if (b.ghost) {
      // the last try's beam, left faint until the board changes
      ctx.globalAlpha = 0.45 * (b.alpha ?? 1); ctx.strokeStyle = C.yellow; ctx.lineWidth = X(0.045); ctx.setLineDash([X(0.12), X(0.1)]);
      path(); ctx.stroke(); ctx.restore(); return;
    }
    const a = b.alpha ?? 1, breathe = 1 + 0.12 * Math.sin(clock * 7);
    light(path, a, breathe);
    // energy running along the core
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = X(0.07);
    ctx.setLineDash([X(0.07), X(0.5)]); ctx.lineDashOffset = -clock * X(3.2); path(); ctx.stroke(); ctx.setLineDash([]);
    for (const [x, y] of heads) {
      const fg = ctx.createRadialGradient(X(x), X(y), 0, X(x), X(y), X(0.5));
      fg.addColorStop(0, 'rgba(255,255,255,0.95)'); fg.addColorStop(0.3, 'rgba(255,220,110,0.55)'); fg.addColorStop(1, 'transparent');
      ctx.globalAlpha = a; ctx.fillStyle = fg; ctx.fillRect(X(x - 0.5), X(y - 0.5), X(1), X(1));
    }
    ctx.restore();
  }
  /* ---------------- Light that flies ---------------- */
  function burst(x, y, colours, n = 10, speed = 3) {
    if (reducedMotion) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65), max = 0.35 + Math.random() * 0.4;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, colour: colours[i % colours.length], size: 0.03 + Math.random() * 0.04 });
    }
  }
  /** Sparks falling into a point from round it: the black hole swallowing the light. */
  function implode(x, y, colours, n = 12) {
    if (reducedMotion) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, d = 0.5 + Math.random() * 0.25, v = 2.2 + Math.random() * 1.2, max = d / v;
      sparks.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * v, vy: -Math.sin(a) * v, life: max, max, colour: colours[i % colours.length], size: 0.03 + Math.random() * 0.03 });
    }
  }
  const ring = (x, y, colour, max = 0.5, reach = 0.8) => { if (!reducedMotion) rings.push({ x, y, colour, t: 0, max, reach }); };
  function particles() {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const g of rings) {
      const k = g.t / g.max;
      ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = g.colour; ctx.lineWidth = X(0.07 * (1 - k) + 0.01);
      ctx.beginPath(); ctx.arc(X(g.x), X(g.y), X(0.15 + ease(k) * g.reach), 0, TAU); ctx.stroke();
    }
    for (const s of sparks) {
      const k = s.life / s.max;
      ctx.globalAlpha = k; ctx.strokeStyle = s.colour; ctx.lineWidth = X(s.size * (0.4 + k)); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(s.x), X(s.y)); ctx.lineTo(X(s.x - s.vx * 0.045), X(s.y - s.vy * 0.045)); ctx.stroke();
    }
    ctx.restore();
  }

  /** What the light just did (an event of engine.js's trace): its flash, sparks and ring. */
  function event(e) {
    const x = e.c + 0.5, y = e.r + 0.5;
    if (e.type === 'mirror') { glints.set(K(e.c, e.r), 0.4); burst(x, y, [C.cyan, '#ffffff', C.yellow], 9, 3.2); ring(x, y, C.cyan, 0.3, 0.45); }
    else if (e.type === 'star') { ignited.set(e.i, 0); burst(x, y, [C.yellow, '#ffffff', C.orange], 22, 4.2); ring(x, y, C.yellow, 0.55, 0.8); ring(x, y, '#ffffff', 0.35, 0.5); }
    else if (e.type === 'rock') { heat.set(K(e.c, e.r), 0.7); burst(x - DX[e.dir] * 0.34, y - DY[e.dir] * 0.34, [C.orange, C.red, C.yellow], 14, 3.4); }
    else if (e.type === 'out') {
      const ox = x + DX[e.dir] * 0.63, oy = y + DY[e.dir] * 0.63; burst(ox, oy, ['#ffffff', C.yellow], 8, 2.4); ring(ox, oy, '#ffffff', 0.35, 0.4);
      // every star already lit: the light touching the edge lights the whole tube
      if (lastLevel && ignited.size >= lastLevel.stars.length) winFrame(ox, oy, e.dir);
    }
    else if (e.type === 'prism') { flashes.set(K(e.c, e.r), 0.5); burst(x, y, [C.cyan, C.pink, C.lime, C.yellow], 12, 3); ring(x, y, '#ffffff', 0.35, 0.5); }
    else if (e.type === 'portal') { flashes.set(K(e.c, e.r), 0.5); implode(x, y, [C.cyan, '#ffffff'], 14); }
    else if (e.type === 'emerge') { flashes.set(K(e.c, e.r), 0.5); burst(x, y, [C.pink, '#ffffff', C.yellow], 14, 3.2); ring(x, y, C.pink, 0.45, 0.7); }
    else burst(x, y, ['#ffffff', C.yellow], 8, 2.5);
  }
  /** The lantern firing: its lens flares for a moment. */
  const fire = () => { charge = 0.5; };
  /** A new board or a new try: no star lit, nothing hot. */
  function reset(all = false) { win = null; intro = null; ignited.clear(); heat.clear(); glints.clear(); flashes.clear(); if (all) { pops.clear(); flips.clear(); gone.length = 0; sparks.length = 0; rings.length = 0; } }
  const placed = (c, r) => { pops.set(K(c, r), 0); flips.delete(K(c, r)); burst(c + 0.5, r + 0.5, [C.cyan, '#ffffff'], 8, 2.4); };
  const turned = (c, r) => { flips.set(K(c, r), 0); };
  const removed = (c, r, d) => { pops.delete(K(c, r)); flips.delete(K(c, r)); gone.push({ c, r, d, t: 0 }); };
  /** Every star at once: the stage is lit. */
  function celebrate(level) {
    // a beam that ended on an asteroid or in a loop lit the tube from the lantern's side instead
    if (!win) winFrame(level.emitter[0] + 0.5, level.emitter[1] + 0.5);
    for (const [c, r] of level.stars) { burst(c + 0.5, r + 0.5, [C.yellow, C.pink, C.cyan, C.lime, '#ffffff'], 26, 5.5); ring(c + 0.5, r + 0.5, C.yellow, 0.8, 1.6); }
  }

  function tick(dt) {
    clock += dt; charge = Math.max(0, charge - dt); if (win) win.t += dt;
    if (intro && (intro.t += dt) >= 4.2) intro = null;
    for (const m of [pops, flips, ignited]) for (const [k, v] of m) m.set(k, v + dt);
    for (const m of [glints, heat, flashes]) for (const [k, v] of m) { if (v - dt <= 0) m.delete(k); else m.set(k, v - dt); }
    for (let i = gone.length - 1; i >= 0; i--) { gone[i].t += dt; if (gone[i].t > 0.18) gone.splice(i, 1); }
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94; }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t >= rings[i].max) rings.splice(i, 1); }
    if (!reducedMotion) {
      if (comet) { comet.life -= dt; comet.x += comet.vx * dt; comet.y += comet.vy * dt; if (comet.life <= 0) comet = null; }
      else if ((nextComet -= dt) <= 0) { nextComet = 5 + Math.random() * 6; comet = { x: Math.random() * COLS, y: Math.random() * ROWS * 0.5, vx: 3 + Math.random() * 2, vy: 1.2 + Math.random(), life: 0.9, max: 0.9 }; }
    }
  }

  /**
   * One frame. `s`: { level, mirrors: [[c, r, d]…], beam: { tr, t, ghost?, alpha? } | null, lit: Set of
   * star indexes, hint: [c, r, d] | null, ghost: { c, r, d, ok } | null (a mirror being dragged), off: it
   * would go back to the tray (the frame turns red), floating: { x, y, d, lift?, turn? } | null (a mirror carried in, for the
   * demos), drag: { hand: { x, y, alpha }, cell: [c, r] | null } | null (the demos' hand dragging a mirror, and
   * the cell it will land on), stage, idle: the lantern waits }.
   */
  function draw(s) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!s.level) return;
    if (view) ctx.translate(X(-view.c), X(-view.r)); else ctx.translate(X(PAD), X(PAD));
    ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, X(COLS), X(ROWS), X(0.42)); ctx.clip();
    space(s.stage || 0);
    ctx.restore();
    frame(s.stage || 0, !!s.off);
    lastLevel = s.level;
    const L = s.level;
    (L.portals || []).forEach(([c1, r1, c2, r2]) => { underground(c1, r1, c2, r2, s.beam); blackHole(c1, r1, C.cyan); whiteHole(c2, r2, C.pink); });
    for (const [c, r] of L.rocks || []) asteroid(c, r);
    for (const [c, r, d] of L.prisms || []) prism(c, r, d);
    if (prismLook === 'b' && !reducedMotion && !(s.beam && !s.beam.ghost) && !s.floating && !s.drag) for (const [c, r, d] of L.prisms || []) prismSparks(c, r, d);
    if (s.beam && s.beam.ghost) beam(s.beam);
    // a lit star is drawn over the live beam (below), so the light goes into it
    L.stars.forEach(([c, r], i) => { const lit = !!s.lit && s.lit.has(i); if (lit && s.beam && !s.beam.ghost) return; star(c, r, i, lit); });
    if (s.hint) {
      const [c, r, d] = s.hint, pulse = 0.5 + 0.5 * Math.sin(clock * 5);
      ctx.fillStyle = `rgba(46,230,214,${0.1 + 0.12 * pulse})`; ctx.strokeStyle = C.cyan; ctx.lineWidth = X(0.035);
      ctx.beginPath(); ctx.roundRect(X(c + 0.06), X(r + 0.06), X(0.88), X(0.88), X(0.16)); ctx.fill(); ctx.stroke();
      mirror(c + 0.5, r + 0.5, d, { hint: true });
    }
    for (const g of gone) mirror(g.c + 0.5, g.r + 0.5, g.d, { scale: 1 - g.t / 0.18, alpha: 1 - g.t / 0.18 });
    // the beam under the mirrors, cut at each one's glass: the glass sits on the light it turns
    if (s.beam && !s.beam.ghost) beam(s.beam, s.mirrors || []);
    for (const [c, r, d] of s.mirrors || []) {
      const k = K(c, r), p = pops.get(k), f = flips.get(k);
      // placed: it pops in past its size and settles; turned: it swings round from the other lie
      const scale = p === undefined || p > 0.28 ? 1 : 0.55 + 0.45 * ease(p / 0.28) + 0.18 * Math.sin(Math.min(1, p / 0.28) * Math.PI);
      const turn = f === undefined || f > 0.2 || reducedMotion ? 0 : (d ? -1 : 1) * (Math.PI / 2) * (1 - ease(f / 0.2));
      mirror(c + 0.5, r + 0.5, d, { scale, turn, glint: (glints.get(k) || 0) / 0.4, phase: hash(c, r, 9) * 1.8 });
    }
    // the lit stars over the beam, so the light goes into them
    if (s.beam && !s.beam.ghost) L.stars.forEach(([c, r], i) => { if (s.lit && s.lit.has(i)) star(c, r, i, true); });
    lantern(L.emitter[0], L.emitter[1], L.emitter[2], !!s.idle);
    if (s.drag && s.drag.cell) {
      // the demo's drag: the cell the mirror will land on, green, as the game's own drag
      const [c, r] = s.drag.cell; ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = C.lime; ctx.beginPath(); ctx.roundRect(X(c + 0.06), X(r + 0.06), X(0.88), X(0.88), X(0.16)); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = C.lime; ctx.lineWidth = X(0.04); ctx.stroke(); ctx.restore();
    }
    if (s.floating) {
      const lift = s.floating.lift ?? 0;
      if (lift > 0) {
        // lifted off the board: its shadow falls further and softer
        ctx.save(); ctx.translate(X(s.floating.x + 0.12 * lift), X(s.floating.y + 0.28 * lift)); ctx.rotate((s.floating.d ? 1 : -1) * Math.PI / 4 + (s.floating.turn || 0));
        ctx.filter = `blur(${X(0.05 + 0.06 * lift)}px)`; ctx.fillStyle = `rgba(0,0,0,${0.45 - 0.15 * lift})`;
        ctx.beginPath(); ctx.roundRect(X(-0.5), X(-0.1), X(1), X(0.2), X(0.1)); ctx.fill(); ctx.restore();
      }
      mirror(s.floating.x, s.floating.y, s.floating.d, { scale: s.floating.lift === undefined ? 1.08 : 1 + 0.14 * lift, turn: s.floating.turn || 0 });
    }
    if (s.drag && s.drag.hand.alpha > 0) {
      // the hand dragging it: a 👆, its fingertip on the point, a soft shadow under it
      const { x, y, alpha } = s.drag.hand;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(X(x), X(y)); ctx.rotate(-0.25); ctx.scale(0.92, 0.92);
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = X(0.12); ctx.shadowOffsetY = X(0.06);
      ctx.font = `${X(1.15)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('👆', X(0.05), X(-0.1));
      ctx.restore();
    }
    if (s.ghost) {
      // the dragged mirror, snapped to its cell: a green cell where it fits, a red one where it does not
      const { c, r, d, ok } = s.ghost, col = ok ? C.lime : C.red;
      ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(X(c + 0.06), X(r + 0.06), X(0.88), X(0.88), X(0.16)); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = col; ctx.lineWidth = X(0.04); ctx.stroke(); ctx.restore();
      mirror(c + 0.5, r + 0.5, d, { scale: 1.1, alpha: ok ? 0.85 : 0.45 });
    }
    if (intro) prismIntro();
    frameGold();
    particles();
  }

  /** A mirror alone, for the tray: it fills the canvas. */
  function piece(d = 0, faint = false) {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    dpr = devicePixelRatio || 1; canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    px = canvas.width; colours();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    mirror(0.5, 0.5, d, { alpha: faint ? 0.25 : 1, phase: 0.9 });
  }

  /** The prism's look in the lab ('today', 'a', 'b', 'c'), and 'c''s show on its cell (not under reduced motion). */
  const prismStyle = look => { prismLook = look; };
  const prismShow = (c, r, d) => { if (prismLook === 'c' && !reducedMotion) intro = { c, r, d, t: 0 }; };

  return { size, tick, draw, burst, ring, event, fire, reset, placed, turned, removed, celebrate, piece, prismStyle, prismShow, C };
}
