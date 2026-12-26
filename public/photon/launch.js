/**
 * 💫 Fotón's launch splash (the owner, 2026-12-09 to 12): the campaign `photon-ya` (`look: 'sequence'` in
 * splash.js, which holds the page still and keeps the counts; on for a week from the launch) tells the game's
 * arrival as a transition from the page to the game's board, instead of Derrape's fade to black.
 * /labs/photon/launch/ plays it over the home page in a frame, to look at it again.
 *
 * The beats:
 *   1. a neon tube draws itself round the screen, the page still whole inside;
 *   2. the page shakes, a small earthquake that grows (and the phone's vibrator, where there is one); at its
 *      peak the game's black hole opens in the middle with the first line, the ground keeps trembling while
 *      the line is read, and then the hole takes the page in, piece by piece, the nearest first;
 *   3. the hole shrinks to its cell, the tube closes in to the board's own, and the white hole gives the
 *      board out: stars, asteroids, mirrors, then the lantern slides in from the edge;
 *   4. the lantern fires: two stars lit, then a mirror the wrong way sends the light onto an asteroid;
 *   5. «Turn the mirror»: a tap turns it, or it turns by itself after TIP_MS;
 *   6. every star lit, the light runs into the tube (the game's own end of a stage), and the name, the
 *      tagline, Play and Not now show; behind them harder boards solve themselves.
 *
 * ✕ and Not now are there from the first frame, and leaving gives the page back (the fall, backwards).
 * The page's pieces are its own elements moved by the Web Animations API (nothing is cloned or restyled
 * for good): cancelling the animations is the whole undo. The board is the game's real scene and engine.
 * Reduced motion, and `still` (the panel's preview): the last screen at once, the page only faded.
 */
import { escena, PAD } from './scene.js';
import { trace, COLS, ROWS } from './engine.js';
import { LOCALES } from './rules.js';
import { POOL } from './levels.js';
import { UI } from '../assets/js/splash-launch.js';

/** The beats, in ms. */
// The opening takes its time (the owner, 2026-12-09: the first cut felt rushed from the menu to the board): each
// step is seen before the next (`air` after the tube, `hold` on the hole alone in space)
export const T = { tube: 1000, air: 300, quake: 850, read: 1800, calm: 350, open: 700, fall: 1300, spread: 1300, hold: 550, settle: 900, fade: 400, piece: 170, flight: 380, lamp: 550, ready: 600, tip: 1500, loop: 3200, back: 800 };
export const TEXT = {
  taking: { es: 'Algo se está tragando los juegos…', en: 'Something is swallowing the games…', pt: 'Algo está engolindo os jogos…' },
  giving: { es: '…y devuelve uno nuevo.', en: '…and gives back a new one.', pt: '…e devolve um novo.' },
  tip: { es: 'Gira el espejo', en: 'Turn the mirror', pt: 'Gire o espelho' },
  // What the game is today (the owner, 2026-12-12): no end, a clock that lighting a stage fills, one answer per
  // board, the day's boards the same for everyone. Not the tagline again, which says the mirrors and the stars
  points: [
    { emoji: '⏱️', text: { es: 'Cada etapa completada *suma tiempo al reloj*', en: 'Each stage you complete *adds time to the clock*', pt: 'Cada etapa completada *soma tempo ao relógio*' } },
    { emoji: '🧠', text: { es: 'Cada tablero tiene *una sola respuesta*', en: 'Every board has *just one answer*', pt: 'Cada tabuleiro tem *uma só resposta*' } },
    { emoji: '📅', text: { es: 'Los tableros del día, *iguales para todos*', en: 'The day’s boards, *the same for everyone*', pt: 'Os tabuleiros do dia, *iguais para todos*' } },
  ],};

/**
 * The board of the sequence, as the white hole gives it out. The third mirror comes the wrong way (`\`):
 * the light turns up onto the asteroid and the last star stays dark; turned (`/`), it lights it and leaves.
 */
