/**
 * Once pasos: the stadium's sound. Recordings (sounds/, all CC0: tools/generators/twelve-yards-sounds.sh says whose), in stereo and in a room as big as the stadium (its echo is made here), with what no
 * recording had: the weight under the boot and the ring of the post.
 *
 * The crowd is half of the game: it murmurs, goes quiet as the kick is about to be taken (`hush`), and then each side for its own, a goal's roar or a groan. What happens on the pitch is heard over it, always: as the
 * boot, the gloves or the post meet the ball, the crowd steps back for a moment (`duck`).
 *
 *   stadium() → { wake(), hype(k), hush(k), crowd(kind, k), play(name, power, side), quiet() }
 *     kind   goal groan far            name  whistle boot post net save catch land bounce step heart tick
 *
 * It follows the site's sound switch and has its own AudioContext, made at the first touch. The recordings arrive meanwhile; what is asked for before is made here, plainer.
 */
import { isMuted } from '../../assets/js/sound.js';
const FOLDER = new URL('sounds/', import.meta.url).href;
export const RECORDINGS = ['murmur', 'goal', 'great', 'groan-1', 'groan-2', 'boot-1', 'boot-2', 'boot-3', 'whistle', 'net-1', 'net-2', 'post', 'gloves', 'heart'];
/** How loud each thing is, 1 the loudest: the pitch over the crowd. */
export const LEVELS = Object.freeze({ murmur: 0.24, goal: 1.35, groan: 0.85, far: 0.4, boot: 1.25, gloves: 1.3, post: 1.15, net: 0.7, whistle: 0.42, heart: 0.9 });

