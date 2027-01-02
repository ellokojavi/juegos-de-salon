// node public/labs/snake/engine.test.mjs — Culebrita's rules, and hundreds of whole games against their invariants
import assert from 'node:assert/strict';
import * as E from './engine.js';

const play = (s, dirs) => dirs.reduce((a, d) => { const r = E.step(a.s, d); return { s: r.state, ev: [...a.ev, ...r.events] }; }, { s, ev: [] });
const at = (s, c, r) => r * s.cols + c;

{ // The start, and a step that leaves the state it got alone
  const s = E.newGame('a'), before = JSON.stringify(s), r = E.step(s);
  assert.equal(JSON.stringify(s), before);
  assert.equal(r.state.snake[0], s.snake[0] + 1); assert.equal(r.state.snake.length, E.START_LEN);
  assert.equal(E.step(s, 'left').state.dir, 'right', 'it never turns back on its neck');
  assert.deepEqual(E.newGame('a'), s, 'the same seed, the same game'); assert.notEqual(E.newGame('b').luck, s.luck);
}
{ // No walls: every edge leads to the opposite one
  const s = { ...E.newGame('a'), snake: [at(E.newGame('a'), 14, 4), at(E.newGame('a'), 13, 4), at(E.newGame('a'), 12, 4)], fruit: 0 };
  assert.equal(E.step(s, 'right').state.snake[0], at(s, 0, 4));
  assert.equal(E.ahead(s, at(s, 3, 0), 'up'), at(s, 3, E.ROWS - 1));
}
/** A snake about to eat the last fruit of its first skin, lying along a row. */
const ripe = () => {
  const s = E.newGame('ripe');
  return { ...s, snake: Array.from({ length: 10 }, (_, k) => at(s, 10 - k, 5)), dir: 'right', fruit: at(s, 11, 5), eaten: E.needFor(0) - 1 };
};
{ // Shedding: four cells go on, the rest stays as a skin, soft first and hard after SOFT steps
  const r = E.step(ripe());
  assert.deepEqual(r.events.map(e => e.type), ['eat', 'shed']);
  assert.equal(r.state.snake.length, E.START_LEN); assert.equal(r.state.sheds, 1); assert.equal(r.state.eaten, 0);
  assert.deepEqual(r.state.skins[0].cells, Array.from({ length: 6 }, (_, k) => at(r.state, 7 - k, 5)));
  assert.equal(r.state.score, E.POINTS.fruit + E.POINTS.shed);
  const back = play({ ...r.state, fruit: 0 }, ['up', 'left', 'left', 'left', 'down']);
  assert.equal(back.s.lives, E.LIVES, 'the head goes through a soft skin'); assert.ok(E.open(r.state, r.state.skins[0].cells[0]));
  let s = { ...r.state, fruit: 0 }; for (let k = 0; k < E.SOFT; k++) s = E.step(s, k % 2 ? 'right' : 'up').state;
  assert.equal(s.skins[0].soft, 0); assert.ok(!E.open(s, s.skins[0].cells[0]), 'and not through a hard one');
}
{ // A skin does not set under the head: it waits until the snake is off it
  const s = E.newGame('wait'), on = { ...s, fruit: 0, sheds: 1, dir: 'right', skins: [{ id: 0, cells: [1, 2, 3].map(k => s.snake[0] + k), soft: 1 }] };
  const r = play(on, ['right', 'right', 'right']);
  assert.equal(r.s.lives, E.LIVES); assert.equal(r.s.skins[0].soft, 1);
  assert.equal(E.step(r.s, 'right').state.skins[0].soft, 0, 'and sets the moment it leaves');
}
{ // A closed corner flowers once, the world outside does not, and it does not pay twice
  let s = E.newGame('garden');
  const ring = []; for (let c = 2; c <= 5; c++) ring.push(at(s, c, 2), at(s, c, 5)); for (let r = 3; r <= 4; r++) ring.push(at(s, 2, r), at(s, 5, r));
  s = { ...s, skins: [{ id: 0, cells: ring, soft: 1 }], sheds: 1, fruit: at(s, 3, 3) };
  const r = E.step(s), g = r.events.find(e => e.type === 'garden');
  assert.deepEqual(g.cells.sort((a, b) => a - b), [at(s, 3, 3), at(s, 4, 3), at(s, 3, 4), at(s, 4, 4)]);
  assert.equal(r.state.score, 4 * E.POINTS.cell); assert.ok(!g.cells.includes(r.state.fruit), 'the fruit closed in comes back out');
  const again = E.step({ ...r.state, skins: [...r.state.skins, { id: 1, cells: [at(s, 9, 16)], soft: 1 }] });
  assert.ok(!again.events.some(e => e.type === 'garden'));
  // The snake inside its own ring: nothing flowers, neither its corner nor the world
  const inside = { ...s, snake: [at(s, 4, 3), at(s, 3, 3), at(s, 3, 4)], dir: 'down', fruit: 0 };
  assert.ok(!E.step(inside, 'down').events.some(e => e.type === 'garden'));
}
{ // The buds: what the body would close off if it shed now, before it does
  const s = E.newGame('buds'), p = []; for (let c = 9; c >= 3; c--) p.push(at(s, c, 4)); for (let r = 5; r <= 7; r++) p.push(at(s, 3, r)); for (let c = 4; c <= 6; c++) p.push(at(s, c, 7)); p.push(at(s, 6, 6), at(s, 6, 5));
  const ring = { ...s, snake: [12, 11, 10].map(c => at(s, c, 4)).concat(p) };
  assert.deepEqual(E.buds(ring).sort((a, b) => a - b), [at(s, 4, 5), at(s, 5, 5), at(s, 4, 6), at(s, 5, 6)]);
  assert.deepEqual(E.buds({ ...ring, garden: E.buds(ring) }), [], 'garden already'); assert.deepEqual(E.buds(s), []);
}
{ // The butterfly takes the oldest skin away
  const s = { ...E.newGame('bug'), skins: [{ id: 0, cells: [3], soft: 0 }, { id: 1, cells: [4], soft: 0 }] };
  const r = E.step({ ...s, bug: { at: s.snake[0] + 1, left: 20 }, fruit: 0 });
  assert.deepEqual(r.state.skins.map(k => k.id), [1]); assert.equal(r.state.bugs, 1); assert.equal(r.state.score, E.POINTS.bug);
  assert.equal(r.events.find(e => e.type === 'catch').skin.id, 0);
}
{ // A crash costs a life and the fruits of this skin; the third ends the run
  const wall = s => ({ ...s, fruit: 0, eaten: 2, skins: [{ id: 0, cells: [s.snake[0] + 1], soft: 0 }], sheds: 1, dir: 'right' });
  const r = E.step(wall(E.newGame('crash')));
  assert.equal(r.state.lives, 2); assert.equal(r.state.eaten, 0); assert.equal(r.state.snake.length, E.START_LEN);
  assert.equal(r.events[0].into, 'skin'); assert.equal(r.events[0].skin.id, 0); assert.equal(r.state.skins.length, 0, 'the skin it ran into breaks'); assert.equal(r.state.over, null);
  const last = E.step({ ...wall(E.newGame('crash')), lives: 1 });
  assert.equal(last.state.over, 'crash'); assert.equal(E.step(last.state).state, last.state, 'a finished game stays');
  // The tail's cell is free as it leaves, not while it grows
  const s = E.newGame('t'), sq = { ...s, snake: [at(s, 5, 5), at(s, 6, 5), at(s, 6, 6), at(s, 5, 6)], dir: 'left', fruit: 0 };
  assert.equal(E.step(sq, 'down').state.lives, 3); assert.equal(E.step({ ...sq, grow: 1 }, 'down').state.lives, 2);
}
{ // Whole games: the careful player, a daring one and a reckless one; after every step the board holds together
  const totals = [];
  for (let g = 0; g < 24; g++) {
    let s = E.newGame(`g${g}`), rnd = E.hash(`r${g}`), score = 0;
    const style = g % 3;
    for (let n = 0; !s.over; n++) {
      assert.ok(n < 20000, `g${g} does not end`);
      rnd = Math.imul(rnd ^ (rnd >>> 13), 1274126177) >>> 0;
      const dir = style === 2 && rnd % 5 === 0 ? Object.keys(E.DIRS)[rnd % 4] : E.autopilot(s, { daring: style === 1 });
      const r = E.step(s, dir), t = r.state, solid = E.walls(t);
      assert.equal(new Set(t.snake).size, t.snake.length, `g${g}: the body crosses itself`);
      for (let k = 1; k < t.snake.length; k++) assert.ok(Object.keys(E.DIRS).some(d => E.ahead(t, t.snake[k], d) === t.snake[k - 1]), `g${g}: the body is one piece`);
      assert.ok(!solid.has(t.snake[0]) || t.over || t.skins.some(k => k.cells.includes(t.snake[0])), `g${g}: the head in a wall`);
      if (!t.over) {
        assert.ok(t.fruit >= 0 && !t.snake.includes(t.fruit) && !t.skins.some(k => k.cells.includes(t.fruit)), `g${g}: the fruit is on free ground`);
        const mine = E.regions(t, new Set([...solid].filter(i => i !== t.snake[0]))).find(x => x.includes(t.snake[0]));
        assert.ok(mine.includes(t.fruit), `g${g}: the fruit is within reach`);
        assert.ok(t.eaten < E.needFor(t.sheds) && t.lives > 0);
      }
      assert.equal(t.laid.length, t.sheds, 'the picture keeps every skin, those gone too');
      assert.equal(new Set(t.garden).size, t.garden.length); assert.ok(t.score >= score); score = t.score;
      assert.equal(t.score, t.fruits * E.POINTS.fruit + t.sheds * E.POINTS.shed + t.garden.length * E.POINTS.cell + t.bugs * E.POINTS.bug, 'the points add up');
      s = t;
    }
    if (style === 0) totals.push(s);
  }
  const mid = f => totals.map(f).sort((a, b) => a - b)[totals.length >> 1];
  // Someone who misses a turn in ten: the lives have to carry them through several skins
  const clumsy = Array.from({ length: 13 }, (_, g) => { let s = E.newGame(`c${g}`), r = E.hash(`q${g}`); while (!s.over && s.steps < 9000) { r = Math.imul(r ^ (r >>> 15), 2246822519) + 1 >>> 0; s = E.step(s, r % 10 ? E.autopilot(s) : s.dir).state; } return s; }).sort((a, b) => a.score - b.score)[6];
  console.log(`missing one turn in ten, median: ${clumsy.score} points, ${clumsy.sheds} skins, ${clumsy.garden.length} garden cells, ~${Math.round(clumsy.steps * 0.14)} s`);
  const time = s => { let ms = 0; ms = s.steps * 140 / 1000; return Math.round(ms); };
  console.log(`careful player, median: ${mid(s => s.score)} points, ${mid(s => s.sheds)} skins, ${mid(s => s.garden.length)} garden cells, ${mid(s => s.bugs)} butterflies, ~${mid(time)} s; ends ${JSON.stringify(totals.reduce((o, s) => ({ ...o, [s.over]: (o[s.over] || 0) + 1 }), {}))}`);
  assert.ok(mid(s => s.sheds) >= 4, 'a careful player sheds a few times');
}
assert.equal(E.card({ sheds: 7, garden: [1, 2], bugs: 1 }), '🐍🟥🟧🟨🟩🟦🟪🟥 🌸×2 🦋×1');
console.log('✓ snake engine');
