/**
 * Drift: how hard a course is to drive (the owner, 2026-12-04: «Comprueba que todas las pistas sean
 * equivalentes en dificultad, particularmente no solo por tiempo, sino también por gravedad de curvas … el
 * derrape es parte crítica del desarrollo de la habilidad del jugador»). The medals (medals.js) make a time
 * worth the same anywhere; this holds the road itself to the same demand, so a player learns to drift on
 * every course and none is a motorway or a wall to bounce off.
 *
 *   tight    bends a minute a driver must brake or drift for: the pace notes graded 1 (red, under 42 m)
 *            and 2 (sharp, under 55 m), every lap, over the expert's race time
 *   drift    the share of the expert's race spent drifting (%)
 *   turbos   turbos the intermediate fires a minute (drifts held long enough to pay)
 *   hits     the intermediate's hits on the barrier a minute (scrapes and crashes)
 *
 * BAND is what the 15 courses of the rally turn measure (the week's 12 circuits and the 3 special stages,
 * 2026-12-04: tight 3.0 to 9.0, drift 55 to 69 %, turbos 5.8 to 9.6, hits 2.3 to 5.7), with a little room.
 * Every course of the 🔧 panel keeps inside it (tools/generators/drift-difficulty.test.mjs), and the generators
 * draw the venues and the island to it. A tool, not the game's: no page loads it (the game plays the courses
 * it measures).
 */
import * as E from '../../public/labs/drift/engine.js';
import { paceNotes } from '../../public/labs/drift/notes.js';
import { LEVELS, driver } from '../../public/labs/drift/pacer.js';

export const BAND = { tight: [1.2, 9.5], drift: [52, 76], turbos: [3, 11.5], hits: [1.2, 6.5] };   // (turbos from 4.5 since the stronger pads, 2026-12-05: a pad's push shortens the drifts that pay)
/** Races each level drives to measure a course (fixed seeds: the same numbers on every machine). */
export const RACES = 3;

/** A level's races of `track`: mean time (s), drifting time (s), turbos, hits. */
function races(track, level, n, tag) {
  const out = { t: 0, drifting: 0, turbos: 0, hits: 0 };
  for (let r = 0; r < n; r++) {
    const drive = driver(LEVELS[level], { seed: `${tag}:${level}:${track.id}:${r}` }), g = E.newGame({ track });
    for (let i = 0; i < 120 * 300 && g.mode !== 'done'; i++) {
      E.step(g, drive(g));
      if (g.car.drifting) out.drifting += E.STEP;
      for (const e of g.events) { if (e.type === 'turbo') out.turbos++; else if (e.type === 'crash' || e.type === 'scrape') out.hits++; }
      g.events.length = 0;
    }
    out.t += g.t / 1000;
  }
  for (const k of Object.keys(out)) out[k] /= n;
  return out;
}

/** The pace notes a lap reads, by grade: { 1: n, 2: n, … }. */
export function gradesOf(track) {
  const by = {};
  for (const n of paceNotes(track)) by[n.grade] = (by[n.grade] || 0) + 1;
  return by;
}

/** A built track's difficulty: { tight, drift, turbos, hits, time } (see the header). */
export function difficultyOf(track, { n = RACES, tag = 'difficulty' } = {}) {
  const ex = races(track, 'expert', n, tag), im = races(track, 'intermediate', n, tag);
  const by = gradesOf(track), laps = track.laps || 1;
  const r1 = x => Math.round(x * 10) / 10;
  return {
    tight: r1(((by[1] || 0) + (by[2] || 0)) * laps / (ex.t / 60)),
    drift: Math.round(ex.drifting / ex.t * 100),
    turbos: r1(im.turbos / (im.t / 60)),
    hits: r1(im.hits / (im.t / 60)),
    time: r1(ex.t),
  };
}

/**
 * What of `d` falls outside BAND, as text (empty when it all keeps inside); `margin` narrows each range by that
 * share of its width at both ends (the generator draws to 0.15, so a course is not left on the band's edge).
 */
export const outside = (d, margin = 0) => Object.entries(BAND).map(([k, [a, b]]) => [k, a + (b - a) * margin, b - (b - a) * margin])
  .filter(([k, a, b]) => d[k] < a || d[k] > b).map(([k, a, b]) => `${k} ${d[k]} not in ${+a.toFixed(1)}…${+b.toFixed(1)}`);
