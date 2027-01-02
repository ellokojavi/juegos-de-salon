/**
 * Drift's boxer engine (lab: #seccion-drift-boxer, the flag `drift-boxer`), in place of audio.js's two
 * oscillators: a simulated turbo boxer recorded at eight rev levels, at full throttle and at none, all
 * playing at once in step with each other and blended by the revs (the owner, 2026-12-24, out of three
 * engines). When the throttle closes, a turbo flutter; braking adds a few soft exhaust pops.
 *
 * One file, `sounds/boxer.adpcm` (tools/generators/drift-boxer/record.cpp makes it and prints BOXER, from
 * Firing Order, MIT: sounds/LICENSE-firing-order.txt). It is 4-bit IMA ADPCM and not MP3 because MP3 adds
 * silence each browser cuts its own way, and loops out of step cancel each other when blended.
 *
 *   decode(bytes)              → Int16Array             pure
 *   shift(u, gear)             → { gear, rev }          pure: audio.js's gears, held a little on the way down
 *   blend(rpms, rpm)           → [index, share]         pure: loop `index` at 1 − share, the next at share
 *   boxerEngine(c, out, pcm, gears) → { update(speed, throttle, top), quiet() }
 */
export const BOXER = {
  idle: 780, redline: 6900, rate: 24000,
  loops: [
    { on: 1, rpm: 842.352, at: 256, n: 27352, rms: 0.084 },
    { on: 1, rpm: 1132.521, at: 27864, n: 27973, rms: 0.111 },
    { on: 1, rpm: 1523.004, at: 56093, n: 28365, rms: 0.137 },
    { on: 1, rpm: 2048.364, at: 84714, n: 28120, rms: 0.131 },
    { on: 1, rpm: 2753.346, at: 113090, n: 29288, rms: 0.116 },
    { on: 1, rpm: 3701.799, at: 142634, n: 28786, rms: 0.104 },
    { on: 1, rpm: 4974.093, at: 171676, n: 28950, rms: 0.152 },
    { on: 1, rpm: 6697.674, at: 200882, n: 28810, rms: 0.17 },
    { on: 0, rpm: 842.352, at: 229948, n: 27352, rms: 0.06 },
    { on: 0, rpm: 1132.521, at: 257556, n: 27973, rms: 0.054 },
    { on: 0, rpm: 1523.004, at: 285785, n: 28365, rms: 0.052 },
    { on: 0, rpm: 2048.364, at: 314406, n: 28120, rms: 0.085 },
    { on: 0, rpm: 2753.346, at: 342782, n: 29288, rms: 0.065 },
    { on: 0, rpm: 3701.799, at: 372326, n: 28786, rms: 0.089 },
    { on: 0, rpm: 4974.093, at: 401368, n: 28950, rms: 0.086 },
    { on: 0, rpm: 6697.674, at: 430574, n: 28810, rms: 0.091 },
  ],
  shots: [
    { kind: 'valve', at: 459384, n: 21569, peak: 0.066 },
    { kind: 'pop', at: 480953, n: 11969, peak: 0.963 },
    { kind: 'pop', at: 492922, n: 11969, peak: 0.96 },
    { kind: 'pop', at: 504891, n: 11969, peak: 1.035 },
  ],
};
/** Its level under audio.js's output: as loud (LUFS) as the oscillators over a run of Paso del Bosque. */
const LEVEL = 0.88;
/** s without throttle at a change up; s between two flutters. */
const CUT = 0.11, FLUTTER_EVERY = 0.7;

const STEPS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];

/** IMA ADPCM, one stream, low nibble first: two samples a byte. */
export function decode(bytes) {
  const out = new Int16Array(bytes.length * 2);
  let p = 0, i = 0;
  for (let n = 0; n < out.length; n++) {
    const c = n & 1 ? bytes[n >> 1] >> 4 : bytes[n >> 1] & 15, s = STEPS[i];
    const d = (s >> 3) + (c & 4 ? s : 0) + (c & 2 ? s >> 1 : 0) + (c & 1 ? s >> 2 : 0);
    p = Math.max(-32768, Math.min(32767, c & 8 ? p - d : p + d));
    i = Math.max(0, Math.min(88, i + NEXT[c & 7]));
    out[n] = p;
  }
  return out;
}

