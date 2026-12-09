/**
 * Espejos (Mirrors), a lab game (D-395): a logic puzzle for one player. A lantern fires one beam of
 * light; the player places the stage's mirrors on the board so that it bounces through every star,
 * then taps ▶ Encender to watch the light run. Every stage has one answer (the pool of levels.js, made
 * by tools/generators/mirrors-levels.mjs), so it is solved by thinking, not by trying.
 *
 * The rules (the beam, the search, the score) are engine.js; the drawing is scene.js; this file is the
 * screens, the input, the sound and the game's clock. Texts in rules.js, in es, en and pt (C-3).
 */
import { escena, PAD } from './scene.js';
import { POOL } from './levels.js';
import { GAME_ID, STAGE_TIERS, LOCALES } from './rules.js';
import { el, vibrate } from '../../assets/js/ui.js';
import { initSound, soundToggle, isMuted } from '../../assets/js/sound.js';
import { getLang, coverLangToggle, COMMON } from '../../assets/js/i18n.js';
import { footerInto } from '../../assets/js/site-footer.js';
import { createSessionStore } from '../../assets/js/session.js';
import { botonResultadoSolo } from '../../assets/js/compartir.js';
import { finDePartida } from '../../assets/js/ranking.js';
import { coverWithDialogs } from '../../assets/js/cover-dialogs.js';
import { salidasFin } from '../../assets/js/fin.js';
import { trackVisit, trackStart, trackFinish } from '../../assets/js/transport/stats.js';
import { abrirComentario } from '../../assets/js/labs-idioma.js';
import manifest from '../../assets/js/manifests/labs/mirrors.js';
import { COLS, ROWS, trace, canPlace, starsOf, stagePoints, speedPoints, CLOCK_MS, MAX_SCORE, STAGE_POINTS } from './engine.js';

trackVisit();   // the site's traffic (D-208)

// The best and the day last played, under the key every game's solo record uses (storage-keys.js knows `*:record-solo`)
const KEY = 'juegos-de-salon:mirrors:record-solo';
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
  portal: () => { tone(620, 1240, 0.14, 'sine', 0.07); tone(930, 1480, 0.16, 'triangle', 0.05, 0.04); },
  won: () => { tone(660, 660, 0.1, 'triangle'); tone(880, 880, 0.1, 'triangle', 0.1, 0.1); tone(1320, 1320, 0.3, 'triangle', 0.1, 0.2); },
  fail: () => tone(300, 110, 0.3, 'sawtooth', 0.07),
};

/*
 * A game, as Artefactos' and Tren en Vilo's: five stages of growing difficulty against one clock. Each
 * stage is drawn from its tier of the pool: 1 mirror, 2, 3, 3 with a prism, 4 with a prism and
 * wormholes. The first game of the day draws with the day's seed, the same five for everyone; «Jugar
 * otra vez» draws another five. The clock runs while placing and lighting, stops while a stage's
 * summary is open or the page is hidden; at 0:00 the game ends where it is. The score is engine.js's.
 */
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daySeed = day => [...day].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** The five stages for a seed: one level of each tier in STAGE_TIERS. */
export function stagesFor(seed) {
  const r = seeded(seed);
  return STAGE_TIERS.map(t => { const tier = POOL.filter(l => l.tier === t); return tier[Math.floor(r() * tier.length)]; });
}
let save = { best: 0, day: null };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { /* nothing kept */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* not kept */ } };

