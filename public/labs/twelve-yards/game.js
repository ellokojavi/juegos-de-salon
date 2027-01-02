/**
 * Twelve Yards: state machine and screens (C-2), the only file that touches the DOM, with scene.js, which draws the stadium.
 * The match is engine.js, the ball and the goalkeeper flight.js, what the finger drew gesture.js, the texts rules.js.
 * Screens: intro → (setup) → play → result. A kick goes wait → run → flight → verdict; the match is saved after each (C-6).
 *
 * On one phone for two, a shot is taken without its end: the phone goes to the other one, who sees the same shot come and
 * saves it. The one who saved then kicks, so the phone changes hands once a kick. Lab only (D-395).
 */
import { $, $$, el, vibrate, confetti } from '../../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON, SITIO } from '../../assets/js/i18n.js';
import { SFX, soundToggle, initSound } from '../../assets/js/sound.js';
import { createSessionStore, createNameStore } from '../../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../../assets/js/transport/stats.js';
import { salidasFin, compactResult } from '../../assets/js/fin.js';
import { coverWithDialogs } from '../../assets/js/cover-dialogs.js';
import { bloqueTabla, bloqueVictorias, avisoPartida, finDePartida } from '../../assets/js/ranking.js';
import { botonResultadoSolo, botonCompartir, taglineLine } from '../../assets/js/compartir.js';
import { result } from '../../assets/js/share-templates.js';
import { showHandoff, passBlock } from '../../assets/js/handoff.js';
import { signedName } from '../../assets/js/signed-name.js';
import { leerYo } from '../../assets/js/jugador.js';
import { createConfirm } from '../../assets/js/confirm-tap.js';
import { backGuard, askLeave } from '../../assets/js/back-guard.js';
import { GAME_ID, LOCALES, KITS, CROWD, LOOKS } from './rules.js';
import * as E from './engine.js';
import * as F from './flight.js';
import { aimOf, markOf, powerOf, shotOf, diveOf, offBeat, struck, otherSide, shuffleOf, AIM, BEAT, POWER, TAP } from './gesture.js';
import { kickerPose, readyPose, divePose, felt, weighed, blend, RUN } from './body.js';
import { actOf, showOf } from './acting.js';
import { replayOf, frameAt, closeOn } from './replay.js';
import { createScene } from './scene.js';
import { paintFaces, EXPRESSIONS, SIZE as FACE, COLS } from './faces.js';
import { loadPlayers } from './players.js';
import { stadium } from './audio.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../../assets/js/manifests/labs/twelve-yards.js';

// Counts the visit on load, even if nobody plays (D-208)
trackVisit();

const store = createSessionStore(GAME_ID), nameStore = createNameStore(GAME_ID), RECORD_KEY = `juegos-de-salon:${GAME_ID}:record-solo`;
const lang = getLang(), L = LOCALES[lang] || LOCALES.es, T = L.ui, C = COMMON[lang] || COMMON.es;
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
const QUIET = matchMedia('(prefers-reduced-motion: reduce)').matches, URL_GAME = `${SITIO}labs/twelve-yards/`;
/** What this phone remembers: the best score and whether it was shown how to kick and to save. */
const memory = () => { try { return JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') || {}; } catch (_) { return {}; } };
const remember = more => { try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...memory(), ...more })); } catch (_) { /* no storage */ } };

/** How fast time runs while the ball flies: a person in goal needs longer than a real penalty gives (half a second). */
const SLOW = { shoot: 0.8, keep: 0.55 };
/** The blow: how long everything stops when the boot, the gloves or the post meet the ball, s. */
const STOP = { boot: 0.045, gloves: 0.1, post: 0.08 };
/** The two colours that rush behind somebody seen from near. */
const RUSH = { joy: ['#ffb21f', '#fff0a8'], grief: ['#3d4f9f', '#22285e'] };
/** The player's goalkeeper: quicker than the phone's, and his gloves find a ball that passes near. */
const MINE = { speed: 9.4, help: 0.14 };

/** The match, what the phone remembers of it, and the kick in play. */
let M = null, sides = [], spent = 0, K = null;
/** The last gestures of who kicked and of who kept goal. */
let did = {};
let scene = null, paused = false, timers = [];
const sound = stadium();
const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); }, clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const save = () => store.save({ match: M, sides, spent, done: !M || E.isOver(M) });
const halfway = () => { const g = store.load(); return g && !g.done && g.match ? g : null; };
const nameOf = t => M.names[t] || (t ? T.phone : T.you);

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  document.body.classList.toggle('ty-on', id === 'screen-play');
  // One stadium: in the cover's stage, or behind everything while it is played
  const home = id === 'screen-play' ? $('#stadium') : $('#demo');
  if (scene && $('#pitch').parentElement !== home) home.prepend($('#pitch'));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------------- Intro and setup ---------------- */
function renderResumeSlot() {
  const slot = $('#resume-slot'), saved = halfway();
  slot.replaceChildren();
  if (!saved) return;
  slot.append(el('div', { class: 'panel pop' }, el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); open(saved.match, saved); } }, T.resume),
      el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete))));
}
function renderModes() {
  const mode = (id, title, hint, go) => {
    const small = el('small', {}, hint), btn = el('button', { class: 'mode', 'data-mode': id }, el('span', {}, el('b', {}, title), small), el('span', { class: 'go' }, '›'));
    // A match left halfway is not thrown away with one tap (U-15)
    const confirm = createConfirm({ onLapse: () => { small.textContent = hint; } });
    btn.addEventListener('click', () => { SFX.tap(); if (halfway() && !confirm.is()) { confirm.arm(); vibrate(15); small.textContent = T.startOver; return; } confirm.disarm(); small.textContent = hint; go(); });
    return btn;
  };
  $('#modes').replaceChildren(mode('cpu', T.modeCpu, T.modeCpuHint, () => start('cpu')), mode('local', T.modeLocal, T.modeLocalHint, renderSetup));
}
function toIntro() { clearTimers(); K = null; sound.quiet(); renderModes(); renderResumeSlot(); showScreen('screen-intro'); demoKick(); }
function renderSetup() {
  const known = nameStore.list() || [], draft = known.length >= 2 ? known.slice(0, 2) : [signedName(), ''];
  $('#setup-form').replaceChildren(...draft.map((v, i) => el('div', { class: 'player-row' }, el('span', { class: 'num' }, String(i + 1)),
    el('input', { type: 'text', value: v, maxlength: 12, autocomplete: 'off', placeholder: fmt(T.playerPlaceholder, { n: i + 1 }) }))));
  $('#form-error').textContent = '';
  showScreen('screen-setup');
}
function startLocal() {
  const names = $$('#setup-form input').map(i => i.value.trim()).filter(Boolean);
  if (names.length < 2) { $('#form-error').textContent = T.formError; vibrate(60); return; }
  nameStore.setList(names);
  start('local', names);
}
function start(mode, names = ['', ''], seed = Math.floor(Math.random() * 2 ** 31)) { store.clear(); open(E.newMatch({ mode, names, seed })); }
/** Tapped while the stadium is still being built: it begins as soon as it stands. */
let pending = null, standing, ready = new Promise(ok => { standing = ok; });
function open(match, more = {}) {
  if (!scene) { pending = () => open(match, more); if (!$('#building')) $('#modes').after(el('p', { class: 'notice', id: 'building', role: 'status' }, T.building)); return; }
  const { sides: was = [], spent: time = 0 } = more;
  clearTimers();
  M = match; sides = was; spent = time; paused = false;
  trackStart({ game: GAME_ID, mode: M.mode, players: M.mode === 'local' ? 2 : 1, ...(M.mode === 'local' ? { nombres: M.names } : {}) }); // usage signal (C-7, D-210); arms the back guard (D-628)
  sound.wake(); save();
  showScreen('screen-play');
  nextKick();
}

