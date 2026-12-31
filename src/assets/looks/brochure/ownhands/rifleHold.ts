import { Quaternion, Vector3 } from 'three'
import type { HandPose } from './hand.ts'

/**
 * How his left hand has hold of the rifle's magazine as he looks how much is in it. The coordinating session, 2026-12-27: "the rifle's magazine as you did the revolver's rounds: the hand holds what it carries." Its palm lies on
 * the magazine's left side, the fingers go round the front of it onto its right side, the thumb is on the left one, and his wrist is under it, so that its narrow back with the slot is toward his eye. Until then a pinch hung in
 * the air near it. Found by search over the joints on the skin as it is drawn: every pad and the palm within a millimetre of the steel and none in it (rifleHold.test.ts).
 */
export const MAGAZINE_HOLD: { readonly pose: HandPose; /** Where the magazine lies in the hand's own frame (hand.ts), its middle, and how it is turned. */ readonly at: Vector3; readonly turn: Quaternion } = {
  pose: { index: [0.05, 0.345, 1.026, 1.056], middle: [0, 0.497, 1.567, 0.869], ring: [-0.03, 0.635, 1.433, 0.963], little: [-0.08, 0.773, 1.053, 0.839], thumb: [0.256, -0.21, 0.233, -0.06, 0] },
  at: new Vector3(-0.0314, 0.0921, 0.035),
  // Its right side out of the palm, its back to the wrist, its top to the thumb; and the hand turned up along it by half a radian and a little. The thumb lies forward along its side: up it, its end was in the receiver.
  turn: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -0.55).multiply(new Quaternion(0.5, -0.5, 0.5, 0.5)),
}
/** The magazine as it is cut (rifle.ts), in its own frame: its body and the plate under it, half as wide, high and deep as they are. */
export const MAGAZINE_CUT = { body: [0.01175, 0.064, 0.029], plate: [0.014, 0.0045, 0.032], under: -0.068 } as const

/** Where the wrist is, and how it is turned, with the magazine held there. */
export function wristOn(at: Vector3, turn: Quaternion): { readonly at: Vector3; readonly turn: Quaternion } {
  const wrist = turn.clone().multiply(MAGAZINE_HOLD.turn.clone().invert())
  return { at: at.clone().sub(MAGAZINE_HOLD.at.clone().applyQuaternion(wrist)), turn: wrist }
}

/**
 * And how it lies under the fore-end the rest of the time: the palm under the wood, the fingers slantwise up its right side, the thumb up its left, the wrist lower and nearer to him. Found the same way: until 2026-12-27 his
 * fingers were 18 mm in the wood. Where the wrist is in the gun's own frame, and how the hand is turned in it.
 */
export const FORE_HOLD: { readonly pose: HandPose; readonly at: Vector3; readonly turn: Quaternion } = {
  pose: { index: [0.05, 0.175, 0.7667, 0.3031], middle: [0, 0.35, 1.1667, 0.8594], ring: [-0.03, 0.55, 1.1667, 0.7984], little: [-0.08, 0.675, 1.0333, 0.4125], thumb: [0.65, 0.2169, 0.2333, 0.2615, 0] },
  at: new Vector3(-0.0662, -0.0016, -0.1968),
  turn: new Quaternion(-0.6418, -0.2967, -0.2997, 0.6404).normalize(),
}

/** His hand is at it by so much of the way out, and only then it leaves its well. */
export const COMES_TO_IT = 0.3