export const BOARD = {
  emitter: [0, 6, 0],
  portals: [[5, 7, 0, 0]],
  stars: [[4, 4], [2, 2], [1, 4]],
  rocks: [[1, 0], [3, 5]],
  mirrors: [[4, 6, 0], [4, 2, 1], [1, 2, 1]],
  wrong: 2,
};

const TAU = Math.PI * 2;
/** The board's first sky (scene.js' SKIES[0]): what the page leaves behind. */
const SKY = ['#16245f', '#23125c', '#330f55'];
const pick = (v, lang) => (v && typeof v === 'object' ? v[lang] ?? v.es : v);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const outCubic = x => 1 - (1 - x) ** 3;
const inOut = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const outBack = x => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
function rich(text) {
  const span = document.createElement('span');
  String(text).split('*').forEach((part, i) => { if (part) span.append(i % 2 ? Object.assign(document.createElement('b'), { textContent: part }) : part); });
  return span;
}

/** Where a piece is on its way into the hole: from (x0, y0) round to (hx, hy), `u` 0…1 → { x, y, e }. */
export function fallAt(x0, y0, hx, hy, u) {
  const e = u * u, d = Math.hypot(x0 - hx, y0 - hy) * (1 - e), a = Math.atan2(y0 - hy, x0 - hx) + TAU * 0.7 * e;
  return { x: hx + Math.cos(a) * d, y: hy + Math.sin(a) * d, e };
}

/**
 * The page's pieces: what is on screen, taken as small as it still reads as one thing (a button, a card, a
 * title, a tile). An element is a piece when it is small and is a control, a title, has its own box (a
 * background or a border) or holds only text; otherwise its children are looked at.
 */
export function piecesOf(doc, max = 90) {
  const win = doc.defaultView, vw = win.innerWidth, vh = win.innerHeight, out = [];
  const ONE = new Set(['A', 'BUTTON', 'H1', 'H2', 'H3', 'P', 'IMG', 'svg', 'CANVAS', 'LI', 'LABEL', 'INPUT', 'SELECT']);
  const walk = n => {
    if (out.length >= max || ['SCRIPT', 'STYLE', 'TEMPLATE', 'BR'].includes(n.tagName)) return;
    const cs = win.getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
    const r = n.getBoundingClientRect(), kids = [...n.children];
    const shown = r.width > 0 && r.height > 0;
    if (shown && (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw)) return;
    const small = shown && r.width * r.height < vw * vh * 0.2;
    const boxed = cs.backgroundImage !== 'none' || !/, 0\)$|transparent/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
    const onlyText = !kids.some(k => win.getComputedStyle(k).display !== 'inline');
    if (small && (ONE.has(n.tagName) || boxed || onlyText)) { out.push({ node: n, r }); return; }
    kids.forEach(walk);
  };
  [...doc.body.children].forEach(walk);
  return out;
}

/**
 * Plays the sequence over `page` (the document whose page is taken: this one, or the home page in a frame
 * that fills the window). → a promise that resolves with how it was left: 'play' | 'close'.
 */
