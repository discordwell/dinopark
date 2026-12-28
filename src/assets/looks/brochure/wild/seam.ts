/**
 * R386: what lies out in the open land beside the roads of the night, and where that land ends. The rules know the bodies alone (src/core/data/wild.ts `WILD_PLACES`: what stops a body and an eye):
 * the art stands on those and draws the rest. Each place is drawn in its own frame: its foot on Y 0, its long side along X, its front +Z. What reaches over 3 metres is seen past the night's fog
 * (57 m) when it is cut as `tile.wicket` in a near-black ink: that outline is what a place is known by.
 */
import type { WildPlace } from '../../../../contract/land.ts'
import type { Cut } from '../ink.ts'

/** The most triangles of each. */
export const WILD_COST: Readonly<Record<WildPlace | 'crag' | 'wire', number>> = { head: 900, crate: 620, truck: 900, bones: 900, camp: 620, rings: 620, mast: 760, hollow: 760, house: 760, boat: 760, bus: 1500, tangle: 1400, crag: 210, wire: 140 }

export interface WildHand {
  /** One place, whole. `seed` (0 to 996): small differences between two of a kind. */
  place(m: Cut, which: WildPlace, seed: number): void
  /**
   * A length of the rock the land ends at: `long` metres along X, its face at +Z, `half` deep to each side of X, `tall` high. Many stand end to end, each at the foot of its own ground and turned a little
   * against the next, so its ends reach some 0.4 past `long`, and no two are alike. Nobody sees its back.
   */
  crag(m: Cut, long: number, half: number, tall: number, seed: number): void
  /** A bay of the reserve's own wire, `long` metres along X, `tall` high: one post at its left end, wires to the next bay's. `plate`: this one has a plate on it that gives a light back. */
  wire(m: Cut, long: number, tall: number, seed: number, plate: boolean): void
}
