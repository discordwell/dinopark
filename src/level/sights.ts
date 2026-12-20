/**
 * Unit `level`. R99: what of the park the player built a walk brings into sight. A thing the player
 * built (a pen, or a building: the visitor center, the lab, a command center left closed, a station)
 * is seen from a point when some part of its ground lies within `ROUTE_SIGHT.metres` of it with a
 * clear line of sight (walls, buildings and forest block; wire and glass do not).
 */
import type { SiteCell } from '../contract/ids.ts'
import type { PublicPark } from '../contract/park.ts'
import { ROUTE_SIGHT } from '../core/data/level.ts'
import { lineOfSight } from '../core/geom/ray.ts'
import type { ColliderSet } from '../core/geom/colliders.ts'
import type { Vec2 } from '../core/geom/vec2.ts'
import { cellCentreWorld, cellX, cellY } from '../core/ids.ts'
import { buildingCells, penCells } from '../core/park/footprint.ts'
import * as exact from '../core/geom/exactMath.ts'

export interface Built {
  /** `pen:<id>`, `visitorCenter`, `lab`, `center:<corner>`, `station:<cell>`. */
  readonly id: string
  readonly kind: 'pen' | 'building'
  readonly cells: readonly SiteCell[]
}

/** The pens and buildings of a park, the command center you sat in and the strongpoint aside (the night starts at one and ends at the other). */
export function builtOf(park: PublicPark): Built[] {
  return [
    ...[...park.pens].sort((a, b) => a.id - b.id).map((p) => ({ id: `pen:${p.id}`, kind: 'pen' as const, cells: penCells(p) })),
    { id: 'visitorCenter', kind: 'building', cells: buildingCells('visitorCenter', park.visitorCenter) },
    { id: 'lab', kind: 'building', cells: buildingCells('lab', park.lab) },
    ...park.otherCenters.map((c) => ({ id: `center:${c}`, kind: 'building' as const, cells: buildingCells('bunker', c) })),
    ...park.stations.map((s) => ({ id: `station:${s}`, kind: 'building' as const, cells: [s] })),
  ]
}

/** The point of a cell's square nearest `at`, moved `ROUTE_SIGHT.nudgeMetres` back toward `at` (off its own wall). */
function nearestOf(cell: SiteCell, at: Vec2, m: number): { at: Vec2; d: number } {
  const x = Math.min(Math.max(at.x, cellX(cell) * m), (cellX(cell) + 1) * m)
  const z = Math.min(Math.max(at.z, cellY(cell) * m), (cellY(cell) + 1) * m)
  const d = exact.hypot2(at.x - x, at.z - z)
  if (d === 0) return { at: { x, z }, d }
  const k = Math.min(ROUTE_SIGHT.nudgeMetres, d) / d
  return { at: { x: x + (at.x - x) * k, z: z + (at.z - z) * k }, d }
}

/** Whether `built` is in sight from `at`. */
export function seesBuilt(colliders: ColliderSet, built: Built, at: Vec2, m: number): boolean {
  for (const c of built.cells) {
    const n = nearestOf(c, at, m)
    if (n.d === 0) return true
    if (n.d <= ROUTE_SIGHT.metres && lineOfSight(colliders, at, n.at)) return true
  }
  return false
}

/** Points every `ROUTE_SIGHT.sampleMetres` along a walk of cells, centre to centre; a jump between cells not side by side (a keeper tunnel) is underground and gives none. */
export function pointsAlong(cells: readonly SiteCell[], m: number): Vec2[] {
  const out: Vec2[] = []
  cells.forEach((c, i) => {
    const a = cellCentreWorld(c, m)
    if (i === 0) out.push(a)
    const next = cells[i + 1]
    if (next === undefined || Math.abs(cellX(next) - cellX(c)) + Math.abs(cellY(next) - cellY(c)) !== 1) return
    const b = cellCentreWorld(next, m)
    const steps = Math.round(m / ROUTE_SIGHT.sampleMetres)
    for (let k = 1; k <= steps; k++) out.push({ x: a.x + ((b.x - a.x) * k) / steps, z: a.z + ((b.z - a.z) * k) / steps })
  })
  return out
}

export interface RouteSights {
  /** Ids of the things built that the walk brings into sight. */
  readonly seen: ReadonlySet<string>
  /** Metres walked, and of them the metres from which nothing built is in sight. */
  readonly metres: number
  readonly blindMetres: number
}

/** R99: what a walk of `points` (a sample every `ROUTE_SIGHT.sampleMetres`) brings into sight. */
export function sightsAlong(colliders: ColliderSet, built: readonly Built[], points: readonly Vec2[], m: number): RouteSights {
  const seen = new Set<string>()
  let metres = 0
  let blindMetres = 0
  points.forEach((p, i) => {
    const step = i === 0 ? 0 : exact.hypot2(p.x - (points[i - 1] as Vec2).x, p.z - (points[i - 1] as Vec2).z)
    let any = false
    for (const b of built) {
      if (seen.has(b.id) && any) continue
      if (seesBuilt(colliders, b, p, m)) {
        seen.add(b.id)
        any = true
      }
    }
    metres += step
    if (!any) blindMetres += step
  })
  return { seen, metres, blindMetres }
}
