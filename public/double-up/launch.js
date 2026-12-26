/**
 * 🔢 Doblete's launch splash (the owner, 2026-12-25): the campaign `doblete-ya` (`look: 'sequence'` in splash.js, which
 * holds the page still and keeps the counts). It counts every tile of the game from 2 to 2048, each one bigger
 * than the last, until 2048 is the whole screen:
 *
 *   0. only where the browser refuses sound before a touch: the first 2 drops alone with «🔊 Toca para empezar», and the tap that
 *      starts the sequence lets it sound from there (the owner, 2026-12-26); untouched, it starts by itself after T.gate, silent;
 *   1. «Nuevo desafío: junta dos iguales…»: two 2s drop onto the page and clap into a 4, «…para que valgan el doble.»;
 *   2. equal tiles fly in from every side, faster each time, up to 128, and the page trembles with each hit;
 *   3. the screen is the board: sixteen 128s (16 × 128 = 2048) turn over it, and three swipes make 256, 512 and 1024;
 *   4. the last swipe is the player's («Desliza para juntarlas»): either way, a tap too, or by itself after T.tip;
 *   5. 2048 fills the screen and shrinks into its cell of the game's real board, which plays itself (the game's own
 *      engine) behind «Nuevo juego: Doblete», the tagline, three points, Play, Not now and the credit to 2048.
 *
 * ✕ is there from the first frame. Sound is the game's own (SFX), from the first beat (beat 0), and never when
 * muted. Reduced motion, and `still` (the panel's preview): the last screen at once.
 * The numbers are sized from how wide a digit really draws: a phone set to bigger text drew them out of their tiles.
 */
import * as E from './engine.js';
import { LOCALES, ORIGINAL } from './rules.js';
import { UI } from '../assets/js/splash-launch.js';
import { SFX, audible, isMuted } from '../assets/js/sound.js';
import { vibrate } from '../assets/js/ui.js';

/** The beats, in ms. */
export const T = { gate: 5000, drop: 420, pair: 1500, clap: 200, teach: 1400, snow: 520, snowEnd: 200, hold: 520, wave: 700, look: 480, slide: 170, step: 620, tip: 2200, big: 1250, shrink: 720, move: 850 };
export const TEXT = {
  gate: { es: 'Toca para empezar', en: 'Tap to start', pt: 'Toque para começar' },
  two: { es: 'Nuevo desafío: junta dos iguales…', en: 'New challenge: match two tiles…', pt: 'Novo desafio: junte duas iguais…' },
  one: { es: '…para que valgan el doble.', en: '…to double their value.', pt: '…para que valham o dobro.' },
  fresh: { es: 'Nuevo juego:', en: 'New game:', pt: 'Novo jogo:' },
  tip: { es: 'Desliza para juntarlas', en: 'Swipe to merge them', pt: 'Deslize para juntá-las' },
  points: [
    ['⏱️', { es: 'Partes con *60 jugadas*', en: 'You start with *60 moves*', pt: 'Você começa com *60 jogadas*' }],
    ['🚀', { es: 'Llegar a 64, 128… *te da más jugadas*', en: 'Reaching 64, 128… *gives you more moves*', pt: 'Chegar a 64, 128… *dá mais jogadas*' }],
    ['📅', { es: 'Cada día un tablero, *igual para todos*', en: 'A new board every day, *the same for everyone*', pt: 'Cada dia um tabuleiro, *igual para todos*' }],
  ],
};
const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const rich = t => { const s = mk('span'); t.split('*').forEach((p, i) => p && s.append(i % 2 ? mk('b', '', p) : p)); return s; };

const note = step => { if (audible()) SFX.note(Math.max(1, step)); };
const boom = () => { if (audible()) SFX.hit(); };

