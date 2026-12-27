/**
 * The town past its gate (R355; data/townEnd.ts has every number): how the way goes down into it, where its houses, its walls, its first lamp and
 * the men by it stand. From the gate alone, the same for every night. It is ground of the road's own land (roadLand.ts), so his feet, the
 * light and the picture know it. Pure.
 */
import type { RoadEnd, TownEnd } from '../../contract/journey.ts'
import type { LandLevel, LandPoint, LandStand, LandWay } from '../../contract/land.ts'
import { TOWN_END as T, TOWN_HOUSES, type TownCorner } from '../data/townEnd.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, distance, forward, right, scale, type Bounds, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { standOf } from '../land/place/dress.ts'
import { createRng } from '../rng.ts'
import { evenly, offLine, pointAlong } from './roadLine.ts'

type Gate = Pick<RoadEnd, 'at' | 'yaw'>

/** The place `s` metres past the gate's line and `side` to the right of who goes out by it. */
export const pastGate = ({ at, yaw }: Gate, s: number, side: number): Vec2 => add(at, add(scale(forward(yaw), -s), scale(right(yaw), -side)))
/** How far past the gate's line a place is, and how far to the right of who goes out by it. */
export function fromGate({ at, yaw }: Gate, p: Vec2): { readonly s: number; readonly side: number } {
  const f = forward(yaw), r = right(yaw), x = p.x - at.x, z = p.z - at.z
  return { s: -(x * f.x + z * f.z), side: -(x * r.x + z * r.z) }
}

/** How far the way has gone down, `s` metres past the gate. */
export function fallen(s: number): number {
  const { from, to, by } = T.falls, k = Math.max(0, Math.min(1, (s - from) / (to - from)))
  return -by * k * k * (3 - 2 * k)
}

export function townEnd(gate: Gate): TownEnd {
  const put = (s: number, side: number): Vec2 => pastGate(gate, s, side)
  const line = evenly(T.way.map(([s, side]) => put(s, side)), 4)
  const way: LandWay = { id: 'road:town', kind: 'drive', half: T.half, at: line.map((p): LandPoint => [p.x, p.z, fallen(fromGate(gate, p).s)]) }
  const lanes = T.lanes.map((l, i): LandWay => {
    const pts = evenly(l.at.map(([s, side]) => put(s, side)), 3)
    return { id: `road:town:${i}`, kind: 'drive', half: l.half, at: pts.map((p, k): LandPoint => [p.x, p.z, -T.falls.by * (l.from + ((l.to - l.from) * k) / (pts.length - 1))]) }
  })
  // Back up the way at the gate is into the leg, as the gate's own face looks.
  const back = exact.atan2(forward(gate.yaw).x, forward(gate.yaw).z)
  const houses = T.houses.map((h) => ({ make: TOWN_HOUSES.findIndex((x) => x.make === h.make), at: put(h.s, h.side), facing: back + h.turn }))
  const W = T.walls, from = offLine(line, put(W.from, 0)).along, to = offLine(line, put(W.to, 0)).along, bays = Math.round((to - from) / W.bay)
  const beside = (k: number, hand: number): Vec2 => { const q = pointAlong(line, from + ((to - from) * k) / bays); return add(q.at, scale({ x: -q.along.z, z: q.along.x }, hand * W.off)) }
  const cornerOf = (c: TownCorner): Vec2 => ('end' in c ? beside(bays, c.end) : onHouse(houses[c.house]!, c.x * TOWN_HOUSES[houses[c.house]!.make]!.half.x, TOWN_HOUSES[houses[c.house]!.make]!.half.z - 0.3))
  const between = T.closed.flatMap(([from, to]) => {
    const a = cornerOf(from), b = cornerOf(to), n = Math.max(1, Math.round(distance(a, b) / W.bay))
    return Array.from({ length: n }, (_, k) => ({ a: add(a, scale({ x: b.x - a.x, z: b.z - a.z }, k / n)), b: add(a, scale({ x: b.x - a.x, z: b.z - a.z }, (k + 1) / n)) }))
  })
  const walls = [1, -1].flatMap((hand) => Array.from({ length: bays }, (_, k) => ({ a: beside(k, hand), b: beside(k + 1, hand) })))
  return { gate: { at: gate.at, yaw: gate.yaw }, way, lanes, houses, walls: [...walls, ...between], lamp: put(T.lamp.s, T.lamp.side), stand: T.stand.map(([s, side]) => put(s, side)), among: T.among.stand.map(([s, side]) => put(s, side)) }
}