// The game in play: its stages, the one on the board, what each scored, and the clock
let game = null, level = null;
let mirrors = [], history = [], beam = null, lit = new Set(), hint = null, firing = false, tries = 0, hints = 0, bounces = 0, starsLit = 0;
function newGame(seed) { game = { seed, stages: stagesFor(seed), at: 0, done: [], left: CLOCK_MS, stageAt: CLOCK_MS, paused: true, over: false }; }
function saveSession() {
  if (!game || game.over) return;
  store.save({ mode: 'solo', state: { seed: game.seed, at: game.at, done: game.done, left: game.left, stageAt: game.stageAt } });
}
// A game left with a stage's summary open was saved before «Siguiente»: it goes on at the stage after the ones it already scored
const resumeAt = st => Math.max(st.at, st.done.length);
function resumeGame(st) {
  game = { seed: st.seed, stages: stagesFor(st.seed), at: resumeAt(st), done: st.done, left: Math.max(1000, st.left || CLOCK_MS), stageAt: 0, paused: true, over: false };
  if (game.at >= STAGE_TIERS.length) endGame(); else startLevel(game.stages[game.at]);
}
function renderResumeSlot() {
  const st = store.load()?.state;
  if (!st || st.seed == null || !Array.isArray(st.done) || !(st.at >= 0 && st.at < STAGE_TIERS.length)) { $('resume-slot').replaceChildren(); return; }
  $('resume-slot').replaceChildren(el('div', { class: 'panel stack resume-card' },
    el('p', { class: 'resume-title' }, fmt(L.resumeTitle, Math.min(resumeAt(st) + 1, STAGE_TIERS.length))),
    el('div', { class: 'resume-actions' },
      el('button', { type: 'button', class: 'btn btn--yellow btn--sm', id: 'btn-resume', onClick: () => { unlockAudio(); resumeGame(st); } }, L.resume),
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'btn-discard', onClick: () => { store.clear(); renderResumeSlot(); } }, L.discard))));
}
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const passedCount = () => game.done.filter(d => d.ok).length;
const totalOf = () => game.done.reduce((a, d) => a + d.pts, 0) + speedPoints(game.left, passedCount());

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
  if ($('s-cover').classList.contains('active')) { footerInto($('foot'), { screen: 'mirrors-cover', inbox: false, options: [comment()], lang }); return; }
  const b = comment(), [ic, ...label] = b.textContent.split(' ');
  b.className = 'op-propia'; b.replaceChildren(el('span', { class: 'ic', 'aria-hidden': 'true' }, ic), ' ', el('span', {}, label.join(' ')));
  $('foot').replaceChildren(el('div', { class: 'footer-links tiles chips' }, b));
}
function texts() {
  document.documentElement.lang = lang; document.title = L.docTitle;
  $('btn-back').textContent = L.lab; $('title').textContent = L.title; $('tagline').textContent = L.tagline;
  $('how-title').textContent = L.howTitle;
  $('steps').replaceChildren(...L.how.map(([e, t]) => el('li', {}, el('span', { 'aria-hidden': 'true' }, e), el('span', {}, t))));
  $('btn-play').textContent = L.play; $('btn-fire').textContent = L.fire; $('btn-undo').textContent = L.undo;
  $('btn-hint').textContent = L.hint; $('btn-give-up').textContent = L.giveUp; $('btn-again').textContent = L.again;
  comment = () => el('button', {
    type: 'button', class: 'link-btn', id: 'btn-comment',
    onClick: () => abrirComentario({ T: L.comment, contexto: { juego: GAME_ID, etapa: game ? game.at + 1 : null, nivelId: level?.id, pantalla: $('s-play').classList.contains('active') ? 'juego' : 'portada', url: location.pathname + location.search, pantallaTam: `${innerWidth}×${innerHeight}`, navegador: navigator.userAgent.slice(0, 160) } }),
  }, L.commentOpen);
  foot(); bestChip(); renderResumeSlot();
}
const bestChip = () => $('best').replaceChildren(save.best ? el('span', { class: 'chip', id: 'best-chip' }, fmt(L.best, save.best)) : '');

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */
const canvas = $('canvas');
const scene = escena(canvas);
function startLevel(lv) {
  level = lv; mirrors = []; history = []; beam = null; lit = new Set(); hint = null; firing = false; tries = 0; hints = 0;
  scene.reset(true); giveUpArmed(false);
  $('summary').hidden = true; document.body.classList.remove('lit');
  $('stage').textContent = fmt(L.stage, game.at + 1); $('difficulty').textContent = L.difficulty[lv.tier];
  // the stage announced big over the board for a moment (restarting its animation), then only the header keeps it
  $('announce-stage').textContent = $('stage').textContent; $('announce-difficulty').textContent = $('difficulty').textContent;
  const an = $('announce'); an.classList.remove('show'); void an.offsetWidth; an.classList.add('show');
  $('dots').replaceChildren(...STAGE_TIERS.map((_, i) => el('span', { class: i < game.at ? (game.done[i]?.ok ? 'ok' : 'no') : i === game.at ? 'now' : '' })));
  say(L.meet[lv.tier] || L.sayStart);   // what is new on this stage says what it does, once it shows up
  game.stageAt = game.left; game.paused = false;
  saveSession(); tray(); controls(); clock();
  show('s-play');
  requestAnimationFrame(size);
}
function clock() { const c = $('clock'); c.textContent = mmss(game.left); c.classList.toggle('late', game.left < 30000); }
/** Jugar: a new game of five stages (the day's five the first time today), from stage 1. */
function startGame(seed) {
  newGame(seed);
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 });
  startLevel(game.stages[0]);
}
function say(t) { $('message').textContent = t; }
/** The tray: one mirror per one the stage gives; those on the board stay faint. */
function tray() {
  const left = level.mirrors - mirrors.length, box = $('tray');
  box.setAttribute('aria-label', fmt(L.trayLabel, left));
  const items = Array.from({ length: level.mirrors }, (_, i) => [el('canvas', { 'aria-hidden': 'true' }), i >= left]);
  box.replaceChildren(...items.map(([cv]) => cv));
  requestAnimationFrame(() => { for (const [cv, faint] of items) escena(cv).piece(0, faint); });
}
function controls() {
  $('btn-fire').disabled = firing; $('btn-undo').disabled = firing || !history.length;
  $('btn-hint').disabled = firing; $('btn-give-up').disabled = firing && !!beam?.tr.won;
}
const remember = () => { history.push(mirrors.map(m => [...m])); if (history.length > 40) history.shift(); };
/** Any change to the board: the last try's beam and its lit stars go, and a hint already followed too. */
function changed() {
  beam = null; lit = new Set(); scene.reset();
  if (hint && mirrors.some(m => m[0] === hint[0] && m[1] === hint[1] && m[2] === hint[2])) hint = null;
  tray(); controls();
}
/** One tap on a cell: an empty one takes a mirror «/»; a mirror turns to «\»; turned, it goes back to the tray. */
function tap(c, r) {
  if (firing || !level || game.paused) return;
  unlockAudio();
  const i = mirrors.findIndex(m => m[0] === c && m[1] === r);
  if (i >= 0) {
    remember();
    if (mirrors[i][2] === 0) { mirrors[i][2] = 1; scene.turned(c, r); SOUND.turn(); vibrate(10); say(L.sayTurned); }
    else { mirrors.splice(i, 1); scene.removed(c, r, 1); SOUND.remove(); vibrate(12); say(L.sayRemoved); }
  } else if (!canPlace(level, c, r)) { SOUND.no(); vibrate([10, 30, 10]); say(L.sayTaken); return; }
  else if (mirrors.length >= level.mirrors) {
    SOUND.no(); vibrate([10, 30, 10]); say(L.sayNoneLeft);
    const t = $('tray'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); return;
  } else { remember(); mirrors.push([c, r, 0]); scene.placed(c, r); SOUND.place(); vibrate(15); say(L.sayPlaced); }
  changed();
}
canvas.addEventListener('pointerdown', e => {
  const b = canvas.getBoundingClientRect(), cells = COLS + PAD * 2;
  const c = Math.floor((e.clientX - b.left) / b.width * cells - PAD), r = Math.floor((e.clientY - b.top) / b.width * cells - PAD);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
  e.preventDefault(); tap(c, r);
});
function undo() {
  const h = history.pop(); if (!h || firing) return;
  mirrors = h; scene.reset(true); SOUND.place(); say(L.sayUndone); changed();
}
$('btn-undo').addEventListener('click', undo);
/* A hint: where one mirror of the answer goes, and how it lies. Each one costs a star, down to none. */
$('btn-hint').addEventListener('click', () => {
  if (firing || !level) return;
  const want = level.solution.find(s => !mirrors.some(m => m[0] === s[0] && m[1] === s[1] && m[2] === s[2]));
  if (!want) { hint = null; say(L.sayNoHint); return; }
  if (!hint || hint.join() !== want.join()) hints++;   // the same hint shown again costs nothing more
  hint = want; SOUND.turn(); say(L.sayHint);
});
/* Giving a stage up: a second tap within 3 s confirms it (U-15); it counts as not passed and the next one starts */
let armed = null;
function giveUpArmed(on) {
  clearTimeout(armed); armed = on ? setTimeout(() => giveUpArmed(false), 3000) : null;
  $('btn-give-up').textContent = on ? L.sure : L.giveUp; $('btn-give-up').classList.toggle('btn--danger', on);
}
$('btn-give-up').addEventListener('click', () => {
  if (!game || game.over || !$('summary').hidden) return;
  if (!armed) return giveUpArmed(true);
  giveUpArmed(false); firing = false; beam = null;
  game.done.push({ ok: false, pts: 0, stars: 0, ms: game.stageAt - game.left, id: level.id });
  SOUND.fail(); say(L.saySkipped);
  game.at++; saveSession();
  if (game.at >= STAGE_TIERS.length) endGame(); else startLevel(game.stages[game.at]);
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
  else SOUND.out();
}
function finish() {
  if (game.over) return;
  if (beam.tr.won) {
    SOUND.won(); vibrate([30, 40, 30]); scene.celebrate(level);
    const st = starsOf(tries, hints), ms = game.stageAt - game.left, pts = stagePoints(st);
    game.done.push({ ok: true, stars: st, ms, pts, id: level.id });
    game.paused = true;   // the summary stops the clock
    saveSession();
    setTimeout(() => {
      if (game.over || !game.paused) return;
      $('summary-title').textContent = fmt(L.cleared, game.at + 1);
      $('summary-stars').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
      $('summary-line').textContent = `${fmt(L.tries[tries === 1 ? 0 : 1], tries)} ${fmt(L.inTime, mmss(ms))} +${pts}`;
      document.body.classList.add('lit');
      $('btn-next').textContent = game.at + 1 >= STAGE_TIERS.length ? L.seeResult : L.next;
      $('summary').hidden = false; $('btn-next').focus({ preventScroll: true });
    }, 900);
  } else {
    const dark = level.stars.length - beam.tr.lit.length;
    SOUND.fail(); vibrate(60); say(fmt(L.missed[dark === 1 ? 0 : 1], dark));
    beam.ghost = true; firing = false; controls();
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
  game.at++;
  if (game.at >= STAGE_TIERS.length) endGame(); else startLevel(game.stages[game.at]);
});
$('btn-again').addEventListener('click', () => { unlockAudio(); startGame(Math.floor(Math.random() * 2 ** 31)); });

/** The game's end: every stage played, or the clock at 0:00. The result explains the sum (C-19). */
function endGame() {
  if (game.over) return;
  game.over = true; game.paused = true; firing = false;
  store.clear(); renderResumeSlot();
  for (let i = game.done.length; i < STAGE_TIERS.length; i++) game.done.push({ ok: false, pts: 0, stars: 0, ms: 0 });
  const total = totalOf(), passed = passedCount(), isBest = total > (save.best || 0), used = mmss(CLOCK_MS - game.left), speed = speedPoints(game.left, passed);
  if (isBest) { save.best = total; keep(); }
  trackFinish({ detalle: `${total} pts · ${passed}/5 stages · ${game.done.map(d => d.ok ? d.stars : 0).join('')} stars · ${used} used · seed ${game.seed}` });
  $('result-stamp').textContent = isBest ? L.record : game.left <= 0 ? L.timeUp : L.done;
  $('result-score').textContent = total;
  $('result-line').textContent = fmt(L.passed, passed);
  $('result-table').replaceChildren(
    el('thead', {}, el('tr', {}, ...L.columns.map(c => el('th', {}, c)))),
    el('tbody', {}, ...game.done.map((d, i) => el('tr', { class: d.ok ? '' : 'no' },
      el('td', {}, String(i + 1)), el('td', {}, L.difficulty[STAGE_TIERS[i]]),
      el('td', { class: 'stars-td' }, d.ok ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : '—'),
      el('td', {}, d.ok ? mmss(d.ms) : '—'),
      el('td', {}, d.ok ? `${STAGE_POINTS} + ${d.pts - STAGE_POINTS}` : '0'))),
      el('tr', { class: 'speed' }, el('td', { colspan: 4 }, fmt(L.speed, used)), el('td', {}, `+${speed}`)),
      el('tr', { class: 'total' }, el('td', { colspan: 4 }, L.total), el('td', {}, String(total)))));
  $('result-legend').textContent = L.legend;
  $('result-best').textContent = isBest ? '' : fmt(L.yourBest, save.best);
  // The stages left dark: how each one lit, played by itself
  const dark = game.done.map((d, i) => d.ok ? -1 : i).filter(i => i >= 0);
  $('solution').hidden = !dark.length; sol.level = null;
  if (dark.length) {
    $('solution-tabs').replaceChildren(...(dark.length > 1 ? dark.map(i => el('button', { type: 'button', class: 'chip', onClick: () => solPick(i) }, fmt(L.solutionTab, i + 1))) : []));
    solPick(dark[0]);
  }
  $('result-share').replaceChildren(botonResultadoSolo({
    C, emoji: manifest.emoji, juego: L.title, puntaje: `${total}/${MAX_SCORE}`, tiempo: used,
    tarjeta: game.done.map((d, i) => `${i + 1}. ${d.ok ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : '✖️'}`).join('\n'),
    url: location.href.split('?')[0], alTocar: () => SOUND.place(), bajada: L.tagline,
  }));
  finDePartida({ juego: GAME_ID, modo: 'solo', alTocar: () => SOUND.place() });
  $('result-exits').replaceChildren(salidasFin('lab', { lang, raiz: '../../' }));
  show('s-result'); bestChip();
  $('btn-again').focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* The loop                                                            */
/* ------------------------------------------------------------------ */
function size() { if (scene.size()) draw(); }
new ResizeObserver(size).observe($('board'));
const draw = () => scene.draw({ level, mirrors, beam, lit, hint, stage: game ? game.at : 0, idle: !firing });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const onBoard = $('s-play').classList.contains('active');
  // The game's clock: it runs while a stage is being placed and lit, and ends the game at 0:00
  if (game && !game.over && !game.paused && onBoard && !document.hidden) {
    game.left -= dt * 1000; clock();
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
  demoFrame(dt); solFrame(dt);
  requestAnimationFrame(frame);
}
// The page hidden (a call, another app) stops the clock; back, it runs again
document.addEventListener('visibilitychange', () => { last = performance.now(); });

/*
 * A board lighting itself (the cover's demo, and on the result each stage left dark): the answer's
 * mirrors glide in one by one, the lantern fires, the stars light, and after a moment it starts over.
 * Under reduced motion the result's one stays still, with its answer on and its beam drawn.
 */
const GLIDE = 0.7, PAUSE = 0.25;
const easeOut = x => 1 - (1 - x) ** 3;
function loadPlayback(pb, lv, stage = 0) {
  Object.assign(pb, { level: lv, stage, mirrors: [], k: 0, t: 0, beam: null, lit: new Set(), wait: 0 });
  pb.scene.reset(true);
  if (reducedMotion && pb.still) { pb.mirrors = lv.solution.map(m => [...m]); const tr = trace(lv, pb.mirrors); pb.beam = { tr, t: 1e9 }; pb.lit = new Set(tr.lit); }
}
function stepPlayback(pb, dt, onDone) {
  if (!pb.level) return;
  if (reducedMotion && pb.still) { pb.scene.draw(pb); return; }
  pb.scene.tick(dt);
  let floating = null;
  if (!pb.beam) {
    const goal = pb.level.solution[pb.k];
    pb.t += dt;
    const k = Math.min(1, pb.t / GLIDE), e = easeOut(k), fromX = goal[0] + 0.5 + (pb.k % 2 ? -1.5 : 1.5), fromY = ROWS + 0.8;
    if (k < 1) floating = { x: fromX + (goal[0] + 0.5 - fromX) * e, y: fromY + (goal[1] + 0.5 - fromY) * e - Math.sin(k * Math.PI) * 0.9, d: goal[2] };
    else if (pb.mirrors.length === pb.k) { pb.mirrors.push([...goal]); pb.scene.placed(goal[0], goal[1]); }
    if (pb.t >= GLIDE + PAUSE) {
      pb.k++; pb.t = 0;
      if (pb.k >= pb.level.solution.length) { pb.beam = { tr: trace(pb.level, pb.mirrors), t: 0, at: 0 }; pb.scene.fire(); }
    }
  } else if (!pb.beam.done) {
    pb.beam.t += dt * SPEED * 0.8;
    const ev = pb.beam.tr.events;
    while (pb.beam.at < ev.length && ev[pb.beam.at].t <= pb.beam.t) { const e = ev[pb.beam.at++]; if (e.type === 'star') pb.lit.add(e.i); play(e, pb.scene, true); }
    if (pb.beam.t >= pb.beam.tr.T + 1) { pb.beam.done = true; pb.scene.celebrate(pb.level); }
  } else if ((pb.wait += dt) > 2.2) onDone();
  pb.scene.draw({ level: pb.level, mirrors: pb.mirrors, beam: pb.beam, lit: pb.lit, floating, stage: pb.stage, idle: !pb.beam });
}
const demo = { scene: escena($('demo')), level: null };
// the cover shows boards that read at a glance: two or three mirrors, no prism
const DEMOS = POOL.filter(l => l.tier === 2 || l.tier === 3);
let demoAt = Math.floor(Math.random() * DEMOS.length);
const demoNext = () => loadPlayback(demo, DEMOS[demoAt++ % DEMOS.length], demoAt % 5);
new ResizeObserver(() => demo.scene.size()).observe($('demo'));
function demoFrame(dt) {
  if (!$('s-cover').classList.contains('active')) return;
  if (!demo.level) demoNext();
  stepPlayback(demo, dt, demoNext);
}
const sol = { scene: escena($('solution-canvas')), level: null, still: true };
function solPick(i) {
  const lv = game?.stages?.[i]; if (!lv) return;
  $('solution-title').textContent = fmt(L.solutionTitle, i + 1);
  const label = fmt(L.solutionTab, i + 1);
  for (const b of $('solution-tabs').children) b.classList.toggle('on', b.textContent === label);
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
coverWithDialogs($('s-cover'), { lang, alTocar: () => SOUND.place() });
requestAnimationFrame(frame);
// The hook for the end-to-end tests (C-14): the game's state, a tap on a cell, and the day's stages
window.__mirrors = { get game() { return game; }, get level() { return level; }, get mirrors() { return mirrors; }, get beam() { return beam; }, get firing() { return firing; }, get tries() { return tries; }, POOL, tap, fire, startGame, stagesFor };
