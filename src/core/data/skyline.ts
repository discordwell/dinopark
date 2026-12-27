/**
 * R381: what he built, seen from the road: far off against the sky, or burning (playtest day-3, 250: "thin, long, nothing to look at but two smoke columns"). Nothing is added to the night: each thing is one of
 * his, where it stands behind its area's gate. By day the houses are drawn over life size; at night they stand as an area's night has them. Metres. Every number a [guess] that may be turned.
 */
export const SKYLINE = {
  /** How much of a thing's height by day is there at night, by what it is; and of its ground. A house's roof ends so much over its walls. */
  high: { house: 0.46, mast: 0.6, silo: 0.6, crag: 0.5, coaster: 0.7 }, ground: 0.62, roof: 0.3,
  /** A coaster's rails and its posts, a length each for so many metres; a gondola's towers over the floor of their cabins; how thick each is drawn. */
  rails: { every: 9, thick: 0.75 }, posts: { every: 18, thick: 0.4 }, cable: { over: 3.1, thick: 0.28, sag: 0.05 }, mast: { thick: 1.1 },
  /** So many windows burn in a house where people slept, one in the others he can see; and a lamp at every so many of the decks he set by his pens. */
  windows: { slept: 3, else: 1 }, decks: { every: 2, high: 5.5 },
  /**
   * Nothing is drawn farther off than this. What is farther than `as` metres stands higher than it is, by the root of its distance over that (journey/skyline.ts standsHigher): still seen, and whatever he walks towards grows all the way. (603, playtest far-11, 2026-12-27: it was held as high to the eye as from 230 m as far as 506, and for a minute "houses that never come nearer: like painted on a wall".)
   */
  far: 1100, as: 230,
  /**
   * 575 (playtest day-6, 2026-12-27, driving to the stables in its own night: "huge black wedges stand over the road, and when I drive into one everything is black"): an area is wider than the island's roads lie apart, and
   * rocks of the cliffs stood on the road before the stables' gate. What would stand within `clear` metres of a road is not seen from it; and what is left goes into the air as he comes near, from the second of `near` on and
   * wholly at the first.
   */
  clear: 45, near: [45, 85],
} as const
/** The houses people sleep in. */
export const SLEEPS = ['hotel', 'resort', 'lodge'] as const
