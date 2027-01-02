/**
 * The first-visit welcome (the owner, 2026-12-11), behind the flag `welcome`: what a phone that has never
 * been here sees on the home page in place of a campaign's splash (home-windows.js opens it, once). A
 * newcomer does not know what the site is, and a splash about one game among thirty does not say.
 *
 * Two screens over the page:
 *
 *   1. «Bienvenido a Juegos de Salón»: what the site is, in a line and four points (how many games, how
 *      short, alone or with friends, free and with no account), and one button to the games.
 *   2. The games, a row of cards that slides under the finger: each card is a game seen in play (its clip,
 *      welcome-clips.js; a game with no clip yet shows its icon), its name, its line and Play, which opens
 *      the game's cover. Only the card in the middle plays its clip; its neighbours peek from both sides,
 *      so it reads as something to swipe. Over the row, the home page's own rows narrow it (Populares, Nuevos,
 *      Solo o con amigos, Destreza, Lógica…: `shelves` in home-carousels.js, the one classification, D-643;
 *      thirty clips in a row tire, a row leaves a handful); under it, «Juego al azar» throws the home page's
 *      own dice (azar.js) among the games of the row chosen, for whoever cannot decide.
 *
 * ✕, Escape, a tap outside and the link under each screen close it at any time.
 * Reduced motion: no clip plays, each card shows its still.
 */
import { el } from './ui.js';
import { gameIcon } from './game-icon.js';
import { tirar, alAzar, TEXTOS as AZAR } from './azar.js';
import { ALL_GAMES, PORTADA } from './games.js';
import { shelves, shelfTitle } from './home-carousels.js';
import { COMMON } from './i18n.js';
import { clipsOf, ratioOf } from './welcome-clips.js';
import { loadCss } from './load-css.js';
import { param } from './parametros.js';
import { welcomeChanges, lookBand, WELCOME_DAY_KEY } from './welcome-measure.js';
import { localDate } from './daily-recap.js';

/** The site's root, from this file's own address: where a game's `path` and a clip's start. */
const ROOT = typeof document === 'undefined' ? '' : new URL('../../', import.meta.url).href;

/** The welcome's id among the panel's campaigns (its counters, the timeline): the same as its mark in the seen list. */
export const WELCOME_CAMPAIGN = 'welcome';

/** «More than N games»: the games on offer, rounded down to a five the count is over (29 → 25, 30 → 25). */
export const roundDown = n => Math.max(5, Math.floor((n - 1) / 5) * 5);

export const TEXT = {
  es: {
    title: 'Bienvenido a\nJuegos de Salón',
    lead: 'Juegos para entretenerte un rato, cuando quieras.',
    // Each point: its emoji, its words in two parts (what stands out, and the rest) and the whole sentence
    // The number of games as a headline (the «hero» looks, the owner 2026-12-11: «Más de 25 juegos», in tornasol)
    headline: n => [`Más de ${n}`, 'juegos', 'para elegir'],
    points: n => [['🎮', `Más de ${n}`, 'juegos distintos'], ['⏱', 'Pocos minutos', 'por partida'], ['👥', 'Solo o con amigos', 'en un celular o en varios'], ['🎁', 'Gratis', 'sin instalar y sin cuenta']],
    start: 'Ver los juegos', skip: 'Ahora no',
    find: 'Encuentra tu juego', swipe: 'Desliza y elige. Gratis y sin cuenta.', all: 'Todos', kinds: 'Cómo elegir', games: 'Juegos',
    play: 'Jugar', browse: 'Prefiero mirar todos', close: 'Cerrar', minutes: m => `${m} min`,
  },
  en: {
    title: 'Welcome to\nJuegos de Salón',
    lead: 'Games to pass the time, whenever you like.',
    headline: n => [`More than ${n}`, 'games', 'to choose from'],
    points: n => [['🎮', `More than ${n}`, 'different games'], ['⏱', 'A few minutes', 'per game'], ['👥', 'Alone or with friends', 'on one phone or several'], ['🎁', 'Free', 'no install, no account']],
    start: 'See the games', skip: 'Not now',
    find: 'Find your game', swipe: 'Swipe and choose. Free, no account.', all: 'All', kinds: 'How to choose', games: 'Games',
    play: 'Play', browse: 'I’d rather see them all', close: 'Close', minutes: m => `${m} min`,
  },
  pt: {
    title: 'Boas-vindas ao\nJuegos de Salón',
    lead: 'Jogos para se divertir um pouco, quando quiser.',
    headline: n => [`Mais de ${n}`, 'jogos', 'para escolher'],
    points: n => [['🎮', `Mais de ${n}`, 'jogos diferentes'], ['⏱', 'Poucos minutos', 'por partida'], ['👥', 'Sozinho ou com amigos', 'num celular ou em vários'], ['🎁', 'De graça', 'sem instalar e sem conta']],
    start: 'Ver os jogos', skip: 'Agora não',
    find: 'Encontre seu jogo', swipe: 'Deslize e escolha. De graça e sem conta.', all: 'Todos', kinds: 'Como escolher', games: 'Jogos',
    play: 'Jogar', browse: 'Prefiro ver todos', close: 'Fechar', minutes: m => `${m} min`,
  },
};

