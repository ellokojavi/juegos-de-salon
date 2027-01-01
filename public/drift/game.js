/**
 * Drift (Derrape): the page (C-2), the only file of the game that touches the DOM besides the scene.
 * Screens: cover → the stage → the result. In the lab (D-395): docs/rally/v2/ is its plan, and
 * docs/games/drift.md what is built.
 *
 * The loop: real elapsed time goes into an accumulator, clamped per frame; the engine runs whole fixed
 * steps (engine.js `run`); the scene draws once with what is left, to interpolate. The clock the
 * player reads is the engine's `g.t`, counted in steps, so a slow phone plays in slow motion and never
 * gets a different time.
 *
 * Memory (C-6): the run is saved when it starts and at every line. The page hidden mid-run pauses it
 * («En pausa · Toca para seguir»). A reload offers to continue: the car comes back stopped where it
 * was saved, with the clock as it was. A run saved by an older engine is not offered.
 */
import { pageTitle } from '../assets/js/page-titles.js';
import { reveal } from '../assets/js/reveal.js';
import { emojiAxle } from '../assets/js/emoji-axle.js';
import { $, $$, el, vibrate, confetti } from '../assets/js/ui.js';
import { getLang, coverLangToggle, applyStatic, COMMON } from '../assets/js/i18n.js';
import { SFX, soundToggle, initSound } from '../assets/js/sound.js';
import { createSessionStore } from '../assets/js/session.js';
import { trackStart, trackVisit, trackFinish } from '../assets/js/transport/stats.js';
import { salidasFin } from '../assets/js/fin.js';
import { coverWithDialogs } from '../assets/js/cover-dialogs.js';
import { finDePartida, bloqueJugador, botonGuardar } from '../assets/js/ranking.js';
import { flag } from '../assets/js/flags.js';
import { botonCompartir, taglineLine } from '../assets/js/compartir.js';
import { result } from '../assets/js/share-templates.js';
import { cuentaRegresiva, cancelCountdown } from '../assets/js/cuenta-regresiva.js';
import { labAccess } from '../assets/js/lab-access.js';
import { fanGroups } from './crowd-mix.js';
import { backGuard, askLeave } from '../assets/js/back-guard.js';
import { GAME_ID, LOCALES } from './rules.js';
import { TRACKS, STAGES, SPECIAL_IDS, VENUE_IDS, DEFAULT_TRACK, courseFor, weekOf, daysToNextCourse, msToNextCourse, courseName, randomCourse } from './tracks.js';
import { rng } from '../assets/js/rng.js';
import * as E from './engine.js';
import { escena } from './scene.js';
import { escena3d } from './scene3d.js';
import { scenery, settingOf, people, SETTINGS } from './scenery.js';
import { controls } from './input.js';
import { howDemo } from './how-demo.js';
import * as O from './orient.js';
import { minimap, outline } from './minimap.js';
import { raceAudio } from './audio.js';
import { COLOURS, NUMBER, firstCar, current as livery, choose as chooseLivery, flagOf, ghostColour, ghostPattern } from './livery.js';
import { carSprite } from './car2d.js';
import { PATTERNS, usable, owned, own, ACE_PRIZE } from './patterns.js';
import { wins, prizesFor, beatAce } from './champions.js';
import { garage } from './garage.js';
import { scoreOf, sectors, squares, globalEntry, rankedEntry } from './result.js';
import { park, parked } from './finale.js';
import { pacerGhost, medalsOf } from './pacer.js';
import { paceNotes, notesAhead, arrowPath, bandOf } from './notes.js';
import { recorder, load as loadGhost, keep as keepGhost, better, poseAt, gapAt, hastened, raceProgress, ghostName, SAMPLE_MS } from './ghost.js';
import { order as standOrder } from './standings.js';
import { storm } from './storm.js';
import { loadTuning, openTuning, isTuned, save as saveView, carChanges, resetCar } from './tuning.js';
import { ladder, floorOf, realistic, choose as chooseRivals, thisWeek, rivalsWords, ABOVE, everKey } from './rivals.js';
import { above, mine as boardMine, ghostOf, submit as boardSubmit, carOf, rowsOf } from './board.js';
import { SEASON, seasonAt, boardKeyOf, best as bestRows, standings, pointsOf, levelOf, LEVELS, aceOf, OLD_ACE } from './season.js';
import { carIcon } from './board-car.js';
import { standIns, standRows, boardRows, standPick } from './cover-board.js';
import { jugador, leerYo } from '../assets/js/jugador.js';
import { bandera } from '../assets/js/records.js';
// Its game.json as a module (node tools/generators/manifests.mjs): the facts are read from there
import manifest from '../assets/js/manifests/drift.js';
// Launched by a flag (D-517's way, lab: #seccion-drift): until flags/drift is on for this visitor (🚀 everyone,
// or 🧪 with a lab key) the page sends them to the home page. If Firebase cannot answer, it stays
// (inside La Copa or Uno al día, `?cup`, it always opens: they chose it for everyone alike)
// (`?cup=<seed>`, the day's seed from cup/games/drift/engine.js: the course drawn from every course with it)
const CUP = (c => (/^\d{1,10}$/.test(c || '') ? randomCourse(rng(Number(c))) : null))(new URLSearchParams(location.search).get('cup'));
if (!CUP) flag('drift').then(on => { if (!on) location.replace(new URL('../', import.meta.url).href); }).catch(() => {});


// Counts the visit on load, even if nobody plays (D-208)
trackVisit();

const store = createSessionStore(GAME_ID);
const lang = getLang();
const L = LOCALES[lang] || LOCALES.es;
const T = L.ui;
const C = COMMON[lang] || COMMON.es;
const GAP = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' });
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
const TEST = new URLSearchParams(location.search).has('test');
const view = loadTuning();
// The race's guests (flyby.js) on cue for a test or a look: ?guest=bird or ?guest=frog shows that one 2 s in
{ const q = new URLSearchParams(location.search).get('guest'); if (q === 'bird' || q === 'frog') view.guest = q; }
/** The circuit a run plays: the test stage with `?test`, else the lab panel's pick, by default this week's. */
// (no choice on the cover: the week's course, a circuit or a special stage, the owner, 2026-12-02)
/** The championship (lab `drift-championship`, season.js): whether it is on, its tab, what was read, whose progress, an earlier course picked to race for its record. */
const CH = { on: false, tab: 'semana', data: null, pick: null, known: new Map() };
const stage = () => TRACKS[CUP || (TEST ? 'test' : CH.pick && TRACKS[CH.pick] ? CH.pick : STAGES.includes(view.stage) || SPECIAL_IDS.includes(view.stage) || VENUE_IDS.includes(view.stage) ? view.stage : courseFor(Date.now()))];
/** Whether the stage a run would play is a road from A to B (its texts say «etapa», not «circuito»). */
const isSpecial = () => !TEST && !stage()?.loop;

/** The run on screen: the engine's state and the loop's own. */
const S = { g: null, track: null, acc: 0, last: 0, live: false, paused: false, auto: false, frameMs: 0, raf: 0, tuned: false };
let sc = null, input = null;
/** The race's own sound (audio.js): the engine, the tyres, the crowds; woken at the first touch. */
const A = raceAudio();
// The recorded crowds (crowd-mix.js), in the lab (`drift-crowd`): on unless the 🔧 panel picked the old noise
let crowdLab = false;
// The handfuls' own recordings, a few voices, in the lab (`drift-handfuls`)
let handfuls = false;
const crowdOn = () => crowdLab && view.crowd !== 'old';
Promise.all([flag('drift-crowd'), flag('drift-handfuls')]).then(([on, few]) => { crowdLab = on; handfuls = few; A.recorded(crowdOn(), handfuls); }).catch(() => {});
// The recorded boxer engine, tried in the lab (lab: #seccion-drift-boxer): boxer.js
flag('drift-boxer').then(on => A.boxer(on)).catch(() => {});
// The realistic light, tried in the lab (lab: #seccion-drift-realism): realism.js, fetched only with its flag, and
// its quality, kept while the page is open. ?realism=0, 1 or 2 holds one level, for a test or a look, and shows the frames a second (`?realism` alone shows them and holds none)
// With it, the pits' people and the marshal on the crowd's bodies, tried in the lab (lab: #seccion-drift-pit-crew): pit-people.js, fetched only with both flags
let realism = null, pits = null, pace = null, paceShown = false, paceTick = 0;
flag('drift-realism').then(on => on && Promise.all([import('../assets/js/stage3d/realism.js'), flag('drift-pit-crew').then(yes => (yes ? import('./pit-people.js') : null)).catch(() => null)])).then(got => {
  const m = got && got[0];
  const q = new URLSearchParams(location.search).get('realism');
  if (m) {
    pace = /^[0-2]$/.test(q) ? m.pacer(+q, { fixed: true }) : m.pacer();
    realism = m; pits = got[1]; paceShown = q != null;
    // (come late, on a slow connection or in the cup, where the race opens at once: a race whose clock has not started takes it, one under way keeps its light to the end)
    if (S.g && !S.g.t && sc?.kind === '3d') { sc = sceneFor(view.scene); sc.resize(); }
  }
}).catch(() => {});
// The drift's charge: the storm gauge (storm.js; the owner, 2026-12-07, for all the same day): big tubes of
// current and a bolt on the car at each turbo, in place of the three pills it had until then; its length is the 🔧 panel's
let gauge = null;
const stillMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** The ghost: this run's recorder (none for a resumed run, which lost its start) and the record it races. */
const G = { rec: recorder(), ghost: null, ghosts: [], own: null, recording: false, newRecord: false, board: null, pending: null };
/**
 * The pace driver's ghost (pacer.js): until a circuit has a record on this phone, the run races the
 * intermediate driver's race of it (the owner, 2026-11-27). Driven once per circuit.
 */
const pacers = new Map();
function pacerFor(track, level = 'intermediate') {
  const key = `${track.id}:${level}`;
  if (!pacers.has(key)) pacers.set(key, pacerGhost(track, { level }));
  return pacers.get(key);
}
/** The medals of a circuit (option B): from the simulated expert's race. */
const medalsFor = track => medalsOf(pacerFor(track, 'expert'), track.id);
/** The medals' icons, bronze to the ace, over their ghosts and on the cover's line. */
const MEDAL_ICONS = ['🥉', '🥈', '🥇', '🏆'];

/**
 * The rivals (the cover's second choice; rivals.js, board.js): the three times just above the player's
 * on the circuit's board, filled with virtual drivers where there are fewer. Worked out on the cover for
 * the stage it shows (the virtual drivers race it once, between frames), and again after each run, which
 * may have moved the player up. A run starts with the ones found by then; none found, it races the record.
 */
