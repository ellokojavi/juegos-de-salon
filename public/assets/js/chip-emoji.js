/**
 * The game's chip in every top bar shows only its emoji when its name does not fit whole (D-630,
 * #2000), instead of a cut word like "La Co…": the screen's title already names the game.
 * Lab flag chip-emoji (lab: #seccion-chip-emoji); tester-boot.js loads it on every page.
 */

/** The leading emoji of a chip's text ("🏆 La Copa" → "🏆"), or '' if it starts with a letter. Pure. */
export function leadingEmoji(text) {
  const t = String(text || '').trim();
  const sp = t.indexOf(' ');
  const head = sp < 0 ? t : t.slice(0, sp);
  return /\p{Extended_Pictographic}/u.test(head) ? head : '';
}

/** Shows the emoji alone on a chip whose name is cut, and the whole name again once it fits. */
export function fitChip(chip) {
  const emoji = leadingEmoji(chip.textContent);
  chip.classList.remove('chip--emoji');
  if (!emoji || chip.scrollWidth <= chip.clientWidth + 1) { chip.removeAttribute('aria-label'); return; }
  chip.dataset.emoji = emoji;
  chip.setAttribute('aria-label', chip.textContent.trim());
  chip.classList.add('chip--emoji');
}

/** Watches every top bar's chip: a resize, a new language or a redrawn bar fits it again. */
export function chipEmojiEverywhere(doc = document) {
  const fitAll = () => doc.querySelectorAll('.topbar .tools > .chip').forEach(fitChip);
  let queued = false;
  const later = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fitAll(); });
  };
  fitAll();
  globalThis.addEventListener?.('resize', later);
  // Our own class change on a chip is not a reason to fit again
  new MutationObserver(muts => {
    if (muts.some(m => !(m.type === 'attributes' && m.target.classList?.contains('chip')))) later();
  }).observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
}
