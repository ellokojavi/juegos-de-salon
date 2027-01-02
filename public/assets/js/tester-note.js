/**
 * The tester note (lab flag `tester-note`): from the «T» tab, «📝 Nota de prueba» takes a picture of the
 * screen as it is at that moment (the tab left out), then opens a sheet over it: drag on the picture to
 * mark the area meant, write one line, send. The note goes to Firebase `testerNotes/<id>` with what a
 * session needs to act on it without asking: the picture with the area boxed, the area cropped sharp, and
 * the page's state (address, screen, language, size, release, the lab flags this phone has on or off, the
 * last errors, and what the game itself adds). `node tools/agents/tester-notes.mjs` reads them.
 * Idea from a thread of game developers who press a key mid-game to send a note to their coding agent.
 *
 * Only a lab key holder writes a note: the rules ask for the key's hash in it (`labsLlaves/<hash>`), and
 * only the owner reads them. With `?test` the note stays on the device (the e2e script reads it).
 *
 * A game adds its own state (a seed, the round, the score) by answering the `tester-note` event, with
 * nothing to import: `addEventListener('tester-note', e => { e.detail.state = { round, seed }; })`.
 * lab: #seccion-tester-note
 */
import { el } from './ui.js';
import { SAVED_KEY } from './lab-access.js';
import { pageRelease, pageWhat } from './fresh-version.js';

const BASE = 'https://juegos-de-salon-default-rtdb.firebaseio.com';
export const TEST_KEY = 'juegos-de-salon:tester-note:prueba';
/** The longest side of the picture sent whole, and of the area's crop, in pixels. */
export const FULL_MAX = 900, AREA_MAX = 1200;
/** A data URL of either image may not be longer than this (the rules say the same). */
export const IMG_MAX = 700000;
/** The state, as JSON, is cut to this length (the rules say the same). */
export const CTX_MAX = 4000;
/** A marked area smaller than this, in pixels on screen, is a tap, not an area. */
const MIN_BOX = 12;

const T = {
  es: { button: '📝 Nota de prueba', title: '📝 Nota de prueba', hint: 'Arrastra sobre la captura para marcar la zona.', noShot: 'No se pudo tomar la captura. La nota va igual.',
    ph: '¿Qué viste? ¿Qué cambiarías?', send: 'Enviar', sending: 'Enviando…', cancel: 'Cancelar', clear: 'Borrar la zona', marked: 'Arrástrala para moverla.', empty: 'Escribe la nota primero.',
    sent: '✅ Nota enviada', error: 'No se pudo enviar. Revisa la conexión y vuelve a intentar.', noKey: 'Este celular no tiene tu llave de tester guardada: abre tu enlace de tester y vuelve a intentar.' },
  en: { button: '📝 Test note', title: '📝 Test note', hint: 'Drag over the picture to mark the area.', noShot: 'The picture could not be taken. You can still send the note.',
    ph: 'What did you see? What would you change?', send: 'Send', sending: 'Sending…', cancel: 'Cancel', clear: 'Clear the area', marked: 'Drag it to move it.', empty: 'Write the note first.',
    sent: '✅ Note sent', error: 'Could not send it. Check the connection and try again.', noKey: 'This phone does not have your tester key saved: open your tester link and try again.' },
  pt: { button: '📝 Nota de teste', title: '📝 Nota de teste', hint: 'Arraste sobre a captura para marcar a área.', noShot: 'Não foi possível tirar a captura. Você pode enviar a nota mesmo assim.',
    ph: 'O que você viu? O que mudaria?', send: 'Enviar', sending: 'Enviando…', cancel: 'Cancelar', clear: 'Apagar a área', marked: 'Arraste-a para movê-la.', empty: 'Escreva a nota primeiro.',
    sent: '✅ Nota enviada', error: 'Não foi possível enviar. Verifique a conexão e tente de novo.', noKey: 'Este celular não tem sua chave de tester salva: abra seu link de tester e tente de novo.' },
};
export const NOTE_TEXTS = T;