/** The gear and its revs (0…1) at `u` of the top speed, coming from `gear`: 5 % under a gear's foot before it goes down, so the box never flutters between two. */
export function shift(u, gear, gears) {
  let next = gears.findIndex(g => u < g);
  if (next < 0) next = gears.length - 1;
  if (next < gear && u > gears[gear - 1] * 0.95) next = gear;
  const lo = next ? gears[next - 1] : 0, x = Math.min(1, (u - lo) / (gears[next] - lo));
  return { gear: next, rev: next ? 0.35 + 0.65 * Math.max(-0.1, x) : Math.max(0, x) };
}

/** Between which two of the rising `rpms` the engine turns: [the lower one's index, the upper one's share]. */
export function blend(rpms, rpm) {
  let k = 0;
  while (k < rpms.length - 2 && rpm > rpms[k + 1]) k++;
  return [k, Math.max(0, Math.min(1, Math.log(rpm / rpms[k]) / Math.log(rpms[k + 1] / rpms[k])))];
}

export function boxerEngine(c, out, pcm, gears) {
  const bus = c.createGain(); bus.gain.value = 0; bus.connect(out);
  const buffer = ({ at, n }) => { const b = c.createBuffer(1, n, BOXER.rate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = pcm[at + i] / 32768; return b; };
  const start = c.currentTime + 0.02;
  const loops = BOXER.loops.map(l => {
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buffer(l); src.loop = true; src.playbackRate.value = BOXER.idle / l.rpm; g.gain.value = 0;
    src.connect(g).connect(bus); src.start(start);
    return { ...l, src, g };
  });
  const sides = [0, 1].map(on => { const of = loops.filter(l => l.on === on); return { on, of, rpms: of.map(l => l.rpm) }; });
  const shots = BOXER.shots.map(s => ({ ...s, buf: buffer(s) }));
  const set = (param, v, tc) => param.setTargetAtTime(v, c.currentTime, tc);
  let gear = 0, cutUntil = 0, pulling = false, flutterAt = -9;

  function fire(kind, gain, delay = 0) {
    const of = shots.filter(s => s.kind === kind), s = of[Math.floor(Math.random() * of.length)];
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = s.buf; g.gain.value = gain * 0.2 / s.peak;
    src.connect(g).connect(bus); src.start(c.currentTime + delay);
  }

  /** Every frame of a live run. */
  function update(speed, throttle, top) {
    const now = c.currentTime, was = gear, s = shift(Math.max(0, speed) / Math.max(1, top), gear, gears);
    gear = s.gear;
    const rpm = BOXER.idle + (BOXER.redline * 0.96 - BOXER.idle) * s.rev;
    if (gear > was) cutUntil = now + CUT;
    const on = throttle > 0 && now >= cutUntil;
    if (pulling && !on && s.rev > 0.35 && now - flutterAt > FLUTTER_EVERY) {
      flutterAt = now;
      const change = throttle > 0;
      fire('valve', change ? 0.4 : 0.8);
      if (!change) for (let i = 0, n = 2 + Math.floor(Math.random() * 2); i < n; i++) fire('pop', 0.3 + 0.3 * Math.random(), 0.05 + i * 0.11 + 0.09 * Math.random());
    }
    pulling = on;
    for (const side of sides) {
      const [k, share] = blend(side.rpms, rpm), level = side.on === +on ? 0.18 * (on ? 0.75 + 0.35 * s.rev : 0.5) : 0;
      side.of.forEach((l, i) => {
        set(l.g.gain, level * (i === k ? 1 - share : i === k + 1 ? share : 0) / l.rms, 0.025);
        // (every loop follows the revs, the silent ones too: that is what keeps them in step)
        set(l.src.playbackRate, rpm / l.rpm, 0.04);
      });
    }
    set(bus.gain, LEVEL, 0.03);
  }

  function quiet() { pulling = false; set(bus.gain, 0, 0.03); }

  return { update, quiet };
}