/**
 * How the four points are drawn (the owner, 2026-12-11: the list of boxed lines looked dated). Compared side by
 * side at /labs/welcome/points/; `?points=<look>` shows one in the welcome itself.
 * The «hero» family puts the number of games first, as a headline («25 juegos»), and the other three under it:
 *   hero         the headline in the title's type, the three as a row of chips
 *   hero-tiles   the headline, the three as three small tiles side by side (emoji over the words)
 *   hero-line    the headline, the three as short centred lines, no boxes
 * The others give the four points the same weight:
 *   tiles        two by two, each a tile: the emoji in a tinted disc, what stands out, the rest under it
 *   badges       no boxes: a round badge of a colour per point, what stands out in bold and the rest beside it
 *   stickers     two by two, each a solid colour slightly turned, like stickers on a box of games
 *   list         the first version: one boxed line each
 */
export const POINT_LOOKS = ['hero-tiles', 'hero-line', 'hero', 'tiles', 'badges', 'stickers', 'list'];
export const POINT_LOOK = 'hero-tiles';  // C3, the owner's choice (2026-12-11, after C4)

/** The four points in `look`, as one list; a «hero» look takes `headline` ([number, word, rest]) for the first. */
export function pointsList(points, look = POINT_LOOK, headline = null) {
  const hero = look.startsWith('hero');
  const ul = el('ul', { class: `welcome-puntos welcome-puntos--${look}${hero ? ' welcome-puntos--hero-familia' : ''}` });
  points.forEach(([emoji, big, rest], i) => {
    if (hero && i === 0 && headline) {
      const [n, word, more] = headline;
      ul.append(el('li', { class: 'welcome-punto welcome-punto--1 welcome-punto--titular' },
        el('span', { class: 'welcome-punto-texto' },
          el('b', { class: 'welcome-punto-grande' }, el('span', { class: 'welcome-titular-numero' }, n), ' ', el('span', { class: 'welcome-titular-palabra' }, word)),
          el('span', { class: 'welcome-punto-resto' }, more))));
      return;
    }
    const icon = el('span', { class: 'welcome-punto-icono', 'aria-hidden': 'true' }, emoji);
    const words = look === 'list' ? [el('span', {}, `${big} ${rest}`)]
      : look === 'badges' ? [el('span', {}, el('b', {}, big), ` ${rest}`)]
        : [el('b', { class: 'welcome-punto-grande' }, big), el('span', { class: 'welcome-punto-resto' }, rest)];
    ul.append(el('li', { class: `welcome-punto welcome-punto--${i + 1}` }, icon, el('span', { class: 'welcome-punto-texto' }, words)));
  });
  return ul;
}

/**
 * The first screen, «Bienvenido a Juegos de Salón», as a window: what the site is and the way on. Its own function so
 * /labs/welcome/points/ can draw it once per look; `onStart`, `onSkip` and `x` (its ✕) come from the welcome.
 */