/* ---------------- A kick ---------------- */
/** Sets the next kick: who kicks, who keeps goal, and which of them has the phone. */
function nextKick() {
  clearTimers();
  const n = M.kicks.length, t = E.team(M), round = E.turn(M), cpu = M.mode === 'cpu', r = E.dice(M.seed, n), keep = cpu ? t === 1 : !!M.shot;
  K = {
    role: keep ? 'keep' : 'shoot', phase: 'wait', t: -RUN - 0.3, wait: keep ? 0.75 + r() * 0.5 : 0.25, since: 0, stop: 0, tape: [], show: null, plan: null, hit: null, turn: null, turned: false, beat: null, calm: 0, held: 0, now: 0, hype: 0.12, away: 0.12, seed: 0, power: 0, to: null, from: null, want: null, aim: null,
    guard: F.keeper(keep ? MINE : {}), play: null, r, kits: { kicker: KITS[t].kicker, guard: KITS[1 - t].guard },
    shot: keep ? M.shot || null : null, heat: E.heat(round), chooses: () => E.cpuShot(r, round, K.guard.x0), cpu: !keep && cpu ? E.cpuKeeper(r, round, sides) : null, blind: !keep && !cpu,
  };
  if (K.cpu) K.guard = F.keeper({ speed: K.cpu.speed });
  K.seed = r(); K.which = Math.floor(K.seed * 997) % 3;
  if (K.shot && K.shot.cue === undefined) K.shot.cue = Math.max(-1, Math.min(1, K.shot.x / 2.5)) * 0.8;
  K.play = F.kick(K.shot || { x: 0, z: 1, v: 20, c: 0 }, { guard: K.guard });
  sound.hush(keep ? 0.5 : 0.3);
  const who = nameOf(keep ? 1 - t : t);
  say(E.sudden(M) ? T.sudden : n >= 2 * E.ROUNDS - 2 && !keep ? T.lastKick : cpu ? (keep ? T.yourSave : T.yourKick) : fmt(keep ? T.keeps : T.kicks, { name: who }));
  // (from the second of each on, what the first one did not need: until it has been done once)
  const known = memory(), again = M.kicks.length > 1;
  hint(keep ? (again && !known.baited ? T.hintBait : T.hintKeep) : again && known.beat && !known.turned && cpu ? T.hintSwitch : T.hintShoot);
  board();
}
/** The scoreboard: each team's five places (and sudden death's last), the one in play lit. */
function board() {
  const t = E.team(M), row = (team, name) => {
    const all = M.kicks.filter((_, i) => i % 2 === team), from = Math.max(0, all.length - (all.length > E.ROUNDS || (E.sudden(M) && E.team(M) === team) ? 4 : 5)), dots = [];
    for (let i = from; i < from + 5; i++) { const v = all[i], cls = v === undefined ? (i === all.length && team === t && !K?.verdict ? 'now' : '') : E.isGoal(v) ? 'in' : 'out'; dots.push(el('i', { class: cls }, cls === 'in' ? '⚽' : cls === 'out' ? '✕' : '')); }
    return el('div', { class: 'ty-team' + (team ? ' ty-team--b' : '') }, el('b', {}, name), el('span', { class: 'ty-dots', 'aria-hidden': 'true' }, ...dots));
  };
  const x = E.goals(M, 0), y = E.goals(M, 1);
  $('#board').replaceChildren(row(0, nameOf(0)), el('span', { class: 'ty-score', role: 'img', 'aria-label': fmt(T.board, { a: nameOf(0), x, b: nameOf(1), y }) }, `${x} - ${y}`), row(1, nameOf(1)));
}
/** A word over the pitch: who plays (small), or how it ended (big). */
function say(text, kind = '', got = 0) {
  const box = $('#verdict');
  box.className = 'ty-say' + (kind ? ' ty-say--' + kind : '');
  box.replaceChildren(el('span', { class: kind ? 'display display--lg' : 'display display--sm' }, text), got ? el('b', {}, `+${got}`) : '');
  box.hidden = false; box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  if (!kind) later(() => { if (!box.className.includes('--')) box.hidden = true; }, 1500);
}
const hint = text => { $('#hint').textContent = text; $('#hint').hidden = !text; };

/** The kick ended: points, the crowd, the replay of what mattered, and on to the next. */
function verdict() {
  const v = K.play.verdict, mine = K.role === 'shoot', goal = E.isGoal(v), good = mine ? goal : !goal, t = E.team(M);
  K.verdict = v;
  // Each side of the stand for its own: whoever scored or saw the other one miss; the rest, hands on their heads
  const home = goal === (t === 0); K.hype = home ? 1 : 0; K.away = home ? 0 : 1;
  if (mine && M.mode === 'cpu') sides = [...sides, Math.sign(K.shot.x) || 1].slice(-4);
  M = E.settle(M, v); save(); board();
  say(T[v], good || M.mode === 'local' ? 'good' : 'bad', M.got);
  sound.crowd(home ? 'goal' : 'groan', v === 'great' || E.isOver(M) ? 1 : 0.85); if (!home && goal) sound.crowd('far', 0.6);
  vibrate(good ? [30, 40, 60] : 40);
  // What each of them does with it, and what is seen of it: never the same twice running (acting.js)
  const r = E.dice(M.seed, 500 + M.kicks.length), big = E.isOver(M) || E.sudden(M) || M.kicks.length >= 2 * E.ROUNDS - 1;
  K.acts = { kicker: actOf(goal, r, { who: 'kicker', big, last: did.kicker || [] }), guard: actOf(!goal, r, { who: 'guard', big, last: did.guard || [] }) }; did = { ...did, kicker: [K.acts.kicker.name, ...(did.kicker || [])].slice(0, 2), guard: [K.acts.guard.name, ...(did.guard || [])].slice(0, 1) };
  K.show = QUIET ? [{ kind: 'live', lasts: 1.5 }] : showOf(v, r, { big, replay: goal || v === 'save' || v === 'post' }); for (const s of K.show) if (s.kind === 'close') s.lasts = K.acts[s.who].lasts; K.part = 0; K.clock = 0; K.side = r() < 0.5 ? -1 : 1; K.luck = r;
}
/** On to the next kick, or to the result: when the replay is over, or with a tap. */
function goOn() { if (!K?.verdict || K.done) return; K.done = true; $('#verdict').hidden = true; if (E.isOver(M)) finish(); else nextKick(); }
/** Two on a phone: the ball has left and the one who kicked sees no more; the other one waits for it. */
function handOver() {
  M = E.shoot(M, { x: K.shot.x, z: K.shot.z, v: K.shot.v, c: K.shot.c }); save();
  K.phase = 'gone'; say(T.kicked, 'good');
  later(() => pass(), 800);
}
function pass() {
  const to = nameOf(1 - E.team(M)), block = passBlock({ label: T.passTo, name: to, button: T.iSave });
  block.querySelector('.next-name').after(el('div', { class: 'hint' }, T.passSave));
  $('#verdict').hidden = true; SFX.pass(); paused = true;
  showHandoff([block], null, { tapAdvances: false });
  // (the phone is in the other one's hands: the kick is set under the cover, and begins when they say so)
  block.querySelector('button').addEventListener('click', () => { SFX.tap(); paused = false; nextKick(); }, { once: true });
}

