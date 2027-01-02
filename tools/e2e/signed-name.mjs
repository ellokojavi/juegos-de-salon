// Signed in, a game's setup never asks for the name (flag signed-name): every game with a setup, alone and in a room.
import { output } from './output.mjs';
import { launch, sleep } from './cdp.mjs';
const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ port: 9393, dir: `${OUT}/p`, out: OUT });
let bad = 0;
const ok = (v, what) => { if (!v) bad++; console.log(v ? '✓' : '✗', what); };
const ME = { jid: 'abcd1234', n: 'Maximiliano Rodrig', co: 'CL' };
const signIn = on => b.evaluate(`localStorage.clear(); ${on ? `localStorage.setItem('juegos-de-salon:jugador', '${JSON.stringify(ME)}');` : ''} 1`);
const setup = () => b.evaluate(`JSON.stringify({
  names: [...document.querySelectorAll('#setup-form input')].map(i => i.value),
  row: document.querySelector('#setup-form .signed-name')?.textContent || '',
  hint: [...document.querySelectorAll('.screen.active .setup-hint, #setup-actions .muted')].filter(x => !x.hidden).map(x => x.textContent).join(' '),
  nulls: /\\b(null|undefined)\\b/.test(document.querySelector('.screen.active').innerText),
  wide: document.documentElement.scrollWidth > innerWidth })`).then(JSON.parse);

// [folder, its modes: group on one phone, alone or against the phone (null: that one asks for no name)]; all have a room
const GAMES = [['liars-dice', 'local', 'cpu'], ['generala', 'local', 'solo'], ['hangman', 'local', 'solo'], ['timeline', 'local', null],
  ['battleship', 'local', 'cpu'], ['bulls-and-cows', 'local', null], ['labs/julep', 'local', 'cpu'], ['labs/blackjack', null, 'cpu']];
const open = async (path, mode) => {
  await b.go(`${SITE}/${path}/`); await sleep(500);
  const found = await b.evaluate(`(()=>{const m=document.querySelector('.mode[data-mode="${mode}"]')||[...document.querySelectorAll('.mode')][${{ local: 0, online: 1 }[mode] ?? 2}];if(!m)return '';m.click();return m.textContent})()`);
  await sleep(400);
  return found;
};
b.flags({ 'signed-name': 'all' });
await b.go(`${SITE}/liars-dice/`); await signIn(true);
for (const [path, group, alone] of GAMES) {
  if (group) {
    await open(path, group);
    const s = await setup();
    ok(s.names[0] === ME.n && s.names.slice(1).every(n => !n) && s.names.length > 1, `${path}: a group finds the name in the first seat, editable`);
  }
  for (const mode of [alone, 'online'].filter(Boolean)) {
    await open(path, mode);
    const s = await setup();
    ok(s.row.endsWith(ME.n) && !s.names.length && !s.wide && !s.nulls, `${path} · ${mode}: the name is there and nothing asks for it`);
    await b.shot(`${path.replace('/', '-')}-${mode}`);
  }
  await b.go(`${SITE}/${path}/?room=ABCD`); await sleep(700);
  const s = await setup();
  ok(s.row.endsWith(ME.n) && !s.names.length && !/nombre/.test(s.hint), `${path} · invited: the name is there and no text asks for it (${s.hint})`);
  await b.shot(`${path.replace('/', '-')}-invited`);
}
// It starts with the account's name
await open('liars-dice', 'cpu');
await b.evaluate(`document.querySelector('#setup-actions .btn--yellow').click(); 1`); await sleep(600);
ok(await b.evaluate(`JSON.parse(localStorage.getItem('juegos-de-salon:dudo:session')).names.A`) === ME.n, 'the game starts with the name of the account');
await b.shot('liars-dice-table');
// Nobody signed in: the input is still there
await signIn(false); await open('liars-dice', 'cpu');
const out = await setup();
ok(out.names.length === 1 && !out.row, 'with nobody signed in, the name is asked as always');
b.close();
process.exit(bad ? 1 : 0);
