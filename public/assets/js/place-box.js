/**
 * The home page's two boxes with a place in them, laid out as one (flag `cup-card-place`): La Copa's «#3 · 9h para el día 3»
 * (cup-today.js) and Uno al día's «#1 · 3149 pts · 🔥 74» (uno-al-dia-ui.js). The place goes at the left; at its right, a
 * figure over what it is. Each box is a `.con-lugar` with three children, in that order: `.box-place`, `.box-figure`, `.box-foot`.
 *
 * Both take the same columns and the same size, so the places line up from one card to the next. Everything is measured
 * as drawn, never from an assumed width of a figure: a phone may draw its text bigger.
 */

/** Lays out the boxes of `box`'s row. The foot goes under both figures (`.junto`) when it does not fit beside a place, or when it names a cup; the figures then shrink if they must. */
export function fitPlaceBoxes(box) {
  const row = box.closest('.fila-alta') || box.parentElement;
  const boxes = [...(row?.querySelectorAll('.con-lugar') || [])].filter(b => b.clientWidth);
  if (!boxes.length) return;
  for (const b of boxes) { b.style.removeProperty('--size'); b.style.removeProperty('--cols'); b.classList.remove('junto'); }
  const room = Math.min(...boxes.map(b => { const s = getComputedStyle(b); return b.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - (parseFloat(s.columnGap) || 0); }));
  const widest = i => Math.max(...boxes.map(b => b.children[i].scrollWidth));
  const under = boxes.some(b => b.querySelector('.copa-nombre')) || widest(0) + Math.max(widest(1), widest(2)) > room;
  for (const b of boxes) b.classList.toggle('junto', under);
  // Measured again after each step: a unit stops shrinking at its smallest readable size
  for (let size = 1, turn = 0; turn < 4; turn++) {
    const need = widest(0) + widest(1);
    if (need <= room) break;
    size *= (room / need) * 0.97;
    for (const b of boxes) b.style.setProperty('--size', size.toFixed(3));
  }
  const cols = `${widest(0)}fr ${under ? widest(1) : Math.max(widest(1), widest(2))}fr`;
  for (const b of boxes) b.style.setProperty('--cols', cols);
}

/** Fits `box` once the caller has put it in the page (before it is painted), and again when its width or its letters change. */
export function watchPlaceBox(box) {
  if (!globalThis.ResizeObserver) return box;
  const fit = () => { if (box.isConnected) fitPlaceBoxes(box); };
  queueMicrotask(fit);
  document.fonts?.ready.then(fit);
  // In the next frame, so that fitting is not observed as a loop
  const seen = new ResizeObserver(() => (box.isConnected ? requestAnimationFrame(fit) : seen.disconnect()));
  for (const x of [box, ...box.children]) seen.observe(x);
  return box;
}
