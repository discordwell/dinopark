/**
 * R448, R449: what the art of a later zone's small room is made of. The rules know its plan alone (src/core/data/laterHalls.ts `LATER`): how large it is, where its solids stand, how wide its one piece is. The art stays inside those
 * and draws the rest.
 *
 * The frame is a hall's (../seam.ts): origin on its floor's middle, +Z to the wall its terminal stands against, +X to the LEFT of whoever faces the terminal. The terminal (keeper.terminal, with keeper.beside to its left: 3.3 wide, 4.4
 * high, its back on the wall) is drawn elsewhere, at X 0. The walls are drawn elsewhere too, five metres high, by the kind of zone he is in, which need not be this room's own: so the room is told by its middle and by its light. Tunnels'
 * doors (keeper.door, 3.24 wide, a lit board over each up to 4.5) come in at any place of the other three walls: nothing of `shell` stands within two metres of those, below 4.6, but what the plan's solids say.
 */
import type { Object3D } from 'three'
import type { Cut, Press, V } from '../../ink.ts'
import type { Light } from '../../press.ts'
import type { Moving } from '../seam.ts'

export interface LaterRoom {
  /**
   * The floor (Y 0), the ceiling (Y 5, or higher with its own sides) and everything fixed in it: what stands on the plan's solids, what hangs, what is built on the terminal's own wall beside it (that wall has no door: X from 2.0 to
   * the corner on either side, 0.3 m deep at the most). One mesh, at most 5000 triangles.
   */
  shell(m: Cut): void
  /** Its lamps, each [x, y, z, power, undefined, pool]; at most five. `seconds` the clock, for one that fails now and then. */
  lamps(seconds: number): readonly Light[]
  /** Its one piece against a wall (the plan's `pieces`), its back on the wall at Z 0, its front +Z, inside its `wide` and `deep`, no higher than 3.2. At most 1200 triangles. */
  piece(m: Cut): void
  /** The lamp of that piece, if it has one. */
  readonly pieceLamps?: readonly Light[]
  /**
   * Where the plan has `work`: what is done by hand, in the room's own frame and at its own place there, with whatever it sets going: the lever, cord, catch or switch under his hand (the hand is at `hand.high` over the floor and
   * `hand.out` before `at`, the way `turn` looks), and the wheel, the drum, the gate or the target. `pose(share, since)`: how far it is held, 0 to 1, and the seconds since it was done (null: it is not). A `drum` runs for
   * HALL_WORK.runs.drum seconds and stands again. What moves here is not in `shell`. At most 2500 triangles and six meshes.
   */
  thing?(press: Press): Moving
  /** Its lamps, by how far it is held and since when it is done; at most one. */
  thingLamps?(share: number, since: number | null): readonly Light[]
  /** The one thing in it that goes on by itself: a mesh of at most 500 triangles about its own origin, where that stands in the room, and what the clock does to it. */
  readonly stirs?: { readonly at: V; draw(m: Cut): void; pose(it: Object3D, seconds: number): void }
}
