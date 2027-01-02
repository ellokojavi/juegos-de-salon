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
import { param } from './parametros.js';

/** The first turn comes this long after the home page opened (the owner, 2026-12-12: «a partir de 3 segundos»), in ms since the page started. */
export const FIRST_AT = 3000;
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

/**
 * Each game's shot (the owner, 2026-12-12: «algún efecto cinemático … un zoom o un paneo»): what identifies the
 * game, close, with the camera moving, over its real clip; never a change to the play itself. `t` where the clip
 * starts (s), `rate` its speed (slow motion < 1), `z` the zoom at the start and the end, `a` and `b` the point of
 * the clip followed (% of its width and height) at the start and the end; `video` another clip of the same game; `once` plays it once and holds its last frame
 * (a take that ends on its moment, whose loop would go back to the start); `c`
 * brings the point followed towards the middle of the tile (as far as the zoom leaves picture to spare at the edges); a
 * number instead of `true` is the height it is brought to (0.4: above the middle, clear of the name at the foot).
 */
export const SHOTS = {
  aletazo: { z: [2.4, 2], a: [22, 46], b: [34, 46] },
  tango: { t: 2, z: [2, 1.7], a: [22, 20], b: [60, 26] },
  stick: { z: [2.8, 2.4], a: [20, 60], b: [26, 57] },
  microgames: { z: [1.6, 1.4], a: [50, 55], b: [50, 50] },
  sudoku: { z: [2, 1.8], a: [30, 14], b: [75, 16] },
  // The numbers being typed, close (the owner, 2026-12-12: «más foco en los números»)
  'toque-y-fama': { z: [3, 2.6], a: [35, 9], b: [62, 9], c: true },
  // The hanged figure being drawn, miss after miss (the owner: «que el dibujo … aparezca»)
  ahorcado: { video: 'assets/splash/hangman-draw-es.mp4', z: [2.8, 2.6], a: [9, 20], b: [10, 22], c: 0.34 },
  // A ship on fire waits for the shot, the aim lands on its last cell, and it sinks (the owner)
  'batalla-naval': { video: 'assets/splash/battleship-hit.mp4', z: [2.4, 2.6], a: [62, 68], b: [63, 76], c: 0.36 },
  generala: { z: [3.2, 2.8], a: [25, 5], b: [75, 5] },
  // The card dragged from the hand down to its place on the line; no verdict (the owner)
  'linea-de-tiempo': { video: 'assets/splash/timeline-drag-es.mp4', z: [2, 1.8], a: [30, 22], b: [50, 78], c: 0.42 },
  // The dice tumbling, filmed frame by frame on the game's own clock (marketing/splash/liars-dice-smooth.mjs): smooth
  dudo: { video: 'assets/splash/liars-dice-smooth.mp4', z: [1.8, 1.6], a: [50, 31], b: [50, 33], c: 0.36 },
  stack: { z: [1.6, 2], a: [45, 48], b: [45, 40] },
  croc: { z: [2.2, 2], a: [35, 72], b: [40, 62] },
  // From the jeep close up out to the road around it as the drift goes on (the owner: «un zoom out … conforme se va desarrollando»)
  drift: { t: 8, rate: 0.8, z: [2.6, 1], a: [50, 64], b: [50, 55] },
  zip: { z: [1.8, 1.6], a: [80, 70], b: [40, 72] },
  memory: { z: [1.8, 1.6], a: [75, 25], b: [35, 55] },
  wobbles: { rate: 0.8, z: [2.2, 1.8], a: [38, 80], b: [45, 72] },
  reinas: { z: [2, 1.7], a: [42, 18], b: [65, 40] },
  pintaminas: { z: [2, 1.7], a: [35, 12], b: [50, 25] },
  loteo: { z: [1.8, 1.5], a: [60, 25], b: [70, 60] },
  agentes: { t: 1, z: [2.8, 2.6], a: [30, 47], b: [62, 47] },
  rutas: { z: [1.8, 1.5], a: [55, 35], b: [50, 55] },
  // The train crossing the bridge, slowed down and followed (the owner's example)
  puentes: { video: 'assets/splash/bridges.mp4', t: 6.9, rate: 0.5, z: [2.8, 2.6], a: [12, 52], b: [70, 52] },
  dominorama: { z: [1.8, 1.6], a: [65, 32], b: [70, 58] },
  desenredo: { z: [1.6, 1.4], a: [25, 35], b: [55, 60] },
  donde: { t: 2.6, z: [1.8, 2.1], a: [50, 42], b: [56, 45] },
  // 💫 Fotón won: the last mirrors placed, fired, the beam lights every star and the stage clears (the owner: «la secuencia
  // se hace bien y el usuario gana»); the camera starts on the lantern and the mirrors and pulls out as the beam travels, to the whole board in its gold frame (the take is from the stage photon-win was recorded on: a new recording needs a and b again)
  photon: { video: 'assets/splash/photon-win.mp4', t: 1.8, once: true, z: [1.7, 1], a: [70, 16], b: [50, 50], c: true },
  // The low rows, where the big tiles sit and double
  'double-up': { t: 1, z: [1.9, 1.5], a: [30, 74], b: [46, 66] },
  // From the paint pouring out to the whole bowl as the paddle turns it green
  hue: { t: 1.4, z: [2, 1.7], a: [50, 60], b: [50, 76] },
  anio: { z: [2, 1.6], a: [50, 22], b: [50, 38] },
};

