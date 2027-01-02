/**
 * Matiz (Hue): state machine and screens (C-2), the only file that touches the DOM with scene.js, which draws the bowl.
 * The rules are in engine.js, the texts in rules.js. Screens: intro → play → result.
 * Two modes, both played alone: the daily colour (three colours, the same for everyone, one mix each; its total goes to
 * the ranking) and practice (endless colours; only the first try at each keeps the streak). A colour of the daily shows
 * its score, compass and hint on a sheet over the bowl; the third's too, and its button opens the day's result (the owner, 2027-01-01). Each
 * practice colour ends on its own result. Every pour is saved to resume it (C-6). Launched by flags/hue (D-517's way);
 * `?cup=<seed>` is the page La Copa, Uno al día and Duels frame (cup/games/hue/): three colours of that seed, told to the cup.
 */
import { $, $$, el, vibrate, confetti } from '../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON, SITIO } from '../assets/js/i18n.js';
import { SFX, soundToggle, initSound, isMuted } from '../assets/js/sound.js';
import { createSessionStore } from '../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../assets/js/transport/stats.js';
import { salidasFin, compactResult } from '../assets/js/fin.js';
import { coverWithDialogs } from '../assets/js/cover-dialogs.js';
import { bloqueTabla, avisoPartida } from '../assets/js/ranking.js';
import { guardarPendienteLocal } from '../assets/js/jugador.js';
import { ponerBuzon } from '../assets/js/buzon.js';
import { botonResultadoSolo, taglineLine } from '../assets/js/compartir.js';
import { createConfirm } from '../assets/js/confirm-tap.js';
import { backGuard } from '../assets/js/back-guard.js';
import { flag } from '../assets/js/flags.js';
import { pageTitle } from '../assets/js/page-titles.js';
import { GAME_ID, LOCALES, colorName, tagText, hintText } from './rules.js';
import * as E from './engine.js';
import { createBowl, createPalette } from './scene.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../assets/js/manifests/hue.js';

/** Framed by La Copa, Uno al día or a duel: the seed of its three colours, the same for everyone in it, or null on the game's own page. */
const CUP = (c => (/^\d{1,10}$/.test(c || '') ? c : null))(new URLSearchParams(location.search).get('cup'));
// Out of the lab, launched by its flag (lab: #seccion-hue): until it is on for this visitor the page sends them home (inside
// a cup it always opens: they chose it for everyone alike)
if (!CUP) flag('hue').then(on => { if (!on) location.replace(new URL('../', import.meta.url).href); }).catch(() => {});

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
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The daily colour's table: its total of 300, then who got there sooner
const VARIANT = 'daily', TABLE = `${GAME_ID}_${VARIANT}`;
const RANKING_TITLE = (C.rk?.titleOf || '{game}').replace('{game}', T.title);
const URL_GAME = `${SITIO}hue/`;
// The game Matiz is inspired by: its daily colours, its paint and its scoring by how the eye sees a difference (C-22's credit)
const PAINTSWIRL = 'https://paintswirl.com/';
const DPR = Math.min(2, devicePixelRatio || 1);

/** What this phone remembers: each day's colours, practice's streak, the streak of days, how many practised. */
const memory = () => { try { return JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}; } catch (_) { return {}; } };
const remember = more => { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...memory(), ...more })); } catch (_) { /* no storage: it plays on */ } };
const day = key => memory().days?.[key] || { rounds: [] };
const today = () => day(E.dayKey());
/** The mixes already made of the three colours in play: the cup's (kept by it), or the day's (kept here). */
const made = () => (CUP ? G.rounds : day(G.key).rounds);
const streak = () => memory().streak || { cur: 0, best: 0 };
const dayRun = () => memory().run || { cur: 0, best: 0, last: null };
/** The game left halfway: a practice colour, or today's three while any is left (another day's, or a day already mixed, has nothing to go on with). */
const halfway = () => {
  const g = store.load();
  if (!g || g.done || !g.mode) return null;
  return g.mode === 'daily' && (g.key !== E.dayKey() || today().rounds.length >= E.DAILY_COLORS) ? null : g;
};
/** Whether it still has paint in the bowl: a daily saved on a colour's sheet keeps the paint of the colour already mixed. */
const painted = g => !!g?.amounts?.some(v => v > 0) && (g.mode !== 'daily' || g.idx === today().rounds.length);

/**
 * The game in play. `mode`: daily | practice | cup (framed; `rounds`, its mixes so far). `targets`: the day's three, or the practice colour. `idx`: which one.
 * `amounts`: what is in the tin. `attempt`: 0 the first try at a practice colour. `phase`: pour | stir | reveal | sheet | over.
 */