export function showLaunch({ page = document, lang = 'es', href = './', times = T, still = false } = {}) {
  const reduced = still || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const L = LOCALES[lang] || LOCALES.es;
  let dead = false, raf = 0;
  const wait = ms => new Promise(res => setTimeout(() => { if (!dead) res(); }, ms));

  /* ---------- What is on screen ---------- */
  const layer = el('div', 'pl seq');
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', L.title); layer.lang = lang;
  const back = el('div', 'pl-back seq-back');
  back.style.background = `linear-gradient(180deg, ${SKY[0]}, ${SKY[1]} 55%, ${SKY[2]})`;
  const board = el('canvas', 'pl-board');
  const fx = el('canvas', 'pl-fx');
  const line = el('p', 'display display--md pl-line seq-line');
  const head = el('div', 'pl-head');
  const icon = el('span', 'pl-icon', '💫'); icon.setAttribute('aria-hidden', 'true');
  head.append(icon, el('h2', 'display display--xl rainbow seq-title', L.title));
  const tip = el('div', 'pl-tip'); tip.append(el('span', 'pl-tip-hand', '👆'), el('span', null, pick(TEXT.tip, lang)));
  const foot = el('div', 'pl-foot');
  const list = el('ul', 'pl-points seq-points');
  for (const p of TEXT.points) { const li = el('li'); li.append(el('span', null, p.emoji), rich(pick(p.text, lang))); list.append(li); }
  const play = el('a', 'btn btn--yellow pl-play seq-play', `▶ ${pick(UI.play, lang)}`); play.href = href;
  const later = el('button', 'splash-luego pl-later seq-later', pick(UI.later, lang)); later.type = 'button';
  foot.append(el('p', 'pl-tagline', L.tagline), list, play, later);
  const x = el('button', 'splash-x pl-x seq-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', pick(UI.close, lang));
  layer.append(back, board, fx, line, head, tip, foot, x);
  document.body.append(layer);
  layer.tabIndex = -1; layer.focus({ preventScroll: true });

  /* ---------- Where the board goes ---------- */
  const G = {};   // vw, vh, px (a cell), bl, bt (the board canvas' corner), bw, bh
  const place = () => {
    const vw = innerWidth, vh = innerHeight, ratio = (COLS + PAD * 2) / (ROWS + PAD * 2);
    const top = head.offsetHeight, under = foot.offsetHeight + 16;
    const bw = Math.max(180, Math.min(vw - 24, (vh - top - under) * ratio, 460)), bh = bw / ratio;
    Object.assign(G, { vw, vh, bw, bh, px: bw / (COLS + PAD * 2), bl: (vw - bw) / 2, bt: top + Math.max(0, (vh - top - under - bh) / 2) });
    Object.assign(board.style, { left: `${G.bl}px`, top: `${G.bt}px`, width: `${bw}px`, height: `${bh}px` });
    const d = Math.min(2, devicePixelRatio || 1);
    fx.width = Math.round(vw * d); fx.height = Math.round(vh * d);
    scene.size();
  };
  const cell = (c, r) => [G.bl + (PAD + c + 0.5) * G.px, G.bt + (PAD + r + 0.5) * G.px];
  const scene = escena(board);
  place();
  addEventListener('resize', place);

  /* ---------- The game's state ---------- */
  let level = { emitter: [-2, BOARD.emitter[1], BOARD.emitter[2]], portals: BOARD.portals, stars: [], rocks: [], prisms: [], mirrors: BOARD.mirrors.length };
  let mirrors = [], lit = new Set(), beam = null, stage = 0, idle = false, sceneOn = false;
  /** Fires the lantern at `speed` cells a second; resolves when the light has stopped. */
  const shoot = speed => new Promise(res => { scene.reset(); lit = new Set(); scene.fire(); beam = { tr: trace(level, mirrors), t: reduced ? 1e9 : 0, at: 0, speed, res }; });

  /* ---------- The layer's own drawing: the screen's tube, the big hole, what flies ---------- */
  const S = { tubeK: 0, tubeM: 0, holeS: 0, holeM: 0, fxA: 1, boardA: 0, lamp: -2 };
  const tweens = [], motes = [], dust = [];
  const tw = (key, to, ms, fn = inOut) => new Promise(res => { tweens.push({ key, from: S[key], to, t: 0, ms, fn, res }); });
  const g = fx.getContext('2d');
  let clock = 0, last = 0;
  const hole0 = () => [G.vw / 2, G.vh * 0.46, Math.min(G.vw, G.vh) * 0.55];
  const holeNow = () => { const [x0, y0, u0] = hole0(), [x1, y1] = cell(BOARD.portals[0][0], BOARD.portals[0][1]), m = S.holeM; return [x0 + (x1 - x0) * m, y0 + (y1 - y0) * m, (u0 + (G.px - u0) * m) * S.holeS]; };
  const cyan = () => scene.C.cyan || '#2ee6d6';

  function drawTube() {
    if (S.tubeK <= 0) return;
    const m = S.tubeM, u = G.px, o = (PAD - 0.13) * u;
    const a = [7, 7, G.vw - 14, G.vh - 14, 26], b = [G.bl + o, G.bt + o, (COLS + 0.26) * u, (ROWS + 0.26) * u, 0.55 * u];
    const [rx, ry, rw, rh, rr] = a.map((v, i) => v + (b[i] - v) * m);
    const path = () => { g.beginPath(); g.roundRect(rx, ry, rw, rh, rr); };
    g.save();
    if (S.tubeK < 1) { const P = 2 * (rw + rh); g.setLineDash([P * S.tubeK, P]); }
    path(); g.strokeStyle = 'rgba(8,3,20,0.95)'; g.lineWidth = u * 0.25; g.stroke();
    g.shadowColor = cyan(); g.shadowBlur = u * 0.32; path(); g.strokeStyle = cyan(); g.lineWidth = u * 0.14; g.stroke(); g.stroke();
    g.shadowBlur = 0; path(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = Math.max(1, u * 0.035); g.stroke();
    g.restore();
  }
  /** The game's black hole (scene.js' `blackHole`), at any size: `u` is its cell. */
  function drawHole() {
    const [cx, cy, u] = holeNow();
    if (u <= 0.5) return;
    const X = v => v * u, col = cyan(), A = g.globalAlpha;
    g.save(); g.translate(cx, cy);
    // the dark it casts on the page round it
    const dk = g.createRadialGradient(0, 0, X(0.15), 0, 0, X(0.95));
    dk.addColorStop(0, 'rgba(4,1,14,0.85)'); dk.addColorStop(1, 'rgba(4,1,14,0)');
    g.fillStyle = dk; g.fillRect(X(-1), X(-1), X(2), X(2));
    g.globalCompositeOperation = 'lighter';
    const hg = g.createRadialGradient(0, 0, X(0.16), 0, 0, X(0.58));
    hg.addColorStop(0, col); hg.addColorStop(1, 'transparent');
    g.globalAlpha = A * 0.35; g.fillStyle = hg; g.fillRect(X(-0.6), X(-0.6), X(1.2), X(1.2));
    for (let k = 0; k < 10; k++) {
      const f = (clock * 0.55 + k / 10) % 1, rr = X(0.46 - f * 0.3), a = k * 2.4 + f * 4.2;
      g.fillStyle = k % 3 ? col : '#ffffff'; g.globalAlpha = A * 0.9 * Math.min(1, f * 4) * (1 - f * 0.6);
      g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, X(0.035 * (1 - f * 0.5)), 0, TAU); g.fill();
    }
    for (let k = 0; k < 2; k++) {
      const f = (clock * 0.6 + k / 2) % 1;
      g.globalAlpha = A * 0.65 * Math.sin(f * Math.PI); g.strokeStyle = col; g.lineWidth = X(0.02 + f * 0.025);
      g.beginPath(); g.arc(0, 0, X(0.5 - f * 0.3), 0, TAU); g.stroke();
    }
    g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
    for (let arm = 0; arm < 3; arm++) {
      g.save(); g.rotate(clock * 2.2 + arm * TAU / 3);
      g.strokeStyle = col; g.globalAlpha = A * 0.85; g.lineWidth = X(0.04);
      g.beginPath();
      for (let k = 0; k <= 14; k++) { const a = -k / 14 * 3.2, rr = X(0.38 - k / 14 * 0.2); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      g.stroke(); g.restore();
    }
    g.globalAlpha = A;
    g.fillStyle = '#000000'; g.beginPath(); g.arc(0, 0, X(0.19), 0, TAU); g.fill();
    g.shadowColor = col; g.shadowBlur = X(0.2); g.strokeStyle = col; g.lineWidth = X(0.03); g.beginPath(); g.arc(0, 0, X(0.19), 0, TAU); g.stroke();
    g.restore();
  }
  function drawFlying(dt) {
    g.save(); g.globalCompositeOperation = 'lighter';
    // the page's dust on its way in
    const [hx, hy] = hole0();
    for (let i = dust.length - 1; i >= 0; i--) {
      const s = dust[i]; s.t += dt;
      if (s.t < 0) continue;
      const u = s.t / s.dur;
      if (u >= 1) { dust.splice(i, 1); continue; }
      const p = fallAt(s.x, s.y, hx, hy, u);
      g.globalAlpha = 0.85 * Math.min(1, u * 6) * (1 - p.e * 0.5); g.fillStyle = s.col;
      g.beginPath(); g.arc(p.x, p.y, s.r * (1 - p.e * 0.6), 0, TAU); g.fill();
    }
    // what the white hole throws, each to its cell
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.t += dt;
      const u = Math.min(1, m.t / m.dur), e = outCubic(u), bend = Math.sin(u * Math.PI) * m.bend;
      const mx = m.x0 + (m.x1 - m.x0) * e - (m.y1 - m.y0) * bend, my = m.y0 + (m.y1 - m.y0) * e + (m.x1 - m.x0) * bend;
      const mg = g.createRadialGradient(mx, my, 0, mx, my, G.px * 0.45);
      mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.3, m.col); mg.addColorStop(1, 'transparent');
      g.globalAlpha = 1; g.fillStyle = mg; g.fillRect(mx - G.px * 0.45, my - G.px * 0.45, G.px * 0.9, G.px * 0.9);
      if (u >= 1) { motes.splice(i, 1); m.land(); }
    }
    g.restore();
  }
  const frame = now => {
    if (dead) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; clock += dt;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i]; t.t += dt * 1000;
      const k = Math.min(1, t.t / t.ms); S[t.key] = t.from + (t.to - t.from) * t.fn(k);
      if (k >= 1) { tweens.splice(i, 1); t.res(); }
    }
    const d = fx.width / G.vw;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, G.vw, G.vh);
    g.globalAlpha = S.fxA; drawTube(); drawHole();
    g.globalAlpha = 1; drawFlying(dt);
    board.style.opacity = S.boardA;
    if (sceneOn) {
      level.emitter[0] = S.lamp;
      scene.tick(dt);
      if (beam && !beam.ghost && !beam.done) {
        beam.t += dt * beam.speed;
        const ev = beam.tr.events;
        while (beam.at < ev.length && ev[beam.at].t <= beam.t) { const e = ev[beam.at++]; scene.event(e); if (e.type === 'star') lit.add(e.i); }
        if (beam.t >= beam.tr.T + 0.4) { beam.done = true; beam.res?.(); }
      }
      scene.draw({ level, mirrors, beam, lit, stage, idle });
    }
    raf = requestAnimationFrame(frame);
  };

  /* ---------- Beat 2: the page shakes, then goes in ---------- */
  const anims = [], unclipped = [], quakes = [];
  /**
   * How hard the ground shakes `ms` into the quake: it grows to its peak (`quake`, when the hole opens and the
   * line shows), keeps trembling a little lower while the line is read (`read`), then dies down (`calm`).
   */
  const shakeAt = ms => {
    const { quake: q, read: r, calm: c } = times;
    if (ms < q) return (ms / q) ** 2;
    if (ms < q + r) return 0.6 + 0.4 * Math.max(0, 1 - (ms - q) / 300);
    return 0.6 * Math.max(0, 1 - (ms - q - r) / c) ** 2;
  };
  /**
   * The earthquake (the owner, 2026-12-09): the page trembles under the tube, which holds still, a few px at
   * most (never the whole screen: a big shake makes the owner dizzy), and the phone buzzes in bursts that
   * grow and then keep on, softer, while the line is read. The vibrator only answers on Android, and only once
   * the visitor has touched the page.
   */
  function quake() {
    const total = times.quake + times.read + times.calm, n = Math.round(total / 38), keys = [];
    for (let k = 0; k <= n; k++) {
      const ms = k / n * total, a = 5 * shakeAt(ms), w = ms / 1000;
      keys.push({ offset: k / n, transform: `translate(${(a * Math.sin(w * 43.6)).toFixed(2)}px, ${(a * 0.7 * Math.cos(w * 59.3)).toFixed(2)}px) rotate(${(a * 0.05 * Math.sin(w * 33.6)).toFixed(3)}deg)` });
    }
    for (const node of page.body.children) if (node !== layer && !['SCRIPT', 'STYLE'].includes(node.tagName)) quakes.push(node.animate(keys, { duration: total, easing: 'linear' }));
    // the buzz: bursts that grow to the peak, then short ones while the line is read
    const q = times.quake / 850, grow = [30, 70, 40, 60, 60, 40, 90, 30, 180, 250].map(v => Math.round(v * q)), hum = [];
    for (let t = 250; t + 190 <= times.read; t += 190) hum.push(50, 140);
    try { navigator.vibrate?.([...grow, ...hum]); } catch (_) { /* no vibrator */ }
  }
  function swallow() {
    const doc = page, win = doc.defaultView;
    const pieces = piecesOf(doc).filter(p => !layer.contains(p.node));
    const [hx, hy] = hole0();
    // what would cut a piece on its way (a row that scrolls sideways): let it out, and hold its scroll
    const seen = new Set();
    for (const { node } of pieces) for (let a = node.parentElement; a && a !== doc.body && a !== doc.documentElement; a = a.parentElement) {
      if (seen.has(a)) continue;
      seen.add(a);
      const cs = win.getComputedStyle(a);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') unclipped.push({ a, overflow: a.style.overflow, translate: a.style.translate, sl: a.scrollLeft, st: a.scrollTop });
    }
    for (const c of unclipped) { c.a.style.overflow = 'visible'; if (c.sl || c.st) c.a.style.translate = `${-c.sl}px ${-c.st}px`; }
    const order = pieces.map(p => ({ ...p, x: p.r.left + p.r.width / 2, y: p.r.top + p.r.height / 2 })).map(p => ({ ...p, d: Math.hypot(p.x - hx, p.y - hy) })).sort((a, b) => a.d - b.d);
    const colours = [cyan(), '#ffffff', scene.C.pink || '#ff2e88', scene.C.yellow || '#ffd23f'];
    order.forEach((p, i) => {
      const delay = order.length > 1 ? i / (order.length - 1) * times.spread : 0;
      if (reduced) { anims.push(p.node.animate({ opacity: [1, 0] }, { duration: 1, fill: 'both' })); return; }
      const keys = [];
      for (let k = 0; k <= 14; k++) {
        const u = k / 14, f = fallAt(p.x, p.y, hx, hy, u);
        keys.push({ offset: u, transform: `translate(${(f.x - p.x).toFixed(1)}px, ${(f.y - p.y).toFixed(1)}px) rotate(${(f.e * 200).toFixed(1)}deg) scale(${(1 - 0.94 * f.e).toFixed(3)})` });
      }
      // added to what the piece already does (the die's bounce, a floating dot), so it neither jumps as it leaves nor as it comes back
      anims.push(p.node.animate(keys, { duration: times.fall, delay, fill: 'both', easing: 'linear', composite: 'add' }));
      anims.push(p.node.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: times.fall, delay, fill: 'both', easing: 'linear' }));
      const n = Math.min(7, 2 + Math.round(p.r.width * p.r.height / 4000));
      for (let k = 0; k < n; k++) dust.push({ x: p.r.left + Math.random() * p.r.width, y: p.r.top + Math.random() * p.r.height, t: -(delay + 120 + Math.random() * 260) / 1000, dur: (times.fall - 100) / 1000, r: 1.2 + Math.random() * 2.2, col: colours[k % colours.length] });
    });
    // whatever is left of the page (a row's own background, a line) fades as the last pieces go
    for (const n of doc.body.children) if (n !== layer && !['SCRIPT', 'STYLE'].includes(n.tagName)) anims.push(n.animate({ opacity: [1, 0] }, { duration: reduced ? 1 : 500, delay: reduced ? 0 : times.spread + times.fall * 0.5, fill: 'both' }));
  }
  /**
   * The page as it was: every piece comes out of the hole together along its own way in, fast at first and
   * settling gently (`back` ms), while the layer fades over it; then nothing of this is left on the page.
   * A piece that had not left yet stays where it is; one half-way turns round from there.
   */
  function giveBack() {
    const done = () => {
      for (const a of anims) a.cancel();
      for (const a of quakes) a.cancel();
      for (const c of unclipped) { c.a.style.overflow = c.overflow; c.a.style.translate = c.translate; c.a.scrollLeft = c.sl; c.a.scrollTop = c.st; }
    };
    // a tremor still running settles from where it is instead of stopping dead
    let settling = false;
    for (const a of quakes) {
      const node = a.effect?.target;
      if (a.playState !== 'running' || !node) continue;
      const from = page.defaultView.getComputedStyle(node).transform;
      a.cancel();
      if (from && from !== 'none') { node.animate([{ transform: from }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); settling = true; }
    }
    if (reduced || !anims.length) return new Promise(r => setTimeout(r, settling ? 240 : 0)).then(done);
    const rate = -times.fall / times.back;
    for (const a of anims) { a.playbackRate = rate; a.play(); }
    return new Promise(r => setTimeout(r, times.back + 60)).then(done);
  }

  /* ---------- Beats 3–6 ---------- */
  const say = (text, under = false) => { line.classList.remove('on'); if (text) setTimeout(() => { if (dead) return; line.textContent = text; line.style.top = under ? `${G.bt + G.bh + 8}px` : ''; line.classList.toggle('pl-line--under', under); line.classList.add('on'); }, line.textContent ? 220 : 0); };
  const throwTo = (c, r, col, land) => {
    const [x0, y0] = cell(BOARD.portals[0][2], BOARD.portals[0][3]), [x1, y1] = cell(c, r);
    motes.push({ x0, y0, x1, y1, t: 0, dur: times.flight / 1000, bend: (c + r) % 2 ? 0.12 : -0.12, col, land });
  };
  /** Harder boards solving themselves behind the buttons, one after another. */
  async function loop() {
    const pool = POOL.filter(l => l.tier >= 4);
    for (let i = 0; !dead; i++) {
      const lv = pool[(i * 5 + 3) % pool.length];
      await tw('boardA', 0, 250);
      scene.reset(true); beam = null; lit = new Set(); mirrors = []; level = { ...lv, emitter: [...lv.emitter] }; S.lamp = lv.emitter[0]; stage = lv.tier - 1; idle = true;
      await tw('boardA', 1, 250);
      for (const m of lv.solution) { await wait(320); mirrors.push([...m]); scene.placed(m[0], m[1]); }
      await wait(450); idle = false;
      await shoot(10);
      scene.celebrate(level);
      await wait(times.loop);
    }
  }
  function won() {
    scene.celebrate(level);
    layer.classList.add('won');
  }
  async function run() {
    if (reduced) {
      swallow(); back.classList.add('on'); S.tubeK = 0; S.holeS = 0; S.boardA = 1; S.lamp = BOARD.emitter[0]; level.emitter[0] = S.lamp; sceneOn = true;
      level.stars = BOARD.stars.map(s => [...s]); level.rocks = BOARD.rocks.map(s => [...s]);
      mirrors = BOARD.mirrors.map(m => [...m]); mirrors[BOARD.wrong][2] = 0;
      await shoot(10); won();
      return;
    }
    // 1. the tube round the screen
    tw('tubeK', 1, times.tube, outCubic);
    await wait(times.tube + times.air);
    // 2. the ground shakes, the hole opens at the quake's peak, and the page goes in
    quake();
    await wait(times.quake);
    tw('holeS', 1, times.open, outBack);
    say(pick(TEXT.taking, lang));
    // the line is read while the ground keeps trembling; only then the page goes in
    await wait(times.read + times.calm);
    swallow();
    await wait(times.spread + times.fall * 0.75);
    back.classList.add('on');
    await wait(times.fall * 0.25 + times.hold);
    // 3. the hole to its cell, the tube to the board, and the white hole gives the board out
    say(pick(TEXT.giving, lang), true);
    sceneOn = true;
    await Promise.all([tw('holeM', 1, times.settle), tw('tubeM', 1, times.settle)]);
    tw('fxA', 0, times.fade); await tw('boardA', 1, times.fade);
    const [wc, wr] = [BOARD.portals[0][2], BOARD.portals[0][3]];
    scene.event({ type: 'emerge', c: wc, r: wr });
    const lilac = '#d9b8ff', orange = scene.C.orange || '#ff7a1a';
    for (const s of BOARD.stars) { throwTo(s[0], s[1], lilac, () => { level.stars.push([...s]); scene.ring(s[0] + 0.5, s[1] + 0.5, lilac, 0.35, 0.5); }); await wait(times.piece); }
    for (const s of BOARD.rocks) { throwTo(s[0], s[1], orange, () => { level.rocks.push([...s]); scene.ring(s[0] + 0.5, s[1] + 0.5, orange, 0.35, 0.5); }); await wait(times.piece); }
    for (const m of BOARD.mirrors) { throwTo(m[0], m[1], cyan(), () => { mirrors.push([...m]); scene.placed(m[0], m[1]); }); await wait(times.piece); }
    await wait(times.flight);
    await tw('lamp', BOARD.emitter[0], times.lamp, outCubic);
    idle = true;
    say('');
    await wait(times.ready);
    // 4. the light, and the mirror the wrong way
    idle = false;
    await shoot(10);
    await wait(250);
    beam.ghost = true; idle = true;
    // 5. a tap turns it, or it turns by itself
    const wrong = mirrors[BOARD.wrong], [tx, ty] = cell(wrong[0], wrong[1]);
    Object.assign(tip.style, { left: `${tx}px`, top: `${ty + G.px * 0.55}px` });
    tip.classList.add('on');
    const pulse = setInterval(() => { if (dead || !tip.classList.contains('on')) return clearInterval(pulse); scene.ring(wrong[0] + 0.5, wrong[1] + 0.5, '#ffffff', 0.5, 0.75); }, 520);
    await Promise.race([wait(times.tip), new Promise(res => board.addEventListener('pointerdown', res, { once: true }))]);
    if (dead) return;
    tip.classList.remove('on');
    wrong[2] = 0; scene.turned(wrong[0], wrong[1]); beam = null;
    await wait(280);
    // 6. every star, the tube takes the light, the name and the buttons
    idle = false;
    await shoot(16);
    won();
    await wait(times.loop + 600);
    loop();
  }

  /* ---------- How it ends ---------- */
  return new Promise(res => {
    const close = how => {
      if (dead) return;
      dead = true;
      try { navigator.vibrate?.(0); } catch (_) { /* no vibrator */ }
      cancelAnimationFrame(raf);
      removeEventListener('resize', place);
      document.removeEventListener('keydown', onKey);
      layer.classList.add('out');
      const gone = how === 'play' ? Promise.resolve() : giveBack();
      Promise.all([gone, new Promise(r => setTimeout(r, 480))]).then(() => { layer.remove(); res(how); });
    };
    const onKey = e => { if (e.key === 'Escape') close('close'); };
    document.addEventListener('keydown', onKey);
    x.addEventListener('click', () => close('close'));
    later.addEventListener('click', () => close('close'));
    play.addEventListener('click', () => close('play'));
    raf = requestAnimationFrame(frame);
    run();
  });
}