const RV = { id: '', data: null, busy: null };
const ladders = new Map(), built = new Map();
const yieldFrame = () => new Promise(r => setTimeout(r, 0));
const builtOf = def => { if (!built.has(def.id)) built.set(def.id, E.buildTrack(def)); return built.get(def.id); };
function ladderFor(track) {
  if (!ladders.has(track.id)) ladders.set(track.id, ladder(track, yieldFrame).catch(e => { ladders.delete(track.id); throw e; }));
  return ladders.get(track.id);
}
async function findRivals(track) {
  const virtual = await ladderFor(track), floor = floorOf(virtual, aceOf(medalsFor(track))), label = `🤖\u00a0${T.virtual}`;
  const J = await jugador().catch(() => null), jid = J?.yo()?.jid || null;
  // (the week's board holds the week's runs: a record on this phone from another week does not go up)
  const kept = loadGhost(track.id, track.length), own = thisWeek(kept) ? kept : null;
  let online = J && jid ? await boardMine(J, track).catch(() => null) : null;
  // A record on this phone better than the board's (made before the profile, or offline): it goes up
  // now, to the board of all time and, driven this week, to the week's
  if (J && jid && kept && realistic(kept, track, floor)) {
    if ((await boardSubmit(J, track, kept, { week: !!own }).catch(() => null))?.week) online = own.time;
  }
  const t = [own?.time, online].filter(Number.isFinite);
  const me = { jid, t: t.length ? Math.min(...t) : null };
  let rows = [], rank = null;
  if (J) ({ rows, rank } = await above(J, track, me.t).catch(() => ({ rows: [], rank: null })));
  // (a time no person could drive is not on the board for anyone: not a rival, not a place above)
  rows = rows.filter(r => r.t >= floor && r.jid !== jid);
  // The ranking's stand-ins are rivals too, by the names the ranking shows (the owner, 2026-12-01: «pon
  // los nombres de los rivales … los 3 que vienen arriba tuyo en el ranking»); each races its virtual driver
  const stand = J ? standRows({ real: rows, virtual: standVirtual(virtual), names: await namesFor(J, track), me: { jid, n: J.yo()?.n } })
    .map((r, i) => ({ ...r, jid: `stand:${i}` })) : [];
  const standOf = new Map(stand.map(r => [r.jid, r]));
  rows = [...rows, ...stand];
  if (rank !== null) rank = rows.length + 1;
  // The real ones' runs, each checked; one that could not have been driven is dropped and the next taken
  // (each run read once: a retry downloaded again the ones it already had, the review of 2026-12-07)
  const read = new Map();
  const runOf = p => { if (!read.has(p.jid)) read.set(p.jid, ghostOf(J, track, p.jid, p.t).catch(() => null)); return read.get(p.jid); };
  for (let tries = 0; tries < 4; tries++) {
    // (the leader, nobody above on the board: the medals faster than the player, or three near the ace: `leader` in
    // rivals.js; only with the board read, signed in: without it nobody is known to be above)
    const m = medalsFor(track), medals = [m.bronze, m.silver, m.gold, aceOf(m)].map((t, level) => ({ level, t }));
    const picks = chooseRivals({ rows, me, virtual, medals: J ? medals : null, n: ABOVE, easy: false });
    const real = p => p.kind === 'real' && !standOf.has(p.jid);
    const runs = await Promise.all(picks.map(p => real(p) ? runOf(p) : standOf.get(p.jid)?.ghost || null));
    const bad = picks.find((p, i) => real(p) && !(realistic(runs[i], track, floor) && runs[i].time === p.t));
    if (bad) { rows = rows.filter(r => r.jid !== bad.jid); continue; }
    const rivals = picks.map((p, i) => {
      // (a virtual driver races as a plain ghost, nothing over it: the owner, 2026-12-01, «no agregues un
      // icono de computador ni un nombre de computador arriba … una especie de usuario fantasma»)
      if (p.kind === 'virtual') { const gh = virtual.find(v => v.q === p.q).ghost; return { ...p, name: label, ghost: p.beyond ? hastened(gh, p.t) : gh }; }
      // (a medal's ghost under its medal's name, «🥇 Oro», at the medal's time)
      if (p.kind === 'medal') { const name = `${MEDAL_ICONS[p.level]}\u00a0${T.ch.levels[p.level]}`; return { ...p, name, ghost: { ...hastened(virtual.find(v => v.q === p.q).ghost, p.t), sim: undefined, name } }; }
      const name = [bandera(p.co), p.n].filter(Boolean).join('\u00a0');
      // (a stand-in races under its ranking name, as a player would: not a plain `sim` ghost)
      return { ...p, ...(standOf.has(p.jid) ? { kind: 'stand' } : {}), name, ghost: { ...runs[i], sim: undefined, name, co: runs[i].co || p.co || '' } };
    });
    return { rivals, rank: online !== null ? rank : null, profile: !!jid, me: J?.yo()?.n || '', best: me.t };
  }
  return { rivals: [], rank: null, profile: !!jid, me: J?.yo()?.n || '', best: me.t };
}
/* ---------------- The circuit's ranking on the cover (cover-board.js) ---------------- */
const BD = { id: '', data: null, names: new Map(), tab: 'siempre', cars: false };
// Each time's car beside it (lab `drift-board-cars`, board-car.js)
flag('drift-board-cars').then(on => { BD.cars = on; if (on && BD.data) paintBoard(); }).catch(() => {});
/** The stand-ins' virtual drivers: the ladder's fastest, one an eighth behind and one a third behind (cover-board.js `standPick`). */
const standVirtual = standPick;
/** The borrowed names of a circuit's stand-ins, read once. */
async function namesFor(J, track) {
  if (!BD.names.has(track.id)) BD.names.set(track.id, await standIns(J, track.id).catch(() => []));
  return BD.names.get(track.id);
}
/** The board's first three (real times, and for now the stand-ins), and the player's row under them. */
async function findBoard(track) {
  const virtual = await ladderFor(track), floor = floorOf(virtual, aceOf(medalsFor(track)));
  const J = await jugador().catch(() => null), jid = J?.yo()?.jid || null;
  const kept = loadGhost(track.id, track.length), own = thisWeek(kept) ? kept : null;
  const rowsOf = ever => above(J, track, null, { ever }).then(v => v.rows.filter(r => r.t >= floor)).catch(() => []);
  const [real, all, online, onlineEver] = J ? await Promise.all([
    rowsOf(false), rowsOf(true),
    jid ? boardMine(J, track).catch(() => null) : null, jid ? boardMine(J, track, { ever: true }).catch(() => null) : null,
  ]) : [[], [], null, null];
  // Of all time: that board's times and the week's (a time driven before both were kept is only on the
  // week's), each player's best
  const best = new Map();
  for (const r of [...all, ...real]) if (!best.has(r.jid) || r.t < best.get(r.jid).t) best.set(r.jid, r);
  const ever = [...best.values()].sort((a, b) => a.t - b.t);
  if (J) await namesFor(J, track);
  const t = [own?.time, online].filter(Number.isFinite);
  // (the player's own car: the one their record was driven in, else the one they have now)
  const me = { jid, t: t.length ? Math.min(...t) : null, n: J?.yo()?.n, co: J?.yo()?.co, ...carOf(kept?.colour ? kept : livery()) };
  const tEver = [kept?.time, online, onlineEver].filter(Number.isFinite);
  const meEver = { ...me, t: tEver.length ? Math.min(...tEver) : null };
  const names = BD.names.get(track.id) || [];
  // «Amigos»: the player's friends' real times and the player's own, as every ranking's tab
  const friends = new Set(Object.keys(J?.amigos?.() || {}));
  return {
    siempre: boardRows({ real: ever, virtual: standVirtual(virtual), names, me: meEver }),
    semana: boardRows({ real, virtual: standVirtual(virtual), names, me }),
    amigos: { ...boardRows({ real: real.filter(r => friends.has(r.jid) || r.jid === jid), me }), friends: friends.size },
  };
}
function refreshBoard() {
  if (TEST) return;
  const def = stage();
  if (!def) return;
  if (BD.id !== def.id) { BD.id = def.id; BD.data = null; }
  const id = def.id;
  BD.busy = findBoard(builtOf(def)).catch(() => ({ siempre: { top: [], mine: null }, semana: { top: [], mine: null }, amigos: { top: [], mine: null } }))
    .then(d => { if (BD.id === id) { BD.data = d; paintBoard(); } return d; });
  if (CH.on) findSeason().then(d => { CH.data = d; paintBoard(); }).catch(() => {});
  paintBoard();
}
/**
 * The ranking panel, as every game's (ranking.js bloqueRanking, ranking.css): «Ranking de Derrape», the
 * tabs «Siempre» (this course's board of all time, first: the owner, 2026-12-02, «agreguémoslo como primer
 * tab. El ranking de la semana queda como segundo y el de amigos tercero»), «Semana» (this course's board
 * this week) and «Amigos» (the week's, among friends), ten rows of a medal or the place, the flag and the
 * name (a tap opens that player's sheet, under ranking-peek), the time in yellow and, in grey, how far
 * behind the first; the player's own row after «⋯» when it is not among them.
 */
function paintBoard() {
  const box = $('#board');
  box.hidden = TEST;
  if (TEST) return;
  if (CH.on) { paintSeason(box); peekNames(box); return; }
  const R = C.rk, all = BD.data, d = all?.[BD.tab];
  const lead = d?.top[0]?.t;
  const named = r => [bandera(r.co), r.n].filter(Boolean).join('\u00a0');
  const row = r => el('div', { class: 'rk-fila' + (r.yo ? ' yo' : ''), 'data-jid': r.jid || '', 'data-puesto': r.place },
    el('span', { class: 'rk-puesto' }, ['🥇', '🥈', '🥉'][r.place - 1] || `${r.place}`),
    el('span', { class: 'rk-nombre' }, el('span', { class: 'rk-n' }, r.yo && !r.n ? T.boardYou : named(r)), r.yo && r.n ? el('small', {}, `(${R.you})`) : null),
    // (the car its time was driven in; one kept before, in the colour its ghost races in: its name's)
    BD.cars ? el('span', { class: 'dr-car', 'aria-hidden': 'true' }, carIcon(r, named(r))) : null,
    el('span', { class: 'rk-puntos' }, E.clock(r.t)),
    el('small', { class: 'rk-tiempo' }, r.place === 1 ? '' : `+${GAP.format((r.t - lead) / 1000).replace(/^\+/, '')}`));
  const empty = BD.tab === 'amigos' ? R.emptyFriends : R.empty;
  const list = !d ? [el('p', { class: 'muted rk-centro' }, R.loading)]
    : !d.top.length ? [el('p', { class: 'muted rk-centro' }, empty)]
    : [...d.top.map(row), ...(d.mine ? [el('div', { class: 'rk-sep', 'aria-hidden': 'true' }, '⋯'), row(d.mine)] : [])];
  if (d && BD.tab === 'amigos' && d.top.length < 2 && d.top.length) list.push(el('p', { class: 'muted rk-centro' }, R.emptyFriends));
  const tabs = el('div', { class: 'rk-seg', role: 'tablist' }, ['siempre', 'semana', 'amigos'].map(p => el('button', {
    type: 'button', role: 'tab', 'data-p': p, class: p === BD.tab ? 'on' : '', 'aria-selected': String(p === BD.tab),
    onClick: () => { SFX.tap(); BD.tab = p; paintBoard(); },
  }, { siempre: R.always, semana: R.week, amigos: R.friends }[p])));
  box.dataset.pestana = BD.tab;
  box.classList.toggle('dr-board--cars', BD.cars);
  box.replaceChildren(el('p', { class: 'lead rk-titulo' }, fmt(R.titleOf, { game: T.title })), tabs, el('div', { class: 'rk-lista', 'aria-live': 'polite' }, ...list));
  fitBoard(box);
  peekNames(box);
}

/** A tap on a name opens that player's sheet, as in every ranking, the championship's too (player-peek.js; lab: #seccion-ranking-peek). */
function peekNames(box) {
  flag('ranking-peek').then(on => on && import('../assets/js/player-peek.js'))
    .then(m => m?.peekOnTap(box, { onTap: () => SFX.tap(), contextOf: () => null })).catch(() => {});
}

/**
 * The cars board's rows on one line while every name fits whole; else the gap under the time (`dr-board--stack`,
 * style.css), so no name is cut (the owner, 2026-12-09). Measured again when the board's width changes.
 */
function fitBoard(box) {
  if (!box.classList.contains('dr-board--cars')) { box.classList.remove('dr-board--stack'); return; }
  box.classList.remove('dr-board--stack');
  const cut = [...box.querySelectorAll('.rk-n')].some(n => n.scrollWidth > n.clientWidth + 1);
  box.classList.toggle('dr-board--stack', cut);
  if (!box._fit && globalThis.ResizeObserver) {
    let w = box.clientWidth;
    box._fit = new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; fitBoard(box); } });
    box._fit.observe(box);
    document.fonts?.ready.then(() => fitBoard(box)).catch(() => {});
  }
}

/* ---------------- The championship on the cover (season.js; lab `drift-championship`) ---------------- */
/**
 * The season's rounds with their rows: each round's weeks' boards as one (each player's best), and the
 * course's board of all time for its record. Read from the boards the game already keeps: nothing new is written.
 */
async function findSeason() {
  const J = await jugador().catch(() => null), S = seasonAt(Date.now());
  const read = key => (J ? rowsOf(J, key).catch(() => []) : []);
  const list = await Promise.all(S.rounds.map(async r => {
    const track = builtOf(TRACKS[r.course]);
    const [weeks, ever] = await Promise.all([Promise.all(r.weeks.map(w => read(boardKeyOf(track, w)))), read(everKey(track))]);
    return { ...r, track, rows: bestRows(weeks), ever: bestRows([ever, ...weeks]) };
  }));
  return { ...S, rounds: list, jid: J?.yo()?.jid || null };
}
/**
 * What the simulated drivers say of a course, once they have raced it (the ladder: a second or so a course,
 * so after the first paint): the ace's time (the last level) and the time no person could drive, under which
 * a row is not shown (as the cover's board). null until then.
 */
