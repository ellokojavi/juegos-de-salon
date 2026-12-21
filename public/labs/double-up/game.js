/**
 * Double Up: state machine and drawing (C-2), the only file that touches the DOM. The rules are in
 * engine.js, the texts in rules.js. Inspired by 2048, by Gabriele Cirulli (the cover says so, with its link).
 * Screens: intro → play → result. Played alone, every game deals a new board (the owner, 2026-12-18); only a seed
 * from Uno al día (`?today`, the day's board) or La Copa (`?seed=`, the cup's) gives everyone the same board.
 * The game is saved after every swipe to resume it (C-6). Lab only (D-395).
 */
import { $, $$, el, vibrate, confetti } from '../../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON, SITIO } from '../../assets/js/i18n.js';
import { SFX, soundToggle, initSound } from '../../assets/js/sound.js';
import { createSessionStore } from '../../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../../assets/js/transport/stats.js';
import { salidasFin } from '../../assets/js/fin.js';
import { coverWithDialogs } from '../../assets/js/cover-dialogs.js';
import { bloqueTabla, avisoPartida } from '../../assets/js/ranking.js';
import { botonResultadoSolo, taglineLine } from '../../assets/js/compartir.js';
import { ponerBuzon } from '../../assets/js/buzon.js';
import { createConfirm } from '../../assets/js/confirm-tap.js';
import { backGuard } from '../../assets/js/back-guard.js';
import { fechaLocal } from '../../assets/js/uno-al-dia.js';
import { param } from '../../assets/js/parametros.js';
import { mmss } from '../../assets/js/time-format.js';
import { GAME_ID, ORIGINAL, LOCALES } from './rules.js';
import * as E from './engine.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../../assets/js/manifests/labs/double-up.js';

// Doblete was «Dobles» (id doubles) for its first hours in the lab: what a tester kept under the old id comes along (C-20)
try {
  for (const [from, to] of [['juegos-de-salon:doubles:record-solo', 'juegos-de-salon:double-up:record-solo'],
    ['juegos-de-salon:doubles:session', 'juegos-de-salon:double-up:session']]) {
    const v = localStorage.getItem(from);
    if (v !== null && localStorage.getItem(to) === null) localStorage.setItem(to, v);
    localStorage.removeItem(from);
  }
} catch (_) { /* no storage: nothing to carry */ }

// Counts the visit on load, even if nobody plays (D-208)
trackVisit();

const store = createSessionStore(GAME_ID);
const RECORD_KEY = `juegos-de-salon:${GAME_ID}:record-solo`;
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const T = L.ui;
const C = COMMON[lang] || COMMON.es;
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
const QUIET = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLIDE_MS = QUIET ? 0 : 110;
// Two ways to play (the owner, 2026-12-20): «Doblete en 60», sixty moves on the day's board, the same for everyone
// (or on La Copa's `?seed=` / a shared link's), its own ranking; and «Partida libre», a new board to the end.
// Uno al día's `?today` is the day's 60. The day's 60 is played once: it counts as played when it starts.
const SEED_URL = (param('seed') || '').trim();
const DAY = fechaLocal();
const SIXTY_SEED = SEED_URL || `day:${DAY}`;
const VARIANT_60 = '60';   // its ranking table: double-up_60 (tablaId, D-331)

/** The game in play: its mode ('sixty' or 'free'; 'shared' was a resumed game from before the 60), the engine's state,
 *  the time played before. */
const P = { mode: 'free', state: null, ms: 0, since: 0, ended: false, record: 0, newBest: false, bestTile: 0, beaten: false };
// The time played counts only while playing: not while the phone is in a pocket (the page hidden), and a pause
// between two moves counts 30 s at most (a game left open overnight said «en 2:14:07», and that time went to the ranking)
const IDLE = 30000;
const elapsed = () => P.ms + (P.since ? Math.min(Date.now() - P.since, IDLE) : 0);
const tickClock = () => { if (P.since) { P.ms = elapsed(); P.since = Date.now(); } };
document.addEventListener('visibilitychange', () => {
  if (!P.state || P.ended || !$('#screen-play').classList.contains('active')) return;
  if (document.visibilityState === 'hidden') { P.ms = elapsed(); P.since = 0; save(); } else P.since = Date.now();
});
const save = () => store.save({ mode: P.mode, state: P.state, ms: elapsed(), done: P.ended || E.isOver(P.state), undo: P.undo });

