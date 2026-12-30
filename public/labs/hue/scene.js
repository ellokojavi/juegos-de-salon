/**
 * Matiz (Hue): the drawing (C-2), on canvas, with no game state of its own: the paint as a height field holding the
 * volume of each pigment per cell (it spreads like thick paint, marbles when stirred, blends to the exact mix), the
 * bowl, the droppers on their rail, the streams and drops, the paddle; and the cover's palette that keeps marbling.
 * The colours come from engine.js, so what is drawn is what is scored. game.js owns the amounts: `onPaint` asks it
 * for each bit that lands. Quiet (reduced motion): no wobble, a short stir, a still palette.
 */
import * as E from './engine.js';

const { CAP, DROP } = E;
const RMIN = 0.3, RMAX = 1.1;  // pour rate, units per second, from the first instant to a long hold
const DH = 168;                // the machine, from its back droppers' bulbs to the front one's tip, at full size
/** The front dropper's size over a back one's: the machine reads from across the room. */
const FRONT = 1.22, BACK = 0.78;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const dpr = () => Math.min(2, globalThis.devicePixelRatio || 1);
/** Each paint's own colour as mixed (the stream, the tube) and its button's colour (the bulb). */
export const PAINT_HEX = E.PAINTS.map((_, i) => { const a = [0, 0, 0, 0, 0]; a[i] = 1; return E.hex(E.mix(a)); });
const PAINT_UI = E.PAINTS.map(p => p.ui);

export class Sim {
  constructor(N, up = 2) {
    this.N = N; this.up = up; const n = N * N;
    this.P = Array.from({ length: 5 }, () => new Float32Array(n));
    this.Q = Array.from({ length: 5 }, () => new Float32Array(n));
    this.H = new Float32Array(n); this.M = new Uint8Array(n);
    this.c = (N - 1) / 2; this.R = N / 2 - 1;
    let area = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - this.c, y - this.c) <= this.R) { this.M[y * N + x] = 1; area++; }
    this.area = area;
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = N * up;
    this.cx = this.cv.getContext('2d'); this.img = this.cx.createImageData(N * up, N * up);
    ['cr', 'cg', 'cb', 'gxA', 'gyA'].forEach((k) => { this[k] = new Float32Array(n); });
    // every cell outside the circle points at the nearest one inside, so sampling at the edge never reads empty paint
    this.NI = new Int32Array(n); this.ring = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, dx = x - this.c, dy = y - this.c, r = Math.hypot(dx, dy);
      if (this.M[i]) { this.NI[i] = i; if (r > this.R - 1.6) this.ring.push(i); continue; }
      let k = (this.R - 0.6) / r, j = -1;
      while (j < 0 && k > 0) { const xx = Math.round(this.c + dx * k), yy = Math.round(this.c + dy * k), jj = yy * N + xx; if (this.M[jj]) j = jj; k -= 0.02; }
      this.NI[i] = j < 0 ? Math.round(this.c) * N + Math.round(this.c) : j;
    }
    // which output pixels lie inside the circle: the rest stay transparent, so the image can spin and shrink
    const M2 = N * up; this.OM = new Uint8Array(M2 * M2);
    for (let oy = 0; oy < M2; oy++) for (let ox = 0; ox < M2; ox++) { const x = (ox + 0.5) / up - 0.5, y = (oy + 0.5) / up - 0.5; if (Math.hypot(x - this.c, y - this.c) <= this.R + 0.5) this.OM[oy * M2 + ox] = 1; }
    this.wet = 0; this.cover = 0;
    this.vol = 0; this.settle = 0; this.dirty = true;
  }
  clear() { this.P.forEach((a) => a.fill(0)); this.H.fill(0); this.vol = 0; this.settle = 0; this.dirty = true; }
  deposit(p, vol, gx, gy, sig = 2.3) {
    const N = this.N, M = this.M, cx = this.c + gx * this.R, cy = this.c + gy * this.R, r = Math.ceil(sig * 2.6);
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(N - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(N - 1, Math.ceil(cy + r));
    const s2 = 2 * sig * sig; let sw = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (M[y * N + x]) sw += Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / s2);
    if (!sw) return;
    const mass = vol * this.area / CAP, A = this.P[p], H = this.H;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * N + x; if (!M[i]) continue;
      const m = mass * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / s2) / sw; A[i] += m; H[i] += m;
    }
    this.vol += vol; this.settle = 2.4; this.dirty = true;
  }
  // Viscous spreading: paint flows downhill and carries its own mix; thin paint barely moves, so fronts stay sharp
  spread(iters, K = 0.2) {
    const N = this.N, H = this.H, M = this.M, P = this.P;
    let moved = 0;
    for (let it = 0; it < iters; it++) {
      const rev = it & 1;
      for (let yy = 0; yy < N; yy++) {
        const y = rev ? N - 1 - yy : yy;
        for (let xx = 0; xx < N; xx++) {
          const x = rev ? N - 1 - xx : xx, i = y * N + x;
          if (!M[i]) continue;
          for (let side = 0; side < 2; side++) {
            const j = side ? i + N : i + 1;
            if (side ? y + 1 >= N : x + 1 >= N) continue;
            if (!M[j]) continue;
            const d = H[i] - H[j];
            if (d < 1e-5 && d > -1e-5) continue;
            const s = d > 0 ? i : j, t = d > 0 ? j : i, hs = H[s];
            const mob = hs >= 0.1 ? 1 : (hs * hs) / 0.01;
            let f = K * (d > 0 ? d : -d) * mob;
            if (f > hs * 0.24) f = hs * 0.24;
            if (f < 1e-7) continue;
            const k = f / hs;
            for (let p = 0; p < 5; p++) { const a = P[p], q = a[s] * k; a[s] -= q; a[t] += q; }
            H[s] -= f; H[t] += f; moved += f;
          }
        }
      }
    }
    if (moved > 1e-4) this.dirty = true;
    return moved;
  }
  // Stirring: a shearing whirl plus the paddle's own eddy, advected semi-Lagrangian (it marbles, then blends)
  stir(dt, w, px, py, pstr) {
    const N = this.N, c = this.c, R = this.R, M = this.M, P = this.P, Q = this.Q, NI = this.NI;
    const sig2 = 2 * (N * 0.1) ** 2, lim = R - 0.8;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (!M[i]) { for (let p = 0; p < 5; p++) Q[p][i] = 0; continue; }
      const dx = x - c, dy = y - c, r = Math.sqrt(dx * dx + dy * dy) / R;
      const om = w * (1.35 - 1.05 * r);
      let ux = -dy * om, uy = dx * om;
      const qx = x - px, qy = y - py, g = pstr * Math.exp(-(qx * qx + qy * qy) / sig2);
      ux -= qy * g; uy += qx * g;
      let bx = x - ux * dt, by = y - uy * dt;
      const bdx = bx - c, bdy = by - c, br = Math.sqrt(bdx * bdx + bdy * bdy);
      if (br > lim) { bx = c + bdx * lim / br; by = c + bdy * lim / br; }
      const x0 = bx | 0, y0 = by | 0, fx = bx - x0, fy = by - y0, j = y0 * N + x0;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      // a sample just outside the circle reads its nearest cell inside, never empty paint: read as empty, the edge
      // thinned as it stirred and the white showed through in specks (the owner, 2026-12-30)
      const a00 = NI[j], a10 = NI[j + 1], a01 = NI[j + N], a11 = NI[j + N + 1];
      for (let p = 0; p < 5; p++) { const a = P[p]; Q[p][i] = a[a00] * w00 + a[a10] * w10 + a[a01] * w01 + a[a11] * w11; }
    }
    this.swap(); this.dirty = true;
  }
  diffuse(k) {
    const N = this.N, M = this.M, P = this.P, Q = this.Q;
    for (let i = 0; i < N * N; i++) {
      if (!M[i]) continue;
      for (let p = 0; p < 5; p++) {
        const a = P[p], v = a[i];
        const l = M[i - 1] ? a[i - 1] : v, r = M[i + 1] ? a[i + 1] : v, u = M[i - N] ? a[i - N] : v, d = M[i + N] ? a[i + N] : v;
        Q[p][i] = v + ((l + r + u + d) * 0.25 - v) * k;
      }
    }
    this.swap(); this.dirty = true;
  }
  // Pull every cell toward the evenly mixed tin: the exact amounts poured, so what is seen is what is scored
  blendTo(amounts, k) {
    const N = this.N, M = this.M, P = this.P, H = this.H, tg = amounts.map((a) => a / CAP);
    for (let i = 0; i < N * N; i++) {
      if (!M[i]) continue;
      let h = 0; for (let p = 0; p < 5; p++) { const a = P[p]; a[i] += (tg[p] - a[i]) * k; h += a[i]; } H[i] = h;
    }
    this.dirty = true;
  }
  swap() { const t = this.P; this.P = this.Q; this.Q = t; const N = this.N, H = this.H, P = this.P; for (let i = 0; i < N * N; i++) H[i] = P[0][i] + P[1][i] + P[2][i] + P[3][i] + P[4][i]; }
}

