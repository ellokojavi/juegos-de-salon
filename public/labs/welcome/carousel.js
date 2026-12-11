/**
 * PROTOTYPE (lab only, the owner 2026-12-11): the welcome's second variant, a carousel to browse by eye
 * instead of answering questions (welcome.js is the first). Nothing here is wired to the home page yet.
 *
 * Over the page, one line says what the site is and a row of cards slides under the finger: each card is
 * a game seen in play (its clip, the one its launch campaign already has, clips.js), its name, its line
 * and Play. Only the card in the middle plays its clip; its neighbours peek from both sides, so it reads
 * as something to swipe. The last card is the way to the whole list. ✕, Escape, a tap outside and
 * «I'd rather look around» close it at any time.
 *
 * Reduced motion: no clip plays, each card shows its still.
 */
import { el } from '../../assets/js/ui.js';
import { gameIcon } from '../../assets/js/game-icon.js';
import { roundDown } from './welcome.js';
import { ratioOf } from './clips.js';

export const TEXT = {
  es: {
    kicker: 'Te damos la bienvenida', title: 'Encuentra tu juego',
    lead: n => `Más de ${n} juegos cortos, gratis y sin cuenta. Desliza para verlos en acción.`,
    play: 'Jugar', browse: 'Prefiero mirar todos', close: 'Cerrar', games: 'Juegos',
    more: n => `Y ${n} juegos más`, all: 'Ver todos', minutes: m => `${m} min`,
  },
  en: {
    kicker: 'Welcome', title: 'Find your game',
    lead: n => `More than ${n} short games, free and with no account. Swipe to see them in action.`,
    play: 'Play', browse: 'I’d rather look around', close: 'Close', games: 'Games',
    more: n => `And ${n} more games`, all: 'See them all', minutes: m => `${m} min`,
  },
  pt: {
    kicker: 'Boas-vindas', title: 'Encontre seu jogo',
    lead: n => `Mais de ${n} jogos curtos, grátis e sem conta. Deslize para vê-los em ação.`,
    play: 'Jogar', browse: 'Prefiro ver todos', close: 'Fechar', games: 'Jogos',
    more: n => `E mais ${n} jogos`, all: 'Ver todos', minutes: m => `${m} min`,
  },
};

/** A clip wider than this is shown whole, with bands, not cropped to the card's square: its action runs side to side. */
const WIDE = 1.25;

/**
 * Opens the carousel over the page. `cards` are the games to show, in order (clips.js cardsFor), `clips`
 * their clips, `games` the whole catalogue (for the count) and `types` the kinds (TIPOS); `base` goes
 * before a game's `path` and a clip's. Resolves 'play' or 'close'.
 */
export function showCarousel({ cards, clips, games, types, lang = 'es', base = '' } = {}) {
  if (document.querySelector('.splash-capa')) return Promise.resolve('close');
  const T = TEXT[lang] || TEXT.es;
  const name = o => (o && typeof o === 'object' ? o[lang] || o.es || '' : o || '');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offered = games.filter(g => g.available && !g.oculto && !g.labs && !g.bodega);

  return new Promise(done => {
    let closed = false;
    const close = how => {
      if (closed) return; closed = true;
      removeEventListener('keydown', keys);
      watch.disconnect();
      layer.classList.add('sale');
      setTimeout(() => { layer.remove(); done(how); }, 180);
    };
    const keys = e => { if (e.key === 'Escape') close('close'); };

    const card = g => {
      const clip = clips[g.id], wide = ratioOf(clip) > WIDE;
      const media = still
        ? el('img', { class: 'vitrina-clip', src: base + name(clip.still), alt: '' })
        : el('video', { class: 'vitrina-clip', muted: true, loop: true, playsinline: true, preload: 'none', poster: base + name(clip.img), 'data-src': base + name(clip.video), 'aria-hidden': 'true' });
      // `muted` as an attribute is not enough for a video made by script: without the property a phone refuses to play it
      if (!still) media.muted = true;
      const kind = types[g.tipos?.[0]];
      return el('article', { class: 'vitrina-carta', 'data-game': g.id },
        el('div', { class: `vitrina-pantalla${wide ? ' vitrina-pantalla--entera' : ''}` },
          // A wide clip leaves bands above and below: its own still, blurred, fills them
          wide && el('div', { class: 'vitrina-fondo', style: `background-image:url("${base + name(clip.still)}")`, 'aria-hidden': 'true' }), media),
        el('div', { class: 'vitrina-cuerpo' },
          el('h3', { class: 'vitrina-nombre' }, gameIcon(g), ` ${name(g.name)}`),
          el('p', { class: 'vitrina-frase' }, name(g.tagline)),
          el('div', { class: 'chips vitrina-datos' },
            kind && el('span', { class: 'chip' }, `${kind.emoji} ${name(kind.name)}`),
            g.duration && el('span', { class: 'chip' }, `⏱ ${T.minutes(g.duration)}`)),
          el('a', { class: 'btn btn--yellow', href: base + g.path, onClick: () => close('play') }, `▶ ${T.play}`)));
    };
    // The last card: the rest of the games are one tap away, on the page behind
    const rest = offered.length - cards.length;
    const last = el('article', { class: 'vitrina-carta vitrina-carta--final' },
      el('div', { class: 'vitrina-cuerpo' },
        el('div', { class: 'vitrina-final-emoji', 'aria-hidden': 'true' }, '🎲'),
        el('h3', { class: 'vitrina-nombre' }, T.more(rest)),
        el('button', { type: 'button', class: 'btn', onClick: () => close('close') }, T.all)));

    const row = el('div', { class: 'vitrina-fila', role: 'group', 'aria-label': T.games }, cards.map(card), rest > 0 && last);
    const count = el('p', { class: 'vitrina-cuenta', 'aria-hidden': 'true' });
    const x = el('button', { type: 'button', class: 'splash-x vitrina-x', 'aria-label': T.close, onClick: () => close('close') }, '✕');
    const box = el('section', { class: 'vitrina', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vitrina-title', tabindex: '-1', lang },
      x,
      el('header', { class: 'splash-cabeza vitrina-cabeza' },
        el('p', { class: 'splash-kicker' }, T.kicker),
        el('h2', { class: 'splash-titulo', id: 'vitrina-title' }, T.title),
        el('p', { class: 'splash-lead' }, T.lead(roundDown(offered.length)))),
      row, count,
      el('button', { type: 'button', class: 'splash-luego', onClick: () => close('close') }, T.browse));
    const backdrop = el('div', { class: 'splash-fondo', onClick: () => close('close') });
    const layer = el('div', { class: 'splash-capa vitrina-capa' }, backdrop, box);
    // A tap on the empty room around the cards closes it too, as a tap outside a window does
    box.addEventListener('click', e => { if (e.target === box) close('close'); });

    // Only the card in the middle is the one on stage: it plays its clip, the others wait on their poster
    const all = [...row.children];
    const stage = now => {
      for (const c of all) {
        const on = c === now, v = c.querySelector('video');
        c.classList.toggle('activa', on);
        if (!v) continue;
        if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => { /* the poster stays */ }); } else v.pause();
      }
      count.textContent = `${all.indexOf(now) + 1} / ${all.length}`;
    };
    const watch = new IntersectionObserver(seen => {
      const mid = seen.filter(s => s.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (mid) stage(mid.target);
    }, { root: row, threshold: 0.6 });
    for (const c of all) watch.observe(c);

    addEventListener('keydown', keys);
    document.body.append(layer);
    stage(all[0]);
    box.focus({ preventScroll: true });
  });
}
