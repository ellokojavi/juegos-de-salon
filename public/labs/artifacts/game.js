/**
 * Artefactos — lab prototype: a contraption puzzle for one player, in the genre of The Incredible Machine
 * (Sierra, 1993), credited on the cover; the board, the parts, the levels and the look are our own.
 * Each level drops a ball that must end in the cup: the player places ramps, planks, trampolines and fans
 * from the tray on the grid, then taps ▶ Probar to watch the ball run. Fewer parts, more stars.
 *
 * The engine (board, placing, physics, levels) is engine.js; this file is the screens, the drawing, the
 * input, the sound and the texts, in Spanish, English and Portuguese (C-3).
 */
import { escena } from './scene.js';
import { POOL } from './levels.js';
import { GAME_ID, STAGE_TIERS, LOCALES } from './rules.js';
import { el, vibrate } from '../../assets/js/ui.js';
import { initSound, soundToggle, isMuted } from '../../assets/js/sound.js';
import { getLang, coverLangToggle, COMMON } from '../../assets/js/i18n.js';
import { footerInto } from '../../assets/js/site-footer.js';
import { createSessionStore } from '../../assets/js/session.js';
import { botonResultadoSolo } from '../../assets/js/compartir.js';
import { bloqueJugador, bloqueTabla, avisoPartida } from '../../assets/js/ranking.js';
import { gameIcon } from '../../assets/js/game-icon.js';
import { coverWithDialogs } from '../../assets/js/cover-dialogs.js';
import { salidasFin } from '../../assets/js/fin.js';
import { trackVisit, trackStart, trackFinish } from '../../assets/js/transport/stats.js';
import { abrirComentario } from '../../assets/js/labs-idioma.js';
import manifest from '../../assets/js/manifests/labs/artifacts.js';
import {
  LEVELS, COLS, ROWS, R, newBoard, place, move, remove, flip, partAt, fits, newRun, stepRun, starsOf, fixedSegments,
} from './engine.js';

trackVisit();   // the site's traffic (D-208)

