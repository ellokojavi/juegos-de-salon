// Drift's scenery (scenery.js): the same props for everyone, none on the road, every setting complete.
// Run: node public/labs/drift/scenery.test.mjs
import assert from 'node:assert/strict';
import { buildTrack, TUNING } from './engine.js';
import { TRACKS, STAGES } from './tracks.js';
import { SETTINGS, SETTING_NAMES, scenery, near, seeded, people, CAMP, BANNER, waterOf, ISLAND } from './scenery.js';
import { SPECIAL_IDS } from './tracks.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };
const track = buildTrack(TRACKS[STAGES[0]]);
const all = map => [...map.values()].flat();

ok('the three settings of the rally, the four venues and the island (2026-12-04), each with its palette and props', () => {
  assert.deepEqual(SETTING_NAMES, ['meadow', 'forest', 'plain', 'desert', 'lakes', 'city', 'woods', 'island']);
  for (const [name, S] of Object.entries(SETTINGS)) {
    for (const k of ['ground', 'shoulder', 'road', 'shadow', 'tyre']) assert.ok(S[k], `${name}.${k}`);
    assert.ok(S.ruts || S.lines, `${name}: ruts on gravel or lines on asphalt`);
    const p = Object.values(S.props).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(p - 1) < 1e-9, `${name}: the props' shares add to 1 (${p})`);
    // Every prop kind a setting grows has its colours
    for (const kind of Object.keys(S.props)) {
      const need = { tree: 'trees', fir: 'firs', dead: 'dead', stump: 'dead', bush: 'bush', rock: 'rock', hay: 'hay', cactus: 'cactus', oak: 'oak', building: 'building', house: 'house' }[kind];
      assert.ok(S[need], `${name}: ${kind} needs ${need}`);
    }
  }
});

ok('the same stage and setting give the same props, on every phone', () => {
  const a = all(scenery(track, 'meadow').cells), b = all(scenery(track, 'meadow').cells);
  assert.deepEqual(a, b);
  // The trees change with the setting; the people do not
  const nature = list => list.filter(it => it.kind !== 'fan').slice(0, 5);
  assert.notDeepEqual(nature(all(scenery(track, 'forest').cells)), nature(a));
  assert.equal(seeded('x')(), seeded('x')());
});

ok('every prop stands behind the barrier, and there are plenty of them', () => {
  for (const name of SETTING_NAMES) {
    const props = all(scenery(track, name).cells);
    assert.ok(props.length > 300, `${name}: ${props.length} props`);
    for (const it of props) {
      let d = Infinity;
      for (const p of track.pts) d = Math.min(d, Math.hypot(p.x - it.x, p.y - it.y) - p.w / 2);
      assert.ok(d > it.r + TUNING.kerb + 2, `${name}: a ${it.kind} ${d.toFixed(1)} m from the road's edge (the barrier is ${TUNING.kerb} m from it)`);
    }
  }
});

ok('near() returns only the cells around a point', () => {
  const { cells } = scenery(track, 'meadow');
  const p = track.pts[200], got = near(cells, p.x, p.y, 60);
  assert.ok(got.length > 0 && got.length < all(cells).length);
  for (const it of got) assert.ok(Math.abs(it.x - p.x) < 60 + 40 && Math.abs(it.y - p.y) < 60 + 40);
});

