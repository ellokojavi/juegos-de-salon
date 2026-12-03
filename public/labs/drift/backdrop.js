/**
 * Drift: the far backdrop of the 3D view (the owner, 2026-12-03: «agregar más detalles al juego, como por
 * ejemplo un volcán al fondo que aparezca, o bien otros paisajes interesantes … el modo Landscape requiere
 * más detalles»). A ring of what stands on the horizon all round the camera: a mountain range, snow on its
 * tallest peaks (by day and at sunset), flat-topped mesas on the plain at night, a volcano with its plume,
 * clouds high in the sky, stars at night. A wide screen sees more of it.
 *
 * It is drawn round the camera, not on the ground: it moves with the eye (as anything that far away seems
 * to), turns with the view, never stands on the road and costs three buffers. It lies just inside the far
 * plane, drawn first, unfogged (its haze is in its colours), and the world is drawn over it (scene3d.js).
 * Still: nothing on it moves, the plume included (the owner is sensitive to movement on the screen).
 *
 *   backdrop({ setting, seed, far, ahead }) → { solid, glow, haze, volcano: { a, d, top }, peaks }
 *     `far` the far plane (m); `ahead` the direction a stage runs, start to finish (rad, or null on a
 *     circuit: the volcano anywhere round it). `solid` is lit, `glow` unlit (lava, stars), `haze` see-through
 *     (the plume, the clouds); all in metres from the camera's ground, x east, y north, z up.
 */
import { Mesh, rgb } from './gl3d.js';
import { seeded } from './scenery.js';

/** Per setting: its colours, how much of the horizon's colour is in them, and what stands there. */
export const LOOKS = {
  meadow: { haze: '#cfe3ef', k: 0.42, rock: ['#76828f', '#8b96a3'], snow: '#f4f7fb', volcano: ['#6d6870', '#5a555e'], crater: '#3e3a42', plume: '#eef1f5', cloud: '#ffffff', glow: null, mesas: false, clouds: 9, stars: 0 },
  forest: { haze: '#e59a68', k: 0.36, rock: ['#694860', '#7b566f'], snow: '#f6cdb4', volcano: ['#503646', '#432c3b'], crater: '#2e1f29', plume: '#c99aa2', cloud: '#f3a37e', glow: '#ff8a3a', mesas: false, clouds: 6, stars: 0 },
  plain: { haze: '#8d8fb4', k: 0.28, rock: ['#3b3654', '#463f63'], snow: null, volcano: ['#2d2942', '#25223a'], crater: '#1a1828', plume: '#5f5a78', cloud: null, glow: '#ff6a24', mesas: true, clouds: 0, stars: 170 },
};
/** How far the ring stands, as a share of the far plane; its foot under the ground's horizon, m. */
const AT = 0.74, FOOT = -40;
const DEG = Math.PI / 180;

/** A colour with the horizon's haze in it (`k` of it), and an alpha. */
const hazed = (hex, look, k = look.k, a = 1) => { const c = rgb(hex), h = rgb(look.haze); return [...c.map((v, i) => v * (1 - k) + h[i] * k), a]; };

