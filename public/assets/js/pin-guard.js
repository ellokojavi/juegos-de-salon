/**
 * PINs anyone would try first (#2516), refused when a player picks one: to create a player, to take over
 * their old scores or to change it. Behind the flag `pin-guard`. Signing in never asks this: whoever
 * already has such a PIN keeps getting in with it. Loaded only when a PIN is picked, with its own text,
 * so no page weighs more for it.
 */
const FAMOUS = new Set(['1004', '2580', '0852']);

export function obviousPin(pin) {
  if (!/^\d{4}$/.test(pin)) return false;
  const [a, b, c, d] = pin, n = [...pin].map(Number);
  if (a === c && b === d) return true;                                             // 1111, 1212
  if (a === b && c === d) return true;                                             // 1122
  if ([1, 9].some(step => n.every((x, i) => !i || x === (n[i - 1] + step) % 10))) return true;   // 1234, 7890, 4321
  return /^(19[3-9]|20[0-3])\d$/.test(pin) || FAMOUS.has(pin);                     // a year of birth
}

/** What the player reads (C-3). */
export const TEXT = {
  es: 'Ese PIN es fácil de adivinar: elige uno que no sea un año ni números seguidos o repetidos.',
  en: 'That PIN is easy to guess: pick one that is not a year and has no digits in a row or repeated.',
  pt: 'Esse PIN é fácil de adivinhar: escolha um que não seja um ano nem números seguidos ou repetidos.',
};
