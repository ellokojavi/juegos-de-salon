/**
 * One window per visit on the home page (D-431): the windows the home page opens on its own when it
 * loads go through this gate, which opens at most one of them, by a fixed priority:
 *
 *   0. the welcome (welcome.js, behind the flag `welcome`): only on a phone's first visit to the home page, in place of
 *      any campaign, which waits for its next visit (the owner, 2026-12-11: a newcomer does not know what the
 *      site is, and a splash about one game does not say)
 *   1. the recap (recap.js): La Copa's of a cup this phone played (D-423), or Uno al día's season (D-424)
 *   2. the duels that ended while the player was away (duel-result.js, behind the flag `rivals`), for a signed-in player
 *   3. the splash (splash.js, D-351): only the first campaign still to see; the next waits for another
 *      session (D-430's queue keeps its order; the owner, 2026-12-27): coming back to the home page after a game is the same one
 *      (`heldFrom`), and the welcome holds the campaigns just as long
 *   4. the install bubble (instalar.js, D-232)
 *
 * Whatever is not opened stays pending for a later visit. Windows the player opens by tapping (the
 * share sheet, the inbox, the install steps, menus) are not part of it, and neither is what is not a
 * window: the dice's arrival veil (llegada.js), Uno al día's app badge, or the lab's experiments bar
 * (`?lab`). `?recap=` and `?splash=` previews keep working as before.
 *
 * For everyone since the owner validated it in the lab (D-409, D-431).
 *
 * The choice is pure (`readPending`, `choose`), so node tests it without a DOM.
 */
import { queue, seenIds, readProfile, playedIds, PLAYED_KEY, SEEN_KEY as SPLASH_SEEN_KEY, openSplash, startSplash, loadActive } from './splash.js';
import { flag } from './flags.js';
import { dueCup, startRecap, MINE_KEY, SEEN_KEY as CUP_SEEN_KEY } from './recap.js';
import { dueSeason, DAILY_KEY, SEASON_SEEN_KEY, localDate } from './daily-recap.js';
import { INSTALAR_NO_KEY, pasosDe, globoInstalar, pospuesto } from './instalar.js';
import { param, tiene } from './parametros.js';
import { returnEvents, welcomeChanges, WELCOME_DAY_KEY, WELCOME_BACK_KEY } from './welcome-measure.js';

/** The order, first wins. A new window the home page opens on its own goes in here. */
export const PRIORITY = ['welcome', 'recap', 'duels', 'splash', 'install'];

/**
 * The welcome's mark, kept where the campaigns' are (the splash's seen list): a phone that was welcomed has
 * seen something, and so is no newcomer, with no key of its own.
 */
export const WELCOME_ID = 'welcome';
/** The same id names it among the panel's campaigns (its counters `splash/welcome/…`, the timeline). */
export const WELCOME_CAMPAIGN = WELCOME_ID;

const json = (raw, empty) => { try { const v = JSON.parse(raw ?? 'null'); return v ?? empty; } catch (_) { return empty; } };

/** The session's mark that this visit is the phone's first on the home page (index.html writes it before anything else). */
export const HOME_FIRST_KEY = 'juegos-de-salon:home-first';

/**
 * Whether this phone is new to the home page: it never opened it before this visit (`firstHome`, from
 * HOME_FIRST_KEY) and has seen nothing on it yet (a campaign closed, or the welcome itself, WELCOME_ID).
 * Games played elsewhere do not count (the owner, 2026-12-11): someone invited to a game by a link plays it
 * first, and gets the welcome the first time they reach the home page.
 */
export function isNewcomer(get, firstHome = false) {
  return !!firstHome && !seenIds(get(SPLASH_SEEN_KEY)).length;
}

/** The tab's mark of the campaign, or the welcome, that opened in this session: `{ id, at }`. */
export const SESSION_KEY = 'juegos-de-salon:home-window';
/** A tab left open longer than this (an installed app, a phone that never closes one) is another session. */
export const SESSION_MS = 4 * 60 * 60 * 1000;
/**
 * The campaign that opened in this session, or null: every other one waits for the next. That same one is not
 * held: a page reloaded before it was closed shows it again, as always.
 */
export function heldFrom(raw, now = Date.now()) {
  const m = json(raw, null);
  return m && typeof m.id === 'string' && Number.isFinite(m.at) && Math.abs(now - m.at) < SESSION_MS ? m.id : null;   // (a phone that sets its clock back is still in the same session)
}

