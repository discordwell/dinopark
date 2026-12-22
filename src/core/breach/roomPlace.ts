/**
 * Unit `breach-core`, lane/room, 2026-12-20: where things are under the room (src/contract/room.ts): a held pen's pair on
 * its round (09 rule 3), and the ground below, the room and its tunnels. Apart from room.ts so the animals' spawn and the
 * player's walk read it without the room's rules.
 */
import type { PackId, PenId, SiteCell } from '../../contract/ids.ts'
import type { PlayerState } from '../../contract/breach.ts'
import { cellX, cellY } from '../ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomLevel, RoomsNight, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { HOLDER, PEN_WAYS, ROOM } from '../data/room.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { furnitureBoxes } from './roomFurniture.ts'
import { add, distance, dot, forward, length, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'

/** The pen of a zone `pack` holds, if it holds one. */
export function holderOf(level: Pick<BreachLevel, 'room' | 'rooms'>, pack: PackId | null): RoomHatch | undefined {
  if (pack === null) return undefined
  if (level.rooms === undefined) return level.room?.hatches.find((h) => h.holder?.pack === pack)
  for (const r of level.rooms) for (const h of r.hatches) if (h.holder?.pack === pack) return h
  return undefined
}

/** home/rooms: the zone and the hatch of `pen` among the night's zones, or null. */
export function hatchOfPen(level: Pick<BreachLevel, 'rooms'>, pen: PenId | null): { readonly zone: number; readonly hatch: number; readonly at: ZoneHatch } | null {
  if (pen === null || level.rooms === undefined) return null
  for (let z = 0; z < level.rooms.length; z++) {
    const i = level.rooms[z]!.hatches.findIndex((h) => h.pen === pen)
    if (i >= 0) return { zone: z, hatch: i, at: level.rooms[z]!.hatches[i]! }
  }
  return null
}

/** home/rooms: the pen an animal spends the night in as its zone has it (PenKept): a pair's by its pack, a large animal's by its own. Null for any other. */
export function keptPenOf(level: Pick<BreachLevel, 'rooms'>, a: { readonly pack: PackId | null; readonly pen: PenId | null }): { readonly zone: number; readonly hatch: number; readonly at: ZoneHatch } | null {
  if (level.rooms === undefined) return null
  const found = hatchOfPen(level, a.pack === null ? a.pen : (holderOf(level, a.pack)?.pen ?? null))
  return found === null || found.at.keeps === undefined || found.at.keeps.pack !== a.pack ? null : found
}

/** home/rooms: the zone below whose ground you are, by the pen whose hatch you came down. */
export const zoneBelow = (level: Pick<BreachLevel, 'rooms'>, player: Pick<PlayerState, 'underground'>): ZoneRoom | undefined => {
  const at = hatchOfPen(level, player.underground)
  return at === null ? undefined : level.rooms![at.zone]
}

/** The room you are below the ground of: the zone's, or the prototype's one. */
export const roomBelow = (level: Pick<BreachLevel, 'room' | 'rooms'>, player: Pick<PlayerState, 'underground'>): RoomLevel | undefined =>
  player.underground === null ? undefined : level.rooms === undefined ? level.room : zoneBelow(level, player)

/** Whether a sleeping or feeding pen's animals are up (or it was held from the start). */
export const isUp = (rooms: RoomsNight | undefined, at: { readonly zone: number; readonly hatch: number }): boolean => rooms?.zones[at.zone]?.risen[at.hatch] != null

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
export function holderSpot(level: Pick<BreachLevel, 'room' | 'rooms'>, pack: PackId, i: number, tick: number): Vec2 | null {
  const h = holderOf(level, pack)?.holder
  if (h === undefined) return null
  const kept = level.rooms === undefined ? null : keptPenOf(level, { pack, pen: null })
  if (kept !== null) return kept.at.hold === 'held' ? onRound(kept.at, i, tick).at : layAt(kept.at, i)
  const speed = ringLength(h.ring) / h.roundSeconds
  return alongRing(h.ring, tick * TICK_SECONDS * speed - i * HOLDER.gapMetres)
}

/**
 * 09 rule 3, a hunter's sight (HUNTER_SIGHT.tetherMetres): a held pen's ground is its round, so the place a warned holder
 * holds to is the point of its round nearest you, not its pen's corner cell. Null for any other pack.
 */
export function holderHome(level: Pick<BreachLevel, 'room' | 'rooms'>, pack: PackId, player: Vec2): Vec2 | null {
  const ring = holderOf(level, pack)?.holder?.ring
  if (ring === undefined) return null
  const near = ring.map((a, i) => nearestOnSegment(player, a, ring[(i + 1) % ring.length]!))
  return near.reduce((best, q) => (distance(q, player) < distance(best, player) ? q : best))
}

/** home/rooms: where the i-th of a pen's animals is on its round at `tick`: along its ring at its pace, stopping at each corner to listen. The second of a pair is HOLDER.gapMetres behind. */
export function onRound(h: ZoneHatch, i: number, tick: number): { readonly at: Vec2; readonly listens: boolean } {
  const keeps = h.keeps!
  const W = keeps.pack === null ? PEN_WAYS.large : PEN_WAYS.pair
  const n = keeps.ring.length
  let t = (tick * TICK_SECONDS) % keeps.roundSeconds
  let along = 0
  for (let k = 0; k < n; k++) {
    const side = distance(keeps.ring[k]!, keeps.ring[(k + 1) % n]!)
    if (t < side / W.pace) return { at: alongRing(keeps.ring, along + t * W.pace - i * HOLDER.gapMetres), listens: false }
    t -= side / W.pace
    along += side
    if (t < W.stopSeconds) return { at: alongRing(keeps.ring, along - i * HOLDER.gapMetres), listens: true }
    t -= W.stopSeconds
  }
  return { at: alongRing(keeps.ring, along - i * HOLDER.gapMetres), listens: true }
}

/** home/rooms: where the i-th of a sleeping or feeding pen's animals lies or eats: side by side across the way to its hatch. */
export function layAt(h: ZoneHatch, i: number): Vec2 {
  const { at, pack } = h.keeps!
  if (pack === null) return at
  const to = sub(h.at, at)
  const long = Math.max(1e-6, length(to))
  return add(at, scale({ x: -to.z / long, z: to.x / long }, (i - 0.5) * PEN_WAYS.apartMetres))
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

/**
 * A tunnel's mouth carried in past the room's own edge of clear floor (PLAYER.radius off its wall), so the two overlap: ending on
 * the wall's line, the tunnel's round end and the room's edge left a step between them that nobody a hand's width off
 * the tunnel's middle could take (the step-mode walk of home/room-art, 2026-12-22, frames 027 to 035).
 */
function intoTheRoom(mouth: Vec2, next: Vec2): Vec2 {
  const d = distance(mouth, next)
  return d < 1e-6 ? mouth : add(mouth, scale(sub(mouth, next), (2 * PLAYER.radius) / d))
}

/** Whether a body of PLAYER.radius stands clear below ground at `p`: in the room, or in a tunnel from its mouth to its ladder. */
export function clearBelow(room: RoomLevel, p: Vec2): boolean {
  const r = PLAYER.radius
  const box = { min: sub(room.room.at, room.room.half), max: add(room.room.at, room.room.half) }
  if (within(p, shrink(box, r))) return !within(p, grow(panelBox(room), r)) && !furnitureBoxes(room).some((f) => within(p, grow(f, r)))
  const half = ROOM.tunnelWidthMetres / 2 - r
  return room.hatches.some((h) => tunnelLegs(h).some(([a, b], k) => toSegment(p, k === 0 ? intoTheRoom(a, b) : a, b) <= half))
}

/** A tunnel's straight pieces, from the room's wall to the ladder's foot: one, or two about its bend. */
export const tunnelLegs = (h: Pick<RoomHatch, 'mouth' | 'at' | 'bend'>): readonly (readonly [Vec2, Vec2])[] => (h.bend === undefined ? [[h.mouth, h.at]] : [[h.mouth, h.bend], [h.bend, h.at]])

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
