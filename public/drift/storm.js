/**
 * Drift: the storm gauge (the owner, 2026-12-07, «Tormenta» out of five electric
 * variants in an artifact): the drift's charge as three big tubes of live current under the HUD, in
 * place of the three small pills (game.js `paintTurbo`). The current crawls along each tube as it fills,
 * a level reached flashes its tube and throws a small bolt down to the car, and a turbo fired strikes the
 * car with a branched bolt in its level's colour (the turbo's name pops as it hits, bigger and crackling,
 * with a white flash at levels 2 and 3), then the car crackles with current while the turbo burns and
 * the tubes drain. A charge lost fizzles grey. No numbers in the tubes (the owner). Tried in the lab
 * (`drift-storm`) and on for all the same day, in place of three small pills under the note.
 *
 * Its length is a share of the screen's width (the owner, 2026-12-07: «proporcional al ancho», 190 px
 * looked right on a Pixel 9 Pro, 412 px wide: 46 %; 30 % since 2026-12-08, «30% del ancho del viewport»), the 🔧 panel's
 * «Largo de la barra de turbo» (`view.stormShare`, tuning.js), never under 90 px; its thickness is the panel's «Grosor» (`view.stormThick`, 11 px). It sits centred under whatever HUD is above it (the standings, the note, the
 * map), wherever those are on this screen.
 *
 * With reduced motion: the tubes fill, flash and drain; no bolts, no flash, no current on the car.
 */
import { DRIFT_COLOURS } from './scenery.js';

/** The bar's length the panel offers, in % of the screen's width (the three tubes and their gaps): min, max, step; the default. */
export const STORM_SHARES = [25, 85, 1];
export const STORM_SHARE = 30;   // the owner, 2026-12-08: «30% del ancho del viewport y un poco más delgada» (46 until then)
/** The bar's thickness the panel offers, px (the tubes, not the housing): min, max, step; the default (the owner, 2026-12-08: «un control de alto de la barra»). */
export const STORM_THICKS = [6, 24, 1];
export const STORM_THICK = 11;
export const OLD_SHARE = 46;     // the default until 2026-12-08: a view that kept it gets the new one (tuning.js)
const MIN_LENGTH = 90;   // px: the shortest bar, on the narrowest phone (120 until 2026-12-08: it held 30 % of a 390 px phone at 120)

const GAP = 10;          // px between tubes
const PAD = 7;           // px of the dark housing around them
const BELOW = 10;        // px between the HUD above and the housing
const RGB = DRIFT_COLOURS.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const rgba = (lv, a) => `rgba(${RGB[lv][0]},${RGB[lv][1]},${RGB[lv][2]},${a})`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/**
 * Where the bar goes (pure, for node): `share` % of the width wide (at least 120 px), centred on a `W` × `H` stage, under the lowest
 * of the `above` boxes ({ left, right, top, bottom }) it would overlap, in the top 45 % of the screen.
 * Returns { cx, cy, length, thick, seg }.
 */
export function gaugeBox({ W, H, share = STORM_SHARE, thick: wanted = STORM_THICK, above = [] }) {
  const len = Math.max(MIN_LENGTH, Math.min(Math.round(W * share / 100), W - 2 * (PAD + 16)));
  // (the panel's «Grosor», 11 px by default: it followed the length until 2026-12-08, 14 px at 46 % of 375–390 px)
  const thick = Math.round(clamp(wanted, STORM_THICKS[0], STORM_THICKS[1]));
  const cx = W / 2, l = cx - len / 2 - PAD - 6, r = cx + len / 2 + PAD + 6;
  const floor = above.filter(b => b.right > l && b.left < r && b.top < H * 0.45).reduce((m, b) => Math.max(m, b.bottom), 0);
  return { cx, cy: floor + BELOW + PAD + thick / 2, length: len, thick, seg: (len - 2 * GAP) / 3 };
}

/**
 * How full each tube is (pure): charging, `drift` s against the levels' times `levels`; burning, what is
 * left of the turbo spread over the tubes its level lit (draining right to left).
 */