function known(track) {
  if (!CH.known.has(track.id)) {
    CH.known.set(track.id, null);
    ladderFor(track).then(v => { CH.known.set(track.id, { ace: Math.min(...v.map(x => x.ghost.time)), floor: floorOf(v, aceOf(medalsFor(track))) }); paintBoard(); }).catch(() => {});
  }
  return CH.known.get(track.id);
}
const chNamed = r => [bandera(r.co), r.n].filter(Boolean).join(' ');
const chMedal = place => ['🥇', '🥈', '🥉'][place - 1] || `${place}`;
const chSecs = ms => new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(ms) / 1000);
const chPts = n => (n === 1 ? T.ch.pt : fmt(T.ch.pts, { n }));
/** The ranking panel with the championship on: «Semana» (the round's times and the points each place gives), «Temporada» (the sum) and «Circuitos» (the player's season, then the next course, the week's and the earlier ones to race for their record, each with what the player did in it). */
function paintSeason(box) {
  const X = T.ch, d = CH.data, shapes = [];
  const tabs = el('div', { class: 'rk-seg dr-ch-tabs', role: 'tablist' }, [['semana', X.tabWeek], ['temporada', X.tabSeason], ['circuitos', X.tabCourses]].map(([k, label]) => el('button', {
    type: 'button', role: 'tab', 'data-p': k, class: k === CH.tab ? 'on' : '', 'aria-selected': String(k === CH.tab), onClick: () => { SFX.tap(); CH.tab = k; paintBoard(); },
  }, label)));
  box.dataset.pestana = CH.tab;
  box.classList.remove('dr-board--cars', 'dr-board--stack');
  box.classList.add('dr-board--season');
  const title = el('p', { class: 'lead rk-titulo' }, fmt(C.rk.titleOf, { game: T.title }));
  if (!d) { box.replaceChildren(title, tabs, el('p', { class: 'muted rk-centro' }, C.rk.loading)); return; }
  // Each round's rows without the times no person could drive, then the table
  const rounds = d.rounds.map(r => ({ ...r, rows: r.rows.filter(x => x.t >= (known(r.track)?.floor ?? 0)), ever: r.ever.filter(x => x.t >= (known(r.track)?.floor ?? 0)) }));
  const table = standings(rounds), live = rounds.at(-1), me = d.jid;
  const name = (x, mine) => el('span', { class: 'rk-nombre' }, el('span', { class: 'rk-n' }, chNamed(x)), mine ? el('small', {}, `(${C.rk.you})`) : null);
  const car = x => el('span', { class: 'dr-car', 'aria-hidden': 'true' }, carIcon(x, chNamed(x)));
  const stat = (big, small, cls = '') => el('div', { class: 'dr-ch-stat' }, el('b', { class: cls }, big), el('span', {}, small));
  const head = track => { const c = el('canvas', { class: 'dr-week-shape dr-ch-shape', 'aria-hidden': 'true' }); shapes.push([c, track]); return el('div', { class: 'dr-ch-head' }, c, el('div', { class: 'dr-ch-name' }, courseName(track.id) || '')); };
  // The first ten and, further down, the player's own row with the driver just above it: whom to pass, and by how
  // much (the owner, 2026-12-10: «agrega el piloto de arriba»); `row(x, i, above)` gets that driver for the own row
  const firstAnd = (rows, row) => { const i = rows.findIndex(x => x.jid === me); return [...rows.slice(0, 10).map((x, k) => row(x, k)),
    // («⋯» only where places are skipped: eleventh and twelfth follow the tenth)
    ...(i >= 10 ? [...(i > 11 ? [el('div', { class: 'rk-sep', 'aria-hidden': 'true' }, '⋯')] : []), ...(i > 10 ? [row(rows[i - 1], i - 1, null, i > 11)] : []), row(rows[i], i, rows[i - 1])] : [])]; };
  // The player's season (points, place, rounds raced): the head of «Temporada» (the owner, 2026-12-10: «tiene más
  // sentido ponerlo ahí»), the table it sums right under it
  const who = me, i = table.findIndex(p => p.jid === who), p = table[i], days = daysToNextCourse(Date.now()), hours = Math.ceil(msToNextCourse(Date.now()) / 36e5);
  let top = null;
  if (who) {
    const lastRow = [...rounds].reverse().map(r => r.rows.find(x => x.jid === who)).find(Boolean) || rounds.map(r => r.ever.find(x => x.jid === who)).find(Boolean);
    const shown = lastRow || { jid: who, n: who === me ? leerYo()?.n || '' : '', co: who === me ? leerYo()?.co || '' : '', ...(who === me ? carOf(livery()) : {}) };
    const runs = p ? Object.keys(p.by).length : 0;
    top = el('div', { class: 'dr-ch-me' },
      el('div', { class: 'dr-ch-me-top' }, el('span', { class: 'dr-car dr-ch-bigcar', 'aria-hidden': 'true' }, carIcon(shown, chNamed(shown), (globalThis.devicePixelRatio || 1) * 2.3)),
        el('div', { class: 'dr-week-text' }, el('span', { class: 'dr-week-kicker' }, fmt(X.seasonKicker, { s: d.season })), el('span', { class: 'dr-week-name' }, chNamed(shown)))),
      el('div', { class: 'dr-ch-stats' }, stat(p ? `${p.pts}` : '0', p?.pts === 1 ? X.point : X.points, 'dr-ch-y'), stat(p ? chMedal(i + 1) : '–', table.length === 1 ? X.ofOne : fmt(X.ofDrivers, { n: table.length })), stat(fmt(X.nOf, { a: runs, b: rounds.length }), X.racesRun)));
  }
  let view = [];
  if (CH.tab === 'semana') {
    const lead = live.rows[0]?.t;
    view = live.rows.length ? [el('p', { class: 'muted dr-ch-note' }, X.provisional), el('div', { class: 'rk-lista', 'aria-live': 'polite' }, firstAnd(live.rows, (x, i, above, bare) => el('div', { class: 'rk-fila dr-ch-fila dr-ch-fila--week' + (x.jid === me ? ' yo' : ''), 'data-jid': x.jid || '', 'data-puesto': i + 1 },
      el('span', { class: 'rk-puesto' }, chMedal(i + 1)),
      el('span', { class: 'dr-ch-who' }, name(x, x.jid === me), el('span', { class: 'dr-ch-pts' }, chPts(pointsOf(i + 1)))),
      car(x),
      el('span', { class: 'dr-ch-time' }, el('span', { class: 'rk-puntos' }, E.clock(x.t)), // (the player's own row far down: the gap to the driver above, and it says so: «+7,72 al 12.º»)
      el('small', { class: 'rk-tiempo' }, bare || !i ? '' : above && i > 11 ? fmt(X.gapAbove, { s: chSecs(x.t - above.t), n: i }) : `+${chSecs(x.t - lead)}`)))))]
      : [el('p', { class: 'muted rk-centro' }, X.empty)];
  } else if (CH.tab === 'temporada') {
    const done = rounds.filter(r => r.closed).length;
    view = [top, el('p', { class: 'muted dr-ch-note' }, fmt(live.rows.length ? X.seasonNoteLive : X.seasonNote, { s: d.season, done, of: SEASON.rounds })),
      table.length ? el('div', { class: 'rk-lista', 'aria-live': 'polite' }, firstAnd(table, (p, i) => { const n = Object.keys(p.by).length; return el('div', { class: 'rk-fila dr-ch-fila' + (p.jid === me ? ' yo' : ''), 'data-jid': p.jid || '', 'data-puesto': i + 1 },
        el('span', { class: 'rk-puesto' }, chMedal(i + 1)), name(p, p.jid === me),
        el('small', { class: 'rk-tiempo dr-ch-runs' }, n === 1 ? X.race : fmt(X.races, { n })),
        el('span', { class: 'rk-puntos dr-ch-total' }, `${p.pts}`)); }))
        : el('p', { class: 'muted rk-centro' }, X.empty)];
  } else {
    // «Circuitos»: the player's progress and the courses in one list (the owner, 2026-12-10: «combinar progreso y
    // circuitos en un solo tab»): a card a round, the newest first (the season's sum went to «Temporada»), with what the
    // player did in it (place, time, points, level), the course's record, and the button to race it again
    // (the change against the round before on the same course, worked out in the season's order)
    const deltas = new Map();
    let before = null;
    for (const r of rounds) { const b = p?.by[r.n]; if (!b) continue; if (before && before.course === r.course && before.t !== b.t) deltas.set(r.n, { d: before.t - b.t, n: before.n }); before = { course: r.course, t: b.t, n: r.n }; }
    const card = r => {
      const on = !r.closed, picked = CH.pick === r.course, rec = r.ever[0], mineAt = who ? r.ever.findIndex(x => x.jid === who) : -1;
      const b = p?.by[r.n], row = r.rows.find(x => x.jid === who), delta = deltas.get(r.n);
      const got = b ? levelOf(b.t, medalsFor(r.track), OLD_ACE(r) ? known(r.track)?.ace : aceOf(medalsFor(r.track))) : 0, names = X.levels;
      const mine = !who ? null : !b ? el('p', { class: 'muted' }, r.closed ? X.missed : X.notYet) : el('div', { class: 'dr-ch-stats' },
        stat(chMedal(b.place), fmt(X.ofN, { n: b.of })),
        el('div', { class: 'dr-ch-stat' }, el('b', { class: 'dr-ch-y dr-ch-with-car' }, car(row), E.clock(b.t)), el('span', {}, X.yourTime)),
        stat(`${b.pts}`, r.closed ? (b.pts === 1 ? X.point : X.points) : (b.pts === 1 ? X.provisionalOne : X.provisionalShort)));
      // The record, and the player's best of all time only where it is not the round's time just shown
      const ever = mineAt >= 0 ? r.ever[mineAt] : null, showEver = ever && (!b || ever.t !== b.t);
      const records = rec ? el('div', { class: 'dr-ch-stats dr-ch-stats--2' },
        el('div', { class: 'dr-ch-stat' }, el('b', { class: 'dr-ch-y dr-ch-with-car' }, car(rec), E.clock(rec.t)), el('span', {}, fmt(X.record, { name: chNamed(rec) }))),
        showEver ? el('div', { class: 'dr-ch-stat' }, el('b', { class: 'dr-ch-y dr-ch-with-car' }, car(ever), E.clock(ever.t)), el('span', {}, fmt(X.yourBest, { a: mineAt + 1, b: r.ever.length }))) : null)
        : who ? null : el('p', { class: 'muted' }, X.empty);
      return el('div', { class: 'dr-ch-card' },
        el('div', { class: 'dr-ch-top' }, el('span', { class: 'dr-week-kicker' }, fmt(on ? X.thisWeek : X.archive, { n: r.n })), el('span', { class: 'chip' + (on ? ' chip--cyan' : '') }, picked ? X.picked : on ? X.givesPoints : X.noPoints)),
        head(r.track), mine,
        delta ? el('p', { class: 'muted dr-ch-delta' }, fmt(delta.d > 0 ? X.faster : X.slower, { s: chSecs(delta.d), n: delta.n })) : null,
        b ? (() => {
            const md = medalsFor(r.track), marks = [md.bronze, md.silver, md.gold], secret = got === 3, top = got >= LEVELS.length;
            const from = got ? marks[got - 1] : md.bronze * 1.08, to = marks[got];
            const at = top ? 94 : secret ? 10 : Math.max(6, Math.min(94, (from - b.t) / (from - to) * 100));
            // (as the clocks read: the hundredths between the two times shown)
            const cs = top || secret ? 0 : Math.max(1, Math.round(b.t / 10) - Math.round(to / 10));
            const left = top ? '' : secret ? '?' : cs < 100 ? (cs === 1 ? X.hundredth : fmt(X.hundredths, { n: cs })) : `${chSecs(cs * 10)} s`;
            // (the car whole on the line, never over the levels at its ends: on a 320 px phone its nose covered the next
            // level's time, the player agent, 2026-12-10)
            const where = `clamp(22px, ${at}%, calc(100% - 22px))`;
            const end = (k, cls = '') => el('div', { class: 'dr-ch-goal-end' + cls }, k < 0 ? X.noLevel : names[k], k >= 0 && k < 3 ? el('small', {}, E.clock(marks[k])) : k === 3 && !top ? el('small', {}, X.secret) : null);
            return el('div', { class: 'dr-ch-level', role: 'img', 'aria-label': `${X.levelTitle}: ${got ? names[got - 1] : X.noLevel}${left && !secret ? ` · ${left} → ${names[got]}` : ''}` },
              el('span', { class: 'dr-ch-level-title' }, X.levelTitle),
              el('div', { class: 'dr-ch-goal' }, end(top ? 2 : got - 1, got ? '' : ' dr-ch-goal-none'),
                el('div', { class: 'dr-ch-goal-track' }, el('i', { class: 'dr-ch-goal-rest' }), el('i', { class: 'dr-ch-goal-done', style: `width:${where}` }), el('i', { class: 'dr-ch-goal-line' }),
                  left ? el('span', { class: 'dr-ch-goal-left', style: `left:${at > 70 ? Math.max(18, at - 22) : Math.min(84, (at + 100) / 2)}%` }, left) : null,
                  el('span', { class: 'dr-car dr-ch-goal-me', 'data-at': `${Math.round(at)}`, style: `left:${where}` }, carIcon(row, chNamed(row)))),
                end(top ? 3 : got, ' dr-ch-goal-next')),
              top ? el('span', { class: 'muted' }, X.levelTop) : null); })() : null,
        records,
        on ? (CH.pick ? el('button', { type: 'button', class: 'btn btn--sm btn--ghost', onClick: () => pickCourse(null) }, X.backToWeek) : null)
          : picked ? null : el('button', { type: 'button', class: 'btn btn--sm btn--ghost', onClick: () => pickCourse(r.course) }, X.raceRecord));
    };
    const next = d.next && TRACKS[d.next.course] ? el('div', { class: 'dr-ch-card' },
      el('div', { class: 'dr-ch-top' }, el('span', { class: 'dr-week-kicker' }, fmt(X.next, { n: d.next.n })), el('span', { class: 'chip' }, hours < 24 ? (hours === 1 ? X.inOneHour : fmt(X.inHours, { n: hours })) : fmt(X.inDays, { n: days }))),   // (under a day, in hours: the owner, 2026-12-12)
      head(builtOf(TRACKS[d.next.course])), el('p', { class: 'muted' }, X.nextNote)) : null;
    // (the next course first, then the newest round: the eighth never waits under the seven before it, the owner, 2026-12-10)
    view = [el('p', { class: 'muted dr-ch-note' }, X.coursesNote), next, ...[...rounds].reverse().map(card)].filter(Boolean);
  }
  box.replaceChildren(title, tabs, el('div', { class: 'dr-ch-view' }, ...view.filter(Boolean)));
  for (const [c, track] of shapes) outline(c, track);
}
/** An earlier course to race for its record (null: back to the week's): the cover's card, the rivals and «Empezar» follow it. */
function pickCourse(id) {
  SFX.tap();
  CH.pick = id;
  refreshRivals();
  $('#week').scrollIntoView({ block: 'center', behavior: 'smooth' });
}
/**
 * «Tu auto» in two columns (the owner, 2026-12-09: «en una columna la imagen del vehículo y en la otra todo
 * el resto»): the car on the left (a tap on it opens the card too; open, also from above, and where its name
 * goes), what it carries and its choices on the right. The page keeps its markup: the pieces move.
 */
