/**
 * Twelve Yards: the footballers' mesh, fetched and ready to draw (body.bin: MakeHuman's body and clothes, CC0, with heads and hair of our own; tools/generators/twelve-yards-players.mjs).
 *
 *   loadPlayers() → { points, stride, data, index(role, look) }
 */
import { PART } from './players/body-data.js';

// (the folder by its name: the end-to-end scope reads from here which page needs what is in it)
const FOLDER = new URL('players/', import.meta.url).href;

/** The mesh as it is in the file, and for each role and look which triangles show: gloves or bare hands, and one head of hair of the four. */
export function read(buffer) {
  const head = new DataView(buffer);
  if (head.getUint32(0, false) !== 0x504b504c) throw new Error('body.bin is not a footballer');
  const points = head.getUint32(4, true), many = head.getUint32(8, true), stride = head.getUint32(12, true);
  const data = new Uint8Array(buffer, 16, points * stride), all = new Uint16Array(buffer, 16 + points * stride, many), part = n => head.getInt16(16 + n * stride + 6, true);
  const index = (role, look) => { const hide = role === 'guard' ? PART.hand : PART.glove, out = []; for (let i = 0; i < many; i += 3) { const p = part(all[i]); if (p !== hide && (p < PART.hair || p === PART.hair + look)) out.push(all[i], all[i + 1], all[i + 2]); } return new Uint16Array(out); };
  return { points, stride, data, index };
}
let coming = null;
export function loadPlayers() {
  return coming ||= fetch(`${FOLDER}body.bin`).then(r => { if (!r.ok) throw new Error(`body.bin ${r.status}`); return r.arrayBuffer(); }).then(read).catch(e => { coming = null; throw e; });
}
