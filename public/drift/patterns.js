/**
 * Drift: the car's pattern, a third choice beside its colour and its number (the owner, 2026-12-04: «agreguemos
 * una dimensión de "pattern" que permita al usuario darle un tono personal. Que una opción sea "liso"»).
 * Each pattern paints the body from the chosen colour, a colour for every point of the paint, so the same
 * pattern reads in the 3D car (car3d.js, one colour a triangle at its middle) and the car from above
 * (car2d.js, one colour a small square).
 *
 *   PATTERNS                     the ids, in the order the cover shows them; 'plain' is the car as it was
 *   PRIZES                       the ones the week's champion wins (the owner: «otorgables al campeón de la
 *                                semana»); shown locked until then
 *   paintAt(id, body, p, flag)   the paint at p = [x, y, z] (m, car frame: x forward, z up) as [r, g, b] 0…1,
 *                                or null where the pattern leaves the body's own colour; `flag` is the
 *                                profile country's flag as flagpix.js `flagGrid` draws it (the 'flag' prize:
 *                                the owner, 2026-12-04: «la bandera asociada a tu celular en print en el auto»),
 *                                and without one that pattern is plain
 *   stripeOf(id, body)           the bonnet and roof stripes' colour ([r, g, b]), or null for the white ones
 *   owned(storage) / own(ids)    the prizes this phone holds
 */
/** A hex colour as [r, g, b] 0…1 (as gl3d.js `rgb`, kept here so the module needs no renderer). */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export const PATTERNS = ['plain', 'pixel', 'fade', 'sunset', 'holo', 'flames', 'starry', 'checker', 'gold', 'flag'];
export const PRIZES = ['checker', 'gold', 'flag'];

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, k)));
const hash = (a, b, c) => {
  let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const hsl = (h, s, l) => {
  const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
};
const K = rgb('#15151c'), W = rgb('#ffffff'), Y = rgb('#ffd23f'), O = rgb('#ff6a1a'), CYAN = rgb('#3ff0ff'), VIOLET = rgb('#6a2cff'), NIGHT = rgb('#1a1040');
const G1 = rgb('#7a4e05'), G2 = rgb('#d9a520'), G3 = rgb('#fff6c8');

/** Each pattern's paint, from the body's colour (hex) and its shades as [r, g, b]. */
const PAINT = {
  plain: () => null,
  // Blocks of the colour, a lighter and a deeper shade of it, black and a touch of cyan
  pixel: (c, s, [x, y, z]) => {
    const r = hash(Math.floor(x / 0.22 + 50), Math.floor(Math.abs(y) / 0.22), Math.floor(z / 0.22));
    return r < 0.38 ? c : r < 0.6 ? s.light : r < 0.82 ? s.deep : r < 0.93 ? K : CYAN;
  },
  // The colour at the nose, violet at the tail
  fade: (c, s, [x]) => mix(c, VIOLET, (-x + 1.6) / 3.4),
  // The colour low, yellow high
  sunset: (c, s, [, , z]) => mix(c, Y, (z - 0.55) / 0.75),
  // A rainbow along the car, tinted with the colour
  holo: (c, s, [x, y, z]) => mix(c, hsl((((x * 0.18 + z * 0.25 + y * 0.1) % 1) + 1) % 1, 0.9, 0.6), 0.75),
  // Yellow and orange fire from the nose back
  flames: (c, s, [x, , z]) => {
    const t = (x + 2.2) / 2.8, edge = 0.55 + 0.25 * Math.sin(z * 22 + x * 3) - (z - 0.5) * 0.9;
    return t > 1.12 - edge * 0.9 ? Y : t > 1 - edge * 0.9 ? O : c;
  },
  // The colour darkened to a night sky, with white stars
  starry: (c, s, [x, y, z]) => {
    const r = hash(Math.floor(x * 20 + 100), Math.floor(y * 20 + 100), Math.floor(z * 20));
    return r > 0.965 ? W : r > 0.93 ? s.light : mix(s.deep, NIGHT, 0.5 + 0.4 * Math.sin(x * 2 + z * 3));
  },
  // A chequered flag over the tail and the wing
  checker: (c, s, [x, y, z]) => (x < -0.6 ? ((Math.floor(x / 0.2) + Math.floor(z / 0.2) + Math.floor(y / 0.2)) & 1 ? K : W) : null),
  // Gold all over, with a metal's light and shade; the stripes take the colour
  gold: (c, s, [x, y, z]) => {
    const t = 0.5 + 0.5 * Math.sin(x * 3.1 + z * 6 + y * 1.5);
    return t < 0.5 ? mix(G1, G2, t * 2) : mix(G2, G3, (t - 0.5) * 1.4);
  },
  // The profile's flag printed over the whole car: its width along the car, its height up the car
  flag: (c, s, [x, , z], grid) => {
    if (!grid) return null;
    const col = Math.max(0, Math.min(grid.cols - 1, Math.floor((2.15 - x) / 4.3 * grid.cols)));
    const row = Math.max(0, Math.min(grid.rows - 1, Math.floor((1.5 - z) / 1.15 * grid.rows)));
    const cell = grid.cells[row * grid.cols + col];
    return cell ? cell.map(v => v / 255) : null;
  },
};

/** The shades a pattern mixes in, as livery.js `shades` has them: lit (45 % to white) and deepest (52 % to black). */
const shadesOf = body => { const c = rgb(body); return { light: mix(c, [1, 1, 1], 0.45), deep: mix(c, [0, 0, 0], 0.52) }; };

export function paintAt(id, body, p, flag = null) {
  const f = PAINT[id];
  return f ? f(rgb(body), shadesOf(body), p, flag) : null;
}
export const stripeOf = (id, body) => (id === 'gold' ? rgb(body) : null);
/** A known pattern, else plain. */
export const cleanPattern = id => (PATTERNS.includes(id) ? id : 'plain');

const KEY = 'juegos-de-salon:drift:prizes';
export function owned(storage = globalThis.localStorage) {
  try { const a = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(p => PRIZES.includes(p)) : []; } catch (_) { return []; }
}
export function own(ids, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify([...new Set([...owned(storage), ...ids])].filter(p => PRIZES.includes(p)))); } catch (_) {}
}
/** Whether this phone may race the pattern: a free one, or a prize it holds. */
export const usable = (id, storage) => !PRIZES.includes(id) || owned(storage).includes(id);
