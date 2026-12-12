/**
 * The icon view's tiles turn over now and then (lab flag `home-icon-flip`, lab: #seccion-home-icon-flip; the owner,
 * 2026-12-12): every few seconds one game the player can see turns its tile over, and on the back its cover
 * animation (cup/cover/, the one its sheet showed) tunes in like an old TV through static, plays a while, and the
 * tile turns back to its icon. One tile at a time, only a tile fully on screen, only a game whose cover moves (its
 * `portada`; a still "how to play" drawing is skipped, learnt on its first try);
 * nothing while the page is hidden or the player asked for less motion. A tap on a turned tile still opens the game.
 */
import { demoUrl } from './home-carousels.js';
import { loadCss } from './load-css.js';

/** The timing, in ms: the rest between two tiles, how long the animation shows, the static before it clears. */
export const GAP = 3000;
export const SHOW = 5000;
export const TUNE = 1400;
export const TURN = 260;
/** The longest a game's animation may take to load before another game is tried. */
export const LOAD_CAP = 4000;
/** The animation is laid out this many times the tile's size and shrunk into it: the demo is drawn for a phone's width. */
export const SCALE = 2.6;

/**
 * The next game to turn over, among the tiles in sight: never the one just shown, never one with no animation;
 * random among the rest. `ids` are the visible tiles' games in page order. Pure, for node.
 */
export function pickNext(ids, { last = null, none = new Set(), rand = Math.random } = {}) {
  const pool = ids.filter(id => id !== last && !none.has(id));
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

/** Old-TV static on a small canvas, drawn big and pixelated; `stop()` ends it. */
function snow(canvas) {
  const W = 72, H = 72;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  let raf = 0, roll = 0;
  const frame = () => {
    const d = img.data;
    roll = (roll + 3) % H;
    for (let y = 0; y < H; y++) {
      // A brighter band rolls down, as on a set losing its vertical hold
      const band = Math.abs(y - roll) < 6 ? 60 : 0;
      for (let x = 0; x < W; x++) {
        const v = Math.min(255, ((Math.random() * 255) | 0) + band), i = (y * W + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    raf = requestAnimationFrame(frame);
  };
  frame();
  return { stop: () => cancelAnimationFrame(raf) };
}

/**
 * Starts turning tiles over inside `box` (the icon view's rows). `games` are the home page's games. Returns
 * `{ stop() }`. Does nothing for a player who asked for less motion.
 */
export function startFlips({ box, games, lang, win = window }) {
  const doc = box.ownerDocument;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return { stop() {} };
  loadCss(new URL('../css/icon-flip.css', import.meta.url).href);
  const byId = new Map(games.map(g => [g.id, g]));
  const seen = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => (e.intersectionRatio >= 0.99 ? seen.add(e.target) : seen.delete(e.target))), { threshold: [0, 0.99] });
  const watch = () => { io.disconnect(); seen.clear(); box.querySelectorAll('.shelf-tile').forEach(t => io.observe(t)); };
  // The rows are drawn again when a ⭐ is marked: the new tiles are watched
  const mo = new MutationObserver(watch);
  mo.observe(box, { childList: true });
  watch();

  const none = new Set();
  let last = null, stopped = false, current = null;

  /** Loads a game's animation in a frame on the tile's back, hidden; resolves true once it has drawn. */
  function load(tile, g) {
    const src = demoUrl(g, lang);
    if (!src) return Promise.resolve(null);
    const r = tile.getBoundingClientRect();
    const back = doc.createElement('div');
    back.className = 'flip-back';
    back.setAttribute('aria-hidden', 'true');
    const frame = doc.createElement('iframe');
    Object.assign(frame, { src, tabIndex: -1, title: '' });
    frame.setAttribute('scrolling', 'no');
    frame.style.width = `${r.width * SCALE}px`;
    frame.style.height = `${r.height * SCALE}px`;
    frame.style.transform = `scale(${1 / SCALE})`;
    const tv = doc.createElement('canvas');
    tv.className = 'flip-snow';
    const name = doc.createElement('span');
    name.className = 'flip-name';
    name.textContent = tile.querySelector('.name')?.textContent || '';
    back.append(frame, tv, name);
    tile.append(back);
    return new Promise(resolve => {
      const done = ok => { win.removeEventListener('message', on); clearTimeout(t); if (!ok) back.remove(); resolve(ok ? back : null); };
      const on = e => {
        if (e.source !== frame.contentWindow || e.data?.type !== 'cover-demo') return;
        // Only a game whose cover moves: a "how to play" drawing is still, and its captions are too small in a tile
        let kind = null;
        try { kind = frame.contentDocument?.getElementById('demo')?.dataset.kind; } catch (_) { /* another origin: never */ }
        if (!(Number(e.data.height) > 0) || kind !== 'cover') { none.add(g.id); done(false); } else setTimeout(() => done(true), 350);
      };
      const t = setTimeout(() => done(false), LOAD_CAP);
      win.addEventListener('message', on);
    });
  }

  async function turn(tile, cls) {
    tile.classList.add(cls);
    await wait(TURN);
  }

  async function once() {
    // A game found to have no moving cover is skipped at once: another one in sight is tried
    let tile = null, back = null;
    for (let tries = 0; tries < 4 && !back && !stopped; tries++) {
      const tiles = [...seen].filter(t => t.isConnected && byId.has(t.dataset.id) && demoUrl(byId.get(t.dataset.id), lang));
      const id = pickNext(tiles.map(t => t.dataset.id), { last, none });
      if (!id) return;
      tile = tiles.find(t => t.dataset.id === id);
      last = id;
      back = await load(tile, byId.get(id));
    }
    if (!back || stopped || !seen.has(tile)) { back?.remove(); return; }
    current = { tile, back };
    const tv = snow(back.querySelector('.flip-snow'));
    // Over: the icon turns edge-on, the back takes its place, and the back turns to face the player
    await turn(tile, 'flip-out');
    tile.classList.add('flipped');
    tile.classList.remove('flip-out');
    tile.classList.add('flip-in');
    await wait(TURN);
    tile.classList.remove('flip-in');
    // The static clears and the picture comes into focus
    back.classList.add('tuned');
    await wait(TUNE + SHOW);
    // A flash of static, and back to the icon
    back.classList.remove('tuned');
    await wait(350);
    await turn(tile, 'flip-out');
    tv.stop();
    back.remove();
    tile.classList.remove('flipped', 'flip-out');
    tile.classList.add('flip-in');
    await wait(TURN);
    tile.classList.remove('flip-in');
    current = null;
  }

  (async () => {
    await wait(GAP);
    while (!stopped) {
      // Nothing while the page is hidden or a sheet is open over it
      if (doc.hidden || doc.getElementById('game-sheet-layer')) { await wait(1000); continue; }
      try { await once(); } catch (_) { /* the next one tries again */ }
      await wait(GAP);
    }
  })();

  return {
    stop() {
      stopped = true;
      io.disconnect(); mo.disconnect();
      if (current) { current.back.remove(); current.tile.classList.remove('flipped', 'flip-out', 'flip-in'); }
    },
  };
}
