/**
 * Culebrita (Snake): state machine and screens (C-2), the only file that touches the DOM with scene.js, which draws
 * the garden. The rules are in engine.js, the texts in rules.js. Screens: intro → play → result.
 * The snake waits for the first swipe, after a crash and after a pause; the game is saved as it goes and resumed in
 * pause (C-6). Lab only (D-395).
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
import { leerYo } from '../../assets/js/jugador.js';
import { createConfirm } from '../../assets/js/confirm-tap.js';
import { backGuard } from '../../assets/js/back-guard.js';
import { mmss } from '../../assets/js/time-format.js';
import { GAME_ID, LOCALES } from './rules.js';
import * as E from './engine.js';
import { createScene, cssHue } from './scene.js';
import { createSwipes, canRetake, aboutToCrash, graceMs } from './controls.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../../assets/js/manifests/labs/snake.js';

// Counts the visit on load, even if nobody plays (D-208)
trackVisit();

const store = createSessionStore(GAME_ID, { ttl: 48 * 60 * 60 * 1000 });
const RECORD_KEY = `juegos-de-salon:${GAME_ID}:record-solo`;
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const T = L.ui;
const C = COMMON[lang] || COMMON.es;
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
const QUIET = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const RANKING_TITLE = (C.rk?.titleOf || '{game}').replace('{game}', T.title);

/** The game in play. `phase`: 'wait' (for a swipe), 'run', 'crash' (being drawn), 'pause', 'end'. */
const P = { state: null, phase: 'end', turns: [], last: null, next: 0, ms: 0, since: 0, ended: true, timer: 0, tipUntil: 0, bestBefore: 0, picture: '' };
const elapsed = () => P.ms + (P.since ? performance.now() - P.since : 0);
const holdClock = () => { P.ms = elapsed(); P.since = 0; };
const save = () => store.save({ state: P.state, ms: elapsed(), done: !!P.state.over || P.ended });
const readBest = () => { try { return +(JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}).best || 0; } catch (_) { return 0; } };
const writeBest = best => { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ best, at: Date.now() })); } catch (_) { /* no storage */ } };
const halfway = () => { const g = store.load(); return g && !g.done && g.state?.snake?.length ? g : null; };

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
}
const playing = () => $('#screen-play').classList.contains('active');

/* ---------------- Intro ---------------- */
function renderResumeSlot() {
  const slot = $('#resume-slot'), saved = halfway();
  slot.replaceChildren();
  if (!saved) return;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); play(saved); } }, T.resume),
      el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete),
    )));
}
/** Empezar asks first over a game left halfway (two taps, U-15). */
function renderStart() {
  const btn = $('#btn-start'), label = el('span', {}, T.start);
  btn.replaceChildren(el('img', { class: 'sk-icon', src: 'icon.svg', alt: '' }), label);
  const confirm = createConfirm({ onLapse: () => { label.textContent = T.start; } });
  btn.onclick = () => {
    if (halfway() && !confirm.is()) { confirm.arm(); SFX.tap(); vibrate(15); label.textContent = T.startOver; return; }
    confirm.disarm(); label.textContent = T.start;
    SFX.tap(); start();
  };
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
}

/* ---------------- Play ---------------- */
let scene = null;
const start = (seed = Math.random().toString(36).slice(2, 10)) => play({ state: E.newGame(seed), ms: 0 });

function play({ state, ms }) {
  clearTimeout(P.timer);
  Object.assign(P, { state, ms: ms || 0, since: 0, ended: false, turns: [], tipUntil: 0, later: '', picture: '', bestBefore: readBest() });
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
  try { backGuard().restartWith(() => start()); } catch (_) { /* the guard is optional here */ }
  renderActions();
  showScreen('screen-play');
  scene ||= createScene($('#garden'), { quiet: QUIET });
  scene.set(P.state); scene.fit();
  $('#garden').setAttribute('aria-label', T.boardLabel);
  drawHud(true);
  save();
  waitForSwipe(TOUCH ? T.goTouch : T.goKeys, T.goSmall);
  loop();
}

function renderActions() {
  const pause = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-pause', onClick: () => { SFX.tap(); if (P.phase === 'run') pauseGame(); } }, T.pause);
  const giveUp = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-give-up' }, T.giveUp);
  const confirm = createConfirm({ onLapse: () => { giveUp.textContent = T.giveUp; } });
  giveUp.addEventListener('click', () => {
    if (P.ended) return;
    if (P.phase === 'run') pauseGame();
    if (!confirm.is()) { confirm.arm(); SFX.tap(); vibrate(15); giveUp.textContent = T.giveUpSure; return; }
    confirm.disarm(); giveUp.textContent = T.giveUp;
    finish('ended');
  });
  $('#play-actions').replaceChildren(pause, giveUp);
}

