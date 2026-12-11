/**
 * PROTOTYPE (lab only, the owner 2026-12-11): the welcome a phone gets on its very first visit, in place
 * of a campaign's splash. Nothing here is wired to the home page yet.
 *
 * A newcomer does not know what the site is, and a splash about one game among thirty does not say. The
 * welcome says it in one line and leads to a first game in three taps:
 *
 *   1. what this is («short games, alone or with friends, free») and the first question: who plays;
 *   2. the second question: what kind of game (only the kinds that have a game for that answer);
 *   3. the dice of Juego al azar rolls inside the window and lands on ONE game, with its line, how long
 *      it takes and Play. «Another one» rolls again, never repeating what was shown.
 *
 * ✕, Escape and «I'd rather look around» close it from any step. Which game comes out is pick.js (pure).
 * The window is the splash's own (splash.css) and the dice is the home page's (dado3d.js, base.css).
 * Reduced motion: the dice does not roll, it shows the game's face at once.
 */
import { el } from '../../assets/js/ui.js';
import { gameIcon, iconUrl } from '../../assets/js/game-icon.js';
import { crearDado } from '../../assets/js/dado3d.js';
import { SFX } from '../../assets/js/sound.js';
import { poolFor, typesFor, ofType, suggest } from './pick.js';

export const TEXT = {
  es: {
    kicker: 'Te damos la bienvenida', title: 'Encuentra tu juego',
    lead: n => `Aquí hay más de ${n} juegos cortos para jugar solo o con amigos. Gratis, sin instalar y sin cuenta.`,
    hint: 'Responde dos preguntas y el dado elige uno para ti.',
    who: '¿Con quién juegas?', solo: 'Solo yo', group: 'Con alguien más',
    kind: '¿Qué te tienta?', any: 'Sorpréndeme', back: '‹ Atrás',
    got: '¡Te tocó!', play: 'Jugar', again: 'Otra opción', browse: 'Prefiero mirar todos',
    minutes: m => `${m} min`, close: 'Cerrar', rolling: 'El dado está rodando',
  },
  en: {
    kicker: 'Welcome', title: 'Find your game',
    lead: n => `There are more than ${n} short games here, to play alone or with friends. Free, nothing to install, no account.`,
    hint: 'Answer two questions and the dice picks one for you.',
    who: 'Who is playing?', solo: 'Just me', group: 'With someone',
    kind: 'What are you in the mood for?', any: 'Surprise me', back: '‹ Back',
    got: 'You got…', play: 'Play', again: 'Another one', browse: 'I’d rather look around',
    minutes: m => `${m} min`, close: 'Close', rolling: 'The dice is rolling',
  },
  pt: {
    kicker: 'Boas-vindas', title: 'Encontre seu jogo',
    lead: n => `Aqui há mais de ${n} jogos curtos para jogar a sós ou com amigos. Grátis, sem instalar e sem conta.`,
    hint: 'Responda duas perguntas e o dado escolhe um para você.',
    who: 'Com quem você joga?', solo: 'Só eu', group: 'Com mais alguém',
    kind: 'O que você quer jogar?', any: 'Me surpreenda', back: '‹ Voltar',
    got: 'Você tirou…', play: 'Jogar', again: 'Outra opção', browse: 'Prefiro ver todos',
    minutes: m => `${m} min`, close: 'Fechar', rolling: 'O dado está rolando',
  },
};

/** «More than N games»: the games on offer, rounded down to a five the count is over (29 → 25, 30 → 25). */
export const roundDown = n => Math.max(5, Math.floor((n - 1) / 5) * 5);

/** The roll, in ms, and its bounces inside the window: [moment (0–1), height in px]. */
const ROLL = 1900;
const BOUNCES = [[0.3, -64], [0.52, 0], [0.66, -24], [0.77, 0], [0.84, -8], [0.9, 0]];
/** The pose the dice rests in: a little turned, so it reads as a cube (azar.js's own). */
const REST = [18, -20];

/**
 * Opens the welcome over the page. `games` is every game of the catalogue, `types` the kinds (TIPOS) and
 * `popularity` the weekly order; `base` goes before a game's `path`. Resolves 'play' or 'close'.
 */