/**
 * How far (% of the tile) to move a point at `p` % of the picture, zoomed `z` times around itself, towards the tile's
 * middle (or to `mid`: above it, clear of the name) without showing an edge of the picture. Pure, for node.
 */
export function toMiddle(p, z, mid = 0.5) {
  const f = p / 100, want = mid - f, lo = -(1 - f) * (z - 1), hi = f * (z - 1);
  return Math.round(Math.max(lo, Math.min(hi, want)) * 1000) / 10;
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
 * The clip of game `id` on `tile`'s back, hidden behind its icon, with its shot's camera set; resolves the back once
 * the clip plays from where its shot starts, or null (no clip, an error, or LOAD_CAP passed).
 */
export function loadBack(tile, id, { lang, clips = clipsOf() } = {}) {
  const doc = tile.ownerDocument;
  const shot = SHOTS[id] || {};
  const file = shot.video || clipFile(clips[id], lang);
  if (!file) return Promise.resolve(null);
  const back = doc.createElement('div');
  back.className = 'flip-back';
  back.setAttribute('aria-hidden', 'true');
  const video = doc.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
  video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
  // A shot that starts later in its clip: the first frame shown is already there (the seek is waited for below)
  if (shot.t) video.addEventListener('loadedmetadata', () => { video.currentTime = Math.min(shot.t, Math.max(0, video.duration - 1)); }, { once: true });
  video.src = new URL(`../../${file}`, import.meta.url).href;
  // The camera: from point a at zoom z0 to point b at z1 over the time the clip shows (icon-flip.css `.flip-cam`)
  const [z0, z1] = shot.z || [1.3, 1.1], [ax, ay] = shot.a || [50, 50], [bx, by] = shot.b || shot.a || [50, 50];
  const my = typeof shot.c === 'number' ? shot.c : 0.5;
  const [tx0, ty0, tx1, ty1] = shot.c ? [toMiddle(ax, z0), toMiddle(ay, z0, my), toMiddle(bx, z1), toMiddle(by, z1, my)] : [0, 0, 0, 0];
  Object.entries({ '--z0': z0, '--z1': z1, '--ax': `${ax}%`, '--ay': `${ay}%`, '--bx': `${bx}%`, '--by': `${by}%`, '--tx0': `${tx0}%`, '--ty0': `${ty0}%`, '--tx1': `${tx1}%`, '--ty1': `${ty1}%`, '--cam': `${TUNE + SHOW + 600}ms` })
    .forEach(([k, v]) => back.style.setProperty(k, v));
  if (shot.rate) { video.defaultPlaybackRate = shot.rate; video.playbackRate = shot.rate; }
  // A shot that ends on its moment (Fotón's win) plays once and holds its last frame: its loop's start is an empty board
  if (shot.once) video.loop = false;
  const tv = doc.createElement('canvas');
  tv.className = 'flip-snow';
  back.append(video, tv);
  // Under the name, which keeps its place over it
  tile.prepend(back);
  return new Promise(resolve => {
    // Ready, it waits paused at its shot's start: it plays from there when the tile turns (playTurn), so what the
    // shot is about never happens hidden behind the icon while the page waits for its turn
    const done = ok => {
      clearTimeout(t); video.removeEventListener('playing', on); video.removeEventListener('timeupdate', on); video.removeEventListener('error', off);
      if (!ok) { back.remove(); return resolve(null); }
      video.pause();
      try { video.currentTime = shot.t ? Math.min(shot.t, Math.max(0, video.duration - 1)) : 0; } catch (_) { /* it plays from where it is */ }
      resolve(back);
    };
    const on = () => { if (!shot.t || video.currentTime >= Math.min(shot.t, video.duration - 1) - 0.5) done(true); };
    const off = () => done(false);
    const t = setTimeout(() => done(false), LOAD_CAP);
    video.addEventListener('playing', on);
    video.addEventListener('timeupdate', on);
    video.addEventListener('error', off);
    video.play?.()?.catch?.(() => {});
  });
}

/** One turn of a loaded back: over, static that clears, the shot, a flash of static, and back to the icon. */
export async function playTurn(tile, back) {
  const tv = snow(back.querySelector('.flip-snow'));
  // Over: the icon turns edge-on and the screen turns in behind the name, which does not move
  tile.classList.add('flip-out');
  await wait(TURN);
  tile.classList.replace('flip-out', 'flipped');
  back.classList.add('rolling');
  back.querySelector('video')?.play?.()?.catch?.(() => {});
  tile.classList.add('flip-in');
  await wait(TURN);
  tile.classList.remove('flip-in');
  // The static clears and the picture comes into focus
  back.classList.add('tuned');
  await wait(TUNE + SHOW);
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
}

/**
 * Whether the page should stay lean: offline mode (connection.js puts it on `<html data-connection>`), a browser that
 * says it is offline, or a phone saving data. Then no tile turns and no clip is fetched (the owner, 2026-12-12).
 */
export const lean = (doc = globalThis.document, nav = globalThis.navigator) => doc?.documentElement?.dataset.connection === 'offline' || nav?.onLine === false || nav?.connection?.saveData === true;

/** The windows a campaign opens over the home page (splash.js: the splash, a launch sequence). */
export const CAMPAIGN_WINDOWS = '.splash-capa, .launch, .seq';

/**
 * Whether the home page opens a campaign on its own on this visit (the splash's queue: on in the panel, started,
 * not expired, not yet closed on this phone): then no tile turns before it shows, and the turns start once it is
 * closed (the owner, 2026-12-12: «no despliegue antes de que aparezca el splash agendado … después de que desaparece
 * … ahí sí»). The home page opens one campaign per visit, so its closing leaves the queue clear for this visit.
 */
export async function campaignDue({ get = k => { try { return globalThis.localStorage?.getItem(k) ?? null; } catch (_) { return null; } } } = {}) {
  // Where the home page never opens one (the end-to-end scripts, `?test`: home-windows.js), none is waited for
  if (param('test') !== null || globalThis.navigator?.webdriver === true) return false;
  try {
    const { loadActive, queue, seenIds, readProfile, SEEN_KEY } = await import('./splash.js');
    return queue({ active: await loadActive(), seen: seenIds(get(SEEN_KEY)), profile: readProfile(get) }).length > 0;
  } catch (_) { return false; }
}

/**
 * Starts turning tiles over inside `box` (the icon view's rows). Returns `{ stop() }`. Does nothing for a player
 * who asked for less motion.
 */
export function startFlips({ box, lang, win = window, clips = clipsOf() }) {
  const doc = box.ownerDocument;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return { stop() {} };
  // `?flip=<game id>`: only that game turns, again and again, to look at its shot (whatever campaign is due)
  const only = param('flip');
  loadCss(new URL('../css/icon-flip.css', import.meta.url).href);
  const seen = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => (e.intersectionRatio >= 0.99 ? seen.add(e.target) : seen.delete(e.target))), { threshold: [0, 0.99] });
  const watch = () => { io.disconnect(); seen.clear(); box.querySelectorAll('.shelf-tile').forEach(t => io.observe(t)); };
  // The rows are drawn again when a ⭐ is marked: the new tiles are watched
  const mo = new MutationObserver(watch);
  mo.observe(box, { childList: true });
  watch();

  const none = new Set();
  // The first turn at FIRST_AT from the page's start; each later one GAP after the one before
  let notBefore = FIRST_AT;
  let last = null, stopped = false, current = null;

  async function once() {
    let tile = null, back = null;
    for (let tries = 0; tries < 3 && !back && !stopped; tries++) {
      const tiles = [...seen].filter(t => t.isConnected && (SHOTS[t.dataset.id]?.video || clipFile(clips[t.dataset.id], lang)));
      const id = only ? (tiles.some(t => t.dataset.id === only) ? only : null) : pickNext(tiles.map(t => t.dataset.id), { last, none });
      if (!id) return;
      tile = tiles.find(t => t.dataset.id === id);
      last = id;
      back = await loadBack(tile, id, { lang, clips });
      if (!back) none.add(id);
    }
    if (back) await wait(Math.max(0, notBefore - win.performance.now()));
    if (!back || stopped || !seen.has(tile)) { back?.remove(); return; }
    current = { tile, back };
    await playTurn(tile, back);
    current = null;
  }

  (async () => {
    // A campaign the home page opens on its own this visit: nothing turns until it has shown and closed; then the
    // first turn comes GAP after it closed. If it never opens (another window went first), the turns start when the page is clear
    const open = () => !!doc.querySelector(CAMPAIGN_WINDOWS);
    if (!only && await campaignDue()) {
      for (let t = 0; t < 100 && !open() && !stopped; t++) await wait(100);
      while (open() && !stopped) await wait(250);
      notBefore = win.performance.now() + GAP;
    }
    // The clip loads while the page settles, so the tile turns at FIRST_AT, not after its clip arrives
    await wait(Math.max(0, notBefore - 1200 - win.performance.now()));
    while (!stopped) {
      // Nothing while the page is hidden or a sheet is open over it
      if (doc.hidden || lean(doc) || doc.getElementById('game-sheet-layer') || doc.querySelector(CAMPAIGN_WINDOWS)) { await wait(1000); continue; }
      try { await once(); } catch (_) { /* the next one tries again */ }
      notBefore = win.performance.now() + GAP;
      await wait(Math.max(0, GAP - 1200));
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