// Sim → pixels, at `up` times the grid. Kubelka–Munk runs once per cell; each pixel then takes a bilinear colour
// weighted by paint thickness (a dry cell adds no colour, so edges never go dark), a crisp antialiased edge,
// interpolated normals and a tight highlight. Dry pixels stay transparent: the bowl's own glaze shows through.
export function paint(sim) {
  const { N, P, H, M, img, cr, cg, cb, gxA, gyA, NI, up, OM } = sim, M2 = N * up, d = img.data;
  const KS = E.KSF, BD = E.BANDF, ENC = E.ENC, NB = E.NB, n = N * N;
  const avgH = sim.vol / CAP, G = 1.1 / (0.04 + avgH * 0.8);
  const P0 = P[0], P1 = P[1], P2 = P[2], P3 = P[3], P4 = P[4];
  let wetCells = 0;
  for (let i = 0; i < n; i++) {
    if (!M[i]) continue;
    const h = H[i];
    if (h < 1e-5) { cr[i] = cg[i] = cb[i] = 0; }
    else {
      if (h > 0.008) wetCells++;
      const inv = 1 / h, f0 = P0[i] * inv, f1 = P1[i] * inv, f2 = P2[i] * inv, f3 = P3[i] * inv, f4 = P4[i] * inv;
      let rr = 0, gg = 0, bb = 0;
      for (let k = 0; k < NB; k++) {
        const ks = f0 * KS[k] + f1 * KS[NB + k] + f2 * KS[2 * NB + k] + f3 * KS[3 * NB + k] + f4 * KS[4 * NB + k];
        const R = 1 + ks - Math.sqrt(ks * ks + 2 * ks), k3 = k * 3;
        rr += R * BD[k3]; gg += R * BD[k3 + 1]; bb += R * BD[k3 + 2];
      }
      cr[i] = rr; cg[i] = gg; cb[i] = bb;
    }
    gxA[i] = (H[NI[i - 1]] - H[NI[i + 1]]) * G; gyA[i] = (H[NI[i - N]] - H[NI[i + N]]) * G;
  }
  const inv = 1 / up, last = N - 2;
  for (let oy = 0; oy < M2; oy++) {
    let sy = (oy + 0.5) * inv - 0.5; if (sy < 0) sy = 0;
    let y0 = sy | 0; if (y0 > last) y0 = last; let fy = sy - y0; if (fy > 1) fy = 1;
    for (let ox = 0; ox < M2; ox++) {
      let sx = (ox + 0.5) * inv - 0.5; if (sx < 0) sx = 0;
      let x0 = sx | 0; if (x0 > last) x0 = last; let fx = sx - x0; if (fx > 1) fx = 1;
      const o = (oy * M2 + ox) * 4, b0 = y0 * N + x0;
      if (!OM[oy * M2 + ox]) { d[o + 3] = 0; continue; }
      const a = NI[b0], b = NI[b0 + 1], c = NI[b0 + N], e = NI[b0 + N + 1];
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const ha = H[a], hb = H[b], hc = H[c], he = H[e];
      const h = ha * w00 + hb * w10 + hc * w01 + he * w11;
      if (h < 0.003) { d[o + 3] = 0; continue; }
      const qa = w00 * ha, qb = w10 * hb, qc = w01 * hc, qe = w11 * he, qs = 1 / (qa + qb + qc + qe);
      let r = (cr[a] * qa + cr[b] * qb + cr[c] * qc + cr[e] * qe) * qs;
      let g = (cg[a] * qa + cg[b] * qb + cg[c] * qc + cg[e] * qe) * qs;
      let bl = (cb[a] * qa + cb[b] * qb + cb[c] * qc + cb[e] * qe) * qs;
      let nx = gxA[a] * w00 + gxA[b] * w10 + gxA[c] * w01 + gxA[e] * w11;
      let ny = gyA[a] * w00 + gyA[b] * w10 + gyA[c] * w01 + gyA[e] * w11;
      const nl = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= nl; ny *= nl; const nz = nl;
      // light from the upper left; thin paint at a blob's edge reads a touch darker, like a real meniscus
      const thin = h < 0.05 ? smooth(0.003, 0.05, h) : 1;
      const dif = (1 + 0.42 * (nx * -0.45 + ny * -0.55 + nz * 0.7 - 0.7)) * (0.86 + 0.14 * thin);
      const sd = nx * -0.26 + ny * -0.13 + nz * 0.957, sp = sd > 0.95 ? Math.pow(sd, 110) * 0.9 : 0;
      r = r * dif + sp; g = g * dif + sp; bl = bl * dif + sp;
      d[o] = ENC[r >= 1 ? 4096 : r <= 0 ? 0 : (r * 4096) | 0];
      d[o + 1] = ENC[g >= 1 ? 4096 : g <= 0 ? 0 : (g * 4096) | 0];
      d[o + 2] = ENC[bl >= 1 ? 4096 : bl <= 0 ? 0 : (bl * 4096) | 0];
      d[o + 3] = h < 0.012 ? 255 * smooth(0.003, 0.012, h) : 255;
    }
  }
  sim.cx.putImageData(img, 0, 0); sim.dirty = false;
  let w = 0; for (let k = 0; k < sim.ring.length; k++) if (H[sim.ring[k]] > 0.008) w++;
  sim.wet = w / sim.ring.length; sim.cover = wetCells / sim.area;
}