const G = { mode: null, key: null, seed: null, targets: [], idx: 0, amounts: [0, 0, 0, 0, 0], attempt: 0, phase: 'idle', added: false, t0: 0, rounds: [] };
const target = () => G.targets[G.idx];
let bowl = null, palette = null;
const playing = () => $('#screen-play').classList.contains('active');

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------------- Sound: the pour, the drop, the stir and the reveal, synthesized, behind the site's mute (C-4) ---------------- */
const Snd = (() => {
  let ac = null, master = null, noise = null, pourV = null, stirV = null, glug = 0;
  function ensure() {
    if (ac) return ac;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      const len = ac.sampleRate * 2; noise = ac.createBuffer(1, len, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (_) { ac = null; }
    return ac;
  }
  const on = () => !isMuted() && ac && ac.state === 'running';
  function tone(f0, f1, dur, type = 'sine', vol = 0.2, when = 0) {
    if (!on()) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(type, freq, q, vol) {
    if (!on()) return null;
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = 0.0001; s.connect(f).connect(g).connect(master); s.start();
    g.gain.setTargetAtTime(vol, ac.currentTime, 0.04);
    return { f, g, stop() { g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); setTimeout(() => { try { s.stop(); } catch (_) { /* already stopped */ } }, 400); } };
  }
  const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  return {
    unlock() { if (ensure() && ac.state === 'suspended') ac.resume().catch(() => {}); },
    /** Each frame: the pour's hiss and its glugs while a paint flows, the stir's swish while the paddle works. */
    frame(dt, rate, speed) {
      if (rate === null || !on()) { if (pourV) { pourV.stop(); pourV = null; } }
      else {
        pourV ||= hiss('bandpass', 600, 1.2, 0.05);
        if (pourV) pourV.f.frequency.setTargetAtTime(420 + rate * 520, ac.currentTime, 0.08);
        glug -= dt; if (glug <= 0) { glug = 0.06 + Math.random() * 0.11; const f = 150 + Math.random() * 170; tone(f, f * 1.7, 0.08, 'sine', 0.08 + rate * 0.06); }
      }
      if (speed === null || !on()) { if (stirV) { stirV.stop(); stirV = null; } }
      else {
        stirV ||= hiss('lowpass', 380, 0.7, 0.0001);
        if (stirV) { stirV.g.gain.setTargetAtTime(0.02 + speed * 0.07, ac.currentTime, 0.05); stirV.f.frequency.setTargetAtTime(260 + speed * 520, ac.currentTime, 0.05); }
      }
    },
    drop() { tone(1250, 420, 0.1, 'sine', 0.22); tone(2400, 1800, 0.03, 'triangle', 0.04, 0.01); },
    /** The machine's ratchet as it turns. */
    turn() { tone(1900, 1300, 0.025, 'square', 0.025); tone(1500, 1100, 0.025, 'square', 0.02, 0.06); },
    whoosh() { const h = hiss('highpass', 800, 0.5, 0.07); if (h) { h.f.frequency.exponentialRampToValueAtTime(5000, ac.currentTime + 0.35); setTimeout(() => h.stop(), 320); } },
    land() { tone(220, 110, 0.18, 'sine', 0.25); },
    tick(v) { tone(380 + v * 900, 380 + v * 900, 0.035, 'triangle', 0.06); },
    reveal(tier) {
      if (tier >= 3) NOTES.slice(0, tier >= 5 ? 5 : 4).forEach((f, k) => tone(f, f, 0.5, 'triangle', 0.12, k * 0.07));
      else if (tier >= 1) [392, 523.25].forEach((f, k) => tone(f, f, 0.35, 'triangle', 0.1, k * 0.08));
      else tone(300, 240, 0.4, 'triangle', 0.1);
    },
    streak() { [659.25, 830.6, 987.8, 1318.5].forEach((f, k) => tone(f, f, 0.25, 'square', 0.035, k * 0.06)); },
    broke() { [392, 330, 262].forEach((f, k) => tone(f, f * 0.97, 0.3, 'triangle', 0.08, k * 0.1)); },
    bin() { const h = hiss('lowpass', 900, 1, 0.08); if (h) { h.f.frequency.exponentialRampToValueAtTime(120, ac.currentTime + 0.5); setTimeout(() => h.stop(), 480); } tone(200, 70, 0.45, 'sine', 0.18); },
  };
})();

/* ---------------- Intro ---------------- */
function renderResumeSlot() {
  const slot = $('#resume-slot'), saved = halfway();
  slot.replaceChildren();
  if (!saved) return;
  // It says what Continuar brings back: the paint in the bowl, or only the colours left to mix
  const paint = painted(saved), daily = saved.mode === 'daily', left = E.DAILY_COLORS - today().rounds.length;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead', id: 'resume-title' }, paint ? T.resumeTitle : !daily ? T.resumeColor : left === 1 ? T.resumeDay1 : fmt(T.resumeDayN, { n: left })),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); Snd.unlock(); resume(saved); } }, T.resume),
      // The day's colours left stay whatever is deleted: with no paint there is nothing to delete
      paint || !daily ? el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { SFX.tap(); store.clear(); renderResumeSlot(); } }, T.delete) : '',
    )));
}
function renderModes() {
  const mode = (id, title, hint, go) => {
    const small = el('small', {}, hint), btn = el('button', { class: 'mode', 'data-mode': id }, el('span', {}, el('b', {}, title), small), el('span', { class: 'go' }, '›'));
    // A mix left halfway is not thrown away with one tap (U-15); today's goes on where it was, and seeing the day's result touches nothing
    const confirm = createConfirm({ onLapse: () => { small.textContent = hint; } });
    btn.addEventListener('click', () => {
      SFX.tap(); Snd.unlock();
      const saved = halfway();
      if (id === 'daily' && saved?.mode === 'daily') return resume(saved);
      if (painted(saved) && !(id === 'daily' && today().rounds.length >= E.DAILY_COLORS) && !confirm.is()) { confirm.arm(); vibrate(15); small.textContent = T.startOver; return; }
      confirm.disarm(); small.textContent = hint; go();
    });
    return btn;
  };
  const d = today(), done = d.rounds.length >= E.DAILY_COLORS, total = d.rounds.reduce((s, r) => s + r.s, 0);
  $('#modes').replaceChildren(
    mode('daily', done ? T.dailyDone : T.modeDaily, done ? fmt(T.dailyDoneHint, { s: total }) : T.modeDailyHint, () => startDaily()),
    mode('practice', T.modePractice, T.modePracticeHint, () => startPractice()));
}
function toIntro() { bowl?.endPour(); renderModes(); renderResumeSlot(); showScreen('screen-intro'); }

/* ---------------- Starting, resuming ---------------- */
function begin(mode) {
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210); arms the back guard (D-628)
  try { backGuard().restartWith(() => (mode === 'daily' ? startDaily() : startPractice())); } catch (_) { /* the guard is optional here */ }
}
function startDaily() {
  const d = today();
  G.mode = 'daily'; G.key = E.dayKey(); G.targets = E.dailyTargets(G.key); G.idx = d.rounds.length; G.t0 = d.t0 || Date.now();
  // The third mix counts once it is made, so a page closed while it stirs, or on its sheet, finds its result still to be saved
  if (G.idx >= E.DAILY_COLORS) { closeDay(); return dailyResult(!!today().due); }
  begin('daily');
  openColor();
}
function startPractice(retry = false) {
  G.mode = 'practice';
  if (retry) G.attempt++;
  else { G.seed = `practice:${Date.now()}:${Math.floor(Math.random() * 1e9)}`; G.targets = E.targets(G.seed, 1); G.idx = 0; G.attempt = 0; }
  G.t0 = Date.now();
  begin('practice');
  openColor({ retry });
}
function resume(saved) {
  G.mode = saved.mode; G.attempt = saved.attempt || 0; G.t0 = saved.t0 || Date.now();
  if (saved.mode === 'daily') {
    G.key = saved.key; G.targets = E.dailyTargets(saved.key); G.idx = day(saved.key).rounds.length;
    if (saved.key !== E.dayKey() || G.idx >= E.DAILY_COLORS) { store.clear(); return startDaily(); }
  } else { G.seed = saved.seed; G.targets = E.targets(saved.seed, 1); G.idx = 0; }
  begin(saved.mode);
  // Left on a colour's sheet, the saved paint is that colour's, already mixed: the next one starts empty
  openColor({ amounts: saved.mode === 'daily' && saved.idx !== G.idx ? null : saved.amounts, retry: G.attempt > 0 });
}
/** A message to the cup that framed this page: `{ ready }` once it listens, `{ game }` as the paint lands and at each mix, `{ done, … }` at the end. */
function toCup(m) { try { parent.postMessage({ hue: true, ...m }, location.origin); } catch (_) { /* not framed */ } }
// Framed, the cup keeps the mix: this phone's own game left halfway is another one
const save = () => CUP ? toCup({ game: { idx: G.idx, amounts: G.amounts, rounds: G.rounds } }) : store.save({ mode: G.mode, key: G.key, seed: G.seed, idx: G.idx, attempt: G.attempt, amounts: G.amounts, t0: G.t0, done: false });

