/**
 * The icon view's tiles turn over now and then (lab flag `home-icon-flip`, lab: #seccion-home-icon-flip; the owner,
 * 2026-12-12): every few seconds one game the player can see turns its icon over, and behind it a clip of the game
 * really being played (welcome-clips.js: the takes from the middle of a game, never its cover or instructions; the
 * owner: «debería ser un gameplay real») tunes in like an old TV through static, plays a while, and the icon turns
 * back. Only the icon and the tile's background turn: the game's name stays exactly where and as it was (the owner).
 * One tile at a time, only a tile fully on screen, only a game with a clip; nothing while the page is hidden or the
 * player asked for less motion. A tap on a turned tile still opens the game.
 */
import { clipsOf } from './welcome-clips.js';
import { loadCss } from './load-css.js';

/** The timing, in ms: the rest between two tiles, how long the clip shows, the static before it clears, a half turn. */
export const GAP = 3000;
export const SHOW = 5000;
export const TUNE = 1400;
export const TURN = 260;
/** The longest a clip may take to start before another game is tried. */
export const LOAD_CAP = 4000;

/**
 * The next game to turn over, among the tiles in sight: never the one just shown, never one known to fail;
 * random among the rest. `ids` are the visible tiles' games in page order. Pure, for node.
 */
export function pickNext(ids, { last = null, none = new Set(), rand = Math.random } = {}) {
  const pool = ids.filter(id => id !== last && !none.has(id));
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}

/** A clip's file for `lang`: one per language when its game shows words (Spanish when that language has none). */
export const clipFile = (clip, lang) => (typeof clip?.video === 'string' ? clip.video : clip?.video?.[lang] || clip?.video?.es || null);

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
 * Starts turning tiles over inside `box` (the icon view's rows). Returns `{ stop() }`. Does nothing for a player
 * who asked for less motion.
 */
export function startFlips({ box, lang, win = window, clips = clipsOf() }) {
  const doc = box.ownerDocument;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return { stop() {} };
  loadCss(new URL('../css/icon-flip.css', import.meta.url).href);
  const seen = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => (e.intersectionRatio >= 0.99 ? seen.add(e.target) : seen.delete(e.target))), { threshold: [0, 0.99] });
  const watch = () => { io.disconnect(); seen.clear(); box.querySelectorAll('.shelf-tile').forEach(t => io.observe(t)); };
  // The rows are drawn again when a ⭐ is marked: the new tiles are watched
  const mo = new MutationObserver(watch);
  mo.observe(box, { childList: true });
  watch();

  const none = new Set();
  let last = null, stopped = false, current = null;

  /** The clip on the tile's back, hidden behind the icon; resolves the back once it plays, or null. */
  function load(tile, id) {
    const file = clipFile(clips[id], lang);
    if (!file) return Promise.resolve(null);
    const back = doc.createElement('div');
    back.className = 'flip-back';
    back.setAttribute('aria-hidden', 'true');
    const video = doc.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.src = new URL(`../../${file}`, import.meta.url).href;
    const tv = doc.createElement('canvas');
    tv.className = 'flip-snow';
    back.append(video, tv);
    // Under the name, which keeps its place over it
    tile.prepend(back);
    return new Promise(resolve => {
      const done = ok => { clearTimeout(t); video.removeEventListener('playing', on); video.removeEventListener('error', off); if (!ok) back.remove(); resolve(ok ? back : null); };
      const on = () => done(true);
      const off = () => { none.add(id); done(false); };
      const t = setTimeout(() => done(false), LOAD_CAP);
      video.addEventListener('playing', on);
      video.addEventListener('error', off);
      video.play?.()?.catch?.(() => {});
    });
  }

  async function once() {
    let tile = null, back = null;
    for (let tries = 0; tries < 3 && !back && !stopped; tries++) {
      const tiles = [...seen].filter(t => t.isConnected && clipFile(clips[t.dataset.id], lang));
      const id = pickNext(tiles.map(t => t.dataset.id), { last, none });
      if (!id) return;
      tile = tiles.find(t => t.dataset.id === id);
      last = id;
      back = await load(tile, id);
    }
    if (!back || stopped || !seen.has(tile)) { back?.remove(); return; }
    current = { tile, back };
    const tv = snow(back.querySelector('.flip-snow'));
    // Over: the icon turns edge-on and the screen turns in behind the name, which does not move
    tile.classList.add('flip-out');
    await wait(TURN);
    tile.classList.replace('flip-out', 'flipped');
    tile.classList.add('flip-in');
    await wait(TURN);
    tile.classList.remove('flip-in');
    // The static clears and the picture comes into focus
    back.classList.add('tuned');
    await wait(TUNE + SHOW);
    // A flash of static, and back to the icon
    back.classList.remove('tuned');
    await wait(350);
    tile.classList.add('flip-away');
    await wait(TURN);
    tv.stop();
    back.remove();
    tile.classList.remove('flipped', 'flip-away');
    tile.classList.add('flip-back-in');
    await wait(TURN);
    tile.classList.remove('flip-back-in');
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
      if (current) { current.back.remove(); current.tile.classList.remove('flipped', 'flip-out', 'flip-in', 'flip-away', 'flip-back-in'); }
    },
  };
}
