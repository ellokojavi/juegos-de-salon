/**
 * The invitation to the open New Year's cup (cup/presets.js `new-year-open`, D-648), for whoever comes to the
 * site (the owner, 2026-12-22: few people will answer a message; everyone who comes in should be invited).
 * One module decides whether to invite, and five places only draw it: La Copa's card on the home page, the
 * result of a game played on its own (fin.js), the first-visit welcome (welcome.js), La Copa's entrance and the
 * board of another cup (cup/game.js), and the splash `new-year-cup`, which asks the same question (splash.js).
 *
 * It invites only while the cup can be joined: between FROM and UNTIL, once the owner created it, with sign-up open
 * and room left, and never someone who is already in it. Any doubt (no signal, no answer) is no invitation, so no button leads
 * nowhere. Behind the flag `open-cup-invite`. Preview for a lab key: `?invite=demo`.
 * lab: #seccion-open-cup-invite
 */
import { el } from './ui.js';
import { flag } from './flags.js';
import { labAccess } from './lab-access.js';
import { param, tiene } from './parametros.js';

/** The cup, as cup/presets.js has it (open-cup.test.mjs keeps them equal, so a page need not load La Copa's files). */
export const CUP = Object.freeze({ alias: 'new-year', start: '2026-12-29', max: 60 });
/** The invitation's own days: from noon on December 25 in Chile, as Christmas morning ends (the owner, 2026-12-22), until sign-up closes, as the 31st starts there. */
export const FROM = Date.parse('2026-12-25T15:00:00Z');
export const UNTIL = Date.parse('2026-12-31T03:00:00Z');
/** From how many players on the invitation says how many there are: «Ya hay 1» invites nobody. */
export const MIN_SHOWN = 3;

export const TEXT = {
  es: { name: 'Copa abierta de Año Nuevo', days: '29–31 dic', card: 'Copa abierta de Año Nuevo: entra con o sin grupo.', msg: 'Entra con o sin grupo. Del 29 al 31, un juego por día.', count: 'Ya hay {n} inscritos.', enter: 'Entrar', welcome: '🥂 Entrar a la copa abierta' },
  en: { name: "Open New Year's Cup", days: 'Dec 29–31', card: "Open New Year's Cup: join with or without a group.", msg: 'Join with or without a group. December 29 to 31, one game a day.', count: '{n} signed up.', enter: 'Join', welcome: '🥂 Join the open cup' },
  pt: { name: 'Copa aberta de Ano Novo', days: '29–31 dez', card: 'Copa aberta de Ano Novo: entre com ou sem grupo.', msg: 'Entre com ou sem grupo. De 29 a 31, um jogo por dia.', count: 'Já são {n} inscritos.', enter: 'Entrar', welcome: '🥂 Entrar na copa aberta' },
};

/**
 * Whether to invite, from what the server and this phone say: `{ code, n }` or null. Pure, for node.
 * `cup` is torneos/<code>'s `{ meta, players, closed, fin }`; `mine`, this phone's cup codes; `jid`, its player.
 */
export function invitation({ now, code, cup, mine = [], jid = null }) {
  if (!(now >= FROM && now < UNTIL) || !code || !cup?.meta) return null;
  if (cup.meta.alias !== CUP.alias || cup.meta.start !== CUP.start || cup.closed === true || cup.fin) return null;
  if (mine.includes(code)) return null;
  const players = Object.values(cup.players || {}).filter(p => p && !p.out);
  if (jid && players.some(p => p.j === jid)) return null;
  return players.length < CUP.max ? { code, n: players.length } : null;
}

const read = k => { try { return JSON.parse(globalThis.localStorage?.getItem(k) || 'null'); } catch (_) { return null; } };
/** The cups this phone is in: La Copa's own list (cup/cuenta.js). */
export const myCups = (get = read) => (Array.isArray(get('juegos-de-salon:copa:mias')) ? get('juegos-de-salon:copa:mias') : []).map(c => c?.code).filter(Boolean);

let asked = null;
/** The invitation for this visit, asked once per page; null when there is none. Never throws. */
export function openCup() {
  asked ??= (async () => {
    try {
      if (param('invite') === 'demo') return (await labAccess()) ? { code: null, n: 12, demo: true } : null;
      const now = Date.now();
      // The scripts and the screenshots see the site as always; outside its days nothing is asked of the server
      if (tiene('test') || !(now >= FROM && now < UNTIL) || !(await flag('open-cup-invite'))) return null;
      const { firebaseConfig } = await import('./firebase-config.js');
      const get = path => fetch(`${firebaseConfig.databaseURL}/${path}.json`, { cache: 'no-store', signal: AbortSignal.timeout?.(4000) }).then(r => (r.ok ? r.json() : null));
      const code = (await get(`torneoAlias/${CUP.alias}`))?.code;
      if (!code || myCups().includes(code)) return null;
      const [meta, players, closed, fin] = await Promise.all(['meta', 'players', 'closed', 'fin'].map(k => get(`torneos/${code}/${k}`)));
      return invitation({ now, code, cup: { meta, players, closed, fin }, mine: myCups(), jid: read('juegos-de-salon:jugador')?.jid });
    } catch (_) { return null; }
  })();
  return asked;
}