/* ---------------- Play ---------------- */
function openColor({ amounts = null, retry = false } = {}) {
  const t = target();
  G.amounts = amounts ? amounts.slice() : [0, 0, 0, 0, 0]; G.phase = 'pour'; G.added = !!amounts && amounts.some(v => v > 0);
  if (!playing()) showScreen('screen-play');
  bowl ||= makeBowl();
  bowl.setLifted(false); bowl.clear(); bowl.resize();
  if (amounts) bowl.fill(G.amounts);
  $('#sw-target').style.background = t.hex;
  const y = $('#sw-yours'); y.style.background = ''; y.classList.remove('hu-has');
  $('#t-name').textContent = colorName(lang, t.name);
  // Practice says, before the mix, what this colour needs for the streak: 85, to start one or to keep the one running
  const run = streak().cur, n = (memory().practised || 0) + 1;
  $('#t-sub').textContent = G.mode !== 'practice' ? fmt(T.subDaily, { n: G.idx + 1 }) : G.attempt ? T.subRetry : run ? fmt(T.subPracticeKeep, { n, s: run }) : fmt(T.subPracticeStart, { n });
  $('#sheet').classList.remove('hu-open'); $('#sheet').inert = true;
  $('#controls').classList.remove('hu-off');
  renderStreak();
  updateCounts();
  save();
  if (!QUIET && !retry) {
    $('#sw-target').animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 560, easing: 'cubic-bezier(0.65, 0, 0.25, 1)' });
    $('#t-name').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 180, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)', fill: 'backwards' });
  }
}
function makeBowl() {
  const b = createBowl($('#board'), {
    quiet: QUIET,
    // The tin takes what fits; what lands is counted, so the counters move as the paint arrives
    onPaint: (pi, vol) => {
      const room = E.CAP - G.amounts.reduce((a, c) => a + c, 0), got = Math.min(vol, room);
      if (got <= 0) return 0;
      G.amounts[pi] += got; G.added = true; dirty = true;
      return got;
    },
    onDrop: () => { Snd.drop(); vibrate(4); },
    onFull: () => { toast(T.full, T.fullHint); vibrate(30); },
    // the machine turns a paint to the front: a click, and a touch of vibration
    onTurn: () => { Snd.turn(); vibrate(5); },
  });
  b.setSlots(E.ALL);
  $('#paints').replaceChildren(...E.ALL.map((pi, k) => {
    const btn = el('button', { type: 'button', class: 'hu-pot', 'data-i': String(pi), 'aria-label': fmt(T.paintAria, { paint: L.paints[pi] }) + ` (${k + 1})`, style: `--c:${E.PAINTS[pi].ui}` },
      el('span', { class: 'hu-blob' }), el('span', { class: 'hu-pn' }, L.paints[pi]), el('span', { class: 'hu-pc' }, T.dropN.replace('{n}', '0')));
    btn.addEventListener('pointerdown', e => { e.preventDefault(); Snd.unlock(); try { btn.setPointerCapture(e.pointerId); } catch (_) { /* fine */ } pourStart(pi); });
    const up = () => pourEnd(pi);
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', e => e.preventDefault());
    return btn;
  }));
  new ResizeObserver(() => b.resize()).observe($('#board'));
  return b;
}
let dirty = false;
function pourStart(pi) {
  if (G.phase !== 'pour') return;
  // pouring closes the streak's note: the machine is what matters now
  if ($('#streak-what')?.hidden === false) { $('#streak-what').hidden = true; $('#streak').setAttribute('aria-expanded', 'false'); }
  if (G.amounts.reduce((a, c) => a + c, 0) + bowl.inFlight() >= E.CAP - 1e-6) { toast(T.full, T.fullHint); return; }
  if (bowl.startPour(pi)) { $(`.hu-pot[data-i="${pi}"]`)?.classList.add('hu-on'); vibrate(6); }
}
function pourEnd(pi) {
  if (bowl?.endPour(pi)) $$('.hu-pot').forEach(b => b.classList.remove('hu-on'));
}
const drops = v => Math.round(v / E.DROP);
function updateCounts() {
  E.ALL.forEach(pi => {
    const c = $(`.hu-pot[data-i="${pi}"] .hu-pc`); if (!c) return;
    const n = drops(G.amounts[pi]), txt = n === 1 ? T.drop1 : fmt(T.dropN, { n });
    if (c.textContent !== txt) { c.textContent = txt; c.classList.remove('hu-bump'); void c.offsetWidth; c.classList.add('hu-bump'); }
  });
  $('#btn-mix').disabled = !(G.phase === 'pour' && G.added && G.amounts.some(v => v > 0));
}
function binIt() {
  if (G.phase !== 'pour' || (!G.amounts.some(v => v > 0) && !bowl.busy())) return;
  SFX.tap(); bowl.drain(); Snd.bin(); vibrate(20);
  G.amounts = [0, 0, 0, 0, 0]; G.added = false; updateCounts(); save();
}