/* Undo, rationed (the owner approved, 2026-12-20): in «Partida libre» only (the 60 stays comparable), two per game and one
 * more the first time the game makes each tile from 128 up. It brings back the state before the last swipe, luck and all,
 * so the same swipe draws the same new tile: an undo cannot reroll the board. */
const UNDO_START = 2, UNDO_KEEP = 4;   // charges at the start; how many swipes back are kept
const freshUndo = () => ({ left: UNDO_START, top: 0, back: [] });

// The phone's best: the score and, since 2026-12-20, the highest tile ever made (for «¡Tu primera ficha de 256!»)
function readSaved() { try { return JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}; } catch (_) { return {}; } }
// Each way to play keeps its own best: `score` for the free game, `best60` for the 60
function readRecord(mode = P.mode) { return +(mode === 'sixty' ? readSaved().best60 : readSaved().score) || 0; }
/** Today's 60 on this phone: { d, s? } once started today (s once finished), else null. A cup's seed is not the day's. */
function today60() { const d = readSaved().day60; return !SEED_URL && d && d.d === DAY ? d : null; }
function readBestTile() { return +readSaved().tile || 0; }
function writeSaved(change) { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...readSaved(), ...change, at: Date.now() })); } catch (_) { /* no storage */ } }
function writeRecord(score, mode = P.mode) { writeSaved(mode === 'sixty' ? { best60: score } : { score }); }

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const rankingTitle = (mode = 'sixty') => (C.rk?.titleOf || '{game}').replace('{game}', mode === 'sixty' ? T.title60 : T.title);
const tableOf = mode => (mode === 'sixty' ? `${GAME_ID}_${VARIANT_60}` : GAME_ID);

/* ---------------- Intro ---------------- */
function renderCredit() {
  const [before, after] = T.credit.split('{game}');
  $('#credit').replaceChildren(before,
    el('a', { href: ORIGINAL.url, target: '_blank', rel: 'noopener', id: 'link-original' }, ORIGINAL.name),
    after.replace('{author}', ORIGINAL.author));
}

function renderResumeSlot() {
  const slot = $('#resume-slot');
  slot.innerHTML = '';
  const saved = store.load();
  if (!saved || saved.done || !saved.state) return;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); resume(saved); } }, T.resume),
      el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete),
    ),
  ));
}

/** A start button that asks first over a game left halfway (two taps, U-15): one tap used to wipe a 20-minute game. */
function guardedStart(btn, mode, label) {
  const confirm = createConfirm({ onLapse: () => { btn.lastChild.textContent = label; } });
  btn.onclick = () => {
    const saved = store.load();
    if (saved && !saved.done && saved.state && !confirm.is()) { confirm.arm(); SFX.tap(); vibrate(15); btn.lastChild.textContent = T.startOver; return; }
    confirm.disarm(); btn.lastChild.textContent = label;
    SFX.tap(); start(mode);
  };
}

/** The cover's start (C-22): the line that says the board is everyone's, the yellow «Jugar hoy» (the day's 60; a cup's
 *  seed says «Empezar»), and «♾ Partida libre» quiet under it. Once today's 60 is played the line says how it went
 *  and the yellow button is the free game. */
function renderStart() {
  const day = today60();
  const sixty = !day;
  const icon = () => el('img', { class: 'du-icon', src: 'icon.svg', alt: '' });
  const yellow = sixty ? (SEED_URL ? T.start : T.startToday) : T.modeFree;
  $('#btn-start').replaceChildren(icon(), el('span', {}, yellow));
  $('#btn-start').dataset.mode = sixty ? 'sixty' : 'free';
  guardedStart($('#btn-start'), sixty ? 'sixty' : 'free', yellow);
  $('#btn-free').hidden = !sixty;
  $('#btn-free').replaceChildren(el('span', {}, T.modeFree));
  guardedStart($('#btn-free'), 'free', T.modeFree);
  $('#shared-line').hidden = false;
  $('#shared-line').textContent = !sixty ? (day.s != null ? fmt(T.sixtyDone, { score: day.s }) : T.sixtyOpen) : SEED_URL ? T.sharedSeed : T.sixtyNote;
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
}

/* ---------------- Play ---------------- */
const seedFor = mode => (mode === 'sixty' ? SIXTY_SEED : Math.random().toString(36).slice(2, 10));

