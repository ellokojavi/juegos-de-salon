/**
 * 🔢 Doblete in La Copa, Uno al día and Duels: the game's own page (/double-up/?cup=<the day's seed>), framed full
 * screen, plays the day's board once and tells the cup how it went (double-up/game.js `toCup`). The page is the
 * game; the cup keeps the clock, the board in play and the result. The board is saved after every swipe, so a reload goes
 * on where it was instead of dealing the same board again, already seen; a finished one goes straight to the result.
 */
import { score, tiebreak } from './engine.js';

export const pantallaCompleta = true;

const num = v => Math.max(0, Math.round(Number(v) || 0));
/** The finished game as it is saved and handed to the cup. */
const ended = m => ({ fin: true, points: num(m.points), tile: num(m.tile), moves: num(m.moves), ms: num(m.ms), card: String(m.card || '').slice(0, 120) });

export async function mount(root, ctx) {
  const { p = {}, T, el } = ctx;
  // Kept as a list of one: Uno al día's save takes a list of moves and drops anything else (dailySave)
  const saved = Array.isArray(ctx.jugadas) ? ctx.jugadas[0] || null : null;
  if (saved?.fin) { ctx.pararReloj?.(saved); setTimeout(() => ctx.terminar(saved), 0); return; }
  await import('../../../assets/js/load-css.js').then(m => m.loadCss(new URL('./style.css', import.meta.url)));
  const src = new URL(`../../../double-up/?cup=${p.seed >>> 0}`, import.meta.url);
  const frame = el('iframe', { id: 'du-frame', title: T.juegos?.['double-up']?.nombre || 'Doblete', allow: 'autoplay', src: src.href });
  const loading = el('p', { id: 'du-loading' }, T.duLoading);
  root.append(el('div', { class: 'du-cup' }, loading, frame));
  let done = false;
  const hear = ev => {
    if (ev.origin !== location.origin || ev.source !== frame.contentWindow || !ev.data?.doubleUp || done) return;
    // The page is up: it is given the board left halfway, or null to deal the day's
    if (ev.data.ready) { frame.contentWindow.postMessage({ doubleUp: true, play: saved?.game || null }, location.origin); loading.hidden = true; return; }
    if (ev.data.game) { ctx.guardar?.([{ game: ev.data.game }]); return; }
    if (!ev.data.done) return;
    done = true;
    removeEventListener('message', hear);
    const e = ended(ev.data);
    ctx.guardar?.([e]);
    ctx.pararReloj?.(e);
    root.replaceChildren();   // the page stops behind the result
    ctx.terminar(e);
  };
  addEventListener('message', hear);
}

/** What goes to the cup: the score, the points as the tiebreak, the board's squares as its card. */
export function result(e) {
  const s = score(e?.points);
  return { s, d: tiebreak(e?.points), t: String(e?.card || ''), resumen: String(s) };
}

/** How the score was reached (D-106): the points on the board and the tile, then the moves. */
export function breakdown(e, { T, fmt }) {
  if (!e?.fin) return [];
  return [fmt(T.duPoints, { n: e.points, tile: e.tile, s: score(e.points) }), fmt(T.duMoves[e.moves === 1 ? 0 : 1], { n: e.moves })];
}
