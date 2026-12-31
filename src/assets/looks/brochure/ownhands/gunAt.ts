import { Vector3 } from 'three'
import { BONES, framesOf } from './bones.ts'
import { hold } from './hold.ts'
import { CRANE, CYLINDER, ROD } from './revolver.ts'

/**
 * The revolver as plain solids in its own frame, with the hand on its grip: how far a point is outside each, metres. For whoever asks quickly and roughly whether an arm or a wall is in it (drawnIn.test.ts,
 * tools/play/clipsOf.ts); how a hand lies on it is measured on what is drawn (measure.ts).
 */
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
type Solid = (p: Vector3) => number
const rod = (x: number, y: number, a: number, z: number, r: number): Solid => (p) => { const out = Math.hypot(p.x - x, p.y - y) - r, end = Math.max(a - p.z, p.z - z); return out > 0 && end > 0 ? Math.hypot(out, end) : Math.max(out, end) }
const box = (x: number, y: number, z: number, w: number, h: number, d: number): Solid => (p) => {
  const [a, b, c] = [Math.abs(p.x - x) - w / 2, Math.abs(p.y - y) - h / 2, Math.abs(p.z - z) - d / 2]
  return Math.max(a, b, c) > 0 ? Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) : Math.max(a, b, c)
}
/** The right hand round the grip. */
const rightBones = ((): readonly (readonly [Vector3, Vector3, number])[] => {
  const h = hold('revolver'), F = framesOf(h.pose), at = (p: Vector3): Vector3 => p.clone().applyQuaternion(h.turn).add(h.at)
  return (['middle', 'ring', 'little'] as const).flatMap((d) => F[d].bones.map((b, k) => [at(b.at), at(k < 2 ? F[d].bones[k + 1]!.at : F[d].tip), BONES[d].thick[k + 1]!] as const))
})()
const bone = ([a, b, r]: readonly [Vector3, Vector3, number]): Solid => (p) => { const ab = b.clone().sub(a), k = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, k)) - r }
export function gunAt(swung: number, push: number): Readonly<Record<string, Solid>> {
  const middle = v(CYLINDER.at[0] - CRANE.x, CYLINDER.at[1] - CRANE.y, 0).applyAxisAngle(v(0, 0, 1), swung).add(v(CRANE.x, CRANE.y, 0)), [front, back] = [CYLINDER.at[2] - CYLINDER.half, CYLINDER.at[2] + CYLINDER.half]
  return {
    cylinder: rod(middle.x, middle.y, front, back, CYLINDER.radius), rod: rod(middle.x, middle.y, front - ROD.long + ROD.stroke * push, front, 0.0045),
    barrel: rod(0, 0.063, -0.276, -0.09, 0.0148), shroud: rod(0, 0.0405, -0.183, -0.09, 0.0115), strap: box(0, 0.0795, -0.058, 0.0205, 0.0115, 0.086), belly: box(0, 0.0085, -0.05, 0.0265, 0.0125, 0.1),
    shield: box(0, 0.04, -0.012, 0.05, 0.064, 0.025), guard: box(0, -0.012, -0.05, 0.0105, 0.034, 0.066),
    'his right hand': (p) => Math.min(...rightBones.map((b) => bone(b)(p))),
  }
}