/* ---------------- The finger ---------------- */
function bindInput() {
  const pad = $('#pad'), at = e => { const r = pad.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };
  pad.addEventListener('pointerdown', e => {
    sound.wake();
    if (!K || paused || e.isPrimary === false) return;
    e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (_) { /* a test's pointer */ }
    if (K.verdict) { if (K.since > 0.6) goOn(); return; }
    const p = at(e);
    if (K.role === 'keep') { K.from = K.to = p; K.x1 = K.guard.x0; return; }
    if (K.phase === 'wait') { K.to = p; K.from = onGoal(p) || p; K.phase = 'draw'; K.held = 0; hint(''); }
    else if (K.phase === 'go' && !K.struck) { if (K.t >= BEAT.ready) tapped(); else K.turn = p; }
  });
  pad.addEventListener('pointermove', e => {
    if (!K || paused || K.verdict) return;
    const p = at(e);
    if (K.role === 'shoot') { if (K.phase === 'draw') K.to = p; else if (K.turn && !K.struck) turnSide(p); } else if (K.from) { K.to = p; if (K.struck) swipe(p); }
  });
  const up = e => {
    if (!K || K.verdict) return;
    if (K.role === 'keep') { if (K.from && K.struck) swipe(at(e)); K.from = null; return; }
    K.turn = null;
    if (K.phase !== 'draw') return;
    K.to = at(e); release();
  };
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', () => { if (K?.phase === 'draw') { K.phase = 'wait'; hint(T.hintShoot); } if (K) K.from = K.turn = null; });
  addEventListener('resize', () => scene?.fit());
  // Hidden in the middle of a save, it starts again: nobody saves what they did not see
  document.addEventListener('visibilitychange', () => { if (!M || !K || K.verdict || K.demo) return; if (document.hidden) { sound.quiet(); if (K.role === 'keep' || K.phase !== 'gone') nextKick(); } });
}
/** Touched on the goal itself, the mark goes there: where the finger would have set off from, to be where it is. Anywhere else, from the middle. */
function onGoal(p) { const { x, z } = scene.at(p.x, p.y); return Math.abs(x) < AIM.wide && z > 0.1 && z < AIM.high ? { x: p.x - x * metre() / AIM.gain, y: p.y + (z - AIM.from[1]) * metre() / AIM.gain } : null; }
/** How many px a metre of the goal is now. */
const metre = () => Math.abs(scene.see([1, 0, 0]).x - scene.see([0, 0, 0]).x) || 50;
/** Where the mark is and what the bar says, this instant. */
const aiming = () => ({ mark: markOf(aimOf(K.from, K.to, metre()), K.held, K.seed), power: powerOf(K.held) });
/** The finger lifted: the kick, or a tap, which is not one. */
function release() {
  if (K.held < TAP) { K.phase = 'wait'; hint(T.hintHold); return; }
  const { mark, power } = aiming(); K.power = power; K.late = Math.min(1.5, Math.max(0, K.held - POWER.fill)); shoot(shotOf(mark, power));
}
/** He sets off: the kick is planned, and now it has to be struck. `exact`: a test's, struck as it is. */
function shoot(plan, exact = false) {
  K.plan = plan; K.exact = exact; K.phase = 'go'; K.t = -RUN; K.shot = plan;
  if (!memory().kicked) remember({ kicked: 1 });
  hint(T.hintBeat);
}
/** The second beat: the finger as the boot gets there. */
function tapped() { if (K.hit === null) { K.hit = K.t; K.beat = offBeat(K.hit, K.heat); sound.play('tick'); } }
/** A swipe to the other side while he runs, once: he changes his mind. */
function turnSide(p) {
  const dx = p.x - K.turn.x; if (K.turned || Math.abs(dx) < 26 || K.hit !== null || Math.sign(dx) === Math.sign(K.plan.x)) return;
  K.turned = true; K.turn = null; K.plan = K.shot = otherSide(K.plan); vibrate(15); sound.play('step'); if (!memory().turned) remember({ turned: 1 });
}
function swipe(p) {
  const to = diveOf(K.from, p, scene.size().W);
  if (!to || !K.struck) return;
  K.want = { x: to.x + K.guard.x0, z: to.z };
  if (F.dive(K.guard, K.want)) { hint(''); sound.play('step'); if (!memory().saved) remember({ saved: 1 }); }
}

