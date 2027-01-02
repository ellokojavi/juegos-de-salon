/**
 * The clip each game shows in the first-visit welcome's row of games (welcome.js, flag `welcome`).
 *
 * No clip is made for this: they are the ones the splash campaigns already carry (splash.js, a game's
 * item with its `video`, `img` and `still`), so a game gets its card here the day its launch campaign is
 * written. Two games' clips sit outside an item and are named below. A game with no clip shows its icon.
 */
import { CAMPAIGNS } from './splash.js';

/**
 * Clips that are not a campaign's game item: a teaser with no `game`, a launch's own sequence, and the takes
 * recorded for the welcome (marketing/splash/mid-takes.mjs): real play from the middle of a game, never its end
 * (the owner, 2026-12-11). A clip whose game shows words is recorded per language; a language without its own
 * take shows the Spanish one.
 */
const mid = (name, ratio = '1 / 1') => ({ video: `assets/splash/${name}.mp4`, img: `assets/splash/${name}-start.jpg`, still: `assets/splash/${name}.jpg`, ratio });
export const EXTRA = {
  tango: mid('tango'),
  reinas: mid('queens'),
  zip: mid('zip'),
  desenredo: mid('untangle'),
  agentes: mid('agents-es'),
  letras: mid('word-es'),
  anio: mid('year-es'),
  donde: mid('where-es'),
  dudo: mid('liars-dice'),
  generala: mid('generala'),
  'batalla-naval': mid('battleship'),
  ahorcado: mid('hangman-es'),
  'linea-de-tiempo': mid('timeline-es'),
  'toque-y-fama': mid('bulls-and-cows'),
  // Again from the middle: the campaigns' takes of these games end on a solved board or a cleared stage
  rutas: mid('routes-play'),
  loteo: mid('plots-play'),
  pintaminas: mid('paint-mines-play'),
  puentes: mid('bridges-play'),
  sudoku: mid('sudoku-play'),
  dominorama: mid('dominorama-play'),
  // 💫 Fotón: its launch is a sequence with no clip, so the welcome has a take of its own (mid-takes.mjs photon-play)
  photon: mid('photon-play'),
  // 🔢 Doblete's too (mid-takes.mjs double-up-play)
  'double-up': mid('double-up-play'),
  // 🎨 Matiz's: two paints poured and stirred into the target's colour (marketing/splash/hue-clip.mjs)
  hue: mid('hue-play'),
  microgames: { video: 'assets/splash/microgames-teaser.mp4', img: 'assets/splash/microgames-teaser-start.png', still: 'assets/splash/microgames-teaser.png', ratio: '8 / 5' },
  drift: { video: 'assets/splash/drift-launch-2.mp4', img: 'assets/splash/drift-launch.jpg', still: 'assets/splash/drift-launch.jpg', ratio: '6 / 13' },
};

/** Game id → { video, img, still, ratio }, each a path from the site root or one per language. A later campaign's clip wins. */
export function clipsOf(campaigns = CAMPAIGNS, extra = EXTRA) {
  const out = {};
  for (const c of Object.values(campaigns)) {
    for (const it of c.items || []) if (it.game && it.video) out[it.game] = { video: it.video, img: it.img, still: it.still || it.img, ratio: it.ratio || '1 / 1' };
  }
  return { ...out, ...extra };
}

/** A clip's width over its height, from its `ratio` ('8 / 5' → 1.6). */
export const ratioOf = clip => { const [w, h] = String(clip?.ratio || '1 / 1').split('/').map(Number); return w / h || 1; };

/**
 * The carousel's cards: every game on the home page, those with a clip first (the row opens on games seen
 * in play), each group most played first (`popularity`, ids; one missing from it goes last). A game with
 * no clip shows its icon. La Copa never: it is a week with friends, not a first game.
 */
export function cardsFor(games, clips, popularity = []) {
  const rank = g => { const i = popularity.indexOf(g.id); return i < 0 ? popularity.length : i; };
  return games.filter(g => g && g.available && !g.oculto && !g.labs && !g.bodega && !g.torneo)
    .sort((a, b) => !clips[a.id] - !clips[b.id] || rank(a) - rank(b));
}
