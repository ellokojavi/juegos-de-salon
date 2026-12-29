/**
 * Faroles (Lanterns): state machine and screens (C-2), the only file that touches the DOM with scene.js, which draws
 * the chandelier and the village. The rules are in engine.js, the texts in rules.js. Screens: intro → play → result.
 * A night is four minutes to even as many of its eight chandeliers as one can, each another way to play; the duel is against the phone or for two on one phone.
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
// The night's own table: those before (`lanterns`, `lanterns_night`) were of other scales and easier chandeliers
const VARIANT = 'race', TABLE = `${GAME_ID}_${VARIANT}`;
const RANKING_TITLE = (C.rk?.titleOf || '{game}').replace('{game}', T.title);

/** What this phone remembers: the best night (`race`, of today's chandeliers; `best` and `night` were of easier ones), the day of the last night of the day it began, what it was taught, who began the last duel. */
const memory = () => { try { return JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}; } catch (_) { return {}; } };
const remember = more => { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...memory(), ...more })); } catch (_) { /* no storage */ } };
const halfway = () => { const g = store.load(); return g && !g.done && (g.night?.levels === E.LEVELS || g.duel) ? g : null; };

/** The night in play (null in a duel) and the chandelier on the board, which scene.js draws. */
let N = null, V = null;
/** The board's own state: `busy` while something falls or the phone thinks, `held` under a card, `over` once it ended. */
const P = { busy: false, held: false, over: true, undo: [], picture: '', finale: false, shown: -1 };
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
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); if (saved.night) openNight(saved.night, true); else openDuel(saved.duel); } }, T.resume),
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
  V = view; P.undo = []; P.busy = false;
  V.marks = E.beamsOf(V.root).some(bm => bm.hangs.some(x => Math.abs(x.pos) > 1));
  if (!playing()) showScreen('screen-play');
  scene ||= createScene($('#board'), { quiet: QUIET });
  $('#board').setAttribute('aria-label', T.boardLabel);
  $('#rule').style.minHeight = ''; $('#rule').textContent = rule; hideCard(); renderActions(); fitBoard();
  scene.set(V, { fresh }); evens(true); hud(); loop();
}
function showCard(title, text, button, go, picture = null) {
  P.held = true;
  $('#card').replaceChildren(el('div', { role: 'status' }, picture, el('h2', { class: 'display display--sm' }, title), el('p', {}, text),
    el('button', { type: 'button', class: 'btn btn--yellow btn--sm', id: 'btn-card', onClick: () => { SFX.tap(); hideCard(); go?.(); } }, button)));
  $('#card').hidden = false;
}
function hideCard() { P.held = false; $('#card').hidden = true; $('#card').classList.remove('ln-blind'); }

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
  const puzzle = !V.limit, other = hg.items[i], was = t.hang && [t.hang, t.i], seat = was && scene.placeOf(...was);
  if (other && (other === t || other.fixed || !puzzle)) return;
  if (puzzle) P.undo.push(snapshot());
  if (other) takeDown(other);
  if (was) was[0].items[was[1]] = null;
  hg.items[i] = t; t.hang = hg; t.i = i;
  // Dropped on another one, they change places; from the tray, that one goes down
  if (other && was) { was[0].items[was[1]] = other; other.hang = was[0]; other.i = was[1]; scene.hung(other); }
  scene.hung(t, from || (seat && { x: seat[0], y: seat[1] })); SFX.note(Math.max(1, 10 - t.v)); vibrate(12);
  if (puzzle) afterPuzzle(); else afterDuel(t);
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
    if (N && !P.held && !P.over && !P.busy && !document.getElementById('back-guard')) clock(dt);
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
  openNight({ levels: E.LEVELS, seed, stage: 0, points: 0, left: E.NIGHT_S, last: 0, stats: [], now: null });
}
function openNight(saved, resumed = false) {
  begin('solo');
  N = { ...saved, stats: [...saved.stats] };
  scene ||= createScene($('#board'), { quiet: QUIET });
  scene.clearSky(); scene.light([0, 1, 2, 3].map(i => (i < N.stage ? 1 : 0)));
  openStage(N.stage, saved.now, resumed);
}
function begin(mode) {
  clearTimers(); N = null; D = null; P.over = false; P.finale = false; P.picture = '';
  trackStart({ game: GAME_ID, mode, players: mode === 'local' ? 2 : 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
  try { backGuard().restartWith(() => (mode === 'solo' ? startNight() : startDuel(mode))); } catch (_) { /* the guard is optional here */ }
}
/** Opens chandelier `i` of the night. `now` is what a saved game had on it. */
function openStage(i, now = null, resumed = false) {
  clearTimers();
  N.stage = i; N.stat = now?.stat || { t: 0, hints: 0 }; P.over = false;
  const quarters = [0, 1, 2, 3].map(q => (q < i ? 1 : 0)), { id } = E.NIGHT[i], way = T.ways[id];
  const m = E.nightLevel(N.seed, i), tiles = m.values.map(tile);
  for (const hg of E.hangsOf(m.root)) for (const t of hg.items) if (t) t.kind = 'fixed';
  const at0 = now?.hung || m.start;
  if (at0) {
    const hangs = E.hangsOf(m.root);
    at0.forEach((at, k) => { if (at) { const [h, j] = at; hangs[h].items[j] = tiles[k]; tiles[k].hang = hangs[h]; tiles[k].i = j; } });
    hangs.flatMap(x => x.items).filter(t => t?.fixed).forEach((t, k) => { if (now?.known?.[k]) t.hidden = false; });
  }
  board({ root: m.root, tiles, limit: 0, quarters, floats: Math.max(0, i - 4), silent: !!E.NIGHT[i].silent }, way.rule);
  save();
  const known = memory().read || [], learn = what => remember({ read: [...known, what] });
  if (!i && !now && !known.includes('hand')) { showHow(() => learn('hand')); return; }
  // A new way to play is shown once on this phone, with the clock stopped; after that, its name and the line over the board
  if (way.text && !known.includes(id)) { showIdea(id, () => learn(id)); return; }
  if (resumed) pause(); else if (i) scene.say(`${i + 1}. ${way.title}`);
}
/** The state as it is saved after every move. */
function save() {
  if (D) { store.save({ duel: { ...D, turn: V.turn, hands: V.tiles.map(t => [t.v, t.owner, t.slot, !!t.hang]), strings: E.strings(V.root).map(s => s.items.filter(Boolean).map(t => [t.v, t.owner])) }, done: P.over }); return; }
  if (!N) return;
  const hangs = E.hangsOf(V.root), { seed, stage, points, left, last, stats, stat } = N;
  const now = { stat, hung: V.tiles.map(t => (t.hang ? [hangs.indexOf(t.hang), t.i] : null)), known: hangs.flatMap(x => x.items).filter(t => t?.fixed).map(t => !t.hidden) };
  store.save({ night: { levels: E.LEVELS, seed, stage, points, left, last, stats, now }, done: false });
}

/** The night's four minutes: they run while there is something to do (not under a card, a hand that teaches or the lights of a win). */
function clock(dt) {
  N.stat.t += dt; N.left -= dt;
  const s = Math.ceil(N.left);
  if (s !== P.shown) { P.shown = s; if (s <= 10 && s > 0) SFX.tick(); hud(); if (s % 5 === 0) save(); }
  if (N.left <= 0) timeUp();
}
/** The clock stops under a card that covers the board: nobody thinks for free. */
function pause() { if (N && !P.over && !P.held && !P.busy) { showCard(T.paused, fmt(T.pausedText, { t: mmss(N.left * 1000) }), T.keepGoing); $('#card').classList.add('ln-blind'); } }
/** The first time on this phone, a hand hangs the lantern that evens the low beam: the whole game in two seconds. */
function showHow(done) {
  const [hg, vs] = [...E.solve(V.root, V.tiles.map(t => t.v))[0]].find(([h]) => E.beamsOf(V.root)[0].hangs.includes(h) && h.items.includes(null));
  const t = V.tiles.find(q => q.v === vs[0]), i = hg.items.indexOf(null), d = scene.drag;
  const finish = () => { d.tile = null; d.hand = false; P.busy = false; hangTile(t, hg, i, QUIET ? null : { x: d.x, y: d.y }); P.undo = []; hud(); done(); scene.say(T.nowYou); };
  P.busy = true;
  if (QUIET) { later(finish, 600); return; }
  later(() => {
    const start = performance.now(), x0 = t.x, y0 = t.y;
    const go = ms => {
      if (V.tiles.indexOf(t) < 0 || !playing()) { d.hand = false; return; }
      const e = Math.min(1, Math.max(0, (ms - start - 500) / 1500)), z = e * e * (3 - 2 * e), [x, y] = scene.placeOf(hg, i);
      d.tile = t; d.hand = true; d.x = x0 + (x - x0) * z; d.y = y0 + (y - y0) * z;
      if (e < 1) requestAnimationFrame(go); else later(finish, 200);
    };
    requestAnimationFrame(go);
  }, 900);
}
/** A new way to play, on a card with a small chandelier that shows it, over and over. */
function showIdea(id, done) {
  const { title, text } = T.ways[id], cv = el('canvas', {});
  showCard(title, text, T.go, done, el('div', { class: 'ln-demo ln-idea', 'aria-hidden': 'true' }, cv));
  const small = createScene(cv, { quiet: QUIET, demo: true, sums: true, shelf: id === 'spare' });
  const open = () => {
    const { root, tray, move } = E.example(id), tiles = tray.map(tile), [v, h, n] = move, t = tiles.find(q => q.v === v), hg = root.hangs[h];
    const put = (q, x, i) => { x.items[i] = q; q.hang = x; q.i = i; };
    // Changed places: both are up, each in the other's
    if (id === 'mixed') { put(tiles[0], root.hangs[0], 0); put(t, root.hangs[1], 0); }
    small.set({ root, tiles, limit: 0, marks: id === 'far', silent: id === 'silent', quarters: [0, 0, 0, 0] });
    return () => {
      if (id === 'mixed') { const a = small.placeOf(root.hangs[0], 0), b = small.placeOf(root.hangs[1], 0); put(tiles[0], root.hangs[1], 0); put(t, hg, n); small.hung(tiles[0], { x: a[0], y: a[1] }); small.hung(t, { x: b[0], y: b[1] }); }
      else { put(t, hg, n); small.hung(t); }
      root.even = true; root.hangs.forEach(x => x.items.forEach(q => { q.hidden = false; })); small.burst(root, 8);
    };
  };
  let hang = open(), next = 0, up = false;
  small.fit();
  if (QUIET) { small.frame(50); return; }
  const frame = ms => {
    if (!cv.isConnected) return;
    requestAnimationFrame(frame);
    next ||= ms + 2300;
    if (ms > next) { if (up) hang = open(); else hang(); up = !up; next = ms + (up ? 1900 : 2300); }
    small.frame(ms);
  };
  requestAnimationFrame(frame);
}
function afterPuzzle() {
  evens();
  if (E.solved(V.root)) return chandelierDone();
  if (E.full(V.root)) scene.say(T.notYet);
  settle();
}
const settle = () => { hud(); save(); };

const snapshot = () => V.tiles.map(t => [t, t.hang || null, t.i]);
function undo() {
  if (P.over || P.busy || P.held || !P.undo.length) return;
  const was = P.undo.pop();
  V.tiles.forEach(t => { if (t.hang) takeDown(t); });
  was.forEach(([t, hg, i]) => { if (hg) { hg.items[i] = t; t.hang = hg; t.i = i; t.dx = t.dy = 0; } });
  SFX.flip(); evens(true); settle();
}
function hint() {
  if (P.over || P.busy || P.held || !N) return;
  N.stat.hints++; N.left = Math.max(1, N.left - E.HINT_S); scene.say(fmt(T.burnt, { n: E.HINT_S }), { x: scene.size().W / 2, y: 26, color: '#ffc46b' });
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
  const i = N.stage, last = i === E.STAGES - 1;
  P.over = true; N.stats[i] = { t: Math.round(N.stat.t), hints: N.stat.hints, done: true };
  N.points += E.WORTH[i]; N.last = E.NIGHT_S - N.left;
  // Saved as the next one already: whoever leaves during the lights comes back to it
  store.save({ night: { levels: E.LEVELS, seed: N.seed, stage: last ? i : i + 1, points: N.points, left: N.left, last: N.last, stats: N.stats, now: null }, done: last });
  scene.spin(); scene.kindle(i); SFX.win(); vibrate([30, 50, 30, 50, 80]); hud();
  scene.say(fmt(T.gained, { n: E.WORTH[i] }), { y: 60, color: '#ffd23f' });
  E.beamsOf(V.root).forEach((bm, k) => later(() => scene.burst(bm, 14), k * 110));
  later(() => { if (i < 4) V.quarters[i] = 1; else V.floats = i - 3; SFX.note(1); SFX.note(i === 3 ? 5 : 3, 0.08); }, QUIET ? 0 : 1000);
  if (last) { later(() => theEnd(T.allDone), 1700); return; }
  later(() => scene.leave(), QUIET ? 900 : 1700);
  later(() => openStage(i + 1), QUIET ? 1000 : 2150);
}
/** The four minutes are over, with whatever hangs on the board. */
function timeUp() {
  N.left = 0; P.over = true; scene.drag.tile = null; scene.choose(null); hideCard();
  const half = E.partial(V.root, N.stage);
  N.points += half; N.stats[N.stage] = { t: Math.round(N.stat.t), hints: N.stat.hints, done: false, half };
  if (half) scene.say(fmt(T.halfway, { n: half }), { y: 60, color: '#ffd23f' });
  store.save({ night: { levels: E.LEVELS, seed: N.seed }, done: true });
  SFX.timeUp(); vibrate([80, 40, 80]); hud(); theEnd(T.timeUp);
}
/** The end of the night: the chandelier lets its lanterns go over what was lit, with a firework for each one solved, and the bell if the tower is lit. A tap goes on to the result. */
function theEnd(words) {
  const solved = N.stats.filter(q => q?.done).length, line = $('#rule');
  // The line over the board says it, in the same room, so that nothing moves
  P.finale = true; line.style.minHeight = `${line.offsetHeight}px`; line.textContent = words;
  if (QUIET) { later(finishNight, 1200); return; }
  if (solved > 3) for (let k = 0; k < 3; k++) later(() => { SFX.note(1); SFX.note(5, 0.05); vibrate(40); }, 500 + k * 750);
  later(() => scene.rise(), 700);
  for (let k = 0; k < solved; k++) later(() => { scene.firework(); SFX.note(6 + k % 4); }, 1300 + k * 380);
  later(finishNight, 4300 + Math.max(0, solved - 4) * 380);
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
  scene?.clearSky(); scene?.light([0, 0, 0, 0]);
  board({ root, tiles, limit: E.DUEL_LIMIT, duel: true, turn: saved.turn, quarters: [0, 0, 0, 0] }, T.duelRule);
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
  V.quarters = V.quarters.map((_, i) => Math.max(0, Math.min(1, D.played / 12 * 4 - i)));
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
  $('#bar-mid').hidden = !!D;
  if (D) {
    left.textContent = P.over ? '' : D.mode === 'cpu' ? (V.turn ? T.phoneTurn : T.yourTurn) : V.turn ? T.cyanTurn : T.pinkTurn;
    right.textContent = fmt(T.falls, { n: E.DUEL_LIMIT + 1 });
    return;
  }
  left.replaceChildren(el('span', { role: 'img', 'aria-label': fmt(T.stage, { n: N.stage + 1 }) }, `🏮 ${N.stage + 1}/${E.STAGES}`));
  const mid = $('#bar-mid'); mid.textContent = `⏱ ${mmss(Math.ceil(N.left) * 1000)}`; mid.classList.toggle('low', N.left <= 30);
  right.textContent = fmt(T.points, { n: N.points });
  const btn = $('#btn-undo'); if (btn) btn.disabled = !P.undo.length;
}
function renderActions() {
  if (!N) { $('#play-actions').replaceChildren(); return; }
  const text = fmt(T.hint, { n: E.HINT_S }), btn = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-hint' }, text);
  const confirm = createConfirm({ onLapse: () => { btn.textContent = text; } });
  btn.addEventListener('click', () => {
    if (P.over || P.busy || P.held) return;
    SFX.tap();
    if (!confirm.is()) { confirm.arm(); vibrate(15); btn.textContent = fmt(T.hintSure, { n: E.HINT_S }); return; }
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
  const down = t => { P.undo.push(snapshot()); takeDown(t); SFX.flip(); evens(true); };
  const press = e => {
    // The end can be cut short, once the tower is lit
    if (P.finale) { e.preventDefault(); finishNight(); return; }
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
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing() && !P.over) { g = null; if (!P.busy) scene.drag.tile = null; pause(); save(); } });
  addEventListener('resize', () => { if (playing()) fitBoard(); });
}

/* ---------------- Result (C-19, C-22) ---------------- */
const URL_GAME = `${SITIO}labs/lanterns/`;
function finishNight() {
  clearTimers(); P.finale = false;
  const total = N.points, solved = N.stats.filter(q => q?.done).length, hints = N.stats.reduce((s, q) => s + q.hints, 0), was = memory().race || 0, newBest = total > was;
  if (newBest) remember({ race: total, at: Date.now() });
  // The panel keeps 40 characters: the points, how many were solved and the seconds of each
  trackFinish({ detalle: `${total} ${solved}/${E.STAGES} ${N.stats.map(q => q.t).join(' ')}` });
  scene.clearSky(); P.picture = scene.picture();
  const level = solved > 6 ? 3 : solved > 4 ? 2 : solved > 2 ? 1 : 0, gap = was - total;
  const mode = changeMode(), detail = nightTable();
  const table = bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, entrar: false, alTocar: () => SFX.tap() });
  $('#screen-result').replaceChildren(...[
    // The hero (C-22): the lit village in the icon's place, the verdict, the points and one line of facts. The record is
    // said once (C-19): here for whoever has no profile, by avisoPartida (from the ranking) for whoever has one
    el('div', { class: 'result-hero' },
      el('img', { class: 'ln-picture', id: 'village', src: P.picture, alt: T.pictureAlt }),
      el('div', { class: 'display display--md', id: 'result-title' }, T.verdict[level]),
      el('div', { class: 'score-big', id: 'result-score' }, String(total), el('small', {}, '/100')),
      el('p', { class: 'muted', id: 'result-how', style: 'margin:0' }, fmt(T.summary, { n: solved, h: hints, t: mmss(N.last * 1000) })),
      leerYo() ? null : newBest ? el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest)
        : gap > 0 && gap <= 15 ? el('p', { class: 'ln-near', id: 'near-best' }, fmt(T.short, { n: gap })) : null),
    avisoPartida({ juego: GAME_ID, variante: VARIANT, s: total, ms: Math.round(N.last * 1000), alAnotar: () => table.recargar(), alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); startNight(); } }, T.again),
      botonResultadoSolo({
        bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title,
        puntaje: `${total}/100`, tiempo: '', tarjeta: E.card(N.stats), foto: P.picture, url: URL_GAME, alTocar: () => SFX.tap(),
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
    el('thead', {}, el('tr', {}, ...[T.part, T.time, T.gotPoints].map(x => el('th', {}, x)))),
    el('tbody', {}, ...N.stats.map((q, i) => el('tr', {}, ...[`${i + 1}. ${T.ways[E.NIGHT[i].id].title}`, mmss(q.t * 1000), q.done || q.half ? `+${q.done ? E.WORTH[i] : q.half}` : '–'].map(x => el('td', {}, x)))))));