ok('people: grandstands round the finish line and halfway, a crowd on the outside of the bends, all behind the barrier', () => {
  for (const id of STAGES) {
    const t = buildTrack(TRACKS[id]), { stands, crowd } = people(t);
    // Round the line, before it and after it (the owner, 2026-11-28), and one halfway round
    const L = t.length, along = st => { const p = t.pts.reduce((a, q) => (Math.hypot(q.x - st.x, q.y - st.y) < Math.hypot(a.x - st.x, a.y - st.y) ? q : a)); return p.s > L / 2 + 100 ? p.s - L : p.s; };
    const by = stands.map(along);
    assert.ok(by.filter(s => s < 0 && s > -80).length >= 2, `${id}: two grandstands before the line (${by.map(Math.round)})`);
    assert.ok(by.filter(s => s > 0 && s < 80).length >= 2, `${id}: two grandstands after it`);
    assert.ok(by.some(s => Math.abs(s - L / 2) < 30), `${id}: one halfway round`);
    const fans = crowd.filter(c => c.kind === 'fan');
    assert.ok(fans.length >= 30, `${id}: ${fans.length} fans`);
    assert.ok(crowd.every(c => c.kind === 'fan'), `${id}: only people in the crowd (the bales left with the barrier)`);
    const fromRoad = it => Math.min(...t.pts.map(p => Math.hypot(p.x - it.x, p.y - it.y) - p.w / 2));
    const nearestFan = Math.min(...fans.map(fromRoad));
    assert.ok(nearestFan > TUNING.kerb + 2.5, `${id}: a fan ${nearestFan.toFixed(1)} m from the road's edge`);
    for (const st of stands) assert.ok(fromRoad(st) > TUNING.kerb + st.dep / 2 + 2, `${id}: a grandstand at the barrier`);
    // No tree grows in a grandstand
    const trees = all(scenery(t, 'meadow').cells).filter(it => it.kind === 'tree');
    for (const st of stands) assert.ok(trees.every(it => Math.hypot(it.x - st.x, it.y - st.y) > st.len / 2), `${id}: a tree in a grandstand`);
  }
});

ok('the rally turn: two settings are dirt roads and one is paved, each with its own crowd', () => {
  assert.deepEqual(SETTING_NAMES.map(k => SETTINGS[k].surface), ['dirt', 'dirt', 'tarmac', 'dirt', 'tarmac', 'tarmac', 'dirt', 'tarmac']);
  for (const [name, S] of Object.entries(SETTINGS)) {
    if (S.surface === 'dirt') assert.ok(S.ruts && S.bank && !S.lines && !S.centre, `${name}: ruts and a bank, no painted lines`);
    else assert.ok(S.lines && S.centre && !S.ruts, `${name}: painted lines`);
    assert.ok(S.crowd.shirts.length >= 6 && S.crowd.hats.length >= 3 && ['brim', 'beanie', 'cap'].includes(S.crowd.hat), `${name}: its people`);
  }
  assert.equal(new Set(SETTING_NAMES.map(k => SETTINGS[k].crowd.hat)).size, 3, 'a hat of its own each');
});

ok('more people for the last lap, banners in front of the crowds and camps along the straights, all behind the barrier and the same for everyone', () => {
  for (const id of [...STAGES.filter(s => s !== 'mercer'), ...SPECIAL_IDS]) {
    const t = buildTrack(TRACKS[id]), a = people(t), b = people(buildTrack(TRACKS[id]));
    assert.deepEqual(a.crowd, b.crowd); assert.deepEqual(a.banners, b.banners); assert.deepEqual(a.camps, b.camps);
    const fromRoad = it => Math.min(...t.pts.map(p => Math.hypot(p.x - it.x, p.y - it.y) - p.w / 2));
    const late = a.crowd.filter(f => f.late), early = a.crowd.filter(f => !f.late);
    assert.ok(late.length >= early.length * 0.2 && late.length <= early.length, `${id}: ${late.length} come late, ${early.length} are there`);
    assert.ok(early.length >= 30, `${id}: a crowd from the first lap`);
    assert.ok(a.banners.length >= 2, `${id}: ${a.banners.length} banners`);
    for (const bn of a.banners) assert.ok(fromRoad(bn) > BANNER.out - 0.7, `${id}: a banner ${fromRoad(bn).toFixed(1)} m from the road`);
    assert.ok(a.camps.length >= 1 && a.camps.every(c => c.kind === 'tent' || c.kind === 'van'), `${id}: ${a.camps.length} camps`);
    for (const c of a.camps) assert.ok(fromRoad(c) > CAMP.r + TUNING.kerb + 2, `${id}: a ${c.kind} ${fromRoad(c).toFixed(1)} m from the road`);
    // No tree grows in a camp, and the camps are among the scene's props
    const props = all(scenery(t, 'meadow').cells);
    assert.equal(props.filter(it => it.kind === 'tent' || it.kind === 'van').length, a.camps.length);
    for (const c of a.camps) assert.ok(props.filter(it => it.kind === 'tree').every(it => Math.hypot(it.x - c.x, it.y - c.y) > CAMP.r + it.r), `${id}: a tree in a camp`);
  }
});

