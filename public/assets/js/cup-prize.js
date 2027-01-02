/**
 * The prize of a cup that has one (the owner, 2026-12-23: «una chapita de premio para el ganador de la copa de fin de
 * año, incluido splash de felicitación»): a gold achievement nobody else can earn, and the window that hands it over.
 * First, the open New Year's cup of 2026 (D-648). The achievement is in the catalogue (badges.js) and is read from the
 * cup's podium, public and kept for the medal table, so nothing new is stored about anyone.
 *
 * The window opens once per player, on whichever comes first after the cup ends: the home page, in place of that
 * cup's recap (recap.js), or the cup's own podium (cup/game.js). A countdown, 3, 2, 1, and the medal lands among
 * fireworks: the achievement window's card (achievement-window.js) with the year engraved. Reduced motion: no countdown.
 * Behind the flag `year-cup-prize`. Preview with a lab key: `/?recap=prize-demo`. lab: #seccion-year-cup-prize
 */
import { announced, markAnnounced } from './secret-achievements.js';

/** The cups with a prize, by code: the achievement, the year on its medal, and when the cup ends. */
export const PRIZES = Object.freeze({
  GCKXJ: Object.freeze({ id: 'year-cup-2026', year: '2026', end: Date.parse('2027-01-01T03:00:00Z'), path: 'cup/?new-year' }),
});
export const PRIZE_FLAG = 'year-cup-prize';
/** Whether these podiums (`[{ code, l }]`, the player's own) hold achievement `id`: 1st, alone or shared. Pure. */
export const wonPrize = (id, podiums = []) => (podiums || []).some(p => p?.l === 1 && Object.hasOwn(PRIZES, p.code) && PRIZES[p.code].id === id);

/**
 * The prizes this phone handed over, each with the player who got it (`{ id: jid }`): the cup's podium reaches the server
 * when someone opens its board, which may be after its champion taps «Ver mi logro».
 */
export const WON_KEY = 'juegos-de-salon:cup-prize';
const kept = (store = globalThis.localStorage) => { try { return JSON.parse(store.getItem(WON_KEY) || '{}') || {}; } catch (_) { return {}; } };
export const prizesOf = (jid, store) => (jid ? Object.entries(kept(store)).filter(([, j]) => j === jid).map(([id]) => id) : []);
function keepPrize(id) {
  try {
    const jid = JSON.parse(localStorage.getItem('juegos-de-salon:jugador') || 'null')?.jid;
    if (jid) localStorage.setItem(WON_KEY, JSON.stringify({ ...kept(), [id]: jid }));
  } catch (_) { /* the podium will tell */ }
}

export const TEXTS = {
  es: { name: 'Campeón de Año Nuevo', kicker: '🏆 ¡Ganaste la copa!', text: 'Terminaste 1.º entre {n} jugadores en la última copa del año. Este logro no se vuelve a entregar.', go: '🎖️ Ver mi logro', cup: 'Ver el podio y compartir' },
  en: { name: 'New Year champion', kicker: '🏆 You won the cup!', text: 'You finished 1st of {n} players in the last cup of the year. This achievement will never be given again.', go: '🎖️ See my achievement', cup: 'See the podium and share' },
  pt: { name: 'Campeão de Ano Novo', kicker: '🏆 Você ganhou a copa!', text: 'Você terminou em 1º entre {n} jogadores na última copa do ano. Esta conquista não será entregue de novo.', go: '🎖️ Ver minha conquista', cup: 'Ver o pódio e compartilhar' },
};

/** The prize due: the cup has one, this player finished 1st, and it was not handed over yet (`told`). Pure. */
export function duePrize({ code, place, told = {} }) {
  const p = Object.hasOwn(PRIZES, code) ? PRIZES[code] : null;
  return p && place === 1 && !told[p.id] ? p : null;
}

const ROOT = new URL('../../', import.meta.url);
/** The laurel and the ribbon with the year, over the round medal. */
const engraving = year => `<g fill="none" stroke="var(--m3)" stroke-width="3" stroke-linecap="round" opacity=".75">
    ${[0, 1, 2, 3, 4].map(i => { const a = (150 + i * 22) * Math.PI / 180, b = (30 - i * 22) * Math.PI / 180, r = 46; return [a, b].map((t, k) => { const x = 60 + r * Math.cos(t), y = 60 + r * Math.sin(t), d = k ? -1 : 1; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(4 * d).toFixed(1)} -8 ${(9 * d).toFixed(1)} -7"/>`; }).join(''); }).join('')}</g>
  <path d="M14 92 L106 92 L99 101 L106 110 L14 110 L21 101 Z" fill="var(--pink)" stroke="var(--card-ink)" stroke-width="2.5" stroke-linejoin="round"/>
  <text x="60" y="107" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="17" letter-spacing="2" fill="#fff">${year}</text>`;

/** 3, 2, 1 over the dark, as the year's last seconds. Resolves when it ends, at once with reduced motion. */
function countdown() {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  const layer = Object.assign(document.createElement('div'), { className: 'splash-capa cp-cuenta' });
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  return new Promise(done => {
    let n = 3;
    const tick = () => {
      if (!n) { layer.remove(); return done(); }
      layer.replaceChildren(Object.assign(document.createElement('b'), { textContent: String(n--) }));
      setTimeout(tick, 750);
    };
    // A tap skips it
    layer.addEventListener('click', () => { n = 0; });
    tick();
  });
}

/** Hands the prize over: the countdown and the window. Resolves with 'go', 'cup' or 'close'. */
export async function showPrize(prize, { lang = 'es', players = 2, onBoard = false } = {}) {
  if (document.querySelector('.splash-capa')) return 'close';
  const T = TEXTS[lang] || TEXTS.es;
  const { loadCss } = await import('./load-css.js');
  const [{ showAchievement }] = await Promise.all([import('./achievement-window.js'), loadCss(new URL('assets/css/achievement-window.css', ROOT).href)]);
  await countdown();
  const how = await showAchievement({ id: prize.id, tier: 'gold', icon: '🥂', name: T.name, text: T.text.replace('{n}', players) },
    { lang, secret: null, kicker: T.kicker, goText: T.go, laterText: T.cup, engraved: engraving(prize.year), cls: 'cp-premio' });
  if (how === 'later' && !onBoard) location.href = new URL(prize.path, ROOT).href;
  return how === 'later' ? 'cup' : how;
}

/** After a cup ends: the prize, if it is due for whoever looks, once. True when its window opened. Never throws. */
export async function celebratePrize({ code, place, players, lang, onBoard = false }) {
  try {
    if (!Object.hasOwn(PRIZES, code) || place !== 1) return false;
    const { flag } = await import('./flags.js');
    if (!(await flag(PRIZE_FLAG))) return false;
    // Told on another phone of this player is told here (told-sync.js)
    await import('./told-sync.js').then(m => m.syncTold()).catch(() => {});
    const prize = duePrize({ code, place, told: announced() });
    if (!prize || document.querySelector('.splash-capa')) return false;
    markAnnounced(prize.id);
    keepPrize(prize.id);
    showPrize(prize, { lang, players, onBoard });
    return true;
  } catch (_) { return false; }
}
