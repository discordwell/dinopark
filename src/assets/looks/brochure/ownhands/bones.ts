import { Quaternion, Vector3 } from 'three'

/**
 * The bones of one hand, and how a pose bends them: no skin, no colour. Whoever draws a hand hangs its skin on `framesOf`; whoever holds something with it bends a `HandPose`.
 *
 * The hand's own frame, metres: the wrist at the origin, the fingers along +y, the palm looking out of +z. The right hand's thumb is on its +x; the left is the same hand turned over (x negated).
 */

/** A finger: how it spreads from the hand (radians, toward the thumb), and how far its three joints are bent toward the palm. */
export type Finger = readonly [spread: number, first: number, second: number, third: number]
/** The thumb: out from the hand, across the palm, its two joints, and how far it is rolled about its own length so that its ball looks at the fingers' (0: it looks across the palm). */
export type Thumb = readonly [out: number, across: number, second: number, third: number, roll: number]
export interface HandPose {
  readonly index: Finger
  readonly middle: Finger
  readonly ring: Finger
  readonly little: Finger
  readonly thumb: Thumb
}
export const FINGERS = ['index', 'middle', 'ring', 'little'] as const
export const DIGITS = [...FINGERS, 'thumb'] as const
export type Digit = (typeof DIGITS)[number]

/** Where each finger leaves the hand, how long its three bones are and how thick it is from its root to its tip; `gives`: how far its knuckle comes forward as it is shut, the hand's edge folding in. */
export const BONES = {
  index: { at: [0.031, 0.096, 0.001], long: [0.044, 0.027, 0.022], thick: [0.0112, 0.0098, 0.0088, 0.0074], gives: 0 },
  middle: { at: [0.0102, 0.1, -0.0015], long: [0.049, 0.031, 0.023], thick: [0.0114, 0.01, 0.009, 0.0076], gives: 0 },
  ring: { at: [-0.0106, 0.095, -0.0005], long: [0.045, 0.029, 0.022], thick: [0.0108, 0.0094, 0.0085, 0.0072], gives: 0.0025 },
  little: { at: [-0.0306, 0.084, 0.003], long: [0.035, 0.022, 0.019], thick: [0.0096, 0.0083, 0.0075, 0.0063], gives: 0.006 },
  thumb: { at: [0.0305, 0.026, 0.0105], long: [0.0455, 0.034, 0.027], thick: [0.0165, 0.0135, 0.0122, 0.0095], gives: 0 },
} as const satisfies Record<Digit, { readonly at: readonly [number, number, number]; readonly long: readonly [number, number, number]; readonly thick: readonly [number, number, number, number]; readonly gives: number }>

/** One bone as it lies: from its joint `at` along `along`, `back` out of its nail's side, `across` out of its side (along × back). */
export interface Bone {
  readonly at: Vector3
  readonly along: Vector3
  readonly back: Vector3
  readonly across: Vector3
}
/** A digit's three bones and the end of the last. The thumb's first is the one in the ball of the hand. */
export interface DigitAt { readonly bones: readonly [Bone, Bone, Bone]; readonly tip: Vector3 }

const NO_BEND = 0
/** The bones of the RIGHT hand in this pose (the left hand's have x negated). */
export function framesOf(pose: HandPose): Readonly<Record<Digit, DigitAt>> {
  const out = {} as Record<Digit, DigitAt>
  for (const name of DIGITS) {
    const b = BONES[name], at = new Vector3(...b.at), along = new Vector3(), back = new Vector3()
    let bends: readonly [number, number, number]
    if (name === 'thumb') {
      const [away, over, second, third, roll] = pose.thumb
      along.set(Math.sin(away) * Math.cos(over), Math.cos(away), Math.sin(away) * Math.sin(over))
      back.set(Math.cos(over) * 0.55 + Math.sin(over) * 0.2, 0.1, -0.85 * Math.cos(over) + Math.sin(over) * 0.1)
      back.addScaledVector(along, -back.dot(along)).normalize().applyAxisAngle(along, -roll)
      bends = [NO_BEND, second, third]
    } else {
      const [spread, first, second, third] = pose[name]
      // Bent, the fingers draw together.
      const s = spread * Math.max(0, 1 - first / 1.4)
      along.set(Math.sin(s), Math.cos(s), 0)
      back.set(0, 0, -1)
      at.z += b.gives * Math.max(0, Math.min(1, first / 1.2))
      bends = [first, second, third]
    }
    const across = new Vector3().crossVectors(along, back).normalize(), bones: Bone[] = []
    for (let k = 0; k < 3; k++) {
      const q = new Quaternion().setFromAxisAngle(across, -bends[k]!)
      along.applyQuaternion(q)
      back.applyQuaternion(q)
      bones.push({ at: at.clone(), along: along.clone(), back: back.clone(), across: across.clone() })
      at.addScaledVector(along, b.long[k]!)
    }
    out[name] = { bones: bones as unknown as DigitAt['bones'], tip: at }
  }
  return out
}

const mixOf = <T extends readonly number[]>(a: T, b: T, k: number): T => a.map((x, i) => x + (b[i]! - x) * k) as unknown as T
/** `k` of the way from one pose to another. */
export const blend = (a: HandPose, b: HandPose, k: number): HandPose =>
  k <= 0 ? a : k >= 1 ? b : { index: mixOf(a.index, b.index, k), middle: mixOf(a.middle, b.middle, k), ring: mixOf(a.ring, b.ring, k), little: mixOf(a.little, b.little, k), thumb: mixOf(a.thumb, b.thumb, k) }