/** What of a house stops a body: its outline, round its own middle turned as it is drawn (its front along its +Z). */
const corner = (h: TownEnd['houses'][number], x: number, z: number): Vec2 => ({ x: h.at.x + x * exact.cos(h.facing) + z * exact.sin(h.facing), z: h.at.z - x * exact.sin(h.facing) + z * exact.cos(h.facing) })
export const onHouse = corner

/** What of the town stops a foot: its houses and its walls, on the ground they stand on (`y`). */
export function townColliders(town: TownEnd, y: (p: Vec2) => number): Collider[] {
  const wall = (id: string, a: Vec2, b: Vec2, thickness: number, high: number): Collider => { const foot = y(scale(add(a, b), 0.5)); return { id, shape: { kind: 'wall', a, b, thickness }, blocksMove: true, blocksSight: true, band: { from: foot - 2, to: foot + high } } }
  return [
    ...town.houses.flatMap((h, i) => {
      const { half, eaves } = TOWN_HOUSES[h.make]!, x = half.x - 0.15, z = half.z - 0.15
      const at = [corner(h, -x, -z), corner(h, x, -z), corner(h, x, z), corner(h, -x, z)]
      return at.map((a, k) => wall(`town:house:${i}:${k}`, a, at[(k + 1) % 4]!, 0.3, eaves))
    }),
    ...town.walls.map((w, i) => wall(`town:wall:${i}`, w.a, w.b, T.walls.thick, T.walls.high)),
    { id: 'town:lamp', shape: { kind: 'circle', center: town.lamp, radius: 0.24 }, blocksMove: true, blocksSight: false },
    // Each of them where he stands is the state's to know (who lives): breach/townRoad.ts.
  ]
}

/** The land it lies on: its ways, the ground beside them kept open, what grows there; and the land's bounds with it. */
export function townLand(town: TownEnd, bounds: Bounds, seed: number): Pick<LandLevel, 'ways' | 'clearings' | 'stands' | 'bounds'> {
  const { gate } = town, line = town.way.at.map(([x, z]) => ({ x, z })), O = T.open
  const far = [-60, 60].map((side) => pastGate(gate, T.beyond, side))
  const clearings: { at: Vec2; radius: number }[] = []
  for (let s = O.from; s <= O.to; s += O.every) {
    const mid = pointAlong(line, offLine(line, pastGate(gate, s, 0)).along), side = { x: -mid.along.z, z: mid.along.x }
    for (const hand of [-1, 0, 1]) clearings.push({ at: add(mid.at, scale(side, hand * O.aside)), radius: O.radius })
  }
  town.houses.forEach((h) => clearings.push({ at: h.at, radius: TOWN_HOUSES[h.make]!.half.x + 2.5 }))
  const rng = createRng(seed).fork('town'), stands: LandStand[] = []
  for (let i = 0; i < 90 && stands.length < 20; i++) {
    const p = pastGate(gate, 26 + 92 * rng.next(), (rng.next() < 0.5 ? -1 : 1) * (9 + 24 * rng.next())), s = standOf(rng.next() < 0.6 ? 'tree' : 'thicket', rng.next(), rng.next() * Math.PI * 2), reach = s.radius + (s.half ?? 0)
    const ways = [line, ...town.lanes.map((l) => l.at.map(([x, z]) => ({ x, z })))]
    if (ways.some((w) => offLine(w, p).d < reach + 4.6) || town.houses.some((h) => distance(h.at, p) < 7 + reach) || stands.some((o) => distance(o.at, p) < 6) || distance(town.lamp, p) < 12) continue
    stands.push({ id: `town:${i}`, at: p, ...s })
  }
  return {
    ways: [town.way, ...town.lanes], clearings, stands,
    bounds: { min: { x: Math.min(bounds.min.x, ...far.map((p) => p.x)), z: Math.min(bounds.min.z, ...far.map((p) => p.z)) }, max: { x: Math.max(bounds.max.x, ...far.map((p) => p.x)), z: Math.max(bounds.max.z, ...far.map((p) => p.z)) } },
  }
}
