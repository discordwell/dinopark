/**
 * The second sheet of the paper map (R342): the island, his areas by their names, the roads between them and the town. Drawn from the island's own plan
 * (data/areas.ts) and from which areas are his and which the night goes through; nothing the night did is on it, for it was printed before. Pure.
 */
import type { Journey } from '../../contract/journey.ts'
import type { IslePaper } from '../../contract/paper.ts'
import type { Bounds, Vec2 } from '../geom/vec2.ts'
import { AREAS, TOWN, areaSpec, kindOf, zoneOf, type HeartId } from '../data/areas.ts'
import { isleRoads } from '../data/isleRoads.ts'
import { WAY_OF } from '../data/waysIn.ts'
import * as exact from '../geom/exactMath.ts'

const SHORE = 110
/** Every area's ground and the town's, and the shore round them, as far as the picture of the island goes. */
export const ISLAND_BOUNDS: readonly Bounds[] = [...AREAS.map((a) => ({ min: { x: a.x, z: a.z }, max: { x: a.x + 720, z: a.z + 480 } })), { min: { x: TOWN.x - 170, z: TOWN.z - 120 }, max: { x: TOWN.x + 170, z: TOWN.z + 120 } }]
  .map(({ min, max }) => ({ min: { x: min.x - SHORE, z: min.z - SHORE }, max: { x: max.x + SHORE, z: max.z + SHORE } }))

const known = new WeakMap<Journey['areas'], IslePaper>()

export function isleSheetOf(j: Pick<Journey, 'areas' | 'owns' | 'names'>): IslePaper {
  let sheet = known.get(j.areas)
  if (sheet === undefined) known.set(j.areas, (sheet = {
    areas: [...AREAS, ...j.owns.filter((id) => zoneOf(id).at !== null).map(areaSpec)].map((a) => {
      const id = a.id as HeartId, hall = j.areas.includes(id), way = hall ? WAY_OF[kindOf(id)] : undefined
      return { id: a.id, kind: a.id === 'lake' ? a.id : kindOf(id), name: j.names?.[id] ?? a.name, at: { x: a.x, z: a.z }, land: a.land, own: j.owns.includes(id), hall, ...(way === undefined ? {} : { way }) }
    }),
    size: { x: 720, z: 480 }, roads: isleRoads(j.owns).map((l) => l.map(([x, z]) => ({ x, z }))), town: { x: TOWN.x, z: TOWN.z },
  }))
  return sheet
}

/** The shortest way along the island's roads between the road's places nearest `from` and `to`: what he walked, for his pen to follow. Roads meet at a corner of one that lies on another. */
export function alongRoads(roads: readonly (readonly Vec2[])[], from: Vec2, to: Vec2): readonly Vec2[] {
  const corners = roads.flat(), far = (a: Vec2, b: Vec2): number => exact.hypot2(a.x - b.x, a.z - b.z)
  const on = (p: Vec2, a: Vec2, b: Vec2): boolean => Math.abs(far(a, p) + far(p, b) - far(a, b)) < 0.5
  const key = (p: Vec2): string => `${p.x},${p.z}`
  const next = new Map<string, { readonly at: Vec2; readonly to: Vec2[] }>(corners.map((p) => [key(p), { at: p, to: [] }]))
  for (const r of roads) for (let i = 1; i < r.length; i++) {
    const [a, b] = [r[i - 1]!, r[i]!], stops = [...new Map(corners.filter((p) => on(p, a, b)).map((p) => [key(p), p])).values()].sort((p, q) => far(a, p) - far(a, q))
    for (let k = 1; k < stops.length; k++) { next.get(key(stops[k - 1]!))!.to.push(stops[k]!); next.get(key(stops[k]!))!.to.push(stops[k - 1]!) }
  }
  const nearest = (p: Vec2): Vec2 => corners.reduce((a, c) => (far(c, p) < far(a, p) ? c : a))
  const [start, end] = [nearest(from), nearest(to)], cost = new Map([[key(start), 0]]), back = new Map<string, Vec2>(), open = [start]
  while (open.length > 0) {
    const p = open.splice(open.reduce((m, q, i) => (cost.get(key(q))! < cost.get(key(open[m]!))! ? i : m), 0), 1)[0]!
    if (p === end) break
    for (const q of next.get(key(p))!.to) {
      const c = cost.get(key(p))! + far(p, q)
      if (c < (cost.get(key(q)) ?? Infinity)) { cost.set(key(q), c); back.set(key(q), p); open.push(q) }
    }
  }
  const way = [end]
  while (key(way[0]!) !== key(start)) { const p = back.get(key(way[0]!)); if (p === undefined) return [from, to]; way.unshift(p) }
  return way
}
