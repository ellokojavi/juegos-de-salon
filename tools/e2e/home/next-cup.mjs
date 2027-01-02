// The group's next cup on the home page (next-cup.js, D-654), against the tests' database: a phone whose cup ended
// yesterday finds the one Ana set up on La Copa's card, with who, how many and when, and the card opens it; nothing when
// nobody set one up or once it is joined. In three languages at 390 and 320 px. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { TEXT } from '../../../public/assets/js/next-cup.js';
import { up, putData } from '../db.mjs';

const OUT = output('/tmp/home-next-cup');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
if (!(await up())) { console.log('✗ no test database: node tools/e2e/db.mjs start'); process.exit(1); }

const DAY = 864e5, NOW = Date.parse('2027-01-20T18:00:00Z'), start = Date.parse('2027-01-21T03:00:00Z');
const cup = (extra = {}) => ({
  meta: { v: 1, admin: 'aaaaaa', name: 'Oficina', days: 3, tz: 'America/Santiago', win: Object.fromEntries([1, 2, 3].map(d => [d, { a: start + (d - 1) * DAY, b: start + (d + 1) * DAY }])), end: start + 4 * DAY, joinUntil: start + 2 * DAY },
  players: { aaaaaa: { name: 'Ana', at: 1 }, bbbbbb: { name: 'Beto', at: 1 } }, ...extra,
});
const CARD = `document.querySelector('.game-card.torneo')`;
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 844, clock: NOW });
b.flags({ 'copa-hoy': 'all', 'copa-jugar': 'all', 'home-carousels': 'all', 'open-cup-invite': 'off', welcome: 'off' });
const see = async (name, { lang = 'es', width = 390, height = 844, next = { code: 'NEXTT', by: 'aaaaaa', at: 1 }, data = cup(), ended = NOW - DAY, joined = false, want }) => {
  await putData('torneos/ENDED/next', next); await putData('torneos/NEXTT', data);
  try {
    await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
    const mine = [...(joined ? [{ code: 'NEXTT', fin: start + 4 * DAY }] : []), { code: 'ENDED', nombre: 'Caro', copa: 'Oficina', fin: ended }];
    await b.go(`${SITE}/privacy/`, 600);
    await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); localStorage.setItem('juegos-de-salon:vino', '1'); localStorage.setItem('juegos-de-salon:copa:mias', '${JSON.stringify(mine)}'); 1`);
    await b.go(`${SITE}/?splash=off`, 1500);
    const on = await b.until(`${CARD}?.classList.contains('open-cup')`, want ? 9000 : 2000);
    ok(!!on === want, `${name}: ${want ? 'the card invites to it' : 'the card as always'}`);
    if (want) {
      const T = TEXT[lang], d = JSON.parse(await b.evaluate(`JSON.stringify((c => ({ href: c.getAttribute('href'), tag: c.querySelector('.tag').textContent, tab: c.querySelector('.copa-mes').textContent, chip: c.querySelector('#copa-hoy-chip').textContent, cut: [...c.querySelectorAll('.copa-mes, .copa-hoy-chip')].some(x => x.scrollWidth > x.clientWidth + 1), wide: document.documentElement.scrollWidth > innerWidth }))(${CARD}))`));
      ok(/cup\/\?NEXTT$/.test(d.href) && d.tag === `${T.card.replace('{name}', 'Ana')} ${T.count.replace('{n}', 2)}` && d.tab === T.short[1] && d.chip.includes(T.enter), `${name}: ${d.tab} · ${d.tag} · ${d.chip}`);
      ok(!d.cut && !d.wide, `${name}: nothing cut, no sideways scroll`);
      await b.evaluate(`${CARD}.scrollIntoView({ block: 'center' }); 1`); await sleep(400);
      await b.shot(`next-cup-${lang}-${width}`);
    }
  } catch (e) { ok(false, `${name}: ${e.message}`); }
};
await see('es at 390', { want: true });
await see('en at 320', { lang: 'en', width: 320, height: 640, want: true });
await see('pt at 320', { lang: 'pt', width: 320, height: 640, want: true });
await see('nobody set one up', { next: null, want: false });
// (closed, deleted, over or long ago: next-cup.test.mjs)
await see('already in it', { joined: true, want: false });
b.close();
await putData('torneos/ENDED', null); await putData('torneos/NEXTT', null);
console.log(failures ? `✗ ${failures} failure(s)` : '✓ next-cup');
process.exit(failures ? 1 : 0);
