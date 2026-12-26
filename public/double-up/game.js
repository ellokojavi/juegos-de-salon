/**
 * Double Up: state machine and drawing (C-2), the only file that touches the DOM. The rules are in
 * engine.js, the texts in rules.js. Inspired by 2048, by Gabriele Cirulli (the cover says so, with its link).
 * Screens: intro → play → result. One way to play (the owner, 2026-12-22): sixty moves, and more at each checkpoint.
 * The first game of the day is on the day's board, the same for everyone; the next ones deal a new board each.
 * The game is saved after every swipe to resume it (C-6). Launched by flags/double-up (D-517's way); `?cup=<seed>` is the
 * page La Copa, Uno al día and Duels frame (cup/games/double-up/): the board alone, played once, told to the cup.
 */
import { $, $$, el, vibrate, confetti } from '../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON, SITIO } from '../assets/js/i18n.js';
import { SFX, soundToggle, initSound } from '../assets/js/sound.js';
import { createSessionStore } from '../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../assets/js/transport/stats.js';
import { salidasFin } from '../assets/js/fin.js';
import { coverWithDialogs } from '../assets/js/cover-dialogs.js';
import { bloqueTabla, avisoPartida } from '../assets/js/ranking.js';
import { leerYo } from '../assets/js/jugador.js';
import { botonResultadoSolo, taglineLine } from '../assets/js/compartir.js';
import { ponerBuzon } from '../assets/js/buzon.js';
import { createConfirm } from '../assets/js/confirm-tap.js';
import { backGuard } from '../assets/js/back-guard.js';
import { fechaLocal } from '../assets/js/uno-al-dia.js';
import { param } from '../assets/js/parametros.js';
import { flag } from '../assets/js/flags.js';
import { pageTitle } from '../assets/js/page-titles.js';
import { mmss } from '../assets/js/time-format.js';
import { GAME_ID, ORIGINAL, LOCALES } from './rules.js';
import * as E from './engine.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../assets/js/manifests/double-up.js';

// Doblete was «Dobles» (id doubles) for its first hours in the lab: what a tester kept under the old id comes along (C-20)
try {
  for (const [from, to] of [['juegos-de-salon:doubles:record-solo', 'juegos-de-salon:double-up:record-solo'],
    ['juegos-de-salon:doubles:session', 'juegos-de-salon:double-up:session']]) {
    const v = localStorage.getItem(from);
    if (v !== null && localStorage.getItem(to) === null) localStorage.setItem(to, v);
    localStorage.removeItem(from);
  }
} catch (_) { /* no storage: nothing to carry */ }

/** Framed by La Copa, Uno al día or a duel: the board's seed, the same for everyone in it, or null on the game's own page. */
const CUP = (c => (/^\d{1,10}$/.test(c || '') ? c : null))(new URLSearchParams(location.search).get('cup'));
// Out of the lab, launched by its flag (lab: #seccion-double-up): until it is on for this visitor the page sends them home (inside a cup it always
// opens: they chose it for everyone alike)
if (!CUP) flag('double-up').then(on => { if (!on) location.replace(new URL('../', import.meta.url).href); }).catch(() => {});

// Counts the visit on load, even if nobody plays (D-208)
trackVisit();

// Kept two days: the day's board is played once, so a game left halfway in the morning is still there at night
const store = createSessionStore(GAME_ID, { ttl: 48 * 60 * 60 * 1000 });
const RECORD_KEY = `juegos-de-salon:${GAME_ID}:record-solo`;
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const T = L.ui;
const C = COMMON[lang] || COMMON.es;
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
const QUIET = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLIDE_MS = QUIET ? 0 : 110;
// One set of rules, three boards: 'day', the day's, the same for everyone, played once and ranked; 'seed', a shared
// link's `?seed=`, ranked; 'other', a new board each time, for the
// phone's own record only: its luck is nobody else's, so it does not rank
const SEED_URL = (param('seed') || '').trim();
const today = () => fechaLocal();
/** The day of a day's board («day:2026-12-22»), from its seed: a game finished past midnight counts for its own day. */
const dayOf = s => /^day:(\d{4}-\d\d-\d\d)$/.exec(s?.seed || '')?.[1] || '';
const VARIANT = 'checkpoints2';   // its ranking table: double-up_checkpoints2 (tablaId, D-331); a new one when the moves change
const TABLE = `${GAME_ID}_${VARIANT}`;

