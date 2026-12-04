/**
 * Drift: upright or sideways (the owner, 2026-12-03: «anunciarle al usuario que puede jugar tanto
 * verticalmente como horizontalmente … El uso del teléfono horizontal es voluntario»; of the proposals,
 * «A the first time, then C now and then; picking Horizontal opens D»).
 *
 * - A, `ask`: the first «Empezar» opens a window, «¿Cómo juegas?»: two cards, Vertical (picked) and
 *   Horizontal, «Empezar», and «No volver a preguntar» ticked. Unticked, it asks again next time.
 * - D, `turn`: Horizontal with the phone upright. A page cannot turn a phone: on Android, Chrome holds the
 *   page sideways in full screen (`sideways`, from the tap itself); where it cannot (iPhone's Safari, a
 *   desktop) a screen waits for the phone to be turned, «Seguir vertical» goes on upright.
 * - C, `hint`: upright, every HINT_EVERY races after the first, a pill over the countdown says the
 *   phone can be turned.
 * The choice and the races counted are kept on this phone (ORIENT_KEY).
 *
 *   load() → { asked, pick: 'portrait' | 'landscape', runs }     keep(o)
 *   hintNow(o, upright) → whether this race shows the pill
 *   upright() → whether the screen is taller than wide
 *   ask({ T }) → Promise<{ pick, sideways } | null>   (null: closed with ✕)
 *   sideways() → Promise<boolean>   full screen, held sideways (call it from a tap)
 *   turn({ T }) → Promise<'landscape' | 'portrait'>   waits for the turn, or «Seguir vertical»
 *   hint({ T, parent })   the pill, for HINT_S s
 *   release()   lets the phone turn again and leaves full screen, if `sideways` took it
 */
import { el } from '../../assets/js/ui.js';

export const ORIENT_KEY = 'juegos-de-salon:drift:orient';
/** The pill shows on every HINT_EVERY-th race started upright, for HINT_S s. */
export const HINT_EVERY = 4, HINT_S = 3.2;

const PICKS = ['portrait', 'landscape'];

export function load() {
  let o = {};
  try { o = JSON.parse(globalThis.localStorage?.getItem(ORIENT_KEY) || '{}') || {}; } catch (_) { o = {}; }
  return { asked: o.asked === true, pick: PICKS.includes(o.pick) ? o.pick : 'portrait', runs: Number.isInteger(o.runs) && o.runs >= 0 ? o.runs : 0 };
}
export function keep(o) {
  try { globalThis.localStorage?.setItem(ORIENT_KEY, JSON.stringify({ asked: !!o.asked, pick: o.pick, runs: o.runs })); } catch (_) { /* private mode: this visit */ }
}

/** Whether this race (the `o.runs`-th started, counted before it) shows the pill: upright, asked already, every HINT_EVERY. */
export const hintNow = (o, up) => up && o.asked && o.runs > 0 && o.runs % HINT_EVERY === 0;

export const upright = () => !!globalThis.matchMedia?.('(orientation: portrait)').matches;

let held = false;
/** Full screen, held sideways, where the browser allows it (Android's Chrome); from a tap. False where it does not. */
export async function sideways() {
  try {
    const root = document.documentElement;
    if (!document.fullscreenElement && root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
    held = true;
    return true;
  } catch (_) {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    return false;
  }
}
export function release() {
  if (!held) return;
  held = false;
  try { screen.orientation.unlock(); } catch (_) { /* nothing held */ }
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

/** A window centred over the page, as the cover's own (cover-dialogs.js): its sheet, and a way to close it. */
function windowOf(id, title, body, onClose) {
  document.querySelector(`#${id}`)?.closest('.hoja-capa')?.remove();
  const close = el('button', { type: 'button', class: 'icon-btn portada-cerrar', 'aria-label': title.close, onClick: onClose }, '✕');
  const sheet = el('div', { class: 'hoja dr-orient', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${id}-title`, id },
    el('div', { class: 'hoja-cabeza' }, el('h2', { id: `${id}-title` }, title.text), close), ...body);
  const layer = el('div', { class: 'hoja-capa portada-ventana' }, el('div', { class: 'hoja-fondo', onClick: onClose }), sheet);
  document.body.append(layer);
  return layer;
}

/** A: «¿Cómo juegas?». Resolves with the pick (and, for Horizontal, `sideways()` begun from the tap), or null if closed. */
export function ask({ T }) {
  return new Promise(done => {
    let pick = 'portrait';
    const card = (k, phone, name, sub) => el('button', {
      type: 'button', class: 'dr-orient-card', 'data-pick': k, 'aria-pressed': 'false',
      onClick: () => { pick = k; paint(); },
    }, el('span', { class: 'dr-orient-phone' + (k === 'landscape' ? ' dr-orient-phone--side' : ''), 'aria-hidden': 'true' }, phone), el('span', { class: 'dr-orient-name' }, name), el('span', { class: 'dr-orient-sub' }, sub));
    const cards = [card('portrait', '📱', T.orientPortrait, T.orientPortraitSub), card('landscape', '📱', T.orientLandscape, T.orientLandscapeSub)];
    const paint = () => cards.forEach(c => { const on = c.dataset.pick === pick; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
    const remember = el('input', { type: 'checkbox', id: 'orient-remember', checked: true });
    const end = r => { layer.remove(); removeEventListener('keydown', onKey); done(r); };
    const go = el('button', { type: 'button', class: 'btn btn--yellow', id: 'orient-go', onClick: () => {
      // (the full screen is asked for in the tap itself: browsers grant it only to one)
      const side = pick === 'landscape' && upright() ? sideways() : null;
      const o = load(); keep({ ...o, asked: remember.checked, pick });
      end({ pick, sideways: side });
    } }, T.play);
    const onKey = e => { if (e.key === 'Escape') end(null); };
    addEventListener('keydown', onKey);
    const layer = windowOf('orient-ask', { text: T.orientTitle, close: T.tuneClose }, [
      el('p', {}, T.orientLead),
      el('div', { class: 'dr-orient-cards' }, ...cards),
      go,
      el('label', { class: 'dr-orient-check', for: 'orient-remember' }, remember, T.orientRemember),
    ], () => end(null));
    paint();
    go.focus?.();
  });
}

/** D: waits for the phone to be turned sideways; «Seguir vertical» goes on upright. */
export function turn({ T }) {
  return new Promise(done => {
    const mq = globalThis.matchMedia?.('(orientation: portrait)');
    const end = r => { mq?.removeEventListener?.('change', onTurn); layer.remove(); done(r); };
    const onTurn = () => { if (!upright()) end('landscape'); };
    const layer = el('div', { class: 'dr-turn', id: 'orient-turn', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'orient-turn-title' },
      el('div', { class: 'dr-turn-phone', 'aria-hidden': 'true' }, '📱'),
      el('h2', { id: 'orient-turn-title' }, T.turnTitle),
      el('p', {}, T.turnLead),
      el('p', { class: 'muted dr-turn-note' }, T.turnLock),
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'orient-stay', onClick: () => end('portrait') }, T.turnStay));
    document.body.append(layer);
    mq?.addEventListener?.('change', onTurn);
    onTurn();
  });
}

/** C: a pill over the countdown, for HINT_S s. */
export function hint({ T, parent }) {
  parent.querySelector('.dr-orient-pill')?.remove();
  const pill = el('div', { class: 'dr-orient-pill', role: 'status' }, T.orientHint);
  parent.append(pill);
  setTimeout(() => pill.remove(), HINT_S * 1000);
  return pill;
}