/* ---------------- Time ---------------- */
/** Moves the kick on by `dt` s of the clock on the wall. */
function advance(dt) {
  K.now += dt;
  if (!K.verdict && !K.demo) spent += dt;
  if (K.still) return; // (a test's hand on the clock)
  // At the blow time all but stands still, and does not quite
  if (K.stop > 0) { K.stop -= dt; dt *= 0.4; }
  const keep = K.role === 'keep', before = K.t;
  if (K.phase === 'wait') {
    K.wait -= dt;
    if ((keep || K.demo) && K.wait <= 0) { K.phase = 'go'; K.t = -RUN; if (!K.shot) { K.shot = K.chooses(); K.play = F.kick(K.shot, { guard: K.guard }); } if (!K.demo) sound.play('whistle'); }
  } else if (K.phase === 'draw') K.held += dt;
  else if (K.phase === 'go') {
    // (the first time, the run is slower: the beat is being learnt)
    K.t += dt * (K.t < 0 && !keep ? (memory().beat ? 1 : 0.72) : pace());
    if (before < 0 && K.t >= 0) { K.t = 0; strike(); return; }
    if (K.cpu && K.struck && !K.guard.goal) { const c = K.cpu; if (K.t >= (c.guess ? c.late : K.goAt)) F.dive(K.guard, c.guess ? E.guessOf(c) : E.readOf(c, K.shot)); }
  } else if (K.phase === 'gone') K.t += dt * 0.5;
  // Steps of the run, and the heart before it
  if (!K.demo) { if (K.phase === 'go' && K.t < -0.1 && Math.floor(K.t / 0.27) !== Math.floor(before / 0.27)) sound.play('step', 0.5); if ((K.phase === 'draw' || (K.phase === 'wait' && keep)) && (K.calm -= dt) <= 0) { K.calm = 0.9 - 0.25 * K.heat; sound.play('heart', 0.5 + 0.5 * K.heat); } }
  const ds = K.t - before, q = K.play;
  // How far he is from just standing (he who kicks gathers himself as he is about to go) and where the goalkeeper's weight is: both go there, never are there
  const near = K.phase !== 'wait' || ((keep || K.demo) && K.wait < 0.7) ? 1 : 0, leans = K.struck || K.demo ? 0 : K.cpu ? K.cpu.shows * F.smooth((K.t - BEAT.opens) / 0.4) : keep && K.from && K.to ? shuffleOf(K.from, K.to, scene.size().W) * 0.7 : 0;
  K.ready = (K.ready || 0) + (near - (K.ready || 0)) * (1 - Math.exp(-dt * 4)); K.leaning = (K.leaning || 0) + (leans - (K.leaning || 0)) * (1 - Math.exp(-dt * 9)); K.lean = (K.lean || 0) + (K.leaning - (K.lean || 0)) * (1 - Math.exp(-dt * 12));
  if (!K.struck) {
    // Before the kick: the player's goalkeeper goes along his line with the finger; the phone's shows where he leans
    if (keep && !K.demo && K.from && K.to) F.shuffle(K.guard, (K.x1 || 0) + F.SHUFFLE.most * shuffleOf(K.from, K.to, scene.size().W), dt);
    if (K.cpu && !K.demo && K.phase === 'go') F.shuffle(K.guard, K.cpu.shows * 0.42 * F.smooth((K.t - BEAT.opens) / 0.5), dt);
  }
  if (keep && K.want && !K.verdict) F.steer(K.guard, K.want, Math.max(0, ds));
  const was = K.guard.fall;
  if (K.struck) { F.step(q, ds); for (const e of q.events.splice(0)) heard(e); }
  stand(dt);
  if (!K.demo && K.phase === 'go' && K.t > -0.7 && K.t < 3) K.tape.push(shotOfNow());
  if (was < 0.28 && K.guard.fall >= 0.28 && K.guard.hips[1] < 0.5) { if (!K.demo) sound.play('land'); scene.kickUp([K.guard.hips[0], F.KEEPER.y - 0.3], 14, 0.6); }
  if (K.struck && q.verdict && !K.verdict) { if (K.demo) { K.verdict = q.verdict; K.hype = 1; const r = E.dice(77, demoed), goal = E.isGoal(K.verdict); K.acts = { kicker: actOf(goal, r, { who: 'kicker', last: did.kicker || [] }), guard: actOf(!goal, r, { who: 'guard', last: did.guard || [] }) }; did = { ...did, kicker: [K.acts.kicker.name, ...(did.kicker || [])].slice(0, 2), guard: [K.acts.guard.name, ...(did.guard || [])].slice(0, 1) }; } else if (!K.blind) verdict(); }
  if (K.verdict) { K.since += dt; if (!K.demo) { if (showOn(dt)) goOn(); } }
  if (K.demo && K.since > 2.6) demoKick();
  if (K.blind && K.struck && K.phase === 'go' && K.t > 0.16) handOver();
}
/** How fast time runs now: slower for who keeps goal, and more so until they have dived once. */
const slow = () => (K.demo ? 0.8 : SLOW[K.role] * (K.role === 'keep' && !memory().saved ? 0.72 : 1));
/** It slows little by little round the blow (after it for who kicks: his tap is measured in whole seconds), and comes back little by little once it has ended. */
const pace = () => (K.verdict ? F.mix(slow(), 1, F.smooth(K.since / 0.5)) : F.mix(1, slow(), F.smooth(K.role === 'keep' ? (K.t + 0.25) / 0.3 : K.t / 0.12)));
/** Everything as it is now, kept for the replay. */
const shotOfNow = () => { const { play: q, guard: k } = K; return { t: K.t, play: { ...q, p: [...q.p], v: [...q.v], events: [], k: null }, lean: K.lean || 0, body: K.body?.guard, guard: { ...k, hands: [...k.hands], hips: [...k.hips], up: [...k.up], leg: [...k.leg] } }; };
/** What is being shown after the kick: as it is, the moment again, or one of them from near. True once there is no more. */
const part = () => K.show?.[K.part] || null;
function showOn(dt) {
  const now = part(); if (!now) return true;
  K.clock += dt;
  const { again } = K;
  if (now.kind === 'again' && again && !again.heard && again.when(K.clock) >= again.moment) { again.heard = true; sound.play(K.play.touched ? 'save' : K.verdict === 'post' ? 'post' : 'net', 0.7); }
  if (K.clock < now.lasts) return false;
  K.part++; K.clock = 0;
  const next = part(); if (!next) return true;
  if (next.kind === 'again') {
    const { W, H } = scene.size(); K.again = replayOf(K.tape, { verdict: K.verdict, aspect: W / H, r: K.luck, last: did.camera }); if (K.again) did.camera = K.again.name;
    // (nowhere to see the ball from: then, whoever feels it most)
    if (K.again) next.lasts = K.again.lasts; else Object.assign(next, { kind: 'close', lasts: K.acts.kicker.lasts, who: 'kicker' });
  }
  return false;
}
function strike() {
  K.struck = true;
  if (K.role === 'shoot' && !K.demo) {
    if (!K.exact) { K.beat ||= offBeat(null, K.heat); K.shot = struck(K.plan, K.beat); if (!memory().beat && K.beat.grade !== 'late') remember({ beat: 1 }); }
    K.play = F.kick(K.shot, { guard: K.guard });
  }
  // (he who reads the ball has been watching a shooter who waits: the longer, the sooner he sees it)
  if (K.cpu && !K.demo) { K.cpu.react -= 0.05 * (K.late || 0); K.goAt = E.goAt(K.cpu, K.shot, K.guard); }
  // The finger that was moving him along his line now throws him: from where it is
  if (K.role === 'keep' && K.from) K.from = K.to;
  if (K.role === 'keep' && Math.abs(K.guard.x0) > 0.25 && !memory().baited) remember({ baited: 1 });
  scene.kickUp([0.02, -F.GOAL.spot - 0.05], 20); K.hot = !K.demo && K.beat?.grade === 'perfect'; scene.star([0, -F.GOAL.spot, F.BALL], K.hot ? 0.8 : 0.55, K.hot ? [1, 0.5, 0.1, 1] : [1, 0.86, 0.25, 1]);
  if (K.demo) return;
  if (!QUIET) K.stop = STOP.boot;
  const perfect = K.beat?.grade === 'perfect', km = fmt(T.speed, { v: Math.round(K.shot.v * 3.6) });
  sound.play('boot', perfect ? 1 : 0.55 + K.shot.v / 70); sound.hush(0); sound.hype(0.45); vibrate(perfect ? [12, 20, 30] : 20);
  hint(K.role === 'keep' ? '' : K.exact ? km : `${T['beat' + K.beat.grade[0].toUpperCase() + K.beat.grade.slice(1)]} · ${km}`);
}
function heard(e) {
  if (e === 'parry' || e === 'catch' || e === 'post') scene.star(K.play.p, e === 'post' ? 0.75 : 0.6);
  if (K.demo) return;
  const v = Math.hypot(...K.play.v) / 20, side = Math.max(-1, Math.min(1, K.play.p[0] / 4)) * (K.role === 'keep' ? -1 : 1), stop = s => { if (!QUIET) K.stop = s; };
  if (e === 'parry') { sound.play('save', 0.9, side); vibrate([45]); stop(STOP.gloves); } else if (e === 'catch') { sound.play('catch', 1, side); vibrate([45]); stop(STOP.gloves); }
  else if (e === 'post') { sound.play('post', 0.6 + v, side); vibrate([25, 20, 25]); stop(STOP.post); } else if (e === 'net') sound.play('net', 0.7 + (K.play.netted?.v || 10) / 30, side); else if (e === 'bounce') sound.play('bounce', v, side);
}