/** `winner`: 0, 1 or null for a draw. */
function finishDuel(winner) {
  const { mode, played, last } = D, cpu = mode === 'cpu', names = [T.pink, T.cyan];
  const title = winner == null ? T.draw : cpu ? (winner ? T.phoneWins : T.youWin) : winner ? T.cyanWins : T.pinkWins;
  const modeBtn = changeMode();
  // Why it ended: whose lantern brought it down
  const line = winner == null ? T.drawLine : fmt(cpu ? (winner ? T.fellYours : T.fellPhone) : T.fellBy, { v: last, who: names[1 - winner] });
  // Shared, it is read by someone else: against the phone the player speaks in the first person
  const told = cpu && winner != null ? (winner ? ['🏮 ' + T.shareLost, fmt(T.fellMine, { v: last })] : ['🏆 ' + T.shareWon, line]) : [(winner == null ? '🏮 ' : '🏆 ') + title, line];
  trackFinish({ ganador: winner == null ? '' : cpu ? (winner ? 'cpu' : 'jugador') : names[winner], detalle: `${played} faroles` });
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
  const demo = createScene($('#demo'), { quiet: QUIET, demo: true }), quarters = [0, 0, 0, 0];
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
      else if (!done) { done = ms; demo.spin(); demo.kindle(++n % 4); setTimeout(() => { if (n % 4 === 0) quarters.fill(0); quarters[n % 4] = 1; }, 1500); }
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
  $('#rk-slot').append(bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, alTocar: () => SFX.tap() }), bloqueVictorias({ juego: GAME_ID, nombre: T.title, alTocar: () => SFX.tap() }));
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
  startNight, startDuel, openStage, solveOne, hangTile, setTurn: t => { V.turn = t; hud(); },
  finishDuel: (winner, v = 7) => { D.last = v; finishDuel(winner); },
  timeUp, pause,
  /** Goes straight to the result of a night with `n` solved. */
  result: (n = 5) => { startNight(77); clearTimers(); N.stats = Array.from({ length: n + 1 }, (_, i) => ({ t: 17 + i * 11, hints: i === 3 ? 1 : 0, done: i < n })); N.points = E.WORTH.slice(0, n).reduce((s, x) => s + x, 0); N.last = 200; N.left = 0; V.quarters = [1, 1, 1, 1]; scene.light(V.quarters); P.over = true; store.clear(); finishNight(); },
};
init();