export function helloWindow({ lang = 'es', count, look = POINT_LOOK, onStart, onSkip, x = null, extra = null }) {
  const T = TEXT[lang] || TEXT.es;
  return el('section', { class: 'splash splash--hero welcome', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vitrina-title', tabindex: '-1', lang },
    x,
    el('header', { class: 'splash-cabeza' },
      el('div', { class: 'splash-emoji', 'aria-hidden': 'true' }, '🎲'),
      el('h2', { class: 'splash-titulo', id: 'vitrina-title' }, T.title),
      el('p', { class: 'splash-lead' }, T.lead)),
    pointsList(T.points(roundDown(count)), look, T.headline(roundDown(count))),
    el('button', { type: 'button', class: 'btn btn--yellow', onClick: onStart }, T.start),
    extra,
    el('button', { type: 'button', class: 'splash-luego', onClick: onSkip }, T.skip));
}

/** The game a newcomer sees first when the welcome opens on the games (the owner, 2026-12-24): one look says how it is played. */
export const FIRST_GAME = 'aletazo';

/** A clip wider than this is shown whole, with bands, not cropped to the card's square: its action runs side to side. */
const WIDE = 1.25;

/**
 * Opens the welcome over the page, once its styles are in. `intro: false` opens on the games, which then say what the
 * site is themselves, with FIRST_GAME in front (flag `welcome-direct`, lab: #seccion-welcome-direct). Resolves
 * 'play' (a card's Play), 'dice' (the dice was thrown and the game opens by itself) or 'close'. `record` counts it for
 * the panel's 📣 Campaigns as the campaign `welcome` (shown, reach, play, close; start and finish of the game it opens):
 * only a newcomer's real welcome, never `?welcome` nor the lab.
 * The games and their order are the home page's (`PORTADA`), grouped as its rows (`shelves`, D-643): «Todos» walks
 * them row by row, as the page does. The arguments are for the tests.
 */
export async function showWelcome({ lang = 'es', intro = true, record = false, base = ROOT, games = PORTADA, clips = clipsOf(), rows = shelves(games) } = {}) {
  if (document.querySelector('.splash-capa')) return 'close';
  // Both sheets in before anything is drawn: the window is the splash's, the row is its own
  await Promise.all([loadCss(`${ROOT}assets/css/splash.css`), loadCss(`${ROOT}assets/css/welcome.css`)]);
  if (document.querySelector('.splash-capa')) return 'close';
  // The panel's counters: the campaign's (D-461, `splash/welcome/…`, the splash's own tracker) and the welcome's
  // own (D-645, `welcome/…`, welcome-measure.js). Only a newcomer's real welcome counts (`record`)
  const track = record ? await Promise.all([import('./splash.js'), import('./transport/stats.js'), import('./transport/cleanup.js')]).then(([m, st, cl]) => {
    const t = m.splashTracker(WELCOME_CAMPAIGN);
    m.whenVisible(() => t(m.firstReach(WELCOME_CAMPAIGN) ? ['shown', 'reach'] : ['shown']));
    // The day this phone was welcomed, to count its return on a later day (home-windows.js)
    try { localStorage.setItem(WELCOME_DAY_KEY, localDate(Date.now())); } catch (_) { /* no return counted */ }
    const own = (events, extra) => {
      try { const s = st.stats(); s.api.patch(st.dayPath(s.fp.env, cl.dayOf(Date.now())), welcomeChanges(events, extra)).catch(() => {}); } catch (_) { /* best effort */ }
    };
    return { count: e => t(e), via: () => m.markVia(WELCOME_CAMPAIGN), own, dwell: ms => t([m.dwellBand(ms)]) };
  }).catch(() => null) : null;
  // How the visit went, for the counts: when the introduction opened, and the cards looked at on the games
  const opened = Date.now();
  let onIntro = intro, introTimed = false;
  const looked = new Set();
  // The time on the introduction (the campaign's t0/t1/t2): counted once, when it is left, whichever way
  const leaveIntro = () => { if (onIntro && !introTimed) { introTimed = true; track?.dwell(Date.now() - opened); } onIntro = false; };
  const T = TEXT[lang] || TEXT.es;
  const name = o => (o && typeof o === 'object' ? o[lang] || o.es || '' : o || '');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offered = ALL_GAMES.filter(g => g.available && !g.oculto && !g.labs && !g.bodega);
  // Every game once, in the home page's order of rows; each row's games for its chip
  const cards = rows.flatMap(r => r.games);
  if (!intro) cards.sort((a, b) => (b.id === FIRST_GAME) - (a.id === FIRST_GAME));

  // The open New Year's cup, while it can be joined (open-cup.js, flag open-cup-invite); a slow answer never holds the welcome back.
  // lab: #seccion-open-cup-invite
  const openLine = await Promise.race([import('./open-cup.js').then(m => m.welcomeLine({ lang, root: base })), new Promise(ok => setTimeout(() => ok(null), 1200))]).catch(() => null);
  if (document.querySelector('.splash-capa')) return 'close';
  return new Promise(done => {
    let closed = false, watch = null;
    const close = how => {
      if (closed) return; closed = true;
      // Leaving for a game (a card's Play) counts `play` and marks the game it opens (start, finish); closing counts `close`,
      // and where: on the introduction (`skip`) or on the games (`leave`, with how many cards were looked at)
      if (how === 'play') { track?.count(['play']); track?.via(); }
      else if (how === 'close') { track?.count(['close']); track?.own(onIntro ? ['skip'] : ['leave', lookBand(looked.size)]); }
      if (intro) leaveIntro(); else track?.dwell(Date.now() - opened);
      removeEventListener('keydown', keys);
      watch?.disconnect();
      layer.classList.add('sale');
      setTimeout(() => { layer.remove(); done(how); }, 180);
    };
    const keys = e => { if (e.key === 'Escape' && !document.querySelector('.azar-capa')) close('close'); };
    const x = () => el('button', { type: 'button', class: 'splash-x', 'aria-label': T.close, onClick: () => close('close') }, '✕');
    const backdrop = el('div', { class: 'splash-fondo', onClick: () => close('close') });
    const layer = el('div', { class: 'splash-capa' }, backdrop);
    const put = box => { layer.querySelector('section')?.remove(); layer.append(box); box.focus({ preventScroll: true }); };

    // 1. What Juegos de Salón is
    const hello = () => {
      layer.classList.remove('vitrina-capa');
      put(helloWindow({ lang, count: offered.length, look: POINT_LOOKS.includes(param('points')) ? param('points') : POINT_LOOK, onStart: () => { leaveIntro(); track?.own(['browse']); browse(); }, onSkip: () => close('close'), x: x(), extra: openLine }));
    };

    const card = g => {
      const clip = clips[g.id], wide = clip && ratioOf(clip) > WIDE;
      const media = !clip ? el('div', { class: 'vitrina-icono', 'aria-hidden': 'true' }, gameIcon(g))
        : still ? el('img', { class: 'vitrina-clip', src: base + name(clip.still), alt: '' })
          : el('video', { class: 'vitrina-clip', muted: true, loop: true, playsinline: true, preload: 'none', poster: base + name(clip.img), 'data-src': base + name(clip.video), 'aria-hidden': 'true' });
      // `muted` as an attribute is not enough for a video made by script: without the property a phone refuses to play it
      if (media.tagName === 'VIDEO') media.muted = true;
      return el('article', { class: 'vitrina-carta', 'data-game': g.id },
        el('div', { class: `vitrina-pantalla${wide ? ' vitrina-pantalla--entera' : ''}` },
          // A wide clip leaves bands above and below: its own still, blurred, fills them
          wide && el('div', { class: 'vitrina-fondo', style: `background-image:url("${base + name(clip.still)}")`, 'aria-hidden': 'true' }), media),
        el('div', { class: 'vitrina-cuerpo' },
          el('h3', { class: 'vitrina-nombre' }, clip && gameIcon(g), clip && ' ', name(g.name)),
          el('p', { class: 'vitrina-frase' }, name(g.tagline)),
          el('div', { class: 'chips vitrina-datos' },
            g.duration && el('span', { class: 'chip' }, `⏱ ${T.minutes(g.duration)}`)),
          el('a', { class: 'btn btn--yellow', href: base + g.path, onClick: () => { track?.own(['card', lookBand(looked.size)], { game: g.id }); close('play'); } }, `▶ ${T.play}`)));
    };

    // 2. The games: the home page's rows over the row of cards, the dice under it
    const browse = () => {
      const row = el('div', { class: 'vitrina-fila', role: 'group', 'aria-label': T.games });
      const count = el('p', { class: 'vitrina-cuenta', 'aria-hidden': 'true' });
      let shown = cards;
      // Only the card in the middle is the one on stage: it plays its clip, the others wait on their poster
      const stage = now => {
        if (now?.dataset.game) looked.add(now.dataset.game);
        const all = [...row.children];
        for (const c of all) {
          const on = c === now, v = c.querySelector('video');
          c.classList.toggle('activa', on);
          if (!v) continue;
          if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => { /* the poster stays */ }); } else v.pause();
        }
        count.textContent = `${all.indexOf(now) + 1} / ${all.length}`;
      };
      watch?.disconnect();
      watch = new IntersectionObserver(seen => {
        const mid = seen.filter(s => s.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (mid) stage(mid.target);
      }, { root: row, threshold: 0.6 });
      const fill = id => {
        shown = id ? rows.find(r => r.id === id).games : cards;
        watch.disconnect();
        row.replaceChildren(...shown.map(card));
        // A name too long for a narrow card (Toque y Fama: Palabra at 320 px) shrinks until it fits on one line
        for (const n of row.querySelectorAll('.vitrina-nombre')) {
          for (let px = parseFloat(getComputedStyle(n).fontSize); n.scrollWidth > n.clientWidth + 1 && px > 14; px -= 1) n.style.fontSize = `${px - 1}px`;
        }
        row.scrollTo({ left: 0, behavior: 'instant' });
        for (const c of row.children) watch.observe(c);
        stage(row.firstElementChild);
      };
      // One chip per way of choosing, all in sight; the one chosen in yellow
      const chip = (id, label) => el('button', { type: 'button', class: 'chip-btn', 'aria-pressed': 'false', 'data-row': id || '', onClick: e => {
        for (const b of bar.children) { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
        if (id) track?.own([], { row: id });
        fill(id);
      } }, label);
      // The home page's rows, in its order, after «all»: the same names and the same games (D-643)
      const bar = el('div', { class: 'vitrina-tipos', role: 'group', 'aria-label': T.kinds }, chip(null, T.all),
        rows.map(r => chip(r.id, `${r.emoji} ${shelfTitle(r.id, lang, COMMON[lang] || COMMON.es)}`)));
      bar.firstElementChild.classList.add('on'); bar.firstElementChild.setAttribute('aria-pressed', 'true');
      // The home page's dice, among the games of the row chosen: it rolls over everything and opens what came out
      const dice = el('button', { type: 'button', class: 'btn btn--cyan btn--sm vitrina-azar', onClick: () => {
        const pool = shown.filter(alAzar);
        if (!pool.length) return;
        for (const v of row.querySelectorAll('video')) v.pause();
        // The game is drawn here, not inside the dice, so the count can name it
        const elegido = pool[Math.floor(Math.random() * pool.length)];
        if (!intro) track?.dwell(Date.now() - opened);
        track?.count(['play']); track?.via(); track?.own(['dice', lookBand(looked.size)], { game: elegido.id });
        tirar(pool, { lang, base, T: AZAR[lang] || AZAR.es, elegido });
        done('dice');
      } }, el('span', { 'aria-hidden': 'true' }, '🎲'), ` ${(AZAR[lang] || AZAR.es).boton}`);
      const box = el('section', { class: `vitrina${intro ? '' : ' vitrina--directa'}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vitrina-title', tabindex: '-1', lang },
        Object.assign(x(), { className: 'splash-x vitrina-x' }),
        el('h2', { class: 'splash-titulo vitrina-titulo', id: 'vitrina-title' }, intro ? T.find : T.title.replace('\n', ' ')),
        !intro && el('p', { class: 'splash-lead vitrina-lead' }, T.swipe),
        bar, row, count, dice,
        // The open cup's line takes the place of the link: the ✕ closes too, and a short phone has no room for both
        !intro && openLine ? openLine : el('button', { type: 'button', class: 'splash-luego', onClick: () => close('close') }, T.browse));
      // A tap on the empty room around the cards closes it too, as a tap outside a window does
      box.addEventListener('click', e => { if (e.target === box) close('close'); });
      layer.classList.add('vitrina-capa');
      put(box);
      fill(null);
    };

    addEventListener('keydown', keys);
    document.body.append(layer);
    if (intro) hello(); else browse();
  });
}