/** The game in play: its mode ('day', 'seed' or 'other'; 'cup' when framed), the engine's state, the time played before. */
const P = { mode: 'other', state: null, ms: 0, since: 0, ended: false, record: 0, newBest: false, beaten: false };
// The time played counts only while playing: not while the phone is in a pocket (the page hidden), and a pause
// between two moves counts 30 s at most (a game left open overnight said «en 2:14:07», and that time went to the ranking)
const IDLE = 30000;
const elapsed = () => P.ms + (P.since ? Math.min(Date.now() - P.since, IDLE) : 0);
const tickClock = () => { if (P.since) { P.ms = elapsed(); P.since = Date.now(); } };
document.addEventListener('visibilitychange', () => {
  if (!P.state || P.ended || !$('#screen-play').classList.contains('active')) return;
  if (document.visibilityState === 'hidden') { P.ms = elapsed(); P.since = 0; save(); } else P.since = Date.now();
});
const save = () => {
  const game = { mode: P.mode, state: P.state, ms: elapsed(), done: P.ended || E.isOver(P.state), undo: P.undo };
  // Framed, the cup keeps the board: this phone's own game left halfway is another one
  if (CUP) { if (!P.ended) toCup({ game }); } else store.save(game);
};
/** A message to the cup that framed this page: `{ ready }` once it listens, `{ game }` after each swipe, `{ done, … }` at the end. */
function toCup(m) { try { parent.postMessage({ doubleUp: true, ...m }, location.origin); } catch (_) { /* not framed */ } }

/* Undo, rationed (the owner approved, 2026-12-20): two per game and one more the first time the game makes each tile from
 * 128 up. It brings back the state before the last swipe, its moves and luck and all, so the same swipe draws the same new
 * tile: an undo cannot reroll the board, and everyone has the same ones on the day's. */
const UNDO_START = 2, UNDO_KEEP = 4;   // charges at the start; how many swipes back are kept
const freshUndo = () => ({ left: UNDO_START, top: 0, back: [] });

// What the phone keeps: `best` (the best score), `tile` (the highest tile ever made), `taught`, and the day's boards
// finished: `day` ({ d, tile }, the last one) and `days` (the last seven, date → tile)
function readSaved() { try { return JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}; } catch (_) { return {}; } }
const readRecord = () => +readSaved().best || 0;
function writeSaved(change) { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...readSaved(), ...change, at: Date.now() })); } catch (_) { /* no storage */ } }
/** Today's board, if this phone finished it: { d, tile }, else null. */
function doneToday() { const d = readSaved().day; return d && d.d === today() ? d : null; }

/** The game left halfway, or null. One saved before the checkpoints goes on with today's rules: a board with no limit
 *  gets sixty moves from where it is. */
function halfway() {
  const g = store.load();
  if (!g || g.done || !g.state) return null;
  const mode = ['day', 'seed', 'other'].includes(g.mode) ? g.mode : g.mode === 'sixty' ? (dayOf(g.state) ? 'day' : 'seed') : 'other';
  return { ...g, mode, state: { ...g.state, limit: g.state.limit || g.state.moves + E.START }, undo: g.undo || freshUndo() };
}
/** Today's board left halfway, on the plain cover: «Jugar hoy» goes on with it. */
function openToday() { const g = SEED_URL ? null : halfway(); return g && g.mode === 'day' && dayOf(g.state) === today() ? g : null; }

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const RANKING_TITLE = (C.rk?.titleOf || '{game}').replace('{game}', T.title);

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
  const saved = halfway();
  if (!saved) return;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); resume(saved); } }, T.resume),
      // Today's board is played once: deleting it would deal it again, already seen
      openToday() ? null : el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete),
    ),
  ));
}

/** A start button that asks first over a game left halfway (two taps, U-15): one tap used to wipe a 20-minute game. */
function guardedStart(btn, mode, label) {
  const confirm = createConfirm({ onLapse: () => { btn.lastChild.textContent = label; } });
  btn.onclick = () => {
    if (halfway() && !confirm.is()) { confirm.arm(); SFX.tap(); vibrate(15); btn.lastChild.textContent = T.startOver; return; }
    confirm.disarm(); btn.lastChild.textContent = label;
    SFX.tap(); start(mode);
  };
}

