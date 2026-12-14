/**
 * Fotón (Photon), out of the lab and launched by flags/photon (named Espejos until 2026-12-08): a logic puzzle for one player. A lantern fires one beam of
 * light; the player places the stage's mirrors on the board so that it bounces through every star,
 * then taps ▶ Encender to watch the light run. Every stage has one answer (the pool of levels.js, made
 * by tools/generators/photon-levels.mjs), so it is solved by thinking, not by trying.
 *
 * The rules (the beam, the search, the score) are engine.js; the drawing is scene.js; this file is the
 * screens, the input, the sound and the game's clock. Texts in rules.js, in es, en and pt (C-3).
 */
import { escena, PAD } from './scene.js';
import { POOL } from './levels.js';
import { GAME_ID, LOCALES } from './rules.js';
import { el, vibrate } from '../assets/js/ui.js';
import { initSound, soundToggle, isMuted } from '../assets/js/sound.js';
import { getLang, coverLangToggle, COMMON } from '../assets/js/i18n.js';
import { footerInto } from '../assets/js/site-footer.js';
import { createSessionStore } from '../assets/js/session.js';
import { botonResultadoSolo } from '../assets/js/compartir.js';
import { bloqueJugador, bloqueTabla, avisoPartida } from '../assets/js/ranking.js';
import { rankingsVisibles } from '../assets/js/jugador.js';
import { coverWithDialogs } from '../assets/js/cover-dialogs.js';
import { gameIcon } from '../assets/js/game-icon.js';
import { salidasFin } from '../assets/js/fin.js';
import { trackVisit, trackStart, trackFinish } from '../assets/js/transport/stats.js';
import { abrirComentario } from '../assets/js/labs-idioma.js';
import manifest from '../assets/js/manifests/photon.js';
import { flag } from '../assets/js/flags.js';
import { param } from '../assets/js/parametros.js';
import { COLS, ROWS, trace, canPlace, START_MS, gainOf, MISS_MS, HINT_MS, SKIP_MS, tierFor } from './engine.js';

trackVisit();   // the site's traffic (D-208)
// Launched by a flag (D-517's way, lab: #seccion-photon): until flags/photon is on for this visitor the page sends them home
flag('photon').then(on => { if (!on) location.replace(new URL('../', import.meta.url).href); }).catch(() => {});

// The best and the day last played, under the key every game's solo record uses (storage-keys.js knows `*:record-solo`)
const KEY = 'juegos-de-salon:photon:record-solo';
// Named Espejos until 2026-12-08 (C-20): what a phone kept under the old id moves over once, on load
for (const [old, now] of [['juegos-de-salon:mirrors:record-solo', KEY], ['juegos-de-salon:mirrors:session', 'juegos-de-salon:photon:session']]) {
  try {
    const v = localStorage.getItem(old);
    if (v !== null && localStorage.getItem(now) === null) localStorage.setItem(now, v);
    if (v !== null) localStorage.removeItem(old);
  } catch (_) { /* private mode: nothing kept to move */ }
}
const store = createSessionStore(GAME_ID);
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const C = COMMON[lang] || COMMON.es;
const fmt = (s, n) => String(s).replace(/\{n\}/, n);
const $ = id => document.getElementById(id);
const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Sound: short synth tones, silenced by the app's 🔊 toggle */
let ac = null;
function unlockAudio() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (_) { /* silent */ } }
function tone(f0, f1, dur, type = 'sine', vol = 0.1, delay = 0) {
  if (isMuted() || !ac || ac.state !== 'running') return;
  try {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + dur);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(ac.destination); o.start(s); o.stop(s + dur + 0.02);
  } catch (_) { /* a missed beep is fine */ }
}
// Each bounce climbs a pentatonic scale, so a long beam plays a little tune
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98];
const SOUND = {
  place: () => tone(520, 760, 0.07, 'triangle', 0.07),
  turn: () => { tone(700, 500, 0.05, 'triangle', 0.06); tone(500, 760, 0.06, 'triangle', 0.06, 0.05); },
  remove: () => tone(600, 300, 0.12, 'sine', 0.07),
  no: () => tone(220, 180, 0.09, 'square', 0.04),
  fire: () => { tone(180, 1400, 0.22, 'sawtooth', 0.05); tone(360, 2100, 0.2, 'sine', 0.05, 0.03); },
  bounce: n => { const f = SCALE[Math.min(n, SCALE.length - 1)]; tone(f, f * 1.01, 0.13, 'triangle', 0.07); tone(f * 2, f * 2, 0.09, 'sine', 0.03, 0.015); },
  star: n => { const f = SCALE[Math.min(n + 3, SCALE.length - 1)]; tone(f, f, 0.2, 'sine', 0.09); tone(f * 1.5, f * 1.5, 0.28, 'sine', 0.06, 0.06); tone(f * 2, f * 2, 0.34, 'triangle', 0.04, 0.12); },
  rock: () => { tone(150, 60, 0.2, 'sawtooth', 0.09); tone(90, 50, 0.16, 'square', 0.05); },
  out: () => tone(900, 240, 0.16, 'sine', 0.05),
  prism: () => { tone(880, 1760, 0.12, 'sine', 0.06); tone(1320, 2640, 0.14, 'triangle', 0.04, 0.03); },
  // swallowed, a falling sweep; out of the white hole, a rising one
  portal: () => { tone(1240, 220, 0.3, 'sine', 0.07); tone(930, 160, 0.34, 'triangle', 0.04, 0.03); },
  emerge: () => { tone(260, 1240, 0.2, 'sine', 0.07); tone(390, 1860, 0.22, 'triangle', 0.04, 0.03); },
  won: () => { tone(660, 660, 0.1, 'triangle'); tone(880, 880, 0.1, 'triangle', 0.1, 0.1); tone(1320, 1320, 0.3, 'triangle', 0.1, 0.2); },
  fail: () => tone(300, 110, 0.3, 'sawtooth', 0.07),
};

