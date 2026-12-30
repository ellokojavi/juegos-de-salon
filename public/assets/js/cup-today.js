/**
 * La Copa's card on the home page says what to do today (lab flag `copa-hoy`): with a day of one of
 * this phone's cups left to play, a ▶ Jugar hoy chip like One a Day's, and the card opens that day;
 * with nothing to play now and a day to come (flag `copa-espera`), the time left big, «5h», over «para el día 4»
 * («para empezar» before the cup starts), counting down; with the final played, the same over «para el cierre».
 * Beside the time, the player's place in that cup, «#3», as One a Day's (flag `cup-card-place`): `cupPlace`, `refreshCupPlace`.
 * With two cups or more active it speaks of the most urgent one and names it («Familia · día 4»);
 * with nothing left, the card stays as it always was.
 * With flag `copa-contexto` (did not prosper, La Bodega: the home page no longer asks it), the card also says which cup, the player's place and the day's game,
 * with a bar of the cup's days, and invites to create or join one when there is none (`contextCard`).
 *
 * It reads only what La Copa keeps on this phone each time a cup is opened (cup/cuenta.js
 * `porJugar`: the days left, with when each opens and closes, written again the moment a day's
 * result is sent), so the home page does not load La Copa (D-378). A ▶ Jugar hoy is then confirmed
 * with one small read of that day's result (`confirmCupCard`): a day played on another phone does
 * not invite to play it again.
 */
import { el } from './ui.js';
import { COMMON } from './i18n.js';
import { gameById } from './games.js';

const PREFIX = 'juegos-de-salon:copa:';

/**
 * The codes of the cups this phone keeps: "Tus copas" (`mias`), then those it keeps a copy of
 * without being in that list, the cups of the Rankings player joined on another phone (D-220).
 */
function cupCodes(store, read) {
  const mias = read('mias');
  const codes = (Array.isArray(mias) ? mias : []).map(c => c?.code).filter(Boolean);
  try {
    for (let i = 0; i < (store?.length ?? 0); i++) {
      const m = /^juegos-de-salon:copa:(?:hoy|lista):([A-Z0-9]+)$/.exec(store.key(i) || '');
      if (m && !codes.includes(m[1])) codes.push(m[1]);
    }
  } catch (_) { /* only "Tus copas" */ }
  return codes;
}

/** Of this phone's cups' days open now, the one that closes first: `{ code, dia }`, or null. Pure, for node. */
export function pendingCup(store = globalThis.localStorage, now = Date.now()) {
  const read = k => { try { return JSON.parse(store?.getItem(PREFIX + k) || 'null'); } catch (_) { return null; } };
  let best = null;
  for (const code of cupCodes(store, read)) {
    const days = read(`hoy:${code}`);
    // A day the cup's kept copy already shows played is not offered again
    const L = read(`lista:${code}`), pid = read(`sesion:${code}`)?.pid;
    for (const [d, a, b] of Array.isArray(days) ? days : []) {
      if (now >= a && now < b && !(pid && L?.results?.[d]?.[pid]) && (!best || b < best.b)) best = { code, dia: d, b };
    }
  }
  return best && { code: best.code, dia: best.dia };
}

/** With nothing open now, the next day of this phone's cups to open: `{ code, dia, at }`, or null. Pure, for node. */
export function nextCupDay(store = globalThis.localStorage, now = Date.now()) {
  const read = k => { try { return JSON.parse(store?.getItem(PREFIX + k) || 'null'); } catch (_) { return null; } };
  let best = null;
  for (const code of cupCodes(store, read)) {
    const days = read(`hoy:${code}`);
    for (const [d, a] of Array.isArray(days) ? days : []) if (a > now && (!best || a < best.at)) best = { code, dia: d, at: a };
  }
  return best;
}

/**
 * With no day to come, the cup of this phone that closes first among those whose final it already played:
 * `{ code, at }`, `at` being when it closes. Read from the "Tus copas" copy (cup/cuenta.js `lista`). Pure, for node.
 */
