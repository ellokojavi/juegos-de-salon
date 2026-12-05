/**
 * The launch splash (`look: 'launch'`, Derrape's first, the owner 2026-12-04/05): a game's arrival told
 * as a full-screen sequence instead of a window. The home page goes to black; the first line and «¿Estás
 * listo?» appear while the stars come in; the game's countdown (3, 2, 1, ¡A jugar!) lasts exactly as long
 * as the fall from the sky onto the game's own clip; then, over the clip, the game's icon, name and points
 * one by one, and Play / Not now. The page behind stays still and takes no tap (lockPage).
 *
 * Loading (the owner, 2026-12-05): the clip comes in two files, `clips[0]` (what the fall lands on) and
 * `clips[1]` (the rest of the loop). The first is fetched the moment the sequence starts: the ~10 s of
 * words and stars before the fall need nothing else. The second after the first arrived. They play 0, 1,
 * 0, 1…; until the second arrives the first loops alone. If the first has not arrived when the fall is due,
 * the sequence waits on the starry sky with a spinner and Not now; a load that fails says so.
 *
 * Seen (D-351): a sequence shown whole (its buttons on screen), or left by Play, ✕ or Not now while it was
 * running fine, counts as seen. Left while it waited for its clip or after a failed load, it comes back on
 * the next visit (counted in LAUNCH_KEY), at most RETRIES times and once a day (three visits in an hour on
 * a bad signal spend one), so a phone that can never load it is not held at every visit. A tab closed
 * mid-way never marks it. A wait past T.slow says the connection is slow.
 *
 * `?paused` (the panel's preview) and reduced motion: the last screen at once, over the clip's still.
 */
import { emojiAxle } from './emoji-axle.js';

export const LAUNCH_KEY = 'juegos-de-salon:splash-lanzamiento';
export const RETRIES = 3;
// The beats of the sequence, in ms
export const T = { hold: 2000, dark: 1800, line: 1300, ready: 1400, read: 2600, out: 450, beat: 850, point: 1800, wait: 400, slow: 15000 };

export const UI = {
  play: { es: 'Jugar', en: 'Play', pt: 'Jogar' },
  later: { es: 'Ahora no', en: 'Not now', pt: 'Agora não' },
  close: { es: 'Cerrar', en: 'Close', pt: 'Fechar' },
  loading: { es: 'Cargando el juego…', en: 'Loading the game…', pt: 'Carregando o jogo…' },
  slow: { es: 'Tu conexión está lenta. Puedes esperar o volver más tarde.', en: 'Your connection is slow. You can wait or come back later.', pt: 'Sua conexão está lenta. Você pode esperar ou voltar mais tarde.' },
  failed: { es: 'No se pudo cargar. Te lo mostramos en tu próxima visita.', en: 'It could not load. We will show it on your next visit.', pt: 'Não deu para carregar. Mostramos na sua próxima visita.' },
};
const pick = (v, lang) => (v && typeof v === 'object' ? v[lang] ?? v.es : v);

/** Today on this phone, YYYY-MM-DD in its own time zone. */
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** What LAUNCH_KEY holds for `id`: `{ n, day }` (n unfinished days, the last on `day`). */
const entry = v => (v && typeof v === 'object' ? { n: +v.n || 0, day: v.day || '' } : { n: +v || 0, day: '' });
/** A came-back count: on how many days this campaign was left unfinished on this phone. Pure apart from the store. */
export function retriesOf(id, store = globalThis.localStorage) {
  try { return entry(JSON.parse(store?.getItem(LAUNCH_KEY) || '{}')?.[id]).n; } catch (_) { return 0; }
}
/**
 * Counts one unfinished showing of `id`, once a day (`day`, today by default): a second one the same day
 * is not counted. True when it has come back on RETRIES days and now counts as seen.
 */
export function leftUnfinished(id, store = globalThis.localStorage, day = today()) {
  let v = {};
  try { v = JSON.parse(store?.getItem(LAUNCH_KEY) || '{}') || {}; } catch (_) { v = {}; }
  const e = entry(v[id]);
  if (e.day === day) return false;
  v[id] = { n: e.n + 1, day };
  try { store?.setItem(LAUNCH_KEY, JSON.stringify(v)); } catch (_) { return true; }
  return v[id].n >= RETRIES;
}

/** A point's text: `*words*` in bold, the rest as it is (never HTML). */
function rich(text) {
  const span = document.createElement('span');
  String(text).split('*').forEach((part, i) => { if (part) span.append(i % 2 ? Object.assign(document.createElement('b'), { textContent: part }) : part); });
  return span;
}
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/** A file, whole, as a blob URL: the sequence knows when it has arrived (a video's own preload says too little on a phone). */
const fetchClip = (url, signal) => fetch(url, { signal }).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob(); }).then(b => URL.createObjectURL(b));