/*
 * A game: stages without end against a clock the player earns (engine.js: 2:30 to start, each stage lit gives
 * time back, a miss, a hint or a skip costs some), each stage a little harder than the one before up to
 * Leyenda, which stays (engine.js's `tierFor`). Every board is drawn from its tier of the pool by the game's seed and the draw's
 * number, never one already played in the game while the tier has others; a skipped stage is drawn again at
 * the same difficulty. The first game of the day draws with the day's seed, the same boards for everyone;
 * «Jugar otra vez» another seed. The clock runs while placing and lighting, stops while a stage's summary is
 * open or the page is hidden; at 0:00 the game ends. The score is the stages lit.
 */
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daySeed = day => [...day].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** The k-th board of a game: of the tier for `litSoFar` stages lit, not one of `used` (ids) while the tier has others. */
export function boardFor(seed, k, litSoFar, used = []) {
  const all = POOL.filter(l => l.tier === tierFor(litSoFar)), fresh = all.filter(l => !used.includes(l.id)), from = fresh.length ? fresh : all;
  return from[Math.floor(seeded((seed >>> 0) * 1009 + k)() * from.length)];
}
let save = { best: 0, day: null };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { /* nothing kept */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* not kept */ } };

// The game in play: the boards played (`done`: each lit, skipped or left when the clock ran out), the one on the board, and the clock
let game = null, level = null;
let mirrors = [], history = [], beam = null, lit = new Set(), hint = null, firing = false, tries = 0, hints = 0, bounces = 0, starsLit = 0;
const litCount = () => game.done.filter(d => d.ok).length;
/** The next board: the game's k-th draw, at the difficulty its stages lit so far ask for. */
const nextBoard = () => boardFor(game.seed, game.done.length, litCount(), game.done.map(d => d.id));
function newGame(seed) { game = { seed, done: [], left: START_MS, played: 0, litAt: 0, stageAt: 0, paused: true, over: false }; }
function saveSession() {
  if (!game || game.over) return;
  store.save({ mode: 'solo', state: { seed: game.seed, done: game.done, left: game.left, played: game.played, litAt: game.litAt } });
}
function resumeGame(st) {
  game = { seed: st.seed, done: st.done, left: Math.max(1000, st.left || START_MS), played: st.played || 0, litAt: st.litAt || 0, stageAt: 0, paused: true, over: false };
  startLevel(nextBoard());
}
function renderResumeSlot() {
  const st = store.load()?.state;
  if (!st || st.seed == null || !Array.isArray(st.done) || !(st.left > 0)) { $('resume-slot').replaceChildren(); return; }
  $('resume-slot').replaceChildren(el('div', { class: 'panel stack resume-card' },
    el('p', { class: 'resume-title' }, fmt(L.resumeTitle, st.done.filter(d => d.ok).length + 1)),
    el('div', { class: 'resume-actions' },
      el('button', { type: 'button', class: 'btn btn--yellow btn--sm', id: 'btn-resume', onClick: () => { unlockAudio(); resumeGame(st); } }, L.resume),
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-discard', onClick: () => { store.clear(); renderResumeSlot(); } }, L.discard))));
}
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
/** A change of the clock as the player reads it: «+1:00», «−0:10». */
const delta = ms => `${ms < 0 ? '−' : '+'}${mmss(Math.abs(ms))}`;
/** The clock gives or takes: the change flies by the clock, and at 0:00 the game ends. */
function bank(ms) {
  game.left = Math.max(0, game.left + ms); clock();
  const d = $('clock-delta');
  d.textContent = delta(ms); d.classList.toggle('minus', ms < 0); d.classList.remove('fly'); void d.offsetWidth; d.classList.add('fly');
  if (game.left <= 0) { SOUND.fail(); endGame(); }
}
/*
 * What a cost takes, said where it was paid (the owner, 2026-12-12: as Mario's «1-UP» rising from the mushroom;
 * lab: #seccion-photon-cost-pop): «−0:20» pops out of the hint's cell, «−0:10» out of the first star left dark,
 * «−0:30» low on the board on a skip (the announcement of the new board takes its middle), rises a cell and a half and fades. The clock's own flying change
 * stays. Behind its flag until the owner publishes it.
 */
let costPop = false;
flag('photon-cost-pop').then(on => { costPop = on; }).catch(() => {});
/*
 * The prism, easier to read before trying it (lab: #seccion-photon-prism): a tester sees the striped mirror
 * ('b', the sparks that split on it), or another look by `?prism=today|a|b|c`; `?stage=4` opens a new game
 * straight on a board with one (`&board=t4-2` that one: the card's links show the four looks on the same board). Players keep the glass diamond until the owner picks.
 */
let prismLook = 'today';
flag('photon-prism').then(on => {
  if (!on) return;
  prismLook = ['today', 'a', 'b', 'c'].includes(param('prism')) ? param('prism') : 'b';
  scene.prismStyle(prismLook);
  if (param('stage') === '4') {
    startGame(Date.now() >>> 0);
    const pick = POOL.filter(l => l.tier === 4);
    startLevel(pick.find(l => l.id === param('board')) || pick[Math.floor(Math.random() * pick.length)]);
  }
}).catch(() => {});
function popAt(ms, c, r, { short = false } = {}) {
  if (!costPop) return;
  const k = $('canvas').getBoundingClientRect(), b = $('board').getBoundingClientRect(), u = k.width / (COLS + 0.8);
  // from the top row it rises less, so it stays on the board instead of passing over the stage's name
  const p = el('span', { class: short || r < 1 ? 'cost-pop cost-pop--short' : 'cost-pop', 'aria-hidden': 'true' }, delta(ms));
  p.style.left = `${k.left - b.left + (0.4 + c + 0.5) * u}px`; p.style.top = `${k.top - b.top + (0.4 + r + 0.5) * u}px`;
  p.addEventListener('animationend', () => p.remove());
  $('board').append(p);
  setTimeout(() => p.remove(), 2400);   // under reduced motion too
}

/* ------------------------------------------------------------------ */
/* The cover                                                           */
/* ------------------------------------------------------------------ */
function show(id) {
  document.body.classList.toggle('playing', id === 's-play'); document.body.classList.remove('lit');
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('active', s.id === id);
  scrollTo(0, 0); foot();
}
// The cover ends with the site's footer, the game's own comment as its option; other screens keep the comment alone, as the same chip (U-38)
let comment = null;
function foot() {
  if (!comment) return;
  if ($('s-cover').classList.contains('active')) { footerInto($('foot'), { screen: 'photon-cover', inbox: false, options: [comment()], lang }); return; }
  const b = comment(), [ic, ...label] = b.textContent.split(' ');
  b.className = 'op-propia'; b.replaceChildren(el('span', { class: 'ic', 'aria-hidden': 'true' }, ic), ' ', el('span', {}, label.join(' ')));
  $('foot').replaceChildren(el('div', { class: 'footer-links tiles chips' }, b));
}
function texts() {
  document.documentElement.lang = lang; document.title = L.docTitle;
  $('btn-back').textContent = L.menu; $('title').replaceChildren(gameIcon(manifest, { class: 'titulo-icono' }), ' ', L.title);   // its icon beside the title, under the animation (C-22)
  $('tagline').textContent = L.tagline;
  $('how-title').textContent = L.howTitle;
  $('steps').replaceChildren(...L.how.map(([, t], i) => el('li', {}, howPic(i), el('span', {}, t))));
  $('btn-play').textContent = L.play; $('btn-fire').textContent = L.fire; $('btn-undo').textContent = L.undo; $('btn-clear').textContent = L.clearAll;
  $('btn-hint').textContent = L.hint; $('btn-skip').textContent = L.skip; $('btn-again').textContent = L.again;
  comment = () => el('button', {
    type: 'button', class: 'link-btn', id: 'btn-comment',
    onClick: () => abrirComentario({ T: L.comment, contexto: { juego: GAME_ID, etapa: game ? litCount() + 1 : null, nivelId: level?.id, pantalla: $('s-play').classList.contains('active') ? 'juego' : 'portada', url: location.pathname + location.search, pantallaTam: `${innerWidth}×${innerHeight}`, navegador: navigator.userAgent.slice(0, 160) } }),
  }, L.commentOpen);
  foot(); renderResumeSlot();
}
/** Fotón's table (`photon`, D-212): Week · All time · Friends, «Ranking de Fotón»; on the cover with signing in, on the result without. */
function rankingTable({ entrar = true } = {}) {
  const R = (COMMON[lang] || COMMON.es).rk;
  return bloqueTabla({ tabla: GAME_ID, titulo: String(R.titleOf).replace('{game}', L.title), entrar, alTocar: () => SOUND.place() });
}

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */
const canvas = $('canvas');
const scene = escena(canvas);
function startLevel(lv, { again = false } = {}) {
  level = lv; mirrors = []; history = []; beam = null; lit = new Set(); hint = null; firing = false; tries = 0; hints = 0;
  scene.reset(true); skipArmed(false);
  $('summary').hidden = true; document.body.classList.remove('lit');
  $('stage').textContent = fmt(L.stage, litCount() + 1); $('difficulty').textContent = L.difficulty[lv.tier];
  // the stage announced big over the board for a moment (restarting its animation), then only the header keeps it
  // after Saltar the stage keeps its number (it is the score: the stages lit, plus one), so the board says it is
  // another one (the owner, 2026-12-12: «Etapa 1» on a new board read as a mistake)
  $('announce-stage').textContent = $('stage').textContent;
  $('announce-difficulty').textContent = again ? `${$('difficulty').textContent}\n${L.otherBoard}` : $('difficulty').textContent;   // on its own line: it fits at 320 px
  const an = $('announce'); an.classList.remove('show'); void an.offsetWidth; an.classList.add('show');
  $('dots').textContent = litCount() ? `💫 ${litCount()}` : '';   // the stages lit so far
  // what is new on this stage says what it does, once it shows up (the striped mirror in the lab says its own)
  const striped = prismLook !== 'today' && L.meet[lv.tier] && (lv.tier === 4 || lv.tier === 7) ? L.meetStriped[lv.tier === 4 ? 0 : 1] : '';
  say(striped || L.meet[lv.tier] || L.sayStart);
  if (striped && lv.prisms?.length) setTimeout(() => level === lv && scene.prismShow(...lv.prisms[0]), 900);   // after the stage's announcement
  game.stageAt = game.played; game.current = lv.id; game.paused = false;
  saveSession(); tray(); controls(); clock();
  show('s-play');
  requestAnimationFrame(size);
}
function clock() { const c = $('clock'); c.textContent = mmss(game.left); c.classList.toggle('late', game.left < 20000); }
/** Empezar: a new game (the day's boards the first time today), from stage 1. */
function startGame(seed) {
  newGame(seed);
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 });
  startLevel(nextBoard());
}
function say(t) { $('message').textContent = t; }
/*
 * The tray, as Artefactos': each mirror is drawn as itself, ready to drag onto the board, one per mirror
 * of the stage (those on the board stay faint). On a short phone it sits beside Encender as one mirror
 * with its ×n, so every button keeps its 44 px (C-8).
 */
const compactTray = () => typeof matchMedia === 'function' && matchMedia('(max-height: 620px)').matches;
function tray() {
  const left = level.mirrors - mirrors.length, box = $('tray'), compact = compactTray();
  box.setAttribute('aria-label', fmt(L.trayLabel, left));
  const n = compact ? 1 : level.mirrors;
  const items = Array.from({ length: n }, (_, i) => {
    const free = compact ? left > 0 : i < left;
    const cv = el('canvas', { 'aria-hidden': 'true' });
    const b = el('button', { type: 'button', class: `tray-mirror${free ? '' : ' used'}`, disabled: firing || !free, 'aria-label': L.mirror, title: L.mirror },
      cv, compact && left > 1 ? el('b', {}, `×${left}`) : '');
    // A press starts a drag; let go where it began, it is a tap, which says how to place it
    b.addEventListener('pointerdown', e => { if (!b.disabled) grab(e, { kind: 'new' }); });
    return [b, cv, !free];
  });
  box.replaceChildren(...items.map(([b]) => b));
  requestAnimationFrame(() => { for (const [, cv, faint] of items) escena(cv).piece(0, faint); });
}
function controls() {
  $('btn-fire').disabled = firing; $('btn-undo').disabled = firing || !history.length; $('btn-clear').disabled = firing || !mirrors.length;
  $('btn-hint').disabled = firing; $('btn-skip').disabled = firing && !!beam?.tr.won;
}
const remember = () => { history.push(mirrors.map(m => [...m])); if (history.length > 40) history.shift(); };
/** Any change to the board: the last try's beam and its lit stars go, and a hint already followed too. */
function changed() {
  beam = null; lit = new Set(); scene.reset();
  if (hint && mirrors.some(m => m[0] === hint[0] && m[1] === hint[1] && m[2] === hint[2])) hint = null;
  tray(); controls();
}
/** One tap on a cell: an empty one takes a mirror «/», a mirror turns round («/» ↔ «\\»), as Artefactos' ramps. */
function tap(c, r) {
  if (firing || !level || game.paused) return;
  unlockAudio();
  const m = mirrors.find(x => x[0] === c && x[1] === r);
  if (m) { remember(); m[2] = 1 - m[2]; scene.turned(c, r); SOUND.turn(); vibrate(10); say(L.sayTurned); }
  else if (!canPlace(level, c, r)) { SOUND.no(); vibrate([10, 30, 10]); say(L.sayTaken); return; }
  else if (mirrors.length >= level.mirrors) { noneLeft(); return; }
  else { remember(); mirrors.push([c, r, 0]); scene.placed(c, r); SOUND.place(); vibrate(15); say(L.sayPlaced); }
  changed();
}
function noneLeft() {
  SOUND.no(); vibrate([10, 30, 10]); say(L.sayNoneLeft);
  const t = $('tray'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
}

/*
 * Dragging, as Artefactos': a press on a mirror of the tray or of the board becomes a drag once it moves a
 * few pixels. The mirror then floats as a ghost snapped to the grid, over a green cell where it fits and a
 * red one where it does not, lifted about a cell above the finger on a touch screen so the finger never
 * hides it (with a mouse, none). Let go on the board: placed or moved. Let go off it: a mirror of the
 * board goes back to the tray, and the board's frame turns red while it would. A press that does not move
 * is a tap: on a mirror it turns it.
 */
let drag = null, ghost = null, off = false;
const SLOP = 7, LIFT = 0.9;
/** Where a pointer is on the board, in cells (fractions, lifted on a touch screen), or null off the board. */
function boardAt(e, lift = 0) {
  const b = canvas.getBoundingClientRect(), u = b.width / (COLS + PAD * 2);
  const x = (e.clientX - b.left) / u - PAD, y = (e.clientY - b.top) / u - PAD - lift;
  return x < -0.3 || x > COLS + 0.3 || y < -0.3 || y > ROWS + 0.3 ? null : [x, y];
}
const snap = ([x, y]) => [Math.max(0, Math.min(COLS - 1, Math.floor(x))), Math.max(0, Math.min(ROWS - 1, Math.floor(y)))];
const fitsAt = (c, r, moving) => canPlace(level, c, r) && !mirrors.some(m => m !== moving && m[0] === c && m[1] === r);
function grab(e, what) {
  if (firing || !level || game.paused) return;
  e.preventDefault(); unlockAudio();
  drag = { ...what, x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false, lift: e.pointerType === 'mouse' ? 0 : LIFT };
}
function endDrag() { drag = null; ghost = null; off = false; document.body.classList.remove('dragging'); }
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < SLOP) return;
  if (!drag.moved) {
    if (drag.kind === 'new' && mirrors.length >= level.mirrors) { endDrag(); noneLeft(); return; }
    drag.moved = true; vibrate(8);
    document.body.classList.add('dragging');
  }
  const at = boardAt(e, drag.lift);
  off = !at;
  if (!at) { ghost = null; say(drag.kind === 'move' ? L.sayDropOff : L.sayToBoard); return; }
  const [c, r] = snap(at), d = drag.kind === 'move' ? drag.mirror[2] : 0, ok = fitsAt(c, r, drag.mirror);
  if (ok && ghost && (ghost.c !== c || ghost.r !== r)) vibrate(4);   // a tick on each snap
  ghost = { c, r, d, ok }; say(ok ? L.sayDrop : L.sayTaken);
});
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drop(e); });
addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) endDrag(); });
function drop(e) {
  const d = drag, g = ghost, at = boardAt(e, d.lift);
  endDrag();
  if (!d.moved) {
    if (d.kind === 'move') tap(d.mirror[0], d.mirror[1]);
    else say(L.sayStart);
    return;
  }
  if (d.kind === 'move' && !at) {
    remember(); mirrors.splice(mirrors.indexOf(d.mirror), 1); scene.removed(d.mirror[0], d.mirror[1], d.mirror[2]);
    SOUND.remove(); vibrate(20); say(L.sayRemoved); changed(); return;
  }
  if (!g) { say(L.sayStart); return; }
  if (!g.ok) { SOUND.no(); vibrate([10, 30, 10]); say(L.sayTaken); return; }
  if (d.kind === 'move' && d.mirror[0] === g.c && d.mirror[1] === g.r) { say(L.sayPlaced); return; }   // back where it was
  remember();
  if (d.kind === 'move') { d.mirror[0] = g.c; d.mirror[1] = g.r; } else mirrors.push([g.c, g.r, 0]);
  scene.placed(g.c, g.r); SOUND.place(); vibrate(15); say(L.sayPlaced); changed();
}
canvas.addEventListener('pointerdown', e => {
  if (firing || !level || game.paused) return;
  const at = boardAt(e);
  if (!at || at[0] < 0 || at[0] >= COLS || at[1] < 0 || at[1] >= ROWS) return;
  const [c, r] = snap(at), m = mirrors.find(x => x[0] === c && x[1] === r);
  if (m) return grab(e, { kind: 'move', mirror: m });   // a mirror: dragged to move it, or tapped to turn it
  e.preventDefault(); tap(c, r);
});
function undo() {
  const h = history.pop(); if (!h || firing) return;
  mirrors = h; scene.reset(true); SOUND.place(); say(L.sayUndone); changed();
}
$('btn-undo').addEventListener('click', undo);
/** 🧹 Borrar todo: every mirror back to the tray at once, in one step Deshacer brings back (no confirmation, as Reinas'). */
function clearAll() {
  if (firing || !level || game.paused || !mirrors.length) return;
  remember();
  for (const [c, r, d] of mirrors) scene.removed(c, r, d);
  mirrors = []; SOUND.remove(); vibrate(15); say(L.sayCleared); changed();
}
$('btn-clear').addEventListener('click', clearAll);
/* A hint: where one mirror of the answer goes, and how it lies. Each one costs a star, down to none. */
$('btn-hint').addEventListener('click', () => {
  if (firing || !level) return;
  const want = level.solution.find(s => !mirrors.some(m => m[0] === s[0] && m[1] === s[1] && m[2] === s[2]));
  if (!want) { hint = null; say(L.sayNoHint); return; }
  const fresh = !hint || hint.join() !== want.join();   // the same hint shown again costs nothing more
  // a hint never ends the game: with no more time left than it costs, it is not given and the clock runs on (the owner, 2026-12-12)
  if (fresh && game.left <= HINT_MS) { SOUND.fail(); say(L.noTimeHint); return; }
  hint = want; SOUND.turn(); say(L.sayHint);
  if (fresh) { hints++; bank(-HINT_MS); popAt(-HINT_MS, want[0], want[1]); }
});
/* Skipping a stage: a second tap within 3 s confirms it (U-15); it costs 30 s and another board of the same difficulty comes */
let armed = null;
function skipArmed(on) {
  clearTimeout(armed); armed = on ? setTimeout(() => skipArmed(false), 3000) : null;
  $('btn-skip').textContent = on ? L.sure : L.skip; $('btn-skip').classList.toggle('btn--danger', on);
}
$('btn-skip').addEventListener('click', () => {
  if (!game || game.over || !$('summary').hidden) return;
  // nor does a skip: with no more time left than it costs, it is refused before it is asked (the owner, 2026-12-12)
  if (game.left <= SKIP_MS) { skipArmed(false); SOUND.fail(); say(L.noTimeSkip); return; }
  if (!armed) { say(L.skipAsk); return skipArmed(true); }
  skipArmed(false); firing = false; beam = null;
  game.done.push({ ok: false, skip: true, tier: level.tier, ms: game.played - game.stageAt, id: level.id }); game.current = null;
  SOUND.fail(); bank(-SKIP_MS); popAt(-SKIP_MS, (COLS - 1) / 2, ROWS - 1, { short: true });   // from the bottom row, rising little: the new board's announcement takes its middle
  if (game.over) return;
  saveSession(); startLevel(nextBoard(), { again: true }); say(L.saySkipped);
});
addEventListener('keydown', e => {
  if (!level || firing || !$('s-play').classList.contains('active') || e.target.closest?.('input, textarea')) return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
});
/** ▶ Encender: the light leaves the lantern and runs the board; the frame loop plays it out. */
const SPEED = 10;   // cells a second
function fire() {
  if (firing || !level || game.paused) return;
  unlockAudio();
  endDrag();
  firing = true; tries++; hint = null; lit = new Set(); bounces = 0; starsLit = 0;
  scene.reset(); scene.fire(); SOUND.fire(); vibrate(12);
  beam = { tr: trace(level, mirrors), t: reducedMotion ? 1e9 : 0, at: 0 };
  say(''); controls();
}
$('btn-fire').addEventListener('click', fire);
/** What the light does as it gets there: its sound, its sparks (scene.js), and the stars it lights. */
function play(e, sc, quiet) {
  sc.event(e);
  if (quiet) return;
  if (e.type === 'mirror') { SOUND.bounce(bounces++); vibrate(6); }
  else if (e.type === 'star') { SOUND.star(starsLit++); vibrate(14); }
  else if (e.type === 'rock') { SOUND.rock(); vibrate(30); }
  else if (e.type === 'prism') SOUND.prism();
  else if (e.type === 'portal') SOUND.portal();
  else if (e.type === 'emerge') SOUND.emerge();
  else SOUND.out();
}
function finish() {
  if (game.over) return;
  if (beam.tr.won) {
    SOUND.won(); vibrate([30, 40, 30]); scene.celebrate(level);
    const gain = gainOf(tries), ms = game.played - game.stageAt;
    game.done.push({ ok: true, tier: level.tier, tries, hints, gain, ms, id: level.id }); game.current = null;
    game.litAt = game.played;   // the ranking's time: when the last stage lit
    game.paused = true;   // the summary stops the clock
    bank(gain); saveSession();
    setTimeout(() => {
      if (game.over || !game.paused) return;
      $('summary-title').textContent = fmt(L.cleared, litCount());
      $('summary-stars').textContent = delta(gain);
      $('summary-line').textContent = `${fmt(L.tries[tries === 1 ? 0 : 1], tries)} ${fmt(L.inTime, mmss(ms))}`;
      document.body.classList.add('lit');
      $('btn-next').textContent = L.next;
      $('summary').hidden = false; $('btn-next').focus({ preventScroll: true });
    }, 900);
  } else {
    const dark = level.stars.length - beam.tr.lit.length;
    SOUND.fail(); vibrate(60); say(fmt(L.missed[dark === 1 ? 0 : 1], dark));
    beam.ghost = true; firing = false; controls();
    bank(-MISS_MS);
    const darkStar = level.stars.find((s, i) => !beam.tr.lit.includes(i));
    if (darkStar) popAt(-MISS_MS, darkStar[0], darkStar[1]);
  }
}
$('btn-play').addEventListener('click', () => {
  unlockAudio();
  const day = today(), first = save.day !== day;
  if (first) { save.day = day; keep(); }
  startGame(first ? daySeed(day) : Math.floor(Math.random() * 2 ** 31));
});
$('btn-next').addEventListener('click', () => {
  if ($('summary').hidden) return;
  startLevel(nextBoard());
});
$('btn-again').addEventListener('click', () => { unlockAudio(); startGame(Math.floor(Math.random() * 2 ** 31)); });

