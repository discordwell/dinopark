import { Matrix4, Quaternion, Vector3 } from 'three'
import type { HandPose } from './bones.ts'
import { FOUND } from './found.ts'

/**
 * How a hand has hold of a thing: where its wrist is and how it is turned in the thing's own frame, and how every joint is bent. None of it is guessed: tools/look/close.ts closes the drawn hand on the drawn thing until
 * the balls of the fingers lie on it and nothing is in anything, and writes what it found to found.ts. Whoever cuts a thing or the hand anew runs it again.
 */
export interface Hold { readonly at: Vector3; readonly turn: Quaternion; readonly pose: HandPose }
export type HoldName = keyof typeof FOUND

const ONE = new Vector3(1, 1, 1)
const made = new Map<string, Hold>()
/** The hold of that name, as it was found. */
export function hold(name: HoldName): Hold {
  let h = made.get(name)
  if (h === undefined) {
    const { at, turn, pose } = FOUND[name] as { readonly at: readonly [number, number, number]; readonly turn: readonly [number, number, number, number]; readonly pose: HandPose }
    made.set(name, (h = { at: new Vector3(...at), turn: new Quaternion(...turn).normalize(), pose }))
  }
  return h
}
/** The same hand a moment before it shuts or after it lets go: the fingers flat over the thing, the thumb as it was, which slides off by itself. So it comes and goes the way its fingers point. */
export const opened = (p: HandPose): HandPose => {
  const flat = ([s]: HandPose['index']): HandPose['index'] => [s, -0.04, 0.14, 0.08]
  return { index: flat(p.index), middle: flat(p.middle), ring: flat(p.ring), little: flat(p.little), thumb: p.thumb }
}
/** Where the thing is in the hand's own frame, held so. */
export const inHand = (h: Hold): Matrix4 => new Matrix4().compose(h.at, h.turn, ONE).invert()
/** Where the wrist is with the thing standing at `thing`. */
export const wristAt = (h: Hold, thing: Matrix4): { readonly at: Vector3; readonly turn: Quaternion; readonly pose: HandPose } => ({ at: h.at.clone().applyMatrix4(thing), turn: new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(thing)).multiply(h.turn), pose: h.pose })
/** The same hold in his other hand: the thing turned over from left to right. */
export const mirrored = (h: Hold): Hold => ({ at: new Vector3(-h.at.x, h.at.y, h.at.z), turn: new Quaternion(h.turn.x, -h.turn.y, -h.turn.z, h.turn.w), pose: h.pose })

/** The turn that brings two ways of a thing to two ways of the world, the first exactly. */
export function turnedSo(a0: Vector3, b0: Vector3, a: Vector3, b: Vector3): Quaternion {
  const basis = (y: Vector3, side: Vector3): Matrix4 => { const u = y.clone().normalize(), s = side.clone().addScaledVector(u, -side.dot(u)).normalize(); return new Matrix4().makeBasis(s, u, new Vector3().crossVectors(s, u)) }
  return new Quaternion().setFromRotationMatrix(basis(a, b).multiply(basis(a0, b0).transpose()))
}