export function finalPlayed(store = globalThis.localStorage, now = Date.now()) {
  const read = k => { try { return JSON.parse(store?.getItem(PREFIX + k) || 'null'); } catch (_) { return null; } };
  let best = null;
  for (const code of cupCodes(store, read)) {
    const L = read(`lista:${code}`);
    const m = L?.meta, pid = Object.keys(L?.players || {})[0], last = m?.days;
    const end = Math.min(m?.end ?? 0, L?.fin ?? Infinity);
    if (pid && m?.win?.[last] && now >= m.win[last].a && now < end && L.results?.[last]?.[pid] && (!best || end < best.at)) best = { code, at: end };
  }
  return best;
}

/**
 * The name of cup `code` when this phone has another one active too (days left to play, or its final played and still
 * open), so the card says which it speaks of; '' with only one, or without its name. Pure, for node.
 */
export function cupLabel(code, store = globalThis.localStorage, now = Date.now()) {
  const read = k => { try { return JSON.parse(store?.getItem(PREFIX + k) || 'null'); } catch (_) { return null; } };
  const active = c => {
    const days = read(`hoy:${c}`);
    if (Array.isArray(days) && days.some(([, , b]) => now < b)) return true;
    return !!finalPlayed({ getItem: k => (k === `${PREFIX}mias` ? JSON.stringify([{ code: c }]) : store.getItem(k)) }, now);
  };
  if (!cupCodes(store, read).some(c => c !== code && active(c))) return '';
  const mias = read('mias');
  return read(`lista:${code}`)?.meta?.name || (Array.isArray(mias) && mias.find(c => c?.code === code)?.copa) || '';
}

/** «5h», «1d 3h», «12m», and from three days on only the days, «5d»: how long `ms` is, never below a minute. */
export function untilText(ms) {
  const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60), d = Math.floor(h / 24);
  // Compact (#1029): «6h» keeps the chip on one line at 320 px and reads the same in the four
  // languages; the minutes show only in the last hour, where they matter (the player's own suggestion)
  const hr = m >= 60 ? Math.floor(m / 60) : 0;
  return d >= 3 ? `${d}d` : d ? `${d}d${h % 24 ? ` ${h % 24}h` : ''}` : hr ? `${hr}h` : `${m}m`;
}

/** Puts the chip on La Copa's card when a day is waiting; returns whether it did. */
export function decorateCupCard(card, { lang = 'es', store = globalThis.localStorage, now = Date.now(), wait = false, context = false, play = false, place = false } = {}) {
  const done = decorate(card, { lang, store, now, wait, place });
  if (context) contextCard(card, { lang, store, now });
  if (play) playChip(card, lang);
  return done;
}

/**
 * Flag copa-jugar: with no day to play and nothing to wait for, the card's button is a gold one-line
 * «🏆 Jugar» (the owner's choice), as wide as the card, in place of 👥 and ⏱ or of «Crea o únete a una Copa».
 */
export function playChip(card, lang = 'es') {
  const meta = card?.querySelector('.meta');
  if (!meta) return false;
  const chip = card.querySelector('#copa-hoy-chip');
  if (chip && !chip.classList.contains('invita')) return false;
  const T = (COMMON[lang] || COMMON.es).cupToday;
  meta.replaceChildren(el('span', { class: 'copa-hoy-chip jugar', id: 'copa-hoy-chip' }, `🏆 ${T.enter}`));
  return true;
}

function decorate(card, { lang, store, now, wait, place }) {
  const p = pendingCup(store, now);
  const meta = card?.querySelector('.meta');
  if (!meta) return false;
  // How the card was before any chip, to draw it again once the server says a day is played
  card.__original ||= { href: card.getAttribute('href'), meta: meta.cloneNode(true), tag: card.querySelector('.tag')?.cloneNode(true) };
  const T = (COMMON[lang] || COMMON.es).cupToday;
  if (!p) {
    if (!wait) return false;
    const mark = code => (place ? placeMark(cupPlace(code, store), T, lang) : null);
    return waitChip(card, meta, T, nextCupDay(store, now), store, now, mark) || finalChip(card, meta, T, finalPlayed(store, now), store, now, mark);
  }
  card.href = `${card.getAttribute('href')}?${p.code}&day=${p.dia}`;
  card.classList.add('copa-hoy');
  const name = cupLabel(p.code, store, now);
  card.setAttribute('aria-label', name ? `${T.aria}: ${name}` : T.aria);
  // The chip takes the place of 👥 and ⏱, so the card keeps its height, as One a Day's does
  meta.replaceChildren(dayChip(T, name));
  return true;
}

