/**
 * The hour of the day (the owner, 2026-12-04: «el circuito tiene que corresponder a la hora local del reloj
 * del jugador … si son las 9 de la noche, el circuito de Lomas debe ser presentado de noche … dar un poco de
 * variedad visual a un circuito que es idéntico»): the sky and the light follow the player's own clock. Only
 * the look, never the engine, as the weather (weather.js), which is laid over it.
 *
 * An hour is: `top` and `low` (the sky's top and its horizon, the fog's colour), `mix` (how far the setting's
 * own sky is pulled to them: each circuit keeps a trace of its own), `sun` (where the light comes from: x, y and
 * how high), `dark` (the ambient light dimmed), `sunK` (the sun's own strength: the moon's at night) and `stars` (how many over the backdrop; the clouds go at night).
 *
 *   hourOf(date)         → 'dawn' | 'morning' | 'midday' | 'afternoon' | 'sunset' | 'night', by the local clock
 *   hourSky(sky, id)     → the setting's sky at that hour (a new object)
 *   hourLook(look, id)   → the backdrop's look at that hour (its haze, stars and clouds)
 */
export const HOURS = Object.freeze({
  dawn: { top: '#33406e', low: '#f2a77e', mix: 0.85, sun: [0.85, -0.2, 0.18], dark: 0.8, sunK: 0.75, stars: 40 },
  morning: { top: '#4f93dc', low: '#d6e6f0', mix: 0.6, sun: [0.6, -0.45, 0.6], dark: 1, sunK: 1, stars: 0 },
  midday: { top: '#3f8ae0', low: '#d2e6f4', mix: 0.6, sun: [0.25, -0.3, 0.92], dark: 1.05, sunK: 1.05, stars: 0 },
  afternoon: { top: '#4a86d0', low: '#ecdcc0', mix: 0.65, sun: [-0.6, -0.4, 0.5], dark: 0.97, sunK: 0.95, stars: 0 },
  sunset: { top: '#3b2a5a', low: '#f08a52', mix: 0.85, sun: [-0.88, -0.18, 0.2], dark: 0.78, sunK: 0.7, stars: 30 },
  night: { top: '#060a1c', low: '#26244a', mix: 0.9, sun: [0.3, -0.5, 0.6], dark: 0.5, sunK: 0.3, stars: 170 },
});
export const HOUR_IDS = Object.keys(HOURS);

/** The hour of a moment by the player's own clock: dawn 6–8, morning 8–12, midday 12–15, afternoon 15–18, sunset 18–20, night 20–6. */
export function hourOf(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  return h < 6 ? 'night' : h < 8 ? 'dawn' : h < 12 ? 'morning' : h < 15 ? 'midday' : h < 18 ? 'afternoon' : h < 20 ? 'sunset' : 'night';
}

const mixHex = (a, b, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/** The setting's sky at hour `id` (a new object; the setting's own is kept). */
export function hourSky(sky, id) {
  const H = HOURS[id];
  if (!H) return sky;
  return { ...sky, top: mixHex(sky.top, H.top, H.mix), low: mixHex(sky.low, H.low, H.mix), sun: H.sun, dark: H.dark, sunK: H.sunK };
}

/** The backdrop's look at hour `id`: its haze pulled to the hour's horizon, the hour's stars, no clouds at night. */
export function hourLook(look, id) {
  const H = HOURS[id];
  if (!H) return look;
  return { ...look, haze: mixHex(look.haze, H.low, H.mix), stars: H.stars, clouds: id === 'night' ? 0 : look.clouds, cloud: look.cloud && mixHex(look.cloud, H.low, id === 'sunset' || id === 'dawn' ? 0.5 : 0.1) };
}
