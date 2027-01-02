// A reader of BVH motion files (a person's recorded movement): where each joint is and how it is turned, in each frame.
// Used by twelve-yards-moves.mjs. Axes out: x forward, y left, z up (the files' own are z forward, x left, y up); matrices 3 × 3, column-major.
import { readFileSync } from 'node:fs';

export const by = (a, b) => { const r = new Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
export const on = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]);
export const across = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const turn = (axis, a) => { const c = Math.cos(a), s = Math.sin(a); return axis === 'X' ? [1, 0, 0, 0, c, s, 0, -s, c] : axis === 'Y' ? [c, 0, -s, 0, 1, 0, s, 0, c] : [c, s, 0, -s, c, 0, 0, 0, 1]; };
/** CMU's files are in inches over 0.45: this many metres a unit. */
const UNIT = 0.056444;
const swap = v => [v[2], v[0], v[1]];

/** → { names, parent, hz, frames: [{ r: [matrix…], p: [[x, y, z]…] }] }; frame 0 is the T pose. */
export function readBvh(path) {
  const lines = readFileSync(path, 'latin1').split(/\r?\n/), names = [], parent = [], offset = [], channels = [], stack = []; let now = -1, i = 0;
  for (; i < lines.length; i++) {
    const t = lines[i].trim().split(/\s+/);
    if (t[0] === 'ROOT' || t[0] === 'JOINT') { names.push(t[1]); parent.push(stack.at(-1) ?? -1); offset.push([0, 0, 0]); channels.push([]); now = names.length - 1; }
    else if (t[0] === 'End') now = -9; else if (t[0] === '{') stack.push(now); else if (t[0] === '}') stack.pop();
    else if (t[0] === 'OFFSET' && stack.at(-1) >= 0) offset[stack.at(-1)] = t.slice(1, 4).map(Number);
    else if (t[0] === 'CHANNELS') channels[stack.at(-1)] = t.slice(2); else if (t[0] === 'MOTION') break;
  }
  const A = [0, 1, 0, 0, 0, 1, 1, 0, 0], frames = []; // (theirs to ours: X → y, Y → z, Z → x)
  for (i += 3; i < lines.length; i++) {
    const D = lines[i].trim().split(/\s+/).map(Number); if (D.length < 10) continue;
    let k = 0; const r = [], p = [];
    names.forEach((_, j) => {
      let m = [1, 0, 0, 0, 1, 0, 0, 0, 1]; const at = [...offset[j]];
      for (const c of channels[j]) { const v = D[k++]; if (/position/.test(c)) at['XYZ'.indexOf(c[0])] = v; else m = by(m, turn(c[0], v * Math.PI / 180)); }
      const up = parent[j]; r[j] = up < 0 ? m : by(r[up], m); p[j] = up < 0 ? at : on(r[up], at).map((v, n) => v + p[up][n]);
    });
    frames.push({ r: r.map(m => by(by(A, m), across(A))), p: p.map(v => swap(v).map(x => x * UNIT)) });
  }
  return { names, parent, hz: 120, frames };
}
