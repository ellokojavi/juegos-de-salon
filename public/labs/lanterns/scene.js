/**
 * Faroles: the drawing and its physics, on a canvas (the board and the cover's stage). It knows how a chandelier
 * hangs, tips and falls, and how the village lights up; what may be hung, what it costs and who plays is game.js.
 *
 * The view it draws: { root, tiles, marks, limit, duel, turn, quarters, floats, silent }. A tile is the lantern itself, shared
 * with the game: { v, kind, hidden, hang, i, slot, owner } and, kept here, where it is drawn (x, y, hx, hy, dx, dy).
 */
import { beamsOf, hangsOf, torque, side, veiled, HAND } from './engine.js';

const P = 46, GAP = 9, LEAD = 16;             // a lantern's side, the wire between two, the wire over the first
const TRAY_ROW = 58, SPRITE = 76, SHARP = 3;
const COLORS = { // the paper, light and dark, and its ink: to hang, already hung, and the duel's two sides
  free: ['#ffc46b', '#e8772e', '#3d1600'], fixed: ['#ff8a7a', '#c22a3c', '#fff3e6'], a: ['#ff9ab8', '#c92a68', '#ffffff'], b: ['#a5e8d6', '#2a8f8a', '#03302c'],
};
const WIRE = 'rgba(255,226,180,.5)', CREAM = '#fff4d9', SPARK = '#ffd98a';
const lerp = (a, z, t) => a + (z - a) * t;
const clamp = (x, a, z) => Math.max(a, Math.min(z, x));
const heat = q => (q < 0.55 ? '#a9794e' : q < 0.8 ? '#ff7a1a' : '#e0243c');

function box(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const font = size => `900 ${size}px Nunito, system-ui, sans-serif`;
function label(c, text, x, y, size, color) {
  c.font = font(size); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + size * 0.06);
}

/* ---------------- A lantern, drawn once per look and copied ---------------- */
const sprites = new Map();
// Nunito may arrive after the first ones are drawn: they are drawn again with it
globalThis.document?.fonts?.ready?.then(() => sprites.clear());
function lantern(kind, text, v, lit) {
  const key = `${kind}|${text}|${v}|${lit}`;
  if (sprites.has(key)) return sprites.get(key);
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), [hi, lo, ink] = COLORS[kind];
  cv.width = cv.height = SPRITE * SHARP; c.scale(SHARP, SHARP); c.translate(SPRITE / 2, SPRITE / 2);
  const q = P * (0.8 + 0.2 * v / 9), rx = q * 0.52, ry = q * 0.46;
  if (lit) { c.shadowColor = hi; c.shadowBlur = 24; }
  const g = c.createRadialGradient(0, 2, 2, 0, 0, rx);
  g.addColorStop(0, lit ? '#fff6d8' : hi); g.addColorStop(1, lit ? hi : lo);
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill(); c.shadowBlur = 0;
  if (!lit) { c.fillStyle = 'rgba(16,14,44,.22)'; c.fill(); }
  c.strokeStyle = 'rgba(70,20,10,.28)'; c.lineWidth = 1;
  for (const k of [0.35, 0.72]) { c.beginPath(); c.ellipse(0, 0, rx * k, ry, 0, 0, 7); c.stroke(); }
  c.fillStyle = '#3a1a14'; box(c, -rx * 0.4, -ry - 3, rx * 0.8, 5, 2); c.fill(); box(c, -rx * 0.4, ry - 2, rx * 0.8, 5, 2); c.fill();
  if (text) label(c, text, 0, 0, 25, lit ? '#4a1c00' : ink);
  sprites.set(key, cv);
  return cv;
}