/** How the two of them stand at an instant: of the kick as it is (K, K.guard), or of what the tape has. */
function stands({ t, guard: g, lean, ball, acts, ready = 1, easy = 0 }) {
  const s = K.shot, set = K.phase === 'go' ? F.smooth((t + 0.35) / 0.33) : 0, goal = E.isGoal(K.verdict);
  let guard = g.goal ? divePose(g, K.now, { ball, beaten: !!acts && goal, lean, still: QUIET }) : readyPose(K.now, { still: QUIET, x0: g.x0, lean, set, easy });
  if (acts && !g.goal) guard = felt(guard, { ...acts.guard, since: K.since }, -Math.PI / 2);
  return { guard, kicker: kickerPose(t, { which: K.which, ready, now: K.now, cue: K.role === 'keep' ? s?.cue || 0 : 0, aim: s ? Math.atan2(s.x, F.GOAL.spot) : 0, act: acts ? { ...acts.kicker, since: K.since } : null }) };
}
/** Each step of the clock, the two of them go on from how they were. */
function stand(dt) {
  const now = stands({ t: K.t, guard: K.guard, lean: K.lean || 0, ball: K.play.p, acts: K.acts, ready: K.ready || 0, easy: K.phase === 'go' || K.struck ? 1 - F.smooth((K.t + RUN) / 0.8) : 1 });
  K.body = { kicker: now.kicker, guard: weighed(K.body?.guard, now.guard, dt) };
}
/** What the scene draws of the kick now: the kick itself, or what is shown once it has ended. */
function picture() {
  if (!K.body) stand(0);
  const now = part(), old = now?.kind === 'again' ? frameAt(K.tape, K.again.when(K.clock)) : null, near = now?.kind === 'close' ? now.who : null, g = old ? old.guard : K.guard, play = old ? { ...old.play, k: old.guard } : K.play, goal = E.isGoal(K.verdict);
  const goes = !!g.goal, poses = old ? stands({ t: old.t, guard: g, lean: old.lean, ball: play.p }) : { ...K.body };
  let camera = null;
  if (old) camera = K.again.camera(old.t);
  else if (near) {
    // From near: he is already at it, a few steps from where it happened, with the stand behind him
    const keeps = near === 'guard', a = K.acts[near], yaw = keeps ? -Math.PI / 2 + 0.25 * K.side : (K.side > 0 ? -Math.PI / 2 : Math.PI / 2) + 0.35 * K.side, at = keeps ? [g.hips[0] * 0.5, -0.9] : [0.5 * K.side, -9.4];
    poses[near] = a.pose(a.at + K.clock, { x: at[0], y: at[1], yaw }); camera = closeOn([poses[near].x, poses[near].y, poses[near].z], yaw, K.side, K.clock / now.lasts);
  }
  if (old && K.tape.some(f => f.body)) { const i = K.tape.findIndex(f => f.t >= old.t), b = K.tape[i < 0 ? K.tape.length - 1 : i], a = K.tape[Math.max(0, i - 1)]; poses.guard = a.body && b.body && a !== b ? blend(a.body, b.body, (old.t - a.t) / (b.t - a.t || 1)) : b.body; }
  // (a ball he holds is where his hands have it)
  const ball = poses.guard.ball && g.held ? poses.guard.ball : play.p;
  // The face each makes (faces.js): calm with a blink now and then, his teeth shut as it comes, a shout at the blow or in the air, and then what he feels
  const t = old ? old.t : K.t, blink = (K.now + (K.seed || 0) * 3) % 3.4 < 0.13, faces = {
    kicker: K.verdict && !old ? (goal ? 'joy' : 'grief') : K.phase !== 'go' && !K.struck ? (blink ? 'blink' : 'calm') : t > -0.3 && t < 0.35 ? 'shout' : t < -0.9 && blink ? 'blink' : 'fierce',
    guard: K.verdict && !old ? (goal ? 'grief' : 'joy') : goes && !g.held ? 'shout' : blink && !K.struck ? 'blink' : 'fierce',
  };
  const felt_ = near && K.acts[near].good;
  return {
    view: old ? 'again' : near ? 'close' : K.role === 'keep' && !K.demo ? 'keeper' : K.demo ? 'cover' : 'shooter', camera, shot: K.part, running: K.phase === 'go', play: ball === play.p ? play : { ...play, p: ball }, now: K.now, hype: K.hype, away: K.away ?? K.hype, cheer: K.verdict && goal ? 1 : 0, kits: K.kits, crowd: CROWD,
    faces, poses, hot: K.hot && play.t > 0 && !play.touched && !(K.verdict && !old && K.since > 0.25) ? 1 : 0, rush: near ? (felt_ ? RUSH.joy : RUSH.grief) : null,
  };
}

/* ---------------- Drawn over the stadium: the stroke, where the shot goes, and a finger that shows how ---------------- */
function overlay() {
  const cv = $('#pad'), d = Math.min(devicePixelRatio || 1, 2), { W, H } = scene.size(), w = Math.round(W * d), h = Math.round(H * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  if (!K) return;
  const now = part(); if (now && now.kind !== 'live') { // not as it is happening: a picture a little lower, as on television, and a flash as it cuts to what has been
    g.fillStyle = '#000'; g.globalAlpha = 0.85; g.fillRect(0, 0, W, H * 0.055); g.fillRect(0, H * 0.945, W, H * 0.055); if (now.kind === 'again' && K.clock < 0.12) { g.globalAlpha = 0.8 * (1 - K.clock / 0.12); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } g.globalAlpha = 1;
  }
  // Lines that rush to the ball: at the blow, and when the moment comes round again
  if (!QUIET) { const ball = K.again && now?.kind === 'again' ? frameAt(K.tape, K.again.when(K.clock)).play.p : K.play.p, k = now?.kind === 'again' ? 1 - Math.abs(K.again.when(K.clock) - K.again.moment) / 0.16 : !K.verdict && K.struck ? 1 - Math.abs(K.t - 0.09) / 0.13 : 0; if (k > 0) rushLines(g, scene.see(ball), Math.min(1, k * 1.6)); eyes(g); }
  if (K.verdict) return;
  g.lineCap = g.lineJoin = 'round';
  const css = getComputedStyle(document.documentElement), yellow = css.getPropertyValue('--yellow').trim(), ink = css.getPropertyValue('--ink').trim();
  const line = (pts, a) => { for (let i = 1; i < pts.length; i++) { const k = i / pts.length; g.globalAlpha = a * k; g.strokeStyle = yellow; g.lineWidth = 3 + 9 * k; g.beginPath(); g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(pts[i].x, pts[i].y); g.stroke(); } g.globalAlpha = 1; };
  if (K.role === 'shoot') {
    if (K.phase === 'draw') { const { mark, power } = aiming(); drawAim(g, mark, power, { yellow, ink }); }
    if (K.phase === 'go' && K.t < 0.35 && !K.exact) drawBeat(g, { yellow, ink });
    if (K.phase === 'wait') { const p = scene.see([0, -F.GOAL.spot, F.BALL]); g.globalAlpha = 0.55 + 0.35 * Math.sin(K.now * 5); g.strokeStyle = yellow; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 24 + 3 * Math.sin(K.now * 5), 0, 7); g.stroke(); g.globalAlpha = 1; }
  }
  // The first time, a finger that shows the gesture until it is done once
  const shown = memory(), a = K.role === 'shoot' ? !shown.kicked && K.phase === 'wait' && K.now > 0.5 : !shown.saved && !K.guard.goal && K.t > -0.2 && K.phase === 'go';
  if (a) {
    const u = K.role === 'shoot' ? (K.now * 0.55) % 1 : Math.min(0.84, (K.t + 0.2) * 1.6), k = F.smooth(u / 0.6), shooting = K.role === 'shoot', from = shooting ? scene.see([0, -F.GOAL.spot, F.BALL]) : { x: W / 2, y: H * 0.72 }, fade = u > 0.85 ? (1 - u) / 0.15 : 1;
    const to = shooting ? { x: from.x + metre() * 2.3 / 1.5, y: from.y - metre() * 0.85 / 1.5 } : { x: W * 0.78, y: H * 0.66 }, p = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
    if (shooting) drawAim(g, { x: 2.3 * k, z: 1.05 + 0.85 * k }, Math.min(0.78, u / 0.85), { yellow, ink }, fade * 0.9); else line(Array.from({ length: 14 }, (_, i) => ({ x: from.x + (p.x - from.x) * i / 13, y: from.y + (p.y - from.y) * i / 13 })), fade * 0.8);
    g.globalAlpha = fade; g.font = '40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('👆', p.x + 4, p.y - 4); g.globalAlpha = 1;
  }
}
/** The lines a comic draws round what matters, from the edges of the picture in, new ones twelve times a second. `k` how far in they come. */
function rushLines(g, at, k) {
  const { W, H } = scene.size(), R = Math.hypot(W, H), r = E.dice(Math.floor(K.now * 12) + 3, 7); g.fillStyle = '#fff'; g.globalAlpha = 0.9;
  for (let i = 0; i < 46; i++) { const a = (i + r()) / 46 * Math.PI * 2, wide = 0.006 + 0.022 * r(), from = Math.min(W, H) * (0.36 + 0.5 * r()) + (1 - k) * R * 0.4; g.beginPath(); g.moveTo(at.x + Math.cos(a) * from, at.y + Math.sin(a) * from); g.lineTo(at.x + Math.cos(a - wide) * R, at.y + Math.sin(a - wide) * R); g.lineTo(at.x + Math.cos(a + wide) * R, at.y + Math.sin(a + wide) * R); g.closePath(); g.fill(); }
  g.globalAlpha = 1;
}
/** Before each kick, the eyes of the two: his from one side and the goalkeeper's from the other, over the stand, for a moment. */
let drawn = null;
const EYES = { from: 0.08, lasts: 1.15 };
function eyes(g) {
  const u = (K.now - EYES.from) / EYES.lasts; if (K.demo || K.verdict || u <= 0 || u >= 1 || K.phase === 'draw') return;
  if (!drawn) { drawn = document.createElement('canvas'); drawn.width = COLS * FACE; drawn.height = LOOKS.length * FACE; paintFaces(drawn.getContext('2d'), LOOKS); }
  const { W, H } = scene.size(), under = $('#board').getBoundingClientRect().bottom + 8, free = (K.role === 'shoot' ? scene.see([0, 0, F.GOAL.high + 0.15]).y - 6 : H * 0.36) - under, h = Math.min(H * 0.105, 96, free), y = under + Math.min(44, free - h), in_ = F.smooth(u / 0.16), out = F.smooth((u - 0.84) / 0.16), ink = '#1a1026', cut = h * 0.34; if (h < 44) return; // (over the goal, never on it: with no room, none)
  for (const s of [-1, 1]) {
    const who = s < 0 ? K.kits.kicker : K.kits.guard, L = LOOKS[who.look], off = s * W * 0.62 * (1 - in_ + out), mid = W / 2;
    const strip = () => { g.beginPath(); if (s < 0) { g.moveTo(-9, y); g.lineTo(mid + cut / 2 - 3, y); g.lineTo(mid - cut / 2 - 3, y + h); g.lineTo(-9, y + h); } else { g.moveTo(mid + cut / 2 + 3, y); g.lineTo(W + 9, y); g.lineTo(W + 9, y + h); g.lineTo(mid - cut / 2 + 3, y + h); } g.closePath(); };
    g.save(); g.translate(off, 0); strip(); g.fillStyle = L.skin; g.fill(); g.save(); g.clip();
    // (his fringe over the brow, a shade under it, and the eyes)
    const c = mid + s * W * 0.25, w = h * 2.35, slide = s * -6 * u; g.drawImage(drawn, EXPRESSIONS.fierce * FACE + 20, who.look * FACE + 84, 216, 92, c - w / 2 + slide, y + h * 0.1, w, w * 92 / 216);
    g.fillStyle = L.hair; for (let i = -1; i < 7; i++) { const x = c + slide + (i - 2.5) * h * 0.52; g.beginPath(); g.moveTo(x - h * 0.3, y - 2); g.lineTo(x + h * 0.32, y - 2); g.lineTo(x + h * (0.05 + 0.1 * Math.sin(i * 2.1)), y + h * (0.2 + 0.1 * Math.sin(i * 3.7 + who.look))); g.closePath(); g.fill(); }
    g.restore(); strip(); g.lineWidth = 4; g.strokeStyle = ink; g.stroke(); g.restore();
  }
}
/**
 * The mechanism: the way the ball will take, a mark on the goal, and the bar of power at the right, with its red at the top. `a`: how much of it shows.
 */
