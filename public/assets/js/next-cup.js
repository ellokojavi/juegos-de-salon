/**
 * The next cup of a group (D-654): when a cup ends, any of its players can set up the one after it, and the finished cup
 * keeps which one it is (`torneos/<code>/next`: `{ code, by, at }`, written with the new cup, once). Everyone else finds
 * it where they already look: under the old cup's podium (cup/game.js) and on La Copa's card on the home page, here.
 *
 * The home page reads it over REST, only for a cup of this phone that ended in the last RECENT_DAYS, so it loads none of
 * La Copa's code (D-378). A next cup that was deleted, or that is over too, counts as none: another one may follow.
 */
import { el } from './ui.js';
import { countOffer } from './count-offer.js';

const PREFIX = 'juegos-de-salon:copa:';
export const RECENT_DAYS = 14;
const DAY = 864e5;

export const TEXT = {
  es: {
    ask: '¿Jugamos otra? La próxima la puede armar cualquiera.', make: '🏆 Armar la próxima copa', name: 'La próxima copa', friends: '🏆 Armar una copa con mis amigos',
    by: 'La armó {name} con el mismo grupo.', mine: 'La armaste tú con el mismo grupo.', count: 'Ya entraron {n}.', card: '{name} armó la próxima copa.', enter: 'Entrar', open: 'Abrir',
    today: 'Parte hoy', tomorrow: 'Parte mañana', on: 'Parte el {day}', short: ['Hoy', 'Mañana'], running: 'Día {d} de {n}', taken: 'Alguien de tu grupo ya armó la próxima copa. Está bajo el podio.',
    after: 'La copa que sigue a «{cup}», con el mismo grupo', finds: 'Quienes jugaron la copa anterior también la encuentran bajo su podio y al entrar al sitio.',
  },
  en: {
    ask: 'One more? Anyone can set up the next cup.', make: '🏆 Set up the next cup', name: 'The next cup', friends: '🏆 Set up a cup with my friends',
    by: '{name} set it up with the same group.', mine: 'You set it up with the same group.', count: '{n} are in.', card: '{name} set up the next cup.', enter: 'Join', open: 'Open',
    today: 'Starts today', tomorrow: 'Starts tomorrow', on: 'Starts {day}', short: ['Today', 'Tomorrow'], running: 'Day {d} of {n}', taken: 'Someone in your group already set up the next cup. It is under the podium.',
    after: 'The cup after “{cup}”, with the same group', finds: 'Whoever played the last cup also finds it under its podium and on the home page.',
  },
  pt: {
    ask: 'Vamos de novo? Qualquer um pode montar a próxima copa.', make: '🏆 Montar a próxima copa', name: 'A próxima copa', friends: '🏆 Montar uma copa com meus amigos',
    by: '{name} montou com o mesmo grupo.', mine: 'Você montou com o mesmo grupo.', count: 'Já entraram {n}.', card: '{name} montou a próxima copa.', enter: 'Entrar', open: 'Abrir',
    today: 'Começa hoje', tomorrow: 'Começa amanhã', on: 'Começa {day}', short: ['Hoje', 'Amanhã'], running: 'Dia {d} de {n}', taken: 'Alguém do seu grupo já montou a próxima copa. Está embaixo do pódio.',
    after: 'A copa depois de «{cup}», com o mesmo grupo', finds: 'Quem jogou a copa anterior também a encontra embaixo do pódio e ao entrar no site.',
  },
};
const words = lang => TEXT[lang] || TEXT.es;
const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

/**
 * What the next cup is for this player, or null when there is none to show (never set up, deleted or over). `next` is the
 * finished cup's own, `cup` the new one (`{ meta, players, closed, fin }`), `mine` whether this phone is in it and `jid`
 * its player. Pure, for node.
 */
export function nextState({ next, cup, now, mine = false, jid = null }) {
  const m = cup?.meta;
  if (!next?.code || !m?.win?.[1] || now >= Math.min(m.end, cup.fin ?? Infinity)) return null;
  const players = Object.values(cup.players || {}).filter(p => p && !p.out);
  const inside = mine || !!(jid && players.some(p => p.j === jid));
  let d = 0;
  while (d < m.days && now >= m.win[d + 1]?.a) d++;
  return {
    code: next.code, name: cup.players?.[m.admin]?.name || '', n: players.length, inside,
    open: now < m.joinUntil && cup.closed !== true, start: m.win[1].a, tz: m.tz, day: d, days: m.days,
  };
}

