/**
 * The keepers' tunnels as the day shows them (the owner, 2026-12-29: "it should look like a tunnel and you can build something on top of it! The point of having a tunnel is that
 * you can do that! we can have like things showing a little bit of light where there isn't"). What is behind this seam is how they look: one sees down into them through a roof of glass (inside.ts).
 *
 * Metres. Every piece is cut about its own origin, the grass at y 0, up +y. The day looks down from the south-east at thirty degrees, always:
 * of whatever stands it sees the faces to +x and to +z of the world, and the tops.
 */
import type { Cut } from '../ink.ts'

/** A square of the park's grid, from edge to edge. */
export const SQUARE = 24
/** What a cart needs below: how wide, how high; and the slab over it: how far the highest of it stands out of the grass. Nothing of a tunnel between its two ends is higher, but for a vent to go round. */
export const BORE = { wide: 4.4, high: 3, slab: 0.4 } as const

/** `still`: as it always lies there. The other two are laid OVER all there is, houses too, while he sets down a pen or a yard, or has the window of one open: this stretch serves it, or it ends too far off to. For these `sky` says nothing. */
export type Lit = 'still' | 'serves' | 'tooFar'

/** Metres of an arm from the square's middle, from where to where; 12 is the square's edge, and 4 where a walk's paving ends. Null: all of it is under something. */
export type Open = readonly [from: 0 | 4 | 6, to: 6 | 12] | null
export type Sky = readonly [Open, Open, Open, Open]
export const WHOLE: Open = [0, 12]
export const OPENS: readonly Open[] = [WHOLE, [4, 12], [6, 12], [0, 6], null]
export const ALL_SKY: Sky = [WHOLE, WHOLE, WHOLE, WHOLE]

/** How many quarters of a turn a piece lies turned in the park, about its own middle: what lies deep must know from which side it is seen (under.ts). Nothing else needs it. */
export type Quarter = 0 | 1 | 2 | 3

export interface Run {
  /** The sides it goes on to, as bits: 1 to -z, 2 to +x, 4 to +z, 8 to -x. Only these six come; the rest are these, turned. 0: nothing joins it. 1: it ends here, in the middle. 5: straight, along z. 3: a bend. */
  readonly joins: 0 | 1 | 3 | 5 | 7 | 15
  /** What the ground is that it lies under: grass; the paving before a mouth, whose own piece fills the middle; or the river, which flows on over it through the whole square. */
  readonly over: 'grass' | 'mouth' | 'water'
  /**
   * What of each arm lies open to the sky: to -z, +x, +z and -x, as the bits of `joins` are. Where a walk, a house, a bed of flowers or a stall stands on it nothing of the tunnel shows; it runs up to
   * that, goes on under it, and comes out in line. The middle shows where every arm there is begins at 0. Of an arm that is not there nothing is said ([0, 12]).
   */
  readonly sky: Sky
  readonly lit: Lit
  readonly turn: Quarter
  /** The arms, as the bits of `joins`, that go in under a pen's fence at the square's edge: the fence stands on the lawn there, and the door is 4.6 m behind it. */
  readonly fence: number
  /** The arms, as the bits of `joins`, that lie open to the square's edge and are closed beyond it: by a house, a river, the paving before a mouth, or a pen. All other open arms go on there. */
  readonly ends: number
  /** One of four, by the place: for what must not look the same on every square. What crosses an edge stays the same in all. */
  readonly pick: Quarter
  /** Seen with the whole zoo: only what tells where it runs, without floor, lamps and glass one sees through. */
  readonly far: boolean
}

/** The door at a pen, inside its fence: 4.6 m from the fence to its middle. Its front, with the wheel, is to +z, and is always one of the two sides the day sees. */
export interface Door {
  /** Where the tunnel comes in under it from: behind it (-z), or from the side to -x or to +x. The fence is there too. */
  readonly from: 'behind' | 'left' | 'right'
  readonly lit: Lit
  readonly turn: Quarter
}

/** Where keepers and their cart go in: a square before a yard or the laboratory, its middle at the origin. The opening looks to +z, and is always one of the two sides the day sees. */
export interface Mouth {
  /** Where the yard's own gate is, 12 m from the middle, 16 m broad: before the opening (+z), or to -x or to +x of it. The paving goes up to it. */
  readonly yard: 'front' | 'left' | 'right'
  readonly lit: Lit
  readonly turn: Quarter
}

export interface Staffway {
  /** One square of it, 24 by 24 m, the tunnel from its middle to the middle of each side it goes on to. It must meet its neighbour there: what crosses the edge is the same in every piece. */
  run(m: Cut, r: Run): void
  /** The panes of its roof, which one sees through: `tile.pane` a tint, `tile.glint` nearly white where the light lies on it. Whatever is in `run` and nearer to the eye hides them. Not asked for from afar. */
  glass(m: Cut, r: Run): void
  door(m: Cut, d: Door): void
  mouth(m: Cut, d: Mouth): void
  /** What a keeper goes with below, its foot at the origin and its front to +z. */
  cart(m: Cut): void
  /** Metres to either side of its middle line where the meadow grows nothing of its own. */
  readonly bare: number
  /** How deep its floor lies, and how far to the side away from the eye they walk on it: the near edge hides the rest. */
  readonly floor: { readonly deep: number; readonly aside: number }
}

export const LIT: readonly Lit[] = ['still', 'serves', 'tooFar']
export const FROM: readonly Door['from'][] = ['behind', 'left', 'right']
export const YARD: readonly Mouth['yard'][] = ['front', 'left', 'right']
export const OVER: readonly Run['over'][] = ['grass', 'mouth', 'water']
