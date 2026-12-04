/**
 * Drift: the tuning panel (docs/rally/core.md, section 12). Only with a lab key, never on the cover:
 * the 🔧 at the edge of the stage opens it over a paused run. Sliders for the car's values in TUNING,
 * the thumb's travel, how much road the 2D view shows, the frame time, and «Copiar valores» to paste them
 * back into a PR. It writes nothing but its own key on this phone (TUNING_KEY), and a run with
 * changed values is marked `tuned` (never ranked, once the game has a ranking).
 *
 * It is how a feel round with the owner takes minutes: change, close, drive, open again.
 */
import { el } from '../../assets/js/ui.js';
import { TUNING, DEFAULT_TUNING } from './engine.js';
import { TUNING_KEY } from './rules.js';
import { STAGES, SPECIAL_IDS, VENUE_IDS, DEFAULT_TRACK, TRACKS, courseName } from './tracks.js';
import { MODES, GAS, AUTO_BRAKE, BRAKE_RANGE, SIDE_BASE, SIDE_MAX, EDGE_PUSH, EDGE_RANGE } from './input.js';

/**
 * The view's defaults: 3D is the game (the owner, 2026-11-28); the 2D view from above is its fallback
 * for a phone without WebGL, frozen (decision 27), and the lab's panel still offers it to compare.
 * `ahead` is the road in view around the car in 2D (m), `reach` the thumb's travel for full lock (px),
 * `control` how the thumb steers (input.js MODES: the lab's second way to try, a tester, 2026-12-01),
 * `gas` how the car accelerates (input.js GAS: a finger held, or by itself; a tester, 2026-12-02),
 * `autoBrake` where the brake begins then, a share of the thumb's travel down (the owner, 2026-12-02),
 * `sideBase` the share of the lock a touch gives at once when steering by the car's side (`control: 'side'`),
 * `carUp` how far up the screen the car is raised, % of its height (CAR_UP; the owner, 2026-12-03: «subir la
 * posición del vehículo … para que haya un poquito más de espacio debajo de él para poder poner el pulgar»):
 * the sky gives way, the thumb rests under the car and not over it.
 */
// (by default since 2026-12-03, the owner: «Cómo giras: deslizando · Cómo aceleras: Solo, desde el primer
// toque · Recorrido del pulgar: 40 px»; until then the finger held and 85 px)
export const DEFAULT_VIEW = Object.freeze({ ahead: 70, reach: 40, carUp: 10, stage: DEFAULT_TRACK, scene: '3d', ghost: 'rivals', control: 'drag', gas: 'auto', autoBrake: AUTO_BRAKE, sideBase: SIDE_BASE, edgeBrake: false, edgePush: EDGE_PUSH });
// (what the run is was picked on the cover, the week's circuit or the week's special stage, until the
// owner, 2026-12-02: one course a week, tracks.js `courseFor`; a `course` kept on a phone is dropped below)
/** What the panel offers for `carUp`: from where the car sat until 2026-12-03 (0) to a quarter of the screen up, % and step. */
export const CAR_UP = [0, 24, 2];
/** The two views: from behind the car (scene3d.js, the game) and from above (scene.js, its fallback). */
export const SCENES = ['3d', '2d'];
/**
 * Who the run races, picked on the cover: the record on this phone (the intermediate driver until there
 * is one), or the three rivals just above the player on the circuit's board (rivals.js; the owner,
 * 2026-12-01, «dos opciones de fantasmas»; until then the intermediate or the expert could be picked).
 */
export const GHOSTS = ['mine', 'rivals'];

/**
 * The save's version: 5 since v2's car (one set of values for both views, a thumb's travel of 70 px):
 * an older save keeps its view and loses its values, which were another car's.
 */
const VIEW_VERSION = 7;   // 7 since the default controls changed (2026-12-03): a phone saved before gets them, and the shipped car

