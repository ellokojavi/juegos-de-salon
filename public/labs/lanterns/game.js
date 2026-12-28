/**
 * Farolitos (Lanterns): state machine and screens (C-2), the only file that touches the DOM with scene.js, which draws
 * the chandelier and the village. The rules are in engine.js, the texts in rules.js. Screens: intro → play → result.
 * A night is five chandeliers and the wind with one candle; the duel is against the phone or for two on one phone.
 * Every move is saved to resume it (C-6). Lab only (D-395).
 */
import { $, $$, el, vibrate, confetti } from '../../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON, SITIO } from '../../assets/js/i18n.js';
import { SFX, soundToggle, initSound } from '../../assets/js/sound.js';
import { createSessionStore } from '../../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../../assets/js/transport/stats.js';
import { salidasFin, compactResult } from '../../assets/js/fin.js';
import { coverWithDialogs } from '../../assets/js/cover-dialogs.js';
import { bloqueTabla, bloqueVictorias, avisoPartida, finDePartida } from '../../assets/js/ranking.js';
import { botonResultadoSolo, botonCompartir, taglineLine } from '../../assets/js/compartir.js';
import { result } from '../../assets/js/share-templates.js';
import { leerYo } from '../../assets/js/jugador.js';
import { createConfirm } from '../../assets/js/confirm-tap.js';
import { backGuard } from '../../assets/js/back-guard.js';
import { mmss } from '../../assets/js/time-format.js';
import { GAME_ID, LOCALES } from './rules.js';
import * as E from './engine.js';
import { createScene } from './scene.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../../assets/js/manifests/labs/lanterns.js';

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
const RANKING_TITLE = (C.rk?.titleOf || '{game}').replace('{game}', T.title);

/** What this phone remembers: the best night, the day of the last night of the day it began, the cards read, who began the last duel. */
const memory = () => { try { return JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}; } catch (_) { return {}; } };
const remember = more => { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...memory(), ...more })); } catch (_) { /* no storage */ } };
const halfway = () => { const g = store.load(); return g && !g.done && (g.night || g.duel) ? g : null; };

/** The night in play (null in a duel) and the chandelier on the board, which scene.js draws. */
let N = null, V = null;
/** The board's own state: `busy` while something falls or the phone thinks, `held` under a card, `over` once it ended. */
const P = { busy: false, held: false, over: true, undo: [], combo: 0, shown: -1, picture: '' };
let D = null; // the duel: { mode, turn, first, played }
let scene = null, timers = [];
const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const playing = () => $('#screen-play').classList.contains('active');

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------------- Intro ---------------- */
function renderResumeSlot() {
  const slot = $('#resume-slot'), saved = halfway();
  slot.replaceChildren();
  if (!saved) return;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); if (saved.night) openNight(saved.night); else openDuel(saved.duel); } }, T.resume),
      el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete),
    )));
}
const todayDone = () => memory().day === E.daySeed();
function renderModes() {
  const mode = (id, title, hint, go) => {
    const small = el('small', {}, hint), btn = el('button', { class: 'mode', 'data-mode': id }, el('span', {}, el('b', {}, title), small), el('span', { class: 'go' }, '›'));
    // A game left halfway is not thrown away with one tap (U-15)
    const confirm = createConfirm({ onLapse: () => { small.textContent = hint; } });
    btn.addEventListener('click', () => {
      SFX.tap();
      if (halfway() && !confirm.is()) { confirm.arm(); vibrate(15); small.textContent = T.startOver; return; }
      confirm.disarm(); small.textContent = hint; go();
    });
    return btn;
  };
  const done = todayDone();
  $('#modes').replaceChildren(
    mode('solo', done ? T.modeOther : T.modeNight, done ? T.modeOtherHint : T.modeNightHint, () => startNight()),
    mode('cpu', T.modeCpu, T.modeCpuHint, () => startDuel('cpu')),
    mode('local', T.modeLocal, T.modeLocalHint, () => startDuel('local')));
}
function toIntro() { clearTimers(); renderModes(); renderResumeSlot(); showScreen('screen-intro'); }