const CSS = `
.tn-capa { z-index: 200; }
.tn-capa .hoja { gap: var(--s-10); }
.tn-shot { position: relative; align-self: center; max-width: 100%; touch-action: none; user-select: none; -webkit-user-select: none; cursor: crosshair; border-radius: var(--r-12); overflow: hidden; border: 2px solid var(--glass-border); line-height: 0; }
.tn-shot img { display: block; max-width: 100%; max-height: 42dvh; width: auto; height: auto; pointer-events: none; }
.tn-box { position: absolute; border: 3px solid var(--yellow); border-radius: var(--r-8); box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.45); pointer-events: none; }
.tn-box[hidden] { display: none; }
.tn-shot.tn-over-box { cursor: grab; }
.tn-shot.tn-moving { cursor: grabbing; }
.tn-shot.tn-moving .tn-box { border-style: dashed; }
.tn-fila { display: flex; justify-content: space-between; align-items: center; gap: var(--s-8); min-height: 3.2em; }
.tn-fila p { margin: 0; }
.tn-fila .btn { flex: none; width: auto; white-space: nowrap; }
.tn-fila .btn[hidden] { display: none; }
`;

/** A marked area, from two points in the picture's box, as fractions of it (0–1), or null when it is only a tap. */
export function boxFrom(a, b, w, h) {
  if (!w || !h) return null;
  const clamp = v => Math.min(1, Math.max(0, v));
  const x1 = clamp(Math.min(a.x, b.x) / w), x2 = clamp(Math.max(a.x, b.x) / w);
  const y1 = clamp(Math.min(a.y, b.y) / h), y2 = clamp(Math.max(a.y, b.y) / h);
  if ((x2 - x1) * w < MIN_BOX || (y2 - y1) * h < MIN_BOX) return null;
  const r = v => Math.round(v * 1000) / 1000;
  return { x: r(x1), y: r(y1), w: r(x2 - x1), h: r(y2 - y1) };
}

/** Whether a point (fractions of the picture) falls on a marked area. */
export const onBox = (b, x, y) => !!b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

/** The area moved by a drag of (dx, dy), fractions of the picture, its size kept and never past the picture's edge (the owner, 2026-12-18). */
export function moveBox(b, dx, dy) {
  const r = v => Math.round(v * 1000) / 1000;
  const within = (v, max) => Math.min(Math.max(0, v), Math.max(0, max));
  return { ...b, x: r(within(b.x + dx, 1 - b.w)), y: r(within(b.y + dy, 1 - b.h)) };
}

/** The scale that fits a width × height inside `max` on its longest side (never above 1). */
export const fit = (w, h, max) => Math.min(1, max / Math.max(w, h, 1));

/** A note's id: the time, then four random letters, so two phones never write the same one. */
export const noteId = (now = Date.now(), rnd = Math.random) => `${now}-${Array.from({ length: 4 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(rnd() * 36)]).join('')}`;

/** The last errors on this page (message and where), kept while the tab is there; the note carries them. */
const errors = [];
let watching = false;
export function watchErrors(target = globalThis) {
  if (watching || !target?.addEventListener) return;
  watching = true;
  const keep = m => { errors.push(String(m).slice(0, 200)); if (errors.length > 8) errors.shift(); };
  target.addEventListener('error', e => keep(e.message ? `${e.message} @ ${(e.filename || '').split('/').slice(-2).join('/')}:${e.lineno || ''}` : `load: ${e.target?.src || e.target?.href || e.target?.tagName || '?'}`), true);
  target.addEventListener('unhandledrejection', e => keep(`promise: ${e.reason?.message || e.reason}`));
}

/**
 * The page's state, as the session will read it. `extra` is what the game added through the
 * `tester-note` event. Pure apart from what it reads, for the tests.
 */
export function snapshot({ loc = globalThis.location, doc = globalThis.document, win = globalThis, flags = {}, extra = null, errs = errors } = {}) {
  const s = {
    url: (loc?.pathname || '') + (loc?.search || '') + (loc?.hash || ''),
    screen: doc?.querySelector?.('.screen.active')?.id || null,
    title: (doc?.title || '').slice(0, 80),
    lang: doc?.documentElement?.lang || null,
    size: `${win.innerWidth}×${win.innerHeight}@${win.devicePixelRatio || 1}`,
    scroll: Math.round(win.scrollY || 0),
    release: pageRelease(doc) || 'dev',
    what: (pageWhat(doc) || '').slice(0, 160) || undefined,
    flags,
    errors: errs.length ? [...errs] : undefined,
    state: extra ?? undefined,
    ua: (win.navigator?.userAgent || '').slice(0, 160),
  };
  return JSON.parse(JSON.stringify(s));
}