/** What the panel offers, with each slider's range and step (docs/rally/v2/handling.md §2). */
const SLIDERS = [
  ['top', 30, 60, 0.5], ['accel', 8, 22, 0.5], ['brake', 15, 40, 1], ['coast', 0, 12, 0.5], ['lat', 14, 32, 0.5],
  ['assist', 0, 3, 0.1], ['scrub', 0, 6, 0.25], ['steerTime', 0.03, 0.3, 0.01], ['gripTime', 0, 0.5, 0.01], ['swapTime', 0, 0.8, 0.01],
  ['driftGrip', 1, 1.8, 0.05], ['driftDrag', 0, 4, 0.25], ['driftAngle', 6, 35, 1], ['autoDrift', 0.5, 1.05, 0.05], ['autoHold', 0.05, 0.6, 0.05], ['autoRate', 0.2, 1, 0.05],
  ['boostTop', 1, 1.6, 0.05], ['boostAccel', 0, 40, 1],
  ['wallMu', 0, 2, 0.1], ['wallFlat', 0, 0.5, 0.01], ['hardLoss', 0, 0.6, 0.05], ['stun', 0, 1, 0.05], ['wallDrag', 0, 8, 0.5],
  ['rampLift', 0.05, 0.3, 0.01],
];

/** The saved values, put into TUNING and returned with the view; an unreadable save is ignored. */
export function loadTuning() {
  let saved = {};
  try { saved = JSON.parse(globalThis.localStorage?.getItem(TUNING_KEY) || '{}') || {}; } catch (_) { saved = {}; }
  const fresh = saved.v >= VIEW_VERSION;
  const view = { ...DEFAULT_VIEW, ...(saved.view || {}) };
  if (!fresh || !Number.isFinite(view.ahead)) view.ahead = DEFAULT_VIEW.ahead;
  if (!fresh || !Number.isFinite(view.reach)) view.reach = DEFAULT_VIEW.reach;
  if (!fresh) { view.gas = DEFAULT_VIEW.gas; view.control = DEFAULT_VIEW.control; }
  if (view.stage !== 'week' && view.stage !== 'day' && !STAGES.includes(view.stage) && !SPECIAL_IDS.includes(view.stage) && !VENUE_IDS.includes(view.stage)) view.stage = DEFAULT_VIEW.stage;
  if (!SCENES.includes(view.scene)) view.scene = DEFAULT_VIEW.scene;
  if (!GHOSTS.includes(view.ghost)) view.ghost = DEFAULT_VIEW.ghost;
  if (!MODES.includes(view.control)) view.control = DEFAULT_VIEW.control;
  if (!GAS.includes(view.gas)) view.gas = DEFAULT_VIEW.gas;
  if (!Number.isFinite(view.sideBase) || view.sideBase < 0 || view.sideBase > SIDE_MAX) view.sideBase = DEFAULT_VIEW.sideBase;
  // (the car's side to turn needs the car accelerating by itself)
  if (view.control === 'side') view.gas = 'auto';
  if (!Number.isFinite(view.carUp) || view.carUp < CAR_UP[0] || view.carUp > CAR_UP[1]) view.carUp = DEFAULT_VIEW.carUp;
  if (!Number.isFinite(view.autoBrake) || view.autoBrake < BRAKE_RANGE[0] || view.autoBrake > BRAKE_RANGE[1]) view.autoBrake = DEFAULT_VIEW.autoBrake;
  if (typeof view.edgeBrake !== 'boolean') view.edgeBrake = DEFAULT_VIEW.edgeBrake;
  if (!Number.isFinite(view.edgePush) || view.edgePush < EDGE_RANGE[0] || view.edgePush > EDGE_RANGE[1]) view.edgePush = DEFAULT_VIEW.edgePush;
  for (const k of Object.keys(view)) if (!(k in DEFAULT_VIEW)) delete view[k];
  Object.assign(TUNING, DEFAULT_TUNING);
  if (fresh) for (const [k, v] of Object.entries(saved.tuning || {})) if (k in DEFAULT_TUNING && Number.isFinite(v) && Number.isFinite(DEFAULT_TUNING[k])) TUNING[k] = v;
  return view;
}

