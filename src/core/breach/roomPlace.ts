/**
 * Unit `breach-core`, lane/room, 2026-12-20: where things are under the room (src/contract/room.ts): a held pen's pair on
 * its round (09 rule 3), and the ground below, the room and its tunnels. Apart from room.ts so the animals' spawn and the
 * player's walk read it without the room's rules.
 */
import type { PackId, SiteCell } from '../../contract/ids.ts'
import type { PlayerState } from '../../contract/breach.ts'
import { cellX, cellY } from '../ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import { HOLDER, ROOM } from '../data/room.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { add, distance, dot, forward, length, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'

/** The pen of the room's zone `pack` holds, if it holds one. */
export function holderOf(level: Pick<BreachLevel, 'room'>, pack: PackId | null): RoomHatch | undefined {
  return pack === null ? undefined : level.room?.hatches.find((h) => h.holder?.pack === pack)
}

/** The length of a closed ring of points. */
export const ringLength = (ring: readonly Vec2[]): number => ring.reduce((t, p, i) => t + distance(p, ring[(i + 1) % ring.length]!), 0)

/** Where the point `s` metres along a closed ring of points lies (any `s`, either way round). */
export function alongRing(ring: readonly Vec2[], s: number): Vec2 {
  const total = ringLength(ring)
  let left = ((s % total) + total) % total
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % ring.length]!
    const d = distance(a, b)
    if (left <= d) return add(a, scale(sub(b, a), d === 0 ? 0 : left / d))
    left -= d
  }
  return ring[0]!
}

/**
 * 09 rule 3: where the i-th of a held pen's pair is at `tick` on its round, the ring walked once every `roundSeconds`,
 * the second HOLDER.gapMetres behind the first. Null for any other pack.
 */
export function holderSpot(level: Pick<BreachLevel, 'room'>, pack: PackId, i: number, tick: number): Vec2 | null {
  const h = holderOf(level, pack)?.holder
  if (h === undefined) return null
  const speed = ringLength(h.ring) / h.roundSeconds
  return alongRing(h.ring, tick * TICK_SECONDS * speed - i * HOLDER.gapMetres)
}

/**
 * 09 rule 3, a hunter's sight (HUNTER_SIGHT.tetherMetres): a held pen's ground is its round, so the place a warned holder
 * holds to is the point of its round nearest you, not its pen's corner cell. Null for any other pack.
 */
export function holderHome(level: Pick<BreachLevel, 'room'>, pack: PackId, player: Vec2): Vec2 | null {
  const ring = holderOf(level, pack)?.holder?.ring
  if (ring === undefined) return null
  const near = ring.map((a, i) => nearestOnSegment(player, a, ring[(i + 1) % ring.length]!))
  return near.reduce((best, q) => (distance(q, player) < distance(best, player) ? q : best))
}

// ---------------------------------------------------------------- below ground

/** The point of the segment a-b nearest `p`. */
function nearestOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2))
  return add(a, scale(ab, t))
}

/** The distance from `p` to the segment a-b. */
const toSegment = (p: Vec2, a: Vec2, b: Vec2): number => distance(p, nearestOnSegment(p, a, b))

/** Whether a body of PLAYER.radius stands clear below ground at `p`: in the room, or in a tunnel from its mouth to its ladder. */
export function clearBelow(room: RoomLevel, p: Vec2): boolean {
  const r = PLAYER.radius
  const box = { min: sub(room.room.at, room.room.half), max: add(room.room.at, room.room.half) }
  if (within(p, shrink(box, r))) return !within(p, grow(panelBox(room), r))
  const half = ROOM.tunnelWidthMetres / 2 - r
  // home/world-enclosure, 2026-12-22: the tunnel's floor runs on into the room by your own breadth. Ended at the wall's line, it and the
  // room (drawn in by that breadth) did not meet at the mouth's two corners, and a walk cutting one stood there held.
  return room.hatches.some((h) => {
    const run = distance(h.at, h.mouth)
    return toSegment(p, run === 0 ? h.mouth : add(h.mouth, scale(sub(h.mouth, h.at), (2 * r) / run)), h.at) <= half
  })
}

/** The floor the lever's panel stands on: against its wall, ROOM.panel across and out from it. */
export function panelBox(room: RoomLevel): Bounds {
  const toWall = forward(room.lever.facing)
  const middle = add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM.panel.deepMetres / 2))
  const half = Math.abs(toWall.x) > 0.5 ? { x: ROOM.panel.deepMetres / 2, z: ROOM.panel.acrossMetres / 2 } : { x: ROOM.panel.acrossMetres / 2, z: ROOM.panel.deepMetres / 2 }
  return { min: sub(middle, half), max: add(middle, half) }
}

/** Whether `p` is in the room itself (not a tunnel). */
export function inTheRoom(room: RoomLevel, p: Vec2): boolean {
  return within(p, { min: sub(room.room.at, room.room.half), max: add(room.room.at, room.room.half) })
}

/** One step below ground: taken where it ends clear, else along x or z alone, else not at all. */
export function walkBelow(room: RoomLevel, from: Vec2, delta: Vec2): Vec2 {
  for (const step of [delta, { x: delta.x, z: 0 }, { x: 0, z: delta.z }]) {
    const to = add(from, step)
    if (length(step) > 0 && clearBelow(room, to)) return to
  }
  return from
}


export const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z
const shrink = (b: Bounds, by: number): Bounds => ({ min: { x: b.min.x + by, z: b.min.z + by }, max: { x: b.max.x - by, z: b.max.z - by } })
const grow = (b: Bounds, by: number): Bounds => shrink(b, -by)

/** The square of the pen a held pen's pair walks, if `pack` holds one. */
export function holderPen(level: BreachLevel, pack: PackId | null): Bounds | null {
  const h = holderOf(level, pack)
  if (h === undefined) return null
  return penSquare(level.animals.find((a) => a.pen === h.pen)!.cells, level.cellWorldMetres)
}

/** Whether the player stands in the pen `pack` holds (above ground): only there does its pair turn on you. */
export function inHeldPen(level: BreachLevel, pack: PackId | null, player: Pick<PlayerState, 'at' | 'underground'>): boolean {
  const sq = holderPen(level, pack)
  return sq !== null && player.underground === null && within(player.at, sq)
}


/** A pen's square in world metres, from its cells. */
export function penSquare(cells: readonly SiteCell[], m: number): Bounds {
  const xs = cells.map(cellX)
  const ys = cells.map(cellY)
  return { min: { x: Math.min(...xs) * m, z: Math.min(...ys) * m }, max: { x: (Math.max(...xs) + 1) * m, z: (Math.max(...ys) + 1) * m } }
}
