/**
 * Derived facts of the park that several units read: pen facts (r13 to r17), the walk's shape
 * (r18), service roads (r38) and distances along the walk and roads (r36, r49, r57). Written with
 * the contract so that ratings, operations and the generator need no other unit's code; owned by
 * unit `park` from here on. Each is a pure function of the park (and the risk record).
 */
import type { PenFacts, Refusal, WalkCheck } from '../../contract/builder.ts'
import type { PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { ParkState, PenState, RiskRecord } from '../../contract/park.ts'
import { PEN_FACTS } from '../data/economy.ts'
import { DEFECTS, SEAT } from '../data/risk.ts'
import { SPECIES } from '../data/species.ts'
import { cellX, cellY } from '../ids.ts'
import { createRng } from '../rng.ts'
import { buildingCells, neighbours, penCells, penSide, straightCells } from './footprint.ts'

/** Chebyshev gap between two sets of cells: 1 when they touch, 0 when they overlap. */
export function gapBetween(a: readonly SiteCell[], b: readonly SiteCell[]): number {
  let best = Infinity
  for (const p of a) {
    for (const q of b) {
      const d = Math.max(Math.abs(cellX(p) - cellX(q)), Math.abs(cellY(p) - cellY(q)))
      if (d < best) best = d
    }
  }
  return best
}

/** r17: whether a pen hides a defect, drawn from the map seed and the pen id alone. */
export const defectRoll = (mapSeed: number, pen: PenId): number => createRng(mapSeed).fork(`defect:${pen}`).next()

/**
 * The cells a person can walk to from the visitor center without crossing water. A command center
 * or the strongpoint outside it would leave the player stranded at night.
 */
export function dryReach(park: Pick<ParkState, 'terrain' | 'visitorCenter'>): Set<SiteCell> {
  const start = buildingCells('visitorCenter', park.visitorCenter).filter((c) => park.terrain[c] !== 'water')
  const seen = new Set<SiteCell>(start)
  const queue = [...start]
  for (let cell = queue.shift(); cell !== undefined; cell = queue.shift()) {
    for (const n of neighbours(cell)) {
      if (seen.has(n) || park.terrain[n] === 'water') continue
      seen.add(n)
      queue.push(n)
    }
  }
  return seen
}

/** R39: every command center standing, the occupied one first. */
export const commandCenterCorners = (park: Pick<ParkState, 'bunker' | 'otherCenters'>): SiteCell[] => [...(park.bunker === null ? [] : [park.bunker]), ...park.otherCenters]

/** R39: how far a pen lies from a command center, nearest cell to nearest cell, counted as a gap is (r1). */
export const seatDistance = (center: SiteCell, pen: Pick<PenState, 'species' | 'corner'>): number => gapBetween(buildingCells('bunker', center), penCells(pen))

/** R39: the pens the occupied command center watches, nearest first. */
export function watchedPens(park: Pick<ParkState, 'bunker' | 'pens'>, from: SiteCell | null = park.bunker): PenState[] {
  if (from === null) return []
  return park.pens
    .map((pen) => ({ pen, d: seatDistance(from, pen) }))
    .filter((p) => p.d <= SEAT.watchCells)
    .sort((a, b) => a.d - b.d || a.pen.id - b.pen.id)
    .map((p) => p.pen)
}

export const riskScore = (risk: RiskRecord): number => risk.acts.reduce((sum, act) => sum + act.points, 0)

/** Every cell a building, station or pen stands on, by what stands there. */
export function occupancy(park: ParkState): Map<SiteCell, 'pen' | 'building' | 'station'> {
  const out = new Map<SiteCell, 'pen' | 'building' | 'station'>()
  for (const pen of park.pens) for (const c of penCells(pen)) out.set(c, 'pen')
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner !== null) for (const c of buildingCells(kind, corner)) out.set(c, 'building')
  }
  for (const corner of park.otherCenters) for (const c of buildingCells('bunker', corner)) out.set(c, 'building')
  // His yards and the halt have walls: the cut stood a hut in a yard of his (built 2, 2026-12-27).
  for (const h of park.laid?.houses ?? []) for (const c of h.cells) out.set(c, 'building')
  for (const c of park.stations) out.set(c, 'station')
  return out
}