ok('Mercer Island: big houses between the road and the lake all round, none and nothing else in the water', () => {
  const t = buildTrack(TRACKS.mercer), land = scenery(t, 'island'), water = waterOf(t);
  assert.ok(water && land.water, 'the island has its lake');
  const props = all(land.cells), houses = props.filter(it => it.kind === 'house');
  const side = it => { const p = t.pts.reduce((a, q) => (Math.hypot(q.x - it.x, q.y - it.y) < Math.hypot(a.x - it.x, a.y - it.y) ? q : a)); return Math.sign(-(it.x - p.x) * Math.sin(p.h) + (it.y - p.y) * Math.cos(p.h)); };
  const lakeSide = houses.filter(h => side(h) < 0);
  // (one every ISLAND.every m or so along the lake side, where the road leaves room)
  assert.ok(lakeSide.length >= t.length / ISLAND.every[1] * 0.6, `${lakeSide.length} houses on the lake side of a ${Math.round(t.length)} m lap`);
  for (const it of props) assert.ok(!water.wet(it.x, it.y), `a ${it.kind} in the lake at (${it.x.toFixed(0)}, ${it.y.toFixed(0)})`);
  for (const h of lakeSide) assert.ok(!water.inside(h.x, h.y) && water.edge(h.x, h.y) + h.r * 0.6 < ISLAND.shore, 'a house past the shore');
  // The same for everyone
  assert.deepEqual(all(scenery(buildTrack(TRACKS.mercer), 'island').cells).filter(it => it.kind === 'house'), houses);
  // The Pacific Northwest (the owner, 2026-12-04: «mucho más denso en casas y árboles y la arena debe ser negra …
  // árboles altos, casas entre medio, gente y algunos espacios donde se vea la playa»): the firs most of the
  // trees and 16 m tall or more, a house every 30 m of lap or closer, the sand black, people on every beach and
  // nothing else on one
  const firs = props.filter(it => it.kind === 'fir'), km = t.length / 1000;
  assert.ok(firs.length / km > 200 && firs.every(f => f.r * 7.5 >= 16), `${firs.length} firs`);
  assert.ok(firs.length > props.filter(it => it.kind === 'tree' || it.kind === 'oak').length * 3);
  assert.ok(houses.length >= t.length / 30, `${houses.length} houses on ${Math.round(t.length)} m`);
  const lum = c => { const [r, g, b] = c.match(/\w\w/g).map(h => parseInt(h, 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  assert.ok(lum(SETTINGS.island.house.sand) < 60, 'black sand');
  assert.ok(water.beaches.length >= 4);
  const onBeach = props.filter(it => water.onBeach(it.x, it.y));
  assert.ok(onBeach.every(it => it.kind === 'fan'), `a ${onBeach.find(it => it.kind !== 'fan')?.kind} on a beach`);
  const at = b => { const p = t.pts.find(q => q.s >= (b.s0 + b.s1) / 2); return { x: p.x, y: p.y }; };
  for (const b of water.beaches) assert.ok(onBeach.filter(f => Math.hypot(f.x - at(b).x, f.y - at(b).y) < (b.s1 - b.s0) / 2 + 30).length >= 4, `${Math.round(b.s0)} m: a beach with nobody on it`);
});

console.log(`${n} tests, all green`);
