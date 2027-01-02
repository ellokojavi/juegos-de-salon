/**
 * Drift: a country's flag as coloured squares, for the car's flank (car3d.js; the owner, 2026-12-01: the
 * profile's name «junto con la bandera correspondiente»). The 3D renderer has no textures, so the flag
 * is the phone's own emoji, drawn once on a small canvas and read back as a grid of colours: every
 * country the profile knows, with no flag drawn by hand. A phone whose fonts have no flag emoji draws
 * two grey letters instead: then there is no flag (null), and the name goes alone.
 *
 *   flagGrid(emoji) → { cols, rows, cells: [[r, g, b] | null] (row by row, top first) } | null
 *   runsOf(grid)    → [{ col, row, len, rgb }]: each row's cells of one colour side by side, one run
 */

export const COLS = 15, ROWS = 10;
const cache = new Map();

/** The flag's grid, or null (no canvas: node; or a phone without flag emoji). */
export function flagGrid(emoji) {
  if (!emoji) return null;
  if (cache.has(emoji)) return cache.get(emoji);
  let grid = null;
  try { grid = draw(emoji); } catch (_) { grid = null; }
  cache.set(emoji, grid);
  return grid;
}

function draw(emoji) {
  const doc = globalThis.document;
  if (!doc?.createElement) return null;
  const S = 96, c = doc.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) return null;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `${Math.round(S * 0.8)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  x.fillText(emoji, S / 2, S / 2);
  const { data } = x.getImageData(0, 0, S, S);
  // The drawn box: the opaque pixels' bounds
  let x0 = S, y0 = S, x1 = -1, y1 = -1;
  for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) if (data[(y * S + i) * 4 + 3] > 200) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 - x0 < 20 || y1 - y0 < 12) return null;
  // Trim a pixel all round (an emoji's soft edge), then sample each cell's middle
  x0 += 2; y0 += 2; x1 -= 2; y1 -= 2;
  const cells = [];
  let coloured = 0;
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    const px = Math.round(x0 + (k + 0.5) * (x1 - x0) / COLS), py = Math.round(y0 + (r + 0.5) * (y1 - y0) / ROWS), o = (py * S + px) * 4;
    if (data[o + 3] < 160) { cells.push(null); continue; }
    const rgb = [data[o], data[o + 1], data[o + 2]];
    if (Math.max(...rgb) - Math.min(...rgb) > 40) coloured++;
    cells.push(rgb);
  }
  // Two grey letters (no flag emoji on this phone): nothing coloured
  return coloured >= 6 ? { cols: COLS, rows: ROWS, cells } : null;
}

/** Each row's cells of one colour (to 1/16 of a channel) side by side, as one run. */
export function runsOf(grid) {
  const out = [], same = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) < 16);
  for (let r = 0; r < grid.rows; r++) {
    let k = 0;
    while (k < grid.cols) {
      const c = grid.cells[r * grid.cols + k];
      let n = 1;
      while (k + n < grid.cols && same(grid.cells[r * grid.cols + k + n], c)) n++;
      if (c) out.push({ col: k, row: r, len: n, rgb: c });
      k += n;
    }
  }
  return out;
}
