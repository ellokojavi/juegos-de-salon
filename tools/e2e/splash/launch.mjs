// The launch splash (splash-launch.js, `look: 'launch'`): each launch campaign played whole on a phone, its
// beats shortened. It covers the screen and the page behind takes no tap; the words, the countdown, the
// landing on the clip, the points and Play; shown whole it counts as seen. Then its clip held back: the
// spinner and Not now on the starry sky, and left there it comes back (not seen, one retry counted). Then
// its clip failing: the line that says so. Then the panel's still preview passes splashHealth.
// Usage: node tools/e2e/splash/launch.mjs <output-folder>
import { mkdirSync } from 'node:fs';
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { CAMPAIGNS, SEEN_KEY } from '../../../public/assets/js/splash.js';
import { LAUNCH_KEY, UI } from '../../../public/assets/js/splash-launch.js';

const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output('/tmp/splash-launch');
mkdirSync(OUT, { recursive: true });
const ids = Object.keys(CAMPAIGNS).filter(id => CAMPAIGNS[id].look === 'launch');

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
// The beats, short (a tenth): what is checked is the order and what shows, not the pace
const FAST = `{ hold: 120, dark: 200, line: 130, ready: 140, read: 300, out: 200, beat: 250, point: 200, wait: 300, slow: 900 }`;
// The clip's fetch, held back or failing: `hold` ms, or 'fail'
const clipFetch = mode => `(() => { const f = window.fetch; window.fetch = (u, o) => String(u).includes('-1.mp4')
  ? (${JSON.stringify(mode)} === 'fail' ? Promise.reject(new TypeError('offline')) : new Promise(r => setTimeout(r, ${typeof mode === 'number' ? mode : 0})).then(() => f(u, o)))
  : f(u, o); })()`;
const open = (b, id) => b.evaluate(`import('/assets/js/splash-launch.js').then(l => Object.assign(l.T, ${FAST}))
  .then(() => import('/assets/js/splash.js')).then(m => { window.__done = false; m.showSplash('${id}', { record: true }).then(() => { window.__done = true; }); return 1; })`);
const state = b => b.evaluate(`JSON.stringify({
  seen: JSON.parse(localStorage.getItem('${SEEN_KEY}') || '[]'),
  retries: JSON.parse(localStorage.getItem('${LAUNCH_KEY}') || '{}'),
  wait: !!document.querySelector('.launch-wait.on'),
  waitText: document.querySelector('.launch-wait p')?.textContent || '',
  bottom: !!document.querySelector('.launch-bottom.on'),
  landed: !!document.querySelector('.launch-strip.landed'),
  inert: !!document.querySelector('main')?.closest('[inert]'),
  layer: !!document.querySelector('.launch'),
})`).then(JSON.parse);
const reset = b => b.evaluate(`localStorage.removeItem('${SEEN_KEY}'); localStorage.removeItem('${LAUNCH_KEY}'); 1`);

