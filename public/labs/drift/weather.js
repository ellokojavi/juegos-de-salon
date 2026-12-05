/**
 * The weather (the owner, 2026-12-04: «features random de clima … No ralentizan al auto pero cambian el
 * aspecto de la carrera»): each race rolls one, and it only changes the look, never the engine.
 *
 * A weather is: `fog` (the fog's start and end scaled by it: lower, the world closes in), `tint` and `mix`
 * (the sky and the horizon pulled towards a grey or a warm haze), `dark` (the light dimmed), `hide` (how
 * much the far mountains fade into it), `wet` (the road's shine) and `drops` (rain streaks round the camera).
 */
export const WEATHERS = Object.freeze({
  clear: { fog: 1, tint: null, mix: 0, dark: 1, hide: 0, wet: 0, drops: 0 },
  drizzle: { fog: 0.8, tint: '#9aa4b0', mix: 0.3, dark: 0.9, hide: 0.35, wet: 0.35, drops: 70 },
  rain: { fog: 0.55, tint: '#6f7a8a', mix: 0.6, dark: 0.75, hide: 0.7, wet: 0.7, drops: 220 },
  mist: { fog: 0.32, tint: '#d4d9de', mix: 0.75, dark: 0.92, hide: 0.9, wet: 0.15, drops: 0 },
  humid: { fog: 0.5, tint: '#e8d6a8', mix: 0.6, dark: 0.95, hide: 0.7, wet: 0.25, drops: 0 },
});
export const WEATHER_IDS = Object.keys(WEATHERS);
/** How often each comes up: clear a third of the races, the rest shared. */
const ODDS = [['clear', 0.34], ['drizzle', 0.17], ['rain', 0.17], ['mist', 0.16], ['humid', 0.16]];

/** A weather for one race; `pick` forces one (the panel), else the dice. */
export function rollWeather(pick = 'random', rnd = Math.random) {
  if (WEATHERS[pick]) return pick;
  let r = rnd();
  for (const [id, p] of ODDS) { if ((r -= p) < 0) return id; }
  return 'clear';
}

const mixHex = (a, b, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/** The setting's sky as this weather leaves it (a new object; the setting's own is kept). */
export function weatherSky(sky, id) {
  const w = WEATHERS[id] || WEATHERS.clear;
  if (!w.tint) return sky;
  return {
    ...sky,
    top: mixHex(sky.top, w.tint, w.mix),
    low: mixHex(sky.low, w.tint, Math.min(1, w.mix * 1.2)),
    fog: [sky.fog[0] * w.fog * 0.6, sky.fog[1] * w.fog],
    dark: (sky.dark || 1) * w.dark,
  };
}