export function tubeFills({ drift = 0, boost = 0, boostMax = 1, boostLevel = 0 }, levels) {
  if (drift > 0) return levels.map((to, i) => clamp((drift - (i ? levels[i - 1] : 0)) / (to - (i ? levels[i - 1] : 0))));
  if (boost > 0 && boostLevel) { const left = clamp(boost / boostMax) * boostLevel; return levels.map((_, i) => clamp(left - i)); }
  return levels.map(() => 0);
}

/** A jagged line from a to b (midpoint displacement). */
function boltPts(x1, y1, x2, y2, disp, r, depth = 5) {
  let pts = [[x1, y1], [x2, y2]];
  for (let d = 0; d < depth; d++) {
    const n = [pts[0]];
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
      const len = Math.hypot(bx - ax, by - ay) || 1, o = (r() - 0.5) * disp;
      n.push([(ax + bx) / 2 - (by - ay) / len * o, (ay + by) / 2 + (bx - ax) / len * o], pts[k]);
    }
    pts = n; disp /= 2;
  }
  return pts;
}
/** A random source that repeats for `ms`: the current flickers at about 22 frames a second, not 60. */
function flicker(seed, t, ms = 45) { let s = (Math.floor(t / ms) * 7919 + seed) % 2147483646 + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

/**
 * The gauge on `canvas` (over the stage, the same size). `frame(state)` each frame; `fire(level)` when a
 * turbo fires (the strike); `reset()` between runs.
 */
export function storm(canvas, { quiet = () => false } = {}) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, box = null, boxAt = -1e9, box_ = null;
  const sparks = [], minis = [], flashAt = [-1e9, -1e9, -1e9];
  let last = { level: 0, drift: 0, boost: 0 }, bmax = 1, fireAt = -1e9, fireLv = 1, lostAt = -1e9, lostFills = [0, 0, 0], popAt = -1e9;

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, globalThis.devicePixelRatio || 1);
    if (w === W && h === H && d === dpr) return;
    W = w; H = h; dpr = d; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); boxAt = -1e9;
  }
  function spark(x, y, lv, n, speed, life = 0.5, g = 260) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, lv, age: 0, life, g }); }
  }
  function bolt(pts, lv, w = 1, alpha = 1) {
    ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = rgba(lv, 0.25 * alpha); ctx.lineWidth = 9 * w; ctx.stroke();
    ctx.strokeStyle = rgba(lv, 0.85 * alpha); ctx.lineWidth = 3 * w; ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.95 * alpha})`; ctx.lineWidth = 1.2 * w; ctx.stroke();
  }
  function pill(x, y, w, h) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h); }

  /**
   * One frame. `s`: { now (ms), on (in a race), drift, level, boost, boostLevel, levels,
   * length, above (the HUD's boxes, read only when asked), car: { x, y } or null }.
   */
  function frame(s) {
    fit();
    const now = s.now / 1000, dt = Math.min(0.05, Math.max(0, now - (frame.t ?? now))); frame.t = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (!s.on) { last = { level: 0, drift: 0, boost: 0 }; return; }
    const calm = quiet();
    if (now - boxAt > 0.25 || box?.wanted !== `${s.share}/${s.thick}`) { box = { ...gaugeBox({ W, H, share: s.share, thick: s.thick, above: s.above() }), wanted: `${s.share}/${s.thick}` }; boxAt = now; }
    const { cx, cy, length, thick: Hh, seg: Wt } = box, x0 = cx - length / 2;
    const car = s.car || { x: W / 2, y: H * 0.6 }, roof = car.y - H * 0.07;
    const segX = i => x0 + i * (Wt + GAP);
    box_ = { left: x0 - PAD, top: cy - Hh / 2 - PAD, right: x0 + length + PAD, bottom: cy + Hh / 2 + PAD };

    // What changed since the last frame
    if (s.drift > 0 && !(last.drift > 0)) popAt = now;
    if (s.level > last.level && s.drift > 0) for (let lv = last.level + 1; lv <= s.level; lv++) {
      flashAt[lv - 1] = now;
      if (!calm) { spark(segX(lv - 1) + Wt / 2, cy, lv, 10 + 6 * lv, 110); minis.push({ at: now, lv, seed: Math.random() * 1e6 }); }
    }
    if (last.level > 0 && !(s.drift > 0) && !(s.boost > last.boost)) { lostAt = now; lostFills = tubeFills({ drift: last.drift }, s.levels); }
    if (s.boost > last.boost + 1e-6) bmax = s.boost;
    last = { level: s.drift > 0 ? s.level : 0, drift: s.drift, boost: s.boost };

    const fills = tubeFills({ ...s, boostMax: bmax }, s.levels), lostAge = now - lostAt, lost = lostAge < 0.55 && !(s.drift > 0) && !(s.boost > 0);
    const shown = s.drift > 0 || s.boost > 0 || lost;
    const r = flicker(17, s.now);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (shown) {
      // pops in when the drift starts
      const pk = clamp((now - popAt) / 0.18), sc = 0.6 + 0.4 * (1 - (1 - pk) ** 3) + (pk < 1 ? 0.12 * Math.sin(pk * Math.PI) : 0);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0,0,0,.6)'; pill(x0 - PAD, cy - Hh / 2 - PAD, length + 2 * PAD, Hh + 2 * PAD); ctx.fill();
      const cur = s.drift > 0 ? s.level : s.boostLevel;
      for (let i = 0; i < 3; i++) {
        const x = segX(i), lv = i + 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(255,255,255,.12)'; pill(x, cy - Hh / 2, Wt, Hh); ctx.fill();
        const f = lost ? lostFills[i] * (1 - lostAge / 0.55) : fills[i];
        if (f <= 0) continue;
        const w = Wt * f;
        ctx.save(); pill(x, cy - Hh / 2, Wt, Hh); ctx.clip();
        const gr = ctx.createLinearGradient(0, cy - Hh / 2, 0, cy + Hh / 2);
        gr.addColorStop(0, lost ? 'rgba(170,170,180,.6)' : rgba(lv, 0.95)); gr.addColorStop(1, lost ? 'rgba(120,120,130,.6)' : rgba(lv, 0.55));
        ctx.fillStyle = gr; ctx.fillRect(x, cy - Hh / 2, w, Hh);
        ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, cy - Hh / 2 + 2, w, Math.max(2, Hh * 0.18));
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
        if (lost) { if (!calm && r() < 0.5) bolt(boltPts(x, cy, x + w, cy, Hh * 0.5, r, 3), 0, 0.5, 0.5); continue; }
        if (!calm) for (let k = 0; k < 1 + Math.min(2, cur); k++) bolt(boltPts(x + 2, cy, x + w, cy, Hh * 0.9, r, 4), lv, 0.55 + Hh / 40);
        if (f < 1 && s.drift > 0) {
          ctx.fillStyle = rgba(lv, 0.55); ctx.beginPath(); ctx.arc(x + w, cy, Hh * 0.75, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w, cy, Hh * 0.22, 0, 7); ctx.fill();
          if (!calm && Math.random() < 0.35) spark(x + w, cy - 2, lv, 1, 60, 0.35, 280);
        }
        const fl = 1 - (now - flashAt[i]) / 0.28;
        if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.9 * fl})`; pill(x - 3, cy - Hh / 2 - 3, Wt + 6, Hh + 6); ctx.fill(); }
        if (!calm && i < 2 && f >= 1 && fills[i + 1] > 0 && r() < 0.75) bolt(boltPts(x + Wt - 3, cy, x + Wt + GAP + 3, cy, GAP + 6, r, 3), lv + 1, 0.8);
      }
      // a full charge: stray bolts leap out of the gauge
      if (!calm && s.drift > 0 && s.level === 3 && r() < 0.6) { const a = -Math.PI / 2 + (r() - 0.5) * 2.8, len = 16 + r() * 22, sx = x0 + r() * length; bolt(boltPts(sx, cy, sx + Math.cos(a) * len, cy + Math.sin(a) * len, 12, r, 4), 3, 0.8); }
      ctx.restore();
    }
    if (!calm) {
      // each level throws a small bolt down to the car
      for (const m of minis) {
        const k = (now - m.at) / 0.16; if (k < 0 || k > 1) continue;
        const rm = flicker(m.seed, s.now, 40);
        bolt(boltPts(segX(m.lv - 1) + Wt / 2, cy + Hh / 2 + 4, car.x + (rm() - 0.5) * 40, roof + 4, 50, rm, 5), m.lv, 0.55, 1 - k);
      }
      // the strike
      const fa = now - fireAt, dur = 0.24 + 0.08 * fireLv;
      if (fa < dur) {
        const k = 1 - fa / dur, grow = clamp(fa / 0.08), rs = flicker(7, s.now, 35);
        const ex = cx + (car.x - cx) * grow, ey = cy + Hh / 2 + 4 + (roof - cy - Hh / 2 - 4) * grow;
        const main = boltPts(cx, cy + Hh / 2 + 4, ex, ey, Math.min(90, (roof - cy) * 0.35), rs, 6);
        bolt(main, fireLv, 1 + 0.3 * fireLv, k);
        for (let b = 0; b < 1 + fireLv; b++) { const p = main[10 + Math.floor(rs() * (main.length - 20))]; bolt(boltPts(p[0], p[1], p[0] + (rs() - 0.5) * 90, p[1] + 20 + rs() * 60, 30, rs, 4), fireLv, 0.6, k * 0.8); }
        if (grow >= 1) {
          const R = Math.min(W, H) * 0.3, gr = ctx.createRadialGradient(car.x, car.y, 0, car.x, car.y, R);
          gr.addColorStop(0, rgba(fireLv, 0.45 * k)); gr.addColorStop(0.4, rgba(fireLv, 0.15 * k)); gr.addColorStop(1, rgba(fireLv, 0));
          ctx.fillStyle = gr; ctx.fillRect(car.x - R, car.y - R, 2 * R, 2 * R);
        }
      }
      // while the turbo burns, current crawls over the car
      if (s.boost > 0 && fa > 0.15 && s.boostLevel) {
        const bw = W * 0.2, bh = H * 0.07;
        for (let b = 0; b < 1 + s.boostLevel; b++) {
          if (Math.random() > 0.55) continue;
          const x = car.x - bw + Math.random() * 2 * bw, y = car.y - bh + Math.random() * 2 * bh;
          bolt(boltPts(x, y, x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 30, 14, Math.random, 3), s.boostLevel, 0.55, 0.4 + 0.6 * clamp(s.boost / bmax));
        }
      }
    }
    // sparks
    for (const p of sparks) { p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].age >= sparks[i].life) sparks.splice(i, 1);
    for (const p of sparks) {
      const k = 1 - p.age / p.life;
      ctx.fillStyle = rgba(p.lv, 0.35 * k); ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.9 * k})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.1, 0, 7); ctx.fill();
    }
    for (let i = minis.length - 1; i >= 0; i--) if (now - minis[i].at > 0.2) minis.splice(i, 1);
    ctx.restore();
    frame.car = car; frame.roof = roof;
  }

  /** A turbo fired at `level`: the strike lands on the car about 0.08 s later. */
  function fire(level) {
    fireAt = (frame.t ?? 0); fireLv = Math.max(1, Math.min(3, level));
    if (!quiet() && frame.car) spark(frame.car.x, frame.roof, fireLv, 18 + 8 * fireLv, 150, 0.6, 160);
  }
  /** Where the bar was last drawn: { left, top, right, bottom } in CSS px, or null before the first. */
  const drawn = () => box_;
  function reset() { sparks.length = 0; minis.length = 0; fireAt = lostAt = popAt = -1e9; last = { level: 0, drift: 0, boost: 0 }; frame.t = undefined; ctx.clearRect(0, 0, canvas.width, canvas.height); }
  return { frame, fire, reset, box: drawn };
}