/* ---------------- Mixing ---------------- */
async function doMix() {
  if (G.phase !== 'pour' || !G.added) return;
  pourEnd(); G.phase = 'stir'; $('#controls').classList.add('hu-off'); $('#btn-mix').disabled = true;
  const t0 = performance.now(); while (bowl.busy() && performance.now() - t0 < 1500) await sleep(30);
  bowl.setLifted(true); vibrate(10);
  const res = E.judge(G.amounts, target()), once = G.mode !== 'practice';
  if (once) commit(res);
  await bowl.stir(G.amounts);
  G.phase = 'reveal';
  await flyToSwatch(res);
  if (!once) return practiceResult(res);
  // The last colour is told like the others, sheet and all, and what it ends counts before anyone taps (D-150)
  if (made().length >= E.DAILY_COLORS) { if (CUP) cupResult('over'); else closeDay(); }
  G.phase = 'sheet'; dailySheet(res, made());
}
/** One mix for each colour: it counts from the tap on Mezclar, or a reload while it stirs would show how it came out and give it back. */
function commit(res) {
  const rounds = [...made(), { s: res.s, hex: res.hex, amounts: res.amounts, hint: res.hint }];
  if (CUP) G.rounds = rounds;
  // Only the last month's days stay on the phone
  else remember({ days: Object.fromEntries(Object.entries({ ...(memory().days || {}), [G.key]: { rounds, t0: G.t0 } }).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-31)) });
  save();
}
/** The day's three are mixed: the streak of days and the signal, once; its score goes to the ranking on the result (`due`, the time it took, until then). */
function closeDay() {
  const r = dayRun(), k = G.key, d = day(k);
  if (r.last === k || d.rounds.length < E.DAILY_COLORS) return;
  const cur = r.last === E.dayBefore(k) ? r.cur + 1 : 1;
  remember({ run: { cur, best: Math.max(r.best, cur), last: k }, days: { ...memory().days, [k]: { ...d, due: Math.max(1, Date.now() - (d.t0 || G.t0 || Date.now())) } } });
  trackFinish({ detalle: `${d.rounds.reduce((n, x) => n + x.s, 0)} ${d.rounds.map(x => x.s).join(' ')}` });
}
/** A past day closed on its last sheet and never opened again: its score still goes to the ranking, in the week it was played. */
function sendDue() {
  const days = memory().days || {}, late = Object.entries(days).filter(([k, d]) => d.due && k < E.dayKey());
  if (!late.length) return;
  for (const [, d] of late) guardarPendienteLocal({ juego: GAME_ID, variante: VARIANT, s: d.rounds.reduce((n, r) => n + r.s, 0), ms: d.due }, { now: () => (d.t0 || Date.now()) + d.due });
  remember({ days: Object.fromEntries(Object.entries(days).map(([k, { due, ...d }]) => [k, k < E.dayKey() || !due ? d : { ...d, due }])) });
}
/** In La Copa, Uno al día or a duel the cup shows the result: the three scores and the colours' squares. `over`: they are all in, its sheet still open; `done`: show it. */
function cupResult(how = 'done') {
  if (how === 'done') G.phase = 'over';
  bowl?.endPour();
  toCup({ [how]: true, scores: G.rounds.map(r => r.s), card: E.card(G.rounds, G.targets) });
}
/** The mixed colour lifts out of the bowl as a blob, stretches, flies, squashes onto its swatch and spreads over it. */
async function flyToSwatch(res) {
  const s = bowl.surfaceRect(), y = $('#sw-yours'), yb = y.getBoundingClientRect(), fly = $('#fly');
  const d = Math.min(yb.height * 1.1, 84), to = { x: yb.left + yb.width * 0.55, y: yb.top + yb.height / 2 };
  const P0 = { x: s.x, y: s.y, w: s.rx * 1.7, h: s.ry * 1.7 }, P1 = { x: s.x, y: s.y - 46, w: d * 0.78, h: d * 1.2 };
  const P2 = { x: P1.x + (to.x - P1.x) * 0.6 + 18, y: P1.y + (to.y - P1.y) * 0.6 - 24, w: d, h: d }, P3 = { x: to.x, y: to.y, w: d * 1.35, h: d * 0.72 };
  const kf = (p, offset, easing) => ({ transform: `translate(${p.x - p.w / 2}px, ${p.y - p.h / 2}px)`, width: p.w + 'px', height: p.h + 'px', offset, easing });
  fly.style.setProperty('--c', res.hex); fly.hidden = false; Snd.whoosh(); vibrate(8);
  const a = fly.animate([kf(P0, 0, 'cubic-bezier(0.3, 0, 0.3, 1)'), kf(P1, 0.28, 'cubic-bezier(0.45, 0, 0.55, 1)'), kf(P2, 0.68, 'cubic-bezier(0.5, 0, 0.9, 0.6)'), kf(P3, 1)], { duration: QUIET ? 1 : 980, fill: 'forwards' });
  await a.finished.catch(() => {});
  fly.hidden = true; a.cancel(); Snd.land(); vibrate(14);
  const wipe = el('i', { class: 'hu-wipe', style: `background:${res.hex}` }); y.append(wipe);
  const ox = Math.round((to.x - yb.left) / yb.width * 100);
  await wipe.animate([{ clipPath: `circle(0% at ${ox}% 50%)` }, { clipPath: `circle(120% at ${ox}% 50%)` }], { duration: QUIET ? 1 : 420, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' }).finished.catch(() => {});
  y.style.background = res.hex; wipe.remove(); y.classList.remove('hu-has'); void y.offsetWidth; y.classList.add('hu-has');
}

/* ---------------- What a mix says: the count up, the verdict, the compass, the tags and the hint ---------------- */
function feedback(res, t) {
  const tags = res.tags.length ? res.tags.map(x => tagText(lang, x)) : [res.s === 100 ? T.identical : T.almost];   // no tag to give is not a perfect match: a 95 said «Idéntica» over «lo que falta es fino»
  const tip = el('div', { class: 'hu-tip' });
  tip.innerHTML = hintText(lang, res.hint); // the hint's own <b>, from rules.js
  return el('div', { class: 'hu-feedback' },
    el('div', { class: 'hu-compass' },
      el('canvas', { class: 'hu-wheel', width: String(108 * DPR), height: String(108 * DPR), role: 'img', 'aria-label': T.compassAria }),
      el('div', { class: 'hu-lbar', title: T.lightness }, el('i', { class: 'hu-lt', style: `top:${100 - t.lab[0]}%` }), el('i', { class: 'hu-ly', style: `top:${100 - res.lab[0]}%` }))),
    el('div', { class: 'hu-diag' },
      el('div', { class: 'hu-k' }, T.mixedAs),
      el('div', { class: 'hu-tags' }, ...tags.map(x => el('span', {}, x))),
      el('div', { class: 'hu-hint' }, res.hint.paint !== undefined ? el('span', { class: 'hu-dot', style: `--c:${E.PAINTS[res.hint.paint].ui}` }) : '', tip)),
    // Which mark is which, drawn as the compass and the lightness bar draw them (the owner, 2027-01-01)
    el('div', { class: 'hu-key' }, el('span', {}, el('i', { class: 'hu-key-t' }), T.target), el('span', {}, el('i', { class: 'hu-key-y', style: `--c:${res.hex}` }), T.yours)));
}
/** The score counts up and ticks; the verdict shows; the compass draws; a good mix throws paint. */
async function countUp(box, res, onTier) {
  const num = box.querySelector('.hu-n'), dur = QUIET ? 300 : 900 + res.s * 9;
  await new Promise(done => {
    const t0 = performance.now(); let shown = -1, lastTick = -9;
    const f = now => {
      const k = clamp((now - t0) / dur, 0, 1), v = Math.floor((1 - Math.pow(1 - k, 3)) * res.s + (k >= 1 ? 0.01 : 0));
      if (v !== shown) { shown = v; num.textContent = v; box.style.setProperty('--glow', String(clamp((v - 70) / 30, 0, 1))); if (v - lastTick >= (v > res.s - 8 ? 1 : 4)) { lastTick = v; Snd.tick(v / 100); } }
      if (k < 1) requestAnimationFrame(f); else done();
    };
    requestAnimationFrame(f);
  });
  num.textContent = res.s; box.classList.add('hu-pop'); onTier?.();
  Snd.reveal(res.tier); vibrate(res.tier >= 3 ? [10, 40, 20] : 12);
  if (res.tier >= 3) { const r = box.getBoundingClientRect(); splat(r.left + r.width / 2, r.top, [res.hex, target().hex, '#ffd23f', '#ff2e88', '#2ee6d6'], res.tier >= 5 ? 120 : 60); }
}

/** Each of the daily's colours: a sheet over the bowl, then the next colour, or the result after the third. */
async function dailySheet(res, rounds) {
  let leaving = false;   // the result waits a beat: a double tap's second tap would land on its buttons (C-14)
  const sh = $('#sheet'), run = rounds.reduce((a, r) => a + r.s, 0), left = E.DAILY_COLORS - rounds.length;
  const box = el('div', { class: 'hu-score' }, el('b', { class: 'hu-n' }, '0'), el('small', {}, '/100'));
  const tier = el('div', { class: `hu-tier hu-t${res.tier}` }, L.tiers[res.tier]);
  sh.replaceChildren(
    el('div', { class: 'hu-sheet-top' }, box, tier),
    feedback(res, target()),
    el('div', { class: 'hu-run' }, el('span', {}, fmt(T.running, { run })), el('b', {}, left === 0 ? T.left0 : left === 1 ? T.left1 : fmt(T.leftN, { n: left }))),
    recipe(res, target()),
    el('button', { class: 'btn btn--yellow', id: 'btn-next', onClick: () => { if (leaving) return; SFX.tap(); if (left) { G.idx++; openColor(); return; } leaving = true; setTimeout(() => (CUP ? cupResult() : dailyResult(true)), 350); } }, left ? T.next : T.seeResult));
  sh.inert = false; sh.classList.add('hu-open');
  drawCompass(sh.querySelector('.hu-wheel'), res, target());
  growBars(sh);
  await countUp(box, res, () => tier.classList.add('hu-show'));
}

/* ---------------- Results (C-19, C-22) ---------------- */
const changeMode = () => el('button', { class: 'btn btn--ghost', id: 'btn-mode', onClick: () => { SFX.tap(); toIntro(); } }, T.changeMode);
/** The day's three, or one colour: each target over the mix, as a picture for the hero and the shared image. */
function picture(pairs) {
  const n = pairs.length, s = 96, gap = 12, cv = document.createElement('canvas'), w = n * s + (n - 1) * gap;
  cv.width = w * 2; cv.height = s * 2; const ctx = cv.getContext('2d'); ctx.scale(2, 2);
  pairs.forEach(([a, b], k) => {
    const x = k * (s + gap), r = 16;
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, 0, s, s, r); ctx.clip();
    ctx.fillStyle = a; ctx.fillRect(x, 0, s, s / 2); ctx.fillStyle = b || '#2a0a4a'; ctx.fillRect(x, s / 2, s, s / 2);
    const g = ctx.createLinearGradient(x, 0, x + s, s); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x, 0, s, s);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x + 0.75, 0.75, s - 1.5, s - 1.5, r); ctx.stroke();
  });
  return cv.toDataURL('image/png');
}
function recipe(res, t) {
  const tt = t.amounts.reduce((a, b) => a + b, 0), y = res.amounts, yt = y.reduce((a, b) => a + b, 0) || 1;
  const bar = (a, tot) => el('div', { class: 'hu-bars' }, ...E.ALL.filter(pi => a[pi] > 0).map(pi => el('i', { style: `--c:${E.PAINTS[pi].ui}`, 'data-w': (a[pi] / tot * 100).toFixed(1) + '%' })));
  return el('div', { class: 'hu-recipe' },
    el('div', { class: 'hu-row' }, el('span', {}, T.recipeRow), bar(t.amounts, tt)),
    el('div', { class: 'hu-row' }, el('span', {}, T.yourRow), bar(y, yt)),
    el('div', { class: 'hu-legend' }, ...E.ALL.filter(pi => t.amounts[pi] > 0 || y[pi] > 0).map(pi =>
      el('span', { style: `--c:${E.PAINTS[pi].ui}` }, fmt(T.recipeOf, { paint: L.paints[pi], t: Math.round(t.amounts[pi] / tt * 100), y: Math.round(y[pi] / yt * 100) })))));
}
const growBars = root => requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll('.hu-bars i').forEach(b => { b.style.width = b.dataset.w; })));

