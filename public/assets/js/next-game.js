/**
 * «Otro juego»: the card under a result that offers one more game, with a clip of it being played behind the words
 * (lab flag `next-game-card`, lab: #seccion-next-game-card; the owner's pick «Fondo», 2026-12-24).
 *
 * For whoever is new here: until this phone has finished KNOWN different games (about four in ten people never start a
 * second one). It goes under Uno al día's ticket, never in its place, and not beside the open cup's (fin.js decides
 * where). One game: from the home page's own row of the game just finished (`shelves`, D-643), the most played first,
 * never one finished on this phone, and the next one of the row each time it was seen (C-21: every game that can be
 * played alone is in, with no list to keep but its clip's cut).
 *
 * Preview with a lab key: `?next=demo` on a game's page shows it whatever was played, and counts nothing.
 */
import { el } from './ui.js';
import { flag } from './flags.js';
import { labAccess } from './lab-access.js';
import { gameIcon } from './game-icon.js';
import { pickLang } from './i18n.js';
import { loadCss } from './load-css.js';
import { param } from './parametros.js';
import { PORTADA, rangoJugadores, isIndividualMode } from './games.js';
import { countOffer } from './count-offer.js';

/** From this many different games finished on, the phone's player knows their way and the card stays away. */
export const KNOWN = 3;
/** The games already offered on this phone, so the next result offers the next one. */
export const OFFERED_KEY = 'juegos-de-salon:next-game';
const DONE_KEY = 'juegos-de-salon:jugados';

export const TEXT = {
  es: { tab: 'Otro juego · {m} min', go: '▶ Probar' },
  en: { tab: 'Another game · {m} min', go: '▶ Try it' },
  pt: { tab: 'Outro jogo · {m} min', go: '▶ Jogar' },
};

/** A game's name in its address and in its clip's file: the last folder of its page (`queens`). */
export const clipName = g => String(g?.path || '').split(/[?#]/)[0].split('/').filter(x => x && x !== '.').pop() || '';

/** Whether to offer a game to this phone: `done`, the games it finished; `from`, the one just finished. Pure. */
export const isNew = (done, from) => new Set([...done, from]).size < KNOWN;

/**
 * The game to offer after `from`. `rows` are the home page's (`shelves`), `offered` the ids already offered. In the
 * same row first, then the others in the page's order; when every one was offered, it starts over. Pure, for node.
 */
export function nextGame(rows, { from, done = [], offered = [] } = {}) {
  const alone = g => g.id !== from && g.path && rangoJugadores(g.players)[0] <= 1 && !done.includes(g.id);
  const mine = rows.find(r => r.games.some(g => g.id === from));
  const pool = [...(mine?.games || []), ...rows.filter(r => r !== mine).flatMap(r => r.games)].filter(alone);
  const near = (mine?.games || []).filter(alone);
  return pool.find(g => !offered.includes(g.id)) || near[0] || pool[0] || null;
}

const list = (store, key) => { try { const v = JSON.parse(store.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };

/** The clip, or its still for a phone that asks for less motion or to save data. It plays only while in sight. */
function clip(src) {
  const box = el('span', { class: 'next-clip', 'aria-hidden': 'true' });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData === true;
  const pic = still ? el('img', { src: `${src}.jpg`, alt: '' }) : el('video', { poster: `${src}.jpg`, preload: 'none', tabindex: '-1' });
  pic.addEventListener('error', () => box.remove());
  if (!still) {
    // As properties too: Safari reads them from the element, not from what el() writes
    Object.assign(pic, { muted: true, loop: true, playsInline: true });
    for (const k of ['muted', 'playsinline']) pic.setAttribute(k, '');
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { pic.pause(); return; }
      if (!pic.src) pic.src = `${src}.mp4`;
      pic.play()?.catch(() => { /* a phone saving battery: the still stays */ });
    }, { threshold: 0.2 }).observe(pic);
  }
  box.append(pic);
  return box;
}

/** The card: Uno al día's ticket shape, in cyan. */
export function card(g, { lang, root, demo }) {
  const T = TEXT[lang] || TEXT.es;
  return el('a', { class: 'next-game', id: 'btn-next-game', 'data-game': g.id, href: `${root}${g.path.replace(/^\.\//, '')}${demo ? '?next=demo' : ''}` },
    clip(new URL(`../splash/next/${clipName(g)}`, import.meta.url).href),
    el('span', { class: 'uad-fin-mes' }, T.tab.replace('{m}', String(g.duration).replace('-', '–'))),
    el('span', { class: 'uad-fin-txt' },
      el('span', { class: 'uad-fin-n' }, el('span', { class: 'next-icon', 'aria-hidden': 'true' }, gameIcon(g, { size: 1 })), el('span', {}, pickLang(g.name, lang))),
      el('span', { class: 'uad-fin-msg' }, pickLang(g.tagline, lang))),
    el('span', { class: 'uad-fin-ir' }, T.go));
}

/**
 * The card for the result on screen, or null: the flag off, someone who knows three games, a result played by several
 * (`mode`: they are choosing the rematch together) or no connection. Never throws.
 */
export async function nextCard({ lang = 'es', root = '../', mode = null } = {}) {
  try {
    if (mode && mode !== 'cpu' && !isIndividualMode(mode)) return null;
    if (document.documentElement.dataset.connection === 'offline' || navigator.onLine === false) return null;
    if (!(await flag('next-game-card'))) return null;
    const demo = param('next') === 'demo' && !!(await labAccess());
    const here = location.href.slice(new URL(root, location.href).href.length).split(/[/?#]/)[0];
    const from = PORTADA.find(g => clipName(g) === here)?.id || here;
    const done = demo ? [] : list(localStorage, DONE_KEY);
    if (!demo && !isNew(done, from)) return null;
    const store = demo ? sessionStorage : localStorage;
    // The home page's rows, loaded only for whoever gets the card; without 🔥 nor ✨, so a game is in its kind's row
    const { shelves } = await import('./shelves.js');
    const offered = list(store, OFFERED_KEY);
    const g = nextGame(shelves(PORTADA, { top: new Set(), isNew: () => false }), { from, done, offered });
    if (!g || !(await loadCss(new URL('../css/next-game.css', import.meta.url).href))) return null;
    const a = card(g, { lang, root, demo });
    countOffer(a, 'next-game', { count: !demo, seen: () => { try { store.setItem(OFFERED_KEY, JSON.stringify([...offered.filter(x => x !== g.id), g.id].slice(-40))); } catch (_) { /* no storage: the same one again */ } } });
    return a;
  } catch (_) { return null; }
}
