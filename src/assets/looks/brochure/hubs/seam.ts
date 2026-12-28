/**
 * R448: what stands beside a hall's terminal, by the kind of its zone (src/core/data/hubs.ts says what, in three plans, and three things of which one is wrong tonight). The owner, 2026-12-27: "At least one zone hub should have
 * there be an incubator right next to the terminal. Each zone hub can be a bit unique, or at least change slightly based on what kind of zone it."
 *
 * The frame is the terminal's (assets/keeper.terminal.ts): the wall at Z -0.70, whoever stands there at +Z looking to -Z, so -X is on his left. The terminal's casing takes X -0.15 to 0.58, the little town gate X 0.62 to 1.68.
 *
 * THE CORNER: X -1.62 to -0.40, Z -0.70 to 0.34, from the floor up to 4.3 m; over 2.0 m it may go on to X -0.2, and over 2.5 m over the terminal to X 1.6 (nothing lower than that there, and nothing before Z -0.2).
 * Between X -0.40 and -0.15 his arm goes in behind the casing, at 1.0 to 1.5 m: nothing there.
 *
 * WHAT HE SEES OF IT. He comes up to it across a dark hall, from some ten metres: it is a shape and a light. Then he stands before the terminal nine seconds, his eyes at (0, 1.68, 0.92) and leaning in to (0, 1.58, 0.62), looking at (0.1, 1.33, 0) with
 * a frame 52 degrees high and 82 wide: of the corner he has X -1.1 to -0.4 between 1.0 and 2.0 m high, close, at the left edge of his picture, and its light on his sleeve.
 */
import type { Object3D } from 'three'
import type { Light } from '../press.ts'
import type { Cut, Press } from '../ink.ts'

export type Third = 0 | 1 | 2

/** What moves by itself: `pose` by the clock's seconds. */
export interface Moves {
  readonly root: Object3D
  pose(seconds: number): void
}

export interface Corner {
  /** All of it that stands still, one mesh, at most 1500 triangles. */
  still(m: Cut, plan: Third, wrong: Third): void
  /** What of it moves, slowly, or once in some seconds: at most two meshes, 300 triangles. Null: nothing. */
  moves(press: Press, plan: Third, wrong: Third): Moves | null
  /** Its lamp, or two at the most; none is a choice too: the terminal's green reaches it. Colours go by pool: `brood` warm orange, `ember` a dull red-orange, `hall` a warm bulb, `cold` and `tube` a blue-white tube. */
  lamps(plan: Third, wrong: Third, seconds: number): readonly Light[]
}
