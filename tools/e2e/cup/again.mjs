// The group's next cup (D-654, #1165): under a finished cup's podium ANY of its players, not only the admin, sets up the
// next one: the create screen opens filled from that cup (its name, days and final, language, audience, their name,
// tomorrow, a new week of games) with a note on top; nothing is created until Crear la copa, which lands on Administrar
// with the invite. From then on the podium shows that cup's ticket to everyone in place of the button; whoever was about
// to create a second one is taken to it. The open cup offers each player a cup of their own. The screen of before (the
// test store without &lab) comes filled too. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { LOCALES } from '../../../public/cup/rules.js';
import { TEXT } from '../../../public/assets/js/next-cup.js';

const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output();
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) process.exitCode = 1; };
const T = LOCALES.es;
const b = await launch({ dir: `${OUT}/p`, out: OUT, clock: true });
const ev = x => b.evaluate(x);
const waitFor = async (cond, cap = 40) => { for (let i = 0; i < cap && !await ev(cond); i++) await sleep(250); return ev(cond); };
const NAME = 'Copa de la oficina';   // the demo cup's name (demo.js)
const screen = () => ev(`JSON.stringify({
  note: document.getElementById('crear-desde')?.textContent || '',
  name: document.querySelector('#crear-body input')?.value || '',
  me: document.querySelector('#crear-body input[placeholder=${JSON.stringify(T.fYouPh)}]')?.value || '',
  on: [...document.querySelectorAll('#crear-body .opciones .opcion.on')].map(x => x.textContent),
  days: document.getElementById('dur-n')?.textContent || '',
  final: document.getElementById('dur-final')?.getAttribute('aria-checked') || '',
  week: document.querySelectorAll('#semana-dias .semana-dia').length,
  dates: document.getElementById('crear-fechas')?.textContent || '',
  more: document.getElementById('crear-resumen')?.textContent || '',
  oldWeek: document.querySelectorAll('#cal-elegir .event[data-dia]').length,
  oldHidden: document.getElementById('crear-juegos')?.hidden ?? null,
})`).then(JSON.parse);

await b.go(`${SITE}/cup/?test&lab&lang=es`, 1200);
await ev(`localStorage.clear(); sessionStorage.clear(); 1`);   // a run before this one leaves its cups in the test store

// Whoever played it, the admin or not: the button first, before Compartir el resumen and the way out
for (const [demo, who] of [['podium-admin', 'its admin'], ['podium', 'a player']]) {
  await b.go(`${SITE}/cup/?test&lab&demo=${demo}&lang=es`, 2500);
  ok(await waitFor(`!!document.getElementById('btn-otra-copa')`), `${who} sees «${TEXT.es.make}» under the podium`);
  const order = await ev(`[...document.querySelectorAll('#btn-resumen, #btn-otra-copa, #fin-salidas')].map(x => x.id).join(' ')`);
  ok(order === 'btn-otra-copa btn-resumen fin-salidas', `${who}: before Compartir el resumen and the way out (${order})`);
  ok(await ev(`document.getElementById('btn-otra-copa').textContent`) === TEXT.es.make && await ev(`document.querySelectorAll('.podio .btn--yellow').length`) === 1, `${who}: one yellow button`);
}
await ev(`document.getElementById('btn-otra-copa').scrollIntoView({ block: 'center' })`);
await b.shot('01-podium-admin');

// The create screen (the new one, &lab) comes filled from the finished cup
await ev(`document.getElementById('btn-otra-copa').click()`);
ok(await waitFor(`!!document.getElementById('crear-semana') && !!document.getElementById('crear-fechas')?.textContent`), 'it opens the create screen with the week in view');
await sleep(400);
let s = await screen();
ok(s.note.includes(`«${NAME}»`) && s.note.includes(T.createGo), `a note on top says it comes from «${NAME}» and asks to check it and tap ${T.createGo}`);
ok(s.name === NAME, `the name is the finished cup's (${s.name})`);
ok(s.me === 'Javi', `the name is this player's (${s.me})`);
ok(s.days === '7 días' && s.final === 'true', `7 days with the final, as the cup had (${s.days}, final ${s.final})`);
ok(s.week === 6, `a new week of six games is drawn (${s.week})`);
ok(s.on.some(x => x.startsWith(T.startTomorrow)), `it starts tomorrow, chosen (${s.on.join(' | ')})`);
ok(s.on.includes('Español') && s.on.includes(T.audCl), `the language and audience are the cup's (${s.on.join(' | ')})`);
ok(s.dates.length > 0, `under the button, when it starts and ends (${s.dates})`);
ok(s.more.startsWith('Español'), `More options says what is chosen (${s.more})`);
ok(!await ev(`document.documentElement.scrollWidth > innerWidth`), 'no sideways scroll');
await b.shot('02-create-filled');

