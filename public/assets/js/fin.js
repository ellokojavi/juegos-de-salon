/**
 * The way out of a result screen, by context (C-19, D-343): each end screen offers the exits that
 * are right at that moment, with the same words and in the same place, after its main actions.
 *   hoy    → back to One a Day (the header's ‹ Menu is the way to the menu; the card already offers
 *            play another / replay)
 *   podio  → the main menu: the Cup is over
 *   suelto → the main menu (play again is the game's own main action)
 *   lab    → the lab, for a game played from /labs/ (C-19: "or to the lab")
 * A Cup day has no exit here: its only way out is back to the board, the Cup's home.
 *
 * Under the exits of a game played on its own (`suelto`, `lab`), behind the lab flag
 * `solo-result-today-card` (#1597): Uno al día's ticket, its card in small with a line by the player's
 * place in the month, for whoever has not played today's game yet (`todayLine` in uno-al-dia-ui.js). Never on a cover (`portada`), in Uno al día
 * (`?today`, or the `hoy` context) or in La Copa (a Cup day has no exits here; the podium is `podio`).
 * lab: #seccion-solo-result-today-card
 * Under that ticket, for whoever is new here, one more game to try (next-game.js, lab: #seccion-next-game-card).
 */
import { el } from './ui.js';
import { COMMON } from './i18n.js';
import { tiene } from './parametros.js';

export const SALIDAS = Object.freeze({ hoy: ['hoy'], podio: ['menu'], suelto: ['menu'], lab: ['lab'] });

/** The contexts whose result offers today's Uno al día game (#1597): a game played on its own. */
export const WITH_TODAY = Object.freeze(['suelto', 'lab']);
/** Whether these exits may carry the Uno al día line: a result (not a cover) of a game on its own, not in `?today`. Pure, for node. */
export const offersToday = (contexto, { portada = false, search = globalThis.location?.search || '' } = {}) =>
  !portada && WITH_TODAY.includes(contexto) && !tiene('today', search);

/**
 * The row of exits for `contexto`, as links; `raiz` is the site root seen from the page. A cover that
 * borrows them passes `portada: true`: what follows a result is not offered before playing. `mode` is how it was
 * played, for a game with several modes: a result shared by several is not offered another game to play alone.
 */
export function salidasFin(contexto, { lang = 'es', raiz = '../', portada = false, mode = null } = {}) {
  const C = COMMON[lang] || COMMON.es;
  const destino = { hoy: [`${raiz}today/`, C.uad.verTodo], menu: [raiz || './', C.volverMenu], lab: [`${raiz}labs/`, C.volverLab] };
  const lista = SALIDAS[contexto];
  // A single exit goes full width; several share a row
  const caja = el('div', { class: lista.length > 1 ? 'btn-row fin-salidas' : 'stack fin-salidas', id: 'fin-salidas' },
    lista.map(k => el('a', { class: 'btn btn--ghost btn--sm', id: `btn-fin-${k}`, href: destino[k][0] }, destino[k][1])));
  if (offersToday(contexto, { portada })) addTicket(caja, { lang, raiz, contexto, mode });
  return caja;
}

/** One ticket under a result, never two: the open cup's while it invites (open-cup.js), else Uno al día's. */
async function addTicket(caja, { lang, raiz, contexto, mode }) {
  const put = t => { if (!ticketOf(caja)) placeTicket(caja, t); };
  const open = contexto === 'suelto' && await import('./open-cup.js').then(m => m.invite({ lang, root: raiz, place: 'result', put })).catch(() => false);
  if (open) return;
  await addTodayLine(caja, { lang, raiz });
  if (contexto === 'suelto') addNext(caja, { lang, raiz, mode });
}

/** One more game to try, under Uno al día's ticket (or in its place, once today's was played), for whoever is new here. */
async function addNext(caja, { lang, raiz, mode }) {
  const next = await import('./next-game.js').then(m => m.nextCard({ lang, root: raiz, mode })).catch(() => null);
  if (next) placeNext(caja, next);
}

