/**
 * What stands in the way of a ride (R405): of all that is drawn, whatever reaches into the room a train or a cabin takes on its way. From
 * above nobody saw a fence across a track; from its front seat he goes through it. A check's own, nothing in the game asks it.
 */
import { InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from 'three'
import { cabinAt, roundFor } from '../../src/core/frontback/cabins.ts'
import { runFor } from '../../src/core/frontback/coaster.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { spotsOf } from '../../src/game/builder/coasterScene.ts'
import { cabinPlace } from '../../src/game/builder/gondolaScene.ts'

/** The room a train takes, metres to each side of the middle of its track, from over the rails to over the riders' heads; and a cabin, from under its floor to under its grip. */
export const ROOM = { train: { wide: 1.45, from: 0.5, to: 2.9 }, cabin: { wide: 2.0, from: -4.1, to: -1.1 }, long: 1 } as const

export interface Slot { readonly ride: number; readonly s: number; readonly at: Vector3; readonly x: Vector3; readonly y: Vector3; readonly z: Vector3; readonly half: Vector3 }
const slot = (ride: number, s: number, foot: Vector3, x: Vector3, y: Vector3, z: Vector3, room: { readonly wide: number; readonly from: number; readonly to: number }): Slot =>
  ({ ride, s, at: foot.clone().addScaledVector(y, (room.from + room.to) / 2), x, y, z, half: new Vector3(room.wide, (room.to - room.from) / 2, ROOM.long) })

/** The room of every ride that stands, as boxes one after another along its way. */
export function slotsOf(park: FbPark): Slot[] {
  const out: Slot[] = []
  for (const c of park.coasters ?? []) {
    const run = runFor(c)
    if (!run) continue
    const spots = spotsOf(run.points, run.whole)
    for (let i = 1; i < spots.length; i++) {
      const a = spots[i - 1]!, b = spots[i]!, from = new Vector3(...a.at), to = new Vector3(...b.at), n = Math.max(1, Math.ceil(from.distanceTo(to) / (2 * ROOM.long)))
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, mix = (p: readonly [number, number, number], q: readonly [number, number, number]): Vector3 => new Vector3(...p).lerp(new Vector3(...q), t).normalize()
        const z = mix(a.ahead, b.ahead), y = mix(a.up, b.up), x = new Vector3().crossVectors(y, z).normalize()
        out.push(slot(c.id, run.points[i - 1]!.s + (run.points[i]!.s - run.points[i - 1]!.s) * t, from.clone().lerp(to, t), x, y, z, ROOM.train))
      }
    }
  }
  for (const l of park.lines ?? []) {
    // Where a cabin is through one whole round, a tick at a time.
    const round = roundFor(park, l)
    let last: Vector3 | null = null
    for (let t = 0; t < round.ticks; t++) {
      const c = cabinAt(round, l, 0, t), p = cabinPlace(park, l, c), at = new Vector3(p.x, p.y, p.z)
      if (last && last.distanceTo(at) < 1.2) continue
      last = at
      const z = new Vector3(Math.sin(p.facing), 0, Math.cos(p.facing)), y = new Vector3(0, 1, 0)
      out.push(slot(l.id, c.s, at, new Vector3().crossVectors(y, z), y, z, ROOM.cabin))
    }
  }
  return out
}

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
 * Everything among `things` that a ride of the park goes through, once each for each ride. `own`: what a thing is a part of the ride itself of (its
 * rails lie under its wheels, its station stands round it) is asked too, so a leg of its own track across another piece of it is found; rails are not, for they are lower than the room.
 */
export function struckBy(park: FbPark, things: Iterable<{ readonly what: string; readonly object: Object3D }>, passes: (what: string, ride: number, s: number) => boolean = () => false): Struck[] {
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
            if (out.has(key) || passes(what, s.ride, s.s)) continue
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