function drawAim(g, mark, power, { yellow, ink }, a = 1) {
  const { W, H } = scene.size(), shot = shotOf(mark, power), out = Math.abs(mark.x) > F.GOAL.half || mark.z > F.GOAL.high, red = power > POWER.red, css = getComputedStyle(document.documentElement), colour = n => css.getPropertyValue(n).trim();
  // Where the ball sets off to, dot by dot, and no more: the rest is his to get right
  const q = F.kick(shot), way = []; for (let i = 1; i <= 6; i++) { const t = q.T * i / 16, z = q.low ? F.BALL : Math.max(F.BALL, F.BALL + q.v[2] * t - 4.9 * t * t); way.push([q.v[0] * t, -F.GOAL.spot + q.v[1] * t, z]); }
  g.globalAlpha = a * 0.85; g.fillStyle = out || red ? colour('--danger-soft') : yellow; for (const [i, w] of way.entries()) { const p = scene.see(w); g.globalAlpha = a * 0.9 * (1 - i / 7); g.beginPath(); g.arc(p.x, p.y, Math.max(1.6, 46 / p.near), 0, 7); g.fill(); }
  // The mark
  const m = scene.see([mark.x, 0, mark.z]), r = 13; g.globalAlpha = a; g.lineWidth = 3; g.strokeStyle = out ? colour('--danger-soft') : ink; g.beginPath(); g.arc(m.x, m.y, r, 0, 7); g.stroke();
  g.beginPath(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(m.x + x * (r - 5), m.y + y * (r - 5)); g.lineTo(m.x + x * (r + 6), m.y + y * (r + 6)); } g.stroke();
  // The bar
  const h = Math.min(210, H * 0.27), w = 20, x = W - 18 - w, y = H * 0.52, fill = h * power, round = (X, Y, w_, h_, r_) => { g.beginPath(); g.roundRect ? g.roundRect(X, Y, w_, h_, r_) : g.rect(X, Y, w_, h_); };
  g.fillStyle = `rgb(${colour('--bg1-rgb')} / 0.78)`; round(x - 5, y - 5, w + 10, h + 10, 15); g.fill();
  g.save(); round(x, y, w, h, 10); g.clip(); const lin = g.createLinearGradient(0, y + h, 0, y); lin.addColorStop(0, colour('--lime')); lin.addColorStop(0.55, yellow); lin.addColorStop(POWER.red - 0.01, colour('--orange')); lin.addColorStop(POWER.red, colour('--red')); lin.addColorStop(1, colour('--red'));
  g.fillStyle = lin; g.globalAlpha = a * 0.22; g.fillRect(x, y, w, h); g.globalAlpha = a; g.fillRect(x, y + h - fill, w, fill); g.restore();
  g.fillStyle = ink; g.fillRect(x - 3, y + h * (1 - POWER.red) - 1, w + 6, 2); g.fillRect(x - 6, y + h - fill - 2, w + 12, 4);
  g.globalAlpha = 1;
}

