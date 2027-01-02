/**
 * Drift: the stages, as data (docs/rally/v2/handling.md §6). A stage is a list of pieces the engine
 * expands into a centreline (`buildTrack` in engine.js); nothing here is computed.
 *
 *   ['S', length]                 a straight, in metres
 *   ['L', radius, degrees]        an arc turning left
 *   ['R', radius, degrees]        an arc turning right
 *
 * A circuit's pieces turn 360° to the left (anticlockwise) or to the right (clockwise: every other one
 * of a pool, since 2026-12-01).
 *
 * and, on top of the pieces:
 *
 *   gates: n                      the lines a lap is cut by, evenly spaced (the last is the finish)
 *   ramps: [{ s }]                a ramp across the road at `s` m
 *   loop: true                    a closed circuit: the pieces turn 360° and end where they start, and
 *                                 the finish is the start line; raced `laps` times
 *   setting                       its scenery and weather (scenery.js)
 *   narrow: [{ s, len }]          a bridge: the road closes to 8 m round `s` m (engine.js NARROW)
 *   fords: [{ s }]                water across the road at `s` m: it drags the car that wades it
 *   runout: n                     on an open stage, the road kept past the finish to stop on, m
 *
 * The real ones are circuits raced three times, about 26 s a lap, generated with their standards by
 * tools/generators/drift-tracks.mjs into circuits.js, one a week for everyone (decision 7); a one-off race
 * takes any course at random (`randomCourse`, 2026-12-05; the day's pool of decision 20 went). Only the three-line test stage (the e2e script, `?test`)
 * is written by hand. (Forks, surfaces and boost pads left with v2; narrow stretches came back as bridges, 2026-12-01.)
 */
import { CIRCUITS } from './circuits.js';
import { MERCER } from './mercer.js';
import { SPECIALS } from './specials.js';
import { VENUE_CIRCUITS } from './circuits-venues.js';
import { ZONA_SEMANA } from '../assets/js/records.js';

export const TRACKS = {
  ...Object.fromEntries(CIRCUITS.map(c => [c.id, c])),
  // The special stages (the rally turn, 2026-12-01): a road from A to B, raced once, a trial in the lab
  ...Object.fromEntries(SPECIALS.map(c => [c.id, c])),
  // The venues (the owner, 2026-12-04): one circuit each of the desert, the lakes, the city and the woods,
  // drawn by its own profile (profiles.js); in the lab only, from the 🔧 panel
  ...Object.fromEntries(VENUE_CIRCUITS.map(c => [c.id, c])),
  // Traced from a real shore (the owner, 2026-11-28): tools/generators/drift-mercer.mjs
  mercer: MERCER,
  // About 9 seconds for the autopilot: three lines, two gentle bends
  test: {
    id: 'test', gates: 3, setting: 'meadow',
    pieces: [['S', 50], ['R', 60, 45], ['S', 40], ['L', 50, 60], ['S', 70]],
    ramps: [{ s: 200 }],
  },
};

/** The weekly rotation: the generated pool, in its order. */
export const ROTATION = CIRCUITS.map(c => c.id);

/** The circuits the lab's 🔧 panel offers: the pool, then the traced ones (the test stage is only for `?test`). */
export const STAGES = [...ROTATION, MERCER.id];

/** The venues' circuits (the lab's 🔧 panel only: not in the rotation, no week races them yet). */
export const VENUE_IDS = VENUE_CIRCUITS.map(c => c.id);

/** The day of a moment, counted from 1970, as it is where the Rankings' week starts (`ZONA_SEMANA`, records.js). */
export function dayOf(ms, tz = ZONA_SEMANA) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(ms)).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day) / 864e5;
}

/** Where a Derrape week turns (the owner, 2026-12-05: «la hora de lanzamiento de una nueva pista es hora Pacific»). */
export const WEEK_ZONE = 'America/Los_Angeles';
/**
 * The moment the weeks start on Sunday at midnight Pacific (the owner, 2026-12-05: «cada medianoche … de un
 * domingo aparece una pista nueva»): Sunday 2026-12-06, 00:00 Pacific (08:00 UTC). Until then weeks started
 * on Monday at midnight in the Rankings' zone (`ZONA_SEMANA`); the numbering goes on with no gap and no week
 * counted twice (the Monday week of 2026-11-30 is the one before the first Sunday week).
 */
export const SUNDAY_WEEKS = Date.UTC(2026, 11, 6, 8);
/** The week of a moment, counted from 1970: from Sunday at midnight Pacific (`SUNDAY_WEEKS`), Monday in Chile before it. */
export const weekOf = ms => ms >= SUNDAY_WEEKS
  ? Math.floor((dayOf(ms, WEEK_ZONE) + 4) / 7)   // 1970-01-01 was a Thursday
  : Math.floor((dayOf(ms, ZONA_SEMANA) + 3) / 7);