/** The game's end: the clock at 0:00. The result explains how far it got and what the clock did (C-19). */
function endGame() {
  if (game.over) return;
  game.over = true; game.paused = true; firing = false;
  store.clear(); renderResumeSlot();
  if (level && game.current === level.id) game.done.push({ ok: false, out: true, tier: level.tier, ms: game.played - game.stageAt, id: level.id });
  const n = litCount(), isBest = n > (save.best || 0), played = mmss(game.played);
  if (isBest) { save.best = n; keep(); }
  trackFinish({ detalle: `${n} stages lit · ${game.done.filter(d => d.skip).length} skipped · ${played} played · seed ${game.seed}` });
  $('result-stamp').textContent = isBest && n > 0 ? L.record : L.timeUp;
  $('result-score').textContent = n;
  $('result-line').textContent = fmt(L.passed[n === 1 ? 0 : 1], n);
  let k = 0;
  $('result-table').replaceChildren(
    el('thead', {}, el('tr', {}, ...L.columns.map(c => el('th', {}, c)))),
    el('tbody', {}, el('tr', { class: 'start' }, el('td', { colspan: 3 }, L.start), el('td', {}, mmss(START_MS))),
      ...game.done.map(d => el('tr', { class: d.ok ? '' : 'no' },
        el('td', {}, d.ok ? String(++k) : d.skip ? '⏭️' : '⏱️'), el('td', {}, L.difficulty[d.tier] || ''),
        el('td', {}, mmss(d.ms)),
        el('td', {}, d.ok ? delta(d.gain) : d.skip ? delta(-SKIP_MS) : L.out)))));
  $('result-legend').textContent = L.legend;
  $('result-best').textContent = isBest ? '' : fmt(L.yourBest, save.best);
  // The boards left dark (skipped, or where the clock ran out): how each one lit, played by itself
  const dark = game.done.map((d, i) => d.ok ? -1 : i).filter(i => i >= 0);
  $('solution').hidden = !dark.length; sol.level = null;
  if (dark.length) {
    $('solution-tabs').replaceChildren(...(dark.length > 1 ? dark.map(i => el('button', { type: 'button', class: 'chip', 'data-i': String(i), onClick: () => solPick(i) }, `${game.done[i].skip ? '⏭️' : '⏱️'} ${fmt(L.solutionTab, stageOf(i))}`)) : []));
    solPick(dark[dark.length - 1]);
  }
  $('result-share').replaceChildren(botonResultadoSolo({
    C, emoji: manifest.emoji, juego: L.title, puntaje: fmt(L.passed[n === 1 ? 0 : 1], n), tiempo: played,
    tarjeta: game.done.filter(d => d.ok).map(d => (d.tries <= 1 && !d.hints ? '🌟' : '⭐')).join('') || '—',
    url: location.href.split('?')[0], alTocar: () => SOUND.place(), bajada: L.tagline,
  }));
  // The rankings (D-212): the stages lit, and between two alike the one who lit the last sooner
  const table = rankingTable({ entrar: false });
  $('result-ranking').replaceChildren(table);
  $('result-count').replaceChildren(rankingsVisibles() ? avisoPartida({ juego: GAME_ID, s: n, ms: Math.round(game.litAt), alAnotar: () => table.recargar(), alTocar: () => SOUND.place() }) : '');
  $('result-exits').replaceChildren(salidasFin('suelto', { lang, raiz: '../' }));
  show('s-result');
  $('btn-again').focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* The loop                                                            */
/* ------------------------------------------------------------------ */
function size() { if (scene.size()) draw(); }
new ResizeObserver(size).observe($('board'));
// While a mirror of the board is dragged, it leaves its cell and floats as the ghost
const draw = () => scene.draw({ level, mirrors: drag?.moved && drag.mirror ? mirrors.filter(m => m !== drag.mirror) : mirrors, beam, lit, hint, ghost, off, stage: game ? game.done.length : 0, idle: !firing });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const onBoard = $('s-play').classList.contains('active');
  // The game's clock: it runs while a stage is being placed and lit, and ends the game at 0:00
  if (game && !game.over && !game.paused && onBoard && !document.hidden) {
    game.left -= dt * 1000; game.played += dt * 1000; clock();
    if (game.left <= 0) { game.left = 0; clock(); SOUND.fail(); endGame(); }
  }
  if (onBoard && level) {
    scene.tick(dt);
    if (firing && beam && !beam.done) {
      beam.t += dt * SPEED;
      const ev = beam.tr.events;
      while (beam.at < ev.length && ev[beam.at].t <= beam.t) { const e = ev[beam.at++]; if (e.type === 'star') lit.add(e.i); play(e, scene); }
      if (beam.t >= beam.tr.T + 2) { beam.done = true; finish(); }
    }
    draw();
  }
  demoFrame(dt); solFrame(dt); howFrame(dt);
  requestAnimationFrame(frame);
}
// The page hidden (a call, another app) stops the clock; back, it runs again
document.addEventListener('visibilitychange', () => { last = performance.now(); });