function liveryColumns() {
  const box = $('#livery');
  if (!box || box.classList.contains('dr-livery--cols')) return;
  const side = el('div', { class: 'dr-livery-side', id: 'livery-side' });
  side.append($('#livery-3d'), $('#livery-car'), $('#livery-who'));
  box.prepend(side);
  box.classList.add('dr-livery--cols');
  side.onclick = () => $('#livery-head').click();
}
flag('drift-championship').then(on => { if (!on || TEST || CUP) return; CH.on = true; liveryColumns(); refreshRivals(); }).catch(() => {});

/** The cover's «Esta semana: <name>» and the course's shape (the owner, 2026-12-02); none without a name. */
function paintWeek() {
  const def = stage(), name = def && courseName(def.id), box = $('#week'), shape = $('#week-shape');
  box.hidden = TEST;
  if (box.hidden) return;
  // (without a name, the card keeps whom you race; the shape and the name step aside)
  box.classList.toggle('dr-week--plain', !name);
  shape.hidden = !name;
  // (the championship: the round this course is, or that it is an earlier one, raced for its record)
  const round = CH.on && name ? seasonAt(Date.now()) : null;
  $('#week-kicker').textContent = !name ? '' : round ? (CH.pick ? T.ch.archiveKicker : round.live.course === def.id ? fmt(T.ch.weekRound, { n: round.live.n, of: SEASON.rounds }) : T.weekKicker) : T.weekKicker;
  paintNext(name && !CH.pick);
  $('#week-name').textContent = name || '';
  box.setAttribute('aria-label', name ? fmt(T.thisWeek, { name }) : '');
  if (name) outline(shape, builtOf(def));
}

/**
 * When the next course comes, on the cover's card (the owner, 2026-12-04: «nuevo circuito en X días»): in days,
 * and under a day in hours (the owner, 2026-12-12), counted down while the cover stays open.
 */
function paintNext(show) {
  const ms = msToNextCourse(Date.now()), h = Math.ceil(ms / 36e5);
  $('#week-next').textContent = !show ? '' : ms < 864e5 ? (h === 1 ? T.weekNextHour : fmt(T.weekNextHours, { n: h })) : fmt(T.weekNext, { n: daysToNextCourse(Date.now()) });
}
setInterval(() => { if ($('#week-next')?.textContent) paintNext(true); }, 60e3);

/** Works the rivals out for the stage the cover shows (kept while it does it, if it is the same stage). */
function refreshRivals() {
  paintWeek();
  refreshBoard();
  if (TEST) return;
  const def = stage();
  if (!def) return;
  if (RV.id !== def.id) { RV.id = def.id; RV.data = null; }
  const id = def.id;
  RV.busy = findRivals(builtOf(def))
    .catch(() => ({ rivals: [], rank: null, profile: false }))
    .then(d => { if (RV.id === id) { RV.data = d; paintRivals(); } return d; });
  paintRivals();
}
/**
 * The cover's line under the choice: who the rivals are; with «👻 Mi récord», the record it races and its
 * time (the owner, 2026-12-02: «Compites contra tu mejor marca: 1:23.30»), or the intermediate until there is one.
 */
function paintRivals() {
  const box = $('#ghost-rivals');
  if (TEST) return;
  // (one race, no choice: the record, then the rivals above it)
  const def = stage(), own = def && loadGhost(def.id, builtOf(def).length), d = RV.data;
  // One sentence on exactly who (the owner, 2026-12-04: «juegas contra ti mismo y 2 mejores jugadores: …»,
  // «… más un computador o más 2 computadores»); with no record yet, a second line says the first run makes it
  const lines = [];
  if (!d) lines.push(T.rivalsLoading);
  else {
    const medals = d.rivals.filter(r => r.kind === 'medal').map(r => T.ch.levels[r.level]), near = d.rivals.some(r => r.near);
    const names = d.rivals.filter(r => r.kind !== 'virtual' && r.kind !== 'medal').map(r => r.n || r.name), bots = d.rivals.length - names.length - medals.length;
    const list = new Intl.ListFormat(getLang(), { type: 'conjunction' });
    // (the leader: the medals' ghosts faster than the record, or three drivers near the ace, rivals.js `leader`)
    const items = [own && d.rivals.length ? T.vsSelf : null, names.length === 2 ? fmt(T.vsTwo, { names: list.format(names) }) : names[0] || null,
      medals.length ? (medals.length === 1 ? fmt(T.vsMedal, { name: medals[0] }) : fmt(T.vsMedals, { names: list.format(medals) })) : null,
      near ? T.vsNearAce : bots ? T.rivalsBots[Math.min(bots, T.rivalsBots.length) - 1] : null].filter(Boolean);
    lines.push(items.length ? fmt(T.vsLine, { list: list.format(items) }) : T.rivalsNone);
  }
  // (the record's clock stands out, in the ranking's yellow)
  const [pre, post] = T.mineBest.split('{clock}');
  // (the best of this phone's record and the player's time on the week's board: a run driven on another phone
  // is the player's record too, the owner, 2026-12-09)
  // (an earlier course picked in the championship: the player's best there of all time, as «Circuitos» says it)
  const past = CH.pick ? CH.data?.rounds.find(r => r.course === CH.pick)?.ever.find(x => x.jid === CH.data.jid)?.t : null;
  const best = Math.min(own?.time ?? Infinity, d?.best ?? Infinity, past ?? Infinity);
  const record = Number.isFinite(best) && el('span', { class: 'dr-week-record' }, pre, el('b', {}, finalClock(best)), post);
  // (the player's place is the ranking's, under it: one number, not two)
  // (an emoji bullet on each line, the owner, 2026-12-04: 🏎️ whom you race, ⏱️ the record, 👻 the first run's ghost)
  if (record) record.dataset.icon = '⏱️';
  const nodes = [...lines.map(x => el('span', { 'data-icon': '🏎️' }, x)), record || el('span', { 'data-icon': '👻' }, T.mineFirst)];
  // (signing in is the cover's «👤 Entrar», as on every cover: no line of its own here)
  box.replaceChildren(...nodes);
}

function showScreen(id) {
  if (id === 'screen-intro') requestAnimationFrame(wheelAxle);
  // Back on the cover, a circuit tried from the panel is let go: the cover is the week's again (the owner,
  // 2026-12-10: «la portada no genera mensajes confusos para el tester»)
  if (id === 'screen-intro' && view.stage !== DEFAULT_TRACK) { view.stage = DEFAULT_TRACK; refreshRivals(); }
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  document.body.classList.toggle('jugando', id === 'screen-play');
  // (the menus stay upright: off the stage, the race is never drawn on its side, orient.js)
  if (id !== 'screen-play') O.sideways(false);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const save = (done = false) => CUP ? null : store.save({ mode: 'solo', track: S.track.id, snap: E.snapshot(S.g), done });

/* ---------------- Cover ---------------- */
function renderResumeSlot() {
  const slot = $('#resume-slot');
  slot.innerHTML = '';
  const saved = store.load();
  // (a run saved by an older engine is not offered: its car drove otherwise)
  if (!saved || saved.done || saved.snap?.v !== E.RUN_VERSION || !TRACKS[saved.track]) return;
  slot.append(el('div', { class: 'panel pop' },
    el('p', { class: 'lead' }, T.resumeTitle),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--cyan btn--sm', id: 'btn-resume', onClick: () => { SFX.tap(); resume(saved); } }, T.resume),
      el('button', { class: 'btn btn--ghost btn--sm', onClick: () => { store.clear(); renderResumeSlot(); } }, T.delete),
    ),
  ));
}

/**
 * The car this phone drives with, when it is not the shipped one (tuning.js `carChanges`): said on the
 * cover with each value and the shipped one, and one tap back. Its runs are not kept nor go on the board.
 */
function renderTunedSlot() {
  const slot = $('#tuned-slot'), changed = carChanges();
  slot.replaceChildren(...(changed.length ? [el('div', { class: 'panel pop', id: 'tuned-note' },
    el('p', { class: 'lead' }, T.tunedTitle),
    el('p', { class: 'muted' }, changed.map(c => `${c.k} ${c.v} (${c.d})`).join(' · ')),
    el('div', { class: 'btn-row' }, el('button', { class: 'btn btn--yellow btn--sm', id: 'btn-untune', onClick: () => { SFX.tap(); resetCar(view); S.tuned = isTuned(view); renderTunedSlot(); } }, T.tuneDefaults)))] : []));
}

/* ---------------- A run ---------------- */
function begin(g, track) {
  S.track = TRACKS[track.id] ? track : stage();
  S.g = g;
  S.acc = 0; S.live = false; S.paused = false; S.tuned = isTuned(view); S.ending = null;
  $('#map').hidden = false;
  // The ghost of this circuit's record on this phone; a run is recorded only from its start
  G.own = TEST || CUP ? null : loadGhost(g.track.id, g.track.length);
  // Who it races: the player's own record, by their name under a 👻, and the rivals found above it
  // (rivals.js ABOVE); with neither, the intermediate
  const rivals = !TEST && !CUP && RV.id === g.track.id ? RV.data?.rivals || [] : [];
  const mine = G.own && rivals.length ? [{ ...G.own, name: `👻\u00a0${RV.data?.me || T.standRecord}` }] : [];
  G.ghosts = [...mine, ...rivals.map(r => r.ghost)];
  G.ghost = TEST || G.ghosts.length ? null : G.own || pacerFor(g.track);
  G.board = null; G.pending = null; { const sl = document.getElementById('save-slot'); if (sl) { sl.hidden = true; sl.replaceChildren(); } }
  // What the result's squares measure each stretch against: the record, or the intermediate until there is one
  G.par = TEST ? null : G.own || pacerFor(g.track);
  G.rec.reset(); G.recording = !g.t; G.newRecord = false;
  gauge?.reset();
  N.notes = paceNotes(g.track); N.key = null;
  buildStandings();
  showScreen('screen-play');
  sc = sceneFor(view.scene);
  sc.resize();
  setControls();
  $('#hint').classList.toggle('fuera', !!S.g.t);
  S.paused = false; $('#pause').hidden = true; answerPause(false);
  paintHud();
  cancelAnimationFrame(S.raf);
  S.last = performance.now();
  S.raf = requestAnimationFrame(frame);
  countdown();
}

/**
 * The scene the cover's choice asks for: from above (scene.js) or from behind the car (scene3d.js).
 * A canvas keeps the kind of context it was first given, so a change of view starts on a fresh one;
 * a phone without WebGL plays from above.
 */
function sceneFor(want) {
  if (sc && (sc.kind || '2d') === want && (want !== '3d' || !realism || sc.real || sc.plain)) return sc;
  const fresh = () => { const c = $('#canvas'), n = c.cloneNode(false); c.replaceWith(n); return n; };
  if (sc) { sc.dispose(); fresh(); }
  let made = want === '3d' ? escena3d($('#canvas'), { real: realism, pace, pits }) : null;
  if (made && realism && !made.real) made.plain = true;   // (its shaders did not build here: not tried again each race)
  if (!made) { if (want === '3d') fresh(); made = escena($('#canvas')); }
  return made;
}

