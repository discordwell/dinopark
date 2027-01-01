/**
 * R402: an area's own way down to its keepers' hall (src/core/data/waysIn.ts): what each piece is, its frame and what the rules know of it. Metres, +Y up. The three ways:
 *   feed  under the boards of the barn at the stables, where the feed goes: one stands upright, the boards close over one's head
 *   nest  the burrow under the mother's nest at the hatchery: warm, dark, lived in; one goes on one's knees the whole way
 *   nets  planks on brackets along the face of the gorge at the cliffs: rock at one hand, a net at the other and past it nothing
 * It is night. What lights a piece are its own lamps (`lamps`) and nothing else, and the darkness between two of them is part of it.
 */
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { WayBelow, WayIn } from '../../../../core/data/waysIn.ts'
import type { Cut, Press } from '../ink.ts'
import type { Light } from '../press.ts'

export { WAY_SHAPE } from '../../../../core/data/waysIn.ts'

/** Something with a part that moves: `pose(share)` 0 to 1, `seconds` a clock for what breathes. */
export interface Posed {
  readonly root: AssetInstance['root']
  pose(share: number, seconds: number): void
}

export interface WayHand {
  /**
   * Four metres of the passage, X -2 to 2, its floor at Y 0, 3.2 wide inside (Z -1.6 to 1.6: a body goes from -1.25 to 1.25, so nothing stands farther in than that from either side), as high inside as
   * WAY_SHAPE says. One bay meets the next at X -2 and 2 with no gap in floor, wall or roof. `kind` 0, 1, 2: plain, differing, one after another; 3: where something may happen, below.
   *   feed  3: a board and a half of the roof is gone from X -0.6 to 0.6, straw hangs down through it, and a head can come down there. Over the boards it is a hand's width of air and then darkness (a
   *         hunter walks there: its feet are at Y 2.4, drawn by the game). The gaps between the boards are open: one sees through.
   *   nest  3: a hollow in the straw along the wall at Z -1.2, X -0.7 to 0.7, where the small ones lie (`heap`)
   *   nets  the rock is at Z -1.6, the net at Z 1.6 from the planks to the beam. 3: a beam across at 2.7 with claw marks, where they hang (`sleeper`)
   * At most 900 triangles.
   */
  bay(m: Cut, way: WayBelow, kind: number): void
  /** The square where the passage turns, X and Z -1.6 to 1.6: come into along +X, left toward +Z (`left` false: toward -Z). For nets the rock is on the inside of the turn, the net on the two outer sides. At most 900. */
  corner(m: Cut, way: WayBelow, toPlusZ: boolean): void
  /**
   * Its outer end, under the mouth. The passage comes to it at +Z 1.5 (open there, 3.2 wide); it is a small place X -2 to 2, Z -2.7 to 1.5. He stands free from Z -0.4 on. Over its middle a well goes up from the
   * roof to Y 6, 1.3 square inside, which he comes down in and looks at on his way. feed: the end of the chute, a heap of grain and straw that fills Z -2.7 to -0.55, and in the well its polished boards.
   * nest: a slope of straw and quilt up into the well. nets: iron rungs in the rock (at X 0, Z -0.62, from Y 0.3 to 6), and the net at one side of the well. At most 2200 triangles.
   */
  foot(m: Cut, way: WayBelow): void
  /** The far side of the gorge as one sees it through the net from a bay of `nets`: a strip X -2 to 2 that stands from Z 9 to 60 beyond the net and Y -26 to 14: ledges, the sea at the bottom, a few hanging nets. It meets itself at X -2 and 2. At most 260. */
  beyond(m: Cut): void
  /** The lamps of a bay (by kind), of the corner and of the foot: at most one each, many with none. `flash` 0 to 1: how far lightning stands over the gorge now (nets alone: it is what shows it). */
  lamps(way: WayBelow, piece: 'bay' | 'corner' | 'foot', kind: number, seconds: number, flash: number): readonly Light[]
  /**
   * The mouth above ground, in place of a hatch: X -2 to 2 against its back (Z -1.8 to -1.1), and in front of that to Z 0.9; its opening in the middle, 1.2 wide, X and Z -0.6 to 0.6 at the ground, with darkness in it.
   * share 0 it is shut, 1 it stands open; `loose` 0 to 1: how far he has worked it loose. The hand is at WAY_SHAPE's `handle`.
   *   feed  a manger against the stall's wall, a trap of boards in its bottom with a rope to pull it by. It is found by one who knows nothing: straw trodden toward it, light in its cracks
   *   nest  a hump of straw with a quilt over a wicker hoop: the quilt's edge is lifted, a warm red light under it
   *   nets  a low grille of bars in a surround of rock and concrete, a bolt drawn aside, cold air
   * At most 1500 triangles.
   */
  mouth(press: Press, way: WayBelow): { readonly root: AssetInstance['root']; pose(loose: number, open: number): void }
  mouthLamps(way: WayBelow): readonly Light[]
  /** The hall's end of the way, in place of a steel door: a frame 3.24 wide and 4.5 high in the hall's wall (its face at Z 0, front +Z into the hall), with a way through 2.32 wide and, over it, the way's own sign lit from below; and in it what hangs there and is pushed aside: feed leather strips, nest a quilt, nets a grille on rollers. share 0 shut, 1 open. At most 800. */
  door(press: Press, way: WayBelow): Posed
  doorLamps(way: WayBelow): readonly Light[]
  /** What stands by the area's house to show the way: a board on two posts, 3 wide, its top at 4.6, both faces the same picture with no word: feed a sack and a chute, nest an egg in a nest, nets a net with a wing. It is known from a hundred metres by its shape and two colours, lit by its own two lamps. At most 420. */
  sign(m: Cut, way: WayIn, /** It stands at the way itself, with the keepers' words under the picture; drawn at this scale. Absent: on the way to it. */ at?: number): void
  signLamps(way: WayIn): readonly Light[]
  /** nest: three small ones of one kind asleep in a heap, 1.2 across: share 0 asleep and breathing; 0.5 one has its head up and looks along +X; 1 all are up. `kind` 0 a frilled one, 1 a plated one, 2 a long-necked one, 3 a runner. At most 1300 triangles. */
  heap(press: Press, kind: number): Posed
  /** nest: one that is left: 0 its shells broken, 1 whole, an egg rolled out of it. At most 500 triangles. */
  left(press: Press, which: number): Posed
  /** nets: one that hangs asleep head down from a beam, its feet at Y 0, its head at -1.5, wings folded round it: to be taken for sacking. share 0 asleep, 0.5 its head is turned and an eye is open, 1 its wings are half out and its beak open. At most 900 triangles. */
  sleeper(press: Press): Posed
}
