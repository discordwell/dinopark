/**
 * R402, the high land's own way to its keepers' hall (src/core/data/chair.ts): what is drawn of it beside the gondola's own pieces (gondola/night.ts: its station, its towers, its cabins). It is night and it rains.
 * Metres, +Y up. The measures are the rules' and hold to the centimetre; a piece is lit by its own lamps and nothing else.
 */
import { CABIN } from '../../../../core/data/ownNight.ts'
import { CHAIR_HANDS, LIFT } from '../../../../core/data/chair.ts'
import type { LineInks } from '../gondola/seam.ts'
import type { Cut } from '../ink.ts'
import type { Light } from '../press.ts'

/** In the cabin's frame: the middle of its floor at the origin, +Z the way it goes, +X its door. Its sides stand at x 1.05 and z 1.45 and are 1.04 high (CABIN). */
export const WORKS = { half: CABIN.half, side: CABIN.side, hands: CHAIR_HANDS } as const
export const HOUSE = LIFT.shaft

/** The house over the shaft, about the middle of the shaft on the ground. `wheel`: where the pole of the last wheel stands, about 2.3 from that; `floor` how high a cabin's floor comes in over the ground, `cable` the cable over it. */
export interface HouseAt { readonly wheel: readonly [x: number, z: number]; readonly floor: number; readonly cable: number; readonly inks: LineInks }

export interface LiftHand {
  /**
   * What is fixed in the cabin, along the inside of its front and its back: at the front the brake's quadrant round HANDS.brake (x 0.42, its lever is `brake`), and the lamp's bracket with the lamp hung from it at HANDS.lamp
   * (x -0.5, y 1.62): `lit` it burns, or it is a dark glass. At the back the housing the crank turns in, round HANDS.crank (y 1.06). Nothing stands farther in than z 0.95 from the middle, and nothing over the front side but
   * the lamp and its bracket, no wider than 0.12: he looks out over it. At most 500 triangles.
   */
  works(m: Cut, lit: boolean): void
  worksLamps(lit: boolean): readonly Light[]
  /** The brake's lever, its foot's axle at the origin along X, 0.62 long up from there, its grip a hand wide across. Turned about its axle by the game. At most 90. */
  brake(m: Cut): void
  /** The crank: a wheel or an arm in the plane Z 0, its axle at the origin along Z, its grip 0.3 out from it. Turned about its axle by the game. At most 140. */
  crank(m: Cut): void
  /**
   * The house over the shaft: X and Z -2.55 to 2.55, walls of bars 3.1 high with no gate in them, seen through; its roof is open in the middle, 4.4 square, for a cabin comes in over the walls and is let down through it. In its floor
   * the shaft, 3.5 square, with a kerb, and darkness in it 0.3 under the ground, which hides all below. Beside it the pole with the last wheel, as large as a station's (gondola/night.ts). One lamp. At most 1400.
   */
  house(m: Cut, at: HouseAt): void
  houseLamps(at: HouseAt): readonly Light[]
  /** The shaft from the ground (Y 0) down to the ceiling of the hall (Y -long): 3.5 square inside, wet stone, rungs nobody uses, a guide rail at each of two sides that a cabin's sides run by. Open at both ends. At most 260. */
  well(m: Cut, long: number): void
}
