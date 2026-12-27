import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Press } from '../ink.ts'
import type { HandMesh, HandPose } from './hand.ts'
import { nearHand } from './nearHand.ts'

/**
 * The coordinating session, 2026-12-27, of the loading: "Nobody holds the round ... there is air between brass and skin in every one of the six. Thumb and forefinger have to be on it, one at each side below the rim;
 * it goes in two thirds of the way in their grip, then the ball of the thumb is on the rim and pushes it home", and of the hand: "a mitten with one hook for a finger. For this one picture it is worth a hand of its own."
 *
 * All that a hand is that loads: how it is drawn, how it is bent, and where in it a round lies. Where the hand stands before the eye follows from that and from the chamber (loading.ts).
 * Every place and way is in the LEFT hand's own frame (hand.ts): the wrist at the origin, the fingers along +y, the palm looking out of +z, the thumb on -x. Metres.
 */
export interface Grip {
  /** The hand's mesh: his left hand, whatever it does. */
  createHand(press: Press, side: 1 | -1): HandMesh
  /** Half shut on a palm of rounds, the thumb taking the next one out of them. */
  readonly keeps: HandPose
  /** A round between thumb and forefinger, one at each side of it below the rim, the other three shut on the rest. */
  readonly hold: HandPose
  /** The forefinger off it, the ball of the thumb on the rim. */
  readonly press: HandPose
  /** In `hold`: the middle of the rim's back, and the way the round's point looks, a unit long. */
  readonly rim: Vector3
  readonly point: Vector3
  /** In `press`: the place on the ball of the thumb that lies on the middle of the rim's back, and the way it pushes, a unit long. */
  readonly ball: Vector3
  readonly pushes: Vector3
  /** Where the rounds he has left lie in the shut hand, across it: how far to the little finger's side their middles are, and each one's place along the hand and before the palm; the last is the next to be taken. */
  readonly spare: { readonly x: number; readonly at: readonly (readonly [along: number, before: number])[] }
  /** Which way the fingers come to the cylinder, holding and pressing: an angle about the line of the chambers, radians, 0 from the gun's left to its right, more of it from below. */
  readonly comes: number
  readonly comesToPress: number
}

/** The hand he loads with. */
export const GRIP: Grip = nearHand

/** The hand's turn in the gun's frame when `way` of it looks along the chambers to the muzzle and its fingers come from `comes`. */
export function turnedTo(way: Vector3, comes: number): Quaternion {
  const basis = (z: Vector3, y: Vector3): Matrix4 => { const up = y.clone().addScaledVector(z, -y.dot(z)).normalize(); return new Matrix4().makeBasis(new Vector3().crossVectors(up, z), up, z) }
  return new Quaternion().setFromRotationMatrix(basis(new Vector3(0, 0, -1), new Vector3(Math.cos(comes), Math.sin(comes), 0)).multiply(basis(way.clone().normalize(), new Vector3(0, 1, 0)).transpose()))
}

/** From the back of a round's rim to its middle, as large as it is drawn in the fingers. */
export const ROUND_SIZE = 1.05
export const RIM_TO_MIDDLE = 0.0211 * ROUND_SIZE
/** A round held in `hold`, the hand's frame. */
export function heldRound(g: Grip): Matrix4 {
  const point = g.point.clone().normalize()
  return new Matrix4().compose(g.rim.clone().addScaledVector(point, RIM_TO_MIDDLE), new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), point), new Vector3(1, 1, 1))
}
