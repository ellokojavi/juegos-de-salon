/**
 * 🛞 Derrape in La Copa and Uno al día: the game's own page (/drift/?cup=<the day's seed>), framed full screen,
 * races the day's course once and tells the cup its time and score (drift/game.js `toCup`). The page is
 * the game: its car, its controls, its 3, 2, 1 and its pause; the cup keeps the clock and the result.
 * A run already finished (the page reloaded after it) goes straight to the result.
 */
import { score } from './engine.js';
import { loadCss } from '../../../assets/js/load-css.js';

await loadCss(new URL('./style.css', import.meta.url));

const mmss = ms => { const t = Math.max(0, Math.round(ms / 100)); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}.${t % 10}`; };

/** The run as it is saved and handed to the cup. */
const as = m => ({ fin: true, s: score(m), ms: Math.round(m.ms) || 0, ms80: Number.isFinite(m.ms80) ? Math.round(m.ms80) : undefined, grid: String(m.grid || '').slice(0, 120) });

export const pantallaCompleta = true;
export const caro = true;

export function mount(raiz, ctx) {
  const { p = {}, T, el, fmt } = ctx;
  const previa = ctx.jugadas && typeof ctx.jugadas === 'object' && ctx.jugadas.fin ? ctx.jugadas : null;
  if (previa) { ctx.pararReloj?.(previa); setTimeout(() => ctx.terminar(previa), 0); return; }
  const src = new URL(`../../../drift/?cup=${p.seed >>> 0}`, import.meta.url);
  const marco = el('iframe', { class: 'dr-marco', id: 'dr-marco', title: T.juegos?.drift?.nombre || 'Derrape', allow: 'autoplay; fullscreen', src: src.href });
  const espera = el('p', { class: 'dr-espera', id: 'dr-espera' }, T.drLoading);
  raiz.append(el('div', { class: 'dr-juego' }, espera, marco));
  let hecho = false;
  const oir = ev => {
    if (ev.origin !== location.origin || ev.source !== marco.contentWindow || !ev.data?.drift) return;
    if (ev.data.ready) { espera.hidden = true; return; }
    if (!ev.data.done || hecho) return;
    hecho = true;
    removeEventListener('message', oir);
    const e = as(ev.data);
    ctx.guardar?.(e);
    ctx.pararReloj?.(e);
    raiz.append(el('p', { class: 'dr-tiempo', id: 'dr-tiempo' }, fmt(T.drTime, { t: mmss(e.ms) })));
    setTimeout(() => ctx.terminar(e), 400);
  };
  addEventListener('message', oir);
}

/** What goes to the cup: the score, the stretches' squares as its card, the race time (the tiebreak). */
export function result(e) {
  const s = score(e);
  return { s, t: String(e?.grid || ''), resumen: String(s), ms: Number.isFinite(e?.ms80) ? e.ms80 : Number.isFinite(e?.ms) ? Math.round(e.ms) : undefined };   // (the time on an 80 s course, as the Rankings table `drift` keeps every run: result.js globalEntry)
}

/** How the score was reached (D-106): the race time. */
export function breakdown(e, { T, fmt }) {
  return e?.ms ? [fmt(T.drTime, { t: mmss(e.ms) })] : [];
}