function start(mode) {
  // The day's 60 is played once: a second start of it (the back gesture, a stale cover) plays a free game instead
  if (mode === 'sixty' && today60()) mode = 'free';
  P.mode = mode;
  P.state = E.newGame(seedFor(mode), mode === 'sixty' ? E.SIXTY : 0);
  if (mode === 'sixty' && !SEED_URL) writeSaved({ day60: { d: DAY } });
  P.ms = 0; P.since = Date.now(); P.ended = false; P.newBest = false; P.beaten = false;
  P.undo = mode === 'sixty' ? null : freshUndo(); P.undone = 0;
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
  save();
  renderPlay(true);
}

function resume(saved) {
  P.mode = saved.mode || 'free';
  P.state = saved.state;
  P.ms = saved.ms || 0; P.since = Date.now(); P.ended = false; P.newBest = false;
  P.beaten = false;   // set again by the first drawScores if this game is already past the record
  P.undo = P.state.limit > 0 ? null : saved.undo || freshUndo(); P.undone = 0;
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 });
  renderPlay(true);
}

// The tiles on screen by id, and what is left to draw of the last swipe (a fast swipe finishes it first)
const tiles = new Map();
let pending = null;
const flush = () => { if (pending) { clearTimeout(pending.timer); const f = pending.run; pending = null; f(); } };

function tileEl(t, at, cls = '') {
  // Every value up to 131072 (the 4×4 board's ceiling) has its own colour; 'big' is only a guard
  const node = el('div', { class: `tile ${cls}`.trim(), 'data-v': t.v > 131072 ? 'big' : String(t.v), 'data-d': String(String(t.v).length) }, String(t.v));
  place(node, at);
  return node;
}
function place(node, at) {
  node.style.setProperty('--r', Math.floor(at / E.SIZE));
  node.style.setProperty('--c', at % E.SIZE);
}

/** Draws the whole board from the state, with no animation (the start, a resume, a flush). */
function drawAll() {
  const layer = $('#tiles');
  tiles.clear();
  layer.replaceChildren(...P.state.cells.flatMap((t, i) => {
    if (!t) return [];
    const n = tileEl(t, i);
    tiles.set(t.id, n);
    return [n];
  }));
}

/** The points, and the record chased: «faltan N» under it while the game is behind; once it falls, the box turns gold. */
function drawScores() {
  const s = P.state.score;
  $('#score').textContent = String(s);
  // In the 60 the second box counts the moves left (pink from the last ten); the record chase is the free game's
  if (P.state.limit > 0) {
    const left = E.movesLeft(P.state);
    $('#best-label').textContent = T.movesLeft;
    $('#best').textContent = String(left);
    $('#best-box').classList.toggle('low', left <= 10);
    $('#best-box').classList.remove('beaten');
    $('#chase').hidden = true;
    drawLadder();
    return;
  }
  $('#best-box').classList.remove('low');
  $('#best').textContent = String(Math.max(P.record, s));
  const behind = P.record > 0 && s < P.record;
  $('#chase').hidden = !behind;
  if (behind) $('#chase').textContent = fmt(T.toGo, { n: P.record - s });
  const beaten = P.record > 0 && s > P.record;
  $('#best-box').classList.toggle('beaten', beaten);
  $('#best-label').textContent = beaten ? T.beaten : T.best;
  if (beaten && !P.beaten) {
    P.beaten = true;
    if (!QUIET) replay($('#best-box'), 'flash');
    SFX.win(); vibrate([30, 30, 60]);
  }
  drawLadder();
}

/** The ladder: a square per value from 2 up, lit to the highest tile of this game, the next one outlined. */
const LADDER = 11;
function drawLadder() {
  const top = Math.max(2, E.maxTile(P.state)), next = top * 2;
  // 2 … 2048 until 2048 falls; then the last eleven values up to the next one
  const last = Math.max(E.GOAL, next), first = last / 2 ** (LADDER - 1);
  const cells = [];
  for (let v = first; v <= last; v *= 2) cells.push(el('i', { class: v <= top ? 'lit' : v === next ? 'next' : '', 'data-v': String(v) }));
  $('#ladder').replaceChildren(...cells, el('b', {}, `→ ${next}`));
  $('#ladder').setAttribute('aria-label', fmt(T.ladder, { top, next }));
}