const KEY = 'juegos-de-salon:artifacts';
const store = createSessionStore(GAME_ID);
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const C = COMMON[lang] || COMMON.es;
const fmt = (s, n) => String(s).replace(/\{[np]\}/, n);
const $ = id => document.getElementById(id);
const ICON = { ramp: '📐', plank: '🪵', spring: '🛝', fan: '🌀', cannon: '🎯' };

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
/** A burst of noise: the bang of the explosion */
function noise(dur) {
  if (isMuted() || !ac || ac.state !== 'running') return;
  try {
    const n = ac.sampleRate * dur, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.25;
    src.buffer = buf; src.connect(g).connect(ac.destination); src.start();
  } catch (_) { /* silent */ }
}
/** Filtered noise sweep: the launch puff and the fan's breeze */
function whoosh(dur, f0, f1, vol = 0.08, q = 1.4) {
  if (isMuted() || !ac || ac.state !== 'running') return;
  try {
    const n = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + dur);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(vol, s + Math.min(0.03, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    src.connect(f).connect(g).connect(ac.destination); src.start(s);
  } catch (_) { /* silent */ }
}
const COMBO_HZ = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
let lastKnock = 0, lastWind = 0;
const SOUND = {
  place: () => tone(520, 700, 0.07, 'triangle', 0.07),
  flip: () => { tone(700, 500, 0.05, 'triangle', 0.06); tone(500, 760, 0.06, 'triangle', 0.06, 0.05); },
  lift: () => tone(600, 300, 0.12, 'sine', 0.07),
  launch: () => { tone(220, 440, 0.09, 'sine', 0.05); whoosh(0.12, 500, 1400, 0.04); },
  knock: (v = 6, kind = 'beam') => {
    const now = performance.now();
    if (now - lastKnock < 45) return;
    lastKnock = now;
    const k = Math.min(1, Math.max(0.15, (v - 2) / 10));
    if (kind === 'cup') tone(540 + 80 * k, 360, 0.07, 'triangle', 0.03 + 0.05 * k);
    else if (kind === 'wall') { tone(420 + 160 * k, 240, 0.05, 'sine', 0.025 + 0.04 * k); tone(620 + 140 * k, 380, 0.03, 'square', 0.012 + 0.015 * k); }
    else tone(250 + 110 * k, 130, 0.055, 'triangle', 0.03 + 0.05 * k);
  },
  combo: step => {
    const f = COMBO_HZ[Math.min(step, COMBO_HZ.length - 1)];
    tone(f, f * 1.01, 0.14, 'triangle', 0.065);
    tone(f * 2, f * 2, 0.11, 'sine', 0.025, 0.02);
  },
  boing: (step = 0) => { const lift = Math.min(step, 5) * 18; tone(200 + lift, 860 + lift * 2, 0.18, 'sine', 0.1); },
  wind: () => {
    const now = performance.now();
    if (now - lastWind < 350) return;
    lastWind = now;
    whoosh(0.24, 420, 1150, 0.06, 1.8);
  },
  settle: () => tone(520, 740, 0.26, 'sine', 0.045),
  unlock: () => { tone(660, 990, 0.12, 'triangle', 0.08); tone(990, 1320, 0.16, 'sine', 0.07, 0.08); },
  gear: () => { tone(880, 880, 0.08, 'triangle', 0.07); tone(1320, 1320, 0.14, 'triangle', 0.08, 0.06); },
  cannonLoad: () => tone(320, 480, 0.14, 'triangle', 0.06),
  cannonFire: () => { whoosh(0.18, 220, 720, 0.12, 1.4); tone(190, 90, 0.18, 'sawtooth', 0.09); },
  portal: () => { tone(620, 1240, 0.14, 'sine', 0.07); tone(930, 1480, 0.16, 'triangle', 0.05, 0.04); },
  won: () => { tone(660, 660, 0.1, 'triangle'); tone(880, 880, 0.1, 'triangle', 0.1, 0.1); tone(1320, 1320, 0.25, 'triangle', 0.1, 0.2); },
  fail: () => tone(300, 90, 0.35, 'sawtooth', 0.08),
  boom: () => { tone(160, 40, 0.6, 'sawtooth', 0.14); tone(90, 30, 0.8, 'square', 0.08, 0.05); noise(0.5); },
};

/*
 * A game, as Tren en Vilo's: five stages of growing difficulty against one clock. Each stage is drawn
 * from its tier of the generated pool (levels.js): 1 part, 1 part among decoys, 2 parts, then 3 and 3
 * among decoys. The first game of the day draws with the day's seed, the same five for everyone; «Jugar
 * otra vez» draws a new five. The clock runs while building and testing, and stops while a stage's
 * summary is open or the page is hidden; at 0:00 the game ends where it is.
 *
 * Score: each stage passed is 10, plus 5 / 3 / 1 for its stars (the fewest parts, one more, more), plus
 * up to 10 for speed (all of it with the five in 2:00 or less, none at the end of the clock), scaled by
 * the stages passed: at most 5 × 15 + 10 = 85.
 */
export { STAGE_TIERS };
const CLOCK_MS = 6 * 60 * 1000, FAST_MS = 2 * 60 * 1000;
const PUNTOS_ETAPA = 10, PUNTOS_ESTRELLAS = [0, 1, 3, 5], PUNTOS_RAPIDEZ = 10;
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daySeed = day => [...day].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** The five stages for a seed: one level of each tier in STAGE_TIERS, favouring unseen parts, switches and portals. */
export function stagesFor(seed) {
  const r = seeded(seed);
  const seenParts = new Set();
  let seenSwitch = false, seenPortal = false;
  return STAGE_TIERS.map((t, i) => {
    const tier = POOL.filter(l => l.tier === t);
    let pool = tier;
    if (i > 0) {
      const hasType = (l, k) => l.solution.some(p => p.type === k);
      const fans = !seenParts.has('fan') ? tier.filter(l => hasType(l, 'fan')) : [];
      const springs = !seenParts.has('spring') ? tier.filter(l => hasType(l, 'spring')) : [];
      const cannons = !seenParts.has('cannon') ? tier.filter(l => hasType(l, 'cannon')) : [];
      const portals = !seenPortal ? tier.filter(l => l.fixed.some(f => f.type === 'portal')) : [];
      const fresh = tier.filter(l => l.solution.some(p => p.type !== 'ramp' && !seenParts.has(p.type))
        || (!seenSwitch && l.fixed.some(f => f.type === 'switch'))
        || (!seenPortal && l.fixed.some(f => f.type === 'portal')));
      if (fans.length) pool = fans;
      else if (springs.length) pool = springs;
      else if (cannons.length) pool = cannons;
      else if (portals.length) pool = portals;
      else if (fresh.length) pool = fresh;
    }
    const picked = pool[Math.floor(r() * pool.length)];
    for (const p of picked.solution) seenParts.add(p.type);
    if (picked.fixed.some(f => f.type === 'switch')) seenSwitch = true;
    if (picked.fixed.some(f => f.type === 'portal')) seenPortal = true;
    return picked;
  });
}
let save = { best: 0, day: null };
try {
  // Once: the best kept while the game was called Artilugio comes along to its English key (D-535)
  const old = 'juegos-de-salon:artilugio-stages';
  if (!localStorage.getItem(KEY) && localStorage.getItem(old)) { localStorage.setItem(KEY, localStorage.getItem(old)); localStorage.removeItem(old); }
  save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
} catch (_) { /* nothing kept */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* not kept */ } };
// The game in play: its stages, the one being built, what each scored, and the clock
let game = null, level = null;
function newGame(seed) {
  game = { seed, stages: stagesFor(seed), at: 0, done: [], left: CLOCK_MS, stageAt: CLOCK_MS, paused: true, over: false };
}
function saveSession() {
  if (!game || game.over) return;
  store.save({
    mode: 'solo',
    state: { seed: game.seed, at: game.at, done: game.done, left: game.left, stageAt: game.stageAt },
  });
}
function resumeGame(st) {
  game = {
    seed: st.seed, stages: stagesFor(st.seed), at: st.at,
    done: Array.isArray(st.done) ? st.done : [],
    left: Math.max(1000, st.left || CLOCK_MS),
    stageAt: st.stageAt || Math.max(1000, st.left || CLOCK_MS),
    paused: true, over: false,
  };
  const stageAt = game.stageAt;
  startLevel(game.stages[game.at]);
  game.stageAt = stageAt;
}
function renderResumeSlot() {
  const box = $('resume-slot');
  if (!box) return;
  const st = store.load()?.state;
  if (!st || st.seed == null || !Array.isArray(st.done) || !(st.at >= 0 && st.at < STAGE_TIERS.length)) {
    box.replaceChildren();
    return;
  }
  box.replaceChildren(el('div', { class: 'panel stack resume-card' },
    el('p', { class: 'resume-title' }, fmt(L.reanudarTitulo, st.at + 1)),
    el('div', { class: 'resume-actions' },
      el('button', { type: 'button', class: 'btn btn--yellow btn--sm', id: 'btn-reanudar', onClick: () => { unlockAudio(); resumeGame(st); } }, L.reanudar),
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-descartar', onClick: () => { store.clear(); renderResumeSlot(); } }, L.descartar))));
}
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function speedPoints() {
  const used = CLOCK_MS - game.left, passed = game.done.filter(d => d.ok).length;
  const k = Math.max(0, Math.min(1, (CLOCK_MS - used) / (CLOCK_MS - FAST_MS)));
  return game.left <= 0 ? 0 : Math.round(PUNTOS_RAPIDEZ * k * passed / STAGE_TIERS.length);
}
const totalOf = () => game.done.reduce((a, d) => a + d.pts, 0) + speedPoints();

/* ------------------------------------------------------------------ */
/* The cover                                                           */
/* ------------------------------------------------------------------ */
function show(id) { document.body.classList.toggle('jugando', id === 's-juego'); document.body.classList.remove('ganado'); for (const s of document.querySelectorAll('.screen')) s.classList.toggle('active', s.id === id); scrollTo(0, 0); foot(); }
// The cover ends with the site's footer, the game's own comment as its option; other screens keep the comment alone, as the same chip (U-38)
let comment = null;
const foot = () => { if (!comment) return; if ($('s-portada').classList.contains('active')) footerInto($('pie'), { screen: 'artifacts-cover', inbox: false, options: [comment()], lang }); else {
  // elsewhere the same violet chip as on the cover, without the footer around it
  const b = comment(), [ic, ...label] = b.textContent.split(' ');
  b.className = 'op-propia'; b.replaceChildren(el('span', { class: 'ic', 'aria-hidden': 'true' }, ic), ' ', el('span', {}, label.join(' ')));
  $('pie').replaceChildren(el('div', { class: 'footer-links tiles chips' }, b));
} };
function texts() {
  document.documentElement.lang = lang;
  $('btn-volver').textContent = L.laboratorio;
  $('lema').textContent = L.lema;
  $('credito').replaceChildren(L.credito[0], el('a', { href: L.wiki, target: '_blank', rel: 'noopener', id: 'link-tim' }, 'The Incredible Machine'), L.credito[1]);
  $('como-titulo').textContent = L.comoSeJuega;
  $('pasos').replaceChildren(...L.como.map(([e, t]) => el('li', {}, el('span', { 'aria-hidden': 'true' }, e), el('span', {}, t))));
  $('btn-jugar').textContent = L.jugar;
  $('btn-probar').textContent = L.probar; $('btn-deshacer').textContent = L.deshacer;
  $('btn-pista').textContent = L.pista; $('btn-rendirse').textContent = L.rendirse;
  for (const [id, t] of [['btn-girar', L.girar], ['btn-quitar', L.quitar]]) { $(id).setAttribute('aria-label', t); $(id).title = t; }   // icons only on the board
  $('btn-otra').textContent = L.otraVez;
  comment = () => el('button', {
    type: 'button', class: 'link-btn', id: 'btn-comentario',
    onClick: () => abrirComentario({ T: L.comentario, contexto: { juego: GAME_ID, etapa: game ? game.at + 1 : null, nivelId: level?.id, pantalla: $('s-juego').classList.contains('active') ? 'juego' : 'portada', url: location.pathname + location.search, pantallaTam: `${innerWidth}×${innerHeight}`, navegador: navigator.userAgent.slice(0, 160) } }),
  }, L.comentarAbrir);
  foot();
  levelChips();
  renderResumeSlot();
}
/** Artefactos' table (`artifacts`, D-212): Semana · Siempre · Amigos, «Ranking de Artefactos»; while in the lab only on its own pages (D-617). */
function rankingTable() {
  return bloqueTabla({ tabla: GAME_ID, titulo: String(C.rk.titleOf).replace('{game}', manifest.name[lang] || manifest.name.es), entrar: false, alTocar: () => SOUND.place() });
}
function levelChips() {
  // The cover: the best on this phone (the format, 5 stages against the clock, is in «Cómo se juega»)
  $('niveles').replaceChildren(
    save.best ? el('span', { class: 'chip', id: 'mejor' }, fmt(L.mejor, save.best)) : '');
}

/* ------------------------------------------------------------------ */
/* The workshop                                                        */
/* ------------------------------------------------------------------ */
const canvas = $('lienzo');
let board = null, run = null, picked = null, chosen = null, trail = [], startedAt = 0;
let lastAttempt = null, attemptPath = [], comboStep = 0, hitParts = new Set(), wasInFan = false, wasSettling = false;

function startLevel(lv) {
  level = lv;
  board = newBoard(lv); history = []; run = null; picked = null; chosen = null; trail = []; lastAttempt = null; attemptPath = []; won = false; popped = false; ghost = null; hint = null; game.hints = 0; giveUpArmed(false);
  $('resultado').hidden = true; document.body.classList.remove('ganado');
  $('nivel').textContent = fmt(L.etapa, game.at + 1); $('dificultad').textContent = L.dificultad[lv.tier];
  // the stage announced big over the board for a moment (restarting its animation), then only the header keeps it
  $('anuncio-etapa').textContent = $('nivel').textContent; $('anuncio-dificultad').textContent = $('dificultad').textContent;
  const an = $('anuncio'); an.classList.remove('ver'); void an.offsetWidth; an.classList.add('ver');
  $('etapas').replaceChildren(...STAGE_TIERS.map((_, i) => el('span', { class: i < game.at ? (game.done[i]?.ok ? 'ok' : 'no') : i === game.at ? 'ahora' : '' })));
  say(L.elige);
  startedAt = Date.now(); game.stageAt = game.left; game.paused = false;
  saveSession();
  tray(); controls(); clock();
  show('s-juego');
  requestAnimationFrame(size);
}
function clock() {
  const c = $('reloj'); c.textContent = mmss(game.left);
  c.classList.toggle('apurado', game.left < 30000);
}
/** Jugar: a new game of five stages (the day's five the first time today), from stage 1. */
function startGame(seed) {
  newGame(seed);
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 });
  startLevel(game.stages[0]);
}
function say(t) { $('mensaje').textContent = t; }
/*
 * The tray: each part is drawn as the object it is, ready to drag onto the board, one per copy left
 * (two ramps, two ramps); past MAX_COPIES, one with its ×n. A part with none left stays faint.
 */
const MAX_COPIES = 3;
function tray() {
  const items = [];
  for (const t of Object.keys(board.level.tray)) {
    const n = board.left[t] || 0, copies = n > MAX_COPIES ? 1 : Math.max(1, n);
    for (let i = 0; i < copies; i++) {
      const cv = el('canvas', { class: 'pieza-dibujo', 'aria-hidden': 'true' });
      const b = el('button', {
        type: 'button', class: `pieza${picked === t ? ' on' : ''}${n ? '' : ' agotada'}`, 'data-pieza': t, disabled: !!run || !n,
        'aria-label': `${L.piezas[t]} ×${n}`, title: L.piezas[t],
      }, cv, n > MAX_COPIES ? el('b', {}, `×${n}`) : '');
      // A press on a tray part starts a drag; released where it began, it is a tap that picks it (tap to place)
      b.addEventListener('pointerdown', e => { if (!b.disabled) grab(e, { kind: 'new', type: t }); });
      b.addEventListener('click', e => { if (e.detail === 0) pick(t); });   // the keyboard's Enter / Space
      items.push([b, cv, t]);
    }
  }
  $('bandeja').replaceChildren(...items.map(([b]) => b));
  // drawn once laid out (the screen may still be hidden on this frame)
  requestAnimationFrame(() => { for (const [, cv, t] of items) escena(cv).piece(t); });
}
function pick(t) {
  picked = picked === t ? null : t; chosen = null;
  say(picked ? fmt(L.toca, L.piezas[t].toLowerCase()) : L.elige);
  tray(); controls(); draw();
}
function controls() {
  actions();
  $('btn-probar').textContent = run ? L.parar : L.probar;
  $('btn-probar').disabled = !!run && run.state === 'won';
  $('btn-deshacer').disabled = !!run || !history.length;
  $('btn-pista').disabled = !!run; $('btn-rendirse').disabled = !!run && run.state === 'won';
}
const flippable = p => p.type === 'ramp' || p.type === 'fan' || p.type === 'cannon';
const hintFor = () => L.movida;
/*
 * The chosen part's own buttons, Girar and Quitar, float over it on the board (under it on the top row).
 * They go away while a part is dragged, when the ball runs, and after 5 s without a touch, which also lets
 * the part go. Every touch (controls() runs on each one) gives them 5 s more.
 */
const ACTIONS_MS = 5000, FADE_MS = 220;
let actionsTimer = null, fadeTimer = null, lastChosen = null, letGo = null;
function actions() {
  const box = $('acciones'), on = !!chosen && !run && !dragging && !drag?.moved;
  clearTimeout(actionsTimer);
  // A part let go (deselected) keeps its outline a moment, fading out on the board
  if (lastChosen && lastChosen !== chosen) letGo = { part: lastChosen, at: performance.now() };
  if (chosen) letGo = null;
  lastChosen = chosen;
  if (!on) {
    // the buttons fade out, then hide
    if (!box.hidden && !box.classList.contains('saliendo')) {
      box.classList.add('saliendo');
      fadeTimer = setTimeout(() => { box.hidden = true; box.classList.remove('saliendo'); }, FADE_MS);
    }
    return;
  }
  clearTimeout(fadeTimer); box.classList.remove('saliendo'); box.hidden = false;
  $('btn-girar').hidden = !flippable(chosen);
  const W = $('tablero').clientWidth, H = $('tablero').clientHeight, top = chosen.r === 0;
  const half = box.offsetWidth / 2, x = Math.max(half + 4, Math.min(W - half - 4, (chosen.c + 1) / COLS * W));
  box.style.left = `${x}px`; box.style.top = `${(top ? chosen.r + 1 : chosen.r) / ROWS * H}px`;
  box.classList.toggle('abajo', top);
  actionsTimer = setTimeout(() => { chosen = null; if ($('mensaje').textContent === L.movida) say(L.elige); controls(); draw(); }, ACTIONS_MS);
}

/* Undo: a snapshot of the board before every change */
let history = [];
function remember() { history.push({ placed: board.placed.map(p => ({ ...p })), left: { ...board.left } }); if (history.length > 40) history.shift(); }
function undo() {
  const h = history.pop(); if (!h) return;
  board.placed = h.placed; board.left = h.left; chosen = null; picked = null;
  SOUND.place(); say(L.deshecho); tray(); controls(); draw();
}

/** Where on the board a pointer is, in cells (fractions), or null when it is off the board. */
function boardAt(e, lift = 0) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * COLS, y = (e.clientY - r.top) / r.height * ROWS;
  if (x < -0.3 || x > COLS + 0.3 || y < -0.3 || y > ROWS + 0.3) return null;
  return [x, y - lift];
}
function cellAt(e) { const [x, y] = boardAt(e) || [-1, -1]; return [Math.floor(x), Math.floor(y)]; }
/** The cell a two-cell part would snap to with its middle under (x, y). */
const snap = (x, y) => [Math.max(0, Math.min(COLS - 2, Math.round(x - 1))), Math.max(0, Math.min(ROWS - 1, Math.floor(y)))];