/** The day's result: the hero with the three colours and the total, the save, Practicar, share, the exits, each colour folded, the ranking. */
function dailyResult(fresh) {
  G.phase = 'over'; bowl?.endPour();
  if (store.load()?.mode !== 'practice') store.clear();   // seeing the day's result keeps a practice colour left halfway
  const rounds = day(G.key).rounds, ts = E.dailyTargets(G.key), total = rounds.reduce((s, r) => s + r.s, 0), { due, ...d } = day(G.key), ms = due || Math.max(1, Date.now() - (G.t0 || Date.now()));
  if (fresh) { remember({ days: { ...memory().days, [G.key]: d } }); }   // shown: its score is being saved
  const days = dayRun().cur, pic = picture(rounds.map((r, k) => [ts[k].hex, r.hex]));
  const table = bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, entrar: false, alTocar: () => SFX.tap() });
  const detail = el('details', { class: 'panel', id: 'day-detail' }, el('summary', {}, T.byColor),
    ...rounds.map((r, k) => el('div', { class: 'hu-color' },
      el('div', { class: 'hu-color-head' }, el('span', { class: 'hu-pair', style: `--a:${ts[k].hex};--b:${r.hex}` }), el('b', {}, colorName(lang, ts[k].name)), el('span', { class: 'hu-color-s' }, `${r.s}/100`)),
      Object.assign(el('p', { class: 'hu-tip' }), { innerHTML: hintText(lang, r.hint || E.hint(r.amounts, ts[k].lab, r.s)) }),
      recipe({ amounts: r.amounts }, ts[k]))));
  detail.addEventListener('toggle', () => growBars(detail));
  const mode = changeMode();
  $('#screen-result').replaceChildren(...[
    // The hero (C-22): the day's colours in the icon's place, the title, the total big and one line that adds
    el('div', { class: 'result-hero' },
      el('img', { class: 'hu-picture', id: 'day-picture', src: pic, alt: T.pictureAlt }),
      el('div', { class: 'display display--md', id: 'result-title' }, fmt(T.dailyTitle, { n: E.dayNum(G.key) })),
      el('div', { class: 'score-big', id: 'result-score' }, String(total), el('small', {}, '/300')),
      el('p', { class: 'muted', id: 'result-how' }, days === 1 ? T.days1 : fmt(T.daysN, { n: days }))),
    fresh ? avisoPartida({ juego: GAME_ID, variante: VARIANT, s: total, ms, alAnotar: () => table.recargar(), alTocar: () => SFX.tap() }) : null,
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); const g = halfway(); if (g) resume(g); else startPractice(); } }, T.practiceBtn),
      botonResultadoSolo({ bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: fmt(T.dailyTitle, { n: E.dayNum(G.key) }), puntaje: `${total}/300`, tiempo: '', tarjeta: E.card(rounds, ts), foto: pic, url: URL_GAME, alTocar: () => SFX.tap() })),
    mode, salidasFin('suelto', { lang, raiz: '../' }),
    detail,
    // The game's ranking after the exits (C-22)
    table,
  ].filter(Boolean));
  if (!fresh) ponerBuzon($('#screen-result'), { juego: GAME_ID });
  if (fresh && total >= 255) confetti();
  showScreen('screen-result');
  compactResult({ screen: $('#screen-result'), mode, detail });
}