/** Plays the sequence over `page` (a document). → a promise that resolves with how it was left: 'play' | 'close'. */
export function showLaunch({ page = document, lang = 'es', href = './', still = false } = {}) {
  const reduced = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const L = (LOCALES[lang] || LOCALES.es).ui;
  let dead = false, raf = 0;
  const wait = ms => new Promise(r => setTimeout(() => { if (!dead) r(); }, ms));
  const buzz = vibrate;

  const layer = mk('div', 'dl seq'); layer.lang = lang; layer.tabIndex = -1;
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', L.title);
  const back = mk('div', 'dl-back seq-back'), stage = mk('div', 'dl-stage'), fx = mk('canvas', 'dl-fx'), line = mk('p', 'display display--md dl-line seq-line');
  stage.setAttribute('aria-hidden', 'true');
  const tip = mk('div', 'dl-tip'); tip.append(mk('span', '', '👆'), mk('span', '', TEXT.tip[lang]));
  const head = mk('div', 'dl-head'), img = mk('img'); img.src = new URL('./icon.svg', import.meta.url).href; img.alt = ''; const name = mk('div', 'dl-name'); name.append(img, mk('h2', 'display display--xl rainbow seq-title', L.title)); head.append(mk('p', 'display display--md dl-fresh', TEXT.fresh[lang]), name);
  const board = mk('div', 'dl-board'), cells = mk('div', 'dl-cells'), tilesEl = mk('div', 'dl-tiles');
  board.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 16; i++) cells.append(mk('span')); board.append(cells, tilesEl);
  const foot = mk('div', 'dl-foot'), list = mk('ul', 'dl-points seq-points');
  for (const [e, t] of TEXT.points) { const li = mk('li'); li.append(mk('span', '', e), rich(t[lang])); list.append(li); }
  const play = mk('a', 'btn btn--yellow dl-play seq-play', `▶ ${UI.play[lang]}`), later = mk('button', 'dl-later seq-later', UI.later[lang]), x = mk('button', 'dl-x seq-x', '✕');
  play.href = href; later.type = x.type = 'button';
  x.setAttribute('aria-label', UI.close[lang]);
  const credit = mk('p', 'dl-credit'), a = mk('a', '', ORIGINAL.name); a.href = ORIGINAL.url; a.target = '_blank'; a.rel = 'noopener';
  L.credit.replace('{author}', ORIGINAL.author).split('{game}').forEach((s, i) => credit.append(...(i ? [a, s] : [s])));
  foot.append(mk('p', 'dl-tagline', L.lead.replace(/-/g, '-\u2060')), list, play, later, credit);
  layer.append(back, board, stage, fx, line, tip, head, foot, x);
  document.body.append(layer); layer.focus({ preventScroll: true });
  // The game's tile colours, from the sheet (launch.css keeps them equal to style.css, launch.test.mjs)
  const css = getComputedStyle(layer), COL = Object.fromEntries([...Array(11)].map((_, k) => [2 ** (k + 1), css.getPropertyValue(`--tile-${2 ** (k + 1)}`).trim()])), RAMP = Object.values(COL);

  // Asked before the first note, so it is awake for it; a touch anywhere wakes what the browser had refused
  if (!reduced) { audible(); for (const ev of ['pointerdown', 'pointerup', 'click']) layer.addEventListener(ev, audible); }
  let vw, vh, wide;
  const place = () => {
    vw = layer.clientWidth; vh = layer.clientHeight; wide = vw > vh; layer.classList.toggle('wide', wide);
    const d = Math.min(2, devicePixelRatio || 1); fx.width = vw * d; fx.height = vh * d;
    const side = wide && vh <= 560;
    const top = side ? 16 : head.offsetTop + head.offsetHeight, under = side ? 16 : foot.offsetHeight + 24;
    const s = Math.max(120, Math.min((side ? vw / 2 : vw) - 32, vh - top - under, 440));
    Object.assign(board.style, { width: `${s}px`, height: `${s}px`, left: `${((side ? vw / 2 : vw) - s) / 2}px`, top: `${top + (vh - top - under - s) / 2}px` });
  };
  place(); addEventListener('resize', place);

  /* ---- sparks, squares and shock waves ---- */
  const g = fx.getContext('2d'), bits = [], rings = []; let last = 0;
  const burst = (cx, cy, cols, n, speed, size = 7) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .8); bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .25, t: 0, life: .7 + Math.random() * .8, c: cols[i % cols.length], s: size * (.5 + Math.random()), r: Math.random() * 6, sq: i % 3 }); } };
  const ring = (r, c, grow, ms = 600) => rings.push({ ...r, c, grow, t: 0, ms });
  const frame = now => {
    if (dead) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const d = fx.width / vw; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, vw, vh);
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt * 1000; const u = q.t / q.ms; if (u >= 1) { rings.splice(i, 1); continue; } const e = 1 - (1 - u) ** 3, o = q.grow * e; g.globalAlpha = (1 - u) * .9; g.strokeStyle = q.c; g.lineWidth = 2 + 8 * (1 - u); g.beginPath(); g.roundRect(q.x - o, q.y - o, q.w + 2 * o, q.h + 2 * o, 18 + o * .35); g.stroke(); }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vx *= .975; b.vy = b.vy * .975 + 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.t / b.life; g.globalAlpha = Math.min(1, k * 2); g.fillStyle = b.c; g.save(); g.translate(b.x, b.y); g.rotate(b.r + b.t * 7); const s = b.s * (.4 + .6 * k); if (b.sq) { g.beginPath(); g.roundRect(-s, -s, 2 * s, 2 * s, s * .5); g.fill(); } else { g.beginPath(); g.arc(0, 0, s * .8, 0, 6.283); g.fill(); } g.restore(); }
    g.globalAlpha = 1; raf = requestAnimationFrame(frame);
  };

  /* ---- free tiles ---- */
  // A digit's drawn width and height per font px, measured: a phone set to bigger text (the owner's Pixel, ×1.26) draws
  // more than the size asked for, and the numbers ran out of their tiles. At most 70 % of the tile's width, 46 % of its height
  const probe = mk('span', 'dl-probe', '0000'); stage.append(probe);
  const box = probe.getBoundingClientRect(), EW = box.width / 400, EH = box.height / 100; probe.remove();
  layer.style.setProperty('--tz', EH);
  const fit = (v, w, h) => Math.min(h * .46 / EH, w * .7 / (String(v).length * EW));
  const setRect = (n, r, v) => { for (const [k, q] of [['--x', r.x], ['--y', r.y], ['--w', r.w], ['--h', r.h], ['--fs', fit(v, r.w, r.h)]]) n.style.setProperty(k, `${q}px`); };
  const tile = (v, r) => { const n = mk('div', 'dl-tile', String(v)); n.dataset.v = v; n.dataset.d = String(v).length; setRect(n, r, v); stage.append(n); return n; };
  const fuse = (n, from = 'scale(.6)', origin = 'center', ms = 380) => { n.style.transformOrigin = origin; return n.animate([{ transform: from, filter: 'brightness(2)' }, { transform: 'scale(1.09, .93)', filter: 'brightness(1.4)', offset: .45 }, { transform: 'scale(.97, 1.03)', filter: 'brightness(1.1)', offset: .7 }, { transform: 'none', filter: 'none' }], { duration: ms, easing: 'ease-out' }); };
  // The hit: the tiles and the page behind them tremble together, a few px at most (a big shake makes the owner dizzy)
  const shaken = [stage, ...[...page.body.children].filter(n => n !== layer && !['SCRIPT', 'STYLE'].includes(n.tagName))];
  const slam = (px, dx = 0, dy = 0) => {
    const k = [[1, 1], [-.6, .7], [.4, -.4], [-.2, .2]].map(([a, b]) => ({ transform: `translate(${dx * a || px * .5 * b}px, ${dy * a || px * .5 * a}px)` }));
    for (const n of shaken) n.animate([{ transform: 'none' }, ...k, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  };
  const mid = r => [r.x + r.w / 2, r.y + r.h / 2];
  const say = t => { line.classList.remove('on'); if (t) setTimeout(() => { if (!dead) { line.textContent = t; line.classList.add('on'); } }, line.textContent ? 180 : 0); };
  const dim = v => { back.style.opacity = v; };

  const drop = (n, r) => n.animate([{ transform: `translateY(${-r.y - r.w * 1.3}px) rotate(-16deg)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'scale(1.18,.8) translateY(8%)', offset: .62, easing: 'ease-out' }, { transform: 'translateY(-14%) scale(.95,1.06)', offset: .8, easing: 'ease-in' }, { transform: 'none' }], { duration: T.drop / .62, fill: 'backwards' });

  /* ---- 0. the tap that lets it sound ---- */
  /** Where sound is refused: a 2 in the middle until a tap (or T.gate); → that tile, slid to its place in the pair, or null when nothing was needed. */
  async function gate(middle, place2) {
    if (audible() || isMuted()) return null;
    const n = tile(2, middle), ask = mk('button', 'dl-gate', `🔊 ${TEXT.gate[lang]}`);
    ask.type = 'button'; ask.style.top = `${middle.y + middle.h + 28}px`;
    layer.append(ask); drop(n, middle);
    setTimeout(() => ask.classList.add('on'), T.drop);
    const tapped = await new Promise(res => {
      const done = how => { clearTimeout(auto); layer.removeEventListener('click', tap); document.removeEventListener('keydown', key); if (!dead) res(how); };
      const tap = e => { if (!x.contains(e.target)) done(true); };
      const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(true); } };
      const auto = setTimeout(() => done(false), T.gate);
      layer.addEventListener('click', tap); document.addEventListener('keydown', key);
    });
    ask.remove(); layer.focus({ preventScroll: true });
    // The browser wakes its audio a moment after the tap: the first note waits for it, half a second at most
    for (let k = 0; tapped && k < 10 && !audible(); k++) await wait(50);
    setRect(n, place2, 2);
    n.animate([{ transform: `translateX(${middle.x - place2.x}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,0,.2,1)' });
    note(0); buzz(15);
    return n;
  }

  /* ---- 1. two 2s, then the snowball ---- */
  async function snowball() {
    const m = Math.min(vw, vh, 620), sq = s => ({ x: vw / 2 - s / 2, y: vh * .47 - s / 2, w: s, h: s });
    const s0 = m * .25, L2 = { ...sq(s0), x: vw / 2 - s0 * 1.18 }, R2 = { ...sq(s0), x: vw / 2 + s0 * .18 };
    dim(.35);
    const pair = [], held = await gate(sq(s0), L2);
    if (held) pair.push(held);
    say(TEXT.two[lang]);
    for (const r of held ? [R2] : [L2, R2]) {
      const n = tile(2, r); pair.push(n);
      drop(n, r);
      setTimeout(() => { if (dead) return; const [cx] = mid(r); burst(cx, r.y + s0, [COL[2], '#fff'], 8, 190, 4); slam(4); note(0); buzz(15); }, T.drop);
      await wait(T.drop * .95);
    }
    await wait(T.pair);
    // they lean away, then clap
    const clap = pair.map((n, i) => n.animate([{ transform: 'none' }, { transform: `translateX(${i ? 16 : -16}%) rotate(${i ? 5 : -5}deg)`, offset: .55, easing: 'ease-in' }, { transform: `translateX(${i ? -50 : 50}%)` }], { duration: T.clap * 2, fill: 'forwards' }).finished);
    await Promise.all(clap); if (dead) return;
    pair.forEach(n => n.remove());
    const size = k => m * (.27 + .045 * k);
    let v = 4, r = sq(size(0)), core = tile(v, r);
    const land = (k, dx, dy) => { fuse(core); ring(r, COL[v], 50 + k * 34); burst(...mid(r), [COL[v], COL[v / 2], '#fff3a8'], 14 + k * 7, 260 + k * 60, 5 + k * .7); slam(3 + k * .4, dx, dy); note(Math.log2(v) - 1); buzz(12 + k * 5); dim(.35 + k * .06); };
    land(0, 0, 0); say(TEXT.one[lang]);
    await wait(T.teach); say('');
    const from = [[1, 0], [0, -1], [-1, 0], [0, 1], [1, 0]];
    for (let k = 0; k < 5; k++) {
      const [dx, dy] = from[k], inc = tile(v, r), far = (dx ? vw : vh) / 2 + r.w, ms = T.snow + (T.snowEnd - T.snow) * Math.sqrt(k / 4);
      await inc.animate([{ transform: `translate(${dx * far}px, ${dy * far}px) rotate(${dx * 12 || dy * 12}deg)` }, { transform: `translate(${dx * r.w * .45}px, ${dy * r.w * .45}px)` }], { duration: ms, easing: 'cubic-bezier(.5,0,.85,.5)', fill: 'forwards' }).finished;
      if (dead) return;
      inc.remove(); core.remove(); v *= 2; r = sq(size(k + 1)); core = tile(v, r); land(k + 1, -dx * 7, -dy * 7);
      if (v === 32)
      await wait(60);
    }
    await wait(T.hold);
    return { core, r };
  }

  /* ---- 2. the screen is the board ---- */
  const GAP = 6;
  const at = (C, R, c, r) => { const w = (vw - GAP * (C + 1)) / C, h = (vh - GAP * (R + 1)) / R; return { x: GAP + c * (w + GAP), y: GAP + r * (h + GAP), w, h }; };
  const morph = (n, a, b, va, ms, easing, extra = {}) => n.animate([{ left: `${a.x}px`, top: `${a.y}px`, width: `${a.w}px`, height: `${a.h}px`, fontSize: `${a.fs || fit(va, a.w, a.h)}px` }, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, fontSize: `${b.fs || fit(va, b.w, b.h)}px`, ...extra }], { duration: ms, easing, fill: 'forwards' });
  async function screenBoard({ core, r }) {
    const own = at(4, 4, 1, 1), [ox, oy] = mid(own), far = Math.hypot(vw, vh) * .75;
    core.style.setProperty('--glow', '0 0 0 transparent');
    morph(core, r, own, 128, 380, 'cubic-bezier(.3,0,.2,1)');
    dim(1); let grid = [];
    for (let i = 0; i < 16; i++) {
      const c = i % 4, q = Math.floor(i / 4), rect = at(4, 4, c, q);
      if (i === 5) { grid.push({ c, q, n: core }); continue; }
      const n = tile(128, rect); n.style.setProperty('--glow', '0 0 0 transparent'); const [cx, cy] = mid(rect), delay = 120 + Math.hypot(cx - ox, cy - oy) / far * T.wave;
      n.animate([{ transform: 'rotateY(90deg) scale(.7)', opacity: 1 }, { transform: 'rotateY(-14deg) scale(1.05)', offset: .7 }, { transform: 'none' }], { duration: 380, delay, easing: 'ease-out', fill: 'backwards' });
      setTimeout(() => { if (!dead && i % 3 === 0) { note(4 + (i % 5)); buzz(8); } }, delay);
      grid.push({ c, q, n });
    }
    await wait(T.wave + 380 + T.look);
    let C = 4, R = 4, v = 128;
    // one swipe: `sign` −1 is left or up, 1 is right or down (the player may push the last pair either way)
    const swipe = async (axis, sign = -1) => {
      const x = axis === 'x', { w, h } = at(C, R, 0, 0), keep = sign < 0 ? 0 : 1, gone = [];
      for (const t of grid) if ((x ? t.c : t.q) % 2 !== keep) gone.push(t.n.animate([{ transform: 'none' }, { transform: x ? `translateX(${sign * (w + GAP)}px)` : `translateY(${sign * (h + GAP)}px)` }], { duration: T.slide, easing: 'ease-in', fill: 'forwards' }).finished);
      await Promise.all(gone); if (dead) return;
      const next = grid.filter(t => (x ? t.c : t.q) % 2 === keep); grid.forEach(t => t.n.remove());
      x ? C /= 2 : R /= 2; v *= 2;
      const full = C * R === 1;
      grid = next.map(t => {
        const c = x ? t.c >> 1 : t.c, q = x ? t.q : t.q >> 1, rect = full ? { x: 0, y: 0, w: vw, h: vh } : at(C, R, c, q), n = tile(v, rect);
        if (full) n.style.setProperty('--rad', '0px');
        const half = x ? { ...rect, w: rect.w / 2, x: rect.x + (sign < 0 ? 0 : rect.w / 2) } : { ...rect, h: rect.h / 2, y: rect.y + (sign < 0 ? 0 : rect.h / 2) };
        morph(n, half, rect, v, 300, 'cubic-bezier(.2,.9,.3,1)');
        n.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 380, easing: 'ease-out' });
        const [cx, cy] = mid(rect); burst(cx, cy, full ? RAMP : [COL[v], '#fff', COL[v / 2]], full ? 130 : Math.round(56 / (C * R)) + 8, full ? 900 : 420, full ? 11 : 8);
        if (!full) ring(rect, COL[v], 26, 420);
        return { c, q, n };
      });
      slam(6, x ? sign * 8 : 0, x ? 0 : sign * 8); note(Math.log2(v) - 1); if (v >= 512) boom(); buzz(v >= 1024 ? [40, 30, 90] : 35);
    };
    const order = wide ? ['y', 'x', 'y', 'x'] : ['x', 'y', 'x', 'y'];
    for (let i = 0; i < 3; i++) { await swipe(order[i]); await wait(T.step); }
    tip.classList.add('on');
    const sign = await new Promise(res => {
      const done = s => { layer.removeEventListener('pointerdown', dn); layer.removeEventListener('pointermove', mv); layer.removeEventListener('pointerup', up); document.removeEventListener('keydown', key); clearTimeout(auto); if (!dead) res(s); };
      let p = null; const ax = order[3], keys = ax === 'x' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
      const dn = e => { if (!x.contains(e.target)) { p = [e.clientX, e.clientY]; clearTimeout(auto); auto = setTimeout(() => done(-1), 4000); } };
      const mv = e => { if (!p) return; const d = ax === 'x' ? e.clientX - p[0] : e.clientY - p[1]; if (Math.abs(d) > 22) done(Math.sign(d)); };
      const up = () => { if (p) done(-1); };   // a tap is enough
      const key = e => { if (keys[e.key]) { e.preventDefault(); done(keys[e.key]); } };
      let auto = setTimeout(() => done(-1), T.tip);
      layer.addEventListener('pointerdown', dn); layer.addEventListener('pointermove', mv); layer.addEventListener('pointerup', up); document.addEventListener('keydown', key);
    });
    tip.classList.remove('on');
    await swipe(order[3], sign);
    await wait(350); if (dead) return; burst(vw * .2, vh * .3, RAMP, 40, 600, 10); burst(vw * .8, vh * .65, RAMP, 40, 600, 10);
    await wait(T.big - 350);
    return grid[0].n;
  }

  /* ---- 3. 2048 goes to its cell and the game goes on ---- */
  let s = null; const map = new Map();
  const put = (n, i) => { n.style.setProperty('--r', Math.floor(i / 4)); n.style.setProperty('--c', i % 4); };
  const small = (t, i, cls = '') => { const n = mk('div', `dl-tile ${cls}`, String(t.v)); n.dataset.v = t.v; n.dataset.d = String(t.v).length; put(n, i); map.set(t.id, n); tilesEl.append(n); return n; };
  const START_CELLS = [0, 0, 0, 0, 2, 0, 0, 0, 16, 8, 0, 2, 2048, 128, 32, 8];
  async function finale(giant) {
    s = E.newGame('demo', 0); s.cells = START_CELLS.map(v => (v ? { id: s.nextId++, v } : null)); s.top = 2048; s.reached = true;
    layer.classList.add('end'); dim(1);
    const home = small(s.cells[12], 12);
    if (giant) {
      home.style.visibility = 'hidden';
      const b = home.getBoundingClientRect(), o = layer.getBoundingClientRect();
      await morph(giant, { x: 0, y: 0, w: vw, h: vh }, { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height, fs: .07 * tilesEl.clientWidth / EH }, 2048, T.shrink, 'cubic-bezier(.6,0,.25,1)', { borderRadius: '10px' }).finished;
      if (dead) return;
      home.style.visibility = ''; giant.remove();
      const rc = { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height };
      ring(rc, COL[2048], 60); burst(...mid(rc), RAMP, 34, 420, 6); note(11); buzz(40);
      board.animate([{ scale: 1 }, { scale: .965 }, { scale: 1 }], { duration: 240 });
    }
    for (let i = 0; i < 16; i++) if (s.cells[i] && i !== 12) { small(s.cells[i], i, reduced ? '' : 'appear'); if (!reduced) await wait(45); }
    layer.classList.add('won');
    if (reduced) return;
    await wait(700);
    let k = 0, n = 0;
    while (!dead) {
      await wait(T.move);
      let q = null; for (const d of [k++ % 2 ? 'left' : 'down', k % 2 ? 'down' : 'left', 'right', 'up']) { q = E.move(s, d); if (q.moved) break; }
      if (!q.moved || q.state.over || ++n > 60) { n = 0; s = E.newGame('demo' + k, 0); map.clear(); tilesEl.replaceChildren(); s.cells.forEach((t, i) => t && small(t, i, 'appear')); continue; }
      for (const m of q.slides) put(map.get(m.id), m.to);
      for (const m of q.merges) for (const id of m.from) { put(map.get(id), m.at); map.get(id).classList.add('under'); }
      s = q.state; await wait(130);
      for (const m of q.merges) { for (const id of m.from) { map.get(id).remove(); map.delete(id); } const t = small({ id: m.id, v: m.v }, m.at, 'fuse'), b = t.getBoundingClientRect(), o = layer.getBoundingClientRect(); burst(b.left - o.left + b.width / 2, b.top - o.top + b.height / 2, [COL[m.v] || '#fff', '#fff3a8'], 5 + Math.log2(m.v) * 2, 200, 3); }
      if (q.spawned) small(q.spawned, q.spawned.at, 'appear');
    }
  }
  (async () => { raf = requestAnimationFrame(frame); if (reduced) return finale(null); await wait(250); const c = await snowball(); const n = await screenBoard(c); await finale(n); })();

  return new Promise(res => {
    const close = how => { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('resize', place); document.removeEventListener('keydown', esc); layer.classList.add('out'); setTimeout(() => { layer.remove(); res(how); }, 460); };
    const esc = e => { if (e.key === 'Escape') close('close'); };
    document.addEventListener('keydown', esc);
    x.onclick = later.onclick = () => close('close'); play.onclick = () => close('play');
  });
}