/* ---------------- Play: what the night and the duel share ---------------- */
/** The board takes what the screen leaves over its buttons, so nothing scrolls. */
function fitBoard() {
  const cv = $('#board'), bottom = $('#play-actions').children.length ? 44 + 28 : 0;
  const under = innerHeight < 640 ? 20 : 54; // a short phone gives the board all it can
  // offsetTop, not where it is drawn: the screen slides in as it opens
  let top = 0;
  for (let n = cv; n; n = n.offsetParent) top += n.offsetTop;
  cv.style.height = `${Math.round(Math.max(280, Math.min(640, innerHeight - top - bottom - under)))}px`;
  scene.fit();
}
/** Puts a view on the board. */
function board(view, rule, fresh = true) {
  V = view; P.undo = []; P.busy = false; P.combo = 0; P.shown = -1;
  V.marks = E.beamsOf(V.root).some(bm => bm.hangs.some(x => Math.abs(x.pos) > 1));
  if (!playing()) showScreen('screen-play');
  scene ||= createScene($('#board'), { quiet: QUIET });
  $('#board').setAttribute('aria-label', T.boardLabel);
  $('#rule').textContent = rule; hideCard(); renderActions(); fitBoard();
  scene.set(V, { fresh }); evens(true); hud(); loop();
}
function showCard(title, text, button, go) {
  P.held = true;
  $('#card').replaceChildren(el('div', { role: 'status' }, el('h2', { class: 'display display--sm' }, title), el('p', {}, text),
    el('button', { type: 'button', class: 'btn btn--yellow btn--sm', id: 'btn-card', onClick: () => { SFX.tap(); hideCard(); go?.(); } }, button)));
  $('#card').hidden = false;
}
function hideCard() { P.held = false; $('#card').hidden = true; }

/** Which beams are even now: one that has just become even rings, sparkles and shows what its lanterns hid. */
function evens(silent = false) {
  let n = 0;
  for (const bm of E.beamsOf(V.root)) {
    const was = bm.even, some = bm.hangs.every(x => E.weight(x) > 0);
    bm.even = some && E.torque(bm) === 0 && (!!V.limit || E.full(bm));
    if (bm.even) n++;
    if (!bm.even || was) continue;
    for (const hg of bm.hangs) for (const t of hg.items) if (t) t.hidden = false;
    if (!silent) { SFX.note(2 + n * 2); SFX.note(4 + n * 2, 0.09); scene.burst(bm); vibrate(20); }
  }
  return n;
}
const freeTiles = () => V.tiles.filter(t => !t.hang && !t.gone);
const canMove = t => !P.over && !P.busy && !P.held && !t.gone && (!D || (t.owner === V.turn && !(D.mode === 'cpu' && V.turn === 1)));

function hangTile(t, hg, i, from = null) {
  if (P.over || P.busy || P.held) return;
  const puzzle = !V.limit, moved = t.hang && t.hang !== hg;
  if (puzzle) P.undo.push(snapshot());
  if (t.hang) t.hang.items[t.i] = null;
  hg.items[i] = t; t.hang = hg; t.i = i;
  scene.hung(t, from); SFX.note(Math.max(1, 10 - t.v)); vibrate(12);
  if (moved) burn(E.MOVE);
  if (puzzle) afterPuzzle(); else if (V.wind) afterWind(t); else afterDuel(t);
}
function takeDown(t) { scene.unhung(t); t.hang.items[t.i] = null; t.hang = null; }