/**
 * The car's values this phone drives with that are not the shipped ones: [{ k, v, d }]. The panel's car
 * sliders sit under a phone's scrolling thumb, and a nudge was kept for good: the owner drove a slower car
 * for a day without knowing (2026-12-02: «los fantasmas sacan ventaja importante en línea recta … voy al
 * máximo de velocidad»). The cover says so (game.js `renderTunedSlot`), the panel marks them, and such a
 * car's runs are not kept nor go on the board.
 */
export const carChanges = () => SLIDERS.map(([k]) => k).filter(k => TUNING[k] !== DEFAULT_TUNING[k]).map(k => ({ k, v: TUNING[k], d: DEFAULT_TUNING[k] }));
/** Back to the shipped car (the controls and the view as they are). */
export function resetCar(view) { Object.assign(TUNING, DEFAULT_TUNING); save(view); }

/** Whether any value differs from the shipped one. */
export const isTuned = view => Object.keys(DEFAULT_TUNING).some(k => TUNING[k] !== DEFAULT_TUNING[k])
  || Object.keys(DEFAULT_VIEW).some(k => k !== 'scene' && k !== 'ghost' && k !== 'control' && k !== 'gas' && k !== 'autoBrake' && k !== 'sideBase' && k !== 'edgeBrake' && k !== 'edgePush' && k !== 'carUp' && view[k] !== DEFAULT_VIEW[k]);

/** Keeps the panel's values and the view on this phone. */
export function save(view) {
  const tuning = Object.fromEntries(Object.keys(DEFAULT_TUNING).filter(k => TUNING[k] !== DEFAULT_TUNING[k]).map(k => [k, TUNING[k]]));
  try { globalThis.localStorage?.setItem(TUNING_KEY, JSON.stringify({ v: VIEW_VERSION, tuning, view })); } catch (_) { /* private mode: lasts this visit */ }
}

/**
 * Opens the panel. `view` is changed in place; `frameMs()` reads the last frame time; `onClose` runs
 * when it closes.
 */
