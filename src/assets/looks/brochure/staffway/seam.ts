/**
 * The keepers' tunnels as the day shows them (R465, the owner, 2026-12-30: "The point behind, the reason that you have a tunnel, is that you can go under something"). On the ground there is
 * a yard's arch, a round door in a pen and a grate here and there in the grass, and the ground over a tunnel is any ground. What lies below is seen with "Show tunnels" alone (bore.ts).
 *
 * Metres. Every piece is cut about its own origin, the grass at y 0, up +y. The day looks down from the south-east at thirty degrees, always:
 * of whatever stands it sees the faces to +x and to +z of the world, and the tops.
 */
/** How many quarters of a turn a piece lies turned in the park, about its own middle: what lies deep must know from which side it is seen. */
export type Quarter = 0 | 1 | 2 | 3
/** The sides a square of tunnel goes on to, as bits: 1 to -z, 2 to +x, 4 to +z, 8 to -x. Only these six come; the rest are these, turned. 1: it ends here, in the middle. 5: straight, along z. 3: a bend. */
export type Joins = 0 | 1 | 3 | 5 | 7 | 15
/** `there`: as it is dug. The other two are of what would be dug with the thing in the hand: it serves, or it ends too far off to. */
export type Dug = 'there' | 'serves' | 'tooFar'

/** The door at a pen, inside its fence: 4.6 m from the fence to its middle. Its front is to +z, and is always one of the two sides the day sees. */
export interface Door {
  /** Where the tunnel comes in under it from: behind it (-z), or from the side to -x or to +x. The fence is there too. */
  readonly from: 'behind' | 'left' | 'right'
  readonly turn: Quarter
}

/** Where keepers and their cart go in: a square before a yard or the laboratory, its middle at the origin. The opening looks to +z, and is always one of the two sides the day sees. */
export interface Mouth {
  /** Where the yard's own gate is, 12 m from the middle, 16 m broad: before the opening (+z), or to -x or to +x of it. The paving goes up to it. */
  readonly yard: 'front' | 'left' | 'right'
  readonly turn: Quarter
}

export const DUG: readonly Dug[] = ['there', 'serves', 'tooFar']
export const FROM: readonly Door['from'][] = ['behind', 'left', 'right']
export const YARD: readonly Mouth['yard'][] = ['front', 'left', 'right']
