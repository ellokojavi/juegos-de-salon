/**
 * Drift: the race's own sound (the redesign A5), all synthesised with Web Audio: no file to load.
 *
 *   engine   two detuned oscillators (a saw and a square an octave down) through a low-pass filter:
 *            their pitch follows the revs, which climb through each gear and drop at the change
 *            (`revs`, GEARS); the throttle opens the filter and lifts the level; in the lab
 *            (`drift-boxer`, `boxer()`), a recorded turbo boxer instead (boxer.js)
 *   skid     noise through a band-pass, as loud as the tyres slide (`car.slip`), louder in a drift
 *   kerb     noise through a low-pass, while a wheel is on the kerb or the car slides along the barrier
 *   crowd    noise through a band-pass, swelling as the car passes a grandstand or a crowd of fans; in the
 *            lab (`drift-crowd`, `recorded()`), recorded applause and shouts instead (crowd-mix.js)
 *   events   the turbo (a rising whoosh), a drift level reached (a blip, higher each level), a
 *            landing (a thump), a crash (a crunch), a ford (a splash)
 *
 * Since the rally turn (2026-12-01): on a dirt road (`dirt`) the wheels are heard on the loose earth,
 * louder with speed, and a slide is a lower hiss; on the last stretch (`final`) the crowds are louder
 * (its cowbells went on 2026-12-06); `ooh()` is a crowd's groan when the car hits the barrier in front of it.
 *
 * It follows the site's sound switch (sound.js `isMuted`, read every frame) and is silent while the run
 * is paused or off screen. It has its own AudioContext, made at the first touch (a phone only lets one
 * start from a gesture), so nothing here changes the site's other sounds.
 *
 *   revs(speed, top) → { gear, rev }            pure: the gear (0…) and how far up it (0…1)
 *   raceAudio()      → { wake(), recorded(on, handfuls), boxer(on), update(g, crowds, { dirt, final, stands, groups }), event(e), ooh(), quiet(), stop(), state }
 */
import { isMuted } from '../assets/js/sound.js';
import { TUNING } from './engine.js';
import { nearestStand, nearestGroup, heard, groupSize, HALF, GROUP_LEVEL, GROUP_CLIPS, HANDFUL_CLIPS } from './crowd-mix.js';
import { decode, boxerEngine } from './boxer.js';

/** The recordings (crowd-mix.js), in the order of the groups' clips: a grandstand's applause, the groups', and the handfuls' (lab, `drift-handfuls`). */
const names = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);
const soundsOf = handfuls => ['stand', ...names('group', GROUP_CLIPS), ...(handfuls ? names('handful', HANDFUL_CLIPS) : [])].map(n => new URL(`sounds/${n}.mp3`, import.meta.url).href);
const BOXER_FILE = new URL('sounds/boxer.adpcm', import.meta.url).href;
/** The level of a grandstand's applause at its loudest, under `out`. */
const STAND_GAIN = 0.55;

/** The gears: where each tops out, as a share of the top speed (the last runs to the top and past it on the turbo). */
export const GEARS = [0.16, 0.3, 0.46, 0.63, 0.81, 1.3];
/** The engine's pitch (Hz) at the bottom and the top of a gear's revs. */
export const IDLE_HZ = 55, TOP_HZ = 150;
/** How near (m) a crowd is heard, and its loudest. */
const CROWD_NEAR = 70;

/** How long the crowds take to swell in when the sound starts, s. */
export const CROWD_FADE = 1.2;
/** The crowds' share of their level `t` s after the sound started: 0 → 1 over CROWD_FADE, a smooth step. */
export const crowdSwell = t => { const k = Math.min(1, Math.max(0, t / CROWD_FADE)); return k * k * (3 - 2 * k); };

