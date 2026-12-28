/**
 * The name of whoever is signed in on this phone, for a game's setup (flag `signed-name`):
 * a player with an account is never asked to type a name the phone already knows.
 *
 *  - Alone, against the phone or in a room, the setup shows `signedRow()` in place of the input.
 *  - A group passing one phone finds the account's name written in the first seat, still editable:
 *    the seats go in table order, and the phone's owner may sit anywhere.
 *
 * `signed-name.test.mjs` fails on a game that asks for a player's name without this module.
 */
import { el } from './ui.js';
import { loadCss } from './load-css.js';
import { flag, flagGuess } from './flags.js';
import { leerYo, rankingsVisibles } from './jugador.js';
import { bandera } from './records.js';

let on = flagGuess('signed-name');
// lab: #seccion-signed-name
if (globalThis.document) {
  flag('signed-name').then(v => { on = v; });
  loadCss(new URL('../css/signed-name.css', import.meta.url));
}

/** The account signed in on this phone, or null (nobody signed in, or the flag is off). */
const account = () => { const yo = on && rankingsVisibles() ? leerYo() : null; return yo?.n ? yo : null; };

/** The account's name, or ''. */
export const signedName = () => account()?.n || '';

/** The setup's row for the signed-in player: flag and name, nothing to type. `num` is the seat's number or emoji, if any. */
export function signedRow(num = '') {
  const yo = account();
  return el('div', { class: 'player-row signed-row' + (num ? '' : ' no-num') },
    num ? el('span', { class: 'num' }, num) : null,
    el('span', { class: 'signed-name' }, [bandera(yo.co), yo.n].filter(Boolean).join(' ')));
}