/** ▶ Jugar hoy, with the cup's name under it when there is more than one. */
const dayChip = (T, name) => el('span', { class: `copa-hoy-chip${name ? ' con-nombre' : ''}`, id: 'copa-hoy-chip' }, `▶ ${T.play}`, name ? el('span', { class: 'copa-nombre' }, name) : '');

/**
 * The player's place in cup `code`, from the copy La Copa keeps on this phone: `{ at, of }`; null when they are alone in it
 * or before their first day played, when everyone shares the first place with 0 points. Pure, for node.
 */
export function cupPlace(code, store = globalThis.localStorage) {
  let L = null;
  try { L = JSON.parse(store?.getItem(`${PREFIX}lista:${code}`) || 'null'); } catch (_) { return null; }
  const played = Object.values(L?.results || {}).some(r => r && Object.keys(r).length);
  return played && L.place?.at && L.place.of > 1 ? { at: L.place.at, of: L.place.of } : null;
}

/** «#3» in One a Day's figure and colours, read aloud as «Vas 3.º de 6.»; null without a place. */
const placeMark = (p, T, lang) => p && el('span', { class: 'copa-lugar', role: 'img', 'aria-label': fill(T.place, { pos: ordinal(p.at, lang), n: p.of }) }, `#${p.at}`);

/** The time left, big (its units small), over what it is for: `one` with a single cup, or the cup's name and `many`; `mark`, the place, at its left. */
function countdown(code, name, one, many, mark) {
  const time = el('span', { class: 'copa-tiempo' });
  const foot = el('span', { class: 'copa-pie' }, ...(name ? [el('span', { class: 'copa-nombre' }, name), el('span', { class: 'copa-que' }, ` · ${many}`)] : [one]));
  const chip = el('span', { class: `copa-hoy-chip espera${mark ? ' con-lugar' : ''}`, id: 'copa-hoy-chip', 'data-cup': code }, mark || '', time, foot);
  const set = ms => {
    const parts = untilText(ms).split(' ');
    time.replaceChildren(...parts.flatMap((p, i) => [p.slice(0, -1), el('small', {}, p.slice(-1) + (i < parts.length - 1 ? ' ' : ''))]));
    if (mark) fitPlace(chip, !!name);
  };
  if (mark && globalThis.ResizeObserver) {
    // Drawn, turned, or its letters just loaded: measured again, in the next frame so that fitting is not observed as a loop
    const seen = new ResizeObserver(() => (chip.isConnected ? requestAnimationFrame(() => fitPlace(chip, !!name)) : seen.disconnect()));
    seen.observe(chip);
    document.fonts?.ready.then(() => fitPlace(chip, !!name));
  }
  return { chip, set };
}

/**
 * Fits the place and the time in the box as they are drawn, never from an assumed width of a figure (a phone may draw its
 * text bigger): what the time is for goes under both when it does not fit beside the place, or when it names the cup
 * (`named`); then the two figures shrink if they still do not fit on their line.
 */
function fitPlace(chip, named) {
  if (!chip.isConnected || !chip.clientWidth) return;
  const [place, time, foot] = chip.children, css = getComputedStyle(chip), gap = parseFloat(css.columnGap) || 0;
  const room = chip.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - gap;
  chip.style.removeProperty('--size');
  chip.classList.remove('junto');
  chip.classList.toggle('junto', named || place.scrollWidth + Math.max(time.scrollWidth, foot.scrollWidth) > room);
  // Measured again after each step: the time's unit stops shrinking at its smallest readable size
  for (let size = 1, turn = 0; turn < 4; turn++) {
    const need = place.scrollWidth + time.scrollWidth;
    if (need <= room) break;
    size *= (room / need) * 0.97;
    chip.style.setProperty('--size', size.toFixed(3));
  }
}

/**
 * The card as it was, then decorated again from what this phone keeps now: back from a cup's day
 * (bfcache) the page comes as it was, ▶ Jugar el día N included, though that day is played.
 */