export function stadium() {
  let c = null, out = null, pitch = null, people = null, echo = null, noise = null, murmur = null, asked = false, want = 0.12, hushed = 0;
  const R = {}, now = () => c.currentTime, any = list => list[Math.floor(Math.random() * list.length)];
  /** A room: noise that dies in two seconds, each ear its own, the first echoes off the stands a tenth of a second late. */
  function room() { const n = Math.floor(c.sampleRate * 2.1), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, e = t < 0.055 ? 0 : Math.exp(-t * 3.1); low += ((Math.random() * 2 - 1) - low) * 0.32; d[i] = low * e; } for (const [t, g] of [[0.083 + ch * 0.011, 0.7], [0.148 - ch * 0.013, 0.5], [0.24 + ch * 0.02, 0.3]]) d[Math.floor(t * c.sampleRate)] += g; } return b; }
  function wake() {
    if (isMuted()) return;
    try {
      if (!c) {
        c = new (window.AudioContext || window.webkitAudioContext)();
        const press = c.createDynamicsCompressor(); press.threshold.value = -10; press.ratio.value = 5; press.attack.value = 0.002; press.release.value = 0.18;
        out = c.createGain(); out.gain.value = 0.95; out.connect(press).connect(c.destination);
        pitch = c.createGain(); pitch.connect(out); people = c.createGain(); people.connect(out);
        echo = c.createConvolver(); echo.normalize = true; echo.buffer = room(); const back = c.createGain(); back.gain.value = 0.55; echo.connect(back).connect(out);
        noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        murmur = c.createGain(); murmur.gain.value = 0; murmur.connect(people);
      }
      if (c.state !== 'running') c.resume().catch(() => {});
      if (!asked) { asked = true; for (const name of RECORDINGS) fetch(`${FOLDER}${name}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => { R[name] = b; if (name === 'murmur') { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(murmur); s.start(0, Math.random() * b.duration); hype(want); } }).catch(() => {}); }
      hype(want);
    } catch (_) { c = null; }
  }
  const level = () => (isMuted() ? 0 : LEVELS.murmur * (0.55 + 1.5 * want) * (1 - 0.72 * hushed));
  /** How lifted the crowd is, 0 to 1; and how much it holds its breath. */
  function hype(k) { want = k; if (c) murmur.gain.setTargetAtTime(level(), now(), 0.3); }
  function hush(k) { hushed = k; if (c) murmur.gain.setTargetAtTime(level(), now(), k ? 0.45 : 0.08); }
  /** The crowd steps back for what matters. */
  function duck(depth = 0.45, back = 0.5) { const g = people.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(1 - depth, t, 0.006); g.setTargetAtTime(1, t + 0.1, back / 3); }
  /** A recording, at `gain`, from a side (-1 to 1), a little higher or lower each time, with `far` of it in the room. */
  function rec(name, gain, { side = 0, far = 0.3, rate = 1, to = pitch, delay = 0 } = {}) {
    const b = R[name]; if (!b) return false;
    const s = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g); if (pan) { pan.pan.value = Math.max(-1, Math.min(1, side * 0.75)); g.connect(pan); } const last = pan || g; last.connect(to); if (far) { const f = c.createGain(); f.gain.value = far; last.connect(f).connect(echo); }
    s.start(now() + delay); return true;
  }
  const env = (g, t, peak, attack, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(freq, to, dur, gain, { type = 'sine', attack = 0.002, far = 0 } = {}) { const t = now(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); env(g, t, gain, attack, dur); o.connect(g).connect(pitch); if (far) { const f = c.createGain(); f.gain.value = far; g.connect(f).connect(echo); } o.start(t); o.stop(t + dur + 0.05); }
  function hiss(from, to, dur, gain, { q = 1, type = 'bandpass', attack = 0.003, far = 0 } = {}) { const t = now(), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); env(g, t, gain, attack, dur); s.connect(f).connect(g).connect(pitch); if (far) { const e = c.createGain(); e.gain.value = far; g.connect(e).connect(echo); } s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  const near = () => 0.95 + Math.random() * 0.1, L = LEVELS;
  const SOUNDS = {
    whistle() { rec('whistle', L.whistle, { far: 0.6, side: 0.4 }) || tone(2350, 2400, 0.5, 0.2); },
    // The skin of the ball, and under it the weight of the leg
    boot(k) { duck(0.6, 0.7); rec(any(['boot-1', 'boot-2', 'boot-3']), L.boot * k, { far: 0.45, rate: near() }); tone(118, 42, 0.17, 0.95 * k, { far: 0.2 }); hiss(3800, 500, 0.045, 0.5 * k, { type: 'lowpass' }); },
    save(k, side) { duck(0.55, 0.6); rec('gloves', L.gloves * k, { side, far: 0.5, rate: near() * 0.92 }); tone(150, 62, 0.12, 0.7 * k); hiss(2200, 500, 0.07, 0.5 * k); },
    catch(k, side) { duck(0.55, 0.6); rec('gloves', L.gloves * k, { side, far: 0.4, rate: near() }); tone(125, 58, 0.14, 0.8 * k); },
    post(k, side) { duck(0.7, 0.9); rec('post', L.post * k, { side, far: 0.9, rate: near() }); for (const [f, g, d] of [[392, 0.34, 1.5], [1046, 0.2, 1.1], [1870, 0.1, 0.7]]) tone(f * near(), f * 0.995, d, g * k, { far: 0.6 }); },
    net(k, side) { rec(any(['net-1', 'net-2']), L.net * k, { side, far: 0.3, rate: near() }) || hiss(5200, 1400, 0.4, 0.3 * k); },
    land() { tone(84, 36, 0.2, 0.7); hiss(620, 150, 0.22, 0.5, { type: 'lowpass' }); },
    bounce(k) { tone(150, 85, 0.08, 0.3 * k); },
    step(k) { hiss(460, 150, 0.06, 0.34 * k, { type: 'lowpass' }); },
    heart(k) { rec('heart', L.heart * k, { far: 0 }) || tone(58, 44, 0.16, 0.5 * k); },
    tick() { tone(1500, 1200, 0.03, 0.12); },
  };
  return {
    wake, hype, hush,
    /** The stand answers: 'goal' its own scored or the other one failed, 'groan' the other way round, 'far' the few who came with the rival. */
    crowd(kind, k = 1) {
      if (!c || isMuted() || c.state !== 'running') return; hushed = 0; hype(kind === 'goal' ? 0.9 : 0.25);
      if (kind === 'goal') { rec('goal', LEVELS.goal * k, { to: people, far: 0.25, delay: 0.05 }); if (k >= 1) rec('great', LEVELS.goal * 0.75, { to: people, far: 0.25, delay: 0.35 }); }
      else if (kind === 'far') rec('great', LEVELS.far * k, { to: people, side: -0.9, far: 0.8, rate: 1.03, delay: 0.1 });
      else { rec('groan-1', LEVELS.groan * k, { to: people, side: -0.45, far: 0.8, rate: 0.86 }); rec('groan-2', LEVELS.groan * k * 0.8, { to: people, side: 0.5, far: 0.8, rate: 0.9, delay: 0.06 }); }
    },
    play(name, power = 1, side = 0) { if (!c || isMuted() || c.state !== 'running') return; try { SOUNDS[name]?.(Math.max(0.05, Math.min(1.3, power)), side); } catch (_) { /* no sound, the game goes on */ } },
    quiet() { if (c) murmur.gain.setTargetAtTime(0, now(), 0.2); },
  };
}