/** The rules (the thumb's in step 2). */
function renderHow() {
  // (a road from A to B has no laps: its goal says so)
  // (the thumb's step as the car accelerates on this phone: by itself, the default since 2026-12-03, or held)
  $('#how').replaceChildren(...L.como.filter((_, i) => i < 2 || view.gas !== 'auto').map((s, i) => el('li', {}, !i && isSpecial() ? L.comoStage : i === 1 && view.gas === 'auto' ? (view.edgeBrake ? L.comoEdge : L.comoAuto) : s)));
}

/** Who the run races, under the week (no choice since 2026-12-04: the record and the rivals above it, rivals.js ABOVE). */
function renderGhostPick() { paintRivals(); }

/**
 * The cover's car (the redesign B1; the owner, 2026-12-01): its colour and its number, kept on this
 * phone so the car is ready on every visit, and the profile's name and flag on its flank (never typed:
 * «solo permitas el nombre del usuario oficial … junto con la bandera»); the car drawn as it will race,
 * from above and turning in 3D (garage.js). Without a profile, a line says what one would add.
 */
let showroom;
// A new player's first car, at random, and its hint shown on this visit only: from the next one the car is
// kept, so firstCar() says no (the owner, 2026-12-06: «algo que se ve una sola vez por un jugador nuevo»)
// A prize just won takes the same bubble, with its own words, and the folded car turns wearing it (`preview`)
// until the card is opened: seen without scrolling, «Jugar» still above the fold (the owner, 2026-12-10: the
// message under the designs was never seen)
const liveryHint = { show: firstCar(), text: null, preview: null, won: null };
function renderLivery() {
  $('#livery-title').textContent = T.liveryTitle;
  const colours = $('#livery-colours'), num = $('#livery-number'), car = $('#livery-car'), who = $('#livery-who');
  colours.setAttribute('aria-label', T.liveryColour);
  const patterns = $('#livery-patterns');
  patterns.setAttribute('aria-label', T.liveryPattern);
  if (showroom === undefined) showroom = garage($('#livery-3d'));
  // Folded until it is opened: the head shows the car turning and what it carries
  const head = $('#livery-head');
  $('#livery-hint')?.remove();
  if (liveryHint.show) {
    const [pre, rest] = (liveryHint.text || T.liveryHint).split('{b}'), [word, post] = rest.split('{/b}');
    $('#livery').append(el('div', { class: 'dr-livery-hint', id: 'livery-hint', 'aria-hidden': 'true' }, pre, el('b', {}, word), post));
  }
  head.onclick = () => {
    const won = liveryHint.won;
    Object.assign(liveryHint, { show: false, preview: null, won: null }); $('#livery-hint')?.remove(); SFX.tap();
    const open = head.getAttribute('aria-expanded') !== 'true'; head.setAttribute('aria-expanded', String(open)); $('#livery-edit').hidden = !open; paint();
    // Opened from a prize's bubble: its words under the designs, and the new ones marked (never put on the car)
    if (open && won) {
      const locked = $('#livery-locked');
      locked.textContent = won.text; locked.hidden = false;
      for (const k of won.ids) $(`#livery-patterns [data-pattern="${k}"]`)?.classList.add('nuevo');
    }
    if (open) reveal($('#livery'));
  };
  // No WebGL: the view from above alone
  $('#livery-3d').hidden = !showroom;
  const set = change => { chooseLivery({ ...livery(), ...change }); paint(); };
  const paint = () => {
    const lv = livery();
    showroom?.show(liveryHint.preview && head.getAttribute('aria-expanded') !== 'true' ? { ...lv, pattern: liveryHint.preview } : lv);
    // Folded, what the car carries: its colour, its number, its flag and name
    const driver = lv.name ? [flagOf(lv.co), lv.name].filter(Boolean).join(' ') : '';
    $('#livery-line').textContent = [T.colours[lv.colour], lv.pattern !== 'plain' && T.patterns[lv.pattern], lv.number, driver].filter(Boolean).join(' · ');
    // Where the name comes from: the profile; without one, a link to make it
    if (lv.name) who.textContent = T.liveryWho;
    else {
      const [before, after] = T.liveryNoProfile.split('{perfil}');
      who.replaceChildren(before, el('a', { href: '../profile/' }, T.liveryProfile), after);
    }
    colours.replaceChildren(...Object.entries(COLOURS).map(([k, c]) => el('button', {
      type: 'button', class: lv.colour === k ? 'on' : '', 'aria-pressed': String(lv.colour === k), 'aria-label': T.colours[k], 'data-colour': k,
      onClick: () => { SFX.tap(); set({ colour: k }); },
    }, el('span', { class: 'dr-dot', style: `--c: ${c}` }))));
    // The design (patterns.js): the free ones, then the prizes, locked until the week is won
    const locked = $('#livery-locked');
    patterns.replaceChildren(...PATTERNS.map(k => {
      const open = usable(k), on = lv.pattern === k;
      return el('button', {
        type: 'button', class: [on ? 'on' : '', open ? '' : 'locked'].filter(Boolean).join(' '), 'aria-pressed': String(on), 'data-pattern': k,
        'aria-disabled': String(!open),
        onClick: () => { SFX.tap(); if (open) { locked.hidden = true; set({ pattern: k }); } else { locked.textContent = T.liveryLocked[k]; locked.hidden = false; } },
      }, (open ? '' : '🔒 ') + T.patterns[k]);
    }));
    if (document.activeElement !== num) num.value = lv.number;
    // The car itself, pointing up as it races, from the race's own sprite (drawn y up, as the scenes do)
    const dpr = Math.min(3, window.devicePixelRatio || 1), h = car.clientHeight || 104, art = carSprite(h * dpr / 4.9, lv);
    car.width = art.img.height; car.height = art.img.width;
    const x = car.getContext('2d');
    x.setTransform(1, 0, 0, 1, car.width / 2, car.height / 2); x.rotate(-Math.PI / 2); x.scale(1, -1);
    x.clearRect(-car.height, -car.width, 2 * car.height, 2 * car.width); x.drawImage(art.img, -art.img.width / 2, -art.img.height / 2);
  };
  const step = d => { SFX.tap(); set({ number: Math.min(NUMBER.max, Math.max(NUMBER.min, livery().number + d)) }); };
  $('#livery-less').setAttribute('aria-label', T.liveryLess); $('#livery-less').onclick = () => step(-1);
  $('#livery-more').setAttribute('aria-label', T.liveryMore); $('#livery-more').onclick = () => step(1);
  num.setAttribute('aria-label', T.liveryNumber); num.min = NUMBER.min; num.max = NUMBER.max;
  num.onchange = () => { set({ number: num.value }); num.value = livery().number; };
  paint();
}

/**
 * The week's champion's prizes (champions.js): the weeks this profile won give the designs in order
 * (Cuadros, Dorado, Bandera), and La Franja for an ace, kept on the phone; one just won is celebrated (`celebrate`).
 */
async function award() {
  if (TEST) return;
  const J = await jugador().catch(() => null), jid = J?.yo()?.jid;
  if (!jid) return;
  const won = prizesFor(await wins(J, jid).catch(() => 0)), had = owned(), fresh = won.filter(p => !had.includes(p));
  // La Franja, for reaching an ace on any round (champions.js `beatAce`): unlocked, never put on the car (the owner,
  // 2026-12-10: «habilitarlo quiere decir que lo pueda escoger, no que quede preseleccionado»)
  const ace = !had.includes(ACE_PRIZE) && await beatAce(J, jid).catch(() => false);
  if (!fresh.length && !ace) return;
  own([...won, ...(ace ? [ACE_PRIZE] : [])]);
  celebrate(fresh, ace);
}
/** A prize just won, on the cover: the bubble over «Tu auto» says it and the folded car turns wearing it; opening the card says where to pick it. */
function celebrate(fresh, ace) {
  const ids = [...fresh, ...(ace ? [ACE_PRIZE] : [])];
  if (!ids.length) return;
  const name = ids.map(p => T.patterns[p]).join(', ');
  Object.assign(liveryHint, {
    show: true, preview: ids.at(-1),
    text: ace && !fresh.length ? T.liveryAceHint : T.liveryWonHint.replace('{d}', name),
    won: { ids, text: [fresh.length ? T.liveryWon.replace('{d}', fresh.map(p => T.patterns[p]).join(', ')) : '', ace ? T.liveryAce : ''].filter(Boolean).join(' ') },
  });
  renderLivery();
}

/** The crowds the sound hears: the built track's (g.track); S.track is the stage's plan and never has them, so the crowds were silent until 2026-12-06 (the e2e reads `__drift.heardCrowds`). */
// Only testers hear them while the crowds are tried (the owner, 2026-12-06: «solo pueda ser escuchado por testers
// de labs»): without the lab's `drift-crowd`, none
const heard = () => crowdLab ? S.g?.track || {} : {};
/** What a run needs of the stage's scenery: its pits and its crowds. */
function arm(track) {
  const land = scenery(track, settingOf(track));
  // Where the car parks after the finish (finale.js): the pits, on a circuit with room for them
  track.pit = land.pit;
  // Where the crowds are heard (audio.js): the grandstands and the fans at the bends
  const fans = people(track).crowd.filter(c => c.kind === 'fan');
  track.crowds = [...(land.stands || []), ...fans];
  // The same crowds for the recorded sound: the stands as they stand, the fans in groups
  track.stands = land.stands || [];
  track.fanGroups = fanGroups(fans, { handfuls });
  return track;
}

function startRun() {
  // One tap, one run (C-14): a second tap while the stage is already up does nothing
  if ($('#screen-play').classList.contains('active')) return;
  newRun();
}

/** A fresh run on the stage the panel picks. */
function newRun() {
  const track = arm(E.buildTrack(stage()));
  begin(E.newGame({ track }), stage());
  save();
  trackStart({ game: GAME_ID, mode: 'solo', players: 1 }); // usage signal (C-7, D-210)
}

function resume(saved) {
  if ($('#screen-play').classList.contains('active')) return;
  const def = TRACKS[saved.track];
  const g = E.restore(saved.snap, arm(E.buildTrack(def)));
  // Back stopped where it was saved, along the road
  Object.assign(g.car, { v: 0, vx: 0, vy: 0, steer: 0, slip: 0, speed: 0, lead: 0, h: g.car.th, drifting: 0, scraping: 0, stun: 0, px: g.car.x, py: g.car.y, ph: g.car.th });
  g.boost = 0; g.drift = 0; g.driftLevel = 0;
  // Its clock goes on with the first throttle, as at the start (with the countdown, at its «¡A correr!»)
  if (g.mode === 'play') g.mode = 'ready';
  begin(g, def);
  save();
}

/** The controls (input.js), with the thumb travel and the way to steer the panel set, and the first-run hint. */
function setControls() {
  input?.dispose();
  input = controls($('#stage'), { reach: view.reach, gas: view.gas, autoBrake: view.autoBrake, edgeBrake: view.edgeBrake, edgePush: view.edgePush, markOpacity: view.markOpacity, cue: view.cue, glowWidth: view.glowWidth, glowCurve: view.glowCurve, onFirst: () => $('#hint').classList.add('fuera') });
  const hint = $('#hint');
  // (the brake as it is set: slid down, or pushed past the turn's end, the owner, 2026-12-04)
  const text = view.gas === 'auto' ? (view.edgeBrake ? T.hintEdge : T.hintAuto) : T.hint;
  hint.replaceChildren(...text.split('\n').map(x => el('span', {}, x)));
}

/**
 * The shared 3, 2, 1, ¡A jugar! (D-105) over the stage, the car seen through it (the owner, 2026-12-01:
 * «con el estilo clásico de Juegos de Salón pero dentro de la vista del auto antes de partir»; style.css
 * makes its layer see-through here, and lets a touch through to the stage). Control comes with «¡A jugar!»,
 * while it fades (the owner, 2026-12-02: «debe haber poco o nada de tiempo entre el "A jugar" y la partida
 * del juego»; when it had gone, 0.9 s on, until then), and a thumb already down then drives at once (input.js
 * has it from its pointerdown); the clock still waits for the first throttle.
 */
function countdown() {
  S.live = false;
  // The crowds are heard from the countdown on, not from the go (the owner, 2026-12-06)
  S.counting = true;
  // Horizontal (the cover's choice, orient.js): on its side from the countdown on (the owner, 2026-12-03)
  O.sideways(O.load().pick === 'landscape', () => sc?.resize());
  cuentaRegresiva({ titulo: T.title, ya: T.go }).then(() => {
    S.counting = false;
    if (S.g.mode === 'done' || !$('#screen-play').classList.contains('active')) return;
    S.live = true;
    S.last = performance.now();
  });
}