function renderPlay(fresh = false) {
  if (E.isOver(P.state)) return finish(E.endedBy(P.state));
  P.record = readRecord();
  P.bestTile = readBestTile();
  P.beaten = P.record > 0 && P.state.score > P.record;
  if (fresh) {
    // The play board's own cells: the cover's stage has a `.board-cells` too, first in the page (#2400 drew there)
    $('#board .board-cells').replaceChildren(...Array.from({ length: E.SIZE * E.SIZE }, () => el('span')));
    const giveUp = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-give-up' }, T.giveUp);
    const confirm = createConfirm({ onLapse: () => { giveUp.textContent = T.giveUp; } });
    giveUp.addEventListener('click', () => {
      if (!confirm.is()) { confirm.arm(); SFX.tap(); vibrate(15); giveUp.textContent = T.giveUpSure; return; }
      confirm.disarm(); giveUp.textContent = T.giveUp;
      finish('ended');
    });
    // ↩️ Deshacer beside it, in the free game only
    const undo = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-undo', onClick: () => { SFX.tap(); undoLast(); } });
    $('#play-actions').replaceChildren(...(P.mode === 'sixty' || P.state.limit > 0 ? [giveUp] : [undo, giveUp]));
    // A back swipe mid-game can also start over (D-628)
    try { backGuard().restartWith(() => start(P.mode)); } catch (_) { /* the guard is optional here */ }
  }
  drawAll();
  drawScores();
  drawUndo();
  // The hint until the first move of each game, in the words of this device: a finger, or the keys
  $('.swipe-hint').textContent = matchMedia('(pointer: coarse)').matches ? T.swipeHint : T.keysHint;
  $('.swipe-hint').classList.toggle('gone', P.state.moves > 0);
  // A first game on this phone: the finger shows the swipe until the first move
  $('#ghost').hidden = P.state.moves > 0 || !!readSaved().taught;
  danger(false);
  showScreen('screen-play');
}

/* ---------------- What a merge throws off (the owner, 2026-12-18: «compelling animations when blocks fuse») ----------------
 * The new tile lands with a squash and a flash; a ring and sparks in its own colour burst from it, more and farther the
 * bigger it is; «+N» rises from it and the score box bumps. From 128 the board thumps, from 512 it shakes, and 2048
 * throws everything. Three merges or more in one swipe say «Combo ×N». Under reduced motion, none of it. */
const power = v => Math.log2(v);   // 2 → 1 … 2048 → 11

function fuseFx(m, tile) {
  if (QUIET) return;
  const p = power(m.v);
  const col = getComputedStyle(tile).backgroundColor;
  const cell = el('div', { class: 'fx-cell' });
  place(cell, m.at);
  cell.style.setProperty('--col', col);
  cell.style.setProperty('--ring', `${Math.min(1.25 + p * 0.07, 1.8)}`);   // never as far as the points box
  cell.append(el('span', { class: 'ring' }));
  if (p >= 6) cell.append(el('span', { class: 'ring ring--late' }));
  const n = Math.min(5 + p * 2, 28);
  for (let k = 0; k < n; k++) {
    const spark = el('span', { class: k % 3 ? 'spark' : 'spark spark--star' });
    spark.style.setProperty('--a', `${(360 / n) * k + Math.random() * 24}deg`);
    spark.style.setProperty('--d', `${40 + p * 9 + Math.random() * 30}%`);
    spark.style.setProperty('--z', `${0.6 + Math.random() * 0.7}`);
    spark.style.setProperty('--t', `${380 + p * 25 + Math.random() * 160}ms`);
    cell.append(spark);
  }
  cell.append(el('span', { class: 'plus' }, `+${m.v}`));
  $('#fx').append(cell);
  setTimeout(() => cell.remove(), 1100);
}

function replay(node, cls) {
  node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls);
}
/** The combo and the 2048 plaque share #combo and one keyframe: with the other's class left on, the browser saw the
 *  same animation name and never restarted it, so the plaque stayed invisible after any combo (and combos after it). */
function announce(cls) {
  const c = $('#combo');
  c.classList.remove('show', 'show-long'); void c.offsetWidth; c.classList.add(cls);
}