/*
 * Dragging. A press on a tray part or a placed one becomes a drag once it moves a few pixels; the part
 * then floats as a ghost, snapped to the grid (green where it fits, red where it does not), lifted above
 * the finger on a touch screen so the finger never hides it. Let go on the board: placed or moved. Let go
 * off the board: a placed part goes back to the tray. A press that does not move is a tap.
 */
let drag = null;
const SLOP = 7;
function grab(e, what) {
  if (run || !board) return;
  e.preventDefault();
  unlockAudio();
  drag = { ...what, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId, lift: e.pointerType === 'mouse' ? 0 : 0.9 };
}
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return mouseGhost(e);
  if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < SLOP) return;
  if (!drag.moved) {
    drag.moved = true; vibrate(8);
    if (drag.kind === 'move') { dragging = drag.part; chosen = null; }
    picked = null; tray(); controls();
    document.body.classList.add('arrastrando');
  }
  const at = boardAt(e, drag.lift);
  if (!at) { ghost = null; say(drag.kind === 'move' ? L.soltarQuitar : L.soltarTablero); $('tablero').classList.add('fuera'); draw(); return; }
  $('tablero').classList.remove('fuera');
  const [c, r] = snap(...at);
  const g = drag.kind === 'new' ? { type: drag.type, c, r, dir: 1 } : { ...drag.part, c, r };
  g.ok = fits(board, g, drag.kind === 'move' ? drag.part : null);
  if (ghost && g.ok && (ghost.c !== c || ghost.r !== r)) vibrate(4);   // a tick on each snap
  ghost = g; say(g.ok ? L.suelta : L.noCabe); draw();
});
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drop(e); });
addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { endDrag(); draw(); } });
function endDrag() { drag = null; dragging = null; ghost = null; document.body.classList.remove('arrastrando'); $('tablero').classList.remove('fuera'); }
function drop(e) {
  const d = drag;
  if (!d.moved) {
    endDrag();
    if (d.kind === 'new') pick(d.type);
    else tapPart(d.part);
    return;
  }
  const at = boardAt(e, d.lift), g = ghost;
  endDrag();
  if (d.kind === 'move' && !at) {
    remember(); remove(board, d.part); SOUND.lift(); vibrate(20); say(L.quitada);
  } else if (g && g.ok) {
    remember();
    const p = d.kind === 'new' ? place(board, d.type, g.c, g.r, 1) : (move(board, d.part, g.c, g.r), d.part);
    SOUND.place(); vibrate(15); chosen = p; scene.burst(p.c + 1, p.r + 0.6, [scene.C.yellow, '#ffffff'], 8, 2.5);
    say(hintFor(p));
  } else if (at) { say(L.noCabe); vibrate([10, 30, 10]); }
  if (hint && board.placed.some(q => same(hint, q))) hint = null;
  tray(); controls(); draw();
}
/** One tap on a placed part: a ramp or a fan turns round at once; any part becomes the chosen one. */
function tapPart(p) {
  if (flippable(p)) { remember(); flip(p); SOUND.flip(); vibrate(10); scene.burst(p.c + 1, p.r + 0.5, [scene.C.cyan, '#ffffff'], 6, 2); }
  chosen = p; say(hintFor(p));
  tray(); controls(); draw();
}