/**
 * Shows campaign `c` (id `id`) as a launch sequence. `h` brings splash.js's own: `root` (the site's root
 * URL), `lock` (lockPage), `track` (the panel's counts), `seen` and `via` (mark it seen, and Play's
 * conversion), `firstReach`, `whenVisible`, `pageState`, `dwellBand`, `paused`. Resolves when it closes.
 */
export function showLaunch(id, c, { lang = 'es', record = true, onClose, h }) {
  const url = p => new URL(pick(p, lang), h.root).href;
  const still = h.paused || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const unlock = h.lock();
  const ctl = new AbortController();

  // The layer: black, the strip that falls (the words, the night sky, the clip), the countdown, the sky over the race
  const layer = el('div', 'launch');
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-label', pick(c.title, lang));
  layer.lang = lang;
  if (c.sky) layer.style.setProperty('--launch-sky', c.sky);
  const black = el('div', 'launch-black');
  const strip = el('div', 'launch-strip');
  const intro = el('div', 'launch-intro');
  const l1 = el('p', 'launch-line', pick(c.intro, lang));
  const l2 = el('p', 'launch-ready', pick(c.ready, lang));
  intro.append(l1, l2);
  const starsky = el('div', 'launch-starsky');
  const canvas = el('canvas', 'launch-stars');
  starsky.append(canvas);
  const clipBox = el('div', 'launch-clip');
  const poster = url(c.poster);
  const videos = [0, 1].map(() => {
    const v = el('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', poster });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    return v;
  });
  videos[1].hidden = true;
  clipBox.append(...videos);
  strip.append(intro, starsky, clipBox);
  const count = el('div', 'launch-count');
  const num = el('span', 'cuenta-num');
  num.hidden = true;
  count.append(num);
  const sky = el('div', 'launch-sky');
  const hero = el('div', 'intro-hero');
  const icon = el('span', 'icon launch-icon', c.emoji || '');
  icon.setAttribute('aria-hidden', 'true');
  hero.append(icon);
  const title = el('h2', 'display display--xl rainbow launch-title', pick(c.title, lang));
  const list = el('ul', 'launch-points');
  const points = (c.points || []).map(p => { const li = el('li'); li.append(el('span', null, p.emoji), rich(pick(p.text, lang))); list.append(li); return li; });
  sky.append(hero, title, list);
  const wait = el('div', 'launch-wait');
  wait.setAttribute('role', 'status');
  const waitText = el('p', 'waiting waiting--screen', pick(UI.loading, lang));
  wait.append(waitText);
  const bottom = el('div', 'launch-bottom');
  const play = el('a', 'btn btn--yellow launch-play', `▶ ${pick(UI.play, lang)}`);
  play.href = url(c.href);
  const later = el('button', 'splash-luego', pick(UI.later, lang));
  later.type = 'button';
  bottom.append(play, later);
  const x = el('button', 'splash-x launch-x', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', pick(UI.close, lang));
  layer.append(black, strip, count, sky, wait, bottom, x);
  document.body.append(layer);
  layer.tabIndex = -1;
  layer.focus({ preventScroll: true });

  // The counts (D-461), as the window's
  h.whenVisible(() => h.track(h.firstReach(id) ? ['shown', 'reach'] : ['shown'], h.pageState()));
  const opened = Date.now();
  let answered = false;
  const answer = ev => { if (answered) return; answered = true; h.track([ev, h.dwellBand(Date.now() - opened)]); };

  // The stars: twinkling, denser higher up, a shooting star now and then
  const stars = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.pow(Math.random(), 1.4), r: Math.random() < 0.08 ? 1.6 : 0.6 + Math.random() * 0.8, p: Math.random() * 6.28, s: 0.6 + Math.random() * 2 }));
  const cx = canvas.getContext('2d');
  let shoot = null;
  const draw = t => {
    if (!layer.isConnected || !cx) return;
    const w = canvas.clientWidth, hh = canvas.clientHeight, d = Math.min(2, globalThis.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(hh * d); }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, hh); cx.fillStyle = '#fff';
    for (const s of stars) { cx.globalAlpha = Math.max(0, (0.45 + 0.55 * Math.sin(t / 1000 * s.s + s.p)) * (1 - Math.max(0, s.y - 0.85) / 0.15)); cx.beginPath(); cx.arc(s.x * w, s.y * hh, s.r, 0, 6.29); cx.fill(); }
    if (!shoot && Math.random() < 0.012) shoot = { x: Math.random() * w, y: Math.random() * hh * 0.6, t };
    if (shoot) {
      const k = (t - shoot.t) / 700;
      if (k > 1) shoot = null;
      else { cx.globalAlpha = 1 - k; cx.strokeStyle = '#fff'; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(shoot.x + k * 160, shoot.y + k * 70); cx.lineTo(shoot.x + k * 160 - 60, shoot.y + k * 70 - 26); cx.stroke(); }
    }
    cx.globalAlpha = 1;
    if (!still) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  // The clips: the first now, the second once the first is in; they take turns, the first alone until the second is in
  const ready = [null, null];
  let failed = false;
  const first = fetchClip(url(c.clips[0]), ctl.signal).then(u => { ready[0] = u; videos[0].src = u; return u; });
  first.then(() => fetchClip(url(c.clips[1]), ctl.signal)).then(u => { ready[1] = u; videos[1].src = u; }).catch(() => { /* the first loops alone */ });
  first.catch(() => { failed = true; });
  let turn = 0;
  const playTurn = k => { turn = k; videos.forEach((v, i) => { v.hidden = i !== k; }); const v = videos[k]; v.currentTime = 0; v.play().catch(() => {}); };
  videos.forEach((v, i) => v.addEventListener('ended', () => { if (layer.isConnected) playTurn(i === 0 && ready[1] ? 1 : 0); }));

  // How it ends
  let done = false, stalled = false, whole = false;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  return new Promise(res => {
    const close = how => {
      if (done) return;
      done = true;
      answer(how === 'play' ? 'play' : 'close');
      if (record) {
        const unfinished = !whole && (stalled || failed);
        if (how === 'play') { h.seen(); h.via(); }
        else if (!unfinished || leftUnfinished(id)) h.seen();
      }
      ctl.abort();
      document.removeEventListener('keydown', onKey);
      layer.classList.add('sale');
      setTimeout(() => { layer.remove(); ready.forEach(u => u && URL.revokeObjectURL(u)); unlock(); }, 300);
      onClose?.();
      res();
    };
    const onKey = e => { if (e.key === 'Escape') close('close'); };
    document.addEventListener('keydown', onKey);
    x.addEventListener('click', () => close('close'));
    later.addEventListener('click', () => close('close'));
    play.addEventListener('click', () => close('play'));
    // The spinner's Not now, while it waits
    const waitLater = el('button', 'splash-luego', pick(UI.later, lang));
    waitLater.type = 'button';
    waitLater.addEventListener('click', () => close('close'));
    wait.append(waitLater);

    const on = (n, k = true) => n.classList.toggle('on', k);
    const land = () => {
      on(sky, true); on(icon); on(title);
      setTimeout(() => emojiAxle(icon, 'launch-spin'), 700);
    };
    const finish = () => { list.classList.add('all-in'); on(bottom); whole = true; if (record) h.seen(); };

    // Reduced motion, or the panel's preview: the last screen at once, over the clip's still
    if (still) {
      layer.classList.add('still', 'dark');
      clipBox.style.backgroundImage = `url("${url(c.still || c.poster)}")`;
      strip.classList.add('landed');
      land();
      points.forEach(li => li.classList.add('on', 'settled'));
      finish();
      return;
    }

    (async () => {
      await pause(T.hold);
      layer.classList.add('dark');                          // the page goes to black
      await pause(T.dark);
      if (done) return;
      layer.classList.add('stars-in');                      // the stars come in, slowly, behind the words
      on(l1);
      await pause(T.line + T.ready);
      on(l2);                                               // ¿Estás listo?
      await pause(T.read);
      on(l1, false); on(l2, false);
      await pause(T.out);
      if (done) return;
      // The fall needs the first clip: wait for it on the starry sky, with a spinner and Not now
      if (!ready[0]) {
        const late = setTimeout(() => { stalled = true; on(wait); }, T.wait);
        const slow = setTimeout(() => { waitText.textContent = pick(UI.slow, lang); }, T.wait + T.slow);
        try { await first; } catch (_) { /* failed */ }
        clearTimeout(late); clearTimeout(slow);
        if (done) return;
        if (failed) { waitText.textContent = pick(UI.failed, lang); waitText.classList.remove('waiting--screen'); waitLater.textContent = pick(UI.close, lang); stalled = true; on(wait); return; }
        on(wait, false);
        stalled = false;
      }
      // 3, 2, 1, ¡A jugar! last exactly as long as the fall
      num.hidden = false;
      strip.style.setProperty('--fall', `${T.beat * 4}ms`);
      strip.classList.add('landed');
      playTurn(0);
      for (const t of ['3', '2', '1', pick(c.go, lang)]) {
        num.textContent = t;
        num.classList.toggle('word', t.length > 1);
        num.classList.remove('late'); void num.offsetWidth; num.classList.add('late');
        await pause(T.beat);
      }
      on(count, false); count.classList.add('off');
      if (done) return;
      land();
      await pause(1300);
      for (const li of points) {
        if (done) return;
        li.classList.add('on');
        setTimeout(() => li.classList.add('settled'), 900);
        await pause(T.point);
      }
      if (!done) finish();
    })();
  });
}