export function openTuning({ T, view, frameMs, onClose = () => {} }) {
  document.querySelector('#tuning-layer')?.remove();
  const rows = [];
  // The stage: a new one starts a new run on it when the panel closes (the owner's track ideas, 2026-11-27)
  // The circuit: this week's (the default, the one everyone drives), or any of the pool to try it
  const stages = el('div', { class: 'chips', role: 'group', 'aria-label': T.tuneStage });
  // Each circuit's weather, as the scene draws it (scenery.js SETTINGS, scene3d.js SKY): a sunny meadow,
  // a burnt forest at sunset, a plain at night (the owner, 2026-11-29: «distintos circuitos que tienen
  // asignados ciertos climas y reflejados en cómo se ve… en el testeo solo deba elegir la etapa»)
  const EMOJI = { meadow: '☀️', forest: '🌅', plain: '🌙', desert: '🏜️', lakes: '🏞️', city: '🌃', woods: '🌲', island: '🏝️' };
  // (a special stage, a road from A to B: its flag before its weather)
  const label = id => id === 'week' ? T.stageWeek : id === 'day' ? T.stageDay : VENUE_IDS.includes(id) ? `${EMOJI[TRACKS[id].setting]} ${courseName(id)}` : TRACKS[id].name ? `🏝️ ${TRACKS[id].name}` : SPECIAL_IDS.includes(id) ? `🚩${EMOJI[TRACKS[id].setting]} ${Number(id.slice(2))}` : `${EMOJI[TRACKS[id].setting]} ${Number(id.slice(1))}`;
  const paintStages = () => stages.replaceChildren(...['week', 'day', ...VENUE_IDS, 'mercer', ...STAGES.filter(id => id !== 'mercer'), ...SPECIAL_IDS].map(m =>
    el('button', { type: 'button', class: 'chip-btn' + (view.stage === m ? ' on' : ''), 'aria-pressed': String(view.stage === m), onClick: () => { view.stage = m; save(view); paintStages(); } }, label(m))));
  paintStages();
  // The view: 3D (the game) or 2D from above (its fallback); the car is the same in both
  const scenes = el('div', { class: 'seg', role: 'group', 'aria-label': T.sceneLabel });
  const paintScenes = () => scenes.replaceChildren(...SCENES.map(k => el('button', {
    type: 'button', class: view.scene === k ? 'on' : '', 'aria-pressed': String(view.scene === k), 'data-scene': k,
    onClick: () => { view.scene = k; save(view); paintScenes(); },
  }, k === '3d' ? T.scene3d : T.scene2d)));
  paintScenes();
  // How the thumb steers: sliding it from where it landed (the game's), or where it is across the stage (to try)
  const modes = el('div', { class: 'seg', role: 'group', 'aria-label': T.controlLabel });
  const paintModes = () => modes.replaceChildren(...MODES.map(k => el('button', {
    type: 'button', class: view.control === k ? 'on' : '', 'aria-pressed': String(view.control === k), 'data-control': k,
    // (the car's side needs the car accelerating by itself: picking it picks that too)
    onClick: () => { view.control = k; if (k === 'side') view.gas = 'auto'; save(view); paintModes(); paintGas(); },
  }, k === 'point' ? T.controlPoint : k === 'side' ? T.controlSide : T.controlDrag)));
  paintModes();
  // How the car accelerates: a finger held down (the game's), or by itself from the first touch (to try)
  const gases = el('div', { class: 'seg', role: 'group', 'aria-label': T.gasLabel });
  const paintGas = () => gases.replaceChildren(...GAS.map(k => el('button', {
    type: 'button', class: view.gas === k ? 'on' : '', 'aria-pressed': String(view.gas === k), 'data-gas': k,
    // (held, the car's side would turn the whole time: back to sliding the thumb)
    onClick: () => { view.gas = k; if (k === 'hold' && view.control === 'side') view.control = 'drag'; save(view); paintGas(); paintModes(); },
  }, k === 'auto' ? T.gasAuto : T.gasHold)));
  paintGas();
  // How the thumb brakes: sliding down (the game's), or turning all the way to a side (to try, the owner 2026-12-04)
  const brakes = el('div', { class: 'seg', role: 'group', 'aria-label': T.brakeLabel });
  const paintBrakes = () => brakes.replaceChildren(...[false, true].map(k => el('button', {
    type: 'button', class: view.edgeBrake === k ? 'on' : '', 'aria-pressed': String(view.edgeBrake === k), 'data-edge-brake': String(k),
    onClick: () => { view.edgeBrake = k; save(view); paintBrakes(); },
  }, k ? T.brakeEdge : T.brakeDown)));
  paintBrakes();

  // (a car value not the shipped one shows it beside, «38 (44)», and its row is marked)
  const shown = r => r.d === undefined || r.get() === r.d ? String(r.get()) : `${r.get()} (${r.d})`;
  const paint = () => {
    rows.forEach(r => { r.input.value = r.get(); r.out.textContent = shown(r); r.row.classList.toggle('cambiado', r.d !== undefined && r.get() !== r.d); });
    const n = carChanges().length;
    carSum.textContent = n ? T.tuneCarChanged.replace('{n}', n) : T.tuneCar;
  };
  const slider = (label, get, set, min, max, stepBy, d) => {
    const out = el('output', { class: 'dr-tune-value' });
    const input = el('input', { type: 'range', min, max, step: stepBy, value: get(), 'aria-label': label });
    input.addEventListener('input', () => { set(Number(input.value)); save(view); paint(); });
    const row = el('label', { class: 'dr-tune-row' }, el('span', { class: 'dr-tune-name' }, label, out), input);
    rows.push({ input, out, get, d, row });
    return row;
  };
  const carUp = slider(T.tuneCarUp, () => view.carUp, v => { view.carUp = v; }, CAR_UP[0], CAR_UP[1], CAR_UP[2]);
  const ahead = slider(T.tuneAhead, () => view.ahead, v => { view.ahead = v; }, 70, 160, 5);
  const reach = slider(T.tuneReach, () => view.reach, v => { view.reach = v; }, 25, 140, 5);
  // Where the brake begins with the car accelerating by itself, as a share of the travel down (0.3: as with the finger held)
  const sideBase = slider(T.tuneSideBase, () => view.sideBase, v => { view.sideBase = v; }, 0, SIDE_MAX, 0.05);
  const autoBrake = slider(T.tuneAutoBrake, () => view.autoBrake, v => { view.autoBrake = v; }, BRAKE_RANGE[0], BRAKE_RANGE[1], 0.05);
  const edgePush = slider(T.tuneEdgePush, () => view.edgePush, v => { view.edgePush = v; }, EDGE_RANGE[0], EDGE_RANGE[1], 5);
  const cars = SLIDERS.map(([k, min, max, s]) => slider(k, () => TUNING[k], v => { TUNING[k] = v; }, min, max, s, DEFAULT_TUNING[k]));
  // The car's values folded away, out of a scrolling thumb's reach (open when one is changed)
  const carSum = el('summary', { class: 'dr-tune-name' });
  const car = el('details', { class: 'dr-tune-car', id: 'tune-car', ...(carChanges().length ? { open: true } : {}) }, carSum, ...cars);

  const frame = el('p', { class: 'muted dr-tune-frame' });
  const tick = setInterval(() => { frame.textContent = T.tuneFrame.replace('{ms}', frameMs().toFixed(1)); }, 250);
  const copy = el('button', { type: 'button', class: 'btn btn--cyan btn--sm', onClick: async () => {
    const text = JSON.stringify({ tuning: { ...TUNING }, view }, null, 2);
    try { await navigator.clipboard.writeText(text); copy.textContent = T.tuneCopied; } catch (_) { copy.textContent = text.length + ' …'; }
  } }, T.tuneCopy);
  const defaults = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onClick: () => {
    Object.assign(TUNING, DEFAULT_TUNING); Object.assign(view, DEFAULT_VIEW, { scene: view.scene, control: view.control, gas: view.gas, autoBrake: view.autoBrake, sideBase: view.sideBase, edgeBrake: view.edgeBrake, edgePush: view.edgePush, carUp: view.carUp }); save(view);
    paint();
  } }, T.tuneDefaults);

  const close = () => { clearInterval(tick); layer.remove(); removeEventListener('keydown', onKey); onClose(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  const sheet = el('div', { class: 'hoja dr-tune', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tuning-title' },
    el('div', { class: 'hoja-cabeza' }, el('h3', { id: 'tuning-title' }, T.tuneTitle),
      el('button', { type: 'button', class: 'icon-btn', 'aria-label': T.tuneClose, id: 'btn-tune-close', onClick: close }, '✕')),
    frame,
    el('p', { class: 'dr-tune-name' }, T.tuneStage), stages,
    el('p', { class: 'dr-tune-name' }, T.sceneLabel), scenes, carUp,
    el('p', { class: 'dr-tune-name' }, T.controlLabel), modes,
    el('p', { class: 'dr-tune-name' }, T.gasLabel), gases,
    el('p', { class: 'dr-tune-name' }, T.brakeLabel), brakes, edgePush,
    el('p', { class: 'dr-tune-name' }, T.tuneControls), reach, autoBrake, sideBase,
    ahead,
    car,
    el('div', { class: 'btn-row' }, copy, defaults));
  paint();
  const layer = el('div', { class: 'hoja-capa', id: 'tuning-layer' }, el('div', { class: 'hoja-fondo', onClick: close }), sheet);
  document.body.append(layer);
}