function plaque(title, small = '') {
  const p = $('#plaque');
  p.hidden = !title;
  if (!title) return;
  p.children[0].textContent = title; p.children[1].textContent = small;
  // On whichever side it covers less of what matters to choose a way: the snake first, then the fruit and the butterfly
  const s = P.state, board = $('#garden').getBoundingClientRect(), step = board.height / s.rows;
  const covered = up => {
    p.classList.toggle('up', up);
    const r = p.getBoundingClientRect(), under = i => i >= 0 && board.top + (Math.floor(i / s.cols) + 1) * step > r.top && board.top + Math.floor(i / s.cols) * step < r.bottom;
    return s.snake.filter(under).length * 10 + under(s.fruit) * 3 + under(s.bug?.at ?? -1);
  };
  const low = covered(false);
  if (low && covered(true) >= low) p.classList.remove('up');
}
function waitForSwipe(title, small) {
  P.phase = 'wait'; P.turns = []; P.last = null; holdClock();
  tip('', 1); P.tipUntil = 0;
  $('#board').classList.remove('paused');
  plaque(title, small);
}
function pauseGame() {
  if (P.phase !== 'run') return;
  waitForSwipe(T.paused, TOUCH ? T.againTouch : T.againKeys);
  $('#board').classList.add('paused');
  save();
}
function go() {
  P.phase = 'run'; P.since = performance.now(); P.next = performance.now();
  $('#board').classList.remove('paused');
  plaque('');
  const n = E.needFor(0) - P.state.eaten;
  tip(P.state.sheds ? T.tipNone : n === 1 ? T.tipFruitOne : fmt(T.tipFruit, { n }));
}

/** A turn asked for with the finger or the keys: it starts a snake that waits, and two may queue for a quick zigzag.
 *  One that comes just after a step takes that step again, instead of waiting a whole one for the next square. */
function steer(dir) {
  if (!P.state || P.ended || !playing()) return;
  if (P.phase === 'wait') { if (E.turn(P.state, dir) === dir) P.turns = [dir]; go(); return; }
  if (P.phase !== 'run' || P.turns.length >= 2) return;
  if (!P.turns.length && P.last && performance.now() - P.last.at <= graceMs(E.stepMs(P.last.before)) && canRetake(P.last, dir)) {
    P.state = P.last.before; P.turns = [dir];
    advance(true);
    return;
  }
  const last = P.turns.at(-1) || P.state.dir;
  if (dir !== last && E.turn({ dir: last }, dir) === dir) P.turns.push(dir);
}

function tip(text, ms = 0) {
  const now = performance.now();
  if (!ms && now < P.tipUntil) return;
  P.tipUntil = ms ? now + ms : 0;
  if ($('#tip').textContent !== text) $('#tip').textContent = text;
}

function drawHud(fresh = false) {
  const s = P.state, need = E.needFor(s.sheds), b = $('#score');
  if (b.textContent !== String(s.score)) { b.textContent = String(s.score); if (!fresh) { b.classList.remove('up'); void b.offsetWidth; b.classList.add('up'); } }
  $('#next-label').textContent = T.next;
  const pips = $('#pips');
  pips.style.setProperty('--pip', cssHue(s.sheds, 1));
  pips.replaceChildren(...Array.from({ length: need }, (_, k) => el('i', { class: k < s.eaten ? 'on' : '' })));
  pips.setAttribute('aria-label', fmt(T.fruitsLeft, { n: need - s.eaten }));
  $('#lives').replaceChildren(...Array.from({ length: E.LIVES }, (_, k) => el('i', { class: k < s.lives ? '' : 'lost', 'aria-hidden': 'true' }, '❤️')));
  $('#lives').setAttribute('aria-label', fmt(T.livesLeft, { n: s.lives }));
}