canvas.addEventListener('pointerdown', e => {
  if (run || !board) return;
  e.preventDefault();
  const [c, r] = cellAt(e), hit = partAt(board, c, r);
  if (hit) return grab(e, { kind: 'move', part: hit });
  if (picked) {
    const at = boardAt(e); if (!at) return;
    const [sc, sr] = snap(...at);
    remember();
    const p = place(board, picked, sc, sr, 1);
    if (p) { SOUND.place(); vibrate(15); chosen = p; scene.burst(p.c + 1, p.r + 0.6, [scene.C.yellow, '#ffffff'], 8, 2.5); picked = board.left[picked] > 0 ? picked : null; say(hintFor(p)); }
    else { history.pop(); say(L.noCabe); }
  } else if (chosen) {
    const at = boardAt(e); if (!at) return;
    const [sc, sr] = snap(...at);
    remember();
    if (move(board, chosen, sc, sr)) { SOUND.place(); say(hintFor(chosen)); } else { history.pop(); chosen = null; say(L.elige); }
  }
  tray(); controls(); draw();
});
$('btn-girar').addEventListener('click', () => { if (chosen && flippable(chosen)) { remember(); flip(chosen); SOUND.flip(); vibrate(10); controls(); draw(); } });
$('btn-quitar').addEventListener('click', () => { if (chosen) { remember(); remove(board, chosen); chosen = null; SOUND.lift(); say(L.quitada); tray(); controls(); draw(); } });
$('btn-deshacer').addEventListener('click', undo);
/* A hint: where one part of the answer goes, one the board does not have yet. Each one costs a star, down to none. */
const same = (a, b) => a.type === b.type && a.c === b.c && a.r === b.r && (!flippable(a) || (a.dir ?? 1) === (b.dir ?? 1));
$('btn-pista').addEventListener('click', () => {
  if (run || !board) return;
  const want = level.solution.find(p => !board.placed.some(q => same(p, q)));
  if (!want) { hint = null; say(L.sinPista); draw(); return; }
  if (!hint || !same(hint, want)) game.hints++;   // the same hint shown again costs nothing more
  hint = { dir: 1, ...want }; SOUND.flip();
  say(fmt(L.pistaDice, L.piezas[want.type].toLowerCase())); draw();
});
/* Giving up a stage: a second tap confirms it; the stage counts as not passed and the next one starts */
let armed = null;
function giveUpArmed(on) {
  clearTimeout(armed); armed = on ? setTimeout(() => giveUpArmed(false), 3000) : null;
  $('btn-rendirse').textContent = on ? L.rendirseSeguro : L.rendirse; $('btn-rendirse').classList.toggle('btn--danger', on);
}
$('btn-rendirse').addEventListener('click', () => {
  if (!game || game.over || !$('resultado').hidden) return;
  if (!armed) return giveUpArmed(true);
  giveUpArmed(false); run = null; trail = [];
  game.done.push({ ok: false, pts: 0, stars: 0, ms: game.stageAt - game.left, id: level.id });
  SOUND.fail(); say(L.rendida);
  game.at++;
  saveSession();
  if (game.at >= STAGE_TIERS.length) endGame(); else startLevel(game.stages[game.at]);
});
// The keyboard: R turns the chosen part, Delete removes it, Ctrl+Z undoes
addEventListener('keydown', e => {
  if (!board || run || !$('s-juego').classList.contains('active') || e.target.closest?.('input, textarea')) return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
  else if (chosen && (e.key === 'r' || e.key === 'R')) $('btn-girar').click();
  else if (chosen && (e.key === 'Delete' || e.key === 'Backspace')) $('btn-quitar').click();
  else if (e.key === 'Escape') { chosen = null; picked = null; say(L.elige); tray(); controls(); draw(); }
});
$('btn-probar').addEventListener('click', () => {
  unlockAudio();
  if (run) {
    if (run.state === 'running' && attemptPath.length >= 2) {
      lastAttempt = { path: attemptPath, end: { x: run.ball.x, y: run.ball.y, state: 'stopped' } };
    }
    run = null; say(L.elige); tray(); controls(); draw(); return;
  }
  picked = null; chosen = null; trail = []; ghost = null; popped = false; won = false;
  lastAttempt = null; attemptPath = [[board.level.start.x, board.level.start.y]];
  comboStep = 0; hitParts = new Set(); wasInFan = false; wasSettling = false;
  SOUND.launch();
  run = newRun(board, { contacts: true }); last = performance.now(); acc = 0; emerge = 0;
  say(''); tray(); controls();
});
$('btn-jugar').addEventListener('click', () => {
  unlockAudio();
  const day = today(), first = save.day !== day;
  if (first) { save.day = day; keep(); }
  startGame(first ? daySeed(day) : Math.floor(Math.random() * 2 ** 31));
});
$('btn-siguiente').addEventListener('click', nextStage);
$('btn-otra').addEventListener('click', () => { unlockAudio(); startGame(Math.floor(Math.random() * 2 ** 31)); });
function nextStage() {
  if ($('resultado').hidden) return;
  clearTimeout(game.auto);
  game.at++;
  if (game.at >= STAGE_TIERS.length) endGame(); else startLevel(game.stages[game.at]);
}
// The page hidden (a call, another app) stops the clock; back, it runs again
document.addEventListener('visibilitychange', () => { if (game && !game.over) last = performance.now(); });