/**
 * The bowl on `canvas`. `onPaint(paint, volume)` returns how much of it the tin takes (0 when full); `onDrop()` and
 * `onFull()` are for sound and a notice. game.js reads `pourRate()` and `stirSpeed()` for the pour's and the stir's sound.
 */
export function createBowl(canvas, { quiet = false, onPaint = v => v, onDrop = () => {}, onFull = () => {}, onTurn = () => {} } = {}) {
  const sim = new Sim(112, 2);
  let SW = 0, SH = 0, DPR = dpr(), slots = E.ALL, pour = null, lifted = false;
  const V = { streams: [], drops: [], ripples: [], splash: [], stir: null, paddle: null, drain: 0, glint: 0, lift: 0, sq: [0, 1, 2, 3, 4].map(() => ({ x: 0, v: 0 })),
    // the machine's turn (its angle, speed and the angle it heads for) and the presses waiting for it, in order
    ang: Math.PI / 2, angV: 0, angT: Math.PI / 2, queue: [] };
  const sctx = canvas.getContext('2d');
  function geo() {
    // on a short screen the droppers shrink with the bowl, so neither swallows the other
    const cx = SW / 2, tilt = 0.46, ds = clamp(SH / 430, 0.36, 1), dh = DH * ds, gap = clamp(SH * 0.1, 10, 76);
    const rx = Math.max(28, Math.min(SW * 0.46, (SH - dh - gap - 8) / (tilt + 0.74)));
    const ry = rx * tilt, groupH = dh + gap + ry + rx * 0.74, top0 = Math.max(4, (SH - groupH) * 0.42);
    const tipY = top0 + dh, rimY = tipY + gap + ry;
    // the machine: a ring of droppers in perspective; the front one's tip is tipY, right above the bowl's middle
    const ringR = Math.min(rx * 0.62, 84 * ds + 14), ringRy = ringR * 0.28, ringY = tipY - 61 * ds * FRONT - ringRy;
    return { cx, rx, ry, tilt, rimY, tipY, ringR, ringRy, ringY, floorRx: rx * 0.64, floorY: rimY + rx * 0.22, footY: rimY + rx * 0.74, footRx: rx * 0.46, ds, lip: Math.max(6, rx * 0.075) };
  }
  function surface(g) {
    const f = clamp(sim.vol / CAP, 0, 1), k = Math.sqrt(f);
    const srx = lerp(g.floorRx, g.rx - g.lip * 1.2, k), sy = lerp(g.floorY, g.rimY + g.ry * 0.05, f);
    return { sx: g.cx, sy, srx, sry: srx * g.tilt };
  }
  /** Where paint from the front dropper lands: near the middle, a little off each time (`jit`), so pours do not stack in one dot. */
  function impactFor(g, s, jit = 0) { const gx = clamp(jit, -0.62, 0.62), gy = -0.18 - Math.abs(gx) * 0.12; return { gx, gy, x: s.sx + gx * s.srx, y: s.sy + gy * s.sry }; }
  function ellipse(ctx, x, y, rx, ry, a0 = 0, a1 = Math.PI * 2, ccw = false) { ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, a0, a1, ccw); }

  function drawScene(t) {
    const ctx = sctx; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, SW, SH);
    if (SW < 10) return;
    const g = geo(), s = surface(g), irx = g.rx - g.lip, iry = g.ry - g.lip * g.tilt;
    // shadow on the table
    let gr = ctx.createRadialGradient(g.cx, g.footY + 2, 2, g.cx, g.footY + 2, g.rx * 0.95);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    // the gradient is set after restore(): set inside save(), restore() would put back the previous frame's fill (the pink saucer)
    ctx.save(); ctx.translate(0, g.footY + 2); ctx.scale(1, 0.26); ctx.beginPath(); ctx.arc(g.cx, 0, g.rx * 0.95, 0, 7); ctx.restore(); ctx.fillStyle = gr; ctx.fill();
    body(ctx, g);
    // inside: glazed wall, then the lighter pool of the floor
    ctx.save(); ctx.beginPath(); ellipse(ctx, g.cx, g.rimY, irx, iry); ctx.clip();
    gr = ctx.createLinearGradient(0, g.rimY - iry, 0, g.rimY + iry);
    gr.addColorStop(0, '#6a5a86'); gr.addColorStop(0.35, '#b5a8cf'); gr.addColorStop(0.75, '#e2dbee'); gr.addColorStop(1, '#efeaf6');
    ctx.fillStyle = gr; ctx.fillRect(g.cx - g.rx, g.rimY - g.ry, g.rx * 2, g.ry * 2);
    ctx.save(); ctx.translate(g.cx, g.floorY); ctx.scale(1, g.tilt);
    gr = ctx.createRadialGradient(0, 0, 0, 0, 0, g.floorRx * 1.25); gr.addColorStop(0, '#f8f6fc'); gr.addColorStop(0.7, 'rgba(244,240,250,0.6)'); gr.addColorStop(1, 'rgba(244,240,250,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, g.floorRx * 1.25, 0, 7); ctx.fill(); ctx.restore();
    // the paint
    if (sim.dirty) paint(sim);
    const wet = sim.wet || 0, cover = sim.cover || 0;
    ctx.save(); ctx.translate(s.sx, s.sy); ctx.scale(1, g.tilt);
    ctx.beginPath(); ctx.arc(0, 0, s.srx, 0, 7); ctx.clip();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (V.drain > 0) {
      // draining: the paint spins down to the middle and is gone
      const dd = V.drain, k = 1 - Math.pow(dd, 1.4);
      ctx.save(); ctx.rotate(dd * dd * 3.2); ctx.globalAlpha = 1 - dd * dd * dd;
      ctx.drawImage(sim.cv, -s.srx * k, -s.srx * k, s.srx * 2 * k, s.srx * 2 * k); ctx.restore();
      gr = ctx.createRadialGradient(0, 0, 0, 0, 0, s.srx * 0.5 * k + 1); gr.addColorStop(0, `rgba(20,0,30,${0.5 * Math.sin(dd * Math.PI)})`); gr.addColorStop(1, 'rgba(20,0,30,0)');
      ctx.fillStyle = gr; ctx.fillRect(-s.srx, -s.srx, s.srx * 2, s.srx * 2);
    } else ctx.drawImage(sim.cv, -s.srx, -s.srx, s.srx * 2, s.srx * 2);
    for (const rp of V.ripples) {
      const k = rp.t / rp.life, rr2 = ((rp.size || 2) + k * (rp.grow || 26)) * (s.srx / 120);
      ctx.strokeStyle = `rgba(255,255,255,${(rp.a || 0.42) * (1 - k) * (1 - k)})`; ctx.lineWidth = 1.8 * (1 - k) + 0.4;
      ctx.beginPath(); ctx.arc(rp.gx * s.srx, rp.gy * s.srx, rr2, 0, 7); ctx.stroke();
    }
    // a slow sheen on the wet paint, the dark line where it meets the wall, and the glint once it is mixed
    if (cover > 0.02) {
      const hx = -s.srx * (0.34 + 0.06 * Math.sin(t * 0.5)), hy = -s.srx * (0.46 + 0.05 * Math.cos(t * 0.37));
      gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, s.srx * 1.1);
      gr.addColorStop(0, `rgba(255,255,255,${0.2 * cover})`); gr.addColorStop(0.4, `rgba(255,255,255,${0.04 * cover})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(-s.srx, -s.srx, s.srx * 2, s.srx * 2);
    }
    if (wet > 0.02) {
      gr = ctx.createRadialGradient(0, 0, s.srx * 0.8, 0, 0, s.srx);
      gr.addColorStop(0, 'rgba(20,0,30,0)'); gr.addColorStop(1, `rgba(20,0,30,${0.36 * wet})`);
      ctx.fillStyle = gr; ctx.fillRect(-s.srx, -s.srx, s.srx * 2, s.srx * 2);
      ctx.strokeStyle = `rgba(255,255,255,${0.4 * wet})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, s.srx - 1.6, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
    if (V.glint > 0) {
      const u = V.glint, bx = lerp(-1.6, 1.6, u) * s.srx;
      gr = ctx.createLinearGradient(bx - s.srx * 0.35, -s.srx, bx + s.srx * 0.35, s.srx);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.32 * Math.sin(u * Math.PI)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(-s.srx, -s.srx, s.srx * 2, s.srx * 2);
    }
    ctx.restore();
    // the rim's shadow on the far wall
    gr = ctx.createLinearGradient(0, g.rimY - iry, 0, g.rimY - iry * 0.25);
    gr.addColorStop(0, 'rgba(30,0,40,0.45)'); gr.addColorStop(1, 'rgba(30,0,40,0)');
    ctx.fillStyle = gr; ctx.fillRect(g.cx - g.rx, g.rimY - g.ry, g.rx * 2, g.ry);
    ctx.restore();
    rimRing(ctx, g, true);
    // the droppers lift out of the way while the paddle works
    if (V.lift < 0.99) {
      ctx.save(); ctx.globalAlpha = 1 - V.lift * 0.85; ctx.translate(0, -V.lift * (g.tipY + 12));
      machine(ctx, g);
      ctx.restore();
    }
    for (const st of V.streams) stream(ctx, st, t);
    for (const d of V.drops) drop(ctx, d);
    for (const p of V.splash) { ctx.fillStyle = p.c; ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    rimRing(ctx, g, false);
    if (V.paddle) paddle(ctx, g, s);
  }
  function body(ctx, g) {
    ctx.beginPath(); ctx.moveTo(g.cx - g.rx, g.rimY);
    ctx.bezierCurveTo(g.cx - g.rx * 1.01, g.rimY + g.rx * 0.5, g.cx - g.footRx * 1.15, g.footY, g.cx - g.footRx, g.footY);
    ctx.lineTo(g.cx + g.footRx, g.footY);
    ctx.bezierCurveTo(g.cx + g.footRx * 1.15, g.footY, g.cx + g.rx * 1.01, g.rimY + g.rx * 0.5, g.cx + g.rx, g.rimY);
    ellipse(ctx, g.cx, g.rimY, g.rx, g.ry, 0, Math.PI, false); ctx.closePath();
    let gr = ctx.createLinearGradient(g.cx - g.rx, 0, g.cx + g.rx, 0);
    gr.addColorStop(0, '#5b0b33'); gr.addColorStop(0.18, '#c2185b'); gr.addColorStop(0.36, '#ff4f9d'); gr.addColorStop(0.5, '#ff2e88'); gr.addColorStop(0.82, '#a4134e'); gr.addColorStop(1, '#4a0828');
    ctx.fillStyle = gr; ctx.fill();
    ctx.save(); ctx.clip();
    // a fine glaze line under the lip
    ctx.strokeStyle = 'rgba(255,253,247,0.55)'; ctx.lineWidth = Math.max(1.2, g.rx * 0.012);
    ctx.beginPath(); ellipse(ctx, g.cx, g.rimY + g.ry * 0.5 + g.rx * 0.07, g.rx * 0.985, g.ry * 1.02, 0.12, Math.PI - 0.12); ctx.stroke();
    // a soft vertical shine, and shade toward the foot
    gr = ctx.createLinearGradient(g.cx - g.rx * 0.62, 0, g.cx - g.rx * 0.36, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(g.cx - g.rx, g.rimY, g.rx * 2, g.rx);
    // the curve turns away from the light toward the foot, which sits in its own shadow
    gr = ctx.createLinearGradient(0, g.rimY + g.ry * 0.6, 0, g.footY);
    gr.addColorStop(0, 'rgba(40,0,30,0)'); gr.addColorStop(0.55, 'rgba(40,0,30,0.32)'); gr.addColorStop(1, 'rgba(30,0,25,0.62)');
    ctx.fillStyle = gr; ctx.fillRect(g.cx - g.rx * 1.1, g.rimY, g.rx * 2.2, g.footY - g.rimY + 2);
    ctx.fillStyle = 'rgba(25,0,20,0.45)'; ctx.beginPath(); ctx.ellipse(g.cx, g.footY, g.footRx, Math.max(2, g.footRx * g.tilt * 0.35), 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  // The lip, one ring in one gradient: the back half before the droppers, the front half after the streams
  function rimRing(ctx, g, back) {
    const w = g.lip, wy = w * g.tilt;
    ctx.save(); ctx.beginPath(); back ? ctx.rect(0, 0, SW, g.rimY) : ctx.rect(0, g.rimY, SW, SH); ctx.clip();
    ctx.beginPath(); ellipse(ctx, g.cx, g.rimY, g.rx, g.ry); ctx.moveTo(g.cx + g.rx - w, g.rimY); ellipse(ctx, g.cx, g.rimY, g.rx - w, g.ry - wy);
    const gr = ctx.createLinearGradient(0, g.rimY - g.ry, 0, g.rimY + g.ry);
    gr.addColorStop(0, '#ff8cc2'); gr.addColorStop(0.5, '#ff4f9d'); gr.addColorStop(1, '#ff3d92');
    ctx.fillStyle = gr; ctx.fill('evenodd');
    ctx.lineWidth = 1.4;
    if (back) { ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ellipse(ctx, g.cx, g.rimY, g.rx - w + 0.7, g.ry - wy + 0.4, Math.PI + 0.25, Math.PI * 2 - 0.25); ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ellipse(ctx, g.cx, g.rimY, g.rx - 1.2, g.ry - 0.7, 0.3, Math.PI - 0.3); ctx.stroke(); }
    ctx.restore();
  }
  /**
   * The machine (the owner, 2026-12-30): the five droppers on a ring seen in perspective, hanging from an axle. It turns
   * the chosen paint to the front and pours from there, so it is never mistaken for the paint buttons below. The back
   * droppers are smaller and fainter; the ring passes between them and the front ones.
   */
  function machine(ctx, g) {
    const n = slots.length, R = g.ringR, ry = g.ringRy, cy = g.ringY, step = (Math.PI * 2) / n;
    const items = slots.map((pi, k) => { const phi = V.ang + k * step; return { pi, x: g.cx + Math.cos(phi) * R, y: cy + Math.sin(phi) * ry, d: Math.sin(phi) }; }).sort((a, b) => a.d - b.d);
    const draw = it => {
      const near = (it.d + 1) / 2, s = g.ds * (BACK + (FRONT - BACK) * near), tip = it.y + 61 * s;
      ctx.save(); ctx.globalAlpha *= 0.42 + 0.58 * near; ctx.translate(it.x, tip); ctx.scale(s, s); ctx.translate(-it.x, -tip); dropper(ctx, it.x, tip, it.pi); ctx.restore();
    };
    // the axle it hangs from, and its hub
    ctx.save(); ctx.lineCap = 'round';
    let gr = ctx.createLinearGradient(g.cx - 4, 0, g.cx + 4, 0); gr.addColorStop(0, '#6f6390'); gr.addColorStop(0.5, '#e9e2f5'); gr.addColorStop(1, '#5a4f78');
    ctx.strokeStyle = gr; ctx.lineWidth = 7 * g.ds; ctx.beginPath(); ctx.moveTo(g.cx, -6); ctx.lineTo(g.cx, cy); ctx.stroke();
    ctx.restore();
    items.filter(it => it.d < 0).forEach(draw);
    // the ring: a metal band with a neon edge, and spokes to the hub
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2 * g.ds;
    for (const it of items) { ctx.beginPath(); ctx.moveTo(g.cx, cy); ctx.lineTo(it.x, it.y); ctx.stroke(); }
    gr = ctx.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, '#f2ecfb'); gr.addColorStop(0.5, '#9d91bd'); gr.addColorStop(1, '#5d5280');
    ctx.strokeStyle = gr; ctx.lineWidth = 9 * g.ds; ctx.beginPath(); ellipse(ctx, g.cx, cy, R, ry); ctx.stroke();
    ctx.shadowColor = 'rgba(46,230,214,0.7)'; ctx.shadowBlur = 10; ctx.strokeStyle = 'rgba(46,230,214,0.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ellipse(ctx, g.cx, cy + 4 * g.ds, R, ry); ctx.stroke(); ctx.shadowBlur = 0;
    gr = ctx.createRadialGradient(g.cx - 4, cy - 4, 1, g.cx, cy, 16 * g.ds); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, '#c9bfe0'); gr.addColorStop(1, '#4a4068');
    ctx.fillStyle = gr; ctx.beginPath(); ellipse(ctx, g.cx, cy, 16 * g.ds, 10 * g.ds); ctx.fill();
    ctx.restore();
    items.filter(it => it.d >= 0).forEach(draw);
  }
  function dropper(ctx, x, tipY, pi) {
    const sq = V.sq[pi].x, y = tipY, col = PAINT_UI[pi];
    const top = y - 58, tw = 14, act = clamp(sq, 0, 1);
    if (act > 0.05) { const gr = ctx.createRadialGradient(x, y + 6, 0, x, y + 6, 28); gr.addColorStop(0, hexA(col, 0.55 * act)); gr.addColorStop(1, hexA(col, 0)); ctx.fillStyle = gr; ctx.fillRect(x - 30, y - 22, 60, 54); }
    // glass tube with paint inside, then its tip
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; rr(ctx, x - tw / 2, top, tw, 50, 4); ctx.fill();
    ctx.fillStyle = PAINT_HEX[pi]; rr(ctx, x - tw / 2 + 2, top + 14 + act * 6, tw - 4, 34 - act * 6, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; rr(ctx, x - tw / 2, top, tw, 50, 4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - tw / 2 + 2.5, top + 6, 2, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.moveTo(x - 5, y - 9); ctx.lineTo(x + 5, y - 9); ctx.lineTo(x + 1.8, y); ctx.lineTo(x - 1.8, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAINT_HEX[pi]; ctx.beginPath(); ctx.moveTo(x - 2.6, y - 8); ctx.lineTo(x + 2.6, y - 8); ctx.lineTo(x + 1.2, y - 0.5); ctx.lineTo(x - 1.2, y - 0.5); ctx.closePath(); ctx.fill();
    // the rubber bulb sits on a metal collar clipped to the ring; it squashes while pouring and springs back
    ctx.save(); ctx.translate(x, top - 15); ctx.scale(1 + sq * 0.24, 1 - sq * 0.2); ctx.translate(0, sq * 2);
    let gr = ctx.createRadialGradient(-5, -8, 1, 0, 0, 17);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, col); gr.addColorStop(1, shade(col, -0.5));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, -3, 12.5, 15, 0, 0, 7); ctx.fill();
    ctx.restore();
    gr = ctx.createLinearGradient(x - 10, 0, x + 10, 0); gr.addColorStop(0, '#8c7fa8'); gr.addColorStop(0.35, '#f6f1fb'); gr.addColorStop(1, '#6f6390');
    ctx.fillStyle = gr; rr(ctx, x - 10, top - 7, 20, 9, 3); ctx.fill();
  }
  function stream(ctx, st, t) {
    const y0 = st.tail, y1 = st.head; if (y1 - y0 < 1) return;
    const w = 2.2 + 5.4 * st.r, seg = 16, pts = [];
    for (let k = 0; k <= seg; k++) {
      const u = k / seg, y = lerp(y0, y1, u), along = (y - st.y0) / Math.max(1, st.y1 - st.y0);
      const x = lerp(st.x0, st.x1, along * along) + (quiet ? 0 : Math.sin(y * 0.06 - t * 10 + st.i) * 0.9 * st.r);
      pts.push([x, y, Math.max(1.2, w * (1.15 - 0.38 * along))]);
    }
    ctx.beginPath();
    pts.forEach(([x, y, ww], k) => (k ? ctx.lineTo(x - ww / 2, y) : ctx.moveTo(x - ww / 2, y)));
    for (let k = pts.length - 1; k >= 0; k--) { const [x, y, ww] = pts[k]; ctx.lineTo(x + ww / 2, y); }
    ctx.closePath(); ctx.fillStyle = PAINT_HEX[st.i]; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(0.8, w * 0.16);
    ctx.beginPath(); pts.forEach(([x, y, ww], k) => (k ? ctx.lineTo(x - ww * 0.22, y) : ctx.moveTo(x - ww * 0.22, y))); ctx.stroke();
    if (st.landed && st.tail < st.y1 - 2) {
      // the coil where it lands, wobbling
      const cw = w * (1.25 + 0.12 * Math.sin(t * 23 + st.i));
      ctx.fillStyle = PAINT_HEX[st.i]; ctx.beginPath(); ctx.ellipse(st.x1, st.y1, cw, cw * 0.46, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.ellipse(st.x1 - cw * 0.35, st.y1 - cw * 0.12, cw * 0.38, cw * 0.14, 0, 0, 7); ctx.fill();
    }
  }
  function drop(ctx, d) {
    const k = d.form === undefined ? 1 : 0.35 + 0.65 * d.form, stretch = clamp(d.vy / 900, 0, 0.6);
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(k * (1 - stretch * 0.25), k * (1 + stretch));
    ctx.fillStyle = d.c || PAINT_HEX[d.i];
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.bezierCurveTo(5, -2, 4.5, 4, 0, 4); ctx.bezierCurveTo(-4.5, 4, -5, -2, 0, -9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-1.5, -0.5, 1.3, 0, 7); ctx.fill();
    ctx.restore();
  }
  function paddle(ctx, g, s) {
    const p = V.paddle, cx = s.sx + p.u * s.srx, cy = s.sy + p.v * s.sry;
    const lift = (1 - p.depth) * g.rx * 0.9, tipY = cy - lift, w = g.rx * 0.08;
    const topX = cx + g.rx * (0.32 + 0.1 * p.lean), topY = -24;
    ctx.save(); ctx.lineCap = 'round';
    if (p.depth > 0.6) { ctx.strokeStyle = `rgba(255,255,255,${0.45 * p.depth})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(cx, cy, w * 1.6, w * 1.6 * g.tilt, 0, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = w * 1.1; ctx.beginPath(); ctx.moveTo(cx + 5, tipY + 4); ctx.lineTo(topX + 12, topY + 8); ctx.stroke();
    const gr = ctx.createLinearGradient(cx - w, 0, cx + w, 0); gr.addColorStop(0, '#f2c98a'); gr.addColorStop(0.5, '#d89c55'); gr.addColorStop(1, '#a8702f');
    ctx.strokeStyle = gr; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx, tipY); ctx.lineTo(topX, topY); ctx.stroke();
    if (p.wetLen > 0) { ctx.strokeStyle = p.wet; ctx.beginPath(); ctx.moveTo(cx, tipY); ctx.lineTo(lerp(cx, topX, p.wetLen), lerp(tipY, topY, p.wetLen)); ctx.stroke(); }
    ctx.restore();
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function shade(h, k) { const n = parseInt(h.slice(1), 16); const f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  /** A bit of paint lands: the tin takes what fits, and it goes into the paint where it fell. */
  function add(pi, vol, gx, gy) {
    const got = onPaint(pi, vol);
    if (got > 0) sim.deposit(pi, got, gx + (Math.random() - 0.5) * 0.03, gy + (Math.random() - 0.5) * 0.03);
    return got > 0;
  }
  function update(dt) {
    const g = geo(), s = surface(g);
    // streams fall, land, feed the bowl; a released stream thins and its tail keeps falling until it lands too
    for (const st of V.streams) {
      st.t += dt; st.v = Math.min(st.v + 2600 * dt, 1500);
      const imp = impactFor(g, s, st.jit); st.x1 = imp.x; st.y1 = imp.y; st.gx = imp.gx; st.gy = imp.gy;
      if (st.on) { st.r = smooth(0, 1.3, (performance.now() - st.t0) / 1000); st.tail = st.y0; }
      else { st.r *= Math.exp(-dt * 6); st.tail = Math.min(st.y1, st.tail + st.v * dt * 1.1); }
      st.head = Math.min(st.y1, st.head + st.v * dt);
      if (st.head >= st.y1) {
        if (!st.landed) { st.landed = true; V.ripples.push({ gx: st.gx, gy: st.gy, t: 0, life: 0.9 }); }
        if (!add(st.i, lerp(RMIN, RMAX, st.r) * dt, st.gx, st.gy) && st.on) { endPour(); onFull(); }
        if (Math.random() < dt * 7) V.ripples.push({ gx: st.gx + (Math.random() - 0.5) * 0.06, gy: st.gy + (Math.random() - 0.5) * 0.04, t: 0, life: 0.8 });
        if (!quiet && Math.random() < dt * (8 + 26 * st.r)) {
          const a = -Math.PI * (0.1 + Math.random() * 0.8);
          V.splash.push({ x: st.x1, y: st.y1, vx: Math.cos(a) * (30 + Math.random() * 50), vy: Math.sin(a) * (40 + Math.random() * 70), r: 0.8 + Math.random() * 1.4, c: PAINT_HEX[st.i], t: 0, life: 0.3 });
        }
      }
    }
    V.streams = V.streams.filter(st => st.on || st.tail < st.y1 - 0.5);
    // drops swell at the tip, then fall and stretch; ghost drops are the paddle's drips, already in the mix
    for (const d of V.drops) {
      if (d.form !== undefined && d.form < 1) { d.form = Math.min(1, d.form + dt / 0.09); continue; }
      const imp = impactFor(g, s, d.jit || 0); if (!d.ghost) { d.ty = imp.y; d.tx = imp.x; }
      d.vy += 2400 * dt; d.y += d.vy * dt; d.x = lerp(d.x, d.tx, clamp(dt * 6, 0, 1));
      if (d.y >= d.ty) {
        d.done = true;
        if (!d.ghost) { add(d.i, DROP, imp.gx, imp.gy); onDrop(); }
        V.ripples.push({ gx: d.ghost ? d.gx : imp.gx, gy: d.ghost ? d.gy : imp.gy, t: 0, life: 1 });
        if (!quiet) for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.12 + Math.random() * 0.76); V.splash.push({ x: d.tx, y: d.ty, vx: Math.cos(a) * (40 + Math.random() * 70), vy: Math.sin(a) * (60 + Math.random() * 90), r: 0.9 + Math.random() * 1.6, c: d.c || PAINT_HEX[d.i], t: 0, life: 0.38 }); }
      }
    }
    V.drops = V.drops.filter(d => !d.done);
    for (const p of V.splash) { p.t += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    V.splash = V.splash.filter(p => p.t < p.life);
    for (const rp of V.ripples) rp.t += dt;
    V.ripples = V.ripples.filter(r => r.t < r.life);
    // the bulbs: a spring, so they squash while pressed and wobble back when let go
    const sub = 4, h = dt / sub;
    for (let k = 0; k < 5; k++) {
      const q = V.sq[k], tgt = pour && pour.i === k ? 1 : 0;
      for (let j = 0; j < sub; j++) { q.v += (360 * (tgt - q.x) - 16 * q.v) * h; q.x += q.v * h; }
    }
    V.lift = lerp(V.lift, lifted ? 1 : 0, clamp(dt * 5, 0, 1));
    // the machine turns: a spring, critically damped, that settles in about a quarter of a second and follows a new target at once
    for (let j = 0; j < sub; j++) { V.angV += (520 * (V.angT - V.ang) - 46 * V.angV) * h; V.ang += V.angV * h; }
    if (quiet) { V.ang = V.angT; V.angV = 0; }
    // the first press in line, once its paint is at the front: a held one pours, a tap drops one drop
    const q = V.queue[0];
    if (q && !q.started && Math.abs(V.angT - V.ang) < 0.06) {
      q.started = true;
      if (q.held) beginStream(q.pi); else { dropOne(q.pi); nextInLine(); }
    }
    if (V.drain > 0) {
      V.drain += dt / 0.75;
      sim.stir(dt, 7, sim.c, sim.c, 0);
      if (V.drain >= 1) { V.drain = 0; sim.clear(); }
    }
    if (V.glint > 0) { V.glint += dt / 1.1; if (V.glint >= 1) V.glint = 0; }
    if (sim.settle > 0 && !V.stir) { sim.spread(3, 0.21); sim.settle -= dt; }
    // stirring: the paddle dips in, whirls (it marbles), lifts out and drips; the paint ends as the exact mix
    if (V.stir) {
      const st = V.stir; st.t += dt;
      const u = clamp(st.t / st.dur, 0, 1), w = st.w * Math.sin(Math.PI * Math.min(1, u / 0.92)) ** 0.7;
      const depth = Math.min(smooth(0, 0.32, st.t), 1 - smooth(st.dur - 0.45, st.dur, st.t));
      st.theta += dt * (0.8 + w * 1.25); st.speed = w / st.w;
      const pu = Math.cos(st.theta) * 0.5, pv = Math.sin(st.theta) * 0.5;
      V.paddle = { u: pu, v: pv, wet: st.wet, depth, lean: Math.sin(st.theta), wetLen: depth > 0.95 ? 0 : (st.t > st.dur / 2 ? 0.2 : 0) };
      sim.stir(dt, w, sim.c + pu * sim.R, sim.c + pv * sim.R, w * 1.6 * depth);
      sim.spread(u < 0.6 ? 4 : 1, 0.24);
      sim.diffuse(0.1 + 0.3 * smooth(0.45, 0.92, u));
      if (u > 0.68) sim.blendTo(st.amounts, clamp(dt * 9 * smooth(0.68, 1, u) ** 1.5, 0, 1));
      st.wake = (st.wake || 0) - dt;
      if (depth > 0.6 && st.wake <= 0) { st.wake = 0.11; V.ripples.push({ gx: pu, gy: pv, t: 0, life: 0.7, size: 4, grow: 14, a: 0.3 }); }
      if (!st.dripped && st.t > st.dur - 0.3) {
        st.dripped = true;
        const x = s.sx + pu * s.srx, y = s.sy + pv * s.sry;
        V.drops.push({ ghost: true, c: st.wet, x, y: y - g.rx * 0.25, vy: 0, tx: x, ty: y, gx: pu, gy: pv });
      }
      if (u >= 1) {
        sim.blendTo(st.amounts, 1); V.paddle = null; V.stir = null; V.glint = 0.001;
        V.ripples.push({ gx: 0, gy: 0, t: 0, life: 1.3, size: 6, grow: 90, a: 0.35 });
        st.done();
      }
    }
  }
  /** Turns the machine the shortest way until `pi` is at the front (the front is at the bottom of the ring, φ = π/2). */
  function turnTo(pi) {
    const n = slots.length, k = Math.max(0, slots.indexOf(pi)), want = Math.PI / 2 - (k * Math.PI * 2) / n;
    const T = want + Math.PI * 2 * Math.round((V.ang - want) / (Math.PI * 2));
    if (Math.abs(T - V.angT) > 1e-3) { V.angT = T; onTurn(); }
  }
  const jitter = () => (Math.random() - 0.5) * 0.24;
  function beginStream(pi) {
    const g = geo(), s = surface(g), jit = jitter(), imp = impactFor(g, s, jit);
    const st = { i: pi, on: true, jit, x0: g.cx, y0: g.tipY, x1: imp.x, y1: imp.y, gx: imp.gx, gy: imp.gy, head: g.tipY, tail: g.tipY, v: 0, r: 0, landed: false, t: 0, t0: performance.now() };
    V.streams.push(st); pour = { i: pi, t0: st.t0, st };
  }
  function dropOne(pi) {
    const g = geo(), s = surface(g), jit = jitter(), imp = impactFor(g, s, jit);
    V.drops.push({ i: pi, jit, x: g.cx, x0: g.cx, y: g.tipY + 3, vy: 60, tx: imp.x, ty: imp.y, gx: imp.gx, gy: imp.gy, form: 0 });
  }
  function nextInLine() { V.queue.shift(); if (V.queue[0]) turnTo(V.queue[0].pi); }
  /** A press joins the line: the machine turns to its paint (at once if it is the first) and pours when it gets there. */
  function startPour(pi) {
    if (V.stir || V.drain) return false;
    V.queue.push({ pi, held: true, started: false, t0: performance.now() });
    if (V.queue.length === 1) turnTo(pi);
    return true;
  }
  /**
   * The finger lifts. A press still waiting for the machine becomes one drop when it gets there. A press that ends
   * before its stream reaches the paint is a tap too: its stream goes and one drop falls instead (a slow phone or a
   * test browser delivers the release late, so time alone is not the rule).
   */
  function endPour(pi) {
    const q = [...V.queue].reverse().find(x => x.held && (pi === undefined || x.pi === pi));
    if (!q) return false;
    q.held = false;
    if (!q.started) return true;
    const p = pour;
    if (p && p.i === q.pi) {
      pour = null; p.st.on = false;
      if (!p.st.landed && performance.now() - q.t0 < 400) { V.streams = V.streams.filter(x => x !== p.st); dropOne(p.i); }
    }
    if (V.queue[0] === q) nextInLine(); else V.queue = V.queue.filter(x => x !== q);
    return true;
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (r.width < 1) return;
    DPR = dpr(); SW = r.width; SH = r.height; canvas.width = Math.round(SW * DPR); canvas.height = Math.round(SH * DPR);
  }
  return {
    sim, resize, update, draw: drawScene, startPour, endPour,
    setSlots(p) { slots = p.slice(); },
    setLifted(v) { lifted = !!v; },
    pouring: () => (pour ? pour.i : V.queue.find(q => q.held)?.pi ?? null),
    /** The paint at the front of the machine now. */
    front: () => slots[((Math.round((Math.PI / 2 - V.ang) / ((Math.PI * 2) / slots.length)) % slots.length) + slots.length) % slots.length],
    pourRate: () => (pour ? pour.st.r : null),
    stirSpeed: () => (V.stir ? V.stir.speed || 0 : null),
    /** Paint in flight: a stream still falling or a drop. */
    busy: () => V.streams.length > 0 || V.drops.length > 0 || V.queue.length > 0,
    /** In flight and not yet in the tin, so a full tin is not overfilled by a tap. */
    inFlight: () => (V.drops.filter(d => !d.ghost).length + V.queue.filter(q => !q.held && !q.started).length) * DROP,
    clear() { pour = null; sim.clear(); V.streams = []; V.drops = []; V.ripples = []; V.splash = []; V.queue = []; V.paddle = null; V.stir = null; V.drain = 0; V.glint = 0; },
    /** Puts back a tin left halfway (C-6): each paint as a blob near the middle, settled. */
    fill(amounts) {
      sim.clear(); const g = geo(), s = surface(g);
      slots.forEach((pi, k) => { if (amounts[pi] > 0) { const imp = impactFor(g, s, (k - 2) * 0.14); sim.deposit(pi, amounts[pi], imp.gx, imp.gy + 0.15); } });
      sim.spread(60, 0.21); sim.settle = 0.5;
    },
    /** Stirs `amounts` to its exact mix; resolves when the paddle is out. */
    stir(amounts) { return new Promise(done => { V.stir = { t: 0, dur: quiet ? 0.9 : 3.1, w: 3.3, theta: Math.random() * 6, amounts: amounts.slice(), wet: E.hex(E.mix(amounts)), done }; }); },
    drain() { pour = null; V.streams = []; V.drops = []; V.queue = []; V.drain = 0.001; },
    /** Where the paint's surface is on the page, for the blob that flies out of it. */
    surfaceRect() { const g = geo(), s = surface(g), r = canvas.getBoundingClientRect(); return { x: r.left + s.sx, y: r.top + s.sy, rx: s.srx, ry: s.sry }; },
  };
}

/** The cover's stage (C-22): a palette that keeps marbling, drawn with the game's own paint. Still when quiet. */
export function createPalette(canvas, { quiet = false } = {}) {
  let DPR = dpr();
  // ── the hero on the home screen: a palette that keeps marbling ──
  // drawn at three times its grid: the palette is the cover's picture, seen big on a dense screen
  const heroSim = new Sim(96, 3), hctx = canvas.getContext('2d');
  const H = { t: 0, next: 0, shot: null, fade: 0, theta: 0 };
  let HS = 0;
  (function seedHero() {
    [[1, -0.3, -0.2], [2, 0.3, -0.1], [0, 0.05, 0.35], [3, -0.2, 0.25], [3, 0.35, 0.3], [1, 0.1, -0.45]].forEach(([pi, x, y]) => heroSim.deposit(pi, 0.7, x, y, 3.4));
    heroSim.spread(40, 0.2);
    for (let k = 0; k < 40; k++) { H.theta += 0.05; heroSim.stir(0.03, 0.8, heroSim.c + Math.cos(H.theta) * heroSim.R * 0.45, heroSim.c + Math.sin(H.theta) * heroSim.R * 0.45, 1.1); }
    H.t = 3.4;
  })();
  function heroUpdate(dt) {
    H.t += dt;
    if (H.t > 11) {
      H.shot = H.shot || document.createElement('canvas'); H.shot.width = H.shot.height = heroSim.cv.width;
      H.shot.getContext('2d').drawImage(heroSim.cv, 0, 0); H.fade = 1; heroSim.clear(); H.t = 0; H.next = 0;
    }
    if (H.t < 3.2 && H.t >= H.next) {
      H.next = H.t + 0.42;
      const a = Math.random() * 6.28, r = Math.random() * 0.55, pi = [0, 1, 2, 3, 3, 1, 2, 0, 4][Math.floor(Math.random() * 9)];
      heroSim.deposit(pi, pi === 4 ? 0.12 : 0.55 + Math.random() * 0.4, Math.cos(a) * r, Math.sin(a) * r, 3.2);
    }
    heroSim.spread(H.t > 2.2 ? 4 : 2, 0.22);
    if (H.t > 2.2 && !quiet) {
      const w = 0.9 * smooth(2.2, 3.6, H.t);
      H.theta += dt * w * 1.6;
      heroSim.stir(dt, w, heroSim.c + Math.cos(H.theta) * heroSim.R * 0.45, heroSim.c + Math.sin(H.theta) * heroSim.R * 0.45, w * 1.4);
    }
    if (H.fade > 0) H.fade = Math.max(0, H.fade - dt * 1.4);
  }
  function heroDraw(t) {
    if (!HS) return;
    const ctx = hctx, r = HS / 2 - 12; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, HS, HS);
    if (heroSim.dirty) paint(heroSim);
    // neon ring
    ctx.save(); ctx.translate(HS / 2, HS / 2);
    const ring = ctx.createConicGradient ? ctx.createConicGradient(t * 0.6, 0, 0) : null;
    if (ring) { ['#ffd23f', '#ff2e88', '#8a4dff', '#2ee6d6', '#9dff3a', '#ffd23f'].forEach((c, k) => ring.addColorStop(k / 5, c)); }
    ctx.shadowColor = 'rgba(255,46,136,0.7)'; ctx.shadowBlur = 24;
    ctx.strokeStyle = ring || '#ff2e88'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip();
    ctx.fillStyle = '#e9e3f2'; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // the paint's own circle reaches the ring: its image is a little wider than the palette, which left a pale band
    // and a little past it: the palette's outer cells stay thin while it stirs, a pale halo the ring now hides
    const k = (heroSim.N / 2) / (heroSim.R + 0.5), d = r * k * 1.07;
    ctx.drawImage(heroSim.cv, -d, -d, d * 2, d * 2);
    if (H.fade > 0 && H.shot) { ctx.globalAlpha = H.fade; ctx.drawImage(H.shot, -d, -d, d * 2, d * 2); ctx.globalAlpha = 1; }
    let gr = ctx.createRadialGradient(-r * 0.4, -r * 0.5, 0, -r * 0.4, -r * 0.5, r * 1.3);
    gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.04)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = gr; ctx.fillRect(-r, -r, r * 2, r * 2);
    // the lip: paint and palette meet the ring in a soft shade, as against a wall, with a thin glint up on the left
    gr = ctx.createRadialGradient(0, 0, r * 0.82, 0, 0, r);
    gr.addColorStop(0, 'rgba(30,8,48,0)'); gr.addColorStop(0.7, 'rgba(30,8,48,0.1)'); gr.addColorStop(1, 'rgba(30,8,48,0.42)');
    ctx.fillStyle = gr; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, r - 3, Math.PI * 1.04, Math.PI * 1.62); ctx.stroke();
    ctx.restore();
  }

  return {
    resize() { const r = canvas.getBoundingClientRect(); if (r.width < 1) return; DPR = dpr(); HS = r.width; canvas.width = canvas.height = Math.round(HS * DPR); },
    frame(dt, t) { if (!quiet) heroUpdate(dt); heroDraw(quiet ? 0 : t); },
  };
}