/** The ring's colour says how near the best instant is: red from afar, orange, yellow, and green only while it is «¡Justo!»; past it, red again. */
const rgb = c => { const m = c.match(/^#(..)(..)(..)$/); return m ? m.slice(1).map(h => parseInt(h, 16)) : [255, 255, 255]; };
function ringColour(t, colour) {
  const off = Math.abs(t - BEAT.at), stops = [[BEAT.perfect, '--lime'], [BEAT.good + 0.03, '--yellow'], [0.34, '--orange'], [0.62, '--danger-soft']]; if (off <= BEAT.perfect) return colour('--lime');
  const i = stops.findIndex(([d]) => d >= off); if (i < 0) return colour('--danger-soft');
  const [a, from] = stops[i - 1], [b, to] = stops[i], k = (off - a) / (b - a), u = rgb(colour(from)), v = rgb(colour(to)); return `rgb(${u.map((x, n) => Math.round(x + (v[n] - x) * k)).join(' ')})`;
}
/**
 * The second beat: a ring that closes on the ball as he runs up, greener the nearer the instant; the finger's own mark stays where it fell, in the colour of how near it was. And, before it opens, the two sides to swipe to.
 */
function drawBeat(g, { yellow, ink }) {
  const css = getComputedStyle(document.documentElement), colour = n => css.getPropertyValue(n).trim(), p = scene.see([0, -F.GOAL.spot, F.BALL]), r0 = Math.max(15, Math.abs(scene.see([F.BALL, -F.GOAL.spot, F.BALL]).x - p.x) * 1.55), t = K.t, tint = { perfect: colour('--lime'), good: yellow, early: colour('--danger-soft'), late: colour('--danger-soft') };
  const m = scene.see([K.plan.x, 0, K.plan.z]), gone = Math.max(0, Math.min(1, (0.1 - t) / 0.2));
  g.globalAlpha = 0.55 * gone; g.lineWidth = 2; g.strokeStyle = ink; g.beginPath(); g.arc(m.x, m.y, 8, 0, 7); g.stroke();
  if (!K.struck) {
    const k = Math.max(0, Math.min(1, (t - BEAT.opens) / (BEAT.ring - BEAT.opens))), near = Math.abs(t - BEAT.at) < BEAT.perfect, ring = ringColour(t, colour);
    g.globalAlpha = 0.9; g.lineWidth = 3; g.strokeStyle = t > BEAT.opens ? ring : ink; g.beginPath(); g.arc(p.x, p.y, r0, 0, 7); g.stroke();
    if (t > BEAT.opens && K.hit === null) { g.globalAlpha = 0.55 + 0.45 * k; g.lineWidth = near ? 8 : 4 + 2 * k; g.strokeStyle = ring; g.beginPath(); g.arc(p.x, p.y, r0 + 78 * (1 - k), 0, 7); g.stroke(); if (near) { g.globalAlpha = 0.28; g.fillStyle = ring; g.fill(); } }
    if (!memory().beat && t > -0.45 && K.hit === null) { g.globalAlpha = 1; g.font = '44px system-ui'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('👆', p.x + 4, p.y + 10 + 12 * (1 - k)); }
  }
  if (K.beat && (K.hit !== null || K.struck)) { const age = Math.max(0, t - (K.hit ?? 0)); g.globalAlpha = Math.max(0, 1 - age / 0.4); g.lineWidth = 6; g.strokeStyle = tint[K.beat.grade]; g.beginPath(); g.arc(p.x, p.y, r0 + (K.beat.grade === 'perfect' ? 90 * age : 26 * age), 0, 7); g.stroke(); }
  g.globalAlpha = 1;
}

/* ---------------- The loop ---------------- */
let last = 0, seen = true;
function tick(ms) {
  requestAnimationFrame(tick);
  const real = ms - last; last = ms;
  if (!scene || !K || document.hidden || (K.demo && (!seen || !$('#screen-intro').classList.contains('active'))) || (!K.demo && !$('#screen-play').classList.contains('active'))) return;
  const dt = Math.min(0.05, Math.max(0, real / 1000));
  if (!paused) advance(dt);
  const S = picture(); S.real = real;
  scene.frame(S, paused ? 0 : dt);
  if (!K.demo) overlay();
}
/** The cover's stage (C-22): penalties that kick and save themselves, silent, never tapped; under reduced motion, one still picture. */
let demoed = 0;
function demoKick() {
  if (!scene) return;
  const n = demoed++, r = E.dice(41, n), side = n % 2 ? -1 : 1, shots = [{ x: 2.6 * side, z: 1.95, v: 23, c: -0.5 * side }, { x: 2.2 * side, z: 0.5, v: 19, c: 0 }, { x: 1.9 * side, z: 1.2, v: 20, c: 0.5 * side }], i = n % 3;
  const shot = shots[i], guard = F.keeper({ speed: 9 });
  K = { demo: true, role: 'keep', stop: 0, tape: [], show: null, which: n % 3, heat: 0, phase: 'wait', t: -RUN - 0.3, wait: 0.5, since: 0, held: 0, now: n * 3, hype: 0.15, guard, shot, play: F.kick(shot, { guard }), r, kits: { kicker: KITS[n % 2].kicker, guard: KITS[1 - n % 2].guard }, cpu: null };
  // Two it scores and one he saves
  K.cpu = { guess: true, late: 0.03, side: i === 0 ? Math.sign(shot.x) : i === 1 ? Math.sign(shot.x) : -Math.sign(shot.x), high: i === 1 ? 0.05 : 0.4 };
}

/* ---------------- Result (C-19, C-22) ---------------- */
const changeMode = () => el('button', { class: 'btn btn--ghost', id: 'btn-mode', onClick: () => { SFX.tap(); toIntro(); } }, T.changeMode);
function finish() {
  clearTimers(); $('#verdict').hidden = true; hint(''); sound.quiet(); save();
  const x = E.goals(M, 0), y = E.goals(M, 1);
  if (M.mode === 'cpu') soloResult(x, y); else duelResult(x, y);
}
const strip = () => { const row = t => el('span', { class: 'ty-dots' }, ...M.kicks.filter((_, i) => i % 2 === t).slice(-5).map(v => el('i', { class: E.isGoal(v) ? 'in' : 'out' }, E.isGoal(v) ? '⚽' : '✕'))); return el('div', { class: 'ty-strip', 'aria-hidden': 'true' }, row(0), row(1)); };
function soloResult(x, y) {
  const first = M.kicks.slice(0, 2 * E.ROUNDS), goals = first.filter((v, i) => i % 2 === 0 && E.isGoal(v)).length, saves = first.filter((v, i) => i % 2 === 1 && v === 'save').length, great = first.filter((v, i) => i % 2 === 0 && v === 'great').length;
  const won = M.winner === 0, total = M.points, was = memory().best, newBest = total > (was || 0), facts = { g: goals, s: saves, t: great };
  if (newBest) remember({ best: total });
  trackFinish({ ganador: won ? 'jugador' : 'cpu', detalle: `${total} ${x}-${y}` });
  const mode = changeMode(), table = bloqueTabla({ tabla: GAME_ID, titulo: (C.rk?.titleOf || '{game}').replace('{game}', T.title), entrar: false, alTocar: () => SFX.tap() });
  $('#screen-result').replaceChildren(...[
    el('div', { class: 'result-hero' }, el('span', { class: 'trophy' }, won ? '🏆' : '⚽'), el('div', { class: 'display display--md', id: 'result-title' }, fmt(won ? T.won : T.lost, { x, y })),
      el('div', { class: 'score-big', id: 'result-score' }, String(total), el('small', {}, '/100')),
      el('p', { class: 'muted ty-facts', id: 'result-how', role: 'img', 'aria-label': fmt(T.summaryAlt, facts) }, fmt(great ? T.summaryGreat : T.summary, facts)),
      !leerYo() && newBest && was ? el('p', { class: 'lead', id: 'new-best', style: 'margin:0' }, T.newBest) : null),
    avisoPartida({ juego: GAME_ID, s: total, ms: Math.round(spent * 1000), alAnotar: () => table.recargar(), alTocar: () => SFX.tap() }),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); start('cpu'); } }, T.again),
      botonResultadoSolo({ bajada: taglineLine(manifest.tagline, lang), C, emoji: manifest.emoji, juego: T.title, puntaje: `${total}/100`, tiempo: '', tarjeta: card(), url: URL_GAME, alTocar: () => SFX.tap() })),
    mode, salidasFin('lab', { lang, raiz: '../../' }), table,
  ].filter(Boolean));
  if (won) { confetti(); SFX.win(); }
  showScreen('screen-result'); compactResult({ screen: $('#screen-result'), mode });
}
/** The shootout in two lines of emoji, for whoever receives it. */
const card = () => ['⚽', '🧤'].map((e, t) => `${e} ${M.kicks.slice(0, 2 * E.ROUNDS).filter((_, i) => i % 2 === t).map(v => (E.isGoal(v) ? (t ? '🔴' : '🟢') : t ? (v === 'save' ? '🟢' : '⚪') : '🔴')).join('')}`).join('\n');
function duelResult(x, y) {
  const name = M.names[M.winner], hi = Math.max(x, y), lo = Math.min(x, y), title = fmt(T.winner, { name }), line = fmt(T.score, { x: hi, y: lo }), mode = changeMode(), names = M.names;
  trackFinish({ ganador: name, detalle: `${x}-${y}` });
  $('#screen-result').replaceChildren(
    el('div', { class: 'result-hero' }, el('span', { class: 'trophy' }, '🏆'), el('div', { class: 'display display--md', id: 'result-title' }, title), el('p', { class: 'lead', id: 'result-how', style: 'margin:0' }, line)),
    el('div', { class: 'stack', id: 'result-actions' },
      el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); start('local', names); } }, C.rematch || T.again),
      botonCompartir({ rotulo: T.shareRotulo, id: 'btn-share', alTocar: () => SFX.tap(), avisos: { copied: C.shareCopied, downloaded: C.shareDownloaded },
        armar: async () => ({ titulo: T.title, url: URL_GAME, texto: result({ head: { emoji: manifest.emoji, title: T.title, context: T.shareContext }, tagline: taglineLine(manifest.tagline, lang), lines: ['🏆 ' + title, '⚽ ' + line] }) }) })),
    mode, salidasFin('lab', { lang, raiz: '../../' }));
  const kept = finDePartida({ juego: GAME_ID, modo: 'local', ganadores: [String(M.winner)], nombres: { 0: names[0], 1: names[1] }, alTocar: () => SFX.tap() });
  if (kept) $('#result-actions').before(kept);
  confetti(); SFX.win();
  showScreen('screen-result'); compactResult({ screen: $('#screen-result'), mode });
}