/** The game's end: every stage played, or the clock at 0:00. The result explains the sum. */
function endGame() {
  if (game.over) return;
  game.over = true; game.paused = true; run = null;
  store.clear(); renderResumeSlot();
  for (let i = game.done.length; i < STAGE_TIERS.length; i++) game.done.push({ ok: false, pts: 0, stars: 0, ms: 0 });
  const total = totalOf(), passed = game.done.filter(d => d.ok).length, isBest = total > (save.best || 0);
  if (isBest) { save.best = total; keep(); }
  trackFinish({ detalle: `${total} pts · ${passed}/5 stages · ${game.done.map(d => d.ok ? d.stars : 0).join('')} stars · ${mmss(CLOCK_MS - game.left)} used · seed ${game.seed}` });
  $('fin-sello').textContent = isBest ? L.record : game.left <= 0 ? L.sinTiempo : L.finJuego;
  $('fin-sello').className = `sello ${isBest ? 'record' : 'fin'}`;
  $('fin-puntos').textContent = total;
  $('fin-linea').textContent = fmt(L.superadas, passed);
  $('fin-tabla').replaceChildren(
    el('thead', {}, el('tr', {}, ...L.columnas.map(c => el('th', {}, c)))),
    el('tbody', {}, ...game.done.map((d, i) => el('tr', { class: d.ok ? '' : 'no' },
      el('td', {}, String(i + 1)), el('td', {}, L.dificultad[STAGE_TIERS[i]]),
      el('td', { class: 'estrellas-td' }, d.ok ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : '—'),
      el('td', {}, d.ok ? mmss(d.ms) : '—'),
      el('td', {}, d.ok ? `${PUNTOS_ETAPA} + ${d.pts - PUNTOS_ETAPA}` : '0'))),
      el('tr', { class: 'rapidez' }, el('td', { colspan: 4 }, fmt(L.rapidez, mmss(CLOCK_MS - game.left))), el('td', {}, `+${speedPoints()}`)),
      el('tr', { class: 'total' }, el('td', { colspan: 4 }, L.total), el('td', {}, String(total)))));
  $('fin-leyenda').textContent = L.leyenda;
  $('fin-mejor').textContent = isBest ? '' : fmt(L.tuMejor, save.best);
  const unsolved = game.done.map((d, i) => d.ok ? -1 : i).filter(i => i >= 0);
  const solBox = $('fin-solucion');
  if (!unsolved.length || !game.stages?.length) {
    solBox.hidden = true; sol.board = null;
  } else {
    solBox.hidden = false;
    $('fin-solucion-tabs').replaceChildren(...(unsolved.length > 1 ? unsolved.map(idx => el('button', {
      type: 'button', class: 'chip', onClick: () => solPick(idx),
    }, fmt(L.solucionTab, idx + 1))) : []));
    solPick(unsolved[0]);
  }
  const tarjeta = game.done.map((d, i) => `${i + 1}. ${d.ok ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : '✖️'}`).join('\n');
  const compartirSlot = $('fin-compartir');
  if (compartirSlot) {
    compartirSlot.replaceChildren(botonResultadoSolo({
      C, emoji: manifest.emoji, juego: 'Artefactos',
      puntaje: `${total}/85`, tiempo: mmss(CLOCK_MS - game.left),
      tarjeta, url: location.href.split('?')[0],
      alTocar: () => SOUND.place(), bajada: L.lema,
    }));
  }
  // The rankings (D-212): signed in, the game is recorded and said in one line; not yet, the offer to make it count
  const table = rankingTable();
  $('fin-ranking').replaceChildren(table);
  $('fin-contar').replaceChildren(avisoPartida({ juego: GAME_ID, s: total, ms: CLOCK_MS - game.left, alAnotar: () => table.recargar(), alTocar: () => SOUND.place() }));
  $('fin-salidas').replaceChildren(salidasFin('lab', { lang, raiz: '../../' }));
  show('s-fin');
  levelChips();
  $('btn-otra').focus({ preventScroll: true });
}

