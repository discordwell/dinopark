import { Vector3 } from 'three'
import type { Grip } from './grip.ts'
import { createHand, HAND } from './hand.ts'

/** His left hand at the loading (grip.ts), as it was on 2026-12-27 before anybody held a round: the thumb and the finger stand off it. */
export const own: Grip = {
  createHand: (press, side) => createHand(press, side),
  keeps: HAND.keeps,
  hold: HAND.hold,
  press: HAND.press,
  rim: new Vector3(-0.0317, 0.1415, 0.0437),
  point: new Vector3(-Math.sin(0.2), 0, Math.cos(0.2)),
  ball: new Vector3(-0.0312, 0.1261, 0.0447),
  pushes: new Vector3(-Math.sin(0.2), 0, Math.cos(0.2)),
  comes: -0.75,
  comesToPress: -0.75,
}
