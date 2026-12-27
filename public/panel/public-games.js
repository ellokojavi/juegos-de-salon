/**
 * Which plays are players' plays and which are the lab's (D-395): the panel and the weekly report
 * count only games that are out. A game is out when it is in `ALL_GAMES` and neither a lab game
 * (`labs`) nor in La Bodega (`bodega`), or is one of La Copa's games without a page (`linea`, `numero`), and, if a flag launched it, from the day its
 * `flags/<id>` went to *all*. Anything else (a lab game, a play before launch) is left out.
 * Pure: `node public/panel/public-games.test.mjs`.
 */
import { ALL_GAMES, SLUGS_SIN_PAGINA } from '../assets/js/games.js';
import { pacificDay } from './aggregate.js';

/** The flag that launched a game: its gate (`lanza`, required), or a flag named after its lab card (`deLabs`) or its id, if there is one. */
const flagOf = (g, flags) => g.lanza || [g.deLabs, g.id].find(f => f && flags && Object.hasOwn(flags, f)) || null;

/**
 * `(id, day) → bool`: whether a play of game `id` on day number `day`, a Pacific date (D-561), was a player's.
 * Its `launchedAt(id)` is the moment a flag launched it (null: no flag): on that day only the plays after it are players'.
 * `id` may carry a mode or variant (`pintaminas:hard`). A flag not at *all* keeps the game in the lab.
 */
export function publicGameCheck(flags = {}) {
  const desde = new Map(), momento = new Map();
  for (const g of ALL_GAMES) {
    // La Copa is counted by its cups; a lab game, and one in La Bodega (behind the lab's door), never counts
    if (g.id === 'copa' || g.labs || g.bodega) continue;
    const f = flagOf(g, flags);
    if (!f) { desde.set(g.id, -Infinity); continue; }
    const s = flags?.[f];
    const at = s?.state === 'all' && Number.isFinite(s.at) ? s.at : null;
    desde.set(g.id, at === null ? Infinity : pacificDay(at));
    if (at !== null) momento.set(g.id, at);
  }
  for (const id of Object.keys(SLUGS_SIN_PAGINA)) if (!desde.has(id)) desde.set(id, -Infinity);
  const base = id => String(id).split(/:| · /)[0];
  const check = (id, day) => { const d = desde.get(base(id)); return d !== undefined && day >= d; };
  check.launchedAt = id => momento.get(base(id)) ?? null;
  return check;
}

/**
 * The same `days` with every lab play taken out: `local/<game>`, `fin/<game>`, `otra/<game>`, and the
 * rooms and live games of a game not out that day. Everything not about a game (visits, activos…)
 * stays as it is. On a game's launch day the plays before its hour go too, and the day's counters lose them.
 * Takes the days by Pacific date (`toPacificDays`). Never changes what it is given.
 */
export function withoutLabGames(days = {}, isPublic) {
  const out = {};
  for (const [k, b] of Object.entries(days || {})) {
    const d = Number(k);
    if (!b || typeof b !== 'object' || !Number.isFinite(d)) { out[k] = b; continue; }
    const porJuego = m => m && Object.fromEntries(Object.entries(m).filter(([g]) => isPublic(g, d)));
    const antes = x => { const at = isPublic.launchedAt?.(x.game); return at != null && Number.isFinite(x.at) && x.at < at; };
    const porCampo = m => m && Object.fromEntries(Object.entries(m).filter(([, x]) => !x?.game || (isPublic(x.game, d) && !antes(x))));
    out[k] = { ...b, local: porJuego(b.local), fin: porJuego(b.fin), otra: porJuego(b.otra), jugadores: porJuego(b.jugadores), rooms: porCampo(b.rooms), live: porCampo(b.live) };
    // The launch day: its counters lose the lab plays its live games say came before the hour
    const previas = Object.values(b.live || {}).filter(x => x?.game && isPublic(x.game, d) && antes(x));
    if (previas.length) {
      const local = structuredClone(out[k].local || {}), fin = structuredClone(out[k].fin || {});
      const resta = (caja, clave) => { if (caja?.[clave] > 0) caja[clave]--; };
      for (const x of previas) {
        const m = x.mode || 'solo';
        resta(local[x.game]?.[m], String(Math.max(1, Number(x.n) || 1)));
        if (x.fin) resta(fin[x.game], m);
      }
      out[k].local = local; out[k].fin = fin;
    }
    for (const c of ['local', 'fin', 'otra', 'jugadores', 'rooms', 'live']) if (out[k][c] === undefined) delete out[k][c];
  }
  return out;
}

/** The cups without the lab's (`meta.lab`, the owner's and testers' cups): La Copa's counts read only players' cups. */
export function withoutLabCups(torneos = {}) {
  return Object.fromEntries(Object.entries(torneos || {}).filter(([, x]) => !x?.meta?.lab));
}