/** The cover's start (C-22): one yellow button and one line over it. Today's board first («Jugar hoy»; a seed's says
 *  «Empezar»); left halfway, the button opens it where it was; finished, the line says how it went and the button deals another. */
function renderStart() {
  const btn = $('#btn-start'), open = openToday(), done = SEED_URL ? null : doneToday();
  const mode = SEED_URL ? 'seed' : done ? 'other' : 'day';
  const label = SEED_URL ? T.start : done ? T.another : T.startToday;
  btn.replaceChildren(el('img', { class: 'du-icon', src: 'icon.svg', alt: '' }), el('span', {}, label));
  if (open) btn.onclick = () => { SFX.tap(); resume(open); };
  else guardedStart(btn, mode, label);
  $('#shared-line').hidden = false;
  $('#shared-line').textContent = SEED_URL ? T.sharedSeed : done ? fmt(T.dayDone, { tile: done.tile }) : T.dayNote;
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
}

/* ---------------- Play ---------------- */
const seedFor = mode => (mode === 'day' ? `day:${today()}` : mode === 'seed' ? SEED_URL : Math.random().toString(36).slice(2, 10));

function start(mode) {
  // The day's board is played once: a second start of it (a stale cover) deals another
  if (mode === 'day' && doneToday()) mode = 'other';
  play({ mode, state: E.newGame(seedFor(mode)), ms: 0, undo: freshUndo() });
  save();
}

const resume = saved => play(saved);