function swipeFx(r) {
  if (!r.merges.length) return;
  if (QUIET) { const v = Math.max(...r.merges.map(m => m.v)); if (v > P.bestTile) { P.bestTile = v; writeSaved({ tile: v }); } return; }
  const top = Math.max(...r.merges.map(m => m.v));
  replay($('#score'), 'bump');
  if (top >= GOAL_FX) replay($('#board'), 'quake-big');
  else if (top >= 512) replay($('#board'), 'quake');
  else if (top >= 128) replay($('#board'), 'thump');
  // The first merge a phone ever sees says what happened, once
  if (!readSaved().taught) {
    writeSaved({ taught: 1 });
    $('#combo').textContent = T.firstMerge;
    announce('show');
    return;
  }
  // A tile never made on this phone before (from 128, under 2048, which has its plaque): its own line, before a combo
  const first = Math.max(...r.merges.map(m => m.v));
  if (first > P.bestTile && first >= 128) {
    P.bestTile = first; writeSaved({ tile: first });
    if (first < GOAL_FX) {
      $('#combo').textContent = fmt(T.firstTile, { n: first });
      announce('show');
      vibrate([20, 30, 40]);
      return;
    }
  }
  // Two merges of the same value in one swipe: «¡Dos de un tiro!», three «¡Tres…», four «¡Cuatro…» (they take the
  // combo's place; a 2048 keeps its plaque). Not «¡Doblete!»: in the game that word means doubling a tile (the owner)
  const same = Math.max(...Object.values(r.merges.reduce((n, m) => ({ ...n, [m.v]: (n[m.v] || 0) + 1 }), {})));
  if (same >= 2 && !r.merges.some(m => m.v === GOAL_FX)) {
    $('#combo').textContent = T.calls[Math.min(same, 4) - 2];
    announce('show');
    vibrate([15, 25, 15]);
    return;
  }
  if (r.merges.length >= 3 && !r.merges.some(m => m.v === GOAL_FX)) {
    $('#combo').textContent = fmt(T.combo, { n: r.merges.length });
    announce('show');
  }
}
const GOAL_FX = 2048;

/** A swipe: the tiles slide, the merged ones pop, a new one appears; the state is saved. */
function swipe(dir) {
  if (!P.state || P.ended || $('#screen-play').classList.contains('active') === false) return false;
  flush();
  const r = E.move(P.state, dir);
  if (!r.moved) { vibrate(8); nudge(dir); return false; }
  $('.swipe-hint').classList.add('gone');
  $('#ghost').hidden = true;
  const reachedBefore = P.state.reached;
  tickClock();
  if (P.undo) {
    P.undo.back = [...P.undo.back, P.state].slice(-UNDO_KEEP);
    // A tile from 128 up this game never made before earns one more undo
    const made = Math.max(0, ...r.merges.map(m => m.v));
    if (made >= 128 && made > P.undo.top) { P.undo.top = made; P.undo.left += 1; if (!QUIET) replay($('#btn-undo') || document.body, 'flash'); }
  }
  P.state = r.state;
  save();
  drawUndo();
  // 1. Every tile that moves slides to its cell; the two of a merge slide to where they meet
  for (const s of r.slides) { const n = tiles.get(s.id); if (n) place(n, s.to); }
  for (const m of r.merges) for (const id of m.from) { const n = tiles.get(id); if (n) { place(n, m.at); n.classList.add('under'); } }
  // Each merge plays its tile's note (a combo, an arpeggio up); the explosion is kept for a 512 or more (C-4)
  if (r.merges.length) {
    r.merges.map(m => m.v).sort((x, y) => x - y).forEach((v, i) => SFX.note(Math.log2(v) - 1, i * 0.07));
    if (r.merges.some(m => m.v >= 512)) SFX.hit();
    vibrate(r.merges.some(m => m.v >= 128) ? [20, 20, 30] : 12);
  } else SFX.tap();
  // 2. Once they arrive: the pair becomes its sum, and the new tile appears
  pending = {
    run: () => {
      const layer = $('#tiles');
      for (const m of r.merges) {
        for (const id of m.from) { tiles.get(id)?.remove(); tiles.delete(id); }
        const n = tileEl({ v: m.v }, m.at, QUIET ? '' : 'fuse');
        tiles.set(m.id, n); layer.append(n);
        fuseFx(m, n);
      }
      swipeFx(r);
      if (r.spawned) { const n = tileEl(r.spawned, r.spawned.at, QUIET ? '' : 'appear'); tiles.set(r.spawned.id, n); layer.append(n); }
      drawScores();
      // 2048 for the first time: the celebration over the board, which does not move (the game goes on)
      if (P.state.reached && !reachedBefore) {
        SFX.win(); vibrate([40, 30, 40, 30, 120]); confetti({ count: 60, duration: 1800 });   // light: the plaque stays readable
        $('#combo').replaceChildren(el('b', {}, T.reached), el('small', {}, T.reachedMore)); announce('show-long');
      }
      // The last move: the board stays in sight, dimmed under «Sin jugadas», before the result (the eye sees what beat it)
      if (E.isOver(P.state)) {
        danger(false);
        $('#board').classList.add('stuck');
        const how = E.endedBy(P.state);
        $('#combo').replaceChildren(el('b', {}, T.over[how].replace(/\.$/, '')));
        announce('show-long');
        // Undo is still there while it holds: the last move is the one most worth taking back
        P.endTimer = setTimeout(() => finish(how), QUIET ? 300 : 1500);
      } else danger(isTight(P.state));
    },
  };
  pending.timer = setTimeout(flush, SLIDE_MS);
  drawScores();
  return true;
}

