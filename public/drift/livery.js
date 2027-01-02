/**
 * Drift: the player's car, its colour, its number and the name on its flank (the redesign B1; the
 * owner, 2026-11-28: «el auto: color y número»; 2026-12-01: «a un lado del auto el nombre del usuario …
 * y a otro lado y arriba el número»). Chosen on the cover, kept on this phone, painted on the car in
 * both views (and so on the record's ghost, which is drawn with the same car).
 *
 * The name is never typed (the owner, 2026-12-01: «solo permitas el nombre del usuario oficial … junto
 * con la bandera correspondiente, en vez de un texto arbitrario»): it is the profile's, with the
 * profile's country as a flag beside it, read from the phone each time; without a profile the car has
 * none. Only the colour and the number are chosen, and kept, so the car is ready on every visit.
 *
 *   COLOURS                      the paints to choose from (id → the body's colour); pink is the car's own
 *   NUMBER                       the numbers to choose from, 1…99; 17 is the car's own
 *   load(storage) / save(l)      the choice kept on this phone: { colour, number, pattern } (patterns.js;
 *                                a prize this phone does not hold reads as plain)
 *   driver(storage)              the profile's { name, co }: the name as the car paints it (font5x7.js
 *                                `carText`, '' with no profile) and its country (ISO code, '' unknown)
 *   flagOf(co)                   the country's flag as an emoji ('' unknown)
 *   shades(hex)                  the shades a body colour needs (car2d.js, car3d.js): light, dark, deep, roof…
 *   current() / choose(l)        the livery in use, { colour, number, name, co } / a new colour or number, kept
 *   key(l)                       one string per livery (the scenes redraw the car when it changes)
 */
import { carText } from './font5x7.js';
import { cleanPattern, usable } from './patterns.js';
import { leerYo } from '../assets/js/jugador.js';

export const COLOURS = { pink: '#ff2e88', red: '#e8302a', orange: '#ff8a1f', green: '#22b35e', blue: '#2f6bff', black: '#2a2a33' };
export const NUMBER = { min: 1, max: 99 };
export const DEFAULT = { colour: 'pink', number: 17, pattern: 'plain' };

/**
 * A ghost's paint (the owner, 2026-12-02: «que el color de los autos de los fantasmas cambiase de
 * acuerdo a lo elegido por el usuario en el momento de su carrera»): the colour its driver raced in,
 * kept with the run (`colour`); a run kept before that, or a simulated driver's, a colour of its own
 * picked from its name (the same every time), else from its place among the ghosts.
 */
export function ghostColour(ghost, i = 0) {
  if (COLOURS[ghost?.colour]) return ghost.colour;
  const keys = Object.keys(COLOURS), name = String(ghost?.name || '');
  let h = i + 2;   // (no name: orange, green, blue for the three, none in the car's own pink)
  for (const c of name) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return keys[h % keys.length];
}
/**
 * A ghost's design (the owner, 2026-12-05: «los fantasmas corren con su color y pattern correspondiente
 * para darle realismo a la imitación»): the one its driver raced in, kept with the run (`pattern`), and
 * for the flag their country (`co`); a run kept before that, or a simulated driver's, plain.
 */
export const ghostPattern = ghost => (ghost?.pattern && cleanPattern(ghost.pattern)) || 'plain';
/** The key of a ghost's car (its colour, its design and, for the flag, its country): one car built per key. */
export const ghostCarKey = (colour, pattern, co) => `${colour}:${pattern}${pattern === 'flag' ? ':' + (co || '') : ''}`;

const KEY = 'juegos-de-salon:drift:livery';

/**
 * A choice read back sound: an unknown colour or a number out of range falls back to the car's own. A
 * name kept before it came from the profile (2026-12-01) is dropped.
 */
export function clean(l) {
  const colour = COLOURS[l?.colour] ? l.colour : DEFAULT.colour;
  const n = Math.round(Number(l?.number));
  const p = cleanPattern(l?.pattern);
  return { colour, number: n >= NUMBER.min && n <= NUMBER.max ? n : DEFAULT.number, pattern: usable(p) ? p : DEFAULT.pattern };
}

const isCountry = co => typeof co === 'string' && /^[A-Z]{2}$/.test(co);
export const flagOf = co => (isCountry(co) ? String.fromCodePoint(...[...co].map(c => 0x1f1e6 + c.charCodeAt(0) - 65)) : '');
/** The profile on this phone, as the car carries it: its name (as painted) and its country. */
export function driver(storage = globalThis.localStorage) {
  let yo = null;
  try { yo = leerYo(storage); } catch (_) { yo = null; }
  const name = typeof yo?.n === 'string' ? carText(yo.n) : '';
  return { name, co: name && isCountry(yo?.co) ? yo.co : '' };
}

export function load(storage = globalThis.localStorage) {
  try { return clean(JSON.parse(storage.getItem(KEY) || 'null')); } catch (_) { return { ...DEFAULT }; }
}
export function save(l, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(clean(l))); } catch (_) {}
}

/**
 * A first car for a new player (the owner, 2026-12-06): on a phone with no car chosen and no run of
 * Derrape (no ghost kept), a colour and a number at random, plain (the designs are won), kept at once.
 * True when it gave one: the cover then shows its hint once (game.js `liveryHint`).
 */
export function firstCar(storage = globalThis.localStorage, rnd = Math.random) {
  try {
    if (storage.getItem(KEY) !== null) return false;
    for (let i = 0; i < storage.length; i++) if (String(storage.key(i)).startsWith('juegos-de-salon:drift:ghost:')) return false;
    const colours = Object.keys(COLOURS);
    save({ colour: colours[Math.floor(rnd() * colours.length) % colours.length], number: NUMBER.min + Math.floor(rnd() * (NUMBER.max - NUMBER.min + 1)), pattern: 'plain' }, storage);
    return storage.getItem(KEY) !== null;
  } catch (_) { return false; }
}

let now = null;
/**
 * The livery in use: the choice (read once from the phone) and the profile's name and flag, read again
 * every 2 s at most (the scenes ask every frame; a profile may be made meanwhile).
 */
let who = null, whoAt = -Infinity;
export const current = () => {
  const t = Date.now();
  if (t - whoAt > 2000) { who = driver(); whoAt = t; }
  return { ...(now ||= load()), ...who };
};
export function choose(l) { now = clean(l); save(now); return current(); }

export const key = l => `${l.colour}:${l.pattern || 'plain'}:${l.number}:${l.name || ''}:${l.co || ''}`;

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
/** `a` moved towards `b` by k (0…1), as hex. */
export const mixHex = (a, b, k) => css(hex(a).map((v, i) => v + (hex(b)[i] - v) * k));

/** The shades of a body colour: lit, in shadow, deepest, the roof, the wing, the mirrors, and the dark lines over it. */
export function shades(body) {
  const [r, g, b] = hex(mixHex(body, '#000000', 0.75));
  return {
    body, light: mixHex(body, '#ffffff', 0.45), dark: mixHex(body, '#000000', 0.31), deep: mixHex(body, '#000000', 0.52),
    roof: mixHex(body, '#000000', 0.1), spoiler: mixHex(body, '#000000', 0.2), mirror: mixHex(body, '#000000', 0.14),
    seam: `rgba(${r}, ${g}, ${b}, 0.45)`, outline: `rgba(${r >> 1}, ${g >> 1}, ${b >> 1}, 0.85)`, shade: `${r}, ${g}, ${b}`,
  };
}
