/**
 * The second sheet of the paper map (R342): the island, his zones by their names on their own squares, the roads between them and the town. Drawn from where they lay as the night began
 * and from which of them the night goes through; nothing the night did is on it, for it was printed before. Pure.
 */
import type { Journey } from '../../contract/journey.ts'
import type { IslePaper } from '../../contract/paper.ts'
import type { Bounds, Vec2 } from '../geom/vec2.ts'
import { SQUARE_M, TOWN, areaSpec, kindOf } from '../data/areas.ts'
import { SQUARES, colOf, rowOf, squareIs } from '../data/squares.ts'
import { WAY_OF } from '../data/waysIn.ts'
import * as exact from '../geom/exactMath.ts'
import { waysOf } from '../squares/ways.ts'

const SHORE = 110
/** Every square that is no sea, and the shore round them, as far as the picture of the island goes. */
export const ISLAND_BOUNDS: readonly Bounds[] = SQUARES.filter((q) => squareIs(q) !== 'sea').map((q) => ({ min: { x: colOf(q) * SQUARE_M, z: rowOf(q) * SQUARE_M }, max: { x: (colOf(q) + 1) * SQUARE_M, z: (rowOf(q) + 1) * SQUARE_M } }))
  .map(({ min, max }) => ({ min: { x: min.x - SHORE, z: min.z - SHORE }, max: { x: max.x + SHORE, z: max.z + SHORE } }))

/** `bare`: those of a night with no cable (Journey.noCable). */
const known = new WeakMap<Journey['areas'], IslePaper>(), bare = new WeakMap<Journey['areas'], IslePaper>()
const LAKE = SQUARES.filter((q) => squareIs(q) === 'lake'), corner = { x: Math.min(...LAKE.map(colOf)) * SQUARE_M, z: Math.min(...LAKE.map(rowOf)) * SQUARE_M }

export function isleSheetOf(j: Pick<Journey, 'areas' | 'owns' | 'names' | 'zones' | 'noCable'>): IslePaper {
  const kept = j.noCable === true ? bare : known
  let sheet = kept.get(j.areas)
  if (sheet === undefined) {
    const ways = waysOf(j.zones)
    kept.set(j.areas, (sheet = {
      areas: [
        { id: 'lake', kind: 'lake', name: 'The lake', at: { x: corner.x - 110, z: corner.z }, land: 'meadow', own: false, hall: false },
        ...ways.zones.filter((z) => j.owns.includes(z.id)).map((z) => {
          const s = areaSpec(z.id), hall = j.areas.includes(z.id), // Of several of a kind only the first he comes to has it (ZoneRoom.plan), and which that is nobody knew as this was printed.
            // Nor a cable where none hangs (691).
            its = hall && j.areas.filter((a) => kindOf(a) === kindOf(z.id)).length === 1 ? WAY_OF[kindOf(z.id)] : undefined, way = its === 'cable' && j.noCable === true ? undefined : its
          return {
            id: z.id, kind: kindOf(z.id), name: j.names?.[z.id] ?? s.name, at: { x: s.x, z: s.z }, land: z.land ?? s.land, own: true, hall, ...(way === undefined ? {} : { way }),
            on: { squares: z.squares.map((q) => ({ x: colOf(q) * SQUARE_M, z: rowOf(q) * SQUARE_M })), halt: ways.halt(z.id) },
          }
        }),
      ],
      size: { x: 720, z: 480 }, roads: ways.roads.filter((r) => !r.hidden).map((r) => r.line), between: ways.roads.filter((r) => r.hidden).map((r) => r.line), town: { x: TOWN.x, z: TOWN.z },
    }))
  }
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