export function redrawCupCard(card, { lang = 'es', store = globalThis.localStorage, now = Date.now(), wait = false, context = false, play = false, place = false } = {}) {
  if (card?.__original) {
    card.href = card.__original.href; card.classList.remove('copa-hoy'); card.removeAttribute('aria-label');
    card.querySelector('.meta')?.replaceWith(card.__original.meta.cloneNode(true)); restoreContext(card);
  }
  return decorateCupCard(card, { lang, store, now, wait, context, play, place });
}

/**
 * The ▶ Jugar hoy chip, confirmed with the server (`torneos/<code>/results/<day>/<pid>`, public over
 * REST, D-470): a day played on another phone, or whose result reached the server after this phone
 * last read the cup, leaves this phone's list of days to play, and the card is drawn again from
 * it. `fetchFn` and `base` are for node. Resolves true when it changed the card.
 */
export async function confirmCupCard(card, { lang = 'es', store = globalThis.localStorage, wait = false, context = false, play = false, place = false, fetchFn = (...a) => globalThis.fetch(...a), base } = {}) {
  try {
    const p = pendingCup(store);
    const pid = p && JSON.parse(store.getItem(`${PREFIX}sesion:${p.code}`) || 'null')?.pid;
    if (!pid || !card?.classList.contains('copa-hoy')) return false;
    base ||= (await import('./firebase-config.js')).firebaseConfig.databaseURL;
    const r = await fetchFn(`${base}/torneos/${p.code}/results/${p.dia}/${pid}.json`);
    if (!r.ok || (await r.json()) == null) return false;
    const days = JSON.parse(store.getItem(`${PREFIX}hoy:${p.code}`) || '[]').filter(([d]) => d !== p.dia);
    if (days.length) store.setItem(`${PREFIX}hoy:${p.code}`, JSON.stringify(days)); else store.removeItem(`${PREFIX}hoy:${p.code}`);
    redrawCupCard(card, { lang, store, wait, context, play, place });
    // Another day of another cup may still be open: confirm that one too
    await confirmCupCard(card, { lang, store, wait, context, play, place, fetchFn, base });
    return true;
  } catch (_) { return false; }
}

/** How long a place read from the server is good for: coming back to the tab does not read the cup again before. */
const PLACE_FRESH_MS = 5 * 60000;
const placeAsked = new Map();

/**
 * The place beside the time left, as it is now (flag cup-card-place): the copy on this phone is from the last time the cup
 * was opened, and the others go on playing. It asks La Copa's own table (cup-lines.js), keeps the answer in that copy and
 * draws the card again. `ask` is for node and the tests. Resolves true when the place changed.
 */
export async function refreshCupPlace(card, { ask, test = false, store = globalThis.localStorage, now = Date.now(), ...opts } = {}) {
  try {
    const code = card?.querySelector('#copa-hoy-chip.espera')?.dataset.cup;
    if (!code || now - (placeAsked.get(code) ?? -Infinity) < PLACE_FRESH_MS) return false;
    const read = k => JSON.parse(store.getItem(PREFIX + k) || 'null');
    const pid = read(`sesion:${code}`)?.pid || Object.keys(read(`lista:${code}`)?.players || {})[0];
    if (!pid) return false;
    placeAsked.set(code, now);
    ask ||= (await import('./cup-lines.js')).askCups;
    const line = (await ask([{ code, p: pid }], { test }))[code];
    // Not read (no signal): asked again the next time the page is looked at
    if (!line) { placeAsked.delete(code); return false; }
    const L = read(`lista:${code}`), was = cupPlace(code, store);
    if (!L || (was?.at === line.place && was?.of === line.of)) return false;
    L.place = line.place ? { at: line.place, of: line.of } : null;
    store.setItem(`${PREFIX}lista:${code}`, JSON.stringify(L));
    redrawCupCard(card, { ...opts, store, place: true });
    return true;
  } catch (_) { return false; }
}

/** Nothing to play now and a day to come: the time left until it opens, counting down while the page is open. */
function waitChip(card, meta, T, n, store, now, mark) {
  if (!n) return false;
  const name = cupLabel(n.code, store, now), day = { day: n.dia };
  const { chip, set } = countdown(n.code, name, n.dia === 1 ? T.toStart : fill(T.toDay, day), fill(T.theDay, day), mark(n.code));
  card.href = `${card.getAttribute('href')}?${n.code}`;
  card.classList.add('copa-hoy');
  meta.replaceChildren(chip);
  set(n.at - now);
  const tick = setInterval(() => {
    if (!chip.isConnected) return clearInterval(tick);
    // Once it opens, the chip becomes ▶ Jugar hoy
    if (Date.now() >= n.at) { clearInterval(tick); card.href = `${card.href.split('?')[0]}?${n.code}&day=${n.dia}`; chip.replaceWith(dayChip(T, name)); return; }
    set(n.at - Date.now());
  }, 30000);
  return true;
}

