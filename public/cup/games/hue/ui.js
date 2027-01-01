/**
 * 🎨 Matiz in La Copa, Uno al día and Duels: the game's own page (/hue/?cup=<the day's seed>), framed full screen, plays
 * the seed's three colours once and tells the cup how it went (hue/game.js `toCup`). The page is the game; the cup keeps
 * the clock, the mix in play and the result. Each pour and each mix is saved, so a reload goes on where it was and never
 * gives a mix back; the third mix
 * is sent as soon as it is made (D-150), and its sheet's button opens the result.
 */
import { score, total } from './engine.js';

export const pantallaCompleta = true;

/** The finished game as it is saved and handed to the cup. */
const ended = m => ({ fin: true, scores: (Array.isArray(m.scores) ? m.scores : []).slice(0, 3).map(s => Math.round(Number(s) || 0)), card: String(m.card || '').slice(0, 120) });

export async function mount(root, ctx) {
  const { p = {}, T, el } = ctx;
  // Kept as a list of one: Uno al día's save takes a list of moves and drops anything else (dailySave)
  const saved = Array.isArray(ctx.jugadas) ? ctx.jugadas[0] || null : null;
  if (saved?.fin) { ctx.pararReloj?.(saved); setTimeout(() => ctx.terminar(saved), 0); return; }
  await import('../../../assets/js/load-css.js').then(m => m.loadCss(new URL('./style.css', import.meta.url)));
  const src = new URL(`../../../hue/?cup=${p.seed >>> 0}`, import.meta.url);
  const frame = el('iframe', { id: 'hu-frame', title: T.juegos?.hue?.nombre || 'Matiz', allow: 'autoplay', src: src.href });
  const loading = el('p', { id: 'hu-loading' }, T.huLoading);
  root.append(el('div', { class: 'hu-cup' }, loading, frame));
  let done = false, over = false;
  const hear = ev => {
    if (ev.origin !== location.origin || ev.source !== frame.contentWindow || !ev.data?.hue || done) return;
    // The page is up: it is given the mix left halfway, or null to start on the first colour
    if (ev.data.ready) { frame.contentWindow.postMessage({ hue: true, play: saved?.game || null }, location.origin); loading.hidden = true; return; }
    if (ev.data.game) { if (!over) ctx.guardar?.([{ game: ev.data.game }]); return; }
    // The three are in: kept and sent now, and the page stays up with the last colour's sheet
    if (ev.data.over) { over = true; const e = ended(ev.data); ctx.guardar?.([e]); ctx.pararReloj?.(e); return; }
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

/** What goes to the cup: the score, the three mixes' points together as the tiebreak, each colour's square as its card. */
export function result(e) {
  const s = score(e?.scores);
  return { s, d: total(e?.scores), t: String(e?.card || ''), resumen: String(s) };
}

/** How the score was reached (D-106): the three mixes and their average. */
export function breakdown(e, { T, fmt }) {
  if (!e?.fin) return [];
  const [a = 0, b = 0, c = 0] = e.scores || [];
  return [fmt(T.huScores, { a, b, c, s: score(e.scores) })];
}