/** A practice colour's result: the colour over the mix, the verdict, the score, the streak; the compass and the hint; another colour or a retry. */
async function practiceResult(res) {
  G.phase = 'over'; store.clear();
  const t = target(), first = G.attempt === 0, st = streak(), before = st.cur;
  let line = T.retryLine, kept = false;
  if (first) {
    kept = res.s >= E.STREAK_AT;
    const cur = kept ? st.cur + 1 : 0, best = Math.max(st.best, cur);
    remember({ streak: { cur, best }, practised: (memory().practised || 0) + 1 });
    line = kept ? (cur === 1 ? T.streak1 : cur === best ? fmt(T.streakBest, { n: cur }) : fmt(T.streakN, { n: cur })) : before > 0 ? fmt(T.streakLost, { n: before }) : T.streakStart;
  }
  trackFinish({ detalle: `${res.s}${first ? '' : ' retry'}` });
  const pic = picture([[t.hex, res.hex]]);
  const box = el('div', { class: 'score-big hu-score', id: 'result-score' }, el('b', { class: 'hu-n' }, '0'), el('small', {}, '/100'));
  const title = el('div', { class: `display display--md hu-tier hu-t${res.tier}`, id: 'result-title' }, L.tiers[res.tier]);
  const retry = el('button', { class: 'btn btn--ghost', id: 'btn-retry', onClick: () => { SFX.tap(); startPractice(true); } }, T.retry);
  const fold = el('details', { class: 'panel', id: 'recipe-detail' }, el('summary', {}, T.recipeFold), recipe(res, t));
  // Seeing the recipe ends the colour: no retry with the answer in view
  fold.addEventListener('toggle', () => { if (fold.open) { retry.remove(); growBars(fold); } });
  const mode = changeMode(), table = bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, hint: T.rankHint, entrar: false, alTocar: () => SFX.tap() });
  $('#screen-result').replaceChildren(
    el('div', { class: 'result-hero' },
      el('img', { class: 'hu-picture hu-picture--one', id: 'color-picture', src: pic, alt: colorName(lang, t.name) }),
      title, box,
      el('p', { class: 'muted', id: 'result-how' }, line)),
    feedback(res, t),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); startPractice(); } }, T.another),
      retry,
      botonResultadoSolo({ bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title, puntaje: `${res.s}/100`, tiempo: '', tarjeta: `${E.SQUARE[E.family(t.lab)]} ${colorName(lang, t.name)}`, foto: pic, url: URL_GAME, alTocar: () => SFX.tap() })),
    mode, salidasFin('suelto', { lang, raiz: '../' }),
    fold, table);
  ponerBuzon($('#screen-result'), { juego: GAME_ID });
  showScreen('screen-result');
  compactResult({ screen: $('#screen-result'), mode, detail: fold });
  drawCompass($('#screen-result .hu-wheel'), res, t);
  await countUp(box, res, () => title.classList.add('hu-show'));
  if (first) { if (kept) Snd.streak(); else if (before > 0) Snd.broke(); }
}

