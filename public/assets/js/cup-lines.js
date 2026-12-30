/**
 * Cups as La Copa's own table ranks them, for a page outside La Copa (the profile's cups, La Copa's card on the home
 * page): it asks /cup/history/ in a hidden frame, so the cup's engine stays out of the page that asks (D-377, D-378).
 */
import { el } from './ui.js';

const FRAME_MS = 15000;

/** The lines of `list` (`[{ code, p }]`) by code, as cup/history.js `cupLine` gives them; {} when they cannot be read. `test`: La Copa's test store. */
export function askCups(list, { test = false } = {}) {
  return new Promise(resolve => {
    const frame = el('iframe', { hidden: true, 'aria-hidden': 'true', tabindex: '-1' });
    const done = lines => { clearTimeout(timer); removeEventListener('message', onMessage); frame.remove(); resolve(lines || {}); };
    const onMessage = e => { if (e.source === frame.contentWindow && e.origin === location.origin && e.data?.type === 'cup-history') done(e.data.lines); };
    const timer = setTimeout(() => done({}), FRAME_MS);
    addEventListener('message', onMessage);
    frame.src = new URL(`../../cup/history/${test ? '?test' : ''}#c=${list.slice(0, 60).map(c => `${c.code}.${c.p}`).join(',')}`, import.meta.url).href;
    document.body.append(frame);
  });
}