/** A tight board: two empty cells or fewer and at most two ways left to move. The edge pulses, and the heartbeat
 *  plays once each time the board gets there. */
const isTight = s => s.cells.filter(t => !t).length <= 2 && E.DIRS.filter(d => E.move(s, d).moved).length <= 2;
function danger(on) {
  const b = $('#board'), was = b.classList.contains('danger');
  b.classList.toggle('danger', on);
  if (on && !was) { SFX.heartbeat(); vibrate([15, 80, 15]); }
}

/** A swipe that moved nothing leans the board that way and back. */
const NUDGE = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function nudge(dir) {
  if (QUIET) return;
  const b = $('#board'), [x, y] = NUDGE[dir];
  b.style.setProperty('--nx', `${x * 5}px`); b.style.setProperty('--ny', `${y * 5}px`);
  replay(b, 'nudge');
}

/** How a finger's path reads (exported for the tests through the hook): a direction once it has travelled far enough
 *  along one axis, null while it is short or too near the diagonal (a slanted swipe used to pick the axis 1 px longer,
 *  and a wrong move here cannot be taken back). */
const TRAVEL = 22, SLANT = 1.4;   // px, and how much longer the main axis must be (about 10° off the diagonal)
function readSwipe(dx, dy, lifted = false) {
  const ax = Math.abs(dx), ay = Math.abs(dy), big = Math.max(ax, ay), small = Math.min(ax, ay);
  if (big < TRAVEL) return null;
  if (big < small * SLANT) return lifted && big >= TRAVEL * 3 && big > small * 1.15 ? (ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')) : null;
  return ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

/** The undo button: how many are left; off with none left or nothing to go back to. */
function drawUndo() {
  const b = $('#btn-undo');
  if (!b || !P.undo) return;
  b.textContent = fmt(T.undo, { n: P.undo.left });
  b.disabled = !P.undo.left || !P.undo.back.length;
}

/** Back one swipe: the board, the score and the luck as they were (the clock goes on). */
function undoLast() {
  if (!P.undo || !P.undo.left || !P.undo.back.length || P.ended) return false;
  flush();
  // Taken back during the last move's hold: the ending is called off
  if (P.endTimer) { clearTimeout(P.endTimer); P.endTimer = 0; $('#board').classList.remove('stuck'); $('#combo').classList.remove('show', 'show-long'); }
  P.state = P.undo.back[P.undo.back.length - 1];
  P.undo.back = P.undo.back.slice(0, -1);
  P.undo.left -= 1; P.undone += 1;
  save();
  drawAll(); drawScores(); drawUndo(); danger(isTight(P.state));
  return true;
}

/** Swipes anywhere on the play screen (not on its buttons), read while the finger travels, and the arrow keys. */
function bindInput() {
  const area = $('#screen-play');
  let from = null;
  area.addEventListener('pointerdown', e => {
    if (e.target.closest('button, a')) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false };
  });
  // The move happens as soon as the path is clear, without waiting for the finger to lift
  area.addEventListener('pointermove', e => {
    if (!from || from.done || e.pointerId !== from.id) return;
    const dir = readSwipe(e.clientX - from.x, e.clientY - from.y);
    if (dir) { from.done = true; swipe(dir); }
  });
  const end = e => {
    if (!from || e.pointerId !== from.id) return;
    const f = from; from = null;
    if (f.done) return;
    const dir = readSwipe(e.clientX - f.x, e.clientY - f.y, true);
    if (dir) swipe(dir);
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', () => { from = null; });
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
  addEventListener('keydown', e => {
    const dir = KEYS[e.key];
    if (!dir || !$('#screen-play').classList.contains('active')) return;
    e.preventDefault();
    swipe(dir);
  });
}

/* ---------------- Result (C-19, C-22) ---------------- */
function finish(how) {
  if (P.ended) return;
  flush();
  P.ended = true;
  P.endTimer = 0;
  $('#board').classList.remove('stuck', 'danger');
  const ms = elapsed();
  P.ms = ms; P.since = 0;
  const s = P.state;
  P.record = readRecord();
  P.bestBefore = P.record;
  P.newBest = s.score > P.record;
  if (P.newBest) writeRecord(s.score);
  if (P.mode === 'sixty' && !SEED_URL) writeSaved({ day60: { d: DAY, s: s.score } });
  if (E.maxTile(s) > readBestTile()) writeSaved({ tile: E.maxTile(s) });
  save();
  trackFinish({ detalle: `${P.mode} · ${s.score} · ${E.maxTile(s)} · ${s.moves} · ${how} · ${mmss(ms)}${P.undone ? ` · ↩️${P.undone}` : ''}` });
  renderResult(how, ms);
}

/** The final board, small, in the tiles' colours: the result shows the board that beat you. */
function miniBoard(s) {
  return el('div', { class: 'mini-board', id: 'final-board', role: 'img', 'aria-label': fmt(T.verdict, { n: E.maxTile(s) }) },
    ...s.cells.map(t => el('span', t ? { class: 'tile-mini', 'data-v': t.v > 131072 ? 'big' : String(t.v), 'data-d': String(String(t.v).length) } : {}, t ? String(t.v) : '')));
}

function renderResult(how, ms) {
  const s = P.state;
  const sixty = P.mode === 'sixty', shared = sixty || P.mode === 'shared';
  // The day's 60 links to the day's board (?today); a cup's or an old shared board, to its seed; a free game, to the game
  const url = `${SITIO}labs/double-up/${sixty && !SEED_URL ? '?today' : shared ? `?seed=${encodeURIComponent(P.state.seed)}` : ''}`;
  // How far from the record, when it was close enough to want another go (half of it or more)
  const gap = P.bestBefore - s.score;
  const boast = E.maxTile(s) >= 16;
  const near = !P.newBest && P.bestBefore > 0 && gap > 0 && s.score * 2 >= P.bestBefore;
  $('#screen-result').replaceChildren(...[
    // The hero (C-22): the final board in the icon's place (the one thing only this game has), the verdict by the tile
    // reached, the score, and in one line how it ended, the moves and the time; then the record, or how near it was
    el('div', { class: 'result-hero' },
      miniBoard(s),
      // Below a 16 there is nothing to boast of: the title says how it ended, and the line does not say it again (U-8)
      el('div', { class: 'display display--md', id: 'result-title' }, boast ? fmt(T.verdict, { n: E.maxTile(s) }) : T.over[how].replace(/\.$/, '')),
      el('div', { class: 'score-big', id: 'result-score' }, String(s.score)),
      // «60 jugadas.» is what the moves line says already: the 60's ending is not said twice (U-8)
      el('p', { class: 'muted', style: 'margin:0' }, boast && how !== 'limit' ? `${T.over[how]} ` : '', fmt(T.movesTime[s.moves === 1 ? 0 : 1], { n: s.moves, t: mmss(ms) })),
      P.newBest ? el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest)
        : near ? el('p', { class: 'near', id: 'near-best' }, fmt(T.short, { n: gap })) : null),
    // Every game counts in the ranking: the offer to save it, or how it went, above the actions (C-22)
    avisoPartida({ juego: GAME_ID, ...(sixty ? { variante: VARIANT_60 } : {}), s: s.score, ms, alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      // After the day's 60 (played once), the next game is a free one, and the button says so
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); start('free'); } }, sixty ? T.modeFree : T.again),
      botonResultadoSolo({
        bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title,
        puntaje: String(s.score), tiempo: mmss(ms), tarjeta: E.card(s), url, alTocar: () => SFX.tap(),
      })),
    salidasFin('lab', { lang, raiz: '../../' }),
    // The game's ranking after the exits (C-22)
    bloqueTabla({ tabla: tableOf(sixty ? 'sixty' : 'free'), titulo: rankingTitle(sixty ? 'sixty' : 'free'), entrar: false, alTocar: () => SFX.tap() }),
  ].filter(Boolean));
  // Feedback last (C-22): avisoPartida puts it at the end of the result
  // A good end celebrates; an ordinary one closes softly (the error buzz said «you lost» after every game)
  if (s.reached || P.newBest) { SFX.win(); confetti(); } else SFX.reveal();
  showScreen('screen-result');
}