/* ---------------- Start ---------------- */
/** The cover first, whole and answering to the finger: building the stadium takes the phone's whole attention for a moment (seconds, on a slow one). */
async function coverDone() {
  for (let i = 0; i < 30 && !$('#screen-intro footer, #screen-intro .site-footer'); i++) await new Promise(ok => setTimeout(ok, 50));
  await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30)));
}
/**
 * Builds the stadium: up to three times, since a phone that has just lost its graphics gives them back a moment later (each
 * time on a new canvas: a lost one stays lost). Returns why it could not, in the driver's words.
 */
async function raise() {
  const asked = new URLSearchParams(location.search).get('quality'); let why = '';
  for (const wait of [0, 700, 2000]) {
    if (wait) { await new Promise(ok => setTimeout(ok, wait)); const old = $('#pitch'), fresh = old.cloneNode(); old.replaceWith(fresh); }
    try { const players = await loadPlayers(); scene = createScene($('#pitch'), { quiet: QUIET, players, level: asked === null ? null : +asked }); if (scene) return ''; why = 'no WebGL 2'; } catch (e) { scene = null; why = e.message || String(e); }
  }
  return why;
}
/** What failed, for whoever tries the lab's games to send us, and for the site's own watch (vigia.js, the panel's Salud). */
function told(why) {
  let name = ''; try { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); name = g ? g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) : ''; } catch (_) { /* no graphics at all */ }
  $('#why-3d')?.remove();
  $('#modes').after(el('details', { class: 'panel', id: 'why-3d' }, el('summary', {}, T.why3d), el('p', { class: 'muted ty-why' }, `${why} · ${name || 'no renderer'}`)));
  setTimeout(() => { throw new Error(`twelve-yards 3D · ${why.slice(0, 160)} · ${name.slice(0, 60)}`); });
}
function noStadium(why) {
  $('#building')?.remove();
  $('#demo').hidden = true;
  $('#modes').replaceChildren(el('p', { class: 'notice notice--bad', id: 'no-3d' }, T.no3d), el('button', { class: 'btn btn--yellow', id: 'btn-retry', onClick: () => { SFX.tap(); location.reload(); } }, T.retry));
  told(why); $('#why-3d').open = true;
}
async function init() {
  loadPlayers().catch(() => {}); // (on their way while the cover shows; a failure is told when the stadium asks for them)
  document.documentElement.lang = lang; document.title = T.docTitle;
  applyStatic(T);
  $('#lang-slot').append(coverLangToggle()); $('#sound-slot').append(soundToggle()); initSound();
  $('#how').replaceChildren(...L.como.map(step => el('li', {}, step)));
  renderModes(); renderResumeSlot();
  $('#rk-slot').append(bloqueTabla({ tabla: GAME_ID, titulo: (C.rk?.titleOf || '{game}').replace('{game}', T.title), alTocar: () => SFX.tap() }), bloqueVictorias({ juego: GAME_ID, nombre: T.title, alTocar: () => SFX.tap() }));
  // The steps and the sign-in become the row «📖 Instrucciones · 👤 Entrar» and their dialogs (C-22)
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  $('#btn-start').addEventListener('click', () => { SFX.tap(); startLocal(); });
  // The boards are painted with the site's own letters: they must be here first
  await Promise.race([document.fonts?.load('40px Bangers'), new Promise(ok => setTimeout(ok, 1200))]).catch(() => {});
  await coverDone();
  const why = await raise();
  if (!scene) { noStadium(why); return; }
  if (scene.notes.length) told(scene.notes.join(' · '));
  scene.told = notes => told(notes.join(' · '));
  bindInput();
  // While the question «¿Salir de la partida?» is open, nobody kicks (D-628)
  backGuard().restartWith(() => start(M.mode, M.names));
  backGuard().askWith(async q => { const was = paused; paused = true; try { return await askLeave(q); } finally { paused = was; } });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe($('#demo'));
  $('#building')?.remove();
  if (pending) pending(); else { demoKick(); if (QUIET) { K.phase = 'still'; K.t = -0.02; } }
  pending = null; standing();
  requestAnimationFrame(ms => { last = ms; tick(ms); });
}

// The hook for the end-to-end tests (C-14): the match, the kick in play, and time that runs as fast as asked
window.__twelveYards = {
  ready,
  match: () => M, kick: () => K, scene: () => scene, start, shoot: (s, exact = true) => { K.held = POWER.fill * 0.7; K.power = 0.7; shoot(s, exact); }, tapped, metre, aiming, goOn,
  dive: to => { K.want = to; return F.dive(K.guard, to); }, shuffle: x => { K.from = { x: 0, y: 0 }; K.x1 = 0; K.to = { x: -x / F.SHUFFLE.most * Math.min(scene.size().W, 460) * 0.24, y: 0 }; },
  run: (s = 1, until = () => false) => { for (let i = 0; i < s * 60 && K && !until(K); i++) advance(1 / 60); },
  picture, pause: v => { paused = v; }, next: () => { clearTimers(); $('#verdict').hidden = true; if (E.isOver(M)) finish(); else nextKick(); },
  /** Goes straight to a result: each kick's end, the player's first. */
  result: (kicks, mode = 'cpu', names = ['Ana', 'Beto']) => { start(mode, mode === 'cpu' ? ['', ''] : names, 7); clearTimers(); for (const v of kicks) M = E.settle(M, v); spent = 95; finish(); },
};
init();