/**
 * What is pending on this phone, from what it keeps (`get(key)` reads localStorage), in every format
 * it has kept: the splash's seen ids as a list or, before D-430, a bare id; the install bubble's "no
 * more" as '1'. `welcome` says whether the welcome's flag is on for this visitor, `firstHome` whether this is the phone's first visit to the home page. `active` and `campaigns` default to splash.js's. `installable` says whether this phone gets the bubble at all (pasosDe).
 */
export function readPending({ get, now = Date.now(), today = localDate(now), active, campaigns, installable = false, automated = false, newsOnce = false, welcome = false, firstHome = false, held = null, duels = false } = {}) {
  const list = key => { const v = json(get(key), []); return Array.isArray(v) ? v : []; };
  const days = Object.keys(json(get(DAILY_KEY), {})?.dias || {});
  return {
    welcome: welcome && !automated && isNewcomer(get, firstHome),
    recap: !!dueCup({ mine: list(MINE_KEY), seen: list(CUP_SEEN_KEY), now }) || !!dueSeason({ today, days, seen: list(SEASON_SEEN_KEY) }),
    duels: !!duels,
    splash: queue({ ...(active ? { active } : {}), ...(campaigns ? { campaigns } : {}), seen: seenIds(get(SPLASH_SEEN_KEY)), today: new Date(now), automated, profile: readProfile(get), ...(newsOnce ? { played: playedIds(get(PLAYED_KEY)) } : {}) }).filter(id => !held || id === held),
    install: installable && get(INSTALAR_NO_KEY) !== '1',
  };
}

/**
 * The one window to open on this visit, and what is left for later, by PRIORITY. `open` is
 * `{ kind, id? }` or null; `later`, the rest in order. A splash counts once per campaign: only the
 * first of the queue can open.
 */
export function choose(pending) {
  const all = [];
  for (const kind of PRIORITY) {
    if (kind === 'splash') for (const id of pending.splash || []) all.push({ kind, id });
    else if (pending[kind]) all.push({ kind });
  }
  return { open: all[0] || null, later: all.slice(1) };
}

/**
 * The order the gate tries them in: a recap that turns out to have nothing to show (no network, the
 * cup's data gone) gives way to the next. Only the first campaign of the queue is ever a candidate.
 */
export function candidates(pending) {
  const { open, later } = choose(pending);
  return (open ? [open, ...later] : []).filter(w => w.kind !== 'splash' || w.id === pending.splash[0]);
}

/**
 * Whether the catalogue this page loaded hides or shows a flag-launched game against what the flags say now
 * (`launched(id)` is games.js's `lanzado`): it was read before this phone had any flags, a first visit.
 * The home page loads again once when so; what must not be lost to that reload (the welcome) waits for it.
 */
export const staleCatalogue = (games, launched) => games.some(g => g.lanza && !!g.oculto === !!launched(g.lanza));

const automated0 = search => tiene('test', search) || globalThis.navigator?.webdriver === true;

/** Counts a welcomed phone's return (welcome-measure.js `returnEvents`), once. Never throws, never waits. */
function countReturn(now = Date.now()) {
  try {
    const ls = globalThis.localStorage;
    const events = returnEvents(ls?.getItem(WELCOME_DAY_KEY), ls?.getItem(WELCOME_BACK_KEY), localDate(now));
    if (!events.length) return;
    ls.setItem(WELCOME_BACK_KEY, '1');
    Promise.all([import('./transport/stats.js'), import('./transport/cleanup.js')]).then(([st, cl]) => {
      const s = st.stats();
      return s.api.patch(st.dayPath(s.fp.env, cl.dayOf(now)), welcomeChanges(events));
    }).catch(() => {});
  } catch (_) { /* best effort */ }
}

/**
 * What the home page calls once it has drawn. `T`, `url` and `tap` are the install bubble's.
 */
