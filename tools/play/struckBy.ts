/**
 * What stands in the way of a ride (R405): of all that is drawn, whatever reaches into the room a train or a cabin takes on its way. From
 * above nobody saw a fence across a track; from its front seat he goes through it. A check's own, nothing in the game asks it.
 */
import { InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from 'three'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { slotsOf, type Slot } from '../../src/game/builder/rideWays.ts'


const e1 = new Vector3(), e2 = new Vector3(), e3 = new Vector3(), n = new Vector3(), axis = new Vector3()
/** Whether a triangle, in a box's own axes with the box at the middle, reaches into it. */
export function reaches(a: Vector3, b: Vector3, c: Vector3, h: Vector3): boolean {
  for (const k of ['x', 'y', 'z'] as const) if (Math.min(a[k], b[k], c[k]) > h[k] || Math.max(a[k], b[k], c[k]) < -h[k]) return false
  e1.subVectors(b, a); e2.subVectors(c, b); e3.subVectors(a, c)
  n.crossVectors(e1, e2)
  if (Math.abs(n.dot(a)) > h.x * Math.abs(n.x) + h.y * Math.abs(n.y) + h.z * Math.abs(n.z)) return false
  for (const e of [e1, e2, e3]) for (let k = 0; k < 3; k++) {
    if (k === 0) axis.set(0, -e.z, e.y); else if (k === 1) axis.set(e.z, 0, -e.x); else axis.set(-e.y, e.x, 0)
    const p = axis.dot(a), q = axis.dot(b), r = axis.dot(c), reach = h.x * Math.abs(axis.x) + h.y * Math.abs(axis.y) + h.z * Math.abs(axis.z)
    if (Math.min(p, q, r) > reach || Math.max(p, q, r) < -reach) return false
  }
  return true
}

export interface Struck { readonly ride: number; /** Squares along it. */ readonly s: number; /** What was struck, as whoever asks calls it. */ readonly what: string; readonly at: readonly [number, number, number] }
const GRID = 8
/**
 * Everything among `things` that a ride of the park goes through, once each for each ride: its own station, its towers and the legs of its own track too. Its rails
 * lie lower than its room, and its own cable is let be.
 */
export function struckBy(park: FbPark, things: Iterable<{ readonly what: string; readonly object: Object3D }>): Struck[] {
  const slots = slotsOf(park), grid = new Map<number, Slot[]>(), cell = (x: number, z: number): number => Math.floor(x / GRID) * 4096 + Math.floor(z / GRID)
  for (const s of slots) for (const [dx, dz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]] as const) {
    const k = cell(s.at.x + dx, s.at.z + dz), of = grid.get(k)
    if (!of) grid.set(k, [s]); else if (!of.includes(s)) of.push(s)
  }
  const out = new Map<string, Struck>(), p = [new Vector3(), new Vector3(), new Vector3()] as const, q = [new Vector3(), new Vector3(), new Vector3()] as const, m = new Matrix4(), one = new Matrix4()
  for (const { what, object } of things) {
    object.updateWorldMatrix(true, true)
    object.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return
      const at = o.geometry.getAttribute('position'), index = o.geometry.index, count = index ? index.count : at.count, copies = o instanceof InstancedMesh ? o.count : 1
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
      const { center, radius } = o.geometry.boundingSphere!
      for (let i = 0; i < copies; i++) {
        m.copy(o.matrixWorld)
        if (o instanceof InstancedMesh) { o.getMatrixAt(i, one); m.multiply(one) }
        // Far from every ride: most of what there is.
        const c = axis.copy(center).applyMatrix4(m), r = radius * m.getMaxScaleOnAxis()
        if (r < 60) {
          let near = false
          for (let x = Math.floor((c.x - r) / GRID); x <= Math.floor((c.x + r) / GRID) && !near; x++) for (let z = Math.floor((c.z - r) / GRID); z <= Math.floor((c.z + r) / GRID) && !near; z++) near = grid.has(x * 4096 + z)
          if (!near) continue
        }
        for (let j = 0; j + 2 < count; j += 3) {
          for (let k = 0; k < 3; k++) p[k]!.fromBufferAttribute(at, index ? index.getX(j + k) : j + k).applyMatrix4(m)
          const x0 = Math.min(p[0].x, p[1].x, p[2].x), x1 = Math.max(p[0].x, p[1].x, p[2].x), z0 = Math.min(p[0].z, p[1].z, p[2].z), z1 = Math.max(p[0].z, p[1].z, p[2].z), top = Math.max(p[0].y, p[1].y, p[2].y)
          if (top < 0.6) continue
          for (let x = Math.floor(x0 / GRID); x <= Math.floor(x1 / GRID); x++) for (let z = Math.floor(z0 / GRID); z <= Math.floor(z1 / GRID); z++) for (const s of grid.get(x * 4096 + z) ?? []) {
            const key = `${s.ride}|${what}`
            if (out.has(key) || what === `cable ${s.ride}`) continue
            for (let k = 0; k < 3; k++) { const d = q[k]!.subVectors(p[k]!, s.at); q[k]!.set(d.dot(s.x), d.dot(s.y), d.dot(s.z)) }
            if (reaches(q[0], q[1], q[2], s.half)) out.set(key, { ride: s.ride, s: s.s, what, at: [s.at.x, s.at.y, s.at.z] })
          }
        }
      }
    })
  }
  return [...out.values()]
}
/** Squares in metres, for whoever says where. */
export const cellAt = (at: readonly [number, number, number]): readonly [number, number] => [Math.floor(at[0] / M), Math.floor(at[2] / M)]
