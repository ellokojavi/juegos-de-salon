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
import { param, tiene } from '../../assets/js/parametros.js';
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
// The board everyone shares, only when one came (the owner, 2026-12-18): La Copa's `?seed=` (or a shared link), or
// Uno al día's `?today`, the day's board; otherwise every game deals a new one
const SEED_URL = (param('seed') || '').trim();
const TODAY = tiene('today');
const SHARED_SEED = SEED_URL || (TODAY ? `day:${fechaLocal()}` : '');

/** The game in play: its mode ('shared' with a seed that came, else 'free'), the engine's state, the time played before. */
const P = { mode: 'free', state: null, ms: 0, since: 0, ended: false, record: 0, newBest: false };
const elapsed = () => P.ms + (P.since ? Date.now() - P.since : 0);
const save = () => store.save({ mode: P.mode, state: P.state, ms: elapsed(), done: P.ended || E.isOver(P.state) });

function readRecord() { try { return +JSON.parse(localStorage.getItem(RECORD_KEY) || '{}').score || 0; } catch (_) { return 0; } }
function writeRecord(score) { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ score, at: Date.now() })); } catch (_) { /* no storage */ } }

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const rankingTitle = () => (C.rk?.titleOf || '{game}').replace('{game}', T.title);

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

/** The cover's one start (C-22): «Empezar», or «Jugar hoy» with Uno al día's board, and then the line that says it is everyone's. */
function renderStart() {
  // «icon Empezar» (C-22): the game's own drawing, as on the cover; 🔢 stands in for it only in text
  $('#btn-start').replaceChildren(el('img', { class: 'du-icon', src: 'icon.svg', alt: '' }), TODAY && !SEED_URL ? T.startToday : T.start);
  $('#btn-start').addEventListener('click', () => { SFX.tap(); start(SHARED_SEED ? 'shared' : 'free'); });
  $('#shared-line').hidden = !SHARED_SEED;
  // Uno al día's board is today's; a cup's (or a shared link's) is only this seed's: the line must not say «hoy» then
  $('#shared-line').textContent = SEED_URL ? T.sharedSeed : T.shared;
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
}

/* ---------------- Play ---------------- */
const seedFor = mode => (mode === 'shared' ? SHARED_SEED : Math.random().toString(36).slice(2, 10));

function start(mode) {
  P.mode = mode;
  P.state = E.newGame(seedFor(mode));
  P.ms = 0; P.since = Date.now(); P.ended = false; P.newBest = false;
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
  save();
  renderPlay(true);
}

function resume(saved) {
  P.mode = saved.mode || 'free';
  P.state = saved.state;
  P.ms = saved.ms || 0; P.since = Date.now(); P.ended = false; P.newBest = false;
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 });
  renderPlay(true);
}

// The tiles on screen by id, and what is left to draw of the last swipe (a fast swipe finishes it first)
const tiles = new Map();
let pending = null;
const flush = () => { if (pending) { clearTimeout(pending.timer); const f = pending.run; pending = null; f(); } };

function tileEl(t, at, cls = '') {
  const node = el('div', { class: `tile ${cls}`.trim(), 'data-v': t.v > E.GOAL ? 'big' : String(t.v), 'data-d': String(String(t.v).length) }, String(t.v));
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

function drawScores() {
  $('#score').textContent = String(P.state.score);
  $('#best').textContent = String(Math.max(P.record, P.state.score));
}

function renderPlay(fresh = false) {
  if (E.isOver(P.state)) return finish('stuck');
  P.record = readRecord();
  if (fresh) {
    $('.board-cells').replaceChildren(...Array.from({ length: E.SIZE * E.SIZE }, () => el('span')));
    const giveUp = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-give-up' }, T.giveUp);
    const confirm = createConfirm({ onLapse: () => { giveUp.textContent = T.giveUp; } });
    giveUp.addEventListener('click', () => {
      if (!confirm.is()) { confirm.arm(); SFX.tap(); vibrate(15); giveUp.textContent = T.giveUpSure; return; }
      confirm.disarm(); giveUp.textContent = T.giveUp;
      finish('ended');
    });
    $('#play-actions').replaceChildren(giveUp);
    // A back swipe mid-game can also start over (D-628)
    try { backGuard().restartWith(() => start(P.mode)); } catch (_) { /* the guard is optional here */ }
  }
  drawAll();
  drawScores();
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
  if (QUIET || !r.merges.length) return;
  const top = Math.max(...r.merges.map(m => m.v));
  replay($('#score'), 'bump');
  if (top >= GOAL_FX) replay($('#board'), 'quake-big');
  else if (top >= 512) replay($('#board'), 'quake');
  else if (top >= 128) replay($('#board'), 'thump');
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
  if (!r.moved) { vibrate(8); return false; }
  const reachedBefore = P.state.reached;
  P.state = r.state;
  save();
  // 1. Every tile that moves slides to its cell; the two of a merge slide to where they meet
  for (const s of r.slides) { const n = tiles.get(s.id); if (n) place(n, s.to); }
  for (const m of r.merges) for (const id of m.from) { const n = tiles.get(id); if (n) { place(n, m.at); n.classList.add('under'); } }
  if (r.merges.length) { SFX.hit(); vibrate(r.merges.some(m => m.v >= 128) ? [20, 20, 30] : 12); } else SFX.tap();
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
      if (E.isOver(P.state)) setTimeout(() => finish('stuck'), QUIET ? 0 : 600);
    },
  };
  pending.timer = setTimeout(flush, SLIDE_MS);
  drawScores();
  return true;
}