/** Puts the Uno al día line under the exits once the flag answers; its modules load only then. */
async function addTodayLine(caja, { lang, raiz }) {
  try {
    const { flag } = await import('./flags.js');
    if (!(await flag('solo-result-today-card'))) return;
    const { todayLine } = await import('./uno-al-dia-ui.js');
    const linea = todayLine({ lang, raiz });
    if (!linea || ticketOf(caja)) return;
    placeTicket(caja, linea);
    import('./count-offer.js').then(m => m.countOffer(linea, 'today-ticket')).catch(() => {});
    // Its line by the player's place in the month, once the server answers
    import('./uad-place.js').then(m => m.ticketPlace(linea, { lang })).catch(() => {});
  } catch (_) { /* without it the result is as always */ }
}

/** The row of buttons these exits share, if any: the compact result's (`compactResult`) or the game's own (Generala, Dudo). */
const rowOf = caja => (caja.parentElement?.classList.contains('btn-row') ? caja.parentElement : null);
/** The Uno al día ticket of these exits: inside them, or under the row they are half of. */
const ticketOf = caja => caja.querySelector('.uad-fin') || [...(rowOf(caja)?.parentElement?.children || [])].find(x => x.classList.contains('uad-fin')) || null;
/**
 * Puts the ticket under the exits: inside their box, or, when they share a row with another button, under the
 * whole row (inside the half it was squeezed to a column and stretched «Cambiar modo» to its height). Whichever
 * comes first, the ticket or the row, the other calls this.
 */
function placeTicket(caja, linea) {
  const row = rowOf(caja);
  if (row) row.after(linea); else caja.append(linea);
}
/** Puts the card of one more game under the ticket, or where the ticket would go; again when the exits move into a row. */
function placeNext(caja, next) {
  const ticket = ticketOf(caja);
  if (ticket) ticket.after(next); else placeTicket(caja, next);
}

/**
 * A solo result made shorter, so the offer to save fits above its actions with the exits still in sight
 * (C-22, C-19; `raiseSave` in ranking.js refuses the move when it would push them off). Behind the lab flag
 * `solo-result-compact`; off, the result stays as the game built it.
 *   - «Cambiar modo» (`mode`) and the exits share one row, as in Generala;
 *   - the folded detail (`detail`) goes after the exits (C-22: folded or after the exits);
 *   - where the phone is still too short for the save button, the screen gets `result-short` (the game's
 *     CSS tightens its hero) and what may sit above the actions only while there is room (`late`: Toque y
 *     Fama's secret number) goes after the exits too.
 * Called once the result is built and on screen, in the same tick: `raiseSave` measures on the next frame.
 * lab: #seccion-solo-result-compact
 */
export function compactResult({ screen, mode, detail = null, late = null }) {
  const exits = screen?.querySelector('#fin-salidas');
  if (!exits || !mode || mode.parentElement !== exits.parentElement) return;
  const compact = () => {
    if (!exits.isConnected || exits.parentElement.classList.contains('result-row')) return;
    screen.classList.add('result-compact');
    screen.classList.remove('result-short');
    const row = el('div', { class: 'btn-row result-row' });
    mode.before(row);
    mode.classList.add('btn--sm');
    row.append(mode, exits);
    if (detail) row.after(detail);
    // Uno al día's ticket, if it came first, takes its own full line under the row
    const linea = ticketOf(exits);
    if (linea) placeTicket(exits, linea);
    const next = exits.querySelector('.next-game');
    if (next) placeNext(exits, next);
    // Is there room for the save button above the actions? It is measured where it waits, under them
    const exit = exits.querySelector('.btn'), save = screen.querySelector('.rk-guardar-btn');
    const below = save && (exit.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING);
    // (without the screen's own slide as it comes in, which is not where it will rest)
    const slide = () => new DOMMatrixReadOnly(getComputedStyle(screen).transform).m42 || 0;
    const need = () => exit.getBoundingClientRect().bottom - slide() + (below ? save.getBoundingClientRect().height + 12 : 0);
    if (need() > innerHeight) {
      screen.classList.add('result-short');
      if (late && need() > innerHeight) row.after(late);
    }
    // The offer to save goes up now that there is room (raiseSave in ranking.js), measured once the screen rests
    Promise.all(screen.getAnimations?.().map(a => a.finished) || []).catch(() => {})
      .then(() => globalThis.dispatchEvent(new CustomEvent('result-compact')));
  };
  import('./flags.js').then(({ flag, flagGuess }) => {
    if (flagGuess('solo-result-compact')) compact();
    return flag('solo-result-compact').then(on => on && compact());
  }).catch(() => { /* without it the result is as the game built it */ });
}