/** The final played: the time left until the cup closes, counting down; gone once it does. */
function finalChip(card, meta, T, f, store, now, mark) {
  if (!f) return false;
  const { chip, set } = countdown(f.code, cupLabel(f.code, store, now), T.toClose, T.theClose, mark(f.code));
  const old = meta.cloneNode(true);
  card.href = `${card.getAttribute('href')}?${f.code}`;
  card.classList.add('copa-hoy');
  meta.replaceChildren(chip);
  set(f.at - now);
  const tick = setInterval(() => {
    if (!chip.isConnected) return clearInterval(tick);
    if (Date.now() >= f.at) { clearInterval(tick); meta.replaceWith(old); return; }
    set(f.at - Date.now());
  }, 30000);
  return true;
}

/**
 * The cups of this phone still on, as the card tells them (flag copa-contexto): `{ code, name, days,
 * day, played, place, game, next, final }`. `day` is the day the card speaks of (the one to play, or
 * else the last opened), `played` the days already played. Read from the "Tus copas" copy, which La Copa
 * writes with the place and each day's game (cup/engine.js `recorteLista`). Pure, for node.
 */
export function activeCups(store = globalThis.localStorage, now = Date.now()) {
  const read = k => { try { return JSON.parse(store?.getItem(PREFIX + k) || 'null'); } catch (_) { return null; } };
  const pending = pendingCup(store, now);
  const out = [];
  for (const code of cupCodes(store, read)) {
    const L = read(`lista:${code}`), m = L?.meta, pid = read(`sesion:${code}`)?.pid || Object.keys(L?.players || {})[0];
    if (!m?.win || !m.days || !pid || L.players?.[pid]?.out) continue;
    const end = Math.min(m.end ?? Infinity, L.fin ?? Infinity);
    if (now >= end || now < (m.win[1]?.a ?? Infinity) - 24 * 3600e3) continue;
    const days = read(`hoy:${code}`) || [];
    const open = days.find(([d, a, b]) => now >= a && now < b && !L.results?.[d]?.[pid]);
    let opened = 0;
    for (let d = 1; d <= m.days; d++) if (now >= (m.win[d]?.a ?? Infinity)) opened = d;
    const next = days.find(([, a]) => a > now)?.[0] || null;
    const day = open?.[0] || opened || 1;
    const played = [];
    for (let d = 1; d <= m.days; d++) if (L.results?.[d]?.[pid]) played.push(d);
    out.push({ code, name: m.name || '', days: m.days, day, played, place: L.place || null, open: !!open, next, final: day === m.days, games: L.games || calendarIds(m.cal), names: L.names || [], first: pending?.code === code });
  }
  // The cup the button opens goes first
  return out.sort((a, b) => b.first - a.first);
}

/**
 * Each day's game id from the cup's calendar (`meta.cal`), for a copy kept before `recorteLista` saved
 * `games`: as cup/engine.js `calendario` reads it (`id:variant`, a trio day `a+b+c`, two old ids
 * replaced), without loading La Copa (D-378).
 */
const OLD_IDS = { solitario: 'reinas', dudo: 'letras' };
export const calendarIds = cal => String(cal || '').split(',').filter(Boolean).map(x => { if (x.includes('+')) return 'trio'; const id = x.split(':')[0]; return OLD_IDS[id] || id; });

const ordinal = (n, lang) => {
  if (lang !== 'en') return `${n}.º`;
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
  return `${n}${s}`;
};
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
/** The name of day `d`'s game: the one La Copa kept, or the site's list's. */
const gameName = (c, d, lang) => {
  const id = c.games[d - 1], g = id && gameById(id);
  return c.names[d - 1] || (g ? g.name[lang] || g.name.es : (COMMON[lang] || COMMON.es).cupToday.games?.[id] || '');
};

