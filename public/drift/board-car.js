/**
 * Drift: the car beside each time on the cover's ranking (lab `drift-board-cars`; the owner, 2026-12-07:
 * «una miniatura con el vehículo diseñado por el usuario … a la izquierda del número de tiempo», then «el
 * auto desde arriba sin números por ahora»). Seen from above, as on the track (car2d.js), with no number.
 * The car each time was driven in is kept with it on the board since that day (board.js `carOf`: `c`,
 * `p`, `num`); a time kept before, or a stand-in's, wears the colour its ghost races in (livery.js
 * `ghostColour`, from the name the ranking shows) and no design.
 *
 *   carLook(row, name)        → { colour, pattern, co }   what the row's car wears
 *   carIcon(row, name, dpr)   → a <canvas> of that car, nose to the right, WIDTH px wide (drawn once per look)
 */
import { COLOURS, ghostColour } from './livery.js';
import { cleanPattern } from './patterns.js';
import { carSprite } from './car2d.js';

export const WIDTH = 44;
/** The sprite's length with its margin, m (car2d.js: 4.2 m long, 0.35 m either side). */
const SPAN = 4.9;

export function carLook(row = {}, name = '') {
  const colour = COLOURS[row.c] ? row.c : ghostColour({ name });
  const pattern = COLOURS[row.c] && row.p ? cleanPattern(row.p) : 'plain';
  return { colour, pattern, co: row.co || '' };
}

const drawn = new Map();
export function carIcon(row, name, dpr = globalThis.devicePixelRatio || 1) {
  const look = carLook(row, name), key = `${look.colour}:${look.pattern}:${look.pattern === 'flag' ? look.co : ''}:${dpr}`;
  if (!drawn.has(key)) drawn.set(key, carSprite(WIDTH / SPAN * dpr, { ...look, number: 0 }).img);
  const img = drawn.get(key), c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.style.width = `${img.width / dpr}px`; c.style.height = `${img.height / dpr}px`;
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}