let looping = false, before = 0;
function loop() {
  if (looping) return;
  looping = true; before = performance.now();
  const step = ms => {
    if (!playing()) { looping = false; return; }
    // A page left and come back does not lose the time it was away
    const dt = Math.min(0.5, Math.max(0, (ms - before) / 1000)); before = ms;
    if (N && !P.held && !P.over && !document.getElementById('back-guard')) clock(dt);
    scene.frame(ms);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------------- The night ---------------- */
const tile = v => ({ v, kind: 'free' });
/** Tonight's, the same for everyone, is played once; from then on each night is a new one (their seeds never meet a day's). */
function startNight(seed = todayDone() ? 1e6 + Math.floor(Math.random() * 1e8) : E.daySeed()) {
  if (seed === E.daySeed()) remember({ day: seed });
  openNight({ seed, stage: 0, candle: E.CANDLE, max: E.CANDLE, candles: 1, wind: 0, stats: [], now: null });
}
function openNight(saved) {
  begin('solo');
  N = { ...saved, stats: [...saved.stats] };
  scene ||= createScene($('#board'), { quiet: QUIET });
  scene.clearSky(); scene.light([0, 1, 2, 3, 4].map(i => (i < N.stage ? 1 : 0)));
  openStage(N.stage, saved.now);
}
function begin(mode) {
  clearTimers(); N = null; D = null; P.over = false; P.picture = '';
  trackStart({ game: GAME_ID, mode, players: mode === 'local' ? 2 : 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
  try { backGuard().restartWith(() => (mode === 'solo' ? startNight() : startDuel(mode))); } catch (_) { /* the guard is optional here */ }
}
/** Opens part `i` of the night: a chandelier, or the wind (5). `now` is what a saved game had on it. */
function openStage(i, now = null) {
  clearTimers();
  N.stage = i; N.stat = now?.stat || { t: 0, moved: 0, hints: 0 }; P.over = false;
  const quarters = [0, 1, 2, 3, 4].map(q => (q < i ? 1 : 0));
  if (i === E.STAGES) return openWind(now, quarters);
  const m = E.nightLevel(N.seed, i), tiles = m.values.map(tile);
  for (const hg of E.hangsOf(m.root)) for (const t of hg.items) if (t) t.kind = 'fixed';
  if (now) {
    const hangs = E.hangsOf(m.root);
    now.hung.forEach((at, k) => { if (at) { const [h, j] = at; hangs[h].items[j] = tiles[k]; tiles[k].hang = hangs[h]; tiles[k].i = j; } });
    hangs.flatMap(x => x.items).filter(t => t?.fixed).forEach((t, k) => { if (now.known?.[k]) t.hidden = false; });
  }
  board({ root: m.root, tiles, limit: 0, quarters }, T.rules[i]);
  save();
  const card = T.cards[i], read = memory().read || [];
  if (now || !card) return;
  // Each new idea is explained once on this phone; after that, the line over the board is enough
  if (read.includes(i)) { scene.say(card[0]); return; }
  showCard(card[0], card[1], T.go, () => remember({ read: [...read, i] }));
}
/** The state as it is saved after every move. */
function save() {
  if (D) { store.save({ duel: { ...D, turn: V.turn, hands: V.tiles.map(t => [t.v, t.owner, t.slot, !!t.hang]), strings: E.strings(V.root).map(s => s.items.filter(Boolean).map(t => [t.v, t.owner])) }, done: P.over }); return; }
  if (!N) return;
  const hangs = E.hangsOf(V.root), { seed, stage, candle, max, candles, wind, stats, stat } = N;
  const now = V.wind
    ? { stat, left: N.left, draws: N.draws, hand: V.tiles.map(t => t.v), strings: E.strings(V.root).map(s => s.items.filter(Boolean).map(t => t.v)) }
    : { stat, hung: V.tiles.map(t => (t.hang ? [hangs.indexOf(t.hang), t.i] : null)), known: hangs.flatMap(x => x.items).filter(t => t?.fixed).map(t => !t.hidden) };
  store.save({ night: { seed, stage, candle, max, candles, wind, stats, now }, done: P.over && stage === E.STAGES });
}

function burn(n) {
  if (!N || V.wind) return;
  if (n === E.MOVE) N.stat.moved++;
  N.candle = Math.max(0, N.candle - n);
  scene.say(fmt(T.burnt, { n }), { x: scene.size().W - 74, y: 26, color: '#ffc46b' });
}
/** After a move of the night: the candle may have gone out, but nobody is left without seeing the end. */
function candleOut() {
  if (P.over || N.candle > 0) return;
  P.busy = true; SFX.error();
  later(() => showCard(T.candleOut, T.candleOutText, T.lightAnother, () => { N.max = E.nextCandle(N.max); N.candle = N.max; N.candles++; P.busy = false; hud(); save(); }), QUIET ? 0 : 500);
}
function afterPuzzle() {
  evens();
  if (E.solved(V.root)) return chandelierDone();
  if (!freeTiles().length) scene.say(T.notYet);
  settle();
}
const settle = () => { hud(); candleOut(); save(); };

const snapshot = () => V.tiles.map(t => [t, t.hang || null, t.i]);
function undo() {
  if (P.over || P.busy || P.held || !P.undo.length) return;
  const was = P.undo.pop(), before2 = V.tiles.filter(t => t.hang).length;
  V.tiles.forEach(t => { if (t.hang) takeDown(t); });
  was.forEach(([t, hg, i]) => { if (hg) { hg.items[i] = t; t.hang = hg; t.i = i; t.dx = t.dy = 0; } });
  // Undoing takes a lantern down or moves it, and costs the same; putting one back up is free, like hanging it
  if (was.filter(q => q[1]).length <= before2) burn(E.MOVE);
  SFX.flip(); evens(true); settle();
}
function hint() {
  if (P.over || P.busy || P.held || !N || V.limit) return;
  N.stat.hints++; burn(E.HINT);
  let answer = E.solve(V.root, freeTiles().map(t => t.v))[0];
  if (!answer) { // some hang where they do not belong: down they come first, for free
    const whole = E.solve(V.root, V.tiles.map(t => t.v), 1, true)[0];
    for (const [hg, vs] of whole) { const want = [...vs]; hg.items.forEach(t => { if (!t || t.fixed) return; const j = want.indexOf(t.v); if (j < 0) takeDown(t); else want.splice(j, 1); }); }
    answer = E.solve(V.root, freeTiles().map(t => t.v))[0];
    scene.say(T.returned, { y: 60 });
  }
  const [hg, vs] = [...answer].find(([, q]) => q.length), t = freeTiles().find(q => q.v === vs[0]);
  P.undo = []; scene.say(fmt(T.hinted, { v: t.v }));
  hangTile(t, hg, hg.items.indexOf(null)); P.undo = []; hud();
}

function chandelierDone() {
  const i = N.stage;
  P.over = true; N.stats[i] = { ...N.stat, t: Math.round(N.stat.t) };
  // Saved as the next part already: whoever leaves during the lights comes back to it
  store.save({ night: { seed: N.seed, stage: i + 1, candle: N.candle || E.nextCandle(N.max), max: N.max, candles: N.candles, wind: 0, stats: N.stats, now: null }, done: false });
  if (!N.candle) { N.max = E.nextCandle(N.max); N.candle = N.max; N.candles++; }
  scene.spin(); scene.kindle(i); SFX.win(); vibrate([30, 50, 30, 50, 80]); hud();
  E.beamsOf(V.root).forEach((bm, k) => later(() => scene.burst(bm, 14), k * 140));
  later(() => { V.quarters[i] = 1; SFX.note(1); SFX.note(3, 0.08); }, QUIET ? 0 : 1500);
  later(() => scene.leave(), QUIET ? 900 : 3000);
  later(() => openStage(i + 1), QUIET ? 1000 : 3500);
}

/* ---- the wind ---- */
const nextPiece = () => tile(E.windPiece(N.seed, N.draws++));
function openWind(now, quarters) {
  N.left = now?.left ?? E.WIND_S; N.draws = now?.draws ?? 0;
  const root = E.arena();
  if (now) E.strings(root).forEach((s, k) => now.strings[k].forEach((v, i) => { const t = tile(v); s.items[i] = t; t.hang = s; t.i = i; }));
  board({ root, tiles: now ? now.hand.map(tile) : [nextPiece(), nextPiece(), nextPiece()], limit: E.WIND_LIMIT, top: E.WIND_TOP, wind: true, quarters }, T.rules[E.STAGES]);
  save();
  if (now) return pauseWind();
  showCard(...T.cards[5], T.blow, () => { SFX.pass(); hud(); });
}
function pauseWind() { if (V?.wind && !P.over && !P.held) showCard(T.paused, fmt(T.pausedText, { n: Math.ceil(N.left) }), T.keepGoing); }
function clock(dt) {
  N.stat.t += dt;
  if (!V.wind) return;
  N.left -= dt;
  const s = Math.ceil(N.left);
  if (s !== P.shown) { P.shown = s; if (s <= 5 && s > 0) SFX.tick(); hud(); if (s % 5 === 0) save(); }
  if (N.left <= 0) { N.left = 0; nightOver(); }
}
function afterWind(t) {
  const k = V.tiles.indexOf(t);
  V.tiles[k] = nextPiece(); scene.layout();
  if (E.broken(V.root, E.WIND_LIMIT, E.WIND_TOP)) return windFall();
  evens(); hud();
  const low = E.evenLow(V.root);
  if (!low.length) { if (E.strings(V.root).every(s => s.items.every(Boolean))) return windFall(); save(); return; }
  P.busy = true;
  later(() => {
    if (P.over) return;
    for (const bm of low) {
      const n = V.root.even ? 10 : 5;
      N.wind += n; N.candle += n; scene.release(bm); scene.sayAt(bm, fmt(T.gained, { n }));
      for (const hg of bm.hangs) hg.items.fill(null);
    }
    SFX.reveal(); vibrate(25); P.busy = false; evens(true); hud();
    if (E.broken(V.root, E.WIND_LIMIT, E.WIND_TOP)) return windFall();
    save();
  }, 480);
}
/** A fall in the wind costs time, never the night: everything drops and an empty chandelier comes down. */
function windFall() {
  P.busy = true; scene.say(T.fell, { y: scene.size().floor - 60 });
  later(() => { scene.fall(); SFX.hit(); vibrate([60, 30, 120]); }, 300);
  later(() => {
    if (P.over) return;
    N.stat.falls = (N.stat.falls || 0) + 1;
    board({ ...V, root: E.arena(), tiles: V.tiles.map(t => tile(t.v)) }, T.rules[E.STAGES]); save();
  }, 2300);
}
function nightOver() {
  if (P.over) return;
  P.over = true; scene.drag.tile = null; scene.choose(null); hideCard(); hud();
  N.stats[5] = { t: E.WIND_S, wind: N.wind, falls: N.stat.falls || 0 };
  save(); SFX.win(); scene.rise();
  later(finishNight, QUIET ? 600 : 3400);
}

/* ---------------- The duel ---------------- */
function startDuel(mode) {
  const first = memory().first === 0 ? 1 : 0;
  remember({ first });
  const hands = [0, 1].flatMap(o => E.duelHand().map((v, slot) => [v, o, slot, false]));
  openDuel({ mode, first, turn: first, played: 0, hands, strings: [[], [], [], []] });
}
function openDuel(saved) {
  begin(saved.mode);
  D = { mode: saved.mode, first: saved.first, played: saved.played, last: 0 };
  const kind = o => 'ab'[o], root = E.arena();
  E.strings(root).forEach((s, k) => saved.strings[k].forEach(([v, owner], i) => { s.items[i] = { v, kind: kind(owner), owner, hang: s, i }; }));
  const tiles = saved.hands.map(([v, owner, slot, gone]) => ({ v, kind: kind(owner), owner, slot, gone }));
  scene?.clearSky(); scene?.light([0, 0, 0, 0, 0]);
  board({ root, tiles, limit: E.DUEL_LIMIT, top: 0, duel: true, turn: saved.turn, quarters: [0, 0, 0, 0, 0] }, T.duelRule);
  save(); phoneMoves();
}
function afterDuel(t) {
  D.played++; D.last = t.v;
  scene.layout();
  if (E.broken(V.root, E.DUEL_LIMIT)) {
    P.over = true; D.played--; save(); hud();
    later(() => { scene.fall(); SFX.hit(); vibrate([60, 30, 120]); }, 400);
    later(() => finishDuel(1 - V.turn), 2000);
    return;
  }
  evens();
  // The village lights up as the chandelier holds
  V.quarters = V.quarters.map((_, i) => Math.max(0, Math.min(1, D.played / 12 * 5 - i)));
  V.turn = 1 - V.turn;
  if (!freeTiles().some(t => t.owner === V.turn)) { P.over = true; save(); hud(); scene.rise(); SFX.win(); later(() => finishDuel(null), QUIET ? 600 : 3000); return; }
  hud(); save(); phoneMoves();
}
function phoneMoves() {
  if (D.mode !== 'cpu' || V.turn !== 1 || P.over) return;
  P.busy = true;
  later(function think() {
    if (document.getElementById('back-guard')) { later(think, 400); return; }
    const S = E.strings(V.root), hands = [0, 1].map(o => freeTiles().filter(t => t.owner === o).map(t => t.v));
    const [v, k] = E.duelBest({ c: S.map(s => E.weight(s)), n: S.map(s => s.items.filter(Boolean).length), hands, turn: 1 });
    P.busy = false;
    hangTile(freeTiles().find(t => t.owner === 1 && t.v === v), S[k], S[k].items.indexOf(null));
  }, 1000);
}

/* ---------------- The counters and the buttons ---------------- */
function hud() {
  const left = $('#bar-left'), right = $('#bar-right');
  if (D) {
    left.textContent = P.over ? '' : D.mode === 'cpu' ? (V.turn ? T.phoneTurn : T.yourTurn) : V.turn ? T.cyanTurn : T.pinkTurn;
    right.textContent = fmt(T.most, { n: E.DUEL_LIMIT });
    return;
  }
  if (V.wind) left.replaceChildren(el('span', { role: 'img', 'aria-label': fmt(T.secondsLeft, { n: Math.ceil(N.left) }) }, '🍃 ' + fmt(T.seconds, { n: Math.ceil(N.left) })));
  else left.replaceChildren(el('span', { class: 'ln-lights', role: 'img', 'aria-label': fmt(T.stage, { n: N.stage + 1 }) },
    ...[0, 1, 2, 3, 4].map(i => el('i', { class: i < N.stage || (i === N.stage && P.over) ? 'lit' : i === N.stage ? 'now' : '' }, '🏮'))));
  if (!$('#candle')) right.replaceChildren(el('span', { class: 'ln-candle', id: 'candle', role: 'img' }, el('span', { 'aria-hidden': 'true' }, '🕯️'), el('span', { class: 'ln-wax' }, el('span', {})), el('b', {})));
  const candle = $('#candle');
  candle.querySelector('.ln-wax span').style.width = `${Math.min(100, N.candle)}%`; candle.querySelector('b').textContent = String(N.candle);
  candle.setAttribute('aria-label', fmt(T.candle, { n: N.candle })); candle.classList.toggle('low', N.candle <= 20);
  const btn = $('#btn-undo'); if (btn) btn.disabled = !P.undo.length;
}
function renderActions() {
  if (!N || V.wind) { $('#play-actions').replaceChildren(); return; }
  const text = fmt(T.hint, { n: E.HINT }), btn = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-hint' }, text);
  const confirm = createConfirm({ onLapse: () => { btn.textContent = text; } });
  btn.addEventListener('click', () => {
    if (P.over || P.busy || P.held) return;
    SFX.tap();
    if (!confirm.is()) { confirm.arm(); vibrate(15); btn.textContent = fmt(T.hintSure, { n: E.HINT }); return; }
    confirm.disarm(); btn.textContent = text; hint();
  });
  $('#play-actions').replaceChildren(el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-undo', disabled: true, onClick: undo }, T.undo), btn);
}

/* ---------------- The finger: drag a lantern, or tap it and then its place ---------------- */
function bindInput() {
  const cv = $('#board'), at = e => { const r = cv.getBoundingClientRect(), q = e.touches?.[0] || e; return { x: q.clientX - r.left, y: q.clientY - r.top }; };
  const may = t => canMove(t) && (!t.hang || !V.limit);
  let g = null;
  // Takes a hung lantern off the board, by a tap or by letting it go anywhere else
  const down = t => { P.undo.push(snapshot()); takeDown(t); burn(E.MOVE); SFX.flip(); evens(true); };
  const press = e => {
    if (!V || P.over || P.busy || P.held || g) return;
    // A string that fills from the top takes its next one: nothing hung there can be moved
    const p = at(e), t = scene.tileAt(p.x, p.y, may), chosen = scene.chosen();
    if (chosen && !(t && !t.hang)) {
      const o = scene.placeAt(p.x, p.y, 40);
      if (o) { e.preventDefault(); scene.choose(null); hangTile(chosen, o.hg, o.i); return; }
    }
    if (!t) { scene.choose(null); return; }
    e.preventDefault(); SFX.tap();
    g = { t, x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, up: e.touches ? 34 : 0, was: chosen === t };
  };
  const move = e => {
    if (!g) return;
    if (e.cancelable) e.preventDefault();
    const p = at(e);
    if (!g.moved && Math.hypot(p.x - g.x0, p.y - g.y0) > 7) { g.moved = true; scene.choose(null); scene.drag.tile = g.t; }
    if (!g.moved) return;
    scene.drag.vx = p.x - g.x; g.x = p.x; g.y = p.y - g.up; scene.drag.x = g.x; scene.drag.y = g.y;
  };
  const release = () => {
    if (!g) return;
    const { t, moved, was, x, y } = g; g = null; scene.drag.tile = null;
    if (P.over || P.busy || P.held) return;
    if (!moved) { if (!t.hang) scene.choose(was ? null : t); else { down(t); settle(); } return; }
    const o = y < scene.size().floor ? scene.placeAt(x, y, 52, t) : null;
    if (o && t.hang === o.hg && t.i === o.i) return;
    if (o) { hangTile(t, o.hg, o.i, { x, y }); return; }
    if (t.hang) { down(t); settle(); }
    t.x = x; t.y = y;
  };
  cv.addEventListener('touchstart', press, { passive: false }); cv.addEventListener('mousedown', press);
  cv.addEventListener('touchmove', move, { passive: false }); addEventListener('mousemove', move);
  cv.addEventListener('touchend', release); addEventListener('mouseup', release);
  cv.addEventListener('touchcancel', () => { g = null; scene.drag.tile = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing() && !P.over) { g = null; scene.drag.tile = null; pauseWind(); save(); } });
  addEventListener('resize', () => { if (playing()) fitBoard(); });
}

/* ---------------- Result (C-19, C-22) ---------------- */
const URL_GAME = `${SITIO}labs/lanterns/`;
function finishNight() {
  const total = N.candle, time = N.stats.reduce((s, q) => s + q.t, 0), was = memory().best || 0, newBest = total > was;
  if (newBest) remember({ best: total, at: Date.now() });
  trackFinish({ detalle: `${total} (viento ${N.wind}, velas ${N.candles}) · ${N.stats.map((q, i) => (i < 5 ? `${mmss(q.t * 1000)}/${q.moved}m/${q.hints}p` : `${q.falls} caídas`)).join(' · ')}` });
  scene.clearSky(); scene.light([1, 1, 1, 1, 1]); P.picture = scene.picture();
  const level = total >= 130 ? 3 : total >= 100 ? 2 : total >= 60 ? 1 : 0, gap = was - total;
  const mode = changeMode(), detail = nightTable();
  const table = bloqueTabla({ tabla: GAME_ID, titulo: RANKING_TITLE, entrar: false, alTocar: () => SFX.tap() });
  $('#screen-result').replaceChildren(...[
    // The hero (C-22): the lit village in the icon's place, the verdict, the light and one line of facts. The record is
    // said once (C-19): here for whoever has no profile, by avisoPartida (from the ranking) for whoever has one
    el('div', { class: 'result-hero' },
      el('img', { class: 'ln-picture', id: 'village', src: P.picture, alt: T.pictureAlt }),
      el('div', { class: 'display display--md', id: 'result-title' }, T.verdict[level]),
      el('div', { class: 'score-big', id: 'result-score' }, String(total)),
      el('p', { class: 'muted', id: 'result-how', style: 'margin:0' }, fmt(T.summary, { candle: total - N.wind, wind: N.wind, t: mmss(time * 1000) })),
      leerYo() ? null : newBest ? el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest)
        : gap > 0 && gap <= 30 ? el('p', { class: 'ln-near', id: 'near-best' }, fmt(T.short, { n: gap })) : null),
    avisoPartida({ juego: GAME_ID, s: total, ms: time * 1000, alAnotar: () => table.recargar(), alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); startNight(); } }, T.again),
      botonResultadoSolo({
        bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title,
        puntaje: String(total), tiempo: mmss(time * 1000), tarjeta: E.card(N.stats), foto: P.picture, url: URL_GAME, alTocar: () => SFX.tap(),
      })),
    mode, salidasFin('lab', { lang, raiz: '../../' }),
    detail,
    // The game's ranking after the exits (C-22)
    table,
  ].filter(Boolean));
  if (newBest) confetti();
  showScreen('screen-result');
  compactResult({ screen: $('#screen-result'), mode, detail });
}
const changeMode = () => el('button', { class: 'btn btn--ghost', id: 'btn-mode', onClick: () => { SFX.tap(); toIntro(); } }, T.changeMode);
/** How the night went, part by part, folded. */
const nightTable = () => el('details', { class: 'panel', id: 'night-detail' }, el('summary', {}, T.detail),
  el('table', { class: 'ln-table' },
    el('thead', {}, el('tr', {}, ...[T.part, T.time, T.moved, T.hints].map(x => el('th', {}, x)))),
    el('tbody', {}, ...N.stats.map((q, i) => el('tr', {}, el('td', {}, i < 5 ? fmt(T.partN, { n: i + 1 }) : T.wind), el('td', {}, mmss(q.t * 1000)),
      ...(i < 5 ? [el('td', {}, String(q.moved)), el('td', {}, String(q.hints))] : [el('td', { colspan: 2 }, fmt(T.windGot, { n: q.wind }))]))))));