/** The gear and how far up its revs the car is, at `speed` m/s against a top speed `top`. */
export function revs(speed, top) {
  const u = Math.max(0, speed) / Math.max(1, top);
  let gear = GEARS.findIndex(g => u < g);
  if (gear < 0) gear = GEARS.length - 1;
  const lo = gear ? GEARS[gear - 1] : 0, hi = GEARS[gear];
  // A gear above the first starts a third of the way up its revs (the change drops them, not to idle)
  const rev = Math.min(1, (u - lo) / (hi - lo));
  return { gear, rev: gear ? 0.35 + 0.65 * rev : rev };
}

/** The engine's pitch (Hz) for revs 0…1. */
export const pitchOf = rev => IDLE_HZ + (TOP_HZ - IDLE_HZ) * rev;

export function raceAudio() {
  let c = null, out = null, nodes = null, noiseBuf = null;
  const state = { running: false, hz: 0, gear: 0, skid: 0, kerb: 0, crowd: 0, clip: -1, oohs: 0, boxer: false };
  // The recorded crowds: asked for (`recorded(true)`), their chains once decoded ([stand, group-1…]), where the car was
  let wantRecorded = false, wantHandfuls = false, rec = null, loading = null, lastAt = null, heardFrom = null, lastUpdate = 0;
  // The boxer engine: asked for (`boxer(true)`), and playing once its file is in; until then, the oscillators
  let wantBoxer = false, motor = null, motorLoading = false;

  const loop = (filter, freq, q) => {
    const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(out); src.start();
    return { f, g };
  };

  /** Made, or woken, at a touch: a phone starts audio only from a gesture. */
  function wake() {
    if (isMuted()) return;
    try {
      if (!c) {
        c = new (window.AudioContext || window.webkitAudioContext)();
        out = c.createGain(); out.gain.value = 0.5; out.connect(c.destination);
        noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // The engine
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 4;
        const eg = c.createGain(); eg.gain.value = 0;
        const saw = c.createOscillator(); saw.type = 'sawtooth';
        const sq = c.createOscillator(); sq.type = 'square';
        const sqg = c.createGain(); sqg.gain.value = 0.5;
        saw.connect(lp); sq.connect(sqg).connect(lp); lp.connect(eg).connect(out);
        saw.start(); sq.start();
        nodes = { saw, sq, lp, eg, skid: loop('bandpass', 1500, 2.5), kerb: loop('lowpass', 500, 0.7), crowd: loop('bandpass', 900, 0.8) };
      }
      if (c.state !== 'running') c.resume().catch(() => {});
      if (wantRecorded) loadRecorded();
      if (wantBoxer) loadBoxer();
    } catch (_) { c = null; }
  }

  /** The recorded crowds on (the lab's `drift-crowd` and the 🔧 panel) or off (the filtered noise). Loaded once, at the first wake;
   * `handfuls`: the small groups' own recordings too. */
  function recorded(on, handfuls = false) { wantRecorded = !!on; wantHandfuls = !!handfuls; if (on && c) loadRecorded(); }
  function loadRecorded() {
    if (loading || !c) return;
    const ctx = c;
    loading = Promise.all(soundsOf(wantHandfuls).map(u => fetch(u).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)))))
      .then(bufs => {
        if (c !== ctx) return;
        rec = bufs.map(buf => {
          const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
          const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 800;
          const g = c.createGain(); g.gain.value = 0;
          const pan = c.createStereoPanner ? c.createStereoPanner() : null;
          src.connect(lp).connect(g); (pan ? (g.connect(pan), pan) : g).connect(out);
          src.start(0, Math.random() * buf.duration);
          return { src, lp, g, pan };
        });
      })
      .catch(() => { loading = null; });
  }
  /** The boxer engine on (the lab's `drift-boxer`) or off (the oscillators). Loaded once, at the first wake; a load that fails is tried again at the next. */
  function boxer(on) { wantBoxer = !!on; if (on && c) loadBoxer(); }
  function loadBoxer() {
    if (motor || motorLoading || !c) return;
    const ctx = c;
    motorLoading = true;
    fetch(BOXER_FILE).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); })
      .then(b => { if (c === ctx) motor = boxerEngine(c, out, decode(new Uint8Array(b)), GEARS); })
      .catch(() => {})
      .finally(() => { motorLoading = false; });
  }
  /** Steers one recorded crowd's chain: its level, Doppler, muffling and side. */
  function steerRec(ch, near, car, level) {
    const s = near ? heard(near, car, level.half) : { gain: 0, rate: 1, cutoff: 700, pan: 0 };
    set(ch.src.playbackRate, s.rate, 0.05);
    set(ch.g.gain, level.gain * s.gain, 0.05);
    set(ch.lp.frequency, s.cutoff, 0.05);
    if (ch.pan) set(ch.pan.pan, s.pan, 0.05);
    return s.gain;
  }

  const set = (param, v, tc = 0.06) => param.setTargetAtTime(v, c.currentTime, tc);

  /** Every frame of a live run: the engine, the tyres and the crowds follow the car. */
  function update(g, crowds = [], { dirt = false, final = false, stands = [], groups = [] } = {}) {
    if (!c || !nodes) return;
    if (isMuted()) { quiet(); return; }
    if (c.state !== 'running') c.resume().catch(() => {});
    const car = g.car, top = TUNING.top;
    const { gear, rev } = revs(car.speed, top);
    const hz = pitchOf(rev), thr = car.throttle || 0;
    set(nodes.saw.frequency, hz, 0.03); set(nodes.sq.frequency, hz / 2, 0.03);
    set(nodes.lp.frequency, 350 + 1400 * (0.3 + 0.7 * thr) * (0.4 + 0.6 * rev));
    const useBoxer = wantBoxer && !!motor;
    set(nodes.eg.gain, useBoxer ? 0 : g.mode === 'ready' ? 0.06 : 0.07 + 0.1 * thr + 0.05 * rev);
    if (useBoxer) motor.update(car.speed, thr, top); else motor?.quiet();
    // The tyres: a slide on the road, louder drifting; the kerb and the barrier under them
    const slip = Math.min(1, Math.max(0, (car.slip || 0) - 2.5) / 8);
    const skid = car.air ? 0 : Math.max(slip, car.drifting ? 0.7 : 0);
    set(nodes.skid.g.gain, 0.16 * skid);
    set(nodes.skid.f.frequency, (dirt ? 700 : 1200) + 600 * Math.min(1, car.speed / 40));
    // (on a dirt road the loose earth is under the wheels all the way: quieter than the kerb, never silent)
    const edge = !car.air && (car.surface === 'kerb' || car.scraping) ? Math.min(1, car.speed / 30) : 0;
    const loose = Math.max(edge, dirt && !car.air ? 0.3 * Math.min(1, car.speed / 40) : 0);
    set(nodes.kerb.g.gain, 0.22 * loose);
    // The crowds swell in over CROWD_FADE s when the sound starts (the countdown, a resume): quick, never a
    // jump (the owner, 2026-12-06: «un fade in rápido, pero que no sea brusco»); a smooth step, not a line
    const now = c.currentTime;
    if (heardFrom === null || now - lastUpdate > 0.5) heardFrom = now;
    lastUpdate = now;
    const swell = crowdSwell(now - heardFrom);
    // The crowds: the nearest, louder the faster the car goes by
    let near = Infinity;
    for (const p of crowds) { const d = Math.hypot(p.x - car.x, p.y - car.y); if (d < near) near = d; }
    let crowd = near < CROWD_NEAR ? (1 - near / CROWD_NEAR) * Math.min(1, 0.4 + car.speed / 40) : 0;
    // The recorded crowds in place of the noise: the nearest stand, and for each group recording the nearest group singing it
    const useRec = wantRecorded && rec;
    set(nodes.crowd.g.gain, useRec ? 0 : 0.12 * crowd * swell * (final ? 1.3 : 1), 0.25);
    if (rec) {
      const t = c.currentTime, dt = lastAt ? t - lastAt.t : 0;
      const v = dt > 0.005 && dt < 0.5 ? { vx: (car.x - lastAt.x) / dt, vy: (car.y - lastAt.y) / dt } : { vx: 0, vy: 0 };
      lastAt = { t, x: car.x, y: car.y };
      const me = { x: car.x, y: car.y, h: car.h, ...v };
      const off = { gain: 0, half: 1 };
      const sg = steerRec(rec[0], useRec ? nearestStand(stands, car.x, car.y) : null, me, useRec ? { gain: STAND_GAIN * swell * (final ? 1.3 : 1), half: HALF.stand } : off);
      let gg = 0;
      state.clip = -1;   // the groups' recording heard the loudest, for the tests
      for (let k = 1; k < rec.length; k++) {
        const ng = useRec ? nearestGroup(groups, k - 1, car.x, car.y) : null;
        const v = steerRec(rec[k], ng, me, ng ? { gain: GROUP_LEVEL * groupSize(ng.n) * swell, half: HALF.group } : off);
        if (v > gg) { gg = v; state.clip = k - 1; }
      }
      if (useRec) crowd = Math.max(sg, gg);
    }
    // (no cowbells on the last stretch: their two notes read as a «tik tok» clicking, the owner, 2026-12-06)
    Object.assign(state, { running: c.state === 'running', hz, gear, skid, kerb: loose, crowd, boxer: useBoxer });
  }

  /** A sound of its own for a moment, on top. */
  function blip(freq, to, dur, gain, type = 'triangle') {
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function whoosh(from, to, dur, gain) {
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur + 0.05);
  }

  /** What the engine said (engine.js events). */
  function event(e) {
    if (!c || !nodes || isMuted()) return;
    if (e.type === 'turbo') { whoosh(400, 3000, 0.6, 0.35); blip(220, 660, 0.5, 0.12, 'sawtooth'); }
    else if (e.type === 'charge') blip(440 * 2 ** ((e.level - 1) * 4 / 12), 880 * 2 ** ((e.level - 1) * 4 / 12), 0.12, 0.1);
    else if (e.type === 'land' && e.t > 0.2) { blip(120, 40, 0.25, 0.4, 'sine'); whoosh(300, 120, 0.25, 0.25); }
    else if (e.type === 'crash') { whoosh(2000, 200, 0.35, 0.4); blip(90, 30, 0.3, 0.3, 'square'); }
    else if (e.type === 'scrape') whoosh(2600, 900, 0.18, 0.2);
    else if (e.type === 'splash') { whoosh(2400, 500, 0.45, 0.4); whoosh(700, 250, 0.3, 0.25); }
  }

  /** A crowd's groan: the car hit the barrier in front of it. Two voices falling, and a breath of noise. */
  function ooh() {
    if (!c || !nodes || isMuted()) return;
    blip(330, 190, 0.55, 0.09, 'sawtooth'); blip(415, 240, 0.5, 0.07, 'triangle'); whoosh(900, 400, 0.5, 0.12);
    state.oohs++;
  }

  /** Silent (paused, off screen, muted): every level to 0, the context asleep. */
  function quiet() {
    if (!c || !nodes) return;
    for (const g of [nodes.eg.gain, nodes.skid.g.gain, nodes.kerb.g.gain, nodes.crowd.g.gain, ...(rec || []).map(r => r.g.gain)]) g.setTargetAtTime(0, c.currentTime, 0.03);
    motor?.quiet();
    lastAt = null; heardFrom = null;
    state.running = false;
  }

  /** Done with: everything stopped and the context closed. */
  function stop() {
    if (!c) return;
    quiet();
    const old = c; c = null; nodes = null; rec = null; loading = null; motor = null;
    setTimeout(() => old.close().catch(() => {}), 200);
  }

  return { wake, recorded, boxer, update, event, ooh, quiet, stop, state };
}
