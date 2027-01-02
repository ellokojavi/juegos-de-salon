/**
 * Counts an offer under a result, with the campaigns' counters (`splash/<id>/…`, D-461): `shown` once half of it was
 * really in sight (an offer below the fold nobody scrolled to is not one), `play` when it is tapped, and then the
 * game it opens counts `start` and `finish` for it (stats.js). Straight to the stats, not through splash.js: a game's
 * page must not bring the campaigns' files along (D-378). Never throws.
 */
export function countOffer(node, id, { count = true, seen } = {}) {
  const add = event => {
    if (!count) return;
    Promise.all([import('./transport/stats.js'), import('./transport/cleanup.js')]).then(([st, cl]) => {
      const s = st.stats();
      if (!s.fp.bot) s.api.patch(st.dayPath(s.fp.env, cl.dayOf(Date.now())), { [`splash/${id}/${event}`]: { '.sv': { increment: 1 } } }).catch(() => {});
    }).catch(() => {});
  };
  try {
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      add('shown');
      seen?.();
    }, { threshold: 0.5 });
    io.observe(node);
    node.addEventListener('click', () => {
      add('play');
      // splash.js's `markVia` (its key is stats.js's SPLASH_VIA_KEY)
      if (count) try { sessionStorage.setItem('juegos-de-salon:splash-via', JSON.stringify({ id, at: Date.now() })); } catch (_) { /* best effort */ }
    });
  } catch (_) { /* an old browser: the offer works, uncounted */ }
  return node;
}