/* ---------------- The colour compass: the hue wheel (drawn once), your mix travelling out, the target ring breathing ---------------- */
let WHEEL = null;
const CS = 108;
function wheel() {
  if (WHEEL) return WHEEL;
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.round(CS * DPR);
  const ctx = cv.getContext('2d'), R = CS / 2 - 4; ctx.setTransform(DPR, 0, 0, DPR, (CS / 2) * DPR, (CS / 2) * DPR);
  for (let k = 0; k < 90; k++) {
    const h0 = (k / 90) * Math.PI * 2, h1 = ((k + 1.3) / 90) * Math.PI * 2;
    ctx.fillStyle = E.labHex([62, Math.cos(h0) * 60, Math.sin(h0) * 60]);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, -h1, -h0); ctx.closePath(); ctx.fill();
  }
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, 'rgba(150,146,150,1)'); gr.addColorStop(0.75, 'rgba(150,146,150,0.15)'); gr.addColorStop(1, 'rgba(150,146,150,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke();
  return (WHEEL = cv);
}
const backOut = u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
function drawCompass(cv, res, t) {
  if (!cv) return;
  const ctx = cv.getContext('2d'), R = CS / 2 - 4, sc = R / 80, W0 = wheel();
  const P = l => { let x = l[1] * sc, y = -l[2] * sc; const m = Math.hypot(x, y); if (m > R - 3) { x *= (R - 3) / m; y *= (R - 3) / m; } return [x, y]; };
  const [tx, ty] = P(t.lab), [yx, yy] = P(res.lab), far = Math.hypot(tx - yx, ty - yy) > 8, t0 = performance.now(), dur = QUIET ? 1 : 1100;
  const f = now => {
    if (!cv.isConnected) return;
    const u = clamp((now - t0) / dur, 0, 1), e = backOut(u), px = yx * e, py = yy * e;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(W0, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, (CS / 2) * DPR, (CS / 2) * DPR);
    if (far && u > 0.55) {
      // the way to go: a dashed line growing from your mix toward the target, with its head
      const a = clamp((u - 0.55) / 0.45, 0, 1), ex = yx + (tx - yx) * a, ey = yy + (ty - yy) * a, ang = Math.atan2(ty - yy, tx - yx);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = QUIET ? 0 : -now / 60;
      ctx.beginPath(); ctx.moveTo(yx, yy); ctx.lineTo(ex - Math.cos(ang) * 8 * a, ey - Math.sin(ang) * 8 * a); ctx.stroke(); ctx.setLineDash([]);
      if (a > 0.95) {
        const hx = tx - Math.cos(ang) * 9, hy = ty - Math.sin(ang) * 9;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(hx, hy);
        ctx.lineTo(hx - Math.cos(ang - 0.6) * 7, hy - Math.sin(ang - 0.6) * 7); ctx.lineTo(hx - Math.cos(ang + 0.6) * 7, hy - Math.sin(ang + 0.6) * 7); ctx.closePath(); ctx.fill();
      }
    }
    const pr = 7 + (QUIET ? 0 : Math.sin(now / 260) * 1.3);
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(tx, ty, pr, 0, 7); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(tx, ty, pr, 0, 7); ctx.stroke();
    ctx.fillStyle = res.hex; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 8.5, 0, 7); ctx.stroke();
    if (!QUIET || u < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

/* ---------------- The streak chip, notices, paint-splat confetti ---------------- */
/** The chip says what it counts: days in the daily, a streak in practice; a tap explains it in a sentence. */
function renderStreak() {
  if (CUP) return;
  const daily = G.mode === 'daily', n = daily ? dayRun().cur : streak().cur, chip = $('#streak');
  chip.querySelector('.hu-chip-t').textContent = daily ? (n === 1 ? T.daysChip1 : fmt(T.daysChipN, { n })) : `${T.streakChip} ${n}`;
  chip.classList.toggle('hu-hot', n >= 3);
  $('#streak-what').hidden = true; chip.setAttribute('aria-expanded', 'false');
}
let whatT = 0;
function explainStreak() {
  SFX.tap();
  const daily = G.mode === 'daily', r = daily ? dayRun() : streak(), box = $('#streak-what'), open = box.hidden;
  box.textContent = fmt(daily ? T.daysWhat : T.streakWhat, { n: r.cur, b: r.best });
  box.hidden = !open; $('#streak').setAttribute('aria-expanded', String(open));
  clearTimeout(whatT); if (open) whatT = setTimeout(() => { box.hidden = true; $('#streak').setAttribute('aria-expanded', 'false'); }, 5000);
}
let toastT = 0;
function toast(big, small) {
  const t = $('#toast'); t.replaceChildren(big, el('small', {}, small));
  t.classList.remove('hu-show'); void t.offsetWidth; t.classList.add('hu-show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('hu-show'), 1700);
}
const fx = { cv: null, ctx: null, list: [] };
function splat(x, y, colors, n = 70) {
  if (QUIET) return;
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 380 + Math.random() * 520;
    fx.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 7, c: colors[k % colors.length], t: 0, life: 1.6 + Math.random() * 0.9, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, lobes: 3 + (k % 3) });
  }
}
function fxFrame(dt) {
  const cv = fx.cv;
  if (!fx.list.length) { if (cv.dataset.on) { fx.ctx.setTransform(1, 0, 0, 1, 0, 0); fx.ctx.clearRect(0, 0, cv.width, cv.height); delete cv.dataset.on; } return; }
  cv.dataset.on = '1';
  const w = innerWidth, h = innerHeight;
  if (cv.width !== Math.round(w * DPR)) { cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); }
  const ctx = fx.ctx; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, w, h);
  fx.list = fx.list.filter(p => (p.t += dt) < p.life && p.y < h + 40);
  for (const p of fx.list) {
    p.vy += 900 * dt; p.vx *= 1 - dt * 1.2; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = clamp((p.life - p.t) * 2, 0, 1);
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7);
    for (let l = 0; l < p.lobes; l++) { const a = l * 2.1; ctx.moveTo(Math.cos(a) * p.r * 1.2, Math.sin(a) * p.r * 1.2); ctx.arc(Math.cos(a) * p.r * 1.05, Math.sin(a) * p.r * 1.05, p.r * 0.42, 0, 7); }
    ctx.fill(); ctx.restore();
  }
}