/* ---------------- The cover's stage (C-22) ----------------
 * A small board plays itself with the game's own engine and tiles (tileEl, place): a swipe every 0.9 s, merges
 * landing with the same squash; from a 128 it starts again. Only while the cover shows and the page is visible;
 * under reduced motion a still board. Silent and never tapped (aria-hidden, no pointer events). */
const DEMO_ORDER = ['left', 'down', 'right', 'down', 'left', 'up'];
function playDemo() {
  const layer = $('#demo-tiles');
  if (!layer) return;
  $('.du-demo .board-cells').replaceChildren(...Array.from({ length: E.SIZE * E.SIZE }, () => el('span')));
  const map = new Map();
  let s, k = 0;
  const mk = (t, at, cls = '') => { const n = tileEl(t, at, cls); map.set(t.id, n); return n; };
  const draw = () => { map.clear(); layer.replaceChildren(...s.cells.flatMap((t, i) => (t ? [mk(t, i)] : []))); };
  const next = st => { for (let i = 0; i < 4; i++) { const r = E.move(st, DEMO_ORDER[k++ % DEMO_ORDER.length]); if (r.moved) return r; } return null; };
  const reset = () => { s = E.newGame('demo'); k = 0; for (let i = 0; i < 10; i++) { const r = next(s); if (r) s = r.state; } draw(); };
  reset();
  if (QUIET) return;
  setInterval(() => {
    if (document.hidden || !$('#screen-intro').classList.contains('active')) return;
    const r = next(s);
    if (!r || r.state.over || E.maxTile(r.state) >= 128) { reset(); return; }
    for (const sl of r.slides) { const n = map.get(sl.id); if (n) place(n, sl.to); }
    for (const m of r.merges) for (const id of m.from) { const n = map.get(id); if (n) { place(n, m.at); n.classList.add('under'); } }
    s = r.state;
    setTimeout(() => {
      for (const m of r.merges) { for (const id of m.from) { map.get(id)?.remove(); map.delete(id); } layer.append(mk({ id: m.id, v: m.v }, m.at, 'fuse')); }
      if (r.spawned) layer.append(mk(r.spawned, r.spawned.at, 'appear'));
    }, 240);
  }, 900);
}