function finish(state) {
  if (game.over) return;
  if (state === 'won') {
    SOUND.won(); vibrate([30, 40, 30]);
    const gotGear = !level.gear || !!run?.gear?.got;
    const n = board.placed.length, st = Math.max(0, starsOf(level, n, gotGear) - game.hints), ms = game.stageAt - game.left;
    const pts = PUNTOS_ETAPA + PUNTOS_ESTRELLAS[st];
    game.done.push({ ok: true, stars: st, ms, pts, id: level.id });
    game.paused = true;   // the summary stops the clock
    saveSession();
    const lastOne = game.at + 1 >= STAGE_TIERS.length;
    $('res-titulo').textContent = fmt(L.superada, game.at + 1);
    $('res-estrellas').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
    const extra = level.gear && !gotGear ? ` ${L.sinEngranaje}` : '';
    $('res-linea').textContent = `${fmt(L.linea[n === 1 ? 0 : 1], n)} ${fmt(L.enTiempo, mmss(ms))} +${pts}${extra}`;
    document.body.classList.add('ganado');
    $('btn-siguiente').textContent = lastOne ? L.verResultado : L.siguiente;
    $('resultado').hidden = false;
    $('btn-siguiente').focus({ preventScroll: true });
  } else {
    SOUND.fail(); vibrate(60);
    say(L.fallos[state]);
  }
}

/* ------------------------------------------------------------------ */
/* Drawing (scene.js) and the loop                                     */
/* ------------------------------------------------------------------ */
const scene = escena(canvas);
let ghost = null, hint = null, dragging = null, popped = false, won = false, roll = 0;
// On Probar the ball first slides out of its pipe (0→1 over EMERGE_S), then the run starts
const EMERGE_S = 0.35;
let emerge = 1;
function size() { if (scene.size()) draw(); }
new ResizeObserver(size).observe($('tablero'));
function draw() {
  let fading = null;
  if (letGo) { const a = 1 - (performance.now() - letGo.at) / FADE_MS; if (a > 0) fading = { part: letGo.part, a }; else letGo = null; }
  scene.draw({ board, run, chosen, fading, ghost, hint, dragging, trail, roll, won, popped, emerge, lastAttempt, stage: game ? game.at : 0 });
}
// With a mouse, the picked part follows the pointer as a ghost before the click
function mouseGhost(e) {
  if (e.pointerType !== 'mouse' || run || !board || !picked || drag) return;
  const at = boardAt(e);
  if (!at || e.target !== canvas) { if (ghost) { ghost = null; draw(); } return; }
  const [c, r] = snap(...at), g = { type: picked, c, r, dir: 1 };
  g.ok = fits(board, g); ghost = g; draw();
}
canvas.addEventListener('pointerleave', () => { if (!drag && ghost) { ghost = null; draw(); } });