export function backdrop({ setting = 'meadow', seed = '', far = 340, ahead = null }) {
  const look = LOOKS[setting] || LOOKS.meadow, rnd = seeded(`${seed}:${setting}:backdrop`);
  const solid = new Mesh(), glow = new Mesh(), haze = new Mesh();
  const D = far * AT;
  // Where a thing at angle a, distance d, stands
  const at = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  // How high a thing reaches that is seen `deg` degrees over the horizon from d m away
  const rise = (deg, d) => d * Math.tan(deg * DEG);

  // The volcano: ahead of a stage (so it is seen as it is raced), anywhere round a circuit
  const va = (ahead ?? rnd() * Math.PI * 2) + (rnd() - 0.5) * 1.1;
  const vd = D * 0.9, vTop = rise(9.5 + rnd() * 1.5, vd), vR0 = D * 0.3, vR1 = vR0 * 0.15;

  // The range: peaks all round, clustered in massifs (two waves of height round the ring), none in front
  // of the volcano; on the plain at night, flat-topped mesas and a few low peaks
  const phase = [rnd() * 6.28, rnd() * 6.28];
  const N = look.mesas ? 30 : 58;
  let peaks = 0;
  for (let i = 0; i < N; i++) {
    const a = (i + rnd() * 0.8) / N * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - va), Math.cos(a - va))) < 0.24) continue;
    const wave = 0.55 + 0.25 * Math.sin(2 * a + phase[0]) + 0.2 * Math.sin(5 * a + phase[1]);
    const d = D * (0.96 + 0.05 * rnd()), [x, y] = at(a, d), shade = look.rock[i % 2];
    if (look.mesas && i % 3) {
      // A mesa: a wide frustum, its top flat
      const h = rise(2.6 + 2.6 * wave * (0.7 + 0.6 * rnd()), d), r0 = D * (0.09 + 0.07 * rnd());
      solid.cone(x, y, FOOT, h, r0, r0 * 0.72, 7, hazed(shade, look), rnd() * 6, true);
    } else {
      const h = rise(3.4 + 5.4 * wave * (0.7 + 0.6 * rnd()), d), r0 = D * (0.07 + 0.08 * rnd()), tw = rnd() * 6;
      solid.cone(x, y, FOOT, h, r0, 0, 5, hazed(shade, look), tw);
      // Snow on the tall ones: the same faces from 0.7 of the way up, a hair wider
      if (look.snow && h > rise(6, d)) {
        const z0 = h * 0.7, r = r0 * (h - z0) / (h - FOOT) * 1.05;
        solid.cone(x, y, z0, h + 0.4, r, 0, 5, hazed(look.snow, look, look.k * 0.6), tw);
      }
    }
    peaks++;
  }

  // The volcano: a broad cone cut flat at the top, its crater dark; at sunset and at night it glows, lava
  // running down the side that faces the camera's way
  const [vx, vy] = at(va, vd), body = hazed(look.volcano[0], look, look.k * 0.8);
  solid.cone(vx, vy, FOOT, vTop * 0.55, vR0, vR0 * 0.5, 11, body, 0.2);
  solid.cone(vx, vy, vTop * 0.55, vTop, vR0 * 0.5, vR1, 11, hazed(look.volcano[1], look, look.k * 0.8), 0.2);
  solid.cone(vx, vy, vTop, vTop + 0.5, vR1, vR1 * 0.6, 11, hazed(look.crater, look, look.k * 0.5), 0.2, true);
  if (look.glow) {
    const lava = [...rgb(look.glow), 1], hot = [...rgb('#ffd27a'), 1];
    glow.cone(vx, vy, vTop + 0.3, vTop + 1.6, vR1 * 1.02, vR1 * 0.7, 11, lava, 0.2);
    // Lava down the near side: thin ribbons from the rim, over the cone's faces
    const toward = va + Math.PI;
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * 0.22 + (rnd() - 0.5) * 0.08, len = 0.35 + rnd() * 0.25, w = 2.2 + rnd() * 1.6;
      let prev = null;
      for (let t = 0; t <= len + 1e-6; t += len / 6) {
        // (a point on the cone's surface, a share t down from the rim, just outside it)
        const zt = vTop - t * (vTop - FOOT), r = (vR1 + (vR0 - vR1) * t) * 1.012 + 0.4;
        const ang = toward + off + Math.sin(t * 9 + k) * 0.03, cx = vx + Math.cos(ang) * r, cy = vy + Math.sin(ang) * r;
        const sx = -Math.sin(ang) * w * (1 - t * 0.8), sy = Math.cos(ang) * w * (1 - t * 0.8);
        const L = [cx - sx, cy - sy, zt], Rr = [cx + sx, cy + sy, zt];
        if (prev) glow.quad(prev[0], L, Rr, prev[1], t < len * 0.3 ? hot : lava);
        prev = [L, Rr];
      }
    }
  }
  // Its plume: puffs rising and leaning with the wind, thinning out (still)
  const wind = rnd() * Math.PI * 2;
  // (round puffs, each a little apart from the last, fading: flattened ones stacked up like plates)
  for (let k = 0; k < 5; k++) {
    const u = k / 4, r = vR1 * (0.8 + 1.6 * u), lean = u * u * vR0 * 0.5;
    const px = vx + Math.cos(wind) * lean, py = vy + Math.sin(wind) * lean, pz = vTop + 2 + u * vTop * 0.55;
    haze.blob(px, py, pz - r * 0.55, r, r * 1.6, 9, hazed(look.plume, look, look.k * 0.4, 0.42 - 0.3 * u), k * 0.9);
  }

  // Clouds, high and still: three to five flattened puffs each
  for (let c = 0; c < look.clouds; c++) {
    const a = rnd() * Math.PI * 2, el = (10.5 + rnd() * 4) * DEG, d = D * 0.86;
    const [cx, cy] = at(a, d * Math.cos(el)), cz = d * Math.sin(el), size = D * (0.022 + 0.018 * rnd());
    const n = 3 + Math.floor(rnd() * 3), sx = -Math.sin(a), sy = Math.cos(a);
    for (let p = 0; p < n; p++) {
      const o = (p - (n - 1) / 2) * size * 0.8, r = size * (0.6 + 0.5 * rnd()) * (p === Math.floor(n / 2) ? 1.3 : 1);
      haze.blob(cx + sx * o, cy + sy * o, cz - r * 0.2 + rnd() * size * 0.15, r, r * 0.55, 7, hazed(look.cloud, look, look.k * 0.3, 0.78), rnd() * 6);
    }
  }

  // Stars at night: tiny bright triangles over the sky's top
  for (let s = 0; s < look.stars; s++) {
    const a = rnd() * Math.PI * 2, el = (9 + Math.pow(rnd(), 0.7) * 60) * DEG, d = D * 0.86;
    const [x, y] = at(a, d * Math.cos(el)), z = d * Math.sin(el), r = 0.5 + rnd() * 0.9;
    const tx = -Math.sin(a) * r, ty = Math.cos(a) * r, col = [1, 1, 0.92 + rnd() * 0.08, 0.6 + rnd() * 0.4];
    glow.tri([x - tx, y - ty, z - r * 0.5], [x + tx, y + ty, z - r * 0.5], [x, y, z + r], col);
  }

  return { solid, glow, haze, volcano: { a: va, d: vd, top: vTop }, peaks };
}
