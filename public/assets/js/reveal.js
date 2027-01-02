/**
 * Brings a block that just opened fully onto the screen (the owner, 2026-12-06, Derrape's car: «permite que
 * el navegador haga scroll automático para desplegar todo el contenido… con aceleración y desaceleración,
 * rápido»): a short scroll that speeds up and slows down (ease in-out), only as far as needed; a block taller
 * than the screen shows from its top. With reduced motion it jumps.
 *
 *   reveal(el, { ms = 380, gap = 12 })
 */

/** How far to scroll (px, ≥ 0) so a block from `top` to `bottom` (viewport px) fits a screen `h` tall, `gap` clear. Pure. */
export function revealBy(top, bottom, h, gap = 12) {
  if (bottom + gap <= h) return 0;
  return Math.max(0, Math.min(bottom + gap - h, top - gap));
}

/** Ease in-out (cubic): slow, fast, slow. Pure. */
export const easeInOut = u => u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;

export function reveal(el, { ms = 380, gap = 12 } = {}) {
  if (!el) return;
  // after the layout of what just opened
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), by = revealBy(r.top, r.bottom, innerHeight, gap);
    if (by < 1) return;
    const from = scrollY, quiet = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (quiet) { scrollTo(0, from + by); return; }
    const t0 = performance.now();
    let stop = false;
    const cancel = () => { stop = true; };
    // a finger or the wheel takes over at once
    addEventListener('touchstart', cancel, { once: true, passive: true });
    addEventListener('wheel', cancel, { once: true, passive: true });
    const step = now => {
      if (stop) return;
      const u = Math.min(1, (now - t0) / ms);
      scrollTo(0, from + by * easeInOut(u));
      if (u < 1) requestAnimationFrame(step);
      else { removeEventListener('touchstart', cancel); removeEventListener('wheel', cancel); }
    };
    requestAnimationFrame(step);
  });
}