// Confirming creates it: Administrar, with the invite guide
await ev(`(()=>{const p=document.querySelector('#crear-body input.pin'); if (p) { p.value='1234'; p.dispatchEvent(new Event('input')); } return 1})()`);
await ev(`document.getElementById('btn-crear-go').click()`);
ok(await waitFor(`document.querySelector('.screen.active')?.id === 'screen-admin' && !!document.getElementById('admin-bienvenida')`), 'Crear la copa lands on Administrar with the invite guide');
ok(/\/cup\/\?[A-Z0-9]{5}&test/.test(await ev('location.href')), `a new cup, with its own code (${await ev('location.href')})`);
ok(await ev(`!!document.getElementById('group-finds')`), 'and says the group finds it too');
await b.shot('03-created');

// Back on the finished cup: the ticket of the one just set up, in place of the button
const old = await ev(`JSON.stringify(Object.entries(JSON.parse(localStorage.getItem('juegos-de-salon:copa:prueba:db') || localStorage.getItem([...Array(localStorage.length)].map((_, i) => localStorage.key(i)).find(k => { try { return Object.values(JSON.parse(localStorage.getItem(k))).some(c => c?.meta?.cal); } catch (_) { return false; } })))).find(([, c]) => c.next)?.[0] || '')`).then(JSON.parse);
ok(/^[A-Z]{5}$/.test(old), `the finished cup keeps which one is next (${old})`);
await b.go(`${SITE}/cup/?${old}&test&lab&lang=es`, 2500);
ok(await waitFor(`!!document.getElementById('next-cup')`), 'its podium shows the next cup');
ok(await ev(`!document.getElementById('btn-otra-copa') && document.querySelector('#next-cup .uad-fin-ir').textContent === ${JSON.stringify(TEXT.es.open)} && document.querySelector('#next-cup .uad-fin-msg').textContent === ${JSON.stringify(TEXT.es.mine)}`), 'and no button: it is theirs, to open');

await ev(`localStorage.clear(); sessionStorage.clear(); 1`);   // a phone with no name kept from creating one
// Set up by somebody else: who, how many are in, when it starts; it opens that cup's entrance
await b.go(`${SITE}/cup/?test&lab&demo=podium-next&lang=es`, 2500);
ok(await waitFor(`!!document.getElementById('next-cup')`), 'set up by another player: its ticket');
const t = await ev(`document.getElementById('next-cup').innerText`);
ok(/Cata/.test(t) && /Ya entraron 3\./.test(t) && /Parte mañana/i.test(t) && /Entrar/.test(t), `who, how many and when (${t.replace(/\n+/g, ' · ')})`);
await ev(`document.getElementById('next-cup').scrollIntoView({ block: 'center' })`);
await b.shot('06-next-cup');
await ev(`document.getElementById('next-cup').click()`);
ok(await waitFor(`document.querySelector('.screen.active')?.id === 'screen-entrar'`), 'a tap opens its entrance');
ok(await waitFor(`[...document.querySelectorAll('.screen.active input')].some(i => i.value === 'Javi')`), 'with their name already typed');
ok(await waitFor(`document.getElementById('join-why')?.textContent === ${JSON.stringify(TEXT.es.after.replace('{cup}', NAME))}`), 'and told it follows the cup they played');
await b.shot('06b-join');

// Two at once: the second is taken to the first one's cup
await b.go(`${SITE}/cup/?test&lab&demo=podium&lang=es`, 2500);
await waitFor(`!!document.getElementById('btn-otra-copa')`);
await ev(`document.getElementById('btn-otra-copa').click()`);
await waitFor(`!!document.getElementById('crear-fechas')?.textContent`);
await ev(`(() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); let db; try { db = JSON.parse(localStorage.getItem(k)); } catch (_) { continue; } const all = Object.entries(db || {}).filter(([, c]) => c?.meta?.cal); if (!all.length) continue; const live = all.find(([, c]) => c.meta.end > Date.now()), [, o] = all.filter(([, c]) => c.meta.end <= Date.now()).pop(); o.next = { code: live[0], by: 'cata01', at: Date.now() }; localStorage.setItem(k, JSON.stringify(db)); return 1; } return 0; })()`);
await ev(`(()=>{const p=document.querySelector('#crear-body input.pin'); if (p) { p.value='1234'; p.dispatchEvent(new Event('input')); } return 1})()`);
await ev(`document.getElementById('btn-crear-go').click()`);
ok(await waitFor(`!!document.getElementById('next-cup')`), 'somebody was faster: back to the podium, with their cup');