export function showWelcome({ games, types, popularity = [], lang = 'es', base = '', random = Math.random } = {}) {
  if (document.querySelector('.splash-capa')) return Promise.resolve('close');
  const T = TEXT[lang] || TEXT.es;
  const name = o => o?.[lang] || o?.es || '';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offered = games.filter(g => g.available && !g.oculto && !g.labs && !g.bodega);

  return new Promise(done => {
    const step = el('div', { class: 'welcome-paso' });
    const x = el('button', { type: 'button', class: 'splash-x', 'aria-label': T.close }, '✕');
    const card = el('section', { class: 'splash splash--hero welcome', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'welcome-title', tabindex: '-1', lang }, x, step);
    const layer = el('div', { class: 'splash-capa' }, el('div', { class: 'splash-fondo' }), card);
    let closed = false, dice = null;
    const drop = () => { dice?.lose(); dice = null; };
    const close = how => {
      if (closed) return; closed = true;
      removeEventListener('keydown', keys);
      layer.classList.add('sale');
      setTimeout(() => { drop(); layer.remove(); done(how); }, 180);
    };
    const keys = e => { if (e.key === 'Escape') close('close'); };
    addEventListener('keydown', keys);
    x.addEventListener('click', () => close('close'));
    layer.querySelector('.splash-fondo').addEventListener('click', () => close('close'));
    const browse = () => el('button', { type: 'button', class: 'splash-luego', onClick: () => close('close') }, T.browse);
    const show = (...nodes) => { drop(); step.replaceChildren(...nodes); step.classList.remove('entra'); void step.offsetWidth; step.classList.add('entra'); };
    const option = (emoji, label, onClick, wide) => el('button', { type: 'button', class: `welcome-opcion${wide ? ' welcome-opcion--ancha' : ''}`, onClick },
      el('span', { class: 'welcome-opcion-emoji', 'aria-hidden': 'true' }, emoji), el('span', {}, label));

    // 1. What this is, and who plays
    const hello = () => show(
      el('header', { class: 'splash-cabeza' },
        el('div', { class: 'splash-emoji', 'aria-hidden': 'true' }, '🎲'),
        el('p', { class: 'splash-kicker' }, T.kicker),
        el('h2', { class: 'splash-titulo', id: 'welcome-title' }, T.title),
        el('p', { class: 'splash-lead' }, T.lead(roundDown(offered.length)))),
      el('p', { class: 'welcome-pista' }, T.hint),
      el('h3', { class: 'welcome-pregunta' }, T.who),
      el('div', { class: 'welcome-opciones' }, option('🧍', T.solo, () => kind('solo')), option('👥', T.group, () => kind('group'))),
      browse());

    // 2. What kind: only the kinds with a game for that answer, and «surprise me»
    const kind = who => {
      const pool = poolFor(games, who), kinds = typesFor(pool, types);
      show(
        el('header', { class: 'splash-cabeza' }, el('h2', { class: 'splash-titulo', id: 'welcome-title' }, T.kind)),
        el('div', { class: 'welcome-opciones' },
          kinds.map(k => option(types[k].emoji, name(types[k].name), () => roll(who, ofType(pool, k), []))),
          // It fills the grid's last cell, or its own row when the kinds already fill theirs
          option('✨', T.any, () => roll(who, pool, []), kinds.length % 2 === 0)),
        el('button', { type: 'button', class: 'splash-luego', onClick: hello }, T.back));
    };

    // 3. The dice rolls and lands on one game
    const roll = (who, pool, shown) => {
      const game = suggest(pool, { popularity, shown, random });
      if (!game) return close('close');
      const others = pool.filter(g => g.id !== game.id).concat(poolFor(games, who).filter(g => g.id !== game.id && !pool.includes(g)));
      const faces = [game, ...Array.from({ length: 5 }, (_, i) => (others.length ? others[i % others.length] : game))];
      const canvas = el('canvas', { class: 'azar-lienzo', 'aria-hidden': 'true' });
      const jump = el('div', { class: 'azar-salto' }, canvas), shadow = el('div', { class: 'azar-sombra' });
      const stage = el('div', { class: 'welcome-dado', role: 'img', 'aria-label': T.rolling }, el('div', { class: 'azar-escena' }, shadow, jump));
      const [min, max] = String(game.players).split(/[^\d]+/).filter(Boolean);
      // Drawn from the start and hidden while it rolls, so the window keeps its height when the game shows
      const result = el('div', { class: 'welcome-resultado', 'aria-live': 'assertive' },
        el('small', {}, T.got),
        el('h2', { class: 'welcome-nombre', id: 'welcome-title' }, name(game.name)),
        el('p', { class: 'splash-lead' }, name(game.tagline)),
        el('div', { class: 'chips welcome-datos' },
          game.duration && el('span', { class: 'chip' }, `⏱ ${T.minutes(game.duration)}`),
          el('span', { class: 'chip' }, `${max && max !== min ? '👥' : '👤'} ${game.players}`)),
        el('a', { class: 'btn btn--yellow', href: base + game.path, onClick: () => close('play') }, `▶ ${T.play}`),
        el('button', { type: 'button', class: 'btn btn--ghost btn--sm welcome-otra', onClick: () => roll(who, pool, [...shown, game.id]) }, `🎲 ${T.again}`));
      show(stage, result, browse());

      const reveal = () => {
        if (!stage.isConnected) return;
        SFX.reveal();
        stage.classList.add('listo');
        stage.setAttribute('aria-label', name(game.name));
        result.classList.add('listo');
      };
      const face = g => { const src = iconUrl(g); if (!src) return g.emoji; const im = new Image(); im.dataset.emoji = g.emoji; im.src = src; return im; };
      const made = crearDado(canvas, faces.map(face));
      if (!made) { canvas.replaceWith(el('div', { class: 'azar-sin-3d' }, gameIcon(game))); shadow.style.opacity = '0.6'; return reveal(); }
      dice = { lose: () => canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext() };
      if (still) { made.dibujar(...REST); shadow.style.opacity = '0.6'; return reveal(); }

      // The home page's roll (azar.js), with bounces that fit the window: it drops in, bounces three times,
      // and one spin brakes evenly from start to end, in whole turns so it stops on the chosen face
      const up = 'cubic-bezier(0.2, 0.6, 0.4, 1)', down = 'cubic-bezier(0.6, 0, 0.8, 0.4)';
      jump.animate([
        { transform: 'translateY(-90px) scale(0.6)', opacity: 0, offset: 0, easing: down },
        { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.14, easing: up },
        ...BOUNCES.map(([offset, y]) => ({ transform: `translateY(${y}px) scale(1)`, offset, easing: y ? down : up })),
        { transform: 'translateY(0) scale(1)', offset: 1 },
      ], { duration: ROLL, fill: 'forwards' });
      shadow.animate([
        { transform: 'scale(0.3)', opacity: 0, offset: 0 },
        { transform: 'scale(1)', opacity: 0.6, offset: 0.14, easing: up },
        ...BOUNCES.map(([offset, y]) => ({ transform: `scale(${1 + y / 160})`, opacity: 0.6 + y / 200, offset, easing: y ? down : up })),
        { transform: 'scale(1)', opacity: 0.6, offset: 1 },
      ], { duration: ROLL, fill: 'forwards' });
      const vx = 360 * 2, vy = 360 * (random() < 0.5 ? -1 : 1), spin = ROLL * 0.97, t0 = performance.now();
      const turn = now => {
        if (!canvas.isConnected) return;
        const t = Math.min(1, (now - t0) / spin), e = 1 - (1 - t) ** 3.2;
        made.dibujar(REST[0] + vx * (1 - e), REST[1] + vy * (1 - e));
        if (t < 1) requestAnimationFrame(turn);
      };
      requestAnimationFrame(turn);
      for (const [offset, y] of [[0.14, 0], ...BOUNCES]) if (!y) setTimeout(() => canvas.isConnected && SFX.dice(), ROLL * offset);
      setTimeout(reveal, ROLL + 100);
    };

    document.body.append(layer);
    hello();
    card.focus({ preventScroll: true });
  });
}