/** The state as JSON within CTX_MAX: what is cut first is the game's own state, then the errors. */
export function ctxJson(s) {
  let j = JSON.stringify(s);
  if (j.length <= CTX_MAX) return j;
  const t = { ...s, state: '(cut: too long)' };
  j = JSON.stringify(t);
  if (j.length <= CTX_MAX) return j;
  return JSON.stringify({ ...t, errors: (s.errors || []).slice(-2), what: undefined }).slice(0, CTX_MAX);
}

/** The lab flags this page asked, on or turned off on this phone, as { id: 'on' | 'off' }. */
async function flagsHere() {
  try {
    const { labHere, labOffList } = await import('./flags.js');
    const off = labOffList();
    return Object.fromEntries([...labHere].filter(id => id !== 'tester-note').map(id => [id, off[id] ? 'off' : 'on']));
  } catch (_) { return {}; }
}

/** The game's own state, if it answers the `tester-note` event. */
function gameState() {
  const detail = { state: null };
  try { globalThis.dispatchEvent(new CustomEvent('tester-note', { detail })); } catch (_) { /* no game state */ }
  return detail.state;
}

/**
 * The screen as it is now, as a canvas at up to 2× (the tab and any note sheet left out), or null.
 * The page is drawn from its top: the part scrolled past is moved up so the picture is what was on screen.
 */
export async function capture({ lib = () => import('../vendor/modern-screenshot.mjs') } = {}) {
  const proto = globalThis.HTMLCanvasElement?.prototype, own = proto?.toDataURL;
  try {
    const { domToCanvas } = await lib();
    // A 3D game's canvas (Derrape) is empty once its frame is on screen: each canvas is read here, in the
    // next frame, right after the game drew it, and the library is handed that reading instead of its own
    const drawn = await new Promise(done => requestAnimationFrame(() => {
      const m = new Map();
      for (const c of document.querySelectorAll('canvas')) { try { if (c.width && c.height) m.set(c, own.call(c)); } catch (_) { /* a tainted canvas stays out */ } }
      done(m);
    }));
    if (proto && drawn.size) proto.toDataURL = function (...a) { return drawn.get(this) ?? own.apply(this, a); };
    const w = innerWidth, h = innerHeight, y = scrollY;
    const root = document.documentElement;
    const bg = getComputedStyle(document.body).backgroundColor;
    return await domToCanvas(root, {
      width: w, height: h, scale: Math.min(2, devicePixelRatio || 1), timeout: 8000,
      backgroundColor: bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : getComputedStyle(root).backgroundColor,
      filter: n => !(n.id === 'tester-ribbon' || n.classList?.contains('tn-capa')),
      // (scrolled: the page's top moves up by what was scrolled, so the visible part is what fits)
      onCloneNode: clone => { if (y) { clone.style.setProperty('height', `${h}px`); clone.style.setProperty('overflow', 'hidden'); clone.querySelector('body')?.style.setProperty('margin-top', `-${y}px`); } },
    });
  } catch (e) {
    console.warn('tester-note: capture', e);
    return null;
  } finally {
    if (proto && own) proto.toDataURL = own;
  }
}

/** The picture to send: the whole screen, scaled down, with the area boxed in yellow. */
function fullImage(canvas, box) {
  const k = fit(canvas.width, canvas.height, FULL_MAX);
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(canvas.width * k), height: Math.round(canvas.height * k) });
  const g = c.getContext('2d');
  g.drawImage(canvas, 0, 0, c.width, c.height);
  if (box) {
    g.strokeStyle = '#ffd23f'; g.lineWidth = Math.max(3, c.width / 150);
    g.strokeRect(box.x * c.width, box.y * c.height, box.w * c.width, box.h * c.height);
  }
  return shrinkTo(c);
}