/* The loop: a fixed step, so the ball runs the same on every phone (and as the tests play it) */
const STEP = 1 / 120;
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const onBoard = $('s-juego').classList.contains('active');
  // The game's clock: it runs while building and testing a stage, and ends the game at 0:00
  if (game && !game.over && !game.paused && onBoard && !document.hidden) {
    game.left -= dt * 1000; clock();
    if (game.left <= 0) { game.left = 0; clock(); SOUND.fail(); endGame(); }
  }
  if (onBoard) scene.tick(dt);
  if (run && emerge < 1) emerge = Math.min(1, emerge + dt / EMERGE_S);
  else if (run && run.state === 'running') {
    acc += dt;
    while (acc >= STEP && run.state === 'running') {
      const vx = run.ball.vx;
      stepRun(run, STEP); acc -= STEP;
      roll += vx * STEP / R;
      for (const e of run.events.splice(0)) {
        if (e.type === 'touch') scene.contact(e);
        else if (e.type === 'knock') {
          const kind = e.seg?.[4] === 'cup' ? 'cup' : e.part ? 'beam' : 'wall';
          SOUND.knock(e.v, kind);
          if (e.part && !hitParts.has(e.part)) { hitParts.add(e.part); SOUND.combo(comboStep++); }
        } else if (e.type === 'boing') {
          if (e.part && !hitParts.has(e.part)) { hitParts.add(e.part); SOUND.combo(comboStep++); }
          SOUND.boing(comboStep);
          if (e.part) scene.boing(e.part); scene.burst(run.ball.x, run.ball.y + R, [scene.C.lime, '#ffffff'], 8, 3);
        } else if (e.type === 'switch') {
          scene.burst(e.x, e.y, [scene.C.lime, '#ffffff'], 12, 3);
          if (e.part && !hitParts.has(e.part)) { hitParts.add(e.part); SOUND.combo(comboStep++); }
        } else if (e.type === 'gateOpen') {
          SOUND.unlock();
          const g = board.level.fixed.find(f => f.type === 'gate');
          if (g) scene.burst((g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2, [scene.C.orange, scene.C.lime, '#ffffff'], 18, 4);
        } else if (e.type === 'gear') {
          SOUND.gear();
          scene.burst(e.x, e.y, [scene.C.yellow, '#ffffff', scene.C.orange], 16, 4);
        } else if (e.type === 'cannonLoad') {
          SOUND.cannonLoad();
          if (e.part && !hitParts.has(e.part)) { hitParts.add(e.part); SOUND.combo(comboStep++); }
        } else if (e.type === 'cannonFire') {
          SOUND.cannonFire(); vibrate(18);
          scene.fire(e.part);
          scene.burst(e.x, e.y, [scene.C.yellow, scene.C.orange, '#ffffff'], 14, 4.5);
        } else if (e.type === 'portal') {
          SOUND.portal(); trail = [];
          scene.burst(e.x1, e.y1, [scene.C.cyan, '#ffffff'], 14, 4);
          scene.burst(e.x2, e.y2, [scene.C.pink, '#ffffff'], 14, 4);
        } else if (e.type === 'boom') { popped = true; trail = []; scene.explode(e.x, e.y); SOUND.boom(); vibrate([40, 30, 80]); }
        else if (e.type === 'spiked') { popped = true; scene.burst(e.x, e.y, [scene.C.pink, scene.C.red, '#ffffff'], 26, 5); }
        else if (e.type === 'won') { won = true; const g = board.level.goal; scene.burst(g.c + 1, g.r + 0.3, [scene.C.yellow, scene.C.pink, scene.C.cyan, scene.C.lime], 46, 7); }
      }
      if (run.inFan && !wasInFan) {
        SOUND.wind();
        if (run.fanPart && !hitParts.has(run.fanPart)) { hitParts.add(run.fanPart); SOUND.combo(comboStep++); }
      }
      wasInFan = run.inFan;
      const settling = run.settle > 0;
      if (settling && !wasSettling) SOUND.settle();
      wasSettling = settling;
    }
    const prev = attemptPath[attemptPath.length - 1];
    if (attemptPath.length < 400 && (!prev || Math.hypot(run.ball.x - prev[0], run.ball.y - prev[1]) >= 0.22)) {
      attemptPath.push([run.ball.x, run.ball.y]);
    }
    if (!run.held) { trail.push([run.ball.x, run.ball.y]); if (trail.length > 18) trail.shift(); }
    if (run.state !== 'running') {
      const s = run.state;
      if (s === 'won') lastAttempt = null;
      else {
        if (attemptPath.length < 400) attemptPath.push([run.ball.x, run.ball.y]);
        lastAttempt = { path: attemptPath, end: { x: run.ball.x, y: run.ball.y, state: s } };
      }
      // the result waits a moment, so the pop or the confetti is seen
      setTimeout(() => {
        finish(s);
        if (s !== 'won') { run = null; popped = false; trail = []; tray(); controls(); draw(); } else controls();
      }, s === 'won' ? 650 : s === 'boom' ? 1100 : 450);   // the explosion plays out before the verdict
    }
  }
  // Once the ball stops (a win, a failure, Parar), its trail plays out instead of hanging there
  if ((!run || run.state !== 'running') && trail.length) trail.splice(0, 2);
  if (onBoard && board) draw();
  demoFrame(dt);
  solFrame(dt);
  requestAnimationFrame(frame);
}

/*
 * Auto-playing solution previews (cover demo and end-screen unsolved replay). Each part glides into
 * its slot, then the ball drops and runs the machine. Under reduced motion, the replay stays static.
 */