/** Days until the next week's course (1 on Saturday, 7 on Sunday, Pacific): the cover's «Nuevo circuito en X días». */
export const daysToNextWeek = ms => 7 - ((dayOf(ms, WEEK_ZONE) + 4) % 7);

/** The special stages, in their order: each one a week of the rotation (`WEEKS`), and each one in the 🔧 panel. */
export const SPECIAL_IDS = SPECIALS.map(c => c.id);

/**
 * What everyone races, week by week (the owner, 2026-12-02: «cada carrera, cada circuito o pista se
 * desplegará una vez por semana y será de dificultad y complejidad similar»): one course a week, no
 * choice on the cover; the circuits in their order with a special stage after every four. Every one
 * takes the simulated expert about as long (a stage is as long as a circuit's two laps), so a week's
 * times compare with another's (engine.test.mjs holds them within a band).
 */
export const WEEKS = ROTATION.flatMap((id, i) => i % 4 === 3 && SPECIAL_IDS[(i - 3) / 4] ? [id, SPECIAL_IDS[(i - 3) / 4]] : [id]);
/**
 * Where the rotation stands: the week it began (2026-12-02) kept the circuit it already had, c07; and the
 * first Sunday week (2026-12-06 to 12, the launch's) races c07 again, a whole week for everyone (the owner,
 * 2026-12-05: «al estrenarse el juego sea una pista que esté disponible por una semana»), so the
 * rotation goes on one later from there.
 */
const SHIFT = 7;
const FIRST_SUNDAY_WEEK = weekOf(SUNDAY_WEEKS);

/** The n-th of a list, round and round. */
const turn = (n, list) => list[((n % list.length) + list.length) % list.length];

/** The course everyone races in the week of `ms` (decision 7: one a week, the rotation in turn): a circuit or a special stage. */
export const courseFor = ms => { const w = weekOf(ms); return turn(w + SHIFT - (w >= FIRST_SUNDAY_WEEK ? 1 : 0), WEEKS); };
/**
 * Days until the course changes: the cover's «Nuevo circuito en X días». Not the next week's turn but the
 * next different course: the launch week races c07 again, and the cover said «1 day» on its eve (2026-12-05).
 */
export const daysToNextCourse = ms => {
  let d = daysToNextWeek(ms);
  while (d < 400 && courseFor(ms + d * 864e5) === courseFor(ms)) d += 7;
  return d;
};
/**
 * Milliseconds until the course changes (at midnight Pacific, the day `daysToNextCourse` counts to, found to the
 * millisecond): under a day the cover counts it in hours (the owner,
 * 2026-12-12: «cuando quedan menos de 24 horas … cambia de un día a el número de horas faltantes»).
 */
export const msToNextCourse = ms => {
  const d = daysToNextCourse(ms), target = dayOf(ms, WEEK_ZONE) + d;
  let lo = ms, hi = ms + d * 864e5 + 3 * 36e5;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (dayOf(mid, WEEK_ZONE) >= target) hi = mid; else lo = mid; }
  return hi - ms;
};

/**
 * A course for a one-off race (La Copa, Uno al día, Duels): any of them at random, with no rule to it (the owner,
 * 2026-12-05: «podemos simplemente elegir aleatoriamente un circuito»). `rnd` is the race's own seeded random,
 * so everyone in it gets the same course.
 */
export const COURSES = [...STAGES, ...VENUE_IDS, ...SPECIAL_IDS];
export const randomCourse = (rnd = Math.random) => COURSES[Math.floor(rnd() * COURSES.length) % COURSES.length];

/**
 * Each course's name, as the cover says it («Esta semana: Mercer Island»; the owner, 2026-12-02). A place's
 * name, the same in every language: the circuits and stages are made up, named for their land (meadow,
 * forest, plain at dusk); mercer is traced from a real shore, Mercer Island's, and named Isla Mercenario (the
 * owner, 2026-12-12: «renómbralo a Isla Mercenario»; its id stays `mercer`, kept in the players' records).
 */
export const COURSE_NAMES = {
  c01: 'Los Prados', c02: 'Bosque Alto', c03: 'Llano Rojo', c04: 'Valle Verde', ss01: 'Cuesta del Viento',
  c05: 'Pinar Hondo', c06: 'Pampa Seca', c07: 'Lomas Suaves', c08: 'Quebrada Oscura', ss02: 'Paso del Bosque',
  c09: 'Llanura del Sol', c10: 'Campo Abierto', c11: 'Los Coigües', c12: 'Pampa del Ocaso', ss03: 'Ruta del Ocaso',
  mercer: 'Isla Mercenario',
  v01: 'Médanos del Alba', v02: 'Lago Dorado', v03: 'Barrio Neón', v04: 'Los Robles',
};
/** A course's name; a day's circuit or the test stage, none. */
export const courseName = id => COURSE_NAMES[id] || '';

/** The stage a run plays without a choice: this week's course. */
export const DEFAULT_TRACK = 'week';
