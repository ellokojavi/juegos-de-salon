/**
 * Twins: screens and drawing (C-2), the only file that touches the DOM. The rules are in engine.js, the
 * texts in rules.js. Screens: intro → play (today's board, or the one of `?seed=`) → result (0 to 100 by
 * time, minus the hints). The game is saved after every merge to resume it (C-6); each day's result is kept
 * on the phone, so today's board, once solved, opens on its result. Lab only (D-395).
 *
 * A merge: drag a number onto an equal one beside it, or tap one and then its twin. The time runs only while
 * the board is on screen and the page is visible.
 */
import { $, $$, el, vibrate, confetti } from '../../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON } from '../../assets/js/i18n.js';
import { SFX, soundToggle, initSound } from '../../assets/js/sound.js';
import { createSessionStore } from '../../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../../assets/js/transport/stats.js';
import { salidasFin } from '../../assets/js/fin.js';
import { coverWithDialogs } from '../../assets/js/cover-dialogs.js';
import { finDePartida, bloqueTabla, avisoPartida } from '../../assets/js/ranking.js';
import { botonCompartir, taglineLine } from '../../assets/js/compartir.js';
import { result } from '../../assets/js/share-templates.js';
import { param } from '../../assets/js/parametros.js';
import { GAME_ID, LOCALES } from './rules.js';
import * as E from './engine.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../../assets/js/manifests/labs/twins.js';

// Counts the visit on load, even if nobody plays (D-208)
trackVisit();

const store = createSessionStore(GAME_ID);
const DAYS_KEY = `juegos-de-salon:${GAME_ID}:days`;
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const T = L.ui;
const C = COMMON[lang] || COMMON.es;
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
const today = () => E.localDate();
/** `?seed=`: any board by its seed, played outside the day (it keeps no day's result). */
const SEED = (param('seed') || '').trim().slice(0, 40) || null;

let state = null;
/** The hint's merge, shown until the next move: { from, to }. */
let shown = null;
/** The number tapped first, waiting for its twin. */
let picked = null;
const save = () => store.save({ mode: 'solo', state, done: !!state && state.done });
/** A saved game that belongs here: the `?seed=` board, or today's. */
const mine = g => !!g?.board && (SEED ? g.seed === SEED : !g.seed && g.date === today());

/** Each day's result on this phone: { 'YYYY-MM-DD': { score, state } }. */
function readDays() { try { return JSON.parse(localStorage.getItem(DAYS_KEY) || '{}') || {}; } catch (_) { return {}; } }
function writeDay(date, game) {
  const days = readDays();
  days[date] = { score: E.score(game), state: game };
  try { localStorage.setItem(DAYS_KEY, JSON.stringify(days)); } catch (_) { /* no storage: nothing kept */ }
}
/** The day's score reached the ranking: a day opened again is not sent twice, and one never saved keeps its offer. */
function markRanked(date) {
  const days = readDays();
  if (!days[date]) return;
  days[date].ranked = true;
  try { localStorage.setItem(DAYS_KEY, JSON.stringify(days)); } catch (_) { /* no storage: nothing kept */ }
}
const doneToday = () => (SEED ? null : readDays()[today()] || null);
/** Another board, as many times as wanted: a fresh random seed (`?seed=`), keeping the other parameters. */
function another() {
  SFX.tap();
  const q = new URLSearchParams(location.search);
  q.set('seed', Math.random().toString(36).slice(2, 8));
  location.search = q.toString();
}
const anotherBtn = id => el('button', { class: 'btn btn--cyan', id, type: 'button', onClick: another }, T.another);
const label = g => (g.seed ? fmt(T.seedLabel, { seed: g.seed }) : fmt(T.boardLabel, { n: E.numberOf(g.date) }));

/** The game's table (D-212): «Ranking de …», Semana · Siempre · Amigos; while in the lab only on its own pages (D-617). On the cover with signing in, on the result without. */
const rankingTable = ({ entrar = true } = {}) => bloqueTabla({ tabla: GAME_ID, titulo: fmt(C.rk.titleOf, { game: T.title }), entrar, alTocar: () => SFX.tap() });

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (id === 'screen-play') clockRun(); else clockStop();
}

/* ---------------- The time: only while the board is on screen and the page is visible ---------------- */
let since = null;
let ticker = null;
function bank() { if (state && since !== null) { state.ms += Date.now() - since; since = Date.now(); } }
function clockRun() {
  if (!state || state.done) return;
  if (since === null) since = Date.now();
  clearInterval(ticker);
  ticker = setInterval(paintClock, 500);
  paintClock();
}
function clockStop() { bank(); since = null; clearInterval(ticker); ticker = null; }
const elapsed = () => (state?.ms || 0) + (since === null ? 0 : Date.now() - since);
function paintClock() { $('#clock').textContent = '⏱ ' + E.clock(elapsed()); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clockStop(); if (state && !state.done) save(); }
  else if ($('#screen-play').classList.contains('active')) clockRun();
});