/** One step of the snake, with what it sounds, says and draws. `again`: the last step, retaken with a turn that came late. */
function advance(again = false) {
  const before = P.state, { state, events } = E.step(before, P.turns.shift() || before.dir);
  P.state = state;
  P.last = again ? null : { before, after: state, events, at: performance.now() };
  if (again) scene.rewind(before);
  scene.play(state, events, E.stepMs(state), again);
  const got = type => events.find(e => e.type === type);
  if (got('eat') && !got('shed')) { SFX.note(state.eaten + (state.sheds % 3)); vibrate(10); }
  if (got('shed')) { SFX.pass(); SFX.note(9, 0.12); vibrate([20, 30, 40]); tip(T.tipSoft, 2400); }
  if (got('harden')) {
    if (!got('garden')) { SFX.flip(); vibrate(18); }
    tip(T.tipHard, 2200);
    // Nobody has closed a corner yet: once the first skins are down, say that it can be done
    if (state.sheds >= 2 && !state.garden.length) P.later = T.tipRing;
  }
  if (got('garden')) { SFX.reveal(); [3, 5, 7, 9].forEach((n, k) => SFX.note(n, 0.12 + k * 0.09)); vibrate([15, 25, 15, 25, 60]); tip(T.tipGarden, 2600); }
  if (got('bug')) { SFX.turn(); P.later = T.tipBug; if (!got('garden') && !got('harden')) tip(T.tipBug, 3200); }
  if (got('catch')) { SFX.win(); vibrate([20, 20, 60]); }
  if (events.length) { drawHud(); save(); }
  if (got('crash')) {
    P.phase = 'crash'; P.turns = []; holdClock();
    SFX.hit(); vibrate([80, 40, 80]);
    P.timer = setTimeout(() => {
      if (P.state.over) return ending();
      waitForSwipe(P.state.lives === 1 ? T.lifeLostOne : fmt(T.lifeLost, { n: P.state.lives }), TOUCH ? T.againTouch : T.againKeys);
    }, scene.CRASH_MS);
  } else if (state.over) { P.phase = 'crash'; holdClock(); ending(); }
  else if (performance.now() > P.tipUntil && P.later) { const later = P.later; P.later = ''; if (later !== T.tipBug || state.bug) tip(later, 3200); }
  else if (performance.now() > P.tipUntil) tip(state.sheds || state.eaten > 1 ? '' : T.tipNone);
}

/** The end holds on the garden for a moment, under how it ended, before the result. */
function ending() {
  plaque(P.state.over === 'full' ? T.overFull : T.overCrash);
  P.timer = setTimeout(() => finish(P.state.over), QUIET ? 400 : 1500);
}

let looping = false;
function loop() {
  if (looping) return;
  looping = true;
  const frame = () => {
    if (!playing() || P.ended) { looping = false; return; }
    const now = performance.now();
    // A phone that stalls does not make the snake jump: at most one step per frame, and the lost time is forgotten
    // A step that would crash waits a moment more, for the turn that saves it
    const held = P.phase === 'run' && !P.turns.length && aboutToCrash(P.state) ? graceMs(E.stepMs(P.state)) : 0;
    if (P.phase === 'run' && now >= P.next + held) { P.next = Math.max(P.next + E.stepMs(P.state), now + 30); advance(); }
    scene.draw(performance.now());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Swipes anywhere on the play screen but its buttons, read while the finger travels: it can draw a whole path without lifting. */
function bindInput() {
  const area = $('#screen-play'), swipes = createSwipes(), onButton = e => e.target.closest('button, a');
  // Taken here, the touch is the game's from its first pixel: a browser may hold back the first moves to tell a tap from a scroll
  area.addEventListener('touchstart', e => { if (!onButton(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  area.addEventListener('pointerdown', e => { if (!onButton(e)) swipes.down(e.pointerId, e.clientX, e.clientY); });
  area.addEventListener('pointermove', e => { const dir = swipes.move(e.pointerId, e.clientX, e.clientY); if (dir) steer(dir); });
  for (const t of ['pointerup', 'pointercancel']) area.addEventListener(t, e => swipes.up(e.pointerId));
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
  addEventListener('keydown', e => {
    if (!playing()) return;
    if (e.key === 'p' || e.key === 'Escape') { pauseGame(); return; }
    const dir = KEYS[e.key];
    if (!dir) return;
    e.preventDefault();
    if (!e.repeat) steer(dir);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); if (P.state && !P.ended) save(); } });
  addEventListener('resize', () => { if (playing()) scene?.fit(); });
}

/* ---------------- Result (C-19, C-22) ---------------- */
function finish(how) {
  if (P.ended) return;
  clearTimeout(P.timer);
  holdClock();
  P.ended = true; P.phase = 'end';
  const s = P.state;
  P.picture = scene.picture();
  plaque(''); $('#board').classList.remove('paused');
  const newBest = s.score > P.bestBefore && s.score > 0;
  if (newBest) writeBest(s.score);
  save();
  trackFinish({ detalle: `${s.score} · ${s.sheds} skins · ${s.garden.length} garden · ${s.bugs} bugs · ${how} · ${mmss(P.ms)}` });
  renderResult(how, newBest);
}

function renderResult(how, newBest) {
  const s = P.state, gap = P.bestBefore - s.score, url = `${SITIO}labs/snake/`;
  const level = s.score >= 2500 ? 3 : s.score >= 1200 ? 2 : s.score >= 400 ? 1 : 0;
  // Read again once this game is saved: it was read before, so it showed the score it had just beaten
  const table = bloqueTabla({ tabla: GAME_ID, titulo: RANKING_TITLE, entrar: false, alTocar: () => SFX.tap() });
  $('#screen-result').replaceChildren(...[
    // The hero (C-22): the garden of the whole run in the icon's place, the verdict, the points and one line of facts.
    // With no square closed off, a line says how, for the next game, instead of a zero. The record is said once (C-19):
    // here for whoever has no profile, by avisoPartida (from the ranking) for whoever has one
    el('div', { class: 'result-hero' },
      el('img', { class: 'garden-picture', id: 'garden-picture', src: P.picture, alt: T.pictureAlt }),
      el('div', { class: 'display display--md', id: 'result-title' }, how === 'full' ? T.overFull : T.verdict[level]),
      el('div', { class: 'score-big', id: 'result-score' }, String(s.score)),
      el('p', { class: 'muted', id: 'result-how', style: 'margin:0' }, fmt(s.garden.length ? T.summary : T.summaryPlain, { skins: s.sheds, garden: s.garden.length, t: mmss(P.ms) })),
      s.garden.length ? null : el('p', { class: 'next-time', id: 'next-time' }, T.tipRing),
      leerYo() ? null : newBest ? el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest)
        : gap > 0 && s.score * 2 >= P.bestBefore ? el('p', { class: 'near', id: 'near-best' }, fmt(T.short, { n: gap })) : null),
    avisoPartida({ juego: GAME_ID, s: s.score, ms: Math.round(P.ms), alAnotar: () => table.recargar(), alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); start(); } }, T.again),
      botonResultadoSolo({
        bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title,
        puntaje: String(s.score), tiempo: mmss(P.ms), tarjeta: E.card(s), foto: P.picture, url, alTocar: () => SFX.tap(),
      })),
    salidasFin('lab', { lang, raiz: '../../' }),
    // The game's ranking after the exits (C-22)
    table,
  ].filter(Boolean));
  if (newBest || how === 'full') { SFX.win(); confetti(); } else SFX.reveal();
  showScreen('screen-result');
}

