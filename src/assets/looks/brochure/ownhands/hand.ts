import { Matrix4, Vector3 } from 'three'
import type { HandPose } from './bones.ts'

export { blend, DIGITS, type Digit, type Finger, type HandPose } from './bones.ts'
export type { HandMesh } from './skin.ts'

/**
 * lane/no-screen, 2026-12-22 (R237): how your hands are bent, by numbers: a hand goes from open to closed through everything between.
 *
 * The hand's own frame: the wrist at the origin, the fingers along +y, the palm looking out of +z. The right hand's thumb is on
 * its +x; the left is the same hand turned over (x negated).
 */

export const HAND = {
  /** Lying open and a little curled, as a hand is when nothing asks it of it. */
  rest: { index: [0.06, 0.35, 0.45, 0.25], middle: [0, 0.42, 0.5, 0.3], ring: [-0.04, 0.48, 0.55, 0.3], little: [-0.1, 0.52, 0.55, 0.3], thumb: [0.75, 0.35, 0.3, 0.2, 0] },
  /** Gone out toward a thing: the fingers spread, not quite straight. */
  open: { index: [0.17, 0.12, 0.24, 0.14], middle: [0.03, 0.05, 0.2, 0.12], ring: [-0.1, 0.12, 0.27, 0.15], little: [-0.25, 0.2, 0.36, 0.18], thumb: [1.0, 0.1, 0.12, 0.05, 0] },
  /** Hooked over a thick bar. */
  hook: { index: [0.05, 0.75, 0.85, 0.45], middle: [0, 0.78, 0.9, 0.5], ring: [-0.03, 0.8, 0.95, 0.5], little: [-0.08, 0.82, 0.95, 0.5], thumb: [0.9, 0.5, 0.35, 0.2, 0] },
  /** Shut round something thin: a rim, a rail. */
  fist: { index: [0.02, 1.32, 1.72, 1.05], middle: [0, 1.36, 1.72, 1.05], ring: [-0.02, 1.4, 1.7, 1.05], little: [-0.05, 1.42, 1.62, 1.0], thumb: [0.5, 1.05, 0.6, 0.5, 0] },
  /** One finger out. */
  point: { index: [0.05, 0.12, 0.16, 0.08], middle: [0, 1.0, 1.4, 0.8], ring: [-0.02, 1.15, 1.45, 0.85], little: [-0.05, 1.2, 1.4, 0.85], thumb: [0.55, 0.9, 0.6, 0.4, 0] },
  /** A palm held up with small things in it: a shallow cup. */
  cup: { index: [0.03, 0.3, 0.42, 0.3], middle: [0, 0.34, 0.45, 0.32], ring: [-0.03, 0.4, 0.5, 0.34], little: [-0.08, 0.5, 0.55, 0.36], thumb: [0.72, 0.3, 0.25, 0.2, 0] },
  /** Thumb and first finger together, on something the size of a round. */
  pinch: { index: [0.0, 0.75, 0.75, 0.35], middle: [0, 0.85, 0.9, 0.45], ring: [-0.03, 0.95, 1.05, 0.5], little: [-0.08, 1.0, 1.1, 0.5], thumb: [0.55, 0.95, 0.35, 0.25, 0] },
  /** Laid along the cylinder. */
  lays: { index: [0.03, 0.22, 0.3, 0.2], middle: [0, 0.24, 0.32, 0.2], ring: [-0.03, 0.26, 0.34, 0.22], little: [-0.08, 0.3, 0.36, 0.24], thumb: [0.42, -0.2, 0.1, 0.05, 0] },
  /** Flat and stiff, the thumb along it: to strike with. */
  flat: { index: [0.01, 0.05, 0.1, 0.06], middle: [0, 0.04, 0.1, 0.06], ring: [-0.01, 0.06, 0.12, 0.08], little: [-0.03, 0.1, 0.14, 0.1], thumb: [0.12, 0.1, 0.1, 0.05, 0] },
  /** Round a revolver's grip, the first finger inside the guard. */
  grip: { index: [0.06, 0.38, 0.85, 0.5], middle: [0, 1.12, 1.35, 0.8], ring: [0, 1.16, 1.38, 0.8], little: [-0.02, 1.18, 1.35, 0.8], thumb: [0.35, 1.02, 0.28, 0.12, 0] },
  /** The other hand, shut over the first. */
  over: { index: [0.02, 0.95, 1.05, 0.6], middle: [0, 1.0, 1.1, 0.6], ring: [0, 1.04, 1.12, 0.6], little: [-0.03, 1.08, 1.1, 0.6], thumb: [0.3, 0.75, 0.2, 0.1, 0] },
  /** R433: round a bottle as thick as a wrist. */
  bottle: { index: [0.06, 0.5, 0.62, 0.4], middle: [0, 0.54, 0.64, 0.42], ring: [-0.03, 0.58, 0.66, 0.42], little: [-0.08, 0.62, 0.66, 0.42], thumb: [0.85, 0.6, 0.4, 0.25, 0] },
} as const satisfies Record<string, HandPose>

export const SKIN = { light: '#dcb8a2', skin: '#bb917c', joint: '#8d6354', nail: '#ecd3c2', palm: '#caa38e' } as const

/** The matrix that stands a hand with its fingers along `along` and its palm toward `palm`, its wrist at `wrist`. */
export function handFrame(wrist: Vector3, along: Vector3, palm: Vector3, into = new Matrix4()): Matrix4 {
  const fy = along.clone().normalize()
  const fz = palm.clone().addScaledVector(fy, -palm.dot(fy)).normalize()
  const fx = new Vector3().crossVectors(fy, fz)
  return into.makeBasis(fx, fy, fz).setPosition(wrist)
}
