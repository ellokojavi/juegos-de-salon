/**
 * Drift: the standings over the race (the owner, 2026-12-01: «una pequeña tabla siempre visible durante
 * la carrera con el nombre y las posiciones del jugador y de los fantasmas, con su diferencia de tiempo
 * con el líder … en casi tiempo real»).
 *
 *   order(cars, prev)  → the cars in race order, each with its gap to the leader (s)
 *
 * Each car is { id, d }: `d` is how far ahead (s, + ahead) of the player it is at the player's point of
 * the race, on the race clock (ghost.js `gapAt`, the clocks taken off counted), so the order is the
 * finish's order if every car kept its pace; the player's own `d` is 0. A car with `d` null (before the
 * first gate) keeps its place. Two cars closer than HOLD keep the order they had, so a tie does not
 * flicker between them.
 */
export const HOLD = 0.05;
/** How often the table is worked out, ms: ten times a second, the gaps read as live. */
export const EVERY_MS = 100;

export function order(cars, prev = []) {
  const at = id => { const i = prev.indexOf(id); return i < 0 ? prev.length + cars.findIndex(c => c.id === id) : i; };
  // Start from the last order, then move a car up only past one it beats by more than HOLD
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
