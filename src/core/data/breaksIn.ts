import type { SpeciesId, PackSpecies } from '../../contract/park.ts'
/**
 * 2026-12-31: a heavy one breaks in through an iron grate over one of his keepers' tunnels (breach/breaksIn.ts). The owner, 2026-12-29: "Maybe if we want them only partially safe they are covered tunnels but thinly covered".
 * The iron is the thin place, and no other; there is no dice in it: a grate bears so much and no more, and shows what it has borne. [mine], every number.
 * - `tonnes`: what each weighs; `from`: whoever weighs less does nothing to it.
 * - `treads`: so many times one of just `from` tonnes steps on it, and it has borne all it can; `stands`: or so many seconds that one stands on it with him under it. A heavier one is sooner through, by the root of what it weighs more.
 * - `worn`: so much of that the grates on the round of a pen's heavy one have borne by day, as the night begins.
 * - `under`: he is under it so many metres from its middle, along the tunnel. `near`: it gives when he is so near by the tunnels, sees or hears it, and not where he would never know; till then it only bears.
 * - `earth`: the seconds from the first earth that trickles to its coming down; `groans`: how long after the first earth the iron groans, once.
 * - `foot`: the seconds its foot is in the hole; `back`: then it draws back so many metres from its middle, at that pace; and none comes nearer to a hole than `rim`.
 * - `heap`: the earth under it, against a wall of the tunnel: half its length along that, and how far out from the wall; it leaves him `gap` metres at the least. Where no wall is, at a crossing, it lies in the middle, so far to every side.
 * - `before`: on so many of the islands one is broken in before the night begins, no farther than so many metres along the tunnel from one of the two arches nearest to where he begins.
 * - `reach`: his hand's, to climb by it, from the edge of the earth below or of the hole above; he comes up `off` metres from its edge.
 */
export const BREAKS_IN = {
  tonnes: { compy: 0, velociraptor: 0.1, dilophosaurus: 0.4, gallimimus: 0.4, stegosaurus: 5, triceratops: 7, tyrannosaurus: 8, diplodocus: 14 } satisfies Readonly<Record<SpeciesId | PackSpecies, number>>,
  from: 5,
  treads: 8, stands: 9, worn: 0.6,
  under: 2.6, near: 18,
  earth: 3.6, groans: 1.3,
  foot: 0.9, back: { metres: 5.2, pace: 2.6 }, rim: 2.7,
  heap: { along: 1.35, out: 1.5, gap: 1.05, middle: 0.6, high: 1.25 },
  reach: 0.95, off: 0.6,
  before: { share: 0.5, metres: 110 },
} as const