// The open cup (its podium, on January 2): strangers, so each is offered a cup of their own
{
  const o = await launch({ dir: `${OUT}/p-open`, out: OUT, clock: '2027-01-02' });
  await o.go(`${SITE}/cup/?test&lab&demo=podium-open&lang=es`, 2500);
  ok(await o.until(`document.getElementById('btn-friends-cup')?.textContent === ${JSON.stringify(TEXT.es.friends)} && !document.getElementById('btn-otra-copa')`, 9000), 'the open cup offers a cup with your friends, never «the same group»');
  await o.shot('07-open-podium');
  await o.evaluate(`document.getElementById('btn-friends-cup')?.click(); 1`);
  ok(await o.until(`!!document.getElementById('btn-crear-go') && !document.getElementById('crear-desde')`, 9000), 'and opens a new cup from scratch');
  await o.close();
}

// The screen of before (no &lab in the test store) comes filled too: name, 7 days, the week drawn, the note
await b.go(`${SITE}/cup/?test&demo=podium-admin&lang=es`, 2500);
ok(await waitFor(`!!document.getElementById('btn-otra-copa')`), 'on the screen of before too');
await ev(`document.getElementById('btn-otra-copa').click()`);
ok(await waitFor(`!!document.getElementById('crear-juegos')`), 'it opens the create screen of before');
await sleep(300);
s = await screen();
ok(s.note.includes(`«${NAME}»`) && s.name === NAME, 'with the note and the name');
ok(s.on.some(x => x.startsWith(T.mode7)) && s.oldHidden === false && s.oldWeek === 6, `the 7-day cup chosen and its week drawn (${s.oldWeek} days)`);
ok(s.on.some(x => x.startsWith(T.startTomorrow)), 'starting tomorrow');
await b.shot('04-create-before-filled');

// In English and Portuguese, at 320 px: the button, the note and the ticket in each language, nothing sideways (C-3, C-8)
await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
for (const lang of ['en', 'pt']) {
  const L = LOCALES[lang];
  await b.go(`${SITE}/cup/?test&lab&demo=podium-admin&lang=${lang}`, 2500);
  ok(await waitFor(`document.getElementById('btn-otra-copa')?.textContent === ${JSON.stringify(TEXT[lang].make)}`), `${lang}: «${TEXT[lang].make}» under the podium`);
  await ev(`document.getElementById('btn-otra-copa').click()`);
  ok(await waitFor(`!!document.getElementById('crear-desde') && !!document.getElementById('crear-fechas')?.textContent`), `${lang}: the create screen comes filled`);
  await sleep(300);
  const note = await ev(`document.getElementById('crear-desde').textContent`);
  ok(note === L.againNote.replace('{copa}', NAME), `${lang}: the note in its language (${note.slice(0, 60)}…)`);
  ok(!await ev(`document.documentElement.scrollWidth > innerWidth`), `${lang}: no sideways scroll at 320 px`);
  await b.shot(`05-create-filled-${lang}`);
  if (lang === 'pt') {
    await ev(`(()=>{const p=document.querySelector('#crear-body input.pin'); if (p) { p.value='1234'; p.dispatchEvent(new Event('input')); } document.getElementById('btn-crear-go').click(); return 1})()`);
    ok(await waitFor(`document.getElementById('group-finds')?.textContent === ${JSON.stringify(TEXT.pt.finds)}`), 'pt: Administrar says it in its language');
    await b.shot('03-created-pt');
  }
  await b.go(`${SITE}/cup/?test&lab&demo=podium-next&lang=${lang}`, 2500);
  ok(await waitFor(`!!document.getElementById('next-cup')`) && !await ev(`document.documentElement.scrollWidth > innerWidth`), `${lang}: the next cup's ticket, no sideways scroll at 320 px`);
  await ev(`document.getElementById('next-cup').scrollIntoView({ block: 'center' })`);
  await b.shot(`08-next-cup-${lang}`);
}

await b.close();
