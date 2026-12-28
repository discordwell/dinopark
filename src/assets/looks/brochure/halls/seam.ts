/**
 * R354: what the art of an area's own keepers' hall is made of. The rules know the plan alone
 * (src/core/data/halls.ts HALLS): where the solids stand, how wide the pieces are, where the thing done by hand is. The art stays inside those and draws the rest.
 *
 * A hall's frame: origin on its floor's middle, +Z to the wall its terminal stands against, +X to the LEFT of whoever faces the terminal. The terminal (keeper.terminal, with keeper.beside to its left: 3.3 wide, 4.4 high, its back on
 * the wall) is drawn elsewhere, at X 0. Its walls stand five metres high, in bays drawn by `wall`; tunnels' doors (keeper.door, 3.24 wide, a lit board over each up to 4.5) come in at any place
 * of the other three walls, so nothing of `shell` stands within three metres of those but what HALLS' `solids` say.
 */
import type { HallId } from '../../../../core/data/halls.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { Light } from '../press.ts'
import type { Cut, Press } from '../ink.ts'

export type Drawn = HallId

/** Something with moving parts: `pose(share, since)`: how far it is held, 0 to 1, and the seconds since it was done (null: it is not). */
export interface Moving {
  readonly root: AssetInstance['root']
  pose(share: number, since: number | null): void
}

export interface HallHand {
  /**
   * The floor (Y 0), the ceiling and everything fixed in it: what stands on the solids, what hangs, what is built on the terminal's own wall beside it (that wall has no door: X from 2.0 to the
   * corner on either side, 0.3 m deep at the most where no solid is). One mesh. At most 9000 triangles.
   */
  shell(m: Cut, hall: Drawn): void
  /** Its lamps, each [x, y, z, power, undefined, pool]; at most eight. `shade` 0 to 1: how far something stands over the shaft of `high`; `seconds` the clock, for one that fails now and then. */
  shellLamps(hall: Drawn, seconds: number, shade: number): readonly Light[]
  /** Four metres of its wall, X -2 to 2, five high, its face at Z 0 and no more than 0.25 out from it; one bay meets the next. At most 260 triangles. */
  wall(m: Cut, hall: Drawn): void
  /** Its pieces (HALLS' `pieces` by `own`), each with its back on the wall at Z 0, its front +Z, inside its `wide` and `deep`. At most 1600 triangles. */
  /** `gone`: what he has taken off it, a bit for each (R433: the hatchery's bottles). */
  piece(m: Cut, hall: Drawn, own: number, gone?: number): void
  /** The lamps of a piece, if it has any (one at the most). */
  pieceLamps(hall: Drawn, own: number): readonly Light[]
  /**
   * The thing done by hand (HALLS' `work`), in the hall's own frame and at its own place there, with whatever it sets going: the lever or cord under his hand, the grain in the glass, the shaft's
   * louvres, the rail's load, what hangs beyond the bars. The hand is at `hand.high` over the floor and `hand.out` before it. At most 5000 triangles and eight meshes.
   */
  thing(press: Press, hall: Drawn): Moving
  /** Its lamps, by how far it is held and since when it is done. */
  thingLamps(hall: Drawn, share: number, since: number | null): readonly Light[]
  /** What comes and leans over the grate at the top of the shaft of `high` and looks down: a flat dark shape seen from below, its origin the middle of the grate, lying in the plane Y 0. At most 60 triangles. */
  looks(m: Cut): void
}
