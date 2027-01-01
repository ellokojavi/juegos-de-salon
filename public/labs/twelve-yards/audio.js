/**
 * Twelve Yards: the stadium's sound. The crowd is Derrape's recorded applause (public/drift/sounds/stand.mp3) over a murmur
 * made here; the whistle, the boot, the post, the net, the gloves and the crowd's «uuuh» are all synthesised (Web Audio).
 * It follows the site's sound switch and has its own AudioContext, made at the first touch.
 *
 *   stadium() → { wake(), hype(k), play(name, power), quiet() }   name: whistle boot post bar net save bounce cheer groan
 */
import { isMuted } from '../../assets/js/sound.js';
const APPLAUSE = new URL('../../drift/sounds/stand.mp3', import.meta.url).href;

export function stadium() {
  let c = null, out = null, noise = null, bed = null, claps = null, asked = false, want = 0;
  const now = () => c.currentTime;
  function wake() {
    if (isMuted()) return;
    try {
      if (!c) {
        c = new (window.AudioContext || window.webkitAudioContext)();
        out = c.createGain(); out.gain.value = 0.8;
        const press = c.createDynamicsCompressor(); out.connect(press).connect(c.destination);
        noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
        const d = noise.getChannelData(0); let low = 0;
        for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; low = low * 0.96 + w * 0.04; d[i] = low * 2.4 + w * 0.25; }
        // The murmur: voices far away are noise in the band of the voice, that swells slowly
        bed = c.createGain(); bed.gain.value = 0; bed.connect(out);
        for (const [f, q, g] of [[420, 0.9, 0.5], [900, 1.1, 0.3], [1900, 1.4, 0.08]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b).connect(a).connect(bed); s.start(0, Math.random() * 2); }
        claps = c.createGain(); claps.gain.value = 0; claps.connect(out);
      }
      if (c.state !== 'running') c.resume().catch(() => {});
      if (!asked) {
        asked = true;
        fetch(APPLAUSE).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(buf => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(claps); s.start(0, Math.random() * buf.duration); }).catch(() => { asked = false; });
      }
      hype(want);
    } catch (_) { c = null; }
  }
  /** How lifted the crowd is, 0 to 1. */
  function hype(k) {
    want = k; if (!c) return;
    const on = isMuted() ? 0 : 1;
    bed.gain.setTargetAtTime(on * (0.16 + 0.34 * k), now(), 0.25); claps.gain.setTargetAtTime(on * (0.05 + 0.75 * k * k), now(), k > 0.5 ? 0.12 : 0.6);
  }
  const env = (g, t, peak, attack, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(freq, to, dur, gain, { type = 'sine', delay = 0, attack = 0.003 } = {}) { const t = now() + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); env(g, t, gain, attack, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05); }
  function hiss(from, to, dur, gain, { q = 1, type = 'bandpass', delay = 0, attack = 0.004 } = {}) { const t = now() + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); env(g, t, gain, attack, dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  const SOUNDS = {
    // (a pea whistle: two notes that beat, and the pea that chops them)
    whistle() { const t = now(), g = c.createGain(), chop = c.createOscillator(), depth = c.createGain(); env(g, t, 0.16, 0.02, 0.55); chop.frequency.value = 38; depth.gain.value = 0.07; chop.connect(depth).connect(g.gain); for (const f of [2350, 2510]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.05); o.connect(g); o.start(t); o.stop(t + 0.56); } g.connect(out); chop.start(t); chop.stop(t + 0.56); },
    boot(k) { tone(150, 46, 0.16, 0.75 * k); hiss(2400, 300, 0.07, 0.9 * k, { type: 'lowpass' }); hiss(900, 3200, 0.35, 0.08 * k, { delay: 0.03, attack: 0.05 }); },
    post(k) { for (const [f, g, d] of [[410, 0.3, 0.9], [1108, 0.22, 0.7], [2190, 0.13, 0.45], [3560, 0.07, 0.25]]) tone(f, f * 0.995, d, g * k); hiss(3000, 900, 0.05, 0.7 * k); },
    net(k) { hiss(5200, 1400, 0.42, 0.34 * k, { q: 0.7, attack: 0.03 }); hiss(1800, 500, 0.25, 0.25 * k, { delay: 0.04 }); },
    save(k) { tone(210, 80, 0.12, 0.5 * k); hiss(1700, 500, 0.09, 1.1 * k); },
    catch(k) { tone(180, 70, 0.14, 0.55 * k); hiss(1200, 350, 0.12, 1.0 * k); },
    land() { tone(95, 40, 0.18, 0.45); hiss(700, 180, 0.2, 0.5, { type: 'lowpass' }); },
    bounce(k) { tone(160, 90, 0.08, 0.2 * k); },
    step() { hiss(500, 160, 0.06, 0.25, { type: 'lowpass' }); },
    cheer() { hiss(500, 1150, 2.4, 0.5, { q: 0.8, attack: 0.16 }); hiss(1100, 1900, 2.0, 0.22, { q: 1.2, attack: 0.2, delay: 0.05 }); },
    groan() { hiss(640, 300, 1.5, 0.75, { q: 2.2, attack: 0.1 }); hiss(1050, 560, 1.3, 0.3, { q: 3, attack: 0.12 }); },
  };
  return {
    wake, hype,
    play(name, power = 1) { if (!c || isMuted() || c.state !== 'running') return; try { SOUNDS[name]?.(Math.max(0.05, power)); } catch (_) { /* no sound, the game goes on */ } },
    quiet() { if (c) { bed.gain.setTargetAtTime(0, now(), 0.2); claps.gain.setTargetAtTime(0, now(), 0.2); } want = 0; },
  };
}