/*
 * A board lighting itself (the cover's demo, and on the result each stage left dark): a hand drags the
 * answer's mirrors in one by one, the lantern fires, the stars light, and after a moment it starts over.
 * Each mirror is dragged as the game drags one on a phone (the owner chose it, 2026-12-09, over a hand on
 * top of the mirror and a bare touch mark; the old glide looked like a browser effect, not a hand): a 👆
 * comes up from under the board with the mirror floating a cell above its fingertip, lifted (bigger, its
 * shadow further) and leaning with the motion, speeding up and slowing down as a hand does; the cell it will
 * land on turns green as the game's; there it lets go, the mirror settles and pops, and the hand leaves.
 * Under reduced motion the result's one stays still, with its answer on and its beam drawn.
 */
const DRAG_IN = 0.95, DRAG_DROP = 0.18, DRAG_OUT = 0.45, DRAG_REST = 0.15;
const easeOut = x => 1 - (1 - x) ** 3;
const easeInOut = x => x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
function loadPlayback(pb, lv, stage = 0) {
  Object.assign(pb, { level: lv, stage, mirrors: [], k: 0, t: 0, beam: null, lit: new Set(), wait: 0, fix: null, turned: false });
  pb.scene.reset(true);
  if (reducedMotion && pb.still) { pb.mirrors = lv.solution.map(m => [...m]); const tr = trace(lv, pb.mirrors); pb.beam = { tr, t: 1e9 }; pb.lit = new Set(tr.lit); }
}
function stepPlayback(pb, dt, onDone) {
  if (!pb.level) return;
  if (reducedMotion && pb.still) { pb.scene.draw(pb); return; }
  pb.scene.tick(dt);
  let floating = null, drag = null;
  if (!pb.beam) {
    const goal = pb.level.solution[pb.k], t = (pb.t += dt), side = pb.k % 2 ? 1 : -1;
    // the story (`stumble`): the last mirror is put the wrong way, as a first try often is
    const lie = pb.stumble && pb.k === pb.level.solution.length - 1 ? 1 - goal[2] : goal[2];
    const gx = goal[0] + 0.5, gy = goal[1] + 0.5, sx = gx - side * 1.2, sy = ROWS + 1.6;
    // the fingertip's way: from under the board to a cell below the goal, bent a little; the mirror a cell above it
    const at = k => { const e = easeInOut(Math.min(1, Math.max(0, k))); return [sx + (gx - sx) * e + Math.sin(e * Math.PI) * 0.6 * side, sy + (gy + 1 - sy) * e]; };
    let hand = { x: gx, y: gy + 1, alpha: 1 }, lift = 0;
    if (t < DRAG_IN) {
      const [hx, hy] = at(t / DRAG_IN), [mx, my] = at((t - 0.035) / DRAG_IN);   // the mirror trails the finger a hair
      hand = { x: hx, y: hy, alpha: 1 }; lift = 1;
      floating = { x: mx, y: my - 1, d: lie, lift, turn: (hx - mx) * 0.4 };
    } else if (t < DRAG_IN + DRAG_DROP) {
      lift = 1 - (t - DRAG_IN) / DRAG_DROP;
      floating = { x: gx, y: gy, d: lie, lift, turn: 0 };
    } else {
      if (pb.mirrors.length === pb.k) { pb.mirrors.push([goal[0], goal[1], lie]); pb.scene.placed(goal[0], goal[1]); }
      const o = Math.min(1, (t - DRAG_IN - DRAG_DROP) / DRAG_OUT);
      hand = { x: gx + o * 0.5 * side, y: gy + 1 + o * 0.9, alpha: 1 - o };
    }
    const near = floating && Math.hypot(floating.x - gx, floating.y - gy) < 1.3;
    drag = { hand, cell: near ? [goal[0], goal[1]] : null };
    if (t >= DRAG_IN + DRAG_DROP + DRAG_OUT + DRAG_REST) {
      pb.k++; pb.t = 0;
      if (pb.k >= pb.level.solution.length) { pb.beam = { tr: trace(pb.level, pb.mirrors), t: 0, at: 0 }; pb.scene.fire(); }
    }
  } else if (!pb.beam.done) {
    pb.beam.t += dt * SPEED * 0.8;
    const ev = pb.beam.tr.events;
    while (pb.beam.at < ev.length && ev[pb.beam.at].t <= pb.beam.t) { const e = ev[pb.beam.at++]; if (e.type === 'star') pb.lit.add(e.i); play(e, pb.scene, true); }
    if (pb.beam.t >= pb.beam.tr.T + 1) {
      pb.beam.done = true;
      // the wrong try stays on the board, faint and dashed, as the game leaves it; then the hand fixes it
      if (pb.beam.tr.won) pb.scene.celebrate(pb.level); else { pb.beam.ghost = true; pb.fix = 0; }
    }
  } else if (pb.fix != null) {
    // the fix: the hand comes to the mirror the wrong way, a tap turns it, and the lantern fires again
    const m = pb.mirrors[pb.mirrors.length - 1], t = (pb.fix += dt), mx = m[0] + 0.5, my = m[1] + 0.5;
    const TAP_IN = 0.55, TAP = 0.2, TAP_OUT = 0.4;
    let hand;
    if (t < TAP_IN) { const e = easeInOut(t / TAP_IN); hand = { x: mx + (1 - e) * 0.8, y: my + 0.15 + (1 - e) * 2.2, alpha: Math.min(1, t / 0.2) }; }
    else if (t < TAP_IN + TAP) hand = { x: mx, y: my + 0.15 - Math.sin((t - TAP_IN) / TAP * Math.PI) * 0.08, alpha: 1 };
    else { const o = Math.min(1, (t - TAP_IN - TAP) / TAP_OUT); hand = { x: mx + o * 0.4, y: my + 0.15 + o * 0.9, alpha: 1 - o }; }
    if (t >= TAP_IN + TAP / 2 && !pb.turned) { pb.turned = true; m[2] = 1 - m[2]; pb.scene.turned(m[0], m[1]); pb.scene.ring(mx, my, '#ffffff', 0.35, 0.45); }
    drag = { hand, cell: null };
    if (t >= TAP_IN + TAP + TAP_OUT + 0.15) { pb.fix = null; pb.scene.reset(); pb.lit = new Set(); pb.beam = { tr: trace(pb.level, pb.mirrors), t: 0, at: 0 }; pb.scene.fire(); }
  } else if ((pb.wait += dt) > 2.2) onDone();
  pb.scene.draw({ level: pb.level, mirrors: pb.mirrors, beam: pb.beam, lit: pb.lit, floating, drag, stage: pb.stage, idle: !pb.beam });
}
/*
 * The instructions' pictures (the owner, 2026-12-08): each step shows itself, animated, in a few cells of
 * the real board drawn by the game's own scene: 1 · a mirror glides in, the lantern fires, the light
 * bounces and lights the star; 2 · a mirror is dragged in, a tap turns it, it is dragged off again;
 * 3 · the clock running down and each stage lit putting time back on it. Under reduced motion they hold still.
 * Behind cover-dialogs they move into the «📖 Instrucciones» dialog with the steps, and draw while seen.
 */
