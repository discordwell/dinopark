/**
 * R389: where an area's own unasked thing is laid (data/unasked.ts), and whether his hand reaches it. What doing it changes is unasked.ts; it stands apart so that the hand (usable.ts) reads it without the rules.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { Unasked } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { BASIN } from '../data/halls.ts'
import { UNASKED as U } from '../data/unasked.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { clear, yourEye } from '../ground/sight.ts'
import type { Collider } from '../geom/shapes.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { footingOf } from '../ground/ways.ts'
import { groundAt, isEdge, worldOf } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'
import { onRectangle } from '../land/bodies.ts'
import { placed } from '../../level/built.ts'
import { furnitureOf } from './roomFurniture.ts'
import { hallFacing, hallKind, hallPoint, wayOf, inTheRoom } from './roomPlace.ts'
import { underGround } from './aloft.ts'

/** A step the way an entity's facing looks. */
export const ahead = (facing: number): Vec2 => ({ x: exact.sin(facing), z: exact.cos(facing) })

/** A place by the road before it parts, on open level ground with nothing near it, about half way along that; null: none. */
function byTheRoad(level: BreachLevel): Unasked | null {
  const C = U.crate, road = level.road!, line = road.lines[0]!, whole = metresOf(line), end = road.fork === null ? whole * 0.8 : offLine(line, road.fork).along - 16, w = worldOf(level), mid = C.from + (end - C.from) * C.share
  const taken = [...road.jeeps.map((j) => j.at), ...road.posts.map((p) => p.at), ...(level.finds ?? []).map((f) => f.at), ...level.stations.map((s) => cellCentreWorld(s.cell, level.cellWorldMetres))]
  const steps = Array.from({ length: Math.max(0, Math.floor((end - C.from) / C.every) + 1) }, (_, i) => C.from + i * C.every).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))
  for (const s of steps) for (const off of C.off) {
    const q = pointAlong(line, s), side = { x: -q.along.z, z: q.along.x }, at = add(q.at, scale(side, off)), y = groundAt(level, at), facing = exact.atan2(-side.x * Math.sign(off), -side.z * Math.sign(off))
    if (taken.some((t) => distance(t, at) < C.clear) || footingOf(level, at, y) === 'water') continue
    // The ground it stands on, and that before its door.
    const round = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => add(at, { x: exact.cos((k * Math.PI) / 4) * C.room, z: exact.sin((k * Math.PI) / 4) * C.room })), door = add(at, scale(ahead(facing), 2.6))
    if (round.some((p) => Math.abs(groundAt(level, p) - y) > C.level) || collidersIn(w.set, { min: { x: at.x - 3, z: at.z - 3 }, max: { x: at.x + 3, z: at.z + 3 } }, (c) => !isEdge(c)).some((c) => signedDistance(c.shape, at).distance < C.room || signedDistance(c.shape, door).distance < 0.8)) continue
    return { what: 'crate', at: add(at, scale(ahead(facing), C.hand.out)), high: C.hand.high, facing }
  }
  return null
}

/** The body of what stands there by itself, for the level that has it. */
export function withUnasked(level: BreachLevel): BreachLevel {
  const unasked = unaskedIn(level)
  if (unasked === undefined) return level
  if (unasked.what !== 'crate') return { ...level, unasked }
  const C = U.crate, at = add(unasked.at, scale(ahead(unasked.facing), -C.hand.out)), y = groundAt(level, at)
  const bodies = onRectangle([-C.half.x, C.half.x, -C.half.z, C.half.z], at, unasked.facing, 1).map((shape, i): Collider => ({ id: `unasked:crate:${i}`, shape, blocksMove: true, blocksSight: true, band: { from: y - 0.5, to: y + C.high } }))
  return { ...level, unasked, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...bodies] } }
}

/** The area's own, laid once with it; undefined: it has none of this kind. */
export function unaskedIn(level: BreachLevel): Unasked | undefined {
  // Once in a night: on its second road, or on the only one between two areas.
  if (level.road !== undefined) { const { late, to } = level.road.spec; return late === 1 && to[0] !== 'town' ? (byTheRoad(level) ?? undefined) : late === 0 && to.length === 1 && to[0] !== 'town' ? (byTheRoad(level) ?? undefined) : undefined }
  const gorge = level.houses?.houses.find((h) => h.plan === 'gorge')
  if (gorge !== undefined) {
    const { at, turn, hand } = U.net, facing = turn - (gorge.turn * Math.PI) / 2
    return { what: 'net', at: add(placed(gorge, at), scale(ahead(facing), hand.out)), high: hand.high, facing }
  }
  for (const [zone, room] of (level.rooms ?? []).entries()) {
    const kind = hallKind(room)
    if (kind === 'landing') {
      const bay = furnitureOf(room).find((f) => f.kind === 'bay')
      if (bay === undefined) continue
      // The bay's own +X as its front looks into the room.
      const { x, out, high } = U.sling.hand, facing = exact.atan2(bay.front.x, bay.front.z), aside = { x: exact.cos(facing), z: -exact.sin(facing) }
      return { what: 'sling', zone, at: add(bay.at, add(scale(aside, x), scale(bay.front, out))), high, facing }
    }
    if (kind === 'townroad' || kind === 'safari' || kind === 'high') {
      const what = kind === 'townroad' ? 'coat' : kind === 'safari' ? 'sack' : 'grate', T = U[what], at = what === 'grate' ? BASIN : U[what].at
      // The bench's front looks across the way through; the bundle's to the rail; the chain comes down on the side away from the terminal.
      const facing = hallFacing(room) + (what === 'coat' ? Math.PI / 2 : what === 'sack' ? -Math.PI / 2 : Math.PI)
      return { what, zone, at: add(hallPoint(room, at), scale(ahead(facing), T.hand.out)), high: T.hand.high, facing }
    }
    if (kind === 'woods') {
      const { at, hand } = U.hollow, facing = hallFacing(room) + Math.PI
      return { what: 'hollow', zone, at: add(hallPoint(room, at), scale(ahead(facing), hand.out)), high: hand.high, facing }
    }
  }
  return undefined
}

/** The hand's place on it, where he reaches it and it is not done; null: he does not. Its height is over the floor below ground, over the park above it. */
export function unaskedAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'unasked'>): Vec3 | null {
  const u = level.unasked, { player } = b
  if (u === undefined || b.unasked?.done !== undefined || distance(u.at, player.at) > U.reach) return null
  if (u.zone !== undefined) return wayOf(level, player.underground)?.zone === u.zone && inTheRoom(level.rooms![u.zone]!, player.at) ? { x: u.at.x, y: u.high, z: u.at.z } : null
  if (underGround(level, player) || player.inside !== null || player.jeep !== undefined || player.up !== undefined) return null
  const at = { x: u.at.x, y: groundAt(level, u.at) + u.high, z: u.at.z }
  return clear(level, yourEye(level, player), at) ? at : null
}