export async function startHomeWindows({ lang = 'es', T, url, tap, search = globalThis.location?.search ?? '' } = {}) {
  const recap = () => startRecap({ lang, search }).catch(() => false);
  // The new invitation (flag install-invite, lab: #seccion-install-invite): iridescent, its ✕ snoozes, and it waits for a first finished game
  const installNew = await flag('install-invite').catch(() => false);
  const install = () => { try { return !!globoInstalar({ T, url, tap, nuevo: installNew }); } catch (_) { return false; } };
  // ☕ The support card or its thank-you (`?support=`, support.js, D-449) is this visit's window
  if (param('support', search) !== null) return null;
  // A preview is the owner looking at one window: it opens that one and nothing else. `?splash=`
  // never yields to a recap this phone has pending (the panel's 👁 Preview, D-454)
  if (param('splash', search) !== null) { startSplash({ lang, search }); return; }
  if (param('recap', search) !== null) { recap(); return; }
  // A welcomed phone back on a later day (D-645): counted once, on its first home page visit after the day it was welcomed
  if (!automated0(search)) countReturn();
  // The welcome behind its flag (lab: #seccion-welcome). `?welcome` shows it on any phone that has the flag on,
  // without marking it: the owner's phone is never a newcomer's
  const welcome = await flag('welcome').catch(() => false);
  // Straight on the games, with no introduction to read first (flag welcome-direct). lab: #seccion-welcome-direct
  const greet = (record = false) => Promise.all([import('./welcome.js'), flag('welcome-direct').catch(() => false)]).then(([m, direct]) => m.showWelcome({ lang, record, intro: !direct })).catch(() => {});
  if (welcome && param('welcome', search) !== null) { greet(); return; }
  // Under the end-to-end scripts the splash never opens and the recap checks it itself (startRecap);
  // the install bubble does open, as it always did, so install-prompt.mjs still finds it
  const automated = tiene('test', search) || globalThis.navigator?.webdriver === true;
  // Each piece of news is told once (D-545, D-546), behind its flag (lab: #seccion-news-once): a visit that comes from a notification
  // came for that, so the home page opens none of its own windows on it; they wait for the next visit
  const newsOnce = !automated && await flag('news-once').catch(() => false);
  if (newsOnce && param('notif', search) !== null) return null;
  const get = k => { try { return globalThis.localStorage?.getItem(k) ?? null; } catch (_) { return null; } };
  // The campaigns on right now are the panel's, in Firebase (D-454); the scripts never ask
  const active = automated ? [] : await loadActive();
  const installable = !!pasosDe() && (!installNew || (playedIds(get(PLAYED_KEY)).length > 0 && !pospuesto()));
  let firstHome = false;
  try { firstHome = globalThis.sessionStorage?.getItem(HOME_FIRST_KEY) === '1'; } catch (_) { /* no storage: not new */ }
  // Duels that ended while I was away (flag rivals): only a signed-in player has any. lab: #seccion-rivals
  const duels = !!json(get('juegos-de-salon:jugador'), null)?.jid && await flag('rivals').catch(() => false);
  const held = heldFrom((() => { try { return globalThis.sessionStorage?.getItem(SESSION_KEY); } catch (_) { return null; } })());
  const hold = id => { try { globalThis.sessionStorage?.setItem(SESSION_KEY, JSON.stringify({ id, at: Date.now() })); } catch (_) { /* no storage: the next one may come in this session */ } };
  const pending = readPending({ get, active, installable, automated, newsOnce, welcome, firstHome, held, duels });
  for (const w of candidates(pending)) {
    // Marked as it opens, not as it closes: a newcomer who leaves for a game from it is not greeted again
    if (w.kind === 'welcome') {
      // A first visit draws the list from no flags at all, and the home page loads again once they arrive
      // (index.html, D-517): on that first, stale draw the welcome waits, unmarked, for the load that follows
      const { ALL_GAMES, lanzado } = await import('./games.js');
      if (staleCatalogue(ALL_GAMES, lanzado)) return null;
      try { globalThis.localStorage?.setItem(SPLASH_SEEN_KEY, JSON.stringify([...seenIds(get(SPLASH_SEEN_KEY)), WELCOME_ID])); } catch (_) { /* a phone that cannot remember is greeted again */ }
      hold(WELCOME_ID);
      setTimeout(() => greet(true), 350);
      return w;
    }
    if (w.kind === 'recap' && await recap()) return w;
    if (w.kind === 'duels' && await import('./duel-result.js').then(m => m.startDuelResults()).catch(() => false)) return w;
    // After the home page has drawn its list, so the window lands on a page that is already there
    if (w.kind === 'splash') { hold(w.id); openSplash(w.id, { lang }); return w; }
    if (w.kind === 'install' && install()) return w;
  }
  return null;
}