/** `winner`: 0, 1 or null for a draw. */
function finishDuel(winner) {
  const { mode, played, last } = D, cpu = mode === 'cpu', names = [T.pink, T.cyan];
  const title = winner == null ? T.draw : cpu ? (winner ? T.phoneWins : T.youWin) : winner ? T.cyanWins : T.pinkWins;
  const modeBtn = changeMode();
  // Why it ended: whose lantern brought it down
  const line = winner == null ? T.drawLine : fmt(cpu ? (winner ? T.fellYours : T.fellPhone) : T.fellBy, { v: last, who: names[1 - winner] });
  // Shared, it is read by someone else: against the phone the player speaks in the first person
  const told = cpu && winner != null ? (winner ? ['🏮 ' + T.shareLost, fmt(T.fellMine, { v: last })] : ['🏆 ' + T.shareWon, line]) : [(winner == null ? '🏮 ' : '🏆 ') + title, line];
  trackFinish({ ganador: winner == null ? '' : cpu ? (winner ? 'cpu' : 'jugador') : names[winner], detalle: `${played} farolitos` });
  $('#screen-result').replaceChildren(
    el('div', { class: 'result-hero' },
      el('span', { class: 'trophy' }, winner == null || (cpu && winner) ? '🏮' : '🏆'),
      el('div', { class: 'display display--md', id: 'result-title' }, title),
      el('p', { class: 'muted', id: 'result-how', style: 'margin:0' }, line)),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); startDuel(mode); } }, T.rematch),
      botonCompartir({
        rotulo: T.shareLabel, id: 'btn-share', alTocar: () => SFX.tap(), avisos: { copied: C.shareCopied, downloaded: C.shareDownloaded },
        armar: async () => ({ titulo: T.title, url: URL_GAME, texto: result({ head: { emoji: manifest.emoji, title: T.title, context: T.shareDuel }, tagline: taglineLine(manifest.tagline, lang), lines: told }) }),
      })),
    modeBtn, salidasFin('lab', { lang, raiz: '../../' }));
  // Against the phone the win counts for whoever is signed in; two on one phone play as colours, with no names to count
  if (cpu) finDePartida({ juego: GAME_ID, modo: 'cpu', rol: 'a', ganadores: winner == null ? [] : ['ab'[winner]], nombres: { a: '', b: '' }, alTocar: () => SFX.tap() });
  if (winner === 0 || !cpu) confetti();
  showScreen('screen-result');
  compactResult({ screen: $('#screen-result'), mode: modeBtn });
}

