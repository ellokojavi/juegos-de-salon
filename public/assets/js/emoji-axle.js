/**
 * The point an emoji turns on (Derrape's 🛞 on its cover and in its launch splash): the emoji's ink is
 * not centred in its box (each phone's emoji font has its own ascent and side bearings), so the glyph
 * is drawn on a canvas in the icon's font to find its ink's centre from the baseline, and that point,
 * measured on the page by a probe at the baseline, becomes the turn's origin (`--axle`). Then `spin`
 * is added, the class that turns it. Does nothing to an icon not on screen.
 */
export function emojiAxle(icon, spin = 'dr-spin') {
  if (!icon) return;
  icon.classList.remove(spin);
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0';
  icon.prepend(probe);
  const box = icon.getBoundingClientRect(), at = probe.getBoundingClientRect();
  probe.remove();
  if (!box.width) return;
  const cs = getComputedStyle(icon), size = parseFloat(cs.fontSize), n = Math.ceil(size * 3);
  const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  x.fillText(icon.textContent.trim(), size, size * 2);
  const d = x.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) if (d[(y * n + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 >= 0) icon.style.setProperty('--axle', `${(at.left - box.left + (x0 + x1 + 1) / 2 - size).toFixed(1)}px ${(at.top - box.top + (y0 + y1 + 1) / 2 - size * 2).toFixed(1)}px`);
  icon.classList.add(spin);
}
