/**
 * Where an animal has its mouth, said for any kind (R446): the look places its skull by an eye or by the end of its jaws (EntityView.over), each kind its own way, and lets the
 * neck and the body come after. World metres; `nose` the way its nose points, a unit long.
 */
import type { OverView, Vec3 } from '../../contract/view.ts'
import type { SpeciesId } from '../../contract/park.ts'
import * as exact from '../geom/exactMath.ts'

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
export const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => v3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k)
export const mixed = (a: Vec3, b: Vec3, k: number): Vec3 => v3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z
export const unit = (a: Vec3): Vec3 => { const l = Math.sqrt(dot(a, a)); return l < 1e-9 ? v3(0, 0, 1) : v3(a.x / l, a.y / l, a.z / l) }
export const cross = (a: Vec3, b: Vec3): Vec3 => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)

/**
 * From the hinge of each skull: its left eye (to its left, up, ahead) and the end of its jaws (up, ahead), as the night's bodies are cut (game/horror/species.ts, beasts.ts,
 * bull.ts); how far before its hips it carries its mouth when that is a man's height and more over the ground; and how high it climbs to have it at a window.
 */
export const HEAD_OF: Readonly<Record<SpeciesId, { readonly eye: readonly [number, number, number]; readonly mouth: readonly [number, number]; readonly long: number; readonly climbs: number; readonly by: 'eye' | 'mouth' }>> = {
  tyrannosaurus: { eye: [0.8, 0.42, 0.72], mouth: [-0.3, 2.35], long: 5.25, climbs: 0, by: 'mouth' },
  dilophosaurus: { eye: [0.16, 0.085, 0.315], mouth: [-0.05, 0.7], long: 2.3, climbs: 0.2, by: 'eye' },
  velociraptor: { eye: [0.115, 0.055, 0.2], mouth: [-0.04, 0.42], long: 1.25, climbs: 1.05, by: 'eye' },
  gallimimus: { eye: [0.09, 0.05, 0.1], mouth: [-0.08, 0.5], long: 1.9, climbs: 0, by: 'eye' },
  triceratops: { eye: [0.475, 0.03, 0.64], mouth: [-0.6, 1.72], long: 4.35, climbs: 0, by: 'mouth' },
  stegosaurus: { eye: [0.14, 0.06, 0.42], mouth: [-0.18, 0.86], long: 3.7, climbs: 0, by: 'mouth' },
  diplodocus: { eye: [0.2, 0.12, 0.6], mouth: [-0.18, 1.28], long: 8.2, climbs: 0, by: 'mouth' },
}

/** The top of its head as near upright as the way its nose points lets it be, laid over by `roll` to its right. */
export function crownOf(nose: Vec3, roll = 0): Vec3 {
  const up = Math.abs(nose.y) > 0.98 ? v3(-nose.x, 0, -nose.z) : v3(0, 1, 0), c = unit(plus(up, nose, -dot(up, nose)))
  if (roll === 0) return c
  const right = cross(nose, c)
  return unit(plus(v3(c.x * exact.cos(roll), c.y * exact.cos(roll), c.z * exact.cos(roll)), right, exact.sin(roll)))
}

/** Where its mouth is for its eye (`side` 1 its left) to be at `eye`. */
export function mouthForEye(kind: SpeciesId, eye: Vec3, side: -1 | 1, nose: Vec3, crown: Vec3): Vec3 {
  const { eye: e, mouth: m } = HEAD_OF[kind], left = cross(crown, nose)
  return plus(plus(plus(eye, left, -side * e[0]), crown, m[0] - e[1]), nose, m[1] - e[2])
}

/** Where that eye of it is, for its mouth to be at `mouth`. */
export function eyeOf(kind: SpeciesId, mouth: Vec3, side: -1 | 1, nose: Vec3, crown: Vec3): Vec3 {
  const { eye: e, mouth: m } = HEAD_OF[kind]
  return plus(plus(plus(mouth, cross(crown, nose), side * e[0]), crown, e[1] - m[0]), nose, e[2] - m[1])
}

/** Its head with the end of its jaws at `mouth`. */
export function headAt(kind: SpeciesId, mouth: Vec3, nose: Vec3, crown: Vec3, gape: number, bend = 0): OverView {
  const { eye: e, mouth: m, by } = HEAD_OF[kind]
  return by === 'mouth' ? { eye: mouth, side: 0, mouth: true, nose, crown, gape, bend } : { eye: plus(plus(mouth, crown, e[1] - m[0]), nose, e[2] - m[1]), side: 0, nose, crown, gape, bend }
}