/**
 * A ghost where it is at the race's clock; past its finish it does not stop on the line (the owner,
 * 2026-12-01: «los autos fantasma al llegar a la meta la rebasan y luego, en movimiento, desaparecen»):
 * it runs on along the road at the speed it crossed, easing to half of it, and fades out over RUN_OUT_MS.
 */
const RUN_OUT_MS = 1600;
function ghostPose(gh, g) {
  const pose = poseAt(gh, g.t);
  if (!pose.done) return pose;
  const s = gh.s, n = s.length / 5, over = g.t - (n - 1) * SAMPLE_MS;
  if (n < 2 || over >= RUN_OUT_MS) return null;
  const a = (n - 2) * 5, b = (n - 1) * 5, v = Math.hypot(s[b] - s[a], s[b + 1] - s[a + 1]) / (SAMPLE_MS / 1000);
  const k = Math.max(0, over) / RUN_OUT_MS, dist = v * Math.max(0, over) / 1000 * (1 - k / 4);
  // (along the centreline from where it crossed, as far off it as it crossed)
  const track = g.track, L = track.length, i0 = Math.round((((s[b + 4] % L) + L) % L) / E.SAMPLE) % track.pts.length;
  const c0 = track.pts[i0], side = -(s[b] - c0.x) * Math.sin(c0.h) + (s[b + 1] - c0.y) * Math.cos(c0.h);
  const f = dist / E.SAMPLE, j = Math.floor(f), u = f - j, p = E.pointAhead(track, i0, j), q = E.pointAhead(track, i0, j + 1);
  const h = p.h + Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h)) * u;
  const cx = p.x + (q.x - p.x) * u, cy = p.y + (q.y - p.y) * u;
  return { ...pose, x: cx - Math.sin(h) * side, y: cy + Math.cos(h) * side, h, pitch: 0, vanish: 1 - k };
}

/** What `?realism=` adds to the race: how many frames a second this phone draws, the level and the pixels a CSS px, for a tester to read out. */
function showPace() {
  const n = document.getElementById('pace') || $('#stage').appendChild(el('span', { class: 'chip dr-pace', id: 'pace', 'aria-hidden': 'true' }));
  const w = sc.stats().real;
  n.textContent = `${w.fps} fps · ${w.tier} · ×${w.scale.toFixed(1)}`;
}

function frame(now) {
  const g = S.g;
  if (!$('#screen-play').classList.contains('active')) { A.quiet(); return; }
  const dt = (now - S.last) / 1000;
  S.last = now;
  const t0 = performance.now();
  if (S.live && !S.paused) {
    S.acc = E.run(g, pitting(g) ? x => park(x, x.track.pit) : S.auto ? E.autopilot : () => input.read(), dt, S.acc);
    if (G.recording) G.rec.add(g);
    if (g.events.length) g.events.splice(0).forEach(play);
    A.update(g, heard().crowds, { dirt: SETTINGS[settingOf(g.track)]?.surface === 'dirt', final: E.lastStretch(g), stands: heard().stands, groups: heard().fanGroups });
  } else if (S.counting && !S.paused && g) A.update(g, heard().crowds, { dirt: SETTINGS[settingOf(g.track)]?.surface === 'dirt', stands: heard().stands, groups: heard().fanGroups });
  else A.quiet();
  // (each in the colour and the design its driver raced in: livery.js ghostColour, ghostPattern)
  const painted = (gh, i) => { const p = ghostPose(gh, g); return p && { ...p, colour: ghostColour(gh, i), pattern: ghostPattern(gh), co: gh.co || '' }; };
  const ghost = g.mode === 'done' ? null : G.ghosts.length ? G.ghosts.map(painted).filter(Boolean) : G.ghost ? painted(G.ghost, 0) : null;
  sc.draw(g, S.live ? S.acc / E.STEP : 0, view, ghost);
  paintHud(ghost);
  if (S.ending) ending(now);
  if (paceShown && sc.real && !(++paceTick % 30)) showPace();
  S.frameMs = S.frameMs * 0.9 + (performance.now() - t0) * 0.1;
  S.raf = requestAnimationFrame(frame);
}

/** What the engine said, heard and felt. */
function play(e) {
  A.event(e);
  if (e.type === 'gate') {
    SFX.reveal(); vibrate(15);
    // (no 👻 split over the road since 2026-12-03: the standings, always on, say it; the owner)
    if (S.g.mode !== 'done') save();
  }
  // A lap's time; the best so far in gold, from the second lap on
  else if (e.type === 'lap' && S.g.track.laps > 1) {
    // (a best lap only means something over more than two laps: the owner, 2026-12-04)
    const best = e.best && e.lap > 0 && S.g.track.laps > 2;
    flash(fmt(best ? T.lapBest : T.lapTime, { n: e.lap + 1, clock: E.clock(e.ms) }), best ? 'best' : '');
    if (best) SFX.pass();
  }
  // The barrier: a hard hit bangs and buzzes; a scrape only buzzes (the engine spaces them 0.15 s apart)
  // (and the crowd it happens in front of groans)
  else if (e.type === 'crash') { SFX.hit(); vibrate(60); groan(); }
  else if (e.type === 'scrape') { vibrate(20); groan(); }
  else if (e.type === 'splash') vibrate(30);
  else if (e.type === 'rescue') SFX.tap();
  else if (e.type === 'charge') vibrate(12 * e.level);
  else if (e.type === 'turbo') {
    SFX.pass(); vibrate([20, 30, 20 * e.level]);
    const streak = e.streak >= 2 ? fmt(e.streak >= 5 ? T.streakBig : T.streak, { n: e.streak }) : '';
    // (the storm gauge: the bolt strikes first, and the name pops as it lands, bigger and crackling)
    gauge?.fire(e.level); setTimeout(() => boom(e.level, streak, T[`turbo${e.level}`], true), 80);
  }
  // What lies on the road (pickups.js): a pad fires the turbo, its name over the car (a long pad and the arch, level 3's flare)
  else if (e.type === 'pickup') { SFX.pass(); vibrate(e.kind === 'short' ? [20, 30, 20] : [20, 30, 60]); boom(e.kind === 'short' ? 1 : 3, '', e.kind === 'arch' ? T.arch : e.kind === 'long' ? T.padLong : T.padShort); }
  else if (e.type === 'streakLost') flash(fmt(T.streakLost, { n: e.streak }), 'lost');
  // A hop over a small bump makes no noise: only a real flight (off a ramp, over a crest) does
  else if (e.type === 'jump' && !e.crest) SFX.flip();
  else if (e.type === 'land' && e.t > 0.25) { SFX.dice(); vibrate(40); }
  else if (e.type === 'finish') finish();
}

/** A hit on the barrier within GROAN m of a crowd: the crowd groans (audio.js `ooh`; cheer.js makes it duck). */
const GROAN = 45;
function groan() {
  const car = S.g.car;
  if ((heard().crowds || []).some(p => Math.hypot(p.x - car.x, p.y - car.y) < GROAN)) A.ooh();
}

/**
 * The turbo's reward: the screen's edges flare in its level's colour and its name pops over the car,
 * bigger each level; in a streak, the streak's count under it (engine.js `streak`).
 */
function boom(level, streak = '', name = T[`turbo${level}`], zap = false) {
  const stage = $('#stage');
  stage.querySelectorAll('.dr-boom, .dr-flare').forEach(x => x.remove());
  const flare = el('div', { class: `dr-flare dr-flare--${level}`, 'aria-hidden': 'true' });
  // (a drift's turbo, with the storm gauge: bigger and crackling, a white flash at levels 2 and 3; a pad's stays as it was)
  const word = el('div', { class: `dr-boom dr-boom--${level}` + (zap ? ' dr-boom--zap' : ''), 'aria-hidden': 'true' }, name, ...(streak ? [el('small', { class: 'dr-streak' }, streak)] : []));
  const white = zap && level >= 2 && !stillMotion() ? [el('div', { class: 'dr-flare dr-flare--white', 'aria-hidden': 'true' })] : [];
  stage.append(flare, ...white, word);
  setTimeout(() => { flare.remove(); word.remove(); white.forEach(x => x.remove()); }, 900);
}

/** A pill over the road for a moment: a lap's time (`kind`: 'best' gold, 'lost' red). */
function flash(text, kind = '') {
  $('#stage').querySelectorAll('.dr-flash').forEach(x => x.remove());
  const tag = el('div', { class: 'dr-flash' + (kind ? ` dr-flash--${kind}` : ''), role: 'status' }, text);
  $('#stage').append(tag);
  setTimeout(() => tag.remove(), 1700);
}

let map = null;
function paintHud(ghost = null) {
  const g = S.g;
  (map ||= minimap($('#map'))).draw(g, ghost);
  $('#clock').textContent = E.clock(E.raceTime(g));
  // The lap on a circuit raced more than once (the redesign A4), else the gate
  const total = g.track.gates.length, laps = g.track.laps;
  $('#gate').textContent = laps > 1 ? fmt(T.lapOf, { n: Math.min(g.lap + 1, laps), total: laps }) : fmt(T.gateOf, { n: Math.min(g.gate + 1, total), total });
  // (no 👻 gap under the clock since 2026-12-02: the standings say it, the owner)
  paintNote(g);
  paintStorm(g);
  paintStandings(g);
}

/* ---------------- The standings (standings.js): every car's place and gap to the leader ---------------- */
const ST = { cars: [], ids: [], rows: new Map(), final: false };

/** One row per car for this run: the rivals (fastest first) or the record, then the player. */
function buildStandings() {
  const box = $('#stand'), ghosts = G.ghosts.length ? G.ghosts : G.ghost ? [G.ghost] : [];
  const unnamed = ghosts.filter(gh => !ghostName(gh)).length;
  let k = 0;
  ST.cars = [
    ...ghosts.map((gh, i) => {
      const name = gh === G.own ? T.standRecord : ghostName(gh) || (unnamed > 1 ? fmt(T.standGhostN, { n: ++k }) : T.standGhost);
      return { id: `g${i}`, ghost: gh, name };
    }),
    { id: 'me', ghost: null, name: T.standYou },
  ];
  ST.ids = []; ST.rows.clear(); ST.final = false;
  box.classList.remove('dr-stand--final');
  box.dataset.title = T.finalTitle;
  box.hidden = !ghosts.length;
  box.setAttribute('aria-label', T.standTitle);
  box.style.setProperty('--rows', ST.cars.length);
  box.replaceChildren(...ST.cars.map(c => {
    const row = el('li', { class: c.id === 'me' ? 'dr-stand-me' : '' }, el('span', { class: 'dr-stand-pos' }), el('span', { class: 'dr-stand-name' }, c.name), el('span', { class: 'dr-stand-time' }), el('span', { class: 'dr-stand-gap' }));
    ST.rows.set(c.id, row);
    return row;
  }));
}

/**
 * The table, worked out ten times a second: each row slides to its place, its gap to the leader. Always
 * there (the owner, 2026-12-01: «mantén la tabla siempre visible»). Past the finish it is the result
 * (`finalStandings`) and is left as it is.
 */
function paintStandings(g) {
  if (!ST.cars.length || $('#stand').hidden || ST.final) return;
  // Every frame, where the cars are on the road (standings.js: no hold, no delay)
  const p = raceProgress(g);
  const list = standOrder(ST.cars.map(c => ({ id: c.id, d: c.ghost ? gapAt(c.ghost, p, g.t) : 0 })), ST.ids);
  ST.ids = list.map(r => r.id);
  for (const r of list) {
    const row = ST.rows.get(r.id), [pos, , , gap] = row.children;
    const text = r.gap === null ? '' : r.pos === 1 ? T.standLeader : GAP.format(Math.round(r.gap * 100) / 100);
    if (row.dataset.i !== String(r.pos - 1)) { row.dataset.i = r.pos - 1; row.style.setProperty('--i', r.pos - 1); pos.textContent = r.pos; }
    if (gap.textContent !== text) gap.textContent = text;
  }
}

/** The finish, every car's final time (the time it crossed the line), fastest first: [{ id, name, t, gap (ms to the winner), pos, me }]. */
function finalOrder(g) {
  const list = ST.cars.map(c => ({ id: c.id, name: c.name, t: c.ghost ? c.ghost.time : E.total(g), me: c.id === 'me' })).sort((a, b) => a.t - b.t);
  return list.map((r, i) => ({ ...r, pos: i + 1, gap: r.t - list[0].t }));
}
/** A final time as the tables show it («1:08.3»), and a gap to the winner («+1,4», none for the winner). */
const finalClock = ms => E.clock(ms);
const finalGap = ms => (ms ? GAP.format(Math.round(ms / 10) / 100) : '');