/* ---------------- Intro ---------------- */
function renderResumeSlot() {
  const slot = $('#resume-slot');
  slot.innerHTML = '';
  const saved = store.load();
  if (!saved || saved.done || !mine(saved.state)) return;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); state = saved.state; renderPlay(); } }, T.resume),
      el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete),
    ),
  ));
}

function renderModes() {
  const done = doneToday();
  const note = SEED ? fmt(T.seedLabel, { seed: SEED })
    : done ? fmt(T.modeTodayDone, { score: done.score }) : fmt(T.modeTodayHint, { n: E.numberOf(today()) });
  $('#modes').replaceChildren(
    el('button', { class: 'btn btn--yellow', id: 'btn-play', 'data-mode': 'solo', onClick: () => { SFX.tap(); start(); } },
      SEED ? T.modeSeed : done ? T.modeTodayAgain : T.modeToday),
    el('p', { class: 'muted center today-note', id: 'today-note' }, note),
    ...(SEED || done ? [anotherBtn('btn-another')] : []));
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
}

function start() {
  const kept = doneToday();
  if (kept?.state?.board) { state = kept.state; return renderResult(); }
  const saved = store.load();
  if (saved && !saved.done && mine(saved.state)) { state = saved.state; deal = true; return renderPlay(); }
  state = SEED ? E.newGame(E.generate(SEED), { seed: SEED }) : E.newGame(E.boardOf(today()), { date: today() });
  shown = null; picked = null; deal = true;
  save();
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210)
  renderPlay();
}

/* ---------------- Play ---------------- */
/** The cells as the board draws them: a number is a button, a gap is an empty cell. */
function renderBoard() {
  const { cols } = state.board;
  const board = $('#board');
  board.style.setProperty('--cols', String(cols));
  board.classList.toggle('twins-board--deal', deal);
  let nth = 0;
  board.replaceChildren(...state.cells.map((v, i) => v
    ? el('button', {
      type: 'button', 'data-c': String(Math.floor(Math.log2(v)) % 6), class: 'tile' + (v >= 100 ? ' tile--long' : '') + (picked === i ? ' tile--picked' : '') + (shown?.from === i ? ' tile--from' : '') + (shown?.to === i ? ' tile--to' : ''),
      'data-i': String(i), 'data-v': String(v), 'aria-label': String(v), style: deal ? `--n:${nth++}` : null,
    }, String(v))
    : el('span', { class: 'gap', 'data-i': String(i) })));
  deal = false;
  const all = E.count(state.board.cells), now = E.count(state.cells);
  $('#progress').style.setProperty('--p', (all > 1 ? Math.round(100 * (all - now) / (all - 1)) : 100) + '%');
}

/* ---------------- The show: what a merge looks like (nothing here changes the game) ---------------- */
/** True once per new or resumed board: its numbers are dealt in one after the other. */
let deal = false;
const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** The centre of cell `i`, in the board's own pixels. */
function centre(i) {
  const b = $('#board').getBoundingClientRect(), c = $(`#board [data-i="${i}"]`)?.getBoundingClientRect();
  return c ? { x: c.left - b.left + c.width / 2, y: c.top - b.top + c.height / 2, w: c.width } : null;
}
/** Something drawn over the board for a moment, gone when its animation ends. */
function fleeting(node) {
  $('#board').append(node);
  node.addEventListener('animationend', () => node.remove(), { once: true });
  setTimeout(() => node.remove(), 1500);
}
/** Sparks flying out of cell `i`, and the sum that made it floating up. */
function burst(i, text, n = 8) {
  const c = centre(i);
  if (!c || calm()) return;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI + Math.random() * 0.5, d = c.w * (0.7 + Math.random() * 0.6);
    fleeting(el('span', { class: 'spark', 'data-k': String(k % 5), 'aria-hidden': 'true', style: `left:${c.x}px;top:${c.y}px;--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px` }));
  }
  if (text) fleeting(el('span', { class: 'twins-float', 'aria-hidden': 'true', style: `left:${c.x}px;top:${c.y - c.w / 2}px` }, text));
}
/** A tap merge: the picked number slides onto its twin (a drag already brought it there). */
function slide(from, to, v, tone) {
  const a = centre(from), b = centre(to);
  if (!a || !b || calm()) return;
  const ghost = el('span', { class: 'tile tile--ghost', 'data-c': tone, 'aria-hidden': 'true', style: `left:${a.x - a.w / 2}px;top:${a.y - a.w / 2}px;width:${a.w}px;--dx:${Math.round(b.x - a.x)}px;--dy:${Math.round(b.y - a.y)}px` }, String(v));
  fleeting(ghost);
}

