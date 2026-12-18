// The tester note (lab flag tester-note), on the home page and on a game being played: «📝 Nota de prueba»
// in the «T» tab takes a picture of the screen (not blank, without the tab), opens the sheet over it, a drag
// marks an area, an empty note is refused, and a sent one carries the picture boxed, the area cropped, the
// box and the page's state (address, flags, release, what the game added through the `tester-note` event).
// Typing in it never reaches the game. While the flag is on, the folded tab stays during a game; off, it goes
// as before. At 390 and 320 px, in Spanish and English; each shot measures itself (D-570). Prints ✗ if something fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/home-tester-note');
const SITE = process.env.SITE || 'http://localhost:8765';
const SAVED = 'juegos-de-salon:tester-note:prueba';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };

for (const width of [390, 320]) {
  const b = await launch({ dir: `${OUT}/p${width}`, out: OUT, width, height: width === 390 ? 844 : 640, clock: true });
  const ev = e => b.evaluate(e);
  const waitFor = async (expr, ms = 15000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
  const openTab = async () => { await ev(`document.getElementById('tr-tab').click()`); return waitFor(`!!document.getElementById('tr-note')?.offsetHeight`); };

  b.flags({ 'tester-note': 'lab' });
  await b.go(`${SITE}/?test&lang=es`);
  await ev(`localStorage.removeItem('${SAVED}')`);
  ok(await waitFor(`!!document.getElementById('tr-tab')`), `${width}: the tab shows`);
  ok(await openTab(), `${width}: opened, «📝 Nota de prueba» is under Labs`);
  ok(await ev(`document.getElementById('tr-labs').nextElementSibling?.id === 'tr-note' && document.getElementById('tr-note').textContent === '📝 Nota de prueba'`), `${width}: right under «Ir a Labs», in Spanish`);
  ok(await ev(`document.getElementById('tr-note').getBoundingClientRect().height >= 44`), `${width}: a real tap target`);
  await b.shot(`${width}-1-tab`);

  // A game adds its own state by answering the event; a key typed in the note must not reach it
  await ev(`(addEventListener('tester-note', e => { e.detail.state = { round: 3, seed: 'abc' }; }), window.__keys = 0, document.addEventListener('keydown', () => window.__keys++), 1)`);
  await ev(`document.getElementById('tr-note').click()`);
  ok(await waitFor(`!!document.querySelector('#tn-shot img')?.naturalWidth`), `${width}: the picture is taken and the sheet opens over the page`);
  ok(await ev(`!document.getElementById('tester-ribbon').classList.contains('abierto')`), `${width}: the tab folded before the picture`);
  const shot = JSON.parse(await ev(`(() => { const i = document.querySelector('#tn-shot img'); const c = document.createElement('canvas'); c.width = 60; c.height = 120; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 60, 120);
    const d = g.getImageData(0, 0, 60, 120).data, seen = new Set(); for (let k = 0; k < d.length; k += 4) seen.add((d[k] >> 4) + '-' + (d[k + 1] >> 4) + '-' + (d[k + 2] >> 4));
    const tr = g.getImageData(50, 18, 10, 14).data; let pink = 0; for (let k = 0; k < tr.length; k += 4) if (tr[k] > 200 && tr[k + 2] > 100 && tr[k + 1] < 120) pink++;
    return JSON.stringify({ w: i.naturalWidth, h: i.naturalHeight, colours: seen.size, pink }); })()`));
  ok(shot.w >= width && Math.abs(shot.w / shot.h - width / (width === 390 ? 844 : 640)) < 0.02, `${width}: the picture is the screen's shape (${shot.w}×${shot.h})`);
  ok(shot.colours > 40, `${width}: the picture is not blank (${shot.colours} colours)`);
  await b.shot(`${width}-2-sheet`);

  // An empty note is refused; a drag marks the area, «Borrar la zona» clears it
  await ev(`document.getElementById('tn-send').click()`); await sleep(150);
  ok(await ev(`document.querySelector('#tn-hoja .labs-error').textContent === 'Escribe la nota primero.'`), `${width}: an empty note is refused, saying why`);
  const r = JSON.parse(await ev(`JSON.stringify(document.getElementById('tn-shot').getBoundingClientRect())`));
  await b.drag(r.left + r.width * 0.2, r.top + r.height * 0.1, r.left + r.width * 0.7, r.top + r.height * 0.3);
  ok(await ev(`!document.querySelector('.tn-box').hidden && !!document.getElementById('tn-clear').offsetHeight`), `${width}: a drag marks the area, and «Borrar la zona» shows`);
  ok(await ev(`document.getElementById('tn-hint').textContent === 'Arrástrala para moverla.'`), `${width}: the hint gives way to «Arrástrala para moverla.»`);
  { const top = await ev(`document.getElementById('tn-shot').getBoundingClientRect().top`); ok(Math.abs(top - r.top) < 2, `${width}: marking an area does not move the picture (${r.top} → ${top})`); }
  await b.shot(`${width}-3-area`);
  // A drag that starts on the area moves it, its size kept, and never past the picture's edge (the owner, 2026-12-18)
  const boxNow = () => ev(`JSON.stringify(document.querySelector('.tn-box').getBoundingClientRect())`).then(JSON.parse);
  const before = await boxNow();
  await b.drag(before.left + before.width / 2, before.top + before.height / 2, before.left + before.width / 2 - r.width * 0.1, before.top + before.height / 2 + r.height * 0.4);
  const after = await boxNow();
  ok(Math.abs(after.width - before.width) < 2 && Math.abs(after.height - before.height) < 2, `${width}: a drag on the area moves it, its size kept (${Math.round(before.width)}×${Math.round(before.height)} → ${Math.round(after.width)}×${Math.round(after.height)})`);
  ok(after.left < before.left - r.width * 0.05 && after.top > before.top + r.height * 0.3, `${width}: it went where the finger took it (${Math.round(before.left)},${Math.round(before.top)} → ${Math.round(after.left)},${Math.round(after.top)})`);
  await b.drag(after.left + after.width / 2, after.top + after.height / 2, after.left + after.width / 2 + r.width, after.top + after.height / 2 + r.height);
  { const edge = await boxNow(); ok(edge.right <= r.right + 1 && edge.bottom <= r.bottom + 1, `${width}: dragged past the corner, it stops at the picture's edge`); }
  await b.shot(`${width}-3-moved`);
  await ev(`document.getElementById('tn-clear').click()`); await sleep(100);
  ok(await ev(`document.querySelector('.tn-box').hidden`), `${width}: «Borrar la zona» clears it`);
  await b.tap(r.left + 30, r.top + 30);
  ok(await ev(`document.querySelector('.tn-box').hidden`), `${width}: a tap is not an area`);
  await b.drag(r.left + r.width * 0.2, r.top + r.height * 0.1, r.left + r.width * 0.7, r.top + r.height * 0.3);

  await ev(`(() => { const t = document.getElementById('tn-text'); t.value = 'el botón tapa el puntaje'; t.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })); return 1; })()`);
  ok(await ev(`window.__keys === 0`), `${width}: a key typed in the note never reaches the page`);
  await ev(`document.getElementById('tn-send').click()`);
  ok(await waitFor(`!!document.getElementById('tn-sent')`, 8000), `${width}: sent, it says so`);
  await b.shot(`${width}-4-sent`);
  ok(await waitFor(`!document.querySelector('.tn-capa')`, 4000), `${width}: the sheet closes by itself`);
  const n = JSON.parse(await ev(`localStorage.getItem('${SAVED}')`) || '[]').at(-1) || {};
  ok(n.texto === 'el botón tapa el puntaje' && /^\d{13}-[a-z0-9]{4}$/.test(n.id), `${width}: the note keeps its text, under its id`);
  ok(n.img > 1000 && n.area > 500 && n.box && n.box.w > 0.4 && n.box.w < 0.6 && n.box.x > 0.15 && n.box.x < 0.25, `${width}: with the picture, the area cropped and its box (${JSON.stringify(n.box)})`);
  ok(n.ctx?.url?.startsWith('/?test') && n.ctx?.lang === 'es' && n.ctx?.size?.startsWith(`${width}×`) && !!n.ctx?.release, `${width}: the state says where it was taken (${n.ctx?.url}, ${n.ctx?.size}, ${n.ctx?.release})`);
  ok(n.ctx?.state?.round === 3 && n.ctx?.state?.seed === 'abc', `${width}: the game's own state goes with it`);
  ok(n.ctx?.flags && !('tester-note' in n.ctx.flags), `${width}: the lab flags this page asked go with it (${Object.keys(n.ctx?.flags || {}).length})`);

  // A 3D game's canvas (WebGL with Derrape's options, drawn every frame, its buffer not kept) comes out in the picture.
  // Reading it after its frame is on screen may give black (a race: once in five Derrape tries here); tester-note.js reads
  // every canvas in the frame it is drawn. This checks the canvas is not left out or blank; the race itself is not forced
  await ev(`(() => { const c = Object.assign(document.createElement('canvas'), { width: 100, height: 100, id: 'gl-probe' }); c.style.cssText = 'position:fixed;left:0;bottom:0;width:100px;height:100px;z-index:30';
    document.body.append(c); const g = c.getContext('webgl', { antialias: true, alpha: false, depth: true }); const f = () => { g.clearColor(1, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); requestAnimationFrame(f); }; f(); return 1; })()`);
  await sleep(300);
  await ev(`document.getElementById('tr-tab').click()`); await sleep(200);
  await ev(`document.getElementById('tr-note').click()`);
  ok(await waitFor(`!!document.querySelector('#tn-shot img')?.naturalWidth`), `${width}: the picture is taken over a WebGL canvas`);
  const red = await ev(`(() => { const i = document.querySelector('#tn-shot img'); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const k = i.naturalWidth / innerWidth, d = g.getImageData(Math.round(50 * k), Math.round(i.naturalHeight - 50 * k), 1, 1).data; return d[0] > 200 && d[1] < 60 && d[2] < 60; })()`);
  ok(red, `${width}: the WebGL canvas is in the picture, drawn (not black)`);
  await ev(`(document.getElementById('tn-cancel').click(), document.getElementById('gl-probe').remove(), 1)`); await sleep(150);

  // While a game is played: the folded tab stays with the flag on, and goes with it off (as before)
  await ev(`(document.documentElement.setAttribute('data-en-juego', ''), 1)`); await sleep(100);
  ok(await ev(`!!document.getElementById('tr-tab').offsetHeight`), `${width}: during a game the tab stays, to take a note there`);
  b.flags({ 'tester-note': 'off' });
  await b.go(`${SITE}/?test&lang=es`);
  await waitFor(`!!document.getElementById('tr-tab')`);
  await ev(`(document.documentElement.setAttribute('data-en-juego', ''), 1)`); await sleep(300);
  ok(await ev(`!document.getElementById('tr-tab').offsetHeight && !document.getElementById('tr-note')`), `${width}: with the flag off, no note and the tab hides during a game as before`);

  // English
  b.flags({ 'tester-note': 'lab' });
  await b.go(`${SITE}/?test&lang=en`);
  ok(await waitFor(`!!document.getElementById('tr-tab')`) && await openTab() && await ev(`document.getElementById('tr-note').textContent === '📝 Test note'`), `${width} en: the button speaks English`);
  await ev(`document.getElementById('tr-note').click()`);
  ok(await waitFor(`!!document.getElementById('tn-hoja')`) && await ev(`document.getElementById('tn-send').textContent === 'Send' && document.getElementById('tn-title').textContent === '📝 Test note'`), `${width} en: the sheet speaks English`);
  await b.shot(`${width}-5-en`);
  await ev(`document.getElementById('tn-cancel').click()`); await sleep(150);
  ok(await ev(`!document.querySelector('.tn-capa')`), `${width}: Cancel closes it`);
  ok(!b.errors.length, `${width}: no errors on the page${b.errors.length ? ` (${b.errors.join(' | ')})` : ''}`);
  b.close();
}
console.log(failures ? `✗ ${failures} failed` : '✓ the tester note');
process.exit(failures ? 1 : 0);
