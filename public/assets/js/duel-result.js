/**
 * The home page's pop-up for duels that ended while the player was away (lab flag rivals, the owner, 2026-11-30):
 * the rival played the last round, or the three days ran out. Once per duel, a card over the page, not full
 * screen: ✕, a tap outside, Esc or «Seguir» close it. One duel: the celebration of duel-end.js (🏆 with rays and
 * confetti, or 💀, and its card). Several: the tally, then a row each with its rematch. It is one of the home
 * page's windows, one per visit (home-windows.js, D-431), and waits while a challenge is due
 * (duel-challenge.js). «Avisos de duelos» turns it off; a duel opened on its page after it ended counts as seen.
 */
import { estado, endKind } from './duels.js';
import { alertsOn, dueChallenge, readChallenged } from './duel-challenge.js';

const SEEN = 'juegos-de-salon:duels-results-seen';
const ROOT = new URL('../../', import.meta.url);
/** How far back an ended duel is still news: older ones (before this pop-up existed, say) are never announced. */
export const WINDOW = 7 * 86400000;
/** The rows a summary shows: what fits without scrolling, so «Y 2 más» counts every duel out of sight. */
const maxRows = () => (globalThis.innerHeight < 640 ? 3 : 4);

const readMap = (key, store) => { try { const v = JSON.parse(store.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
const readSeen = store => readMap(SEEN, store);
const events = (d, jid) => [...Object.values(d.r?.[jid] || {}).map(r => r?.at || 0), ...Object.values(d.e?.[jid] || {}).map(Number)];
const lastAt = (d, jid) => Math.max(0, ...events(d, jid));
/** A round begun this recently and not finished may still be being played: its duel is not announced yet. */
export const PLAYING = 2 * 3600000;

/**
 * When duel d ended, from `me`'s side, and whether I saw it end (I played its last round); null while it is
 * open, or while the round that would end it is still being played (begun, it already counts as a 0). Pure.
 */
export function ending(d, me, t = Date.now()) {
  const e = estado(d, me, t);
  if (!e.termino) return null;
  const last = Math.max(lastAt(d, me), lastAt(d, e.rival));
  // By its rounds: at the last one. By its clock: at the three days, which nobody watches happen
  const byRounds = last > 0 && last < e.vence && estado(d, me, last).termino;
  const playing = t < e.vence && [me, e.rival].some(j => Object.entries(d.e?.[j] || {}).some(([i, at]) => !d.r?.[j]?.[i] && t - at < PLAYING));
  if (playing) return null;
  return { e, at: byRounds ? last : e.vence, sawIt: byRounds && Object.values(d.r?.[me] || {}).some(r => r?.at === last) };
}

/** The ended duels to announce, newest first: ended while I was away, within WINDOW, not seen on this phone. Pure. */
export function dueResults(lista = [], me, seen = {}, t = Date.now()) {
  return lista
    .filter(d => d && d.id && (d.a === me || d.b === me) && !seen[d.id] && !String(d.id).startsWith('demo'))
    .map(d => ({ d, x: ending(d, me, t) }))
    .filter(({ x }) => x && !x.sawIt && t - x.at <= WINDOW)
    .sort((p, q) => q.x.at - p.x.at)
    .map(({ d, x }) => ({ d, e: x.e, at: x.at }));
}

/** Marks duels as seen on this phone (shown here, or their page opened after they ended). */
export function markSeen(ids, store = globalThis.localStorage, t = Date.now()) {
  // A mark older than a month is for a duel long out of WINDOW: dropped
  const seen = Object.fromEntries(Object.entries(readSeen(store)).filter(([, at]) => t - at < 30 * 86400000));
  for (const id of ids) seen[id] = t;
  try { store.setItem(SEEN, JSON.stringify(seen)); } catch (_) { /* shown once more next time */ }
}

/** How long ago `at` was, in the duels' words: «hace 2 h», then by the calendar, «ayer», «hace 2 días». */
export function ago(T, at, t = Date.now()) {
  const m = Math.max(1, Math.round((t - at) / 60000)), h = Math.round(m / 60);
  const day = x => new Date(x).setHours(0, 0, 0, 0), d = Math.round((day(t) - day(at)) / 86400000);
  if (m < 60) return T.agoMin.replace('{n}', m);
  if (h < 24) return T.agoHours.replace('{n}', h);
  return d <= 1 ? T.agoYesterday : T.agoDays.replace('{n}', d);
}

/** The styles of the card's pieces, on the page before it is drawn (at most 3 s), so it never flashes bare. */
async function styles(u, el) {
  u.cargarCss();
  const css = (id, url) => { if (!document.getElementById(id)) document.head.append(el('link', { id, rel: 'stylesheet', href: url.href })); };
  css('duel-end-css', new URL('assets/css/duel-end.css', ROOT));
  css('duel-result-css', new URL('assets/css/duel-result.css', ROOT));
  const links = [...document.querySelectorAll('link[data-duels], #duel-end-css, #duel-result-css')].filter(x => !x.sheet);
  await Promise.race([Promise.all(links.map(x => new Promise(r => { x.onload = x.onerror = r; }))), new Promise(r => setTimeout(r, 3000))]);
}

/**
 * Draws the pop-up for `items` (dueResults' rows; `me` the player's jid). `u` is duels-ui.js, `end` duel-end.js,
 * `confetti` achievement-window.js's burst; `lista` the player's duels, for the rematch's sheet, `seen` called as the player closes it or leaves by a link. Returns the layer.
 */
export function showResults(items, me, { u, end, el, confetti = () => {}, lista = [], seen = () => {} }) {
  const { T, fmt } = u;
  const rows = maxRows(), won = items.filter(x => x.e.gano === 1).length, lost = items.length - won, one = items.length === 1;
  const overflow = document.body.style.overflow;
  const close = () => { seen(); layer.remove(); document.body.style.overflow = overflow; document.removeEventListener('keydown', esc); };
  const esc = ev => { if (ev.key === 'Escape') close(); };
  const rematch = ({ d, e }) => { close(); u.abrirNuevo({ lista, rival: { jid: e.rival, n: e.rivalN }, juego: u.duelGame(d.g) ? d.g : null, formato: d.f }); };
  const title = (cls, lines) => el('h2', { class: `de-titulo ${cls}`, id: 'dr-titulo' }, lines.flatMap((x, k) => (k ? [el('br'), x] : [x])));
  const game = d => u.titulo(d).split(' · ')[0];

  const row = x => {
    const w = x.e.gano === 1;
    return el('li', { class: `dr-fila ${w ? 'w' : 'l'}` },
      el('a', { class: 'dr-fila-txt', href: u.hrefDuelo(x.d), onClick: seen },
        el('span', { class: `dl-fin ${w ? 'w' : 'l'}` }, `${w ? '🏆' : '💀'}\u00a0${w ? T.won : T.lost}`),
        el('b', {}, x.e.rivalN),
        el('small', {}, `${game(x.d)} · ${ago(T, x.at)}`)),
      el('b', { class: 'dr-fila-sc' }, `${x.e.puntos[0]}–${x.e.puntos[1]}`),
      el('button', { type: 'button', class: 'dr-revancha', 'aria-label': fmt(T.rematchWith, { n: x.e.rivalN, g: game(x.d) }), onClick: () => rematch(x) }, '⚔️'));
  };
  const body = one ? [
    won ? el('div', { class: 'de-rayos', 'aria-hidden': 'true' }) : null,
    el('div', { class: 'dr-icono', 'aria-hidden': 'true' }, won ? '🏆' : '💀'),
    title(won ? 'win' : 'lose', (won ? T.endDuelWon : T.endDuelLost).split('\n')),
    el('p', { class: 'dr-sub' }, `${T.resultAwayOne} · ${ago(T, items[0].at)}`),
    end.card(items[0].d, me, end.endKind(items[0].d, me, 0)),
  ] : [
    el('p', { class: 'dr-sub' }, fmt(T.resultAwayMany, { n: items.length })),
    title(`dr-cuenta ${won >= lost ? 'win' : 'lose'}`, [[won ? fmt(won === 1 ? T.resultWonOne : T.resultWonMany, { n: won }) : null, lost ? fmt(lost === 1 ? T.resultLostOne : T.resultLostMany, { n: lost }) : null].filter(Boolean).join(' · ')]),
    el('ul', { class: 'dr-lista' }, items.slice(0, rows).map(row)),
    items.length > rows ? el('p', { class: 'dr-sub' }, fmt(T.resultMore, { n: items.length - rows })) : null,
  ];
  const main = one ? el('button', { type: 'button', class: 'btn btn--yellow', id: 'dr-main', onClick: () => rematch(items[0]) }, T.rematch)
    : el('a', { class: 'btn btn--yellow', id: 'dr-main', href: u.hrefDuelos(), onClick: seen }, T.resultSeeAll);
  const tone = one ? (won ? 'win' : 'lose') : won >= lost ? 'win' : 'lose';
  const box = el('div', { class: `dr-card ${tone}${one ? '' : ' varios'}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dr-titulo', tabindex: '-1' },
    ...body.filter(Boolean),
    el('div', { class: 'dr-pie' }, main, el('button', { type: 'button', class: 'btn btn--ghost', id: 'dr-seguir', onClick: close }, T.resultContinue)),
    el('button', { type: 'button', class: 'dr-x', 'aria-label': T.resultClose, onClick: close }, '✕'));
  const canvas = one && won ? el('canvas', { class: 'dr-confeti', 'aria-hidden': 'true' }) : null;
  const layer = el('div', { class: 'dr-capa', id: 'duel-result', onClick: ev => { if (ev.target === layer) close(); } }, ...[box, canvas].filter(Boolean));
  document.addEventListener('keydown', esc);
  document.body.append(layer);
  document.body.style.overflow = 'hidden';
  box.focus({ preventScroll: true });
  if (canvas) setTimeout(() => { const r = layer.querySelector('.dr-icono')?.getBoundingClientRect(); if (r && canvas.isConnected) confetti(canvas, r.left + r.width / 2, r.top + r.height / 2); }, 350);
  return layer;
}

/**
 * What the home page's gate calls (home-windows.js): opens the pop-up if there is an ended duel to tell, and says
 * whether it did. False when alerts are off, a challenge is due (it opens on its own), or the duels take over 5 s.
 */
export async function startDuelResults({ store = globalThis.localStorage } = {}) {
  const { jugador, leerYo } = await import('./jugador.js');
  const yo = leerYo();
  if (!yo?.jid || !alertsOn(store)) return false;
  const late = new Promise(r => setTimeout(r, 5000, null));
  const lista = await Promise.race([jugador().then(J => J.duelos()).then(D => D.mios()), late]);
  if (!lista) return false;
  const items = dueResults(lista, yo.jid, readSeen(store));
  if (!items.length || document.querySelector('.dc-capa') || dueChallenge(lista, yo.jid, readChallenged(store))) return false;
  const [u, end, { el }, { confettiBurst }] = await Promise.all([import('./duels-ui.js'), import('./duel-end.js'), import('./ui.js'), import('./achievement-window.js')]);
  await styles(u, el);
  if (document.querySelector('.dc-capa')) return false;
  // Seen once the player closes it or leaves by one of its links, not as it opens: the home page may load again on
  // its own right then (a launch flag that changed), and it would never have been read
  showResults(items, yo.jid, { u, end: { card: end.card, endKind }, el, confetti: confettiBurst, lista, seen: () => markSeen(items.map(x => x.d.id), store) });
  return true;
}
