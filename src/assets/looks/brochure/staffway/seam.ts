/**
 * The keepers' tunnels as the day shows them (the owner, 2026-12-29: "The staff paths are presumably tunnels and should be drawn in the day park as such!",
 * and "covered tunnels but thinly covered"). What is behind this seam is one look of them; two are tried side by side, a.ts and b.ts, and he chooses.
 *
 * Metres. Every piece is cut about its own origin, the grass at y 0, up +y. The day looks down from the south-east at thirty degrees, always:
 * of whatever stands it sees the faces to +x and to +z of the world, and the tops.
 */
import type { Cut } from '../ink.ts'

/** A square of the park's grid, from edge to edge. */
export const SQUARE = 24
/** What a cart needs below: how wide, how high; and the slab over it: how far the highest of it stands out of the grass. Nothing of a tunnel between its two ends is higher, but for a vent to go round. */
export const BORE = { wide: 4.4, high: 3, slab: 0.4 } as const

/** `still`: as it always lies there. The other two are laid OVER that while he sets down a pen or a yard, or has the window of one open: this stretch serves it, or it ends too far off to. */
export type Lit = 'still' | 'serves' | 'tooFar'

export interface Run {
  /** The sides it goes on to, as bits: 1 to -z, 2 to +x, 4 to +z, 8 to -x. Only these six come; the rest are these, turned. 0: nothing joins it. 1: it ends here, in the middle. 5: straight, along z. 3: a bend. */
  readonly joins: 0 | 1 | 3 | 5 | 7 | 15
  /** What lies over it in this square: grass; the guests' walk, which goes on without a break (paving some 8 m broad through the square's middle, at right angles to the tunnel); the paving before a mouth, whose own piece fills the middle; or the river, which flows on over it through the whole square. */
  readonly over: 'grass' | 'walk' | 'mouth' | 'water'
  readonly lit: Lit
}

/** The door at a pen, inside its fence: 4.6 m from the fence to its middle. Its front, with the wheel, is to +z, and is always one of the two sides the day sees. */
export interface Door {
  /** Where the tunnel comes in under it from: behind it (-z), or from the side to -x or to +x. The fence is there too. */
  readonly from: 'behind' | 'left' | 'right'
  readonly lit: Lit
}

/** Where keepers and their cart go in: a square before a yard or the laboratory, its middle at the origin. The opening looks to +z, and is always one of the two sides the day sees. */
export interface Mouth {
  /** Where the yard's own gate is, 12 m from the middle, 16 m broad: before the opening (+z), or to -x or to +x of it. The paving goes up to it. */
  readonly yard: 'front' | 'left' | 'right'
  readonly lit: Lit
}

export interface Staffway {
  /** One square of it, 24 by 24 m, the tunnel from its middle to the middle of each side it goes on to. It must meet its neighbour there: what crosses the edge is the same in every piece. */
  run(m: Cut, r: Run): void
  door(m: Cut, d: Door): void
  mouth(m: Cut, d: Mouth): void
}

export const LIT: readonly Lit[] = ['still', 'serves', 'tooFar']
export const FROM: readonly Door['from'][] = ['behind', 'left', 'right']
export const YARD: readonly Mouth['yard'][] = ['front', 'left', 'right']
export const OVER: readonly Run['over'][] = ['grass', 'walk', 'mouth', 'water']