/* ---------------- The cover's stage (C-22) ----------------
 * Chandeliers that solve themselves and light the village quarter by quarter, with the game's own rules and drawing. Only
 * while the cover shows and the page is in sight; under reduced motion, one still chandelier, solved. */
function playDemo() {
  const demo = createScene($('#demo'), { quiet: QUIET, demo: true }), quarters = [0, 0, 0, 0, 0];
  let view = null, n = 0, next = 0, done = 0, todo = [];
  const open = () => {
    const m = E.nightLevel(77 + n % 5, n % 2);
    view = { root: m.root, tiles: m.values.map(tile), limit: 0, marks: false, quarters };
    for (const hg of E.hangsOf(m.root)) for (const t of hg.items) if (t) t.kind = 'fixed';
    todo = [...E.solve(m.root, m.values)[0]].flatMap(([hg, vs]) => vs.map(v => [hg, v])); done = 0;
    demo.set(view);
  };
  const hangOne = () => {
    const [hg, v] = todo.shift(), t = view.tiles.find(q => !q.hang && q.v === v), i = hg.items.indexOf(null);
    hg.items[i] = t; t.hang = hg; t.i = i; demo.hung(t);
    for (const bm of E.beamsOf(view.root)) { const was = bm.even; bm.even = E.full(bm) && E.torque(bm) === 0; if (bm.even && !was) demo.burst(bm, 8); }
  };
  open(); demo.fit();
  addEventListener('resize', () => demo.fit());
  if (QUIET) { while (todo.length) hangOne(); quarters.fill(1); demo.frame(50); return; }
  hangOne(); quarters[0] = 1; demo.light(quarters); // the idea shows from the first look
  const frame = ms => {
    requestAnimationFrame(frame);
    if (document.hidden || !$('#screen-intro').classList.contains('active')) return;
    if (ms > next) {
      next = ms + 850;
      if (todo.length) hangOne();
      else if (!done) { done = ms; demo.spin(); demo.kindle(++n % 5); setTimeout(() => { if (n % 5 === 0) quarters.fill(0); quarters[n % 5] = 1; }, 1500); }
      else if (ms - done > 3000) open();
    }
    demo.frame(ms);
  };
  requestAnimationFrame(frame);
}