/** When it starts, for the ticket's tab: today or tomorrow on the cup's own calendar, else its day; once on, which day it is. `short` for the home card's narrow tab. */
export function whenText(s, lang, now, short = false) {
  const T = words(lang);
  if (s.day > 0) return fmt(T.running, { d: s.day, n: s.days });
  const date = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: s.tz });
  const ahead = Math.round((Date.parse(date(s.start)) - Date.parse(date(now))) / DAY);
  if (ahead <= 1) return short ? T.short[Math.max(0, ahead)] : ahead === 1 ? T.tomorrow : T.today;
  // One part at a time: asked together, English comes out as «3 Sun»
  const part = o => new Date(s.start).toLocaleDateString(lang, { timeZone: s.tz, ...o }).replace(/[.,]/g, '');
  const day = `${part({ weekday: 'short' })} ${part({ day: 'numeric' })}`;
  return short ? day : fmt(T.on, { day });
}

/** The ticket under the podium (or at La Copa's entrance, `place` 'entrance'): Uno al día's shape in La Copa's gold (base.css `.uad-fin.open-cup`). `own`: this player set it up. */
export function nextTicket(s, { lang, now, href, own = false, place = 'podium' }) {
  const T = words(lang);
  const msg = own ? T.mine : fmt(T.by, { name: s.name });
  const a = el('a', { class: 'uad-fin open-cup', id: 'next-cup', href },
    el('span', { class: 'uad-fin-mes' }, whenText(s, lang, now)),
    el('span', { class: 'uad-fin-txt' },
      el('span', { class: 'uad-fin-n' }, el('span', { 'aria-hidden': 'true' }, '🏆'), el('span', {}, T.name)),
      el('span', { class: 'uad-fin-msg' }, s.n > 1 ? `${msg} ${fmt(T.count, { n: s.n })}` : msg)),
    el('span', { class: 'uad-fin-ir' }, s.inside || !s.open ? T.open : T.enter));
  return countOffer(a, `next-cup-${place}`);
}

/** This phone's cups that ended lately, the latest first: `[code]`. Pure over `store`, for node. */
export function endedCups(store = globalThis.localStorage, now = Date.now()) {
  const read = k => { try { return JSON.parse(store?.getItem(PREFIX + k) || 'null'); } catch (_) { return null; } };
  const mine = read('mias');
  return (Array.isArray(mine) ? mine : [])
    .map(c => ({ code: c?.code, end: Math.min(Number(c?.fin) || Infinity, Number(read(`lista:${c?.code}`)?.fin) || Infinity) }))
    .filter(c => c.code && c.end <= now && c.end > now - RECENT_DAYS * DAY)
    .sort((a, b) => b.end - a.end).map(c => c.code);
}

/** The next cup of one of this phone's finished ones that it can still join and has not, or null. Never throws. */
export async function pendingNext({ store = globalThis.localStorage, now = Date.now(), fetchFn = (...a) => globalThis.fetch(...a), base } = {}) {
  try {
    const codes = endedCups(store, now).slice(0, 3);
    if (!codes.length) return null;
    const db = base || (await import('./firebase-config.js')).firebaseConfig.databaseURL;
    const get = path => fetchFn(`${db}/${path}.json`, { cache: 'no-store', signal: AbortSignal.timeout?.(4000) }).then(r => (r.ok ? r.json() : null));
    const read = k => { try { return JSON.parse(store?.getItem(k) || 'null'); } catch (_) { return null; } };
    const mine = (read(`${PREFIX}mias`) || []).map(c => c?.code), jid = read('juegos-de-salon:jugador')?.jid || null;
    for (const code of codes) {
      const next = await get(`torneos/${code}/next`);
      if (!next?.code) continue;
      const [meta, players, closed, fin] = await Promise.all(['meta', 'players', 'closed', 'fin'].map(k => get(`torneos/${next.code}/${k}`)));
      const s = nextState({ next, cup: { meta, players, closed, fin }, now, mine: mine.includes(next.code), jid });
      if (s?.open && !s.inside) return s;
    }
  } catch (_) { /* no signal: the card as always */ }
  return null;
}

/** La Copa's card on the home page, inviting to the group's next cup. One that already takes the player to a day of theirs stays as it is. */
export async function nextCupCard(card, { lang = 'es', root = './', now = Date.now() } = {}) {
  if (!card || card.classList.contains('copa-hoy')) return false;
  const s = await pendingNext({ now });
  const meta = card.querySelector('.meta'), tag = card.querySelector('.tag');
  if (!s || !meta || !tag || card.classList.contains('copa-hoy')) return false;
  const T = words(lang), said = `${fmt(T.card, { name: s.name })}${s.n > 1 ? ` ${fmt(T.count, { n: s.n })}` : ''}`;
  card.href = `${root}cup/?${s.code}`;
  card.classList.add('open-cup');
  card.setAttribute('aria-label', `${said} ${T.enter}`);
  tag.textContent = said;
  card.querySelector('.copa-mes')?.remove();
  card.prepend(el('span', { class: 'copa-mes', 'aria-hidden': 'true' }, whenText(s, lang, now, true)));
  meta.replaceChildren(el('span', { class: 'copa-hoy-chip jugar', id: 'copa-hoy-chip' }, `🏆 ${T.enter}`));
  countOffer(card, 'next-cup-home');
  return true;
}