const HOW_VIEW = { c: 1, r: 2, w: 3, h: 3 };
const HOW_LEVEL = { emitter: [1, 4, 0], stars: [[3, 2]], rocks: [], prisms: [], portals: [], mirrors: 1, solution: [[3, 4, 0]] };
const HOW_EMPTY = { emitter: [0, 0, 1], stars: [], rocks: [], prisms: [], portals: [], mirrors: 1, solution: [] };
const how = [];
function howPic(i) {
  if (i === 2) {
    const stage = el('b', { class: 'how-stage' }), time = el('span', { class: 'clock' }), gain = el('b', { class: 'how-stars' });
    const box = el('div', { class: 'how-pic how-race', 'aria-hidden': 'true' }, stage, el('span', { class: 'clock-box' }, '⏳ ', time), gain);
    how[i] = { kind: 'race', box, stage, time, gain, t: 0 };
    return box;
  }
  const canvas = el('canvas', { class: 'how-pic', 'aria-hidden': 'true' });
  const pb = { scene: escena(canvas, { view: HOW_VIEW }), still: true, canvas, kind: i ? 'drag' : 'light', t: 0 };
  new ResizeObserver(() => pb.scene.size()).observe(canvas);
  how[i] = pb;
  return canvas;
}
const seen = n => n.getBoundingClientRect().width > 0;
function howFrame(dt) {
  for (const h of how) {
    if (!h || !seen(h.box || h.canvas)) continue;
    if (h.kind === 'light') {
      if (!h.level) loadPlayback(h, HOW_LEVEL);
      stepPlayback(h, dt, () => loadPlayback(h, HOW_LEVEL));
    } else if (h.kind === 'drag') howDrag(h, dt);
    else howRace(h, dt);
  }
}
/** Step 2: dragged in from below, a tap turns it, dragged off to the side; then again. */
function howDrag(h, dt) {
  const T = 4.6, cell = [2, 3], cx = cell[0] + 0.5, cy = cell[1] + 0.5, t = reducedMotion ? 1.2 : (h.t = (h.t + dt) % T);
  const prev = h.prev ?? 0; h.prev = t;
  const at = x => prev < x && t >= x;
  if (t < prev) { h.mirrors = []; h.d = 0; h.scene.reset(true); }
  h.mirrors = h.mirrors || []; h.d = h.d || 0;
  let floating = null;
  if (t < 0.9) { const k = easeOut(t / 0.9); floating = { x: cx, y: 5.9 + (cy - 5.9) * k, d: 0 }; }
  if (at(0.9) || (reducedMotion && !h.mirrors.length)) { h.mirrors = [[cell[0], cell[1], 0]]; h.scene.placed(...cell); }
  if (at(1.8)) { h.mirrors[0][2] = 1; h.scene.turned(...cell); h.scene.ring(cx, cy, '#ffffff', 0.35, 0.45); }
  if (at(3.0)) h.mirrors = [];
  if (t >= 3.0 && t < 3.8) { const k = easeOut((t - 3.0) / 0.8); floating = { x: cx + 2.4 * k, y: cy - Math.sin(k * Math.PI) * 0.5, d: 1 }; }
  if (!reducedMotion) h.scene.tick(dt);
  h.scene.draw({ level: HOW_EMPTY, mirrors: h.mirrors, floating, beam: null, lit: new Set(), stage: 1, idle: true });
}
/** Step 3: the clock runs down from 2:30, and each stage lit puts time back on it (+1:00), stage after stage. */
function howRace(h, dt) {
  const STEP = 1.3, N = 4, T = STEP * N + 0.8, t = reducedMotion ? STEP * 2 + 1 : (h.t = (h.t + dt) % T), n = Math.min(N, Math.floor(t / STEP));
  // the clock as it would be: 2:30, minus the time gone, plus a minute for each stage lit so far
  h.time.textContent = mmss(START_MS - Math.min(t, STEP * N) * 25000 + n * 60000);
  h.stage.textContent = fmt(L.stage, n + 1);
  const show = n > 0 && t - n * STEP < 0.7;
  if (show !== h.shown) { h.shown = show; h.gain.textContent = show ? '+1:00' : ''; h.gain.classList.toggle('pop', show && !reducedMotion); }
}

