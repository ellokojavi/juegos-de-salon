/**
 * Drift: the standings over the race (the owner, 2026-12-01: «una pequeña tabla siempre visible durante
 * la carrera con el nombre y las posiciones del jugador y de los fantasmas, con su diferencia de tiempo
 * con el líder … en casi tiempo real»).
 *
 *   order(cars, prev)  → the cars in race order, each with its gap to the leader (s)
 *
 * Each car is { id, d }: `d` is how far ahead (s, + ahead) of the player it is on the road at the
 * player's point of the race, on the steps' clock (ghost.js `roadGapAt`: where the cars are, the clocks
 * taken off not counted), so a car passing on the road passes in the table the same frame (the owner,
 * 2026-12-01: «los cambios de posición en la carrera se reflejan en vivo en la tabla. No dejes delay»);
 * the player's own `d` is 0. A car with `d` null (before the first gate) keeps its place; an exact tie
 * keeps the order it had. The clocks taken count at the finish (`finalOrder` in game.js).
 */
/** How much one car must beat another to pass it in the table, s: nothing (live, no delay). */
export const HOLD = 0;

export function order(cars, prev = []) {
  const at = id => { const i = prev.indexOf(id); return i < 0 ? prev.length + cars.findIndex(c => c.id === id) : i; };
  // Start from the last order, then move a car up past every one it is ahead of (by more than HOLD)
  const list = cars.slice().sort((a, b) => at(a.id) - at(b.id));
  const ahead = c => c.d === null ? null : c.d;
  for (let i = 1; i < list.length; i++) {
    for (let j = i; j > 0; j--) {
      const a = ahead(list[j - 1]), b = ahead(list[j]);
      if (a === null || b === null || b - a <= HOLD) break;
      [list[j - 1], list[j]] = [list[j], list[j - 1]];
    }
  }
  const lead = list.find(c => c.d !== null);
  return list.map((c, i) => ({ id: c.id, pos: i + 1, gap: c.d === null || !lead ? null : Math.max(0, lead.d - c.d) }));
}