const b = await launch({ port: 9495, dir: `${OUT}/profile`, out: OUT, width: 390, height: 844, clock: true });
for (const id of ids) {
  const c = CAMPAIGNS[id];
  // 1. Whole
  await b.open(`${SITE}/?test`, 1500);
  await reset(b);
  // The moment the layer enters the page its own sheet must already be in: drawn before it, its texts
  // flashed unstyled over the home page and hid again (the owner, 2026-12-06)
  await b.evaluate(`window.__styledAtStart = null; new MutationObserver((ms, o) => { if (document.querySelector('.launch')) { window.__styledAtStart = !!document.getElementById('splash-launch-css')?.sheet && getComputedStyle(document.querySelector('.launch-line')).opacity === '0'; o.disconnect(); } }).observe(document.body, { childList: true }); 1`);
  await open(b, id);
  await b.until(`!!document.querySelector('.launch-ready.on')`, 6000);
  ok(await b.evaluate(`window.__styledAtStart === true`), `${id}: drawn only once its stylesheet is in, no unstyled flash`);
  const r = await b.evaluate(`(() => { const l = document.querySelector('.launch').getBoundingClientRect(); return l.width >= innerWidth - 1 && l.height >= innerHeight - 1; })()`);
  ok(r, `${id}: covers the whole screen`);
  ok((await state(b)).inert, `${id}: the page behind takes no tap`);
  await b.shot(`${id}-ready`);
  ok(await b.until(`!!document.querySelector('.launch-count .cuenta-num:not([hidden])')`, 8000), `${id}: the countdown starts once its clip is in`);
  ok(await b.until(`!!document.querySelector('.launch-bottom.on')`, 12000), `${id}: lands, shows its ${c.points.length} points and Play`);
  await sleep(1300);
  await b.shot(`${id}-whole`);
  const whole = await state(b);
  ok(whole.seen.includes(id), `${id}: shown whole, it counts as seen`);
  const fit = await b.evaluate(`(() => { const p = document.querySelector('.launch-points').getBoundingClientRect(), f = document.querySelector('.launch-play').getBoundingClientRect(); return p.bottom <= f.top + 1; })()`);
  ok(fit, `${id}: its points end above Play at 390 px`);
  await b.evaluate(`document.querySelector('.launch-x').click(); 1`);
  await b.until('window.__done === true', 3000);
  await sleep(500);
  const gone = await state(b);
  ok(!gone.layer && !gone.inert, `${id}: ✕ closes it and the page takes taps again`);

  // 2. Its clip late: the spinner and Not now, then «slow»; left there, it comes back
  await b.open(`${SITE}/?test`, 1500);
  await reset(b);
  await b.evaluate(clipFetch(60000));
  await open(b, id);
  ok(await b.until(`!!document.querySelector('.launch-wait.on')`, 8000), `${id}: its clip late, a spinner and Not now on the starry sky`);
  await b.shot(`${id}-waiting`);
  ok(await b.until(`document.querySelector('.launch-wait p')?.textContent === ${JSON.stringify(UI.slow)}[document.querySelector('.launch').lang] && !!document.querySelector('.launch-wait .waiting--screen')`, 4000), `${id}: a long wait says the connection is slow, its spinner still on`);
  await b.shot(`${id}-slow`);
  await b.evaluate(`document.querySelector('.launch-wait .splash-luego').click(); 1`);
  await sleep(600);
  const left = await state(b);
  ok(!left.seen.includes(id) && left.retries[id]?.n === 1, `${id}: left while waiting, it comes back on the next visit (retries ${JSON.stringify(left.retries)})`);
  ok(!left.layer && !left.inert, `${id}: Not now while waiting gives the page back`);

  // 3. Its clip failing: says so
  await b.open(`${SITE}/?test`, 1500);
  await reset(b);
  await b.evaluate(clipFetch('fail'));
  await open(b, id);
  ok(await b.until(`!!document.querySelector('.launch-wait.on') && !document.querySelector('.launch-wait .waiting--screen')`, 8000), `${id}: its clip failing, it says it could not load`);
  await b.shot(`${id}-failed`);
  await b.evaluate(`document.querySelector('.launch-x').click(); 1`);
  await sleep(600);
  ok(!(await state(b)).seen.includes(id), `${id}: closed after a failed load, it comes back`);

  // 4. The panel's preview: the last screen at once, healthy
  await b.open(`${SITE}/?splash=${id}&paused`, 1500);
  await b.until(`!!document.querySelector('.launch-bottom.on')`, 5000);
  await sleep(800);
  const issues = JSON.parse(await b.evaluate(`import('/assets/js/splash.js').then(m => JSON.stringify(m.splashHealth(document)))`));
  ok(!issues.length, `${id}: the still preview looks right${issues.length ? ': ' + issues.join(' · ') : ''}`);
  await b.shot(`${id}-still`);
}
b.close?.();
console.log(failures ? `✗ ${failures} failed` : `✓ ${ids.length} launch splash${ids.length > 1 ? 'es' : ''} play, wait and fail as they should`);
process.exit(failures ? 1 : 0);