/** Swipes on the board and the arrow keys. */
function bindInput() {
  const board = $('#board');
  let from = null;
  board.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  const end = e => {
    if (!from || e.pointerId !== from.id) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', () => { from = null; });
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
  const ms = elapsed();
  P.ms = ms; P.since = 0;
  const s = P.state;
  P.record = readRecord();
  P.newBest = s.score > P.record;
  if (P.newBest) writeRecord(s.score);
  save();
  trackFinish({ detalle: `${P.mode} · ${s.score} · ${E.maxTile(s)} · ${s.moves} · ${how} · ${mmss(ms)}` });
  renderResult(how, ms);
}

function renderResult(how, ms) {
  const s = P.state;
  const shared = P.mode === 'shared';
  // A shared board's link opens that board; a solo game's, the game (its board was only this player's)
  const url = `${SITIO}labs/double-up/${shared ? `?seed=${encodeURIComponent(P.state.seed)}` : ''}`;
  $('#screen-result').replaceChildren(...[
    // The hero: the verdict, the score, and in short the highest tile, the moves and the time (C-22)
    el('div', { class: 'result-hero' },
      s.reached ? el('span', { class: 'trophy', 'aria-hidden': 'true' }, '🏆') : el('img', { class: 'trophy du-result', src: 'icon.svg', alt: '', width: 72, height: 72 }),
      el('div', { class: 'display display--md', id: 'result-title' }, T.over[how]),
      el('div', { class: 'score-big', id: 'result-score' }, String(s.score)),
      el('p', { class: 'muted', style: 'margin:0' }, fmt(T.top, { n: E.maxTile(s) }), ' ', fmt(T.movesTime[s.moves === 1 ? 0 : 1], { n: s.moves, t: mmss(ms) })),
      P.newBest ? el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest) : null),
    // Every game counts in the ranking: the offer to save it, or how it went, above the actions (C-22)
    avisoPartida({ juego: GAME_ID, s: s.score, ms, alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); start('free'); } }, T.again),
      botonResultadoSolo({
        bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title,
        puntaje: String(s.score), tiempo: mmss(ms), tarjeta: E.card(s), url, alTocar: () => SFX.tap(),
      })),
    salidasFin('lab', { lang, raiz: '../../' }),
    // The game's ranking after the exits (C-22)
    bloqueTabla({ tabla: GAME_ID, titulo: rankingTitle(), entrar: false, alTocar: () => SFX.tap() }),
  ].filter(Boolean));
  // Feedback last (C-22): avisoPartida puts it at the end of the result
  if (s.reached || P.newBest) { SFX.win(); confetti(); } else SFX.error();
  showScreen('screen-result');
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
  // The cover's ranking, with its sign-in under it (C-22): every game's score
  $('#rk-slot').append(bloqueTabla({ tabla: GAME_ID, titulo: rankingTitle(), alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  bindInput();
  renderResumeSlot();
}

// The hook for the end-to-end tests (C-14): the state, a swipe, and the end of the game
// `set` lays out a given board (the scripts shoot a merge of 1024s without playing to it)
window.__doubleUp = { state: () => P.state, mode: () => P.mode, swipe, finish, start, set: s => { flush(); P.state = s; save(); drawAll(); drawScores(); } };
init();