export function penFacts(park: ParkState, risk: RiskRecord, pen: PenState): PenFacts {
  const cells = penCells(pen)
  const side = penSide(pen)
  const spec = SPECIES[pen.species]
  const forest = cells.filter((c) => park.terrain[c] === 'forest').length
  const watched = watchedPens(park).some((p) => p.id === pen.id)
  const hungry =
    spec.builder.diet === 'pred' &&
    park.pens.some((other) => other.id !== pen.id && SPECIES[other.species].builder.diet === 'herb' && gapBetween(cells, penCells(other)) <= PEN_FACTS.hungryRangeCells)
  return {
    pen: pen.id,
    cells,
    fenceCells: 4 * side,
    gate: pen.front ?? gateOf(park, cells),
    habitat: forest / cells.length >= PEN_FACTS.habitatForestShare,
    hungry,
    tunnel: park.keeperTunnels.some((t) => t.pen === pen.id),
    deck: park.views.some((v) => v.pen === pen.id && v.kind === 'deck'),
    defect: !watched && defectRoll(park.mapSeed, pen.id) < DEFECTS.chance,
    watched,
  }
}

/** r13: the cell just outside the fence that is nearest the walk (first in row order on a tie); with no walk, the cell below the pen's centre. */
function gateOf(park: ParkState, cells: readonly SiteCell[]): SiteCell {
  const inside = new Set(cells)
  const outside = [...new Set(cells.flatMap(neighbours))].filter((c) => !inside.has(c)).sort((a, b) => a - b)
  if (park.walk.length === 0) return outside[outside.length - 1] ?? (cells[0] as SiteCell)
  let best = outside[0] as SiteCell
  let bestGap = Infinity
  for (const c of outside) {
    const gap = gapBetween([c], park.walk)
    if (gap < bestGap) {
      best = c
      bestGap = gap
    }
  }
  return best
}

export const allPenFacts = (park: ParkState, risk: RiskRecord): Map<PenId, PenFacts> =>
  new Map(park.pens.map((pen) => [pen.id, penFacts(park, risk, pen)]))

export const visitorCenterCells = (park: ParkState): SiteCell[] => buildingCells('visitorCenter', park.visitorCenter)

const touches = (cell: SiteCell, cells: readonly SiteCell[]): boolean => neighbours(cell).some((n) => cells.includes(n))

/**
 * r18: the walk is joined (each cell touches the one before), leaves from and returns to the
 * visitor center, and reaches every stop in the order the player set.
 */
export function walkCheck(park: ParkState): WalkCheck {
  const refusals: Refusal[] = []
  const vc = visitorCenterCells(park)
  const walk = park.walk
  if (walk.length === 0) refusals.push({ code: 'missing', what: 'walk' })
  walk.forEach((cell, i) => {
    const before = walk[i - 1]
    if (before !== undefined && before !== cell && !neighbours(before).includes(cell)) refusals.push({ code: 'walkNotJoined', at: cell })
  })
  const first = walk[0]
  const last = walk[walk.length - 1]
  if (first !== undefined && last !== undefined && vc.length > 0 && (!touches(first, vc) || !touches(last, vc))) refusals.push({ code: 'walkNotClosed' })
  // r18: each stop's moment is the first time the walk reaches it after the previous stop's moment.
  const stops: { view: ViewId; at: number }[] = []
  let from = 0
  for (const id of park.stops) {
    const view = park.views.find((v) => v.id === id)
    if (!view) continue
    const cells = new Set(view.cells)
    let at = -1
    for (let i = from; i < walk.length; i++) {
      if (cells.has(walk[i] as SiteCell)) {
        at = i
        break
      }
    }
    if (at < 0) {
      refusals.push({ code: 'stopNotReached', view: id })
      continue
    }
    stops.push({ view: id, at })
    // A glass tunnel's moment spans its cells; the next stop comes after its last cell on the walk.
    while (at + 1 < walk.length && cells.has(walk[at + 1] as SiteCell)) at++
    from = at + 1
  }
  for (const view of park.views) if (!park.stops.includes(view.id)) refusals.push({ code: 'stopNotReached', view: view.id })
  const [head, ...rest] = refusals
  if (head) return { ok: false, refusals: [head, ...rest] }
  return { ok: true, stops }
}

