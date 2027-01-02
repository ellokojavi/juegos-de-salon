/**
 * The active-time clock of La Copa's games (D-95, D-277), out of engine.js, which re-exports it (D-377):
 * a game that only needs the clock (Generala alone, through games/solo.js) does not load La Copa.
 */

/**
 * Cronómetro que solo corre con la pantalla visible (D-95). Se guarda como { ms, desde }:
 * `ms` acumulado y `desde` el instante en que volvió a correr (o null si está en pausa).
 */
export const reloj = {
  nuevo: now => ({ ms: 0, desde: now }),
  pausar: (r, now) => (r.desde == null ? r : { ms: r.ms + Math.max(0, now - r.desde), desde: null }),
  seguir: (r, now) => (r.desde == null ? { ms: r.ms, desde: now } : r),
  leer: (r, now) => r.ms + (r.desde == null ? 0 : Math.max(0, now - r.desde)),
};

/**
 * La pausa para leer el dato de un error (D-277): detiene el reloj y lo vuelve a andar al cerrar
 * el veredicto o cuando se cumple el tope, lo que pase primero. Devuelve la función que la
 * termina; llamarla dos veces no hace nada. `pausar` y `seguir` son los del reloj de cada pantalla.
 */
export function pausaDeLectura({ ms, pausar, seguir, alCambiar }) {
  pausar(); alCambiar?.(true);
  let hecha = false;
  const fin = () => { if (hecha) return; hecha = true; clearTimeout(t); seguir(); alCambiar?.(false); };
  const t = setTimeout(fin, ms);
  return fin;
}

/**
 * The clock of one game being played (D-95, D-130, D-277): it runs only while nothing holds it, and
 * three things can: the page out of sight, the pause to read a verdict, and the board having ended.
 * Once ended it stays stopped, whatever the page or a late verdict does. The cup round and the
 * unscored plays (practice, trial, One a Day) share it, so the rules cannot drift between the two.
 * `value` is a `reloj` value; `hidden` says whether the page is out of sight.
 */
export function gameClock({ value, stopped = false, now = () => Date.now(), hidden = () => !!globalThis.document?.hidden }) {
  let reading = null;
  const settle = () => { value = stopped || hidden() || reading ? reloj.pausar(value, now()) : reloj.seguir(value, now()); };
  return {
    get value() { return value; },
    get stopped() { return stopped; },
    read: () => reloj.leer(value, now()),
    /** The page went out of sight or came back. False when the board already ended (nothing changed). */
    visibility() { if (stopped) return false; settle(); return true; },
    /** The pause to read a verdict (`pausaDeLectura`); after the end it does nothing. Returns what ends it. */
    pause(ms, { onPause, onChange } = {}) {
      if (stopped) return () => {};
      reading?.();
      reading = pausaDeLectura({ ms,
        pausar: () => { value = reloj.pausar(value, now()); onPause?.(); },
        seguir: () => { reading = null; settle(); },
        alCambiar: onChange });
      return reading;
    },
    /** The board ended: the time stays where it is. True only the first time. */
    stop() {
      if (stopped) return false;
      value = reloj.pausar(value, now());
      stopped = true;
      return true;
    },
  };
}

import { mmss } from '../assets/js/time-format.js';
export { mmss };
