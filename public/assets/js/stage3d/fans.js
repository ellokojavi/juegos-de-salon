/**
 * What a crowd needs to know of a fan, apart from any drawing: taken out of Derrape's scenery.js so that the articulated
 * people (people.js) can be drawn in a game that has no circuit. scenery.js hands them on to the rest of Derrape.
 */

/**
 * A fan's pose at rest, by its variant (0…31): 0 arms down, 1 both up, 2 a flag, 3 a photographer (a
 * camera or a phone up to the face: cheer.js fires its flash), 4 hands on hips. One fan in four takes
 * photos (the owner, 2026-12-01: «público que saca fotos en las esquinas … con flashes, combinándolos
 * con los que lanzan serpentina»); the rest cheer and throw.
 */
export const fanPose = v => [0, 1, 2, 3, 4, 3, 1, 2][(v >> 2) & 7];
export const PHOTO = 3;

/**
 * A banner in front of a crowd: its length along the road, m, how far from the road's edge it hangs, and
 * its cloth's bottom and top, m: high on its poles, so it shows over the barrier and the people from the
 * camera behind the car (the owner, 2026-12-01: «los carteles de apoyo al jugador son altos para hacerse
 * visibles por sobre las barreras»; until then 0.95 to 2.05).
 */
export const BANNER = { len: 4.6, out: 4.6, z0: 2.0, z1: 3.5 };   // (held up by two fans since 2026-12-03: its foot just over their heads)