function renderPlay() {
  if (state.done) return renderResult();
  $('#board-label').textContent = label(state);
  const n = E.count(state.cells);
  $('#left').textContent = n === 1 ? T.leftOne : fmt(T.left, { n });
  $('#btn-undo').disabled = !state.history.length;
  $('#btn-hint').textContent = fmt(T.hintBtn, { cost: E.HINT_COST });
  renderBoard();
  if (E.stuck(state)) say(T.stuck, 'warn');
  showScreen('screen-play');
}

function say(text, kind = '') {
  const n = $('#notice');
  n.className = 'notice' + (kind ? ' notice--' + kind : '');
  n.textContent = text;
  n.hidden = !text;
}

/** Drops `from` on `to`: the merge, or nothing if it cannot be made. */
function mergeAt(from, to, { tapped = false } = {}) {
  if (!E.canMerge(state.cells, from, to, state.board.cols)) return false;
  const v = state.cells[from];
  bank();
  state = E.play(state, from, to);
  shown = null; picked = null;
  say('');
  SFX.reveal(); vibrate(20);
  save();
  if (state.done) { finish(to); return true; }
  renderPlay();
  const t = $(`#board .tile[data-i="${to}"]`);
  t?.classList.add('tile--merged');
  if (tapped) slide(from, to, v, String(Math.floor(Math.log2(v)) % 6));
  burst(to, `${v} + ${v}`);
  if (E.stuck(state) && !calm()) { const b = $('#board'); b.classList.remove('twins-board--stuck'); void b.offsetWidth; b.classList.add('twins-board--stuck'); }
  return true;
}

/** A tap: picks a number, or merges the picked one onto it if they are twins side by side. */
function tapAt(i) {
  if (picked !== null && picked !== i && mergeAt(picked, i, { tapped: true })) return;
  SFX.tap();
  picked = picked === i ? null : i;
  renderBoard();
}

function undo() {
  if (!state.history.length) return;
  SFX.tap();
  const before = state.cells;
  state = E.undo(state);
  shown = null; picked = null;
  say('');
  save();
  renderPlay();
  state.cells.forEach((v, i) => { if (v && v !== before[i]) $(`#board .tile[data-i="${i}"]`)?.classList.add('tile--back'); });
}

function askHint() {
  SFX.reveal();
  bank();
  const h = E.hint(state);
  state = h.state;
  shown = h.move;
  picked = null;
  save();
  renderPlay();
  say(!h.undone ? T.hintSay : h.undone === 1 ? T.hintUndidOne : fmt(T.hintUndid, { n: h.undone }), h.undone ? 'warn' : '');
}