/**
 * Under a result, twice a day per phone at most: whoever plays five games is not asked five times (the player agent,
 * 2026-12-22), and Uno al día's ticket has its place back. Pure over `store`, for node.
 */
export const RESULT_KEY = 'juegos-de-salon:open-cup-results';
export const RESULTS_A_DAY = 2;
export function mayShowResult(store = globalThis.localStorage, now = Date.now()) {
  const d = new Date(now), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  try {
    const [day, n] = String(store.getItem(RESULT_KEY) || '').split(':');
    const seen = day === today ? Number(n) || 0 : 0;
    if (seen >= RESULTS_A_DAY) return false;
    store.setItem(RESULT_KEY, `${today}:${seen + 1}`);
    return true;
  } catch (_) { return true; } // no storage: nothing to count with
}

const words = lang => TEXT[lang] || TEXT.es;
const howMany = (T, n) => (n >= MIN_SHOWN ? ` ${T.count.replace('{n}', n)}` : '');
const link = (root, from) => `${root}cup/?${CUP.alias}&from=ny-${from}`;

/**
 * Counts an invitation shown and tapped, by place, with the campaigns' counters (`splash/invite-<place>/…`, D-461). A preview
 * counts nothing. Straight to the stats, not through splash.js: a game's page must not bring the campaigns' files along (D-378).
 */
const shown = new Set();
function count(node, place, inv) {
  if (inv.demo) return node;
  Promise.all([import('./transport/stats.js'), import('./transport/cleanup.js')]).then(([st, cl]) => {
    const add = event => {
      const s = st.stats();
      if (!s.fp.bot) s.api.patch(st.dayPath(s.fp.env, cl.dayOf(Date.now())), { [`splash/invite-${place}/${event}`]: { '.sv': { increment: 1 } } }).catch(() => {});
    };
    // Once a page: a cup's board draws itself again every minute
    if (!shown.has(place)) { shown.add(place); add('shown'); }
    node.addEventListener('click', () => add('play'));
  }).catch(() => {});
  return node;
}

/** The ticket: Uno al día's shape (base.css `.uad-fin`) in the cup's gold. */
export function ticket(inv, { lang = 'es', root = '../', place }) {
  const T = words(lang);
  return count(el('a', { class: 'uad-fin open-cup', id: 'open-cup-invite', href: link(root, place) },
    el('span', { class: 'uad-fin-mes', 'aria-hidden': 'true' }, T.days),
    el('span', { class: 'uad-fin-txt' },
      el('span', { class: 'uad-fin-n' }, el('span', { 'aria-hidden': 'true' }, '🥂'), el('span', {}, T.name)),
      el('span', { class: 'uad-fin-msg' }, `${T.msg}${howMany(T, inv.n)}`)),
    el('span', { class: 'uad-fin-ir' }, `🏆 ${T.enter}`)), place, inv);
}

/** Puts the ticket where `put(node)` says, when there is an invitation. */
export async function invite({ lang, root, place, put }) {
  const inv = await openCup();
  if (!inv || (place === 'result' && !mayShowResult())) return false;
  put(ticket(inv, { lang, root, place }));
  return true;
}

/**
 * La Copa's card on the home page: the open cup in place of what a cup is. A card that already takes the player to a day of
 * theirs (`copa-hoy`, cup-today.js) stays as it is.
 */
export async function inviteCard(card, { lang = 'es', root = './' } = {}) {
  const inv = await openCup();
  const meta = card?.querySelector('.meta'), tag = card?.querySelector('.tag');
  if (!inv || !meta || !tag || card.classList.contains('copa-hoy')) return false;
  const T = words(lang);
  card.href = link(root, 'home');
  card.classList.add('open-cup');
  card.setAttribute('aria-label', `${T.name}. ${T.enter}`);
  tag.textContent = `${T.card}${howMany(T, inv.n)}`;
  if (!card.querySelector('.copa-mes')) card.prepend(el('span', { class: 'copa-mes', 'aria-hidden': 'true' }, T.days));
  meta.replaceChildren(el('span', { class: 'copa-hoy-chip jugar', id: 'copa-hoy-chip' }, `🏆 ${T.enter}`));
  count(card, 'home', inv);
  return true;
}

/** The welcome's line, under its yellow button. */
export async function welcomeLine({ lang = 'es', root }) {
  const inv = await openCup();
  return inv ? count(el('a', { class: 'btn btn--ghost btn--sm', id: 'open-cup-invite', href: link(root, 'welcome') }, words(lang).welcome), 'welcome', inv) : null;
}