/*
 * The expanded cover (the owner, 2026-12-09, on trial here before any other game gets it): born from Fotón's
 * launch splash, whose last screen shows the board big. The stage takes every px left above the fold once the
 * title, the tagline and Empezar have theirs (`fitStage`, below), and its demo tells a story: the last mirror
 * is put the wrong way, the light misses a star, a hand turns it, the light wins (`stumble`).
 * `?cover=today` shows the cover as it was, to compare.
 */
const COVER_TODAY = param('cover') === 'today';
const demo = { scene: escena($('demo')), level: null, stumble: !COVER_TODAY };
// the cover shows boards that read at a glance: two or three mirrors, no prism
const DEMOS = POOL.filter(l => l.tier === 1 || l.tier === 2);
let demoAt = Math.floor(Math.random() * DEMOS.length);
const demoNext = () => loadPlayback(demo, DEMOS[demoAt++ % DEMOS.length], demoAt % 5);
new ResizeObserver(() => demo.scene.size()).observe($('demo'));
function demoFrame(dt) {
  if (!$('s-cover').classList.contains('active')) return;
  if (!demo.level) demoNext();
  stepPlayback(demo, dt, demoNext);
}
const sol = { scene: escena($('solution-canvas')), level: null, still: true };
/** The stage number a board of the game was played as: the stages lit before it, plus one. */
const stageOf = i => game.done.slice(0, i).filter(d => d.ok).length + 1;
function solPick(i) {
  const d = game?.done?.[i], lv = d && POOL.find(l => l.id === d.id); if (!lv) return;
  $('solution-title').textContent = fmt(L.solutionTitle, stageOf(i));
  for (const b of $('solution-tabs').children) b.classList.toggle('on', b.dataset.i === String(i));
  loadPlayback(sol, lv, i);
  requestAnimationFrame(() => sol.scene.size());
}
new ResizeObserver(() => sol.scene.size()).observe($('solution-canvas').parentElement);
function solFrame(dt) {
  if (!$('s-result').classList.contains('active') || $('solution').hidden || !sol.level) return;
  stepPlayback(sol, dt, () => loadPlayback(sol, sol.level, sol.stage));
}