/* ---------------- The loop ---------------- */
let last = performance.now(), saveT = 0, unsaved = false;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000), t = now / 1000; last = now;
  if (playing() && bowl) {
    bowl.update(dt); bowl.draw(t);
    Snd.frame(dt, bowl.pourRate(), bowl.stirSpeed());
    if (dirty) { dirty = false; unsaved = true; updateCounts(); }
    // At most every 400 ms, and the last of a pour too: a cup hears nothing more once its page closes
    if (unsaved && G.phase === 'pour' && now - saveT > 400) { unsaved = false; saveT = now; save(); }
    if (bowl.pouring() === null) $$('.hu-pot.hu-on').forEach(b => b.classList.remove('hu-on'));
  } else Snd.frame(dt, null, null);
  if ($('#screen-intro').classList.contains('active') && palette && !document.hidden) palette.frame(dt, t);
  fxFrame(dt);
  requestAnimationFrame(frame);
}

/* ---------------- Start ---------------- */
/** Inside La Copa, Uno al día or a duel: no cover; the cup hands over the mix left halfway, or null to start on this seed's colours. */
function framed() {
  document.body.classList.add('hu-framed');
  $('#streak').remove(); $('#streak-what').remove();   // it counts this phone's days and streak, neither in play here
  addEventListener('message', ev => {
    if (ev.origin !== location.origin || ev.source !== parent || !ev.data?.hue || !('play' in ev.data) || G.mode) return;
    const g = ev.data.play;
    G.mode = 'cup'; G.targets = E.targets(`cup:${CUP}`, E.DAILY_COLORS); G.rounds = g?.rounds || []; G.idx = G.rounds.length;
    if (G.idx >= E.DAILY_COLORS) return cupResult();
    openColor({ amounts: g && g.idx === G.idx ? g.amounts : null });
  });
  toCup({ ready: true });
}
function init() {
  document.documentElement.lang = lang;
  document.title = pageTitle(manifest, lang);
  applyStatic(T);
  initSound();
  bindPlay();
  requestAnimationFrame(frame);
  if (CUP) return framed();
  sendDue();
  $('#lang-slot').append(coverLangToggle());
  $('#sound-slot').append(soundToggle());
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
  $('#credit').replaceChildren(T.creditBefore, el('a', { href: PAINTSWIRL, target: '_blank', rel: 'noopener', id: 'link-paintswirl' }, 'PaintSwirl'), T.creditAfter);
  renderModes();
  $('#rk-slot').append(bloqueTabla({ tabla: TABLE, titulo: RANKING_TITLE, alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  renderResumeSlot();
  palette = createPalette($('#demo'), { quiet: QUIET });
  const fitDemo = () => palette.resize(); new ResizeObserver(fitDemo).observe($('#demo')); fitDemo();
  if (QUIET) palette.frame(0, 0);
  $('#streak').addEventListener('click', explainStreak);
}
/** The play screen's controls, the same on the game's page and framed. */
function bindPlay() {
  fx.cv = $('#fx'); fx.ctx = fx.cv.getContext('2d');
  $('#btn-bin').setAttribute('aria-label', T.bin); $('#board').setAttribute('aria-label', T.boardLabel);
  $('#btn-mix').addEventListener('click', () => { SFX.tap(); Snd.unlock(); doMix(); });
  $('#btn-bin').addEventListener('click', binIt);
  // Keys 1–5 pour the paints, Enter mixes (a keyboard plays it too)
  const held = new Set();
  addEventListener('keydown', e => {
    if (!playing() || e.repeat) return;
    const k = parseInt(e.key, 10);
    if (k >= 1 && k <= 5) { Snd.unlock(); held.add(k); pourStart(k - 1); e.preventDefault(); }
    else if (e.key === 'Enter' && G.phase === 'pour' && !$('#btn-mix').disabled && document.activeElement === document.body) { e.preventDefault(); doMix(); }
  });
  addEventListener('keyup', e => { const k = parseInt(e.key, 10); if (held.has(k)) { held.delete(k); pourEnd(k - 1); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pourEnd(); if (playing()) save(); } });
}

// The hook for the end-to-end tests (C-14): the state, a pour without a finger, the bowl
window.__hue = {
  state: () => ({ ...G, target: target() }), bowl: () => bowl, memory,
  /** Pours `vol` of paint `pi` straight into the tin, as if it had landed. */
  pour: (pi, vol) => { const room = E.CAP - G.amounts.reduce((a, c) => a + c, 0), got = Math.min(vol, room); G.amounts[pi] += got; G.added = got > 0 || G.added; bowl.sim.deposit(pi, got, (pi - 2) * 0.2, -0.2); dirty = true; return got; },
  /** Pours the target's own recipe, times `f` for paint `pi` (a mistake to taste). */
  pourRecipe: (pi = -1, f = 1) => target().amounts.forEach((v, i) => { const a = i === pi ? v * f : v; if (a > 0) window.__hue.pour(i, a); }),
  mix: () => doMix(), startDaily, startPractice, toIntro,
  /** A daily colour's sheet, its biggest paint at 60 %, without the stir (the screens in tools/e2e/paths.mjs). */
  sheet: () => {
    startDaily(); const t = target(), big = t.amounts.indexOf(Math.max(...t.amounts)), res = E.judge(t.amounts.map((v, i) => (i === big ? v * 0.6 : v)), t);
    G.amounts = res.amounts.slice(); G.phase = 'sheet'; $('#sw-yours').style.background = res.hex; dailySheet(res, [{ s: res.s }]);
  },
  /** Straight to a result: `daily` with today's three a little off, or `practice` with one. */
  result: kind => {
    if (kind === 'daily') {
      const key = E.dayKey(), ts = E.dailyTargets(key);
      const rounds = ts.map((t, k) => { const big = t.amounts.indexOf(Math.max(...t.amounts)), r = E.judge(t.amounts.map((v, i) => (i === big ? v * (1 + 0.3 * k) : v)), t); return { s: r.s, hex: r.hex, amounts: r.amounts, hint: r.hint }; });
      remember({ days: { ...(memory().days || {}), [key]: { rounds } } });
      Object.assign(G, { mode: 'daily', key, targets: ts, idx: E.DAILY_COLORS - 1, t0: Date.now() - 95000 });
      closeDay(); return dailyResult(true);
    }
    startPractice(); const t = target(), big = t.amounts.indexOf(Math.max(...t.amounts));
    return practiceResult(E.judge(t.amounts.map((v, i) => (i === big ? v * 0.6 : v)), t));
  },
};
init();
