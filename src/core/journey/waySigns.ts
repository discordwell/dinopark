/**
 * R402: the keepers' boards that show an area's own way down to its hall (data/waysIn.ts): the first in sight of the gate, then one after another beside the way one walks to the house, and one
 * before it. Each is a picture of that way and of no other, lit, and has no word and no arrow: whoever has seen the first knows at the gate that this area is another one. Laid once with the level.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { ownWay } from '../breach/wayPlaces.ts'
import { HEIGHTS } from '../data/ground.ts'
import * as exact from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Spot, type Vec2 } from '../geom/vec2.ts'
import { openNear, PERSON, wayBetween } from '../ground/ways.ts'
import { fitsAt, groundAt, inTheWay, worldOf } from '../ground/world.ts'

/** Metres along the way from the gate to the first, from each to the next, and from the last to the house's own gate or door; how far off the way's middle; half a board's width. */
const SIGNS = { first: 24, every: 78, last: 30, off: [2.7, 3.3, 4, 4.8], half: 1.3, post: 0.12, high: 4.6 } as const

/** The place `metres` along a way of places, and the way it goes there. */
function along(at: readonly Spot[], metres: number): { readonly at: Vec2; readonly dir: Vec2 } | null {
  let left = metres
  for (let i = 1; i < at.length; i++) {
    const [a, b] = [at[i - 1]!, at[i]!], long = distance(a, b)
    if (left <= long && long > 1e-6) return { at: add(a, scale(sub(b, a), left / long)), dir: scale(sub(b, a), 1 / long) }
    left -= long
  }
  return null
}

export function withWaySigns(level: BreachLevel): BreachLevel {
  const own = level.road === undefined ? ownWay(level) : null, gate = level.way?.town.gate.at
  if (own === null || gate === undefined) return level
  const spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) }), from = openNear(level, 'person', spot(gate), 14), to = openNear(level, 'person', spot(own.h.gate.outside), 6), way = from === null || to === null ? null : wayBetween(level, PERSON, from, to, 600_000)
  if (way === null || !way.there) return level
  const world = worldOf(level), signs: { readonly at: Vec2; readonly facing: number }[] = [], wanted: number[] = []
  for (let m = SIGNS.first as number; m < way.metres - SIGNS.last - SIGNS.every / 2; m += SIGNS.every) wanted.push(m)
  wanted.push(Math.max(SIGNS.first, way.metres - SIGNS.last))
  for (const m of wanted) {
    // Where there is room for it, a little farther on or back if there is none.
    const found = [0, 4, -4, 8, -8, 12, -12].flatMap((by) => { const on = along(way.at, m + by); return on === null ? [] : SIGNS.off.flatMap((off) => [1, -1].map((side) => ({ on, at: add(on.at, scale({ x: -on.dir.z, z: on.dir.x }, side * off)) }))) }).find(({ on, at }) => {
      const across = { x: -on.dir.z, z: on.dir.x }, y = groundAt(level, at)
      return [-SIGNS.half, 0, SIGNS.half].every((s) => { const p = add(at, scale(across, s)), g = groundAt(level, p); return Math.abs(g - y) < 0.35 && fitsAt(world, p, g, 0.5, HEIGHTS.you.stand) && !level.geometry.colliders.some((c) => inTheWay(c, g + 2.4, 2) && nearTo(c, p, 0.4)) }) && signs.every((s) => distance(s.at, at) > 20)
    })
    if (found !== undefined) signs.push({ at: found.at, facing: exact.atan2(-found.on.dir.x, -found.on.dir.z) })
  }
  if (signs.length === 0) return level
  const posts = signs.flatMap((s, i) => [-1, 1].map((side): Collider => {
    const center = add(s.at, scale({ x: exact.cos(s.facing), z: -exact.sin(s.facing) }, side * SIGNS.half)), y = groundAt(level, s.at)
    return { id: `waysign:${i}:${side}`, shape: { kind: 'circle', center, radius: SIGNS.post }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + SIGNS.high } }
  }))
  return { ...level, waySigns: signs, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...posts] } }
}

/** Whether something of a collider is within `metres` of `p` (its box is enough to keep a board out of a crown or a roof). */
const nearTo = (c: Collider, p: Vec2, metres: number): boolean => {
  const s = c.shape
  return s.kind === 'circle' ? distance(s.center, p) < s.radius + metres : false
}