/* ---------------- The night behind ---------------- */
/** Three quarters of five houses and, in the middle, the bell tower; `lit[q]` (0 to 1) is how lit quarter q is, the tower the last. */
function village(c, w, base, lit, t, k) {
  for (let i = 0; i < 15; i++) {
    const q = Math.floor(i / 5), on = lit[q], cell = w / 15, x = i * cell + 1.5, r = (i * 7919 % 13) / 13, bw = cell - 3;
    const h = (20 + r * 18 + (i % 3 === 1 ? 10 : 0)) * k, y = base - h, glow = w * 0.17;
    if (on > 0.02 && i % 5 % 2) {
      const g = c.createRadialGradient(x + bw / 2, base - 16, 2, x + bw / 2, base - 16, glow);
      g.addColorStop(0, `rgba(255,186,92,${0.42 * on})`); g.addColorStop(1, 'rgba(255,186,92,0)');
      c.fillStyle = g; c.fillRect(x + bw / 2 - glow, base - 16 - glow, glow * 2, glow * 2);
    }
    c.fillStyle = `rgb(${lerp(20, 74, on)},${lerp(26, 42, on)},${lerp(56, 58, on)})`; c.fillRect(x, y, bw, h + 3);
    c.fillStyle = `rgb(${lerp(13, 122, on)},${lerp(17, 48, on)},${lerp(40, 50, on)})`;
    c.beginPath(); c.moveTo(x - 2.5, y); c.lineTo(x + bw / 2, y - (9 + r * 7) * k); c.lineTo(x + bw + 2.5, y); c.fill();
    for (let n = 0; n < 4; n++) { // its windows come on one after another
      const light = clamp(on * 2.2 - ((i % 5) * 0.2 + n * 0.12), 0, 1), wx = x + bw * (n % 2 ? 0.58 : 0.18), wy = y + (6 + (n >> 1) * 11) * k;
      if (wy + 6 * k > base) continue;
      c.fillStyle = light ? `rgba(255,${205 + 20 * Math.sin(t * 2 + i + n)},130,${0.25 + 0.75 * light})` : '#0a1026';
      c.fillRect(wx, wy, bw * 0.24, 6 * k);
    }
  }
}
/** The bell tower: dark until the night's last chandelier, it is the end of the game. */
function tower(c, w, base, on, t, k) {
  const x = w / 2, bw = 26 * k, h = 74 * k, y = base - h;
  if (on > 0.02) {
    const r = 120 * k, g = c.createRadialGradient(x, y + 14 * k, 2, x, y + 14 * k, r);
    g.addColorStop(0, `rgba(255,214,130,${(0.5 + 0.06 * Math.sin(t * 3)) * on})`); g.addColorStop(1, 'rgba(255,214,130,0)');
    c.fillStyle = g; c.fillRect(x - r, y + 14 * k - r, r * 2, r * 2);
  }
  c.fillStyle = `rgb(${lerp(16, 96, on)},${lerp(21, 52, on)},${lerp(48, 62, on)})`; c.fillRect(x - bw / 2, y, bw, h + 3);
  c.fillStyle = `rgb(${lerp(11, 150, on)},${lerp(15, 52, on)},${lerp(36, 52, on)})`;
  c.beginPath(); c.moveTo(x - bw / 2 - 4 * k, y); c.lineTo(x, y - 26 * k); c.lineTo(x + bw / 2 + 4 * k, y); c.fill();
  const light = on > 0.3 ? '#ffe7a3' : '#0a1026';
  c.fillStyle = light; box(c, x - 7 * k, y + 7 * k, 14 * k, 17 * k, 7 * k); c.fill(); // the belfry, and its bell
  c.fillStyle = on > 0.3 ? '#a8501e' : '#1a2347'; c.save(); c.translate(x, y + 11 * k); c.rotate(on > 0.3 ? Math.sin(t * 5) * 0.35 * on : 0);
  c.beginPath(); c.moveTo(-2 * k, 0); c.lineTo(2 * k, 0); c.lineTo(5 * k, 9 * k); c.lineTo(-5 * k, 9 * k); c.fill(); c.restore();
  c.fillStyle = light; for (const [dx, dy] of [[-6, 34], [2, 34], [-6, 48], [2, 48]]) c.fillRect(x + dx * k, y + dy * k, 4 * k, 7 * k);
}
function night(c, w, h, floor, lit, t, k) {
  const L = lit.reduce((s, x) => s + x, 0) / lit.length, g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0a1230'); g.addColorStop(0.62, `rgb(${lerp(35, 88, L)},${lerp(40, 56, L)},${lerp(84, 96, L)})`); g.addColorStop(1, `rgb(${lerp(48, 170, L)},${lerp(48, 92, L)},${lerp(88, 84, L)})`);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff';
  for (let i = 0; i < 34; i++) { c.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 0.7 + i)); c.fillRect((i * 97.3) % w, (i * 53.7) % (h * 0.55), 1.6, 1.6); }
  // The moon and its halo. It shines (the owner asked for it back, 2026-12-28): what passes over it carries its own dark edge
  const mx = w * 0.9, my = 38 * k, halo = c.createRadialGradient(mx, my, 12 * k, mx, my, 62 * k);
  halo.addColorStop(0, 'rgba(255,240,196,.42)'); halo.addColorStop(1, 'rgba(255,240,196,0)');
  c.globalAlpha = 1; c.fillStyle = halo; c.fillRect(mx - 62 * k, my - 62 * k, 124 * k, 124 * k);
  c.fillStyle = '#f7edcf'; c.beginPath(); c.arc(mx, my, 15 * k, 0, 7); c.fill();
  for (const [y, a, color] of [[0.74, 22, '#121a3a'], [0.82, 16, '#0c1229']]) {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, h * y + (Math.sin(x / 61 + y * 40) * a + Math.sin(x / 23 + y * 9) * a * 0.3) * k);
    c.lineTo(w, h); c.fill();
  }
  tower(c, w, floor + 4, lit[3], t, k);
  village(c, w, floor + 4, lit, t, k);
  c.fillStyle = '#ffe58a';
  for (let i = 0; i < 9; i++) { // fireflies
    c.globalAlpha = Math.max(0, Math.sin(t * 1.6 + i * 1.3)) * 0.9;
    c.beginPath(); c.arc(w * (0.5 + 0.48 * Math.sin(t * 0.13 * (1 + i % 3 * 0.4) + i * 2.2)), h * (0.62 + 0.2 * Math.sin(t * 0.21 + i * 1.7)), 1.8, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

/* ---------------- The scene ---------------- */
/** `quiet`: reduced motion, with no breeze, sparks or turning. `demo`: a small stage with no tray; `sums`: with its weights told; `shelf`: the lanterns to hang wait at its foot. */
export function createScene(cv, { quiet = false, demo = false, sums = !demo, shelf = false } = {}) {
  const ctx = cv.getContext('2d');
  let S = null, W = 0, H = 0, dpr = 1, now = 0, last = 0;
  let floor = 0, trayH = 0, k = 1, ox = 0, oy = 0, aim = [1, 0, 0]; // `aim`: the scale and place it eases to, as strings grow
  let bits = [], notes = [], sky = [], fallen = null, enter = null, leave = null, spin = 0;
  const lit = [0, 0, 0, 0];
  const drag = { tile: null, x: 0, y: 0, vx: 0, over: null, hand: false };
  let chosen = null;

  const childWire = () => (S.marks ? 60 : 40);
  /** The rows a beam needs: a string that fills from the top (`stack`) takes only what it has and one more. */
  const rows = () => Math.max(2, ...hangsOf(S.root).filter(x => x.stack).map(x => Math.min(x.items.length, x.items.filter(Boolean).length + 1)));
  /** How wide and tall each beam hangs, so that no two strings touch. */
  function measure(bm) {
    for (const x of bm.hangs) if (x.child) measure(x.child);
    const ext = x => Math.max(P / 2, x.child ? Math.max(x.child.l, x.child.r) : 0);
    let u = 24;
    bm.hangs.forEach((x, i) => { const n = bm.hangs[i + 1]; if (n) u = Math.max(u, (ext(x) + ext(n) + 12) / (n.pos - x.pos)); });
    bm.u = u; bm.l = Math.max(...bm.hangs.map(x => -x.pos * u + ext(x))); bm.r = Math.max(...bm.hangs.map(x => x.pos * u + ext(x)));
    bm.h = Math.max(...bm.hangs.map(x => LEAD + (x.stack ? rows() : x.items.length) * (P + GAP) + (x.child ? childWire() + x.child.h : 0))) + 12;
  }
  function layout(at = false) {
    if (!S || !W) return;
    const n = S.tiles.length, trays = demo ? 0 : S.duel ? 2 : 1, per = S.duel ? HAND : n || 1;
    trayH = shelf ? 32 : demo ? 6 : trays * TRAY_ROW + 14; floor = H - trayH;
    measure(S.root);
    // Over the top beam, room for its sums, which grow with it
    const over = !sums ? 0 : S.marks ? 58 : 36, base = demo ? (sums ? 5 : 14) : 10;
    const size = Math.min(1.5, (W - 24) / (S.root.l + S.root.r), (floor - base - (demo && !sums ? 14 : 3)) / (S.root.h + over));
    aim = [size, W / 2 + (S.root.l - S.root.r) / 2 * size, base + over * size + clamp((floor - base - (S.root.h + over) * size) / 2.4, 0, 90)];
    if (at || quiet) [k, ox, oy] = aim;
    S.tiles.forEach((t, i) => {
      const row = S.duel ? t.owner : 0, at = S.duel ? t.slot : i, gap = Math.min(TRAY_ROW, (W - 24) / per);
      t.hx = W / 2 + (at - (per - 1) / 2) * gap; t.hy = shelf ? H - 17 : demo ? H + 40 : floor + 36 + row * TRAY_ROW;
      if (t.x == null) { t.x = t.hx; t.y = t.hy + 90; }
    });
  }
  /** Takes the canvas's size on the page. */
  function fit() {
    // Its laid-out size, not the drawn one: a card or a screen may still be growing as it opens
    if (!cv.clientWidth) return;
    W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    layout(true);
  }
  function set(view, { fresh = true } = {}) {
    S = view; fallen = null; leave = null; spin = 0; chosen = null; drag.tile = null; bits = bits.filter(q => q.fly); notes = [];
    if (fresh) enter = now;
    for (const bm of beamsOf(S.root)) Object.assign(bm, { a: 0, va: 0, on: 0 });
    for (const hg of hangsOf(S.root)) Object.assign(hg, { s: 0, vs: 0, lx: null, lv: 0, ax: 0, ay: 0 });
    layout(true); pose(S.root, 0, 0);
  }

  /* ---- where things are ---- */
  const spot = (hg, i) => { const d = LEAD + i * (P + GAP) + P / 2; return { x: hg.ax + Math.sin(hg.s) * d, y: hg.ay + Math.cos(hg.s) * d }; };
  const screen = (x, y) => [ox + x * k, oy + y * k];
  const placeOf = (hg, i) => { const p = spot(hg, i); return screen(p.x, p.y); };
  const tileAt = (x, y, may) => {
    let best = null, d = 34;
    for (const t of S.tiles) { if (!may(t)) continue; const [tx, ty] = t.hang ? placeOf(t.hang, t.i) : [t.x, t.y], q = Math.hypot(x - tx, y - ty); if (q < d) { d = q; best = t; } }
    return best;
  };
  /** The nearest empty place; a string that fills from the top (`stack`) only offers its next one. */
  const placeAt = (x, y, reach, own = null) => {
    let best = null, d = reach;
    for (const hg of hangsOf(S.root)) for (let i = 0; i < hg.items.length; i++) {
      // In a chandelier to solve, one of the player's own can be dropped on another: they change places
      if (hg.items[i] && hg.items[i] !== own && (S.limit || hg.items[i].fixed || !own)) continue;
      const [px, py] = placeOf(hg, i), q = Math.hypot(x - px, y - py);
      if (q < d) { d = q; best = { hg, i }; }
      if (hg.stack) break;
    }
    return best;
  };

  /* ---- what happens to them ---- */
  /** A lantern just hung: it flies from where it was let go, and its weight is felt. */
  function hung(t, from) {
    const [x, y] = placeOf(t.hang, t.i);
    t.dx = (from?.x ?? t.x) - x; t.dy = (from?.y ?? t.y) - y;
    t.hang.vs += (Math.random() - 0.5) * 1.4;
    for (const bm of beamsOf(S.root)) if (bm.hangs.includes(t.hang)) bm.va += Math.sign(t.hang.pos) * t.v * 0.12;
  }
  /** Before a lantern leaves its place: it goes home from there. */
  const unhung = t => { [t.x, t.y] = placeOf(t.hang, t.i); };
  function burst(bm, n = 16) {
    if (quiet) return;
    const [x, y] = screen(bm.x, bm.y);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 160; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, age: 0, life: 0.9, color: [SPARK, '#ff8a7a', '#ffc46b', CREAM][i % 4], r: 2 + Math.random() * 2.5 }); }
  }
  /** From every lantern, sparks to a quarter of the village, to the tower (3) or, past it, to the sky. */
  function kindle(q) {
    if (quiet) return;
    for (const hg of hangsOf(S.root)) hg.items.forEach((t, i) => {
      const [x0, y0] = placeOf(hg, i);
      for (let n = 0; n < 5; n++) { const x1 = q === 3 ? W / 2 + (Math.random() - 0.5) * 16 : q > 3 ? W * Math.random() : W * (q + 0.2 + Math.random() * 0.6) / 3; bits.push({ x: x0, y: y0, age: 0, wait: 0.1 + Math.random() * 0.4, life: 0.8, color: SPARK, r: 2.4, fly: [x0, y0, (x0 + x1) / 2 + (Math.random() - 0.5) * 160, y0 - 60 * Math.random(), x1, q === 3 ? floor - 58 : q > 3 ? H * (0.4 + Math.random() * 0.25) : floor - 14] }); }
    });
  }
  /** Everything drops. */
  function fall() {
    fallen = []; drag.tile = null;
    const body = (x, y, o) => fallen.push({ x, y, vx: (Math.random() - 0.5) * 170, vy: -90 - Math.random() * 90, rot: 0, vr: (Math.random() - 0.5) * 7, ...o });
    for (const bm of beamsOf(S.root)) body(...screen(bm.x, bm.y), { beam: bm, rot: bm.a });
    for (const hg of hangsOf(S.root)) hg.items.forEach((t, i) => { if (t) body(...placeOf(hg, i), { tile: t }); });
  }
  /** A firework over the village. */
  function firework() {
    if (quiet) return;
    const x = W * (0.15 + 0.7 * Math.random()), y = H * (0.12 + 0.3 * Math.random()), color = ['#ffd23f', '#ff8fbd', '#8ff7ee', '#ffc46b'][Math.floor(Math.random() * 4)];
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + ring * 0.15, v = (ring ? 95 : 175) * (0.92 + Math.random() * 0.16); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, age: 0, life: 1.25, color: ring ? CREAM : color, r: ring ? 1.8 : 2.6 }); }
  }
  /** The end of the night: the chandelier lets go of its lanterns, and more rise with them over the village. */
  function rise() {
    if (!quiet && !S.limit) for (const hg of hangsOf(S.root)) hg.items.forEach((t, i) => { if (!t) return; const [x, y] = placeOf(hg, i); sky.push({ x, y, v: 60 + Math.random() * 70, size: k, wait: 0, p: Math.random() * 6, v9: t.v, kind: t.kind }); hg.items[i] = null; });
    leave = now;
    if (quiet) return;
    for (let i = 0; i < 26; i++) sky.push({ x: W * (0.04 + 0.92 * Math.random()), y: floor + 20 + Math.random() * 60, v: 95 + Math.random() * 95, size: 0.28 + Math.random() * 0.5, wait: Math.random() * 2.2, p: Math.random() * 6, v9: 1 + i % 9, kind: ['free', 'fixed', 'free', 'a'][i % 4] });
  }
  const say = (text, { x = W / 2, y = floor - 18, color = '#ffffff' } = {}) => { notes = notes.filter(q => Math.abs(q.y - y) > 20); notes.push({ text, x, y, color, age: 0 }); };

  /* ---- physics: beams tip like springs, strings swing like pendulums ---- */
  function pose(bm, x, y, depth = 0) {
    bm.x = x; bm.y = y;
    const turn = spin && !quiet ? clamp((now - spin - 0.1 - depth * 0.08) / 1.5, 0, 1) : 0;
    bm.yaw = (1 - Math.cos(turn * Math.PI)) * Math.PI * (depth % 2 ? -2 : 1);
    for (const hg of bm.hangs) {
      const o = hg.pos * bm.u;
      hg.ax = x + Math.cos(bm.a) * Math.cos(bm.yaw) * o; hg.ay = y + Math.sin(bm.a) * o;
      if (hg.child) { const d = LEAD + hg.items.length * (P + GAP) + childWire() - 16; pose(hg.child, hg.ax + Math.sin(hg.s) * d, hg.ay + Math.cos(hg.s) * d, depth + 1); }
    }
  }
  function tick(dt) {
    const ease = Math.min(1, dt * 6);
    k += (aim[0] - k) * ease; ox += (aim[1] - ox) * ease; oy += (aim[2] - oy) * ease;
    for (const bm of beamsOf(S.root)) {
      const d = torque(bm), goal = S.limit ? clamp(d / S.limit * 0.24, -0.36, 0.36) : clamp(d * 0.026, -0.25, 0.25);
      if (quiet) { bm.a = goal; bm.va = 0; } else { bm.va += ((goal - bm.a) * 58 - bm.va * 5.2) * dt; bm.a += bm.va * dt; }
      bm.on += ((bm.even ? 1 : 0) - bm.on) * Math.min(1, dt * 9);
    }
    pose(S.root, 0, 0);
    if (!quiet) for (const hg of hangsOf(S.root)) {
      const v = hg.lx == null ? 0 : (hg.ax - hg.lx) / dt;
      const breeze = Math.sin(now * 1.1 + hg.pos * 2 + hg.ax * 0.01) * 0.36;
      hg.vs += (-hg.s * 26 - hg.vs * 2.1 + breeze) * dt - clamp((v - hg.lv) * 0.0035, -0.4, 0.4);
      hg.s = clamp(hg.s + hg.vs * dt, -0.5, 0.5); hg.lx = hg.ax; hg.lv = v;
      for (const t of hg.items) if (t) { const e = Math.exp(-dt * 14); t.dx = (t.dx || 0) * e; t.dy = (t.dy || 0) * e; }
    } else for (const hg of hangsOf(S.root)) for (const t of hg.items) if (t) t.dx = t.dy = 0;
    for (const t of S.tiles) if (!t.hang && drag.tile !== t) { const e = quiet ? 1 : 1 - Math.exp(-dt * 13); t.x += (t.hx - t.x) * e; t.y += (t.hy - t.y) * e; }
    for (const q of bits) {
      q.age += dt;
      if (q.fly) {
        const e = clamp((q.age - q.wait) / q.life, 0, 1), z = e * e * (3 - 2 * e), f = q.fly;
        q.x = (1 - z) ** 2 * f[0] + 2 * z * (1 - z) * f[2] + z * z * f[4]; q.y = (1 - z) ** 2 * f[1] + 2 * z * (1 - z) * f[3] + z * z * f[5];
      } else { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 320 * dt; }
    }
    bits = bits.filter(q => q.age < q.life + (q.wait || 0));
    for (const q of notes) q.age += dt;
    notes = notes.filter(q => q.age < 1.9);
    for (const q of sky) { q.wait -= dt; if (q.wait < 0) { q.y -= q.v * dt; q.x += Math.sin(now * 0.6 + q.p) * 9 * dt; } }
    sky = sky.filter(q => q.y > -60);
    if (fallen) for (const q of fallen) {
      q.vy += 1250 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
      if (q.y > floor - 14) { q.y = floor - 14; q.vy *= -0.34; q.vx *= 0.7; q.vr *= 0.5; if (Math.abs(q.vy) < 40) q.vy = q.vr = 0; }
    }
    lit.forEach((v, i) => { lit[i] += ((S.quarters?.[i] || 0) - v) * (quiet ? 1 : Math.min(1, dt * 1.8)); });
    drag.vx *= 0.9;
  }

  /* ---- drawing ---- */
  function put(t, x, y, size, rot = 0, on = false, alpha = 1, plain = false) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size, size);
    ctx.drawImage(lantern(t.kind, plain ? '' : t.hidden ? '?' : String(t.v), t.hidden ? 5 : t.v, on), -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
    ctx.restore();
  }
  function drawBeam(bm) {
    const c = ctx, xs = bm.hangs.map(x => x.pos * bm.u), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, on = bm.on > 0.5;
    c.save(); c.rotate(bm.a);
    c.save(); c.scale(Math.max(0.03, Math.abs(Math.cos(bm.yaw || 0))), 1);
    if (on) { c.shadowColor = '#ffb84a'; c.shadowBlur = 14; }
    c.lineCap = 'round'; c.strokeStyle = on ? SPARK : heat(S.limit ? Math.abs(torque(bm)) / S.limit : 0); c.lineWidth = 6;
    c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, 0); c.stroke(); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(60,30,10,.55)'; c.lineWidth = 1.5;
    for (let x = x0 + 10; x < x1; x += 18) { c.beginPath(); c.moveTo(x, -3); c.lineTo(x, 3); c.stroke(); }
    c.restore();
    if (S.marks && !spin) for (let p = bm.hangs[0].pos; p <= bm.hangs.at(-1).pos; p++) if (p) { // the distances
      c.fillStyle = CREAM; c.beginPath(); c.arc(p * bm.u, 0, 3, 0, 7); c.fill(); c.font = font(13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#0a1230'; c.strokeText(Math.abs(p), p * bm.u, -13 + 13 * 0.06);
      label(c, Math.abs(p), p * bm.u, -13, 13, CREAM);
    }
    c.restore();
    c.fillStyle = CREAM; c.beginPath(); c.arc(0, 0, 6.5, 0, 7); c.fill();
  }
  function drawBranch(bm) {
    const c = ctx, asked = drag.tile || chosen;
    for (const hg of bm.hangs) {
      const n = hg.items.length, shown = hg.stack ? Math.min(n, hg.items.filter(Boolean).length + 1) : n;
      const d = hg.child ? LEAD + n * (P + GAP) + childWire() - 16 : LEAD + shown * (P + GAP) - GAP - P / 2;
      c.strokeStyle = WIRE; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hg.ax, hg.ay); c.lineTo(hg.ax + Math.sin(hg.s) * d, hg.ay + Math.cos(hg.s) * d); c.stroke();
      if (hg.child) drawBranch(hg.child);
      const shaky = !quiet && S.limit && Math.abs(torque(bm)) / S.limit > 0.75;
      for (let i = 0; i < shown; i++) {
        const t = hg.items[i], p = spot(hg, i);
        if (!t || drag.tile === t) {
          const hot = drag.over && drag.over.hg === hg && drag.over.i === i, q = P * 0.82;
          c.save(); c.translate(p.x, p.y); c.rotate(-hg.s); box(c, -q / 2, -q / 2, q, q, 10);
          c.fillStyle = hot ? 'rgba(255,210,63,.35)' : 'rgba(20,8,36,.72)'; c.fill();
          c.setLineDash(hot ? [] : [5, 5]); c.lineWidth = hot ? 3 : 2; c.strokeStyle = hot || asked ? '#ffd23f' : WIRE; c.stroke(); c.restore();
          continue;
        }
        if (drag.over && drag.over.hg === hg && drag.over.i === i) { c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, P * 0.62, 0, 7); c.stroke(); }
        const near = spin ? 1 + 0.13 * Math.sin(bm.yaw) * Math.sign(hg.pos) : 1;
        put(t, p.x + (t.dx || 0) / k, p.y + (t.dy || 0) / k, near, -hg.s + (shaky ? Math.sin(now * 45 + i * 2) * 0.06 : 0), bm.even);
      }
    }
    c.save(); c.translate(bm.x, bm.y); drawBeam(bm); c.restore();
  }
  function drawSums() {
    const c = ctx;
    for (const bm of beamsOf(S.root)) for (const sg of [-1, 1]) {
      // Where the beams keep silent, only an even one tells its weights
      if (S.silent && !bm.even) continue;
      const hides = q => bm.hangs.some(x => Math.sign(x.pos) === q && veiled(x)), d = torque(bm);
      // Where a side hides its weight, the heavier one says how much more it weighs («+4»), so it can be worked out
      const over = d && Math.sign(d) === sg && (hides(-1) || hides(1)), text = over ? `+${Math.abs(d)}` : hides(sg) ? '?' : String(side(bm, sg));
      c.font = font(16); const w = Math.max(32, c.measureText(text).width + 16);
      const x = clamp(bm.x + sg * (w / 2 + 7), (4 - ox) / k + w / 2, (W - 4 - ox) / k - w / 2), y = bm.y - (S.marks ? 34 + Math.abs(Math.sin(bm.a)) * 34 : 21);
      // In orange: it is what that side has too much, not what is left to hang
      c.fillStyle = bm.even ? SPARK : over ? '#ff7a1a' : 'rgba(10,16,40,.88)'; box(c, x - w / 2, y - 12, w, 24, 12); c.fill(); label(c, text, x, y, 16, bm.even || over ? '#2a0d00' : '#ffe9c4');
    }
  }
  const lift = () => {
    if (quiet) return leave != null ? -H * 2 : 0;
    if (leave != null) return -H * Math.min(1, (now - leave) / 0.5) ** 2;
    return enter == null ? 0 : -H * (1 - Math.min(1, (now - enter) / 0.8)) ** 3;
  };
  function drawTray() {
    const c = ctx;
    c.fillStyle = 'rgba(5,10,28,.45)'; box(c, 8, floor + 4, W - 16, trayH - 12, 16); c.fill();
    if (S.duel && S.turn != null) { c.fillStyle = 'rgba(255,210,63,.16)'; c.strokeStyle = '#ffd23f'; c.lineWidth = 2; box(c, 10, floor + 8 + S.turn * TRAY_ROW, W - 20, 54, 14); c.fill(); c.stroke(); }
    for (const t of S.tiles) {
      if (t.hang || drag.tile === t || t.gone) continue;
      const on = chosen === t;
      put(t, t.x, t.y - (on ? 9 : 0), on ? 1.12 : 1, on && !quiet ? Math.sin(now * 7) * 0.05 : 0, false, S.duel && t.owner !== S.turn ? 0.5 : 1);
      if (on) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(t.x, t.y - 9, P * 0.68, 0, 7); c.stroke(); }
    }
  }
  function draw() {
    const c = ctx, up = lift();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    night(c, W, H, floor, lit, quiet ? 1 : now, demo ? 0.62 : 1);
    // Past the tower, each chandelier solved leaves four small lanterns floating over the hills
    for (let i = 0; i < (S.floats || 0) * 4; i++) put({ kind: ['free', 'a', 'fixed'][i % 3], v: 3 + i % 5 }, W * ((i * 0.37 + 0.09) % 0.94 + 0.03), H * (0.44 + (i * 0.173 % 0.22)) + (quiet ? 0 : Math.sin(now * 0.7 + i * 1.9) * 5), 0.3, 0, true, 0.75, true);
    for (const q of sky) if (q.wait < 0) put({ kind: q.kind, v: q.v9 }, q.x, q.y, q.size, Math.sin(now + q.p) * 0.08, true, 0.92, true);
    if (fallen) for (const q of fallen) {
      if (q.tile) { put(q.tile, q.x, q.y, k, q.rot); continue; }
      c.save(); c.translate(q.x, q.y); c.rotate(q.rot - q.beam.a); c.scale(k, k); drawBeam(q.beam); c.restore();
    } else {
      c.save(); c.translate(ox, oy + up); c.scale(k, k);
      c.strokeStyle = WIRE; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -oy / k - 1600); c.lineTo(0, 0); c.stroke();
      drawBranch(S.root);
      if (!spin && sums) drawSums();
      c.restore();
    }
    if (!demo) drawTray();
    else for (const t of S.tiles) if (!t.hang && t.y < H + 30) put(t, t.x, t.y, shelf ? 0.6 : k);
    for (const q of bits) {
      c.globalAlpha = q.fly ? (q.age < q.wait ? 0 : 0.95) : clamp(1 - q.age / q.life, 0, 1); c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    for (const q of notes) {
      c.save(); c.globalAlpha = Math.min(1, (1.9 - q.age) * 3); c.font = font(16);
      const size = Math.min(16, 16 * (W - 40) / c.measureText(q.text).width); c.font = font(size);
      const w = c.measureText(q.text).width + 24, x = clamp(q.x, w / 2 + 6, W - w / 2 - 6), y = q.y - (quiet ? 0 : q.age * 10);
      c.fillStyle = 'rgba(17,9,30,.9)'; box(c, x - w / 2, y - 16, w, 32, 16); c.fill(); label(c, q.text, x, y, size, q.color); c.restore();
    }
    if (drag.tile) put(drag.tile, drag.x, drag.y, 1.14, clamp(drag.vx * 0.02, -0.35, 0.35));
    if (drag.hand) { c.font = '38px "Apple Color Emoji", "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#000'; c.fillText('👆', drag.x + 6, drag.y + 8); }
  }
  /** One frame at `ms`: a phone that stalls takes at most 50 ms of physics. */
  function frame(ms) {
    if (!S || !W) return;
    const dt = clamp((ms - last) / 1000, 0.001, 0.05); last = ms;
    const steps = Math.ceil(dt / 0.009);
    for (let i = 0; i < steps; i++) { now += dt / steps; tick(dt / steps); }
    if (drag.tile) drag.over = drag.y < floor ? placeAt(drag.x, drag.y, 52, drag.tile) : null;
    draw();
  }

  return {
    fit, set, layout, frame, drag, tileAt, placeAt, placeOf, hung, unhung, burst, kindle, fall, rise, firework, say,
    choose: t => { chosen = t; }, chosen: () => chosen,
    spin: () => { spin = now || 0.001; }, leave: () => { leave = now; },
    /** Quarters already lit show lit, with no wait (a night resumed). */
    light: q => { lit.forEach((_, i) => { lit[i] = q[i] || 0; }); },
    clearSky: () => { sky = []; },
    size: () => ({ W, H, floor }),
    /** The village as it is, for the result and the shared image: the sky full of lanterns, with no chandelier. */
    picture() {
      const w = 600, h = 400, out = document.createElement('canvas'); out.width = w * 2; out.height = h * 2;
      const c = out.getContext('2d'); c.scale(2, 2); night(c, w, h, h - 6, lit, 1, 1.5);
      for (let i = 0; i < 17; i++) {
        const t = { kind: ['free', 'fixed', 'a'][i % 3], v: 1 + i * 4 % 9 }, size = 0.55 + (i * 37 % 10) / 14;
        c.save(); c.translate(24 + (i * 211 % 552), 40 + (i * 89 % 215)); c.rotate(Math.sin(i) * 0.12); c.scale(size, size);
        c.drawImage(lantern(t.kind, '', t.v, true), -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE); c.restore();
      }
      return out.toDataURL('image/png');
    },
  };
}
