// The clips of the «Otro juego» card under a result (public/assets/js/next-game.js, lab flag next-game-card).
//
// Nothing is recorded for this: each one is cut from a clip of real play the site already carries (the home page's
// turning icons, the welcome, the launches), framed for the right half of the card: a wide picture (15:8) whose action
// sits left of the middle and above the «Probar» button, since the card's text fades over its left edge and the button
// covers its bottom right corner. About five seconds, silent; the end dissolves into the start, so it loops with no jump.
//
// Usage: node marketing/splash/next-clips.mjs [id …]     (needs ffmpeg; no id: all of them)
//
// A game's row: `src` the clip (in public/assets/splash/), `t` where the take starts and `d` how long it lasts (s),
// `w` how much of the picture's width is kept (%), `a` and `b` the point the frame is centred on (% of the picture)
// at the start and the end: the camera only glides, it never zooms (calm, no push-ins); `rate` slows the play down.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_GAMES } from '../../public/assets/js/games.js';
import { clipName } from '../../public/assets/js/next-game.js';

const DIR = fileURLToPath(new URL('../../public/assets/splash/', import.meta.url));
export const SIZE = [480, 256];
/** How long the end takes to dissolve into the start (s). */
const FADE = 0.4;

export const TAKES = {
  aletazo: { src: 'flap-play-teaser', t: 0.4, w: 62, a: [31, 42] },
  stick: { src: 'shinobi', t: 1, d: 6, w: 72, a: [36, 56] },
  drift: { src: 'drift-launch-2', t: 8, w: 100, a: [50, 62] },
  croc: { src: 'croc-es', t: 5, w: 80, a: [50, 66] },
  zip: { src: 'zip', t: 1.6, d: 5.6, w: 90, a: [58, 66], b: [50, 58] },
  stack: { src: 'babel', t: 3, d: 5.4, w: 72, a: [52, 54] },
  microgames: { src: 'microgames-teaser', t: 1, d: 6, w: 82, a: [52, 58] },
  memory: { src: 'memory', t: 5.6, d: 6, w: 92, a: [50, 38] },
  wobbles: { src: 'wobbles-es', t: 0.2, w: 78, a: [50, 72] },
  tango: { src: 'tango', t: 0.8, d: 6, w: 88, a: [50, 24], b: [50, 32] },
  reinas: { src: 'queens', t: 1, d: 6, w: 88, a: [52, 26], b: [54, 40] },
  pintaminas: { src: 'paint-mines-play', t: 1, d: 6, w: 88, a: [48, 24], b: [46, 30] },
  agentes: { src: 'agents-es', t: 0.4, w: 92, a: [50, 60] },
  loteo: { src: 'plots-play', t: 1, d: 6, w: 94, a: [54, 27], b: [54, 44] },
  photon: { src: 'photon-win', t: 2, d: 6, w: 90, a: [54, 40], b: [54, 46] },
  'double-up': { src: 'double-up-play', t: 0.6, d: 6, w: 96, a: [52, 66], b: [52, 72] },
  hue: { src: 'hue-play', t: 1.9, d: 5.6, w: 76, a: [53, 79], b: [53, 80] },
  sudoku: { src: 'sudoku-play', t: 0.6, d: 6.5, w: 96, a: [50, 26] },
  letras: { src: 'word-es', t: 0, d: 6, w: 72, a: [50, 18] },
  puentes: { src: 'bridges', t: 6.4, d: 5.4, rate: 0.6, w: 80, a: [42, 50], b: [60, 50] },
  rutas: { src: 'routes-play', t: 0.4, d: 6, w: 94, a: [50, 40] },
  dominorama: { src: 'dominorama-play', t: 0.4, d: 6, w: 100, a: [50, 32], b: [50, 48] },
  desenredo: { src: 'untangle', t: 0.4, d: 6, w: 100, a: [50, 44] },
  donde: { src: 'where-es', t: 1.2, d: 5, w: 100, a: [50, 44] },
  anio: { src: 'year-es', t: 0, d: 2.8, rate: 0.5, w: 84, a: [50, 46] },
  ahorcado: { src: 'hangman-draw-es', t: 0.2, d: 6, w: 34, a: [17, 20] },
  'toque-y-fama': { src: 'bulls-and-cows', t: 0, d: 6, w: 72, a: [50, 19] },
  'batalla-naval': { src: 'battleship-hit', t: 0, d: 4.2, w: 66, a: [62, 70] },
  'linea-de-tiempo': { src: 'timeline-drag-es', t: 1, d: 6, w: 92, a: [50, 32], b: [50, 58] },
  dudo: { src: 'liars-dice-smooth', t: 0, d: 4.6, w: 74, a: [50, 29] },
  generala: { src: 'generala', t: 0.2, d: 6, w: 88, a: [50, 24] },
};

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();

/** Cuts one game's clip and its still (the picture a phone that asks for less motion keeps). */
export function cut(id) {
  const k = TAKES[id], game = ALL_GAMES.find(g => g.id === id);
  const src = `${DIR}${k.src}.mp4`, out = `${DIR}next/${clipName(game)}`;
  const [W, H, fps, dur] = run('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'csv=p=0', src])
    .trim().split(/[\n,]+/).map(x => (x.includes('/') ? x.split('/').reduce((a, b) => a / b) : Number(x)));
  const rate = k.rate || 1, d = Math.min(k.d || 5, (dur - k.t) / rate - FADE - 0.05);
  const w = 2 * Math.round(W * k.w / 200), h = Math.min(H, 2 * Math.round(w * SIZE[1] / SIZE[0] / 2));
  const [a, b] = [k.a, k.b || k.a];
  // The frame's corner: from a to b, eased at both ends, never past the picture's edge
  const e = `(0.5-0.5*cos(PI*min(1\\,t/${d.toFixed(2)})))`;
  const at = (i, size, side) => { const f = p => Math.max(0, Math.min(size - side, size * p[i] / 100 - side / 2)); return `${f(a).toFixed(1)}+${(f(b) - f(a)).toFixed(1)}*${e}`; };
  mkdirSync(`${DIR}next`, { recursive: true });
  const graph = `[0:v]setpts=(PTS-STARTPTS)/${rate},fps=${Math.min(30, Math.round(fps))},crop=${w}:${h}:'${at(0, W, w)}':'${at(1, H, h)}',scale=${SIZE[0]}:${SIZE[1]}:flags=lanczos,setsar=1,split[p][q];`
    + `[p]trim=${FADE}:${(d + FADE).toFixed(2)},setpts=PTS-STARTPTS[main];[q]trim=0:${FADE},setpts=PTS-STARTPTS[head];`
    + `[main][head]xfade=transition=fade:duration=${FADE}:offset=${(d - FADE).toFixed(2)},format=yuv420p[v]`;
  run('ffmpeg', ['-v', 'error', '-y', '-ss', String(k.t), '-t', String((d + FADE + 0.1) * rate), '-i', src, '-filter_complex', graph, '-map', '[v]', '-an', '-c:v', 'libx264', '-crf', '29', '-preset', 'veryslow', '-movflags', '+faststart', `${out}.mp4`]);
  run('ffmpeg', ['-v', 'error', '-y', '-ss', (d * 0.45).toFixed(2), '-i', `${out}.mp4`, '-frames:v', '1', '-q:v', '5', `${out}.jpg`]);
  return `${id}: ${Math.round(statSync(`${out}.mp4`).size / 1024)} KB, ${d.toFixed(1)} s`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2);
  for (const id of ids.length ? ids : Object.keys(TAKES)) console.log(cut(id));
}