/**
 * Past the finish the table becomes the result (the owner, 2026-12-01: «al final del juego convierte la
 * tabla en tiempos finales de cada jugador y sus diferencias»): each car's final time and its gap to the
 * winner, in the order they finished. It
 * grows and moves to the middle of the screen as the player crosses the line (style.css
 * `.dr-stand--final`; the owner: «se agranda y toma una posición protagónica … con una animación»),
 * while the car rolls to the pits.
 */
function finalStandings(g) {
  if (!ST.cars.length || $('#stand').hidden) return;
  ST.final = true;
  $('#stand').classList.add('dr-stand--final');
  for (const r of finalOrder(g)) {
    const row = ST.rows.get(r.id), [pos, , time, gap] = row.children;
    row.style.setProperty('--i', r.pos - 1);
    pos.textContent = r.pos; time.textContent = finalClock(r.t); gap.textContent = finalGap(r.gap);
  }
}

/** A box of the HUD in the stage's own pixels (offsets, so a stage turned sideways measures the same). */
function boxIn(node, stage) {
  let left = 0, top = 0;
  for (let n = node; n && n !== stage; n = n.offsetParent) { left += n.offsetLeft; top += n.offsetTop; }
  return { left, top, right: left + node.offsetWidth, bottom: top + node.offsetHeight };
}
/** The drift's charge, the storm gauge (storm.js), under the HUD: the clock, the standings, the note and the edge's buttons. */
function paintStorm(g) {
  const stage = $('#stage'), canvas = $('#storm');
  canvas.hidden = false;
  // (what it shows, for the tests: charging, burning or idle)
  canvas.dataset.charge = g.mode !== 'play' ? 'idle' : g.drift > 0 ? 'charging' : g.boost > 0 ? 'burning' : 'idle';
  gauge ||= storm(canvas, { quiet: stillMotion });
  gauge.frame({
    now: performance.now(), on: g.mode === 'play', drift: g.drift, level: g.driftLevel, boost: g.boost, boostLevel: g.boostLevel,
    levels: E.TUNING.driftLevels, share: view.stormShare, thick: view.stormThick,
    above: () => ['#clock', '#gate', '#stand', '#note', '#btn-pause', '#map', '#btn-tune'].map(q => $(q)).filter(n => n && !n.hidden && n.offsetParent).map(n => boxIn(n, stage)),
    car: sc?.carAt?.() || null,
  });
}

/* ---------------- Pace notes (notes.js): the next bend before it comes ---------------- */
const N = { notes: [], key: null };
const SVG = 'http://www.w3.org/2000/svg';
function bendOf(n) {
  const { line, head } = arrowPath(n.dir, n.grade);
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48'); svg.setAttribute('aria-hidden', 'true');
  for (const [d, cls] of [[line, 'line'], [head, 'head']]) {
    const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.append(p);
  }
  // (the arrow alone, coloured by how sharp: notes.js BANDS)
  return el('span', { class: 'dr-note-bend', 'data-grade': n.grade, 'data-band': bandOf(n.grade) }, svg);
}
/** Shows the note(s) ahead of the car, rebuilt only when they change. */
function paintNote(g) {
  const live = g.mode === 'play' || g.mode === 'ready';
  const now = live ? notesAhead(N.notes, g.progress, g.car.speed, g.track.length, g.track.loop) : [];
  const key = now.map(n => n.s).join();
  if (key === N.key) return;
  N.key = key;
  const box = $('#note');
  box.hidden = !now.length;
  if (!now.length) return;
  box.replaceChildren(...now.map(bendOf));
  const band = { soft: T.bandSoft, medium: T.bandMedium, sharp: T.bandSharp, hairpin: T.bandHairpin };
  const say = n => fmt(n.dir === 'L' ? T.noteL : T.noteR, { b: band[bandOf(n.grade)] }) + (n.tightens ? ', ' + T.noteTight : '');
  box.setAttribute('aria-label', now.map((n, i) => (x => i ? x[0].toLocaleLowerCase() + x.slice(1) : x)(say(n))).join(', ' + T.noteThen + ' '));
}

/* ---------------- Pause (C-6) ---------------- */
/*
 * One pause for ⏸ and for the phone's Back (the owner, 2026-12-02: «exactamente la misma interfaz para
 * pausar, reiniciar o abandonar»): the stage under its dark veil, a tap goes on, «Reiniciar» starts the
 * run over, «Abandonar» gives it up and goes to the cover. Back asks through it
 * (back-guard.js `askWith`): `S.asked` is the guard's answer while it waits.
 */
function answerPause(r) { const a = S.asked; S.asked = null; a?.(r); }
function askByPause(o) {
  // On the cover a Back leaves the page; while the car rolls to the pits, the sheet asks
  if (!$('#screen-play').classList.contains('active')) return true;
  if (!S.g || S.g.mode === 'done') return askLeave(o);
  return new Promise(res => { answerPause(false); pause(); if (!S.paused) return res(false); S.asked = res; });
}
function pause() {
  if (!S.g || S.g.mode === 'done' || S.paused || !$('#screen-play').classList.contains('active')) return;
  S.paused = true;
  // (the 3, 2, 1 is the race's, not the menu's: it stops with the race, and counts again on the way back;
  // the owner, 2026-12-02: it went on over the pause menu)
  cancelCountdown(); S.counting = false;
  input?.release();
  $('#pause').hidden = false;
}
function unpause() {
  if (!S.paused) return;
  S.paused = false;
  $('#pause').hidden = true;
  answerPause(false);
  countdown();
}

/**
 * Out of a paused run to the cover: the run is given up, not kept (the owner, 2026-12-02: «cuando
 * presiono abandonar … no repitas el banner que dice que hay una carrera a medias»). Only a run the page
 * lost (closed, reloaded) is offered there to continue.
 */
function leaveRun() {
  cancelAnimationFrame(S.raf);
  cancelCountdown(); S.counting = false;
  input?.release();
  store.clear();
  S.paused = false; $('#pause').hidden = true;
  answerPause(false);
  showScreen('screen-intro');
  renderResumeSlot(); renderTunedSlot();
}

/* ---------------- Result (C-19) ---------------- */
function finish() {
  const g = S.g;
  const time = E.clock(E.total(g));
  // A clean run faster than the record becomes the ghost (not the autopilot's, nor the test stage's)
  // (with the colour the car raced in: its ghost wears it, here and on other phones; and its design and
  // number, kept with the time on the board so the ranking can show the car: the owner, 2026-12-07)
  const rec = G.recording && !S.auto && !TEST && !CUP && !carChanges().length ? G.rec.ghost(g) : null, run = rec && { ...rec, colour: livery().colour, pattern: livery().pattern, number: livery().number, ...(livery().co ? { co: livery().co } : {}), wk: weekOf(Date.now()) };
  // (the pace driver's ghost is never kept: a first clean run is the player's own record)
  if (better(run, G.own)) G.newRecord = keepGhost(run);
  // On the circuit's board, if better than the player's time there (a profile needed); then the rivals
  // again, for the next run (this one may have passed some)
  // (without one the result says so: testers' times did not reach the board and nobody knew, 2026-12-04)
  if (run) G.board = jugador().then(J => !J?.yo()?.jid ? { noProfile: true }
    : boardSubmit(J, g.track, run).then(async ({ week: took }) => ({ took, rank: took ? (await above(J, g.track, run.time)).rank : null })))
    .catch(() => null).finally(refreshRivals);
  // On Rankings' global table (`drift`, result.js globalEntry): the week's course only, a clean run
  // (the same as the board's), silently: the result already says the run's place on the course's board
  const entry = rankedEntry({ run, trackId: g.track.id, ms: E.total(g), medals: medalsFor(g.track) });
  if (entry) jugador().then(J => J?.yo()?.jid && J.anotar({ juego: GAME_ID, ...entry })).catch(() => {});
  // (with no profile, the run waits: signing in from the result's 🏅 button posts it to Rankings too)
  G.pending = entry && !leerYo() ? entry : null;
  save(true);
  finalStandings(g);
  trackFinish({ ganador: null, detalle: time });
  SFX.win(); vibrate([20, 40, 60]);
  // On a circuit the car rolls on to the pits while the camera swings round, and the result waits for
  // it to stop there; on a special stage the finish table stands over the road a few seconds (the owner,
  // 2026-12-02: «dale un par de segundos de espera… para que el cartel de resumen… se pueda mostrar»).
  // A tap skips either. (The hint and the map step aside: nothing covers the car and the table.)
  S.ending = { t0: performance.now(), still: 0 }; $('#hint').classList.add('fuera'); $('#map').hidden = true;
}

/** After a circuit's finish: the pits' driver has the wheel (finale.js). */
const pitting = g => g.mode === 'done' && !!g.track.pit;

/** The finish's last seconds: the result once the car has stood still by the pits a moment, or at most 10 s on; after a stage, `stage` ms on. */
const ENDING = { settle: 1300, most: 10000, stage: 3000 };
function ending(now) {
  const e = S.ending, g = S.g;
  if (!g.track.pit) { if (now - e.t0 > ENDING.stage) endNow(); return; }
  if (!e.still && parked(g, g.track.pit)) e.still = now;
  if ((e.still && now - e.still > ENDING.settle) || now - e.t0 > ENDING.most) endNow();
}
function endNow() {
  if (!S.ending) return;
  S.ending = null;
  renderResult();
}

function renderResult() {
  const g = S.g;
  // In La Copa or Uno al día the cup shows the result: the run's time and score go to it (cup/games/drift/ui.js)
  if (CUP) { toCup({ done: true, ms: E.total(g), ms80: globalEntry(E.total(g), medalsFor(g.track))?.ms, s: scoreOf(E.total(g), medalsFor(g.track)) ?? 0, grid: squares(sectors(g.track, g.splits, G.par)) || '' }); return; }
  const time = E.clock(E.total(g));
  $('#result-time').textContent = time;
  // The finish: every car's final time and its gap to the winner (none racing but the player: no table)
  const fin = $('#result-final'), order = ST.cars.length > 1 ? finalOrder(g) : [];
  fin.hidden = !order.length;
  // (no title over it and one line a car: the place, the name, the time, the gap; the owner, 2026-12-02)
  // (a podium for the first three, the medal and the time inside each step and the name over it, 2nd · 1st · 3rd;
  // the rest in a ranking's rows: the owner, 2026-12-05, «P1d»)
  const MEDALS = ['🥇', '🥈', '🥉'];
  S.finish = order.map(r => [MEDALS[r.pos - 1] || `${r.pos}`, r.name, finalClock(r.t), finalGap(r.gap)]);
  const step = r => el('div', { class: 'dr-pod-col' + (r.me ? ' yo' : ''), 'data-place': r.pos },
    el('span', { class: 'dr-pod-name' }, r.name),
    el('div', { class: 'dr-pod-step' }, el('span', { class: 'dr-pod-medal', 'aria-hidden': 'true' }, MEDALS[r.pos - 1]), el('span', { class: 'dr-pod-time' }, finalClock(r.t))));
  const top = [order[1], order[0], order[2]].filter(Boolean);
  fin.replaceChildren(...(order.length ? [el('div', { class: 'dr-podium', style: `--cols: ${top.length}` }, ...top.map(step)),
    ...(order.length > 3 ? [el('div', { class: 'rk-lista' }, ...order.slice(3).map(r => el('div', { class: 'rk-fila' + (r.me ? ' yo' : '') },
      el('span', { class: 'rk-puesto' }, `${r.pos}`), el('span', { class: 'rk-nombre' }, el('span', { class: 'rk-n' }, r.name)),
      el('span', { class: 'rk-puntos' }, finalClock(r.t)), el('span', { class: 'dr-final-gap' }, finalGap(r.gap)))))] : [])] : []));
  // The course: its shape and its name over the result (none on the test stage or a day's circuit)
  const course = courseName(g.track.id);
  $('#result-course').hidden = !course;
  $('#result-course-name').textContent = course;
  // The record: a new one, or the one still standing
  const rec = $('#result-ghost');
  // Against a driver's ghost: by how much the run beat it or was beaten
  const vs = G.ghost?.sim ? E.total(g) - G.ghost.time : null;
  const pacer = vs === null ? '' : fmt(vs < 0 ? T.pacerBeat : T.pacerLost, { s: GAP.format(Math.abs(vs) / 1000).replace(/^[+−-]/, '') });
  // (no medal line: the podium's medals are the places, and a time medal beside them read as a contradiction; the owner, 2026-12-05)
  // Against the rivals: the place among them (themselves and the player)
  // (said by the finish table when it is there: the line only where no table shows)
  const place = G.ghosts.length && !order.length ? fmt(T.rivalsPlace, { n: G.ghosts.filter(gh => gh.time < E.total(g)).length + 1, of: G.ghosts.length + 1 }) : '';
  const lines = [pacer, place, G.newRecord ? T.ghostRecord : G.own ? fmt(T.ghostBest, { clock: E.clock(G.own.time) }) : ''].filter(Boolean);
  const paintRec = () => { rec.textContent = lines.join('\n'); rec.hidden = !lines.length; };
  paintRec();
  // The run's place on the circuit's board, once it is there
  const run = S.g;
  G.board?.then(b => {
    if (S.g !== run) return;
    if (b?.took && b.rank) { lines.push(fmt(T.boardRank, { n: b.rank })); paintRec(); }
    // No profile on this phone: the time stays here, and goes up by itself once there is one
    if (b?.noProfile) {
      // The big «🏅 Crear perfil y subir mi tiempo» above the actions;
      // signing in from it puts the run on the course's board (findRivals) and on Rankings
      const slot = $('#save-slot'), entry = G.pending;
      slot.replaceChildren(botonGuardar({ que: 'time', alTocar: () => SFX.tap() })); slot.hidden = false;
      jugador().then(J => { const off = J.escuchar(() => {
        if (!leerYo()) return; off?.();
        if (entry && G.pending === entry) { G.pending = null; J.anotar({ juego: GAME_ID, ...entry }).catch(() => {}); }
        setTimeout(() => { slot.hidden = true; slot.replaceChildren(); }, 2500);
      }); }).catch(() => {});
    }
  });
  // (the stretches against the record go on the share only, its squares; the owner, 2026-12-02)
  const grid = squares(sectors(g.track, g.splits, G.par));
  const shareLines = [fmt(T.shareLine, { time }), ...(grid ? [grid] : [])];
  $('#result-actions').replaceChildren(
    el('button', { class: 'btn btn--yellow', id: 'btn-again', onClick: () => { SFX.tap(); A.wake(); startRun(); } }, T.again),
    botonCompartir({
      rotulo: T.shareRotulo, id: 'btn-share', alTocar: () => SFX.tap(),
      avisos: { copied: C.shareCopied, downloaded: C.shareDownloaded },
      armar: async () => ({ titulo: T.title, url: location.origin + location.pathname, texto: result({ head: { emoji: manifest.emoji, title: T.title, context: T.shareContext }, tagline: taglineLine(manifest.tagline, lang), lines: shareLines }) }),
    }));
  $('#result-exits').replaceChildren(salidasFin('suelto', { lang, raiz: '../' }));
  // Whether this game records scores is the owner's decision 8 (docs/rally/PROGRESS.md, before phase
  // 1.5): until then a run is a game played alone, which the rankings do not count
  finDePartida({ juego: GAME_ID, modo: 'solo', alTocar: () => SFX.tap() });
  confetti();
  showScreen('screen-result');
  if (course) outline($('#result-shape'), g.track);
}

