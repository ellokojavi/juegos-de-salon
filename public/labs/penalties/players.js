/**
 * Penalties: the footballers' files, fetched and ready to draw: the mesh (body.bin) and its pictures (MakeHuman, CC0; the grass is ambientCG's, CC0).
 *
 *   loadPlayers() → { points, stride, data, index(role, who), pictures: { 'skin-0': ImageBitmap | Image … } }
 */
import { PART } from './players/body-data.js';

// (each written out whole: the end-to-end scope reads from here which page needs them)
const BODY = new URL('./players/body.bin', import.meta.url).href;
export const PICTURES = {
  'skin-0': new URL('./players/skin-0.webp', import.meta.url).href,
  'skin-1': new URL('./players/skin-1.webp', import.meta.url).href,
  'hair': new URL('./players/hair.webp', import.meta.url).href,
  'cloth': new URL('./players/cloth.webp', import.meta.url).href,
  'boot': new URL('./players/boot.webp', import.meta.url).href,
  'grass': new URL('./players/grass.webp', import.meta.url).href,
  'grass-slope': new URL('./players/grass-slope.webp', import.meta.url).href,
};
const picture = ([name, src]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok([name, i]); i.onerror = () => no(new Error(`${name} did not arrive`)); i.src = src; });

/** The mesh as it is in the file, and for each role and person which triangles show: gloves or bare hands, hair or a shaved head. */
export function read(buffer) {
  const head = new DataView(buffer);
  if (head.getUint32(0, false) !== 0x504b504c) throw new Error('body.bin is not a footballer');
  const points = head.getUint32(4, true), many = head.getUint32(8, true), stride = head.getUint32(12, true);
  const data = new Uint8Array(buffer, 16, points * stride), all = new Uint16Array(buffer, 16 + points * stride, many), part = n => head.getInt16(16 + n * stride + 6, true);
  const index = (role, who) => { const hide = new Set([role === 'guard' ? PART.hand : PART.glove, ...(who ? [PART.hair] : [])]), out = []; for (let i = 0; i < many; i += 3) if (!hide.has(part(all[i]))) out.push(all[i], all[i + 1], all[i + 2]); return new Uint16Array(out); };
  return { points, stride, data, index };
}
let coming = null;
export function loadPlayers() {
  return coming ||= Promise.all([fetch(BODY).then(r => { if (!r.ok) throw new Error(`body.bin ${r.status}`); return r.arrayBuffer(); }), ...Object.entries(PICTURES).map(picture)])
    .then(([body, ...pictures]) => ({ ...read(body), pictures: Object.fromEntries(pictures) })).catch(e => { coming = null; throw e; });
}
