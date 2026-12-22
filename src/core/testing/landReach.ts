/**
 * Where a person can get to on a night's ground from the guard's post, and from where they can get back: a flood over a grid
 * of one metre by the rules' own feet (edges dropped off and not climbed, footbridges and culverts, the keepers' gates E goes
 * through). For the tests and tools/night-cover.ts.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import { levelColliders } from '../../level/geometry.ts'
import { openingPoint } from '../breach/opening.ts'
import { rackPoint } from '../breach/power.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import { collidersIn, type ColliderSet } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { crossingAt, footingAt, groundOf } from '../land/ground.ts'
import { landWalls, stopsFor } from '../land/walk.ts'

/** A place a foot can stand, with the height it stands at (0 on the flat night). */
export interface Place extends Vec2 {
  readonly y: number
}

export interface Reach {
  /** The place reached in the square of `p`: on the ground, else on or under a crossing. */
  readonly at: (p: Vec2) => Place | undefined
  /** Whether that place leads back to the guard's post. */
  readonly back: (p: Vec2) => boolean
  readonly reached: number
  /** Places reached that lead nowhere back. */
  readonly held: readonly Place[]
  readonly start: Place
}

export const hatchesOf = (level: BreachLevel): readonly RoomHatch[] =>
  ((level as { rooms?: readonly RoomLevel[] }).rooms ?? (level.room === undefined ? [] : [level.room])).flatMap((r) => r.hatches)

export function reachOf(level: BreachLevel): Reach {
  const g = level.land === undefined ? null : groundOf(level.land)
  const walls: ColliderSet = g === null ? levelColliders(level) : landWalls(level)
  const blocks = (p: Place): ((c: Collider) => boolean) => (g === null ? (c) => c.blocksMove : stopsFor(g, p, p.y))
  const foot = (p: Vec2, y: number): number => (g === null ? 0 : footingAt(g, p, y))
  const layerOf = (p: Place): number => (g === null || crossingAt(g, p, p.y) === null ? 0 : 1)
  const { min, max } = level.geometry.bounds
  const [cols, rows] = [Math.floor(max.x - min.x), Math.floor(max.z - min.z)]
  const index = (p: Vec2): number => Math.floor(p.z - min.z) * cols + Math.floor(p.x - min.x)
  // Off the metres and the half metres walls are laid on, so nothing just touches.
  const middle = (k: number): Vec2 => ({ x: min.x + (k % cols) + 0.53, z: min.z + Math.floor(k / cols) + 0.56 })
  const r = PLAYER.radius
  const clear = (from: Place, p: Vec2): boolean => collidersIn(walls, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, blocks(from)).every((c) => signedDistance(c.shape, p).distance >= r)
  /** Node ids: a square's, twice: on its ground, and on or under a crossing. */
  const n = cols * rows
  const places: (Place | undefined)[] = new Array(n * 2)
  const came: number[][] = []
  const link = (from: number, to: number): void => { (came[to] ??= []).push(from) }
  const queue: number[] = []
  const add = (from: number | null, p: Place): void => {
    const k = index(p) + n * layerOf(p)
    if (from !== null) link(from, k)
    if (places[k] !== undefined) return
    places[k] = p
    queue.push(k)
  }
  const out = openingPoint(level, { u: 0, v: -3 })
  const at0 = middle(index(out))
  const start: Place = { ...at0, y: foot(at0, 0) }
  add(null, start)
  const gates = hatchesOf(level).flatMap((h) => ((h as { fence?: string }).fence === 'broken' ? [] : [[h.gate.outside, h.gate.inside], [h.gate.inside, h.gate.outside]] as const))
  const byGate = new Map<number, Vec2>()
  for (const [a, b] of gates) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) byGate.set(index({ x: a.x + dx, z: a.z + dz }), b)
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head]!
    const p = places[k]!
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q = { x: p.x + dx, z: p.z + dz }
      if (q.x < min.x || q.z < min.z || q.x >= max.x || q.z >= max.z) continue
      // Half way first: a wall is thinner than a step here.
      const half = { x: p.x + dx / 2, z: p.z + dz / 2 }
      if (!clear(p, half)) continue
      const mid: Place = { ...half, y: foot(half, p.y) }
      if (!clear(mid, q)) continue
      const to: Place = { ...q, y: foot(q, mid.y) }
      if (clear(to, to)) {
        add(k, to)
        continue
      }
      // Come down hard against a wall, he is pushed off it, a step farther on.
      const off = { x: q.x + dx, z: q.z + dz }
      const past: Place = { ...off, y: foot(off, to.y) }
      if (off.x >= min.x && off.z >= min.z && off.x < max.x && off.z < max.z && clear(past, past)) add(k, past)
    }
    const through = k < n ? byGate.get(k) : undefined
    if (through !== undefined) {
      const to = middle(index(through))
      add(k, { ...to, y: foot(to, p.y) })
    }
  }
  // Back from everywhere to the start, over the same steps the other way.
  const backs = new Uint8Array(n * 2)
  const first = index(start) + n * layerOf(start)
  const rest = [first]
  backs[first] = 1
  while (rest.length > 0) for (const f of came[rest.pop()!] ?? []) if (backs[f] === 0) {
    backs[f] = 1
    rest.push(f)
  }
  const node = (p: Vec2): number | undefined => {
    const k = index(p)
    return places[k] !== undefined ? k : places[k + n] !== undefined ? k + n : undefined
  }
  return {
    start, reached: queue.length,
    held: queue.filter((k) => backs[k] === 0).map((k) => places[k]!),
    at: (p) => { const k = node(p); return k === undefined ? undefined : places[k] },
    back: (p) => { const k = node(p); return k !== undefined && backs[k] === 1 },
  }
}

/** Everywhere the night may send a player, by name: every hatch, station, job, the radio and the town's gate. */
export function goalsOf(level: BreachLevel): readonly { readonly name: string; readonly at: Vec2; readonly within: number }[] {
  const jobs = (level as { rooms?: unknown }).rooms !== undefined || level.room !== undefined ? [] : level.relays
  return [
    ...hatchesOf(level).map((h) => ({ name: `hatch of pen ${h.pen}`, at: h.at, within: ROOM.reachMetres })),
    ...hatchesOf(level).filter((h) => (h as { fence?: string }).fence !== 'broken').map((h) => ({ name: `gate of pen ${h.pen}`, at: h.gate.outside, within: 1.5 })),
    ...level.stations.map((s) => ({ name: `station ${s.cell}`, at: rackPoint(level, s.cell), within: PLAYER.relayReachMetres })),
    ...jobs.map((r) => ({ name: `job ${r.id}`, at: r.box, within: PLAYER.relayReachMetres + 1 })),
    ...(level.way === undefined ? [] : [{ name: 'the radio', at: level.way.airfield.radio, within: 3 }, { name: 'the town’s gate', at: level.way.town.at, within: 3 }]),
  ]
}

/** The goals no place reached comes near. */
export function unreached(level: BreachLevel, reach: Reach): string[] {
  return goalsOf(level).filter((g) => {
    for (let dz = -Math.ceil(g.within); dz <= g.within; dz++) for (let dx = -Math.ceil(g.within); dx <= g.within; dx++) {
      if (dx * dx + dz * dz <= g.within * g.within && reach.at({ x: g.at.x + dx, z: g.at.z + dz }) !== undefined) return false
    }
    return true
  }).map((g) => g.name)
}
