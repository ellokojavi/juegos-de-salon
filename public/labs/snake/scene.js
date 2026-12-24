/**
 * Culebrita's drawing: the night garden, the snake, its skins and what flowers on them, on a canvas. The cover's stage
 * and the board in play use the same scene. It keeps no rule: it is given each step (`play`) and draws in between.
 * Two languages, never mixed (the owner, 2026-12-24: a line of flowers made you want to go to it): thorns are what hurts,
 * flowers are what you win. A set skin is a dark bramble; only the closed squares flower, until the run ends and all does.
 * A path that goes out through an edge is drawn again on the other side, clipped to the board (`wrapped`).
 */
import { ahead, needFor, walls, buds, SOFT } from './engine.js';

/** The house's neon (base.css), one per skin: the fruits, the snake and the flowers of that skin share it. */
export const HUES = [[255, 46, 136], [255, 122, 26], [255, 210, 63], [157, 255, 58], [46, 230, 214], [150, 95, 255]];
export const hueOf = n => HUES[((n % HUES.length) + HUES.length) % HUES.length];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const cssHue = (n, a) => css(hueOf(n), a);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const WHITE = [255, 255, 255], NIGHT = [20, 9, 44], LEAF = [30, 120, 84], BONE = [238, 228, 255], ALARM = [255, 58, 82];
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;   // grows a little past its size and settles
/** A steady number in [0, 1) for a cell: its flower keeps its kind, turn and size. */
const noise = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function createScene(canvas, { quiet = false, pad = 0 } = {}) {
  const ctx = canvas.getContext('2d');
  let S = null, W = 0, H = 0, z = 1, dpr = 1;
  let floor = null, dirty = true;
  let from = null, since = 0, span = 1;                 // the step being drawn: the snake before it, when, how long
  let flowers = new Map(), sparks = [], words = [], bulges = [], rings = [];
  let grown = false, set = new Map();                    // the run is over and the brambles flower; when each skin set
  let shake = 0, flash = 0, entered = 0, gone = null, bugWas = null, now = 0, last = 0;
  const sprites = new Map();

  /* ---------- size ---------- */
  function fit() {
    if (!S) return;
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    dpr = Math.min(globalThis.devicePixelRatio || 1, 2.5);
    z = box.width / S.cols; W = box.width; H = z * S.rows;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    sprites.clear(); dirty = true;
  }
  const xy = i => [(i % S.cols + 0.5) * z, (Math.floor(i / S.cols) + 0.5) * z];

  /* ---------- sprites: a flower drawn once per colour and kind ---------- */
  function flower(hue, kind) {
    const key = `${hue}|${kind}`;
    if (sprites.has(key)) return sprites.get(key);
    const n = Math.ceil(z * 1.5 * dpr), c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'), h = hueOf(hue), r = n * 0.44;
    g.translate(n / 2, n / 2);
    const petal = (len, wide, fill) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wide, -len * 0.35, wide * 0.9, -len, 0, -len); g.bezierCurveTo(-wide * 0.9, -len, -wide, -len * 0.35, 0, 0); g.fillStyle = fill; g.fill(); };
    const round = (count, len, wide, fill, off = 0) => { for (let i = 0; i < count; i++) { g.save(); g.rotate((i + off) * TAU / count); petal(len, wide, fill); g.restore(); } };
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, r);
    shade.addColorStop(0, css(mix(h, NIGHT, 0.25))); shade.addColorStop(0.55, css(h)); shade.addColorStop(1, css(mix(h, WHITE, 0.55)));
    round(3, r, r * 0.3, css(LEAF, 0.95), 0.5);
    if (kind === 0) round(5, r * 0.88, r * 0.52, shade);                                       // a wide five-petal one
    else if (kind === 1) { round(8, r * 0.86, r * 0.26, shade); }                               // a daisy
    else { round(6, r * 0.88, r * 0.34, shade); round(6, r * 0.55, r * 0.26, css(mix(h, WHITE, 0.6)), 0.5); }   // a double one
    g.beginPath(); g.arc(0, 0, r * 0.2, 0, TAU); g.fillStyle = kind === 1 ? css(HUES[2]) : css(mix(HUES[2], WHITE, 0.4)); g.fill();
    g.beginPath(); g.arc(0, 0, r * 0.09, 0, TAU); g.fillStyle = css(HUES[1]); g.fill();
    sprites.set(key, c);
    return c;
  }
  function bloom(cell, hue, { delay = 0, size = 1, grown = false } = {}) {
    flowers.set(cell, { hue, kind: Math.floor(noise(cell, 1) * 3), turn: noise(cell, 2) * TAU, size: size * (0.82 + noise(cell, 3) * 0.3),
      dx: (noise(cell, 4) - 0.5) * 0.24, dy: (noise(cell, 5) - 0.5) * 0.24, born: grown || quiet ? -1e6 : now + delay });
  }

  /* ---------- paths ---------- */
  /** The points of a run of neighbouring cells laid flat: past an edge they go on outside the board. */
  function flat(cells) {
    const out = [];
    let c = cells[0] % S.cols, r = Math.floor(cells[0] / S.cols);
    cells.forEach((i, k) => {
      if (k) {
        let dc = i % S.cols - cells[k - 1] % S.cols, dr = Math.floor(i / S.cols) - Math.floor(cells[k - 1] / S.cols);
        if (dc > 1) dc -= S.cols; if (dc < -1) dc += S.cols; if (dr > 1) dr -= S.rows; if (dr < -1) dr += S.rows;
        c += dc; r += dr;
      }
      out.push([(c + 0.5) * z, (r + 0.5) * z]);
    });
    return out;
  }
  /** Draws `fn` once for each side of the board the points reach. */
  function wrapped(g, pts, fn) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const [x, y] of pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
    for (const ox of [-2 * W, -W, 0, W, 2 * W]) {
      if (b + ox < -z || a + ox > W + z) continue;
      for (const oy of [-2 * H, -H, 0, H, 2 * H]) {
        if (d + oy < -z || c + oy > H + z) continue;
        g.save(); g.translate(ox, oy); fn(g); g.restore();
      }
    }
  }
  function trace(g, pts) {
    g.beginPath(); g.moveTo(...pts[0]);
    if (pts.length === 1) g.lineTo(pts[0][0] + 0.01, pts[0][1]);
    for (let k = 1; k < pts.length - 1; k++) g.quadraticCurveTo(...pts[k], (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2);
    if (pts.length > 1) g.lineTo(...pts.at(-1));
  }

  /* ---------- the ground, drawn once and again only when a skin sets or goes ---------- */
  function ground() {
    floor ||= document.createElement('canvas');
    floor.width = canvas.width; floor.height = canvas.height;
    const g = floor.getContext('2d');
    g.scale(dpr, dpr);
    const sky = g.createLinearGradient(0, 0, W * 0.4, H);
    sky.addColorStop(0, '#231046'); sky.addColorStop(0.55, '#170b36'); sky.addColorStop(1, '#0c1d3c');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < S.cols * S.rows; i++) {
      const c = i % S.cols, r = Math.floor(i / S.cols);
      if ((c + r) % 2) { g.fillStyle = 'rgba(255,255,255,0.028)'; g.fillRect(c * z, r * z, z, z); }
      // Blades of grass here and there, so the ground is not a grid
      if (noise(i, 7) > 0.78) {
        const [x, y] = xy(i), lean = (noise(i, 8) - 0.5) * z * 0.3;
        g.strokeStyle = `rgba(80,220,170,${0.1 + noise(i, 9) * 0.12})`; g.lineWidth = Math.max(1, z * 0.05); g.lineCap = 'round';
        for (const k of [-0.14, 0, 0.14]) { g.beginPath(); g.moveTo(x + k * z, y + z * 0.25); g.quadraticCurveTo(x + k * z, y, x + k * 2 * z + lean, y - z * 0.16); g.stroke(); }
      }
    }
    // The garden: closed cells glow in the colour of what closed them
    for (const i of S.garden) {
      const [x, y] = xy(i), h = hueOf(flowers.get(i)?.hue ?? 4), light = g.createRadialGradient(x, y, 0, x, y, z);
      light.addColorStop(0, css(h, 0.34)); light.addColorStop(1, css(h, 0));
      g.fillStyle = light; g.fillRect(x - z, y - z, z * 2, z * 2);
    }
    for (const k of S.skins) if (!k.soft && !grown) { if (now - (set.get(k.id) ?? -1e6) >= SPRING) bramble(g, k); }
    else if (!k.soft) {
      const pts = flat(k.cells), h = hueOf(k.id);
      wrapped(g, pts, q => {
        q.lineCap = 'round'; q.lineJoin = 'round';
        const lay = (color, width, dash = []) => { q.strokeStyle = color; q.lineWidth = z * width; q.setLineDash(dash); trace(q, pts); q.stroke(); };
        lay('rgba(5,2,16,0.55)', 0.98); lay(css(mix(h, LEAF, 0.62)), 0.84); lay(css(mix(mix(h, LEAF, 0.55), NIGHT, 0.45)), 0.64);
        lay(css(mix(h, LEAF, 0.35), 0.75), 0.3, [z * 0.02, z * 0.5]);
      });
    }
    dirty = false;
  }

  /* ---------- the bramble: a dark stem with thorns on both sides, a thread of its colour inside ---------- */
  const SPRING = 420;
  /** The thorns along a skin: [x, y, nx, ny, length, cell]. */
  function thornsOf(k, pts) {
    const out = [], add = (x, y, nx, ny, i, n) => { const l = Math.hypot(nx, ny) || 1; out.push([x, y, nx / l, ny / l, 0.24 + noise(k.cells[i], 30 + n) * 0.12, i]); };
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i], a = pts[i - 1], b = pts[i + 1];
      if (b) {
        const dx = b[0] - x, dy = b[1] - y;
        for (const t of [0.28, 0.72]) for (const s of [-1, 1]) add(x + dx * t, y + dy * t, -dy * s + dx * 0.25 * (t < 0.5 ? -1 : 1), dx * s + dy * 0.25 * (t < 0.5 ? -1 : 1), t < 0.5 ? i : i + 1, s + t * 4);
      }
      // The two ends, and the outside of a corner
      if (!a || !b) { const o = a || b, dx = o ? x - o[0] : 1, dy = o ? y - o[1] : 0; for (const r of [-0.7, 0, 0.7]) add(x, y, dx * Math.cos(r) - dy * Math.sin(r), dx * Math.sin(r) + dy * Math.cos(r), i, r * 3); }
      else { const nx = 2 * x - a[0] - b[0], ny = 2 * y - a[1] - b[1]; if (Math.hypot(nx, ny) > z * 0.5) add(x, y, nx, ny, i, 9); }
    }
    return out;
  }
  const spike = (g, [x, y, nx, ny, len], out, wide = 0.145) => {
    const r = z * 0.27, w = z * wide, tip = z * (0.36 + len * out);
    g.moveTo(x + nx * r - ny * w, y + ny * r + nx * w); g.lineTo(x + nx * tip, y + ny * tip); g.lineTo(x + nx * r + ny * w, y + ny * r - nx * w); g.closePath();
  };
  function bramble(g, k, out = 1) {
    const pts = flat(k.cells), h = hueOf(k.id), list = thornsOf(k, pts);
    wrapped(g, pts, q => {
      q.lineCap = 'round'; q.lineJoin = 'round';
      q.beginPath(); for (const t of list) spike(q, t, out);
      q.strokeStyle = 'rgb(9,3,24)'; q.lineWidth = z * 0.12; q.stroke(); q.fillStyle = css(mix(BONE, h, 0.12)); q.fill();
      const lay = (color, width, dash = []) => { q.strokeStyle = color; q.lineWidth = z * width; q.setLineDash(dash); trace(q, pts); q.stroke(); };
      lay('rgb(9,3,24)', 0.74); lay(css(mix(mix(h, NIGHT, 0.62), [70, 34, 60], 0.35)), 0.6); lay(css(mix(h, NIGHT, 0.2), 0.8), 0.1, [z * 0.3, z * 0.26]); q.setLineDash([]);
    });
  }
  /** The skins that are setting right now spring their thorns, and the thorns by the head stretch towards it in red. */
  function drawBrambles() {
    if (grown) return;
    for (const k of S.skins) {
      if (k.soft) continue;
      const age = (now - (set.get(k.id) ?? -1e6)) / SPRING;
      if (age < 1) { bramble(ctx, k, quiet ? 1 : 0.1 + 1.1 * back(clamp(age))); dirty = true; continue; }
      if (S.over || gone || !S.snake.length) continue;
      const near = k.cells.map((c, i) => [i, apart(c, S.snake[0])]).filter(([, d]) => d < 2.6);
      if (!near.length) continue;
      const pts = flat(k.cells), how = new Map(near), beat = quiet ? 1 : 0.8 + 0.2 * Math.sin(now / 70);
      wrapped(ctx, pts, q => {
        for (const t of thornsOf(k, pts)) {
          const d = how.get(t[5]);
          if (d === undefined) continue;
          const heat = clamp((2.7 - d) / 1.7) * beat;
          q.beginPath(); spike(q, t, 1 + heat * 0.7, 0.155); q.strokeStyle = 'rgb(9,3,24)'; q.lineWidth = z * 0.07; q.stroke(); q.fillStyle = css(mix(BONE, ALARM, 0.25 + heat * 0.75)); q.fill();
        }
      });
    }
  }
  /** How far two cells are, through the edges too. */
  const apart = (a, b) => { const c = Math.abs(a % S.cols - b % S.cols), r = Math.abs(Math.floor(a / S.cols) - Math.floor(b / S.cols)); return Math.hypot(Math.min(c, S.cols - c), Math.min(r, S.rows - r)); };

  /* ---------- what moves ---------- */
  function drawFlowers() {
    for (const [cell, f] of flowers) {
      const age = (now - f.born) / 620;
      if (age <= 0) continue;
      const grow = age >= 1 ? 1 : back(age), sway = quiet ? 0 : Math.sin(now / 900 + cell) * 0.07, [x, y] = xy(cell), n = z * 1.5 * f.size * grow;
      ctx.save(); ctx.translate(x + f.dx * z, y + f.dy * z); ctx.rotate(f.turn + sway + (1 - Math.min(age, 1)) * 1.4);
      ctx.drawImage(flower(f.hue, f.kind), -n / 2, -n / 2, n, n); ctx.restore();
    }
  }
  function drawSoft() {
    for (const k of S.skins) if (k.soft) {
      const pts = flat(k.cells), h = hueOf(k.id), set = clamp(1 - (k.soft - clamp((now - since) / span)) / SOFT);
      // The last steps blink, white, before it sets
      const ending = k.soft <= 4, beat = quiet ? (ending ? 1 : 0.5) : 0.5 + 0.5 * Math.sin(now / (ending ? 38 : 150));
      wrapped(ctx, pts, q => {
        q.lineCap = 'round'; q.lineJoin = 'round';
        q.strokeStyle = css(mix(h, ending ? WHITE : NIGHT, ending ? 0.2 + beat * 0.6 : 0.15), 0.3 + set * 0.3 + beat * 0.14); q.lineWidth = z * 0.8; trace(q, pts); q.stroke();
        q.strokeStyle = css(mix(h, WHITE, 0.6), 0.55 + beat * 0.3); q.lineWidth = Math.max(1.5, z * 0.09); q.setLineDash([z * 0.16, z * 0.22]); trace(q, pts); q.stroke();
        q.setLineDash([]);
      });
    }
  }

  /** Buds where the garden would flower if the snake shed now: a stem that rises and a closed flower in its colour. */
  let sprouts = new Map();
  function drawBuds() {
    const h = hueOf(S.sheds + 1);
    for (const [i, born] of sprouts) {
      const grow = quiet ? 1 : back(clamp((now - born) / 420)), [x, y] = xy(i), sway = quiet ? 0 : Math.sin(now / 500 + i) * z * 0.05;
      ctx.fillStyle = css(h, 0.13 + (quiet ? 0 : 0.05 * Math.sin(now / 300 + i))); ctx.fillRect(x - z / 2, y - z / 2, z, z);
      ctx.strokeStyle = css(mix(LEAF, HUES[3], 0.35)); ctx.lineWidth = Math.max(1.4, z * 0.08); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + z * 0.32); ctx.quadraticCurveTo(x, y, x + sway, y + z * (0.32 - 0.38 * grow)); ctx.stroke();
      ctx.fillStyle = css(mix(h, WHITE, 0.2)); ctx.beginPath(); ctx.ellipse(x + sway, y - z * 0.12 * grow, z * 0.11 * grow, z * 0.17 * grow, 0, 0, TAU); ctx.fill();
    }
  }
  function findBuds() {
    const next = new Map();
    if (!S.over) for (const i of buds(S)) next.set(i, sprouts.get(i) ?? now);
    sprouts = next;
  }

  function drawFruit() {
    if (S.fruit < 0) return;
    const [x, y] = xy(S.fruit), h = hueOf(S.sheds), kind = S.sheds % 6, lastOne = S.eaten === needFor(S.sheds) - 1;
    const beat = quiet ? 0 : Math.sin(now / 260), r = z * (0.36 + beat * 0.02);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, z * (1.25 + beat * 0.12));
    halo.addColorStop(0, css(h, 0.5)); halo.addColorStop(1, css(h, 0));
    ctx.fillStyle = halo; ctx.fillRect(x - z * 1.5, y - z * 1.5, z * 3, z * 3);
    // The fruit that sheds the skin wears a ring
    if (lastOne) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(quiet ? 0 : now / 700);
      ctx.strokeStyle = css(mix(h, WHITE, 0.5), 0.9); ctx.lineWidth = Math.max(1.5, z * 0.08); ctx.setLineDash([z * 0.28, z * 0.2]);
      ctx.beginPath(); ctx.arc(0, 0, z * 0.66, 0, TAU); ctx.stroke(); ctx.restore();
    }
    const ball = (cx, cy, rr, squash = 1) => {
      const s = ctx.createRadialGradient(cx - rr * 0.35, cy - rr * 0.4, rr * 0.1, cx, cy, rr * 1.1);
      s.addColorStop(0, css(mix(h, WHITE, 0.75))); s.addColorStop(0.35, css(h)); s.addColorStop(1, css(mix(h, NIGHT, 0.45)));
      ctx.fillStyle = s; ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * squash, 0, 0, TAU); ctx.fill();
    };
    const stem = (x0, y0, x1, y1) => { ctx.strokeStyle = css(mix(LEAF, WHITE, 0.15)); ctx.lineWidth = Math.max(1.4, z * 0.08); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y0 - (y0 - y1) * 0.4, x1, y1); ctx.stroke(); };
    const leaf = (lx, ly, a) => { ctx.save(); ctx.translate(lx, ly); ctx.rotate(a); ctx.fillStyle = css(mix(LEAF, HUES[3], 0.45)); ctx.beginPath(); ctx.ellipse(z * 0.13, 0, z * 0.15, z * 0.075, 0, 0, TAU); ctx.fill(); ctx.restore(); };
    if (kind === 0) { stem(x - r * 0.5, y, x + r * 0.2, y - r * 1.1); stem(x + r * 0.5, y + r * 0.1, x + r * 0.2, y - r * 1.1); ball(x - r * 0.5, y + r * 0.35, r * 0.62); ball(x + r * 0.55, y + r * 0.45, r * 0.62); leaf(x + r * 0.2, y - r, -0.3); }
    else if (kind === 5) { stem(x, y - r * 0.5, x + r * 0.1, y - r * 1.2); for (const [a, b] of [[-0.5, -0.35], [0.1, -0.45], [0.6, -0.2], [-0.25, 0.15], [0.32, 0.2], [0.02, 0.65]]) ball(x + a * r, y + b * r, r * 0.42); leaf(x + r * 0.1, y - r, -0.2); }
    else { ball(x, y, r, kind === 2 ? 0.8 : 0.96); stem(x, y - r * 0.7, x + r * 0.12, y - r * 1.2); leaf(x + r * 0.1, y - r * 1.02, -0.35); }
  }

  function drawBug() {
    if (!S.bug) { bugWas = null; return; }
    const [tx, ty] = xy(S.bug.at);
    // It glides to its cell, unless that is across an edge
    if (!bugWas || Math.hypot(tx - bugWas[0], ty - bugWas[1]) > z * 3) bugWas = [tx, ty];
    bugWas = [bugWas[0] + (tx - bugWas[0]) * 0.12, bugWas[1] + (ty - bugWas[1]) * 0.12];
    const x = bugWas[0], y = bugWas[1] + (quiet ? 0 : Math.sin(now / 210) * z * 0.12), flap = quiet ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(now / 95));
    const leaving = S.bug.left < 18 && !quiet ? 0.45 + 0.55 * Math.abs(Math.sin(now / 110)) : 1;
    ctx.save(); ctx.globalAlpha = leaving; ctx.translate(x, y); ctx.rotate(0.25 + (quiet ? 0 : Math.sin(now / 500) * 0.25));
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, z * 1.3); halo.addColorStop(0, css(HUES[4], 0.4)); halo.addColorStop(1, css(HUES[4], 0));
    ctx.fillStyle = halo; ctx.fillRect(-z * 1.5, -z * 1.5, z * 3, z * 3);
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side * flap, 1);
      const w = ctx.createLinearGradient(0, -z * 0.5, z * 0.6, z * 0.4); w.addColorStop(0, css(HUES[4])); w.addColorStop(1, css(HUES[5]));
      ctx.fillStyle = w;
      ctx.beginPath(); ctx.ellipse(z * 0.32, -z * 0.17, z * 0.33, z * 0.27, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(z * 0.24, z * 0.2, z * 0.22, z * 0.19, 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = css(mix(HUES[2], WHITE, 0.3)); ctx.beginPath(); ctx.arc(z * 0.38, -z * 0.18, z * 0.09, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = css(mix(NIGHT, WHITE, 0.85)); ctx.beginPath(); ctx.ellipse(0, 0, z * 0.055, z * 0.3, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawSnake() {
    const cells = S.snake;
    if (!cells.length || gone || S.over === 'crash') return;
    const p = from ? clamp((now - since) / span) : 1, moved = from && from.length && from.at(-1) !== cells.at(-1);
    const line = flat(moved ? [...cells, from.at(-1)] : cells), n = cells.length;
    const start = from ? 1 - p : 0, end = n - 1 + (moved ? 1 - p : 0);
    const at = k => (k < 0 ? [2 * line[0][0] - line[1][0], 2 * line[0][1] - line[1][1]] : k >= line.length ? line.at(-1) : line[k]);
    // Along the cells; the corners round off a little behind the head, so the head itself never jumps on a turn
    const point = d => {
      const i = Math.floor(d), f = d - i, a = at(i), b = at(i + 1), lx = a[0] + (b[0] - a[0]) * f, ly = a[1] + (b[1] - a[1]) * f;
      const w = clamp((d - start) / 0.9) * clamp((end - d) / 0.9 + 0.2);
      if (!w) return [lx, ly];
      const k = Math.round(d), u = d - k + 0.5, A = at(k - 1), B = at(k), D = at(k + 1), q = (1 - u) ** 2 / 2, r = u ** 2 / 2, m = 1 - q - r;
      return [lx + (A[0] * q + B[0] * m + D[0] * r - lx) * w, ly + (A[1] * q + B[1] * m + D[1] * r - ly) * w];
    };
    const h = hueOf(S.sheds), tail = hueOf(S.sheds + 5), appear = clamp((now - entered) / 380);
    bulges = bulges.filter(b => (now - b) / 55 < end + 2);
    const radius = d => {
      const left = end - d, taper = clamp(0.3 + left * 0.42), neck = 1 - 0.14 * clamp(1 - Math.abs(d - start - 1.1));
      let r = z * 0.385 * Math.min(taper, 1) * neck;
      for (const b of bulges) r *= 1 + 0.42 * Math.exp(-(((d - start) - (now - b) / 55) ** 2) / 0.5);
      return r * (quiet ? 1 : 0.4 + 0.6 * back(appear));
    };
    const dots = [];
    for (let d = end; d >= start; d -= 0.16) dots.push([...point(d), radius(d), d]);
    dots.push([...point(start), radius(start), start]);
    wrapped(ctx, dots, g => {
      // A dark edge, so it stands out of a skin of its own colour
      g.fillStyle = 'rgb(9,3,24)';
      for (const [x, y, r] of dots) { g.beginPath(); g.arc(x, y + z * 0.04, r + z * 0.075, 0, TAU); g.fill(); }
      for (const [x, y, r, d] of dots) { g.fillStyle = css(mix(h, mix(tail, NIGHT, 0.35), clamp(d / Math.max(6, n)) * 0.75)); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      // The light along its back, and a scale on every cell
      const back2 = dots.filter(q => q[3] < end - 0.8);
      if (back2.length > 1) { g.strokeStyle = css(mix(h, WHITE, 0.75), 0.42); g.lineWidth = z * 0.12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); back2.forEach(([x, y, r], k) => g[k ? 'lineTo' : 'moveTo'](x - r * 0.34, y - r * 0.42)); g.stroke(); }
      for (let k = Math.ceil(start) + 1; k < end; k++) {
        const [x, y] = point(k), r = radius(k) * 0.42;
        g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = css(mix(tail, WHITE, 0.35), 0.8); g.fillRect(-r / 2, -r / 2, r, r); g.restore();
      }
      head(g, point(start), point(start + 0.2), h);
    });
  }

  function head(g, [x, y], [bx, by], h) {
    const a = Math.atan2(y - by, x - bx), [fx, fy] = S.fruit >= 0 ? xy(S.fruit) : [x, y];
    const near = Math.hypot(fx - x, fy - y) / z, bite = clamp((2.1 - near) / 1.4) * (S.over ? 0 : 1);
    g.save(); g.translate(x, y); g.rotate(a);
    // The tongue flicks now and then
    const lick = quiet ? 0 : clamp(Math.sin(now / 1100 + 1) * 6 - 5);
    if (lick && !bite) {
      g.strokeStyle = css(HUES[0]); g.lineWidth = Math.max(1.2, z * 0.07); g.lineCap = 'round';
      const l = z * (0.5 + 0.34 * lick);
      g.beginPath(); g.moveTo(z * 0.4, 0); g.lineTo(l, 0); g.lineTo(l + z * 0.13, -z * 0.1); g.moveTo(l, 0); g.lineTo(l + z * 0.13, z * 0.1); g.stroke();
    }
    const skin = g.createRadialGradient(-z * 0.05, -z * 0.2, z * 0.05, 0, 0, z * 0.62);
    skin.addColorStop(0, css(mix(h, WHITE, 0.55))); skin.addColorStop(0.5, css(mix(h, WHITE, 0.12))); skin.addColorStop(1, css(mix(h, NIGHT, 0.18)));
    g.fillStyle = skin; g.strokeStyle = 'rgba(8,3,22,0.55)'; g.lineWidth = z * 0.06;
    g.beginPath();
    const jaw = bite * 0.62;
    if (jaw > 0.04) { g.moveTo(-z * 0.02, 0); g.arc(0, 0, z * 0.5, jaw, TAU - jaw); g.closePath(); }
    else g.ellipse(z * 0.03, 0, z * 0.54, z * 0.46, 0, 0, TAU);
    g.fill(); g.stroke();
    // The eyes look at the fruit
    const look = Math.atan2(fy - y, fx - x) - a, shut = !quiet && now % 3700 < 130;
    for (const side of [-1, 1]) {
      const ex = z * 0.08, ey = side * z * 0.27;
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, z * 0.17, shut ? z * 0.03 : z * 0.17, 0, 0, TAU); g.fill();
      if (!shut) {
        g.fillStyle = css(NIGHT); g.beginPath(); g.arc(ex + Math.cos(look) * z * 0.065, ey + Math.sin(look) * z * 0.065, z * 0.095, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + z * 0.05, ey - z * 0.04, z * 0.032, 0, TAU); g.fill();
      }
    }
    // From its first skin on it wears a flower
    if (S.sheds) { const n = z * 0.56; g.rotate(-a); g.drawImage(flower(S.sheds - 1, 0), -Math.cos(a) * z * 0.3 - n / 2, -Math.sin(a) * z * 0.3 - n / 2, n, n); }
    g.restore();
  }

  /** Where the snake is about to go out, and where it will come in: a light on both edges. */
  function drawEdges() {
    ctx.strokeStyle = 'rgba(46,230,214,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([z * 0.3, z * 0.3]); ctx.lineDashOffset = quiet ? 0 : now / 90;
    ctx.strokeRect(1, 1, W - 2, H - 2); ctx.setLineDash([]);
    if (S.over || gone || !S.snake.length) return;
    let i = S.snake[0];
    for (let k = 0; k < 4; k++) {
      const n = ahead(S, i, S.dir), [x, y] = xy(i), [u, v] = xy(n);
      if (Math.abs(u - x) + Math.abs(v - y) > z * 1.5) {
        const bad = walls(S).has(n) || S.snake.slice(0, -1).includes(n), h = bad ? HUES[0] : HUES[4], side = Math.abs(u - x) > z;
        for (const [px, py] of side ? [[x < u ? 0 : W, y], [x < u ? W : 0, y]] : [[x, y < v ? 0 : H], [x, y < v ? H : 0]]) {
          const light = ctx.createRadialGradient(px, py, 0, px, py, z * 1.5); light.addColorStop(0, css(h, 0.7 - k * 0.13)); light.addColorStop(1, css(h, 0));
          ctx.fillStyle = light; ctx.fillRect(px - z * 1.5, py - z * 1.5, z * 3, z * 3);
        }
        return;
      }
      i = n;
    }
  }

  function burst(x, y, hue, count, { speed = 90, petals = false, life = 700 } = {}) {
    if (quiet) return;
    for (let k = 0; k < count; k++) {
      const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.9);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, born: now, life: life * (0.7 + Math.random() * 0.6), h: mix(hueOf(hue), WHITE, Math.random() * 0.5), r: z * (petals ? 0.16 : 0.09) * (0.7 + Math.random() * 0.7), petals, spin: Math.random() * 6 });
    }
    if (sparks.length > 420) sparks = sparks.slice(-420);
  }
  function drawSparks(dt) {
    sparks = sparks.filter(p => now - p.born < p.life);
    for (const p of sparks) {
      const k = (now - p.born) / p.life;
      p.vy += (p.petals ? 40 : 160) * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.fillStyle = css(p.h, 1 - k); ctx.save(); ctx.translate(p.x, p.y);
      if (p.petals) { ctx.rotate(p.spin + k * 5); ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, TAU); } else { ctx.beginPath(); ctx.arc(0, 0, p.r * (1 - k * 0.6), 0, TAU); }
      ctx.fill(); ctx.restore();
    }
    rings = rings.filter(r => now - r.born < 800);
    for (const r of rings) { const k = (now - r.born) / 800; ctx.strokeStyle = css(r.h, (1 - k) * 0.8); ctx.lineWidth = z * 0.35 * (1 - k); ctx.beginPath(); ctx.arc(r.x, r.y, z * (0.6 + k * r.far), 0, TAU); ctx.stroke(); }
    words = words.filter(w => now - w.born < 950);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const w of words) {
      const k = (now - w.born) / 950, size = Math.max(15, z * w.size);
      ctx.globalAlpha = clamp((1 - k) * 2.2); ctx.font = `900 ${size}px Nunito, system-ui, sans-serif`; ctx.lineWidth = size * 0.22; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(12,4,30,0.85)'; const x = clamp(w.x, size, W - size), y = clamp(w.y - k * z * 1.4, size * 0.7, H - size * 0.7);
      ctx.strokeText(w.text, x, y); ctx.fillStyle = css(mix(w.h, WHITE, 0.35)); ctx.fillText(w.text, x, y); ctx.globalAlpha = 1;
    }
  }
  function drawFireflies() {
    if (quiet) return;
    for (let k = 0; k < 9; k++) {
      const x = (noise(k, 20) + Math.sin(now / (5200 + k * 700) + k) * 0.12 + 1) % 1 * W, y = (noise(k, 21) + Math.cos(now / (6100 + k * 500) + k * 2) * 0.1 + 1) % 1 * H;
      ctx.fillStyle = css(HUES[2], 0.16 + 0.34 * Math.abs(Math.sin(now / 900 + k * 1.7))); ctx.beginPath(); ctx.arc(x, y, z * 0.07, 0, TAU); ctx.fill();
    }
  }

  function draw(t) {
    if (!S || !W) return;
    now = t;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (dirty) ground();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const rock = shake && !quiet ? Math.max(0, 1 - (now - shake) / 420) : 0;
    if (rock) ctx.translate(Math.sin(now / 17) * 7 * rock, Math.cos(now / 23) * 5 * rock);
    ctx.drawImage(floor, 0, 0, W, H);
    if (!gone) drawBuds();
    drawSoft(); drawBrambles(); drawFlowers(); drawFireflies(); drawEdges();
    if (!S.over) drawFruit();
    drawBug(); drawSnake();
    if (gone && now - gone.born > 650) gone = null;
    drawSparks(dt);
    const red = flash ? Math.max(0, 1 - (now - flash) / 500) : 0;
    if (red) { ctx.fillStyle = css(HUES[0], 0.32 * red); ctx.fillRect(-10, -10, W + 20, H + 20); }
  }

  return {
    /** Lays out a whole state with nothing moving: a new game, a resumed one, the cover's. */
    set(state) {
      const sized = S && S.cols === state.cols && S.rows === state.rows && W;
      S = state; from = null; flowers = new Map(); sparks = []; words = []; rings = []; bulges = []; gone = null; bugWas = null; shake = flash = 0; entered = -1e6;
      for (const i of S.garden) bloom(i, 4, { grown: true, size: 1.05 });
      grown = false; set = new Map();
      dirty = true;
      findBuds();
      if (!sized) fit();
    },
    /** Back to the state before the last step, which is about to be taken again. */
    rewind(state) { S = state; },
    /** One step of the game: what changed, to be drawn over `ms`. `again` keeps the clock of the step it replaces. */
    play(state, events, ms, again = false) {
      const before = S;
      S = state; from = before.snake; span = ms; if (!again) since = now;
      const [hx, hy] = xy(S.snake[0]);
      for (const e of events) {
        if (e.type === 'eat') { const [x, y] = xy(e.at); bulges.push(now); burst(x, y, before.sheds, 12); if (!events.some(o => o.type === 'shed')) words.push({ text: `+${e.points}`, x, y: y - z * 0.7, born: now, h: hueOf(before.sheds), size: 0.8 }); }
        if (e.type === 'shed') {
          rings.push({ x: hx, y: hy, born: now, h: hueOf(e.skin.id), far: 5 });
          words.push({ text: `+${e.points + (events.find(o => o.type === 'eat')?.points || 0)}`, x: hx, y: hy - z * 1.4, born: now, h: hueOf(e.skin.id), size: 1.15 });
          for (const i of e.skin.cells) { const [x, y] = xy(i); burst(x, y, e.skin.id, 3, { petals: true, speed: 50 }); }
          from = null; bulges = [];
        }
        if (e.type === 'harden') { dirty = true; set.set(e.id, now); }
        if (e.type === 'garden') {
          dirty = true;
          const hue = S.skins.at(-1)?.id ?? S.sheds, [ox, oy] = xy(e.cells[0]);
          for (const i of e.cells) { const [x, y] = xy(i); bloom(i, hue + 1, { delay: 160 + Math.hypot(x - ox, y - oy) / z * 70, size: 1.05 }); burst(x, y, hue + 1, e.cells.length > 40 ? 1 : 3, { petals: true, speed: 60, life: 1100 }); }
          const mid = e.cells.reduce((a, i) => { const q = xy(i); return [a[0] + q[0] / e.cells.length, a[1] + q[1] / e.cells.length]; }, [0, 0]);
          words.push({ text: `🌸 +${e.points}`, x: mid[0], y: mid[1], born: now + 150, h: hueOf(hue + 1), size: 1.2 });
        }
        if (e.type === 'catch') {
          dirty = true;
          const [x, y] = xy(e.at); burst(x, y, 4, 18, { petals: true });
          words.push({ text: `🦋 +${e.points}`, x, y: y - z, born: now, h: HUES[4], size: 1 });
          for (const i of e.skin?.cells || []) { const q = xy(i); burst(q[0], q[1], e.skin.id, 4, { petals: true, speed: 110, life: 1000 }); }
        }
        if (e.type === 'crash') {
          shake = flash = now; from = null; bulges = []; gone = { born: now };
          e.snake.forEach((i, n) => { const [x, y] = xy(i); burst(x, y, before.sheds + (n % 2 ? 0 : 5), n < 3 ? 9 : 4, { petals: n % 2 === 0, speed: 130, life: 900 }); });
          for (const i of e.skin?.cells || []) { const q = xy(i); burst(q[0], q[1], e.skin.id, 5, { speed: 130, life: 800 }); }
          dirty = true;
          for (const k of S.skins) if (!set.has(k.id) && before.skins.find(o => o.id === k.id)?.soft) set.set(k.id, now);
        }
        // The end: every bramble left gives flowers at last
        if (e.type === 'over') { grown = true; dirty = true; S.skins.forEach((k, m) => k.cells.forEach((i, n) => bloom(i, k.id, { delay: 250 + m * 60 + n * 35, size: 0.72 }))); }
        if (e.type === 'enter') { entered = now + 650; }
      }
      findBuds();
    },
    draw, fit,
    /** How long the crash is worth looking at before the new snake waits for the finger. */
    CRASH_MS: quiet ? 200 : 900,
    /** The garden of the whole run, for the result: every skin it shed, those a crash or the butterfly took too, and what
     *  flowered, without the snake or the fruit, as an image's address. */
    picture() {
      const keep = S; S = { ...S, snake: [], fruit: -1, bug: null, over: S.over || 'x', skins: (S.laid?.length ? S.laid : S.skins).map(k => ({ ...k, soft: 0 })) };
      sprouts = new Map(); grown = true;
      sparks = []; words = []; rings = []; shake = flash = 0;
      for (const f of flowers.values()) f.born = -1e6;
      for (const k of S.skins) for (const i of k.cells) bloom(i, k.id, { grown: true, size: 0.72 });
      dirty = true; draw(now + 1);
      const url = canvas.toDataURL('image/png');
      S = keep; dirty = true;
      return url;
    },
  };
}