function play({ mode, state, ms, undo }) {
  if (P.endTimer) { clearTimeout(P.endTimer); P.endTimer = 0; }
  P.mode = mode; P.state = state; P.undo = undo; P.undone = 0;
  P.ms = ms || 0; P.since = Date.now(); P.ended = false; P.newBest = false;
  if (!CUP) trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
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

/** The points with the record under them (once it falls, the box turns gold), and the moves left (pink from the last
 *  ten) with what the next checkpoint gives. */
function drawScores() {
  const s = P.state.score, left = E.movesLeft(P.state), next = E.nextCheckpoint(P.state);
  $('#score').textContent = String(s);
  $('#moves-left').textContent = String(left);
  $('#moves-box').classList.toggle('low', left <= 10);
  $('#goal').hidden = !next;
  if (next) $('#goal').textContent = fmt(T.goal, { n: next, m: E.GRANTS[next] });
  const beaten = P.record > 0 && s > P.record;
  $('#record').hidden = !P.record || beaten;
  $('#record').textContent = fmt(T.bestLine, { n: P.record });
  $('#score-box').classList.toggle('beaten', beaten);
  $('#score-label').textContent = beaten ? T.beaten : T.score;
  if (beaten && !P.beaten) {
    if (!QUIET) replay($('#score-box'), 'flash');
    SFX.win(); vibrate([30, 30, 60]);
  }
  P.beaten = beaten;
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
  P.record = CUP ? 0 : readRecord();   // framed, the cup says how it went: no record of this phone in sight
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
    // ↩️ Deshacer beside it
    const undo = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-undo', onClick: () => { SFX.tap(); undoLast(); } });
    $('#play-actions').replaceChildren(undo, giveUp);
    // A back swipe mid-game can also start over (D-628), except the day's board, which is played once
    if (!CUP) try { backGuard().restartWith(P.mode === 'day' ? null : () => start(P.mode)); } catch (_) { /* the guard is optional here */ }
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
  c.classList.remove('show', 'show-long', 'show-grant'); void c.offsetWidth; c.classList.add(cls);
}

function swipeFx(r) {
  if (!r.merges.length) return;
  const top = Math.max(...r.merges.map(m => m.v));
  if (r.granted) { SFX.reveal(); vibrate([20, 30, 40]); }
  if (QUIET) return;
  replay($('#score'), 'bump');
  if (top >= GOAL_FX) replay($('#board'), 'quake-big');
  else if (top >= 512) replay($('#board'), 'quake');
  else if (top >= 128) replay($('#board'), 'thump');
  // A checkpoint: the moves it gives, before anything else a swipe can say, and the box that counts them jumps
  if (r.granted) {
    $('#combo').textContent = fmt(T.granted, { n: r.state.top, m: r.granted });
    announce('show-grant');
    replay($('#moves-box'), 'flash');
    return;
  }
  // The first merge a phone ever sees says what happened, once
  if (!readSaved().taught) {
    writeSaved({ taught: 1 });
    $('#combo').textContent = T.firstMerge;
    announce('show');
    return;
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
  P.undo.back = [...P.undo.back, P.state].slice(-UNDO_KEEP);
  // A tile from 128 up this game never made before earns one more undo
  const made = Math.max(0, ...r.merges.map(m => m.v));
  if (made >= 128 && made > P.undo.top) { P.undo.top = made; P.undo.left += 1; if (!QUIET) replay($('#btn-undo'), 'flash'); }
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
      // The last move: the board stays in sight, dimmed under how it ended, before the result (the eye sees what beat it)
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
  if (!b) return;
  b.textContent = fmt(T.undo, { n: P.undo.left });
  b.disabled = !P.undo.left || !P.undo.back.length;
}

/** Back one swipe: the board, the score and the luck as they were (the clock goes on). */
function undoLast() {
  if (!P.undo?.left || !P.undo.back.length || P.ended) return false;
  flush();
  // Taken back during the last move's hold: the ending is called off
  if (P.endTimer) { clearTimeout(P.endTimer); P.endTimer = 0; $('#board').classList.remove('stuck'); $('#combo').classList.remove('show', 'show-long', 'show-grant'); }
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
  // In La Copa, Uno al día or a duel the cup shows the result
  if (CUP) return toCup({ done: true, points: s.score, tile: E.maxTile(s), moves: s.moves, ms, card: E.card(s) });
  P.bestBefore = readRecord();
  P.newBest = s.score > P.bestBefore;
  if (P.newBest) writeSaved({ best: s.score });
  const tile = E.maxTile(s), d = P.mode === 'day' && dayOf(s);
  if (tile > (+readSaved().tile || 0)) writeSaved({ tile });
  // The day's board counts as played once finished, with its tile kept for «Tu semana»
  if (d) writeSaved({ day: { d, tile }, days: Object.fromEntries(Object.entries({ ...readSaved().days, [d]: tile }).sort().slice(-7)) });
  save();
  trackFinish({ detalle: `${P.mode} · ${s.score} · ${tile} · ${s.moves} · ${how} · ${mmss(ms)}${P.undone ? ` · ↩️${P.undone}` : ''}` });
  renderResult(how, ms);
}

/** The final board, small, in the tiles' colours: the result shows the board that beat you. */
function miniBoard(s) {
  return el('div', { class: 'mini-board', id: 'final-board', role: 'img', 'aria-label': fmt(T.verdict, { n: E.maxTile(s) }) },
    ...s.cells.map(t => el('span', t ? { class: 'tile-mini', 'data-v': t.v > 131072 ? 'big' : String(t.v), 'data-d': String(String(t.v).length) } : {}, t ? String(t.v) : '')));
}

/** The one line that asks for another go: the record, else the tile that was one step away (half of its half was already
 *  on the board), else a record that was near (half of it or more). Whoever has a profile reads their record from the ranking
 *  (avisoPartida, under the hero) on a board that ranks: said here too, it came out twice (the owner, 2026-12-24). */
function resultLine(s) {
  const top = E.maxTile(s), gap = P.bestBefore - s.score;
  const said = P.mode !== 'other' && !!leerYo();
  if (P.newBest && !said) return el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest);
  if (top >= 32 && top < E.GOAL && s.cells.some(t => t?.v === top / 2)) return el('p', { class: 'near', id: 'almost' }, fmt(T.almost, { half: top, n: top * 2 }));
  return !said && gap > 0 && s.score * 2 >= P.bestBefore ? el('p', { class: 'near', id: 'near-best' }, fmt(T.short, { n: gap })) : null;
}

/** «Tu semana: 256 · 128 · hoy 512»: the day's boards of the last seven days, once there are two. */
function weekLine(s) {
  const d = P.mode === 'day' && dayOf(s);
  if (!d) return null;
  const from = fechaLocal(new Date(new Date(`${d}T12:00`).getTime() - 6 * 864e5));
  const days = Object.entries(readSaved().days || {}).filter(([k]) => k >= from && k <= d).sort();
  if (days.length < 2) return null;
  return el('p', { class: 'muted', id: 'week', style: 'margin:0' }, fmt(T.week, { tiles: days.map(([k, n]) => (k === today() ? fmt(T.weekToday, { n }) : n)).join(' · ') }));
}

function renderResult(how, ms) {
  const s = P.state, ranked = P.mode !== 'other';
  // A seed's board links to its seed, any other to the game, whose first game is the day's board
  const url = `${SITIO}double-up/${P.mode === 'seed' ? `?seed=${encodeURIComponent(s.seed)}` : ''}`;
  const boast = E.maxTile(s) >= 16;
  // Read again once this game is saved: it was read before, so it showed the score it had just beaten
  const table = bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, entrar: false, alTocar: () => SFX.tap() });
  $('#screen-result').replaceChildren(...[
    // The hero (C-22): the final board in the icon's place (the one thing only this game has), the verdict by the tile
    // reached, the score, and in one line how it ended, the moves and the time; then the record, or how near it was
    el('div', { class: 'result-hero' },
      miniBoard(s),
      // Below a 16 there is nothing to boast of: the title says how it ended, and the line does not say it again (U-8)
      el('div', { class: 'display display--md', id: 'result-title' }, boast ? fmt(T.verdict, { n: E.maxTile(s) }) : T.over[how].replace(/\.$/, '')),
      el('div', { class: 'score-big', id: 'result-score' }, String(s.score)),
      el('p', { class: 'muted', id: 'result-how', style: 'margin:0' }, boast ? `${T.over[how]} ` : '', fmt(T.movesTime[s.moves === 1 ? 0 : 1], { n: s.moves, t: mmss(ms) })),
      resultLine(s), weekLine(s)),
    // A board everyone plays counts in the ranking: the offer to save it, or how it went, above the actions (C-22)
    ranked && avisoPartida({ juego: GAME_ID, variante: VARIANT, s: s.score, ms, alAnotar: () => table.recargar(), alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); start('other'); } }, T.again),
      botonResultadoSolo({
        bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title,
        puntaje: String(s.score), tiempo: mmss(ms), tarjeta: `${E.card(s)}\n${E.checkpoints(s)}`, url, alTocar: () => SFX.tap(),
      })),
    salidasFin('suelto', { lang, raiz: '../' }),
    // The game's ranking after the exits (C-22)
    table,
  ].filter(Boolean));
  // Feedback last (C-22): avisoPartida puts it at the end of the result; a game that does not rank has none
  if (!ranked) ponerBuzon($('#screen-result'), { juego: GAME_ID });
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
  const reset = () => { s = E.newGame('demo', 0); k = 0; for (let i = 0; i < 10; i++) { const r = next(s); if (r) s = r.state; } draw(); };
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
/** Inside La Copa, Uno al día or a duel: no cover; the cup hands over the board left halfway, or null to deal this seed's. */
function framed() {
  document.body.classList.add('du-framed');
  initSound();
  bindInput();
  addEventListener('message', ev => {
    if (ev.origin !== location.origin || ev.source !== parent || !ev.data?.doubleUp || !('play' in ev.data) || P.state) return;
    const g = ev.data.play;
    play(g?.state ? { ...g, mode: 'cup', undo: g.undo || freshUndo() } : { mode: 'cup', state: E.newGame(`cup:${CUP}`), ms: 0, undo: freshUndo() });
    save();
  });
  toCup({ ready: true });
}