$('sound-slot').append(soundToggle());
$('lang-slot').append(coverLangToggle());
initSound();
texts();
// The cover's rankings: the sign-in block (behind cover-dialogs it moves into «👤 Entrar») and the table, no second sign-in under it
$('rk-slot').append(bloqueJugador({ alTocar: () => SOUND.place() }), rankingTable({ entrar: false }));
coverWithDialogs($('s-cover'), { lang, alTocar: () => SOUND.place() });
if (!COVER_TODAY) {
  const box = $('demo').parentElement, cover = $('s-cover'), ratio = (COLS + PAD * 2) / (ROWS + PAD * 2);
  /**
   * The stage as big as what is left above the fold: Empezar always in the first screen (U-39), and the row
   * under it too where the phone is tall enough. Never smaller than the stylesheet's own size, which is the
   * one every short phone and language was measured with.
   */
  const fitStage = () => {
    if (!cover.classList.contains('active')) return;
    box.style.width = '';
    const own = box.getBoundingClientRect();
    if (!own.width) return;   // a very short phone shows no stage
    const row = cover.querySelector('.portada-acciones'), last = innerHeight >= 700 && row ? row : $('btn-play');
    const rest = last.getBoundingClientRect().bottom + scrollY - own.height;
    const w = Math.min(cover.clientWidth, (innerHeight - rest - 12) * ratio);
    if (w > own.width) box.style.width = `${Math.floor(w)}px`;
  };
  fitStage();
  addEventListener('resize', fitStage);
  document.fonts?.ready.then(fitStage);
  // what sits between the stage and the fold changes its height with the language and with a game to resume
  const ro = new ResizeObserver(fitStage);
  for (const id of ['tagline', 'resume-slot', 'btn-play']) ro.observe($(id));
}
requestAnimationFrame(frame);
// The hook for the end-to-end tests (C-14): the game's state, a tap on a cell, and the day's stages
window.__photon = { get game() { return game; }, get level() { return level; }, get mirrors() { return mirrors; }, get beam() { return beam; }, get firing() { return firing; }, get tries() { return tries; }, get dragging() { return !!drag?.moved; }, get demo() { return demo; }, POOL, tap, fire, startGame, boardFor };