/* ---------------- The drag: a number follows the finger and drops on its twin ---------------- */
const UMBRAL = 8;
let drag = null;
function cellAt(x, y) {
  const hit = document.elementFromPoint(x, y)?.closest?.('#board [data-i]');
  return hit ? Number(hit.dataset.i) : null;
}
function onDown(ev) {
  const tile = ev.target.closest?.('.tile');
  if (!tile || !state || state.done || drag) return;
  ev.preventDefault();
  drag = { id: ev.pointerId, from: Number(tile.dataset.i), x: ev.clientX, y: ev.clientY, moved: false, tile, over: null };
}
function onMove(ev) {
  if (!drag || ev.pointerId !== drag.id) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < UMBRAL) return;
  drag.moved = true;
  drag.tile.classList.add('tile--lifted');
  drag.tile.style.transform = `translate(${dx}px, ${dy}px)`;
  const over = cellAt(ev.clientX, ev.clientY);
  const ok = over !== null && E.canMerge(state.cells, drag.from, over, state.board.cols) ? over : null;
  if (ok !== drag.over) {
    $$('#board .tile--target').forEach(t => t.classList.remove('tile--target'));
    if (ok !== null) $(`#board .tile[data-i="${ok}"]`)?.classList.add('tile--target');
    drag.over = ok;
  }
}
function onUp(ev) {
  if (!drag || ev.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (!d.moved) return tapAt(d.from);
  const to = ev.type === 'pointerup' ? cellAt(ev.clientX, ev.clientY) : null;
  if (to === null || !mergeAt(d.from, to)) {
    // Not on a twin: the number goes back to its cell (undo-free, nothing changed)
    if (to !== null && to !== d.from && state.cells[to]) { SFX.error(); vibrate(30); }
    renderBoard();
  }
}

/* ---------------- Result (C-19) ---------------- */
/** How long the last number shines on the board before the result. */
const FINAL_MS = 1100;
function finish(last = null) {
  clockStop();
  state.ms = Math.round(state.ms);
  save();
  if (state.date && !state.seed) writeDay(state.date, state);
  trackFinish({ ganador: 'yo' });
  SFX.win(); vibrate([30, 40, 30]);
  if (last === null || calm()) return renderResult();
  // The last number takes a bow: it grows and shines, then the result
  $('#left').textContent = T.leftOne;
  renderBoard();
  $(`#board .tile[data-i="${last}"]`)?.classList.add('tile--final');
  burst(last, '', 16);
  setTimeout(renderResult, FINAL_MS);
}

function shareText() {
  const pts = E.score(state);
  const line = [`⏱ ${E.clock(state.ms)}`, state.hints ? '💡'.repeat(Math.min(state.hints, 5)) + (state.hints > 5 ? ` ×${state.hints}` : '') : ''].filter(Boolean).join(' · ');
  return result({
    tagline: taglineLine(manifest.tagline, lang),
    head: { emoji: manifest.emoji, title: T.title, context: state.seed ? fmt(T.seedLabel, { seed: state.seed }) : fmt(T.shareContext, { n: E.numberOf(state.date) }) },
    lines: [line, `${pts}/100`],
  });
}

function renderResult() {
  const pts = E.score(state);
  $('#result-trophy').textContent = pts >= 90 ? '🏆' : pts >= 50 ? '⭐' : '🔢';
  $('#result-title').textContent = fmt(T.scoreTitle, { score: pts });
  const hints = !state.hints ? '' : fmt(state.hints === 1 ? T.hintsOne : T.hintsMany, { n: state.hints, cost: state.hints * E.HINT_COST });
  $('#result-line').textContent = [fmt(T.solvedIn, { time: E.clock(state.ms) }), hints].filter(Boolean).join(' ');
  $('#result-next').textContent = state.seed ? '' : T.nextBoard;
  $('#result-next').hidden = !!state.seed;
  $('#result-actions').replaceChildren(botonCompartir({
    rotulo: T.shareRotulo, id: 'btn-share', clase: 'btn btn--yellow', alTocar: () => SFX.tap(),
    avisos: { copied: C.shareCopied, downloaded: C.shareDownloaded },
    armar: async () => ({ titulo: T.title, url: location.origin + location.pathname, texto: shareText() }),
  }), anotherBtn('btn-another-result'));
  $('#result-exits').replaceChildren(salidasFin('lab', { lang, raiz: '../../' }));
  // The ranking (C-22): the day's board counts once for the signed-in player; with no profile the offer to save
  // it sits above the actions. Another board (`?seed=`) keeps no score.
  const table = rankingTable({ entrar: false });
  $('#result-ranking').replaceChildren(table);
  const date = state.seed ? null : state.date;
  const counts = !!date && !!readDays()[date] && !readDays()[date].ranked;
  $('#result-count').replaceChildren(counts ? avisoPartida({ juego: GAME_ID, s: pts, ms: state.ms, alAnotar: () => { markRanked(date); table.recargar(); }, alTocar: () => SFX.tap() }) : '');
  if (!counts) finDePartida({ juego: GAME_ID, modo: 'solo', alTocar: () => SFX.tap() });   // the feedback link (U-38)
  if (pts >= 50) confetti();
  renderModes();
  showScreen('screen-result');
}

/* ---------------- Start ---------------- */
function init() {
  document.documentElement.lang = lang;
  document.title = T.docTitle;
  applyStatic(T);
  $('#lang-slot').append(coverLangToggle());
  $('#sound-slot').append(soundToggle());
  initSound();
  // The cover's ranking with its sign-in under it; the steps and the sign-in become the row
  // «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  $('#rk-slot').append(rankingTable());
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  const board = $('#board');
  board.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  $('#btn-undo').addEventListener('click', undo);
  $('#btn-hint').addEventListener('click', askHint);
  renderModes();
  renderResumeSlot();
}

// The hook for the end-to-end tests (C-14): the game, a way to the end from here, and a merge
window.__twins = {
  state: () => state,
  solve: () => (state ? E.solve(state.cells, state.board.cols, state.board.rows) : null),
  merge: (from, to) => mergeAt(from, to),
  hinted: () => shown,
};
init();
