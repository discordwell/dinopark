/**
 * R79: each relay's lead, a black run on the ground from its box to the first lamp it powers, with
 * pale collars along it (docs/art/looks/brochure.md, "Look and level, circuit"), so the box under
 * your hand is seen to be what lights the walk. One merged mesh for the cable and one for the
 * collars, lit by the night's model.
 */
import * as T from 'three'
import type { Vec3 } from '../../contract/view.ts'
import { CABLE } from '../../core/data/look.ts'
import { merge } from './kerb.ts'

export function createCables(runs: readonly (readonly Vec3[])[]): T.Group | null {
  if (runs.length === 0) return null
  const box = new T.BoxGeometry(1, 1, 1)
  const lead: T.BufferGeometry[] = []
  const collars: T.BufferGeometry[] = []
  const m = new T.Matrix4()
  const up = new T.Vector3(0, 1, 0)
  const lay = (into: T.BufferGeometry[], x: number, z: number, turn: number, width: number, height: number, length: number) => {
    m.compose(new T.Vector3(x, height / 2, z), new T.Quaternion().setFromAxisAngle(up, turn), new T.Vector3(width, height, length))
    into.push(box.clone().applyMatrix4(m))
  }
  for (const run of runs) {
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1]!
      const b = run[i]!
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      if (length < 1e-3) continue
      const turn = Math.atan2(b.x - a.x, b.z - a.z)
      lay(lead, (a.x + b.x) / 2, (a.z + b.z) / 2, turn, CABLE.width, CABLE.height, length + CABLE.width)
      // A collar at each bend and every few metres along.
      for (let d = 0; d < length; d += CABLE.collar.every) {
        const t = d / length
        lay(collars, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, turn, CABLE.collar.width, CABLE.height * 1.2, CABLE.collar.length)
      }
    }
  }
  box.dispose()
  const group = new T.Group()
  group.name = 'cable'
  for (const [parts, colour] of [[lead, CABLE.colour], [collars, CABLE.collar.colour]] as const) {
    const geometry = merge(parts)
    for (const p of parts) p.dispose()
    group.add(new T.Mesh(geometry, new T.MeshLambertMaterial({ color: colour })))
  }
  return group
}

/**
 * Round ten (my round nine's list: exposed's first leg off the road is a black field for 10 to 20 s): the
 * cable's pale collars return the eye's light as the kerb's cat's eyes do (REFLECTORS, marks.ts), so a lead
 * crossing open ground reads as one dotted line ahead, the park's own wiring to steer by, not a lamp.
 * Where each collar lies, at its top.
 */
export function collarPoints(runs: readonly (readonly Vec3[])[]): { x: number; y: number; z: number }[] {
  const out: { x: number; y: number; z: number }[] = []
  for (const run of runs) {
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1]!
      const b = run[i]!
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      for (let d = 0; d < length; d += CABLE.collar.every) {
        const t = d / length
        out.push({ x: a.x + (b.x - a.x) * t, y: CABLE.height * 1.2, z: a.z + (b.z - a.z) * t })
      }
    }
  }
  return out
}