/* ---------------- The cover's stage (C-22) ----------------
 * A small garden with a snake that plays itself with the game's own rules and drawing; it starts again when the garden
 * is full. Only while the cover shows and the page is in sight; under reduced motion, one still garden. */
function playDemo() {
  const demo = createScene($('#demo'), { quiet: QUIET });
  const size = { cols: 15, rows: 8 };
  let s, n = 0, next = 0;
  // It starts with a first skin already in flower: the idea shows from the first look
  const reset = () => { s = E.newGame(`demo${n++ % 5}`, size); for (let k = 0; k < 400 && !(s.sheds >= (QUIET ? 3 : 1) && !s.skins.some(x => x.soft)); k++) s = E.step(s, E.autopilot(s)).state; demo.set(s); };
  reset();
  addEventListener('resize', () => demo.fit());
  if (QUIET) { demo.draw(1e6); return; }
  const frame = () => {
    requestAnimationFrame(frame);
    if (document.hidden || !$('#screen-intro').classList.contains('active')) return;
    const now = performance.now();
    if (now >= next) {
      next = now + 150;
      if (s.over || s.lives < E.LIVES || s.sheds >= 7) { if (!s.wait) { s = { ...s, wait: now }; } if (now - s.wait > 1500) reset(); }
      else { const r = E.step(s, E.autopilot(s)); s = r.state; demo.play(s, r.events, 150); }
    }
    demo.draw(now);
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
  renderStart();
  $('#rk-slot').append(bloqueTabla({ tabla: GAME_ID, titulo: RANKING_TITLE, alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  bindInput();
  renderResumeSlot();
  playDemo();
}

// The hook for the end-to-end tests (C-14): the state, a turn, a laid-out garden, and the engine's own player
window.__snake = {
  state: () => P.state, phase: () => P.phase, steer, start, finish, pause: pauseGame,
  set: s => { clearTimeout(P.timer); P.state = s; scene.set(s); drawHud(true); save(); waitForSwipe(TOUCH ? T.goTouch : T.goKeys, T.goSmall); },
  /** Plays `n` steps at once with the careful player, as if they had been swiped. */
  auto: n => { if (P.phase === 'wait') go(); for (let k = 0; k < n && P.phase === 'run'; k++) { P.turns = [E.autopilot(P.state)]; advance(); } return P.state.score; },
};
init();