/**
 * r38: every building and station gets a free service road to the nearest cell of the walk: the
 * shortest run of dry cells outside pens and other buildings, first found in neighbour order.
 * Returned without the building's own cells and without the walk cell it reaches.
 */
export function serviceRoads(park: ParkState): Map<SiteCell, SiteCell[]> {
  const roads = new Map<SiteCell, SiteCell[]>()
  if (park.walk.length === 0) return roads
  const walk = new Set(park.walk)
  const taken = occupancy(park)
  const sources: { key: SiteCell; cells: SiteCell[] }[] = []
  for (const kind of ['lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner !== null) sources.push({ key: corner, cells: buildingCells(kind, corner) })
  }
  for (const corner of park.otherCenters) sources.push({ key: corner, cells: buildingCells('bunker', corner) })
  for (const s of park.stations) sources.push({ key: s, cells: [s] })
  for (const { key, cells } of sources) {
    const own = new Set(cells)
    const from = new Map<SiteCell, SiteCell | null>(cells.map((c) => [c, null]))
    const queue = [...cells]
    let reached: SiteCell | null = null
    while (queue.length > 0 && reached === null) {
      const cell = queue.shift() as SiteCell
      for (const n of neighbours(cell)) {
        if (from.has(n)) continue
        if (walk.has(n)) {
          from.set(n, cell)
          reached = n
          break
        }
        // Roads pass through stations (section 8's maps run the bunker's road through one).
        if (park.terrain[n] === 'water' || (taken.has(n) && taken.get(n) !== 'station' && !own.has(n))) continue
        from.set(n, cell)
        queue.push(n)
      }
    }
    const road: SiteCell[] = []
    for (let c = reached === null ? null : from.get(reached) ?? null; c !== null && !own.has(c); c = from.get(c) ?? null) {
      if (taken.get(c) !== 'station') road.push(c)
    }
    roads.set(key, road.reverse())
  }
  return roads
}

/** Walk and service road cells: the network that rules 36, 49 and 57 measure along. */
export function networkCells(park: ParkState): Set<SiteCell> {
  const out = new Set<SiteCell>(park.walk)
  for (const road of serviceRoads(park).values()) for (const c of road) out.add(c)
  return out
}

/**
 * Cells along the network from any of `from` (a building's or station's own cells may be
 * included: they join the network through their road). Cells off the network are absent.
 */
export function networkDistances(park: ParkState, from: readonly SiteCell[]): Map<SiteCell, number> {
  const net = networkCells(park)
  for (const c of from) net.add(c)
  const dist = new Map<SiteCell, number>(from.map((c) => [c, 0]))
  const queue = [...from]
  while (queue.length > 0) {
    const cell = queue.shift() as SiteCell
    const d = dist.get(cell) as number
    for (const n of neighbours(cell)) {
      if (!net.has(n) || dist.has(n)) continue
      dist.set(n, d + 1)
      queue.push(n)
    }
  }
  return dist
}

/** The shortest network route between two cells, both ends included, or null. */
export function networkRoute(park: ParkState, from: readonly SiteCell[], to: readonly SiteCell[]): SiteCell[] | null {
  const net = networkCells(park)
  for (const c of [...from, ...to]) net.add(c)
  const goal = new Set(to)
  const prev = new Map<SiteCell, SiteCell | null>(from.map((c) => [c, null]))
  const queue = [...from]
  while (queue.length > 0) {
    const cell = queue.shift() as SiteCell
    if (goal.has(cell)) {
      const out: SiteCell[] = []
      for (let c: SiteCell | null = cell; c !== null; c = prev.get(c) ?? null) out.push(c)
      return out.reverse()
    }
    for (const n of neighbours(cell)) {
      if (!net.has(n) || prev.has(n)) continue
      prev.set(n, cell)
      queue.push(n)
    }
  }
  return null
}