/** The area alone, sharp (the capture's own pixels, up to AREA_MAX on its longest side). */
function areaImage(canvas, box) {
  const sx = box.x * canvas.width, sy = box.y * canvas.height, sw = box.w * canvas.width, sh = box.h * canvas.height;
  const k = fit(sw, sh, AREA_MAX);
  const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(sw * k)), height: Math.max(1, Math.round(sh * k)) });
  c.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return shrinkTo(c);
}

/** A JPEG data URL under IMG_MAX: lower quality first, then a smaller picture. */
function shrinkTo(c) {
  for (const q of [0.8, 0.65, 0.5]) { const u = c.toDataURL('image/jpeg', q); if (u.length <= IMG_MAX) return u; }
  const half = Object.assign(document.createElement('canvas'), { width: Math.round(c.width / 2), height: Math.round(c.height / 2) });
  half.getContext('2d').drawImage(c, 0, 0, half.width, half.height);
  return shrinkTo(half);
}

const hex = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(x => x.toString(16).padStart(2, '0')).join('');

/** Sends the note: to Firebase with the key's hash, or, with `?test`, onto the device. */
export async function sendNote(note, { store = globalThis.localStorage, fetchFn = globalThis.fetch, test = /[?&]test\b/.test(globalThis.location?.search || ''), now = Date.now() } = {}) {
  const id = noteId(now);
  if (test) {
    const list = JSON.parse(store.getItem(TEST_KEY) || '[]');
    // (the pictures by their length only: two of them would fill the device's storage)
    list.push({ id, ...note, img: note.img ? note.img.length : 0, area: note.area ? note.area.length : 0, ctx: JSON.parse(note.ctx) });
    store.setItem(TEST_KEY, JSON.stringify(list));
    return id;
  }
  const key = store?.getItem(SAVED_KEY);
  if (!key) throw Object.assign(new Error('no key'), { noKey: true });
  const k = await hex(key);
  let tester = '';
  try { const r = await fetchFn(`${BASE}/labsLlaves/${k}.json`); tester = r.ok ? String((await r.json()) || '').slice(0, 24) : ''; } catch (_) { /* the label is a courtesy */ }
  const body = { ...note, k, ...(tester ? { tester } : {}), at: { '.sv': 'timestamp' } };
  for (const f of ['img', 'area', 'box']) if (!body[f]) delete body[f];
  const r = await fetchFn(`${BASE}/testerNotes/${id}.json`, { method: 'PUT', body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return id;
}

let open = false;
/** Takes the picture and opens the note's sheet. `lang` is the page's. */
export async function openNote({ lang = (document.documentElement.lang || 'es').slice(0, 2), send = sendNote, shoot = capture } = {}) {
  if (open) return null;
  open = true;
  const t = T[lang] || T.es;
  if (!document.getElementById('tn-css')) document.head.append(el('style', { id: 'tn-css' }, CSS));
  // the picture first, before the sheet covers the page (the game's state with it, the same instant)
  const extra = gameState();
  const [canvas, flags] = await Promise.all([shoot(), flagsHere()]);
  const state = snapshot({ flags, extra });

  let box = null, from = null;
  const img = canvas ? el('img', { src: canvas.toDataURL('image/jpeg', 0.85), alt: '' }) : null;
  const mark = el('div', { class: 'tn-box', hidden: true });
  const shot = img ? el('div', { class: 'tn-shot', id: 'tn-shot' }, img, mark) : null;
  const clear = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'tn-clear', hidden: true, onClick: () => { box = null; mark.hidden = true; marked(false); } }, t.clear);
  // Once an area is marked, the hint gives way to «Arrástrala para moverla.» (the box itself says it is marked, the owner
  // asked to move it, 2026-12-18) and the way to clear it: the row keeps its height, at 320 px too
  const hint = el('p', { class: 'muted', id: 'tn-hint' }, img ? t.hint : t.noShot);
  const marked = on => { hint.textContent = on ? t.marked : t.hint; clear.hidden = !on; };
  const text = el('textarea', { class: 'labs-texto', id: 'tn-text', maxlength: '1000', rows: '3', placeholder: t.ph, 'aria-label': t.ph });
  const err = el('div', { class: 'labs-error', role: 'alert' });
  const sendBtn = el('button', { type: 'button', class: 'btn btn--yellow', id: 'tn-send' }, t.send);
  const close = () => { capa.remove(); open = false; };
  const panel = el('div', { class: 'hoja', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tn-title', id: 'tn-hoja' },
    el('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
    el('div', { class: 'hoja-cabeza' }, el('h3', { id: 'tn-title' }, t.title)),
    el('div', { class: 'tn-fila' }, hint, clear),
    ...(shot ? [shot] : []),
    text, err,
    el('div', { class: 'btn-row' }, sendBtn, el('button', { type: 'button', class: 'btn btn--ghost', id: 'tn-cancel', onClick: close }, t.cancel)));
  const capa = el('div', { class: 'hoja-capa tn-capa' }, el('div', { class: 'hoja-fondo', onClick: close }), panel);

  // Marking the area: a drag on the picture, in its own box's pixels. A drag that starts on the marked area moves it
  // instead, its size kept, so it can be set right while the note is written (the owner, 2026-12-18)
  if (shot) {
    let grab = null;   // { start, box }: the area being moved, and where the finger took it
    const at = e => { const r = shot.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
    const draw = b => { mark.hidden = !b; if (b) Object.assign(mark.style, { left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }); };
    const moved = p => moveBox(grab.box, (p.x - grab.start.x) / p.w, (p.y - grab.start.y) / p.h);
    shot.addEventListener('pointerdown', e => {
      const p = at(e);
      if (onBox(box, p.x / p.w, p.y / p.h)) { grab = { start: p, box }; shot.classList.add('tn-moving'); } else from = p;
      shot.setPointerCapture?.(e.pointerId); e.preventDefault();
    });
    shot.addEventListener('pointermove', e => {
      const p = at(e);
      if (grab) return draw(moved(p));
      if (from) return draw(boxFrom(from, p, p.w, p.h));
      shot.classList.toggle('tn-over-box', onBox(box, p.x / p.w, p.y / p.h));   // a mouse over the area: it can be taken
    });
    const end = e => {
      const p = at(e);
      if (grab) { box = moved(p); grab = null; shot.classList.remove('tn-moving'); draw(box); return; }
      if (!from) return;
      const b = boxFrom(from, p, p.w, p.h); from = null; if (b) { box = b; marked(true); } draw(box);
    };
    shot.addEventListener('pointerup', end);
    shot.addEventListener('pointercancel', () => { from = null; grab = null; shot.classList.remove('tn-moving'); draw(box); });
  }

  sendBtn.addEventListener('click', async () => {
    const texto = text.value.trim();
    if (!texto) { err.textContent = t.empty; text.focus(); return; }
    sendBtn.disabled = true; sendBtn.textContent = t.sending; err.textContent = '';
    try {
      const note = {
        texto: texto.slice(0, 1000), ctx: ctxJson(state), v: state.release.slice(0, 16),
        ...(canvas ? { img: fullImage(canvas, box) } : {}),
        ...(canvas && box ? { area: areaImage(canvas, box), box } : {}),
      };
      await send(note);
      panel.replaceChildren(el('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
        el('p', { class: 'notice notice--good', role: 'status', id: 'tn-sent' }, t.sent));
      setTimeout(close, 1400);
    } catch (e) {
      err.textContent = e?.noKey ? t.noKey : t.error;
      sendBtn.disabled = false; sendBtn.textContent = t.send;
    }
  });
  // Typing in the note never reaches the game (a hangman would take the letters); Escape closes
  for (const type of ['keydown', 'keyup', 'keypress']) capa.addEventListener(type, e => { e.stopPropagation(); if (type === 'keydown' && e.key === 'Escape') close(); });
  document.body.append(capa);
  text.focus({ preventScroll: true });
  return capa;
}

/** The tab's button that opens a note. */
export const noteButton = (lang = 'es', before = () => {}) => el('button', { type: 'button', class: 'tr-note', id: 'tr-note',
  onClick: async () => { before(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); openNote({ lang }); } }, (T[lang] || T.es).button);
