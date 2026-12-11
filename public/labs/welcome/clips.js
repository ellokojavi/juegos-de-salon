/**
 * PROTOTYPE (lab only, the owner 2026-12-11): the clip each game shows in the welcome's carousel.
 *
 * No clip is made for this: they are the ones the splash campaigns already carry (splash.js, a game's
 * item with its `video`, `img` and `still`), so a game gets its card here the day its launch campaign is
 * written. Two games' clips sit outside an item and are named below. A game with no clip shows its icon.
 */
import { CAMPAIGNS } from '../../assets/js/splash.js';

/** Clips that are not a campaign's game item: a teaser with no `game`, and a launch's own sequence. */
export const EXTRA = {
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