/* ---------------- Start ---------------- */
/** The cover's 🛞 turns on its own axle (emoji-axle.js). */
function wheelAxle() {
  emojiAxle($('#screen-intro .intro-hero .icon'));
}

/** A message to the cup that framed this page (`?cup`): `{ ready }` when the race is up, `{ done, ms, s, grid }` at the finish. */
function toCup(m) { try { parent.postMessage({ drift: true, course: CUP, ...m }, location.origin); } catch (_) { /* not framed */ } }

function init() {
  document.documentElement.lang = lang;
  if (CUP) document.body.classList.add('dr-cup');
  document.title = pageTitle(manifest, lang);
  applyStatic(T);
  $('#lang-slot').append(coverLangToggle());
  $('#sound-slot').append(soundToggle());
  initSound();
  renderHow();
  // The sign-in under the ranking, as every cover: «👤 Entrar» opens it (and the board follows who is in)
  $('#account').append(bloqueJugador({ alTocar: () => SFX.tap() }));
  jugador().then(J => J.escuchar(() => { BD.id = ''; RV.id = ''; refreshRivals(); })).catch(() => {});
  // Instrucciones and Entrar as dialogs behind the lab flag cover-dialogs (C-8)
  // The instructions show the thumb at work on the stage the cover shows (how-demo.js), while they are on the screen
  if (!TEST) howDemo($('#how-demo'), { track: () => { const t = builtOf(stage()); return t.crowds ? t : arm(t); }, view });
  coverWithDialogs($('#screen-intro'), { lang, alTocar: () => SFX.tap() });
  $('#btn-play').addEventListener('click', () => { SFX.tap(); A.wake(); startRun(); });
  // The phone's Back mid-run asks to stay, leave or start over (back-guard.js; the owner, 2026-11-29:
  // «no solamente pueda retomar el juego o salir, sino también reiniciarlo»): a new run on the same stage
  if (!CUP) backGuard().restartWith(() => { if ($('#screen-play').classList.contains('active')) { SFX.tap(); A.wake(); newRun(); } });
  if (!CUP) backGuard().askWith(askByPause);
  $('#pause').addEventListener('pointerdown', ev => { ev.stopPropagation(); unpause(); });
  // ⏸ pauses; while paused, «Reiniciar» starts over and «Abandonar» gives the run up and goes to the cover
  $('#btn-pause').setAttribute('aria-label', T.pauseLabel);
  $('#btn-pause').addEventListener('click', () => { SFX.tap(); pause(); });
  const restart = $('#btn-restart'), leave = $('#btn-leave');
  restart.textContent = C.backGuard.restart;
  leave.textContent = T.quit;
  for (const b of [restart, leave]) b.addEventListener('pointerdown', ev => ev.stopPropagation());
  restart.addEventListener('click', () => { if (S.asked) return answerPause('restart'); SFX.tap(); A.wake(); newRun(); });
  leave.addEventListener('click', () => { SFX.tap(); leaveRun(); });
  // A tap while the car rolls to the pits goes straight to the result
  $('#stage').addEventListener('pointerdown', () => { A.wake(); if (S.ending) endNow(); });
  addEventListener('keydown', () => A.wake());
  // The tuning panel, only with a lab key (core section 12): it pauses the run while open
  const tune = $('#btn-tune');
  tune.setAttribute('aria-label', T.tuneOpen);
  labAccess().then(ok => { tune.hidden = !ok; }).catch(() => {});
  tune.addEventListener('click', () => {
    const was = S.paused;
    S.paused = true; input?.release();
    // (a count under way stops with it; closing the panel counts again)
    if (cancelCountdown()) { S.live = true; S.counting = false; }
    openTuning({ T, view, crowdLab, frameMs: () => S.frameMs, onClose: () => {
      A.recorded(crowdOn(), handfuls);
      S.tuned = S.tuned || isTuned(view); renderTunedSlot(); renderHow();
      // Another stage picked in the panel: a new run on it (the day's, once its pool is here)
      if (S.g && S.track.id !== stage().id) { newRun(); return; }
      // Another view: its scene on a fresh canvas, its own values already in TUNING
      if (S.g && (sc?.kind || '2d') !== view.scene) { sc = sceneFor(view.scene); sc.resize(); }
      // The controls are rebuilt with the panel's thumb travel (the hint stays where it was)
      if (S.g && input) { const gone = $('#hint').classList.contains('fuera'); setControls(); $('#hint').classList.toggle('fuera', gone); }
      S.last = performance.now();
      if (!was) { S.paused = false; if (S.live) countdown(); }
    } });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('pagehide', pause);
  addEventListener('resize', () => sc?.resize());
  renderGhostPick();
  $('#orient-slot').replaceChildren(O.pickRow({ T, onPick: () => SFX.tap() }));
  refreshRivals();
  renderLivery();
  award();
  renderResumeSlot(); renderTunedSlot();
  // In the cup the race starts at once, one run: no cover, no restart, no giving up (the cup's ‹ leaves)
  if (CUP) { $('#btn-restart').hidden = true; $('#btn-leave').hidden = true; newRun(); toCup({ ready: true }); }
}

// The hook for the end-to-end tests (C-14): the run, the autopilot and pause
window.__drift = {
  /** The id of the course a run would play (the week's, or an earlier one picked in the championship's «Circuitos»). */
  get stage() { return stage()?.id; },
  /** The cover's car turning in 3D (garage.js), or null without WebGL. */
  get garage() { return showroom || null; },
  S,
  /** How many crowds the race's sound hears (venues.mjs: none meant a silent crowd, 2026-12-06). */
  get heardCrowds() { return (heard().crowds || []).length; },
  /** Whether this phone has the lab's `drift-crowd` (the crowds heard only then). */
  get crowdLab() { return crowdLab; },
  /** Where the storm gauge's bar was last drawn (CSS px in the stage), for the tests. */
  get stormBox() { return gauge?.box() || null; },
  get g() { return S.g; },
  /** The rivals found for the cover's stage: { rivals: [{ kind, name, t, ghost }], rank, profile } or null while looking. */
  get rivals() { return RV.data; },
  /** How many ghosts the run on screen races. */
  get ghosts() { return G.ghosts.length || (G.ghost ? 1 : 0); },
  /** Each ghost's car colour (livery.js ghostColour). */
  get ghostPaints() { return (G.ghosts.length ? G.ghosts : G.ghost ? [G.ghost] : []).map(ghostColour); },
  /** Each ghost's colour and design, `colour:pattern` (livery.js ghostColour, ghostPattern). */
  get ghostDesigns() { return (G.ghosts.length ? G.ghosts : G.ghost ? [G.ghost] : []).map((gh, i) => `${ghostColour(gh, i)}:${ghostPattern(gh)}`); },
  /** Ghost i's pose at the steps' clock t (ms): past its finish it runs on and fades (null once gone). */
  ghostPose: (i, t) => { const gh = G.ghosts[i] || G.ghost; return gh && S.g ? ghostPose(gh, { ...S.g, t }) : null; },
  /** The standings as shown: [name, place, gap] from the top. */
  get standings() { return [...$('#stand').children].map(li => [li.children[1].textContent, +li.children[0].textContent, li.children[3].textContent, li.children[2].textContent]).sort((a, b) => a[1] - b[1]); },
  /** Looks for the rivals again (after a test wrote the board). */
  refreshRivals: () => { RV.id = ''; refreshRivals(); return RV.busy; },
  /** The values the car drives with now. */
  get tuning() { return { ...E.TUNING }; },
  /** The view on screen: '2d' or '3d' (a phone without WebGL plays 2D whatever it chose). */
  get scene() { return sc ? sc.kind || '2d' : null; },
  /** What the 3D scene shows now: { dirt, fans (there now), ducking, smoke (flare puffs), banners, flashes, chunks }, or null in 2D. */
  get world() { return sc?.stats ? sc.stats() : null; },
  /** The result's finish table: [place, name, time, gap] rows. */
  get finish() { return S.finish || []; },
  /** How many photographers' flashes glow now (cheer.js; 3D only). */
  get flashes() { return sc?.stats?.().flashes ?? 0; },
  /** Where the car's middle is on the screen (CSS px from the stage's top left), or null in 2D. */
  get carAt() { return sc?.carAt ? sc.carAt() : null; },
  /** Where the 3D camera looks from behind the car (rad), or null in 2D. */
  get camAngle() { return sc?.camAngle ? sc.camAngle() : null; },
  /** What the controls read now ({ steer, go, brake, drift }). */
  get input() { return input ? input.read() : null; },
  /** The race's sound now: { running, hz, gear, skid, kerb, crowd, clip, boxer } (audio.js). */
  get audio() { return { ...A.state }; },
  /** What the result measured: { score, marks } (result.js). */
  get result() { return { score: S.g && !TEST ? scoreOf(E.total(S.g), medalsFor(S.g.track)) : null, marks: S.g ? sectors(S.g.track, S.g.splits, G.par) : null }; },
  autopilot(on = true) { S.auto = !!on; },
  pause, unpause,
  /** A new run on the same stage (what the back guard's «Reiniciar» does). */
  restart: () => newRun(),
  /** Another circuit for this race, as the panel's chip picks it (venues.mjs). */
  tryStage(id) { view.stage = id; newRun(); },
  celebrate,
  /** Drives the rest of the run with the autopilot at once, to reach the result fast (look.mjs). */
  drive() {
    const g = S.g;
    if (g.mode === 'ready') g.mode = 'play';
    for (let i = 0; i < 120 * 600 && g.mode !== 'done'; i++) E.step(g, E.autopilot(g));
    g.events.splice(0).forEach(play);
    // And on to the pits at once: the result follows as the car stands there
    for (let i = 0; i < 120 * 20 && pitting(g) && !parked(g, g.track.pit); i++) E.step(g, park(g, g.track.pit));
    g.events.length = 0;
  },
  /** From the countdown's start to control (ms): 3, 2, 1, then «¡A jugar!» and the wheel at once. */
  countdownMs: 3000,
};
init();
wheelAxle();
document.fonts?.ready.then(wheelAxle);
addEventListener('resize', () => wheelAxle());
