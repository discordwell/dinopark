/**
 * What the night across the island draws that the park had not (R340 to R342): the jeep one gets into, the smoke over an area that has fallen,
 * a bridge that is out. One hand draws all of them (`JourneyHand`); two were tried, and ./index.ts says which the game has.
 *
 * Every piece is one `Cut` in the look's inks, in metres, its middle at x 0 and z 0 on the ground, +Z ahead of a vehicle and along a bridge.
 */
import type { Cut } from '../ink.ts'

/** A jeep as it stands or goes at night. It is seen from outside at two metres and from its driver's seat (JEEP.seat: the eye 0.44 to the left of its
 * middle as one sits, that is at x +0.44 with +Z ahead, 1.62 up and 0.2 behind it). */
export interface JeepLook {
  /** The driver's door: 0 shut, 1 standing open. */
  readonly door: 0 | 1
  /** He sits in it: nothing opaque between his eye and the road, its inside is what fills the frame's edges. */
  readonly within: boolean
  /** How many of its two lamps burn. */
  readonly lamps: 0 | 1 | 2
  /** What came to it has been at it: 0 whole, 1 struck, 2 torn open. */
  readonly struck: 0 | 1 | 2
  /** R430: the driver's door is a piece of its own (`doorLeaf`), for it moves under his hand, and there is glass in the other. */
  readonly apart?: boolean
}

export interface JourneyHand {
  /** All of the jeep but its steering wheel. 2.4 m wide, 2.1 high, 4.5 long, on its wheels. It stands beside `prop.jeep` wrecks and has to be the same make of car. */
  jeep(m: Cut, look: JeepLook): void
  /** R430: its driver's door alone, from its hinge along +X, the outside to +Z; its glass whole (0), cracked (1) or gone (2). */
  doorLeaf(m: Cut, glass: 0 | 1 | 2): void
  /** The steering wheel in its own frame: its hub at the middle, its rim in the plane z 0, about 0.42 across, facing the driver at -Z. The game sets it at WHEEL and turns it. */
  wheel(m: Cut): void
  /**
   * The smoke over an area, seen from its road three to six hundred metres off over the banks: a column that leans with the wind to +X, its foot at y 0
   * lit red from under, about 60 m wide and 170 high, flat to whoever looks along -Z (nobody goes round it). `strength` 1 a thin one, 2 a burning one, 3 the sky is full of it.
   */
  smoke(m: Cut, strength: 1 | 2 | 3): void
  /** A timber road bridge 17 m long (z -8.5 to 8.5) and 6.4 wide, its deck at y 0 and the water 2.4 under it, broken in its middle: some five metres of deck gone, what is left hanging and nobody can jump it. */
  bridge(m: Cut): void
}

/** Where the wheel's hub sits in the jeep and how it leans, radians. */
export const WHEEL = { x: 0.44, y: 1.2, z: 0.36, lean: 0.52 } as const
