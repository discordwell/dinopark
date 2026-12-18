/**
 * R79: each relay's lead, a black run on the ground from its box to the first lamp it powers, with
 * pale collars along it (docs/art/looks/brochure.md, "Look and level, circuit"), so the box under
 * your hand is seen to be what lights the walk. One merged mesh for the cable and one for the
 * collars, lit by the night's model. Round eleven (actors, from stranger C's "rifle beside three dead raptors
 * that E cannot take", breach-c n1-091): a straight black rod on the ground read as a long gun, so the lead
 * lies slack, snaking either side of its line (CABLE.slack), still from the box to the lamp.
 */
import * as T from 'three'
import type { Vec3 } from '../../contract/view.ts'
import { CABLE } from '../../core/data/look.ts'
import { merge } from './kerb.ts'

/** The point `d` metres along the stretch a to b, moved across it by the slack (none at either end, so runs join). */
function slackAt(a: Vec3, b: Vec3, d: number, length: number): { x: number; z: number } {
  const t = d / length
  const across = CABLE.slack.amplitude * Math.sin((2 * Math.PI * d) / CABLE.slack.wavelength) * Math.sin(Math.PI * t)
  const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length]
  return { x: a.x + (b.x - a.x) * t - uz * across, z: a.z + (b.z - a.z) * t + ux * across }
}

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
      const pieces = Math.max(1, Math.ceil(length / CABLE.slack.piece))
      for (let k = 0; k < pieces; k++) {
        const p = slackAt(a, b, (k * length) / pieces, length)
        const q = slackAt(a, b, ((k + 1) * length) / pieces, length)
        const piece = Math.hypot(q.x - p.x, q.z - p.z)
        lay(lead, (p.x + q.x) / 2, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z), CABLE.width, CABLE.height, piece + CABLE.width)
      }
      // A collar at each bend and every few metres along, square to the run.
      const turn = Math.atan2(b.x - a.x, b.z - a.z)
      for (let d = 0; d < length; d += CABLE.collar.every) {
        const at = slackAt(a, b, d, length)
        lay(collars, at.x, at.z, turn, CABLE.collar.width, CABLE.height * 1.2, CABLE.collar.length)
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
        const at = slackAt(a, b, d, length)
        out.push({ x: at.x, y: CABLE.height * 1.2, z: at.z })
      }
    }
  }
  return out
}