const GLIDE = 0.75, PAUSE = 0.25;
const ease = x => 1 - (1 - x) ** 3;
const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function loadPlayback(pb, lv, stage = 0) {
  pb.board = newBoard(lv); pb.board.placed = [];
  pb.parts = lv.solution.map(p => ({ dir: 1, ...p }));
  pb.k = 0; pb.t = 0; pb.run = null; pb.trail = []; pb.wait = 0; pb.won = false; pb.roll = 0; pb.stage = stage;
  if (reducedMotion && pb.staticOnReduce) {
    pb.board.placed = pb.parts.map(p => ({ ...p }));
    pb.scene.draw({ board: pb.board, run: null, chosen: null, ghost: null, hint: null, trail: [], roll: 0, won: false, popped: false, stage });
  }
}
function stepPlayback(pb, dt, onDone) {
  if (!pb.board) return;
  if (reducedMotion && pb.staticOnReduce) return;
  pb.scene.tick(dt);
  let moving = null, target = null;
  if (!pb.run) {
    const goal = pb.parts[pb.k];
    pb.t += dt;
    const k = Math.min(1, pb.t / GLIDE), e = ease(k), fromC = goal.c + (pb.k % 2 ? -2 : 2), fromR = ROWS + 0.5;
    moving = { ...goal, c: fromC + (goal.c - fromC) * e, r: fromR + (goal.r - fromR) * e - Math.sin(k * Math.PI) * 1.2 };
    target = k < 1 ? goal : null;
    if (k >= 1 && pb.t >= GLIDE) {
      if (!pb.board.placed.includes(goal)) { pb.board.placed.push(goal); pb.scene.burst(goal.c + 1, goal.r + 0.6, [pb.scene.C.yellow, '#ffffff'], 8, 2.5); }
      moving = null;
      if (pb.t >= GLIDE + PAUSE) { pb.k++; pb.t = 0; if (pb.k >= pb.parts.length) pb.run = newRun(pb.board, { contacts: true }); }
    }
  } else if (pb.run.state === 'running') {
    for (let t = 0; t < dt && pb.run.state === 'running'; t += STEP) {
      pb.roll += pb.run.ball.vx * STEP / R; stepRun(pb.run, STEP);
      for (const e of pb.run.events.splice(0)) {
        if (e.type === 'touch') pb.scene.contact(e);
        if (e.type === 'boing' && e.part) pb.scene.boing(e.part);
        if (e.type === 'switch') pb.scene.burst(e.x, e.y, [pb.scene.C.lime, '#ffffff'], 10, 3);
        if (e.type === 'gateOpen') { const g = pb.board.level.fixed.find(f => f.type === 'gate'); if (g) pb.scene.burst((g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2, [pb.scene.C.orange, pb.scene.C.lime], 14, 3.5); }
        if (e.type === 'gear') pb.scene.burst(e.x, e.y, [pb.scene.C.yellow, '#ffffff'], 12, 3.5);
        if (e.type === 'cannonFire') { pb.scene.fire(e.part); pb.scene.burst(e.x, e.y, [pb.scene.C.yellow, pb.scene.C.orange], 12, 4); }
        if (e.type === 'portal') { pb.trail = []; pb.scene.burst(e.x1, e.y1, [pb.scene.C.cyan, '#ffffff'], 12, 3.5); pb.scene.burst(e.x2, e.y2, [pb.scene.C.pink, '#ffffff'], 12, 3.5); }
        if (e.type === 'won') { pb.won = true; const g = pb.board.level.goal; pb.scene.burst(g.c + 1, g.r + 0.3, [pb.scene.C.yellow, pb.scene.C.pink, pb.scene.C.cyan], 30, 6); }
      }
    }
    pb.trail.push([pb.run.ball.x, pb.run.ball.y]); if (pb.trail.length > 18) pb.trail.shift();
  } else {
    if (pb.trail.length) pb.trail.splice(0, 2);
    if ((pb.wait += dt) > 1.6) onDone();
  }
  pb.scene.draw({ board: pb.board, run: pb.run, chosen: null, ghost: moving && { ...moving, ok: true }, hint: target, trail: pb.trail, roll: pb.roll, won: pb.won, popped: false, stage: pb.stage });
}

const demo = { scene: escena($('demo')), board: null, run: null, trail: [], wait: 0, roll: 0, won: false, parts: [], k: 0, t: 0, stage: 0, staticOnReduce: false };
const demoNext = () => loadPlayback(demo, POOL[Math.floor(Math.random() * POOL.length)], 0);
new ResizeObserver(() => demo.scene.size()).observe($('demo'));
function demoFrame(dt) {
  if (!$('s-portada').classList.contains('active')) return;
  if (!demo.board) demoNext();
  stepPlayback(demo, dt, demoNext);
}

const sol = { scene: escena($('solucion-lienzo')), board: null, run: null, trail: [], wait: 0, roll: 0, won: false, parts: [], k: 0, t: 0, stage: 0, staticOnReduce: true };
function solPick(idx) {
  const lv = game?.stages?.[idx];
  if (!lv) return;
  $('fin-solucion-titulo').textContent = fmt(L.solucionTitulo, idx + 1);
  const label = fmt(L.solucionTab, idx + 1);
  for (const b of $('fin-solucion-tabs').children) b.classList.toggle('on', b.textContent === label);
  loadPlayback(sol, lv, idx);
  requestAnimationFrame(() => {
    sol.scene.size();
    if (reducedMotion) sol.scene.draw({ board: sol.board, run: null, chosen: null, ghost: null, hint: null, trail: [], roll: 0, won: false, popped: false, stage: idx });
  });
}
new ResizeObserver(() => sol.scene.size()).observe($('solucion-lienzo').parentElement);
function solFrame(dt) {
  if (!$('s-fin').classList.contains('active') || $('fin-solucion').hidden || !sol.board) return;
  stepPlayback(sol, dt, () => loadPlayback(sol, game.stages[sol.stage], sol.stage));
}

$('sound-slot').append(soundToggle());
$('lang-slot').append(coverLangToggle());
initSound();
texts();
// The game's icon beside its title, under the animation; the ranking with its sign-in, which the row
// «📖 Instrucciones · 👤 Entrar» takes into its dialog (C-22)
document.querySelector('#s-portada h1').prepend(gameIcon(manifest, { class: 'titulo-icono' }), ' ');
$('rk-slot').append(bloqueJugador({ alTocar: () => SOUND.place() }), rankingTable());
coverWithDialogs($('s-portada'), { lang, alTocar: () => SOUND.place() });
requestAnimationFrame(frame);
// For the end-to-end script: the game's state, and a level's solution to play it like a player would
window.__artifacts = { get board() { return board; }, get run() { return run; }, get game() { return game; }, LEVELS, POOL, get level() { return level; }, get chosen() { return chosen; }, get lastAttempt() { return lastAttempt; }, startGame, stagesFor, fits, fixedSegments };