function init() {
  document.documentElement.lang = lang;
  document.title = pageTitle(manifest, lang);
  applyStatic(T);
  if (CUP) return framed();
  renderCredit();
  $('#lang-slot').append(coverLangToggle());
  $('#sound-slot').append(soundToggle());
  initSound();
  renderStart();
  playDemo();
  // The cover's ranking, with its sign-in under it (C-22): the scores made on boards everyone plays
  $('#rk-slot').append(bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  bindInput();
  renderResumeSlot();
}

// The hook for the end-to-end tests (C-14): the state, a swipe, and the end of the game
// `set` lays out a given board (the scripts shoot a merge of 1024s without playing to it)
window.__doubleUp = { state: () => P.state, mode: () => P.mode, undo: () => P.undo, undoLast, swipe, finish, start, readSwipe,
  // A board laid out without moves of its own gets sixty from where it is
  set: s => {
    flush();
    P.state = { ...s, limit: s.limit ?? s.moves + E.START }; P.undo = freshUndo();
    if (P.endTimer) { clearTimeout(P.endTimer); P.endTimer = 0; }
    $('#board').classList.remove('stuck');
    P.record = readRecord(); P.beaten = P.record > 0 && s.score > P.record;
    save(); drawAll(); drawScores(); drawUndo(); danger(isTight(P.state));
  } };
init();
