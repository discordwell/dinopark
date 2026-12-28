/** What bends a two-part limb, and lays a part of it along its bone (pose.ts, beast.ts, sleeper.ts, footDown.ts). */
import * as T from 'three'

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x))
const j = Array.from({ length: 4 }, () => new T.Vector3())
/** The knee of a two-part limb from `a` to `c`, bent toward `pole`. */
export function joint(a: T.Vector3, c: T.Vector3, upper: number, lower: number, pole: T.Vector3, out: T.Vector3): void {
  const way = j[0]!.copy(c).sub(a)
  const d = Math.max(1e-4, way.length())
  way.multiplyScalar(1 / d)
  const along = clamp((upper * upper - lower * lower + d * d) / (2 * d), -upper, upper)
  const bend = Math.sqrt(Math.max(0, upper * upper - along * along))
  const toward = j[1]!.copy(pole).addScaledVector(way, -pole.dot(way))
  if (toward.lengthSq() < 1e-6) toward.set(0, 0, 1)
  toward.normalize()
  out.copy(a).addScaledVector(way, along).addScaledVector(toward, bend)
}

const lm = new T.Matrix4()
/** A part that runs down -Y of its own bone from `a` to `b`, its front toward `front`. */
export function limb(bone: T.Bone, a: T.Vector3, b: T.Vector3, front: T.Vector3): void {
  const y = j[0]!.copy(a).sub(b)
  const l = y.length()
  if (l > 1e-6) y.multiplyScalar(1 / l)
  else y.set(0, 1, 0)
  const z = j[1]!.copy(front).addScaledVector(y, -front.dot(y))
  if (z.lengthSq() < 1e-6) z.set(1, 0, 0)
  z.normalize()
  const x = j[2]!.crossVectors(y, z)
  bone.matrixWorld.copy(lm.makeBasis(x, y, z)).setPosition(a)
}