/* ---------------- Start ---------------- */
function init() {
  document.documentElement.lang = lang;
  document.title = T.docTitle;
  applyStatic(T);
  renderCredit();
  $('#lang-slot').append(coverLangToggle());
  $('#sound-slot').append(soundToggle());
  initSound();
  renderStart();
  playDemo();
  // The cover's ranking, with its sign-in under it (C-22): every game's score
  // The 60's ranking: the scores everyone made on the same boards in the same sixty moves
  $('#rk-slot').append(bloqueTabla({ tabla: tableOf('sixty'), titulo: rankingTitle('sixty'), alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  bindInput();
  renderResumeSlot();
}

// The hook for the end-to-end tests (C-14): the state, a swipe, and the end of the game
// `set` lays out a given board (the scripts shoot a merge of 1024s without playing to it)
window.__doubleUp = { state: () => P.state, mode: () => P.mode, undo: () => P.undo, undoLast, swipe, finish, start, readSwipe, set: s => { flush(); P.state = s; P.undo = s.limit > 0 ? null : freshUndo(); if (P.endTimer) { clearTimeout(P.endTimer); P.endTimer = 0; } $('#board').classList.remove('stuck'); P.record = readRecord(); P.bestTile = readBestTile(); P.beaten = P.record > 0 && s.score > P.record; save(); drawAll(); drawScores(); drawUndo(); danger(isTight(s)); } };
init();
