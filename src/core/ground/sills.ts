/**
 * 555 (playtest day-6, 2026-12-27): the sills he gets over (HEIGHTS.sill): the wall under a window that has lost its glass, a half door, a kitchen's hatch, and a wall that ends at his chest (level/built.ts calls each a `sill`), wherever the
 * floor on its far side is no farther under his own than he is tall. Out of an upper floor's window nobody goes; there the sill is wall. Only his own feet ask this (breach/pastThings.ts).
 */
import { distance } from '../geom/vec2.ts'
import { HEIGHTS } from '../data/ground.ts'
import { PLAYER } from '../data/breach.ts'
import { collidersIn } from '../geom/colliders.ts'
import { shapeBounds, signedDistance, type Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { floorAt, underFoot, type World } from './world.ts'

const kept = new WeakMap<World, ReadonlyMap<Collider, number>>()

/** 657: a security hut's counter, open over it to the roof. He is over it off what stands before it (its ammunition chest), his head low; from the floor it holds him (breach/pastThings.ts getsOver). */
export const isHutCounter = (c: Pick<Collider, 'id'>): boolean => /^stationBody:\d+#counter$/.test(c.id)

/** Each with the room there is over it, metres. */
export function sillsOf(w: World): ReadonlyMap<Collider, number> {
  const had = kept.get(w)
  if (had !== undefined) return had
  const out = new Map<Collider, number>()
  for (const c of w.set.colliders) {
    if (c.band === undefined || !(/^built:.+:sill:[\d.]+$/.test(c.id) || isHutCounter(c))) continue
    const [mid, across] = acrossOf(c), top = c.band.to
    const [a, b] = [1, -1].map((s) => floorAt(w, { x: mid.x + across.x * s, z: mid.z + across.z * s }, top)) as [number, number]
    if (Math.abs(a - b) > HEIGHTS.sill.drop) continue
    const over = collidersIn(w.set, { min: { x: mid.x - 0.05, z: mid.z - 0.05 }, max: { x: mid.x + 0.05, z: mid.z + 0.05 } }, (q) => q.blocksMove && q.band !== undefined && q.band.from >= top && signedDistance(q.shape, mid).distance < 0.05)
    // A house's footing, with its wall on it, is no sill.
    const room = Math.min(...over.map((q) => q.band!.from)) - top
    if (room >= HEIGHTS.sill.low - 1e-6) out.set(c, room)
  }
  kept.set(w, out)
  return out
}

/** The middle of it, and from there the way across the wall to where he stands clear of it. */
function acrossOf(c: Collider): readonly [mid: Vec2, across: Vec2] {
  const s = c.shape
  if (s.kind === 'wall') {
    const long = distance(s.a, s.b), off = (s.thickness / 2 + PLAYER.radius) / long
    return [{ x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 }, { x: -(s.b.z - s.a.z) * off, z: (s.b.x - s.a.x) * off }]
  }
  const { min, max } = shapeBounds(c.shape), [w, d] = [max.x - min.x, max.z - min.z]
  return [{ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }, w < d ? { x: w / 2 + PLAYER.radius, z: 0 } : { x: 0, z: d / 2 + PLAYER.radius }]
}

/** On his way up he ducks when his head is this near under the window's. */
const DUCKS = 0.3

/** The room over the sill he is getting over with his feet at `feet`, up on it or on his way up or down, where that is less than `tall`; null: he is in no window, or stands up in it. */
export function sillUnder(w: World, at: Vec2, feet: number, tall: number): number | null {
  if (sillsOf(w).size === 0 || feet - underFoot(w, at, feet) < 0.03) return null
  const r = PLAYER.radius + 0.25
  let room = tall
  for (const c of collidersIn(w.set, { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }, (q) => sillsOf(w).has(q))) if (signedDistance(c.shape, at).distance < r && Math.abs(c.band!.to - feet) < HEIGHTS.past.over && feet + tall + DUCKS > c.band!.to + sillsOf(w).get(c)!) room = Math.min(room, sillsOf(w).get(c)!)
  return room < tall ? room : null
}