/** The day bar: played days, the day it speaks of, the rest. */
function bar(c) {
  return el('div', { class: 'copa-dias', 'aria-hidden': 'true' },
    ...Array.from({ length: c.days }, (_, i) => el('i', { class: c.played.includes(i + 1) ? 'ok' : i + 1 === c.day && !c.played.includes(c.day) ? 'hoy' : '' })));
}

/** «Vas 2.º de 6.», on the final «Vas 2.º, a 40 pts de Ana.»; empty without a place. */
function placeText(c, T, lang) {
  const p = c.place;
  if (!p?.at || !p.of) return '';
  const pos = ordinal(p.at, lang);
  return c.final && p.leader && p.gap > 0 ? fill(T.behind, { pos, pts: p.gap, name: p.leader }) : fill(T.place, { pos, n: p.of });
}

/** «Hoy: Conexiones.» (or the next day's game, once today's is played), bold. */
function gameLine(c, T, lang) {
  const d = c.open ? c.day : c.next;
  const g = d && gameName(c, d, lang);
  if (!g) return [];
  const [a, b] = (c.open ? T.today : T.next).split('{game}');
  return [a, el('b', {}, g), b];
}

/** Puts back the card's text as it was before `contextCard`. */
function restoreContext(card) {
  card.querySelector('.copa-mes')?.remove();
  card.classList.remove('copa-ctx');
  if (card.__original?.tag) card.querySelector('.tag')?.replaceWith(card.__original.tag.cloneNode(true));
}

/**
 * Flag copa-contexto: the cup's name in a pill on the border (One a Day's month), the place first and
 * then the game, the day bar and the button saying which day; with two or more cups one line each
 * (two at most, then «y N más»); with none, ▶ Crea o únete a una Copa. Long names end in «…».
 */
export function contextCard(card, { lang = 'es', store = globalThis.localStorage, now = Date.now() } = {}) {
  const meta = card?.querySelector('.meta'), tag = card?.querySelector('.tag');
  if (!meta || !tag) return false;
  card.__original ||= { href: card.getAttribute('href'), meta: meta.cloneNode(true), tag: tag.cloneNode(true) };
  card.__original.tag ||= tag.cloneNode(true);
  restoreContext(card);
  const T = (COMMON[lang] || COMMON.es).cupToday;
  const cups = activeCups(store, now);
  card.classList.add('copa-ctx');
  const chip = card.querySelector('#copa-hoy-chip');
  if (!cups.length) {
    if (!chip) meta.replaceChildren(el('span', { class: 'copa-hoy-chip invita', id: 'copa-hoy-chip' }, `▶ ${T.join}`));
    return true;
  }
  const one = cups.length === 1, c = cups[0];
  const pill = one ? (c.final ? `🏆 ${T.final} · ${c.name}` : c.name) : fill(T.cups, { n: cups.length });
  card.prepend(el('span', { class: 'copa-mes', title: pill }, pill));
  const body = card.querySelector('.tag');
  if (one) {
    const place = placeText(c, T, lang);
    // On the final the pill and the button already say it: no «Hoy: La Gran Final»
    const game = c.final && c.open ? [] : gameLine(c, T, lang);
    // Without the place (a cup kept before it was saved, or with nobody else yet): which day it is
    const lead = place || fill(T.dayOf, { day: c.day, days: c.days });
    const words = [lead, game.length ? ' ' : '', ...game].filter(Boolean);
    body.replaceChildren(...words, bar(c));
  } else {
    const rows = cups.slice(0, 2).flatMap(x => {
      const g = gameName(x, x.open ? x.day : x.next || x.day, lang);
      const tail = [x.place?.at && ordinal(x.place.at, lang), g].filter(Boolean).join(' · ');
      return [el('div', { class: 'copa-fila' }, el('b', {}, x.name), tail ? el('span', {}, `· ${tail}`) : ''), bar(x)];
    });
    if (cups.length > 2) rows.push(el('div', { class: 'copa-fila mas' }, fill(T.more, { n: cups.length - 2 })));
    body.replaceChildren(...rows);
  }
  // The ▶ button says which day of the first cup, the one it opens
  if (chip && !chip.classList.contains('espera')) chip.textContent = `▶ ${c.final ? T.playFinal : fill(T.playDay, { day: c.day })}`;
  return true;
}