/* ---------------- Start ---------------- */
function init() {
  document.documentElement.lang = lang;
  document.title = T.docTitle;
  applyStatic(T);
  $('#lang-slot').append(coverLangToggle());
  $('#sound-slot').append(soundToggle());
  initSound();
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
  renderModes();
  $('#rk-slot').append(bloqueTabla({ tabla: GAME_ID, titulo: RANKING_TITLE, alTocar: () => SFX.tap() }), bloqueVictorias({ juego: GAME_ID, nombre: T.title, alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  bindInput();
  renderResumeSlot();
  playDemo();
}

/** The next lantern of the answer and where it goes, hung as a finger would (the end-to-end tests). */
function solveOne() {
  const answer = E.solve(V.root, freeTiles().map(t => t.v))[0], next = answer && [...answer].find(([, vs]) => vs.length);
  if (!next) return false;
  hangTile(freeTiles().find(t => t.v === next[1][0]), next[0], next[0].items.indexOf(null));
  return true;
}
// The hook for the end-to-end tests (C-14): the state, a night or a duel from a seed, and a player that knows the answer
window.__lanterns = {
  night: () => N, duel: () => D, view: () => V, busy: () => P.busy, over: () => P.over, held: () => P.held, scene: () => scene,
  startNight, startDuel, openStage, solveOne, hangTile, nightOver, setTurn: t => { V.turn = t; hud(); },
  finishDuel: (winner, v = 7) => { D.last = v; finishDuel(winner); },
  /** Goes straight to the result of a night: `stats` as finished, with this candle. */
  result: (candle = 84, wind = 35) => { startNight(77); N.stats = [0, 1, 2, 3, 4].map(i => ({ t: 30 + i * 12, moved: i % 2, hints: i === 3 ? 1 : 0 })); N.stage = 5; N.wind = wind; N.candle = candle + wind; N.stats[5] = { t: 60, wind, falls: 1 }; P.over = true; clearTimers(); finishNight(); },
};
init();
