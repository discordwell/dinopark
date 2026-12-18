/**
 * Unit `scripted`. R67's advisor-follower: a builder that does only what the advisor's line on
 * screen says, in the order it says it, and nothing else. Where a line leaves a choice open (which
 * cell, which animal when none is named) it takes the plainest one a person would: the nearest
 * legal cell, the first animal in the lab's list. Its walk has one of two shapes: `linear` goes
 * out past every pen and comes back the same way, `sprawling` comes back by another way where
 * there is one.
 */
import type { BuilderCommand, BuildRound } from '../../contract/builder.ts'
import type { BuildAct, BuilderInput, SeedAct } from '../../contract/game.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { ParkState, PenState, SpeciesId } from '../../contract/park.ts'
import type { AdvisorLine } from '../../contract/view.ts'
import { PLACEMENT } from '../data/regulation.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { cellX, cellY } from '../ids.ts'
import { applyCommand, checkCommand, spurTo } from '../park/commands.ts'
import { occupancy, walkCheck } from '../park/facts.ts'
import { buildingCells, neighbours, penCells, straightCells } from '../park/footprint.ts'
import { regulationOverlay } from '../park/regulation.ts'
import { bestPlacement } from '../ratings/advice.ts'
import { demoDay } from '../ratings/funding.ts'
import { builderAdvice } from '../view/advisor.ts'

export type WalkShape = 'linear' | 'sprawling'

export interface FollowerPlan {
  readonly shape: WalkShape
  /** The first animal when the advisor names none; null takes the first starter the lab lists. */
  readonly demo: SpeciesId | null
}

const command = (c: BuilderCommand): BuilderInput => ({ kind: 'command', command: c })

const roundOf = (state: SeedAct | BuildAct): BuildRound => (state.act === 'seed' ? 'seed' : state.round)

const ALL_CELLS: readonly SiteCell[] = Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell)

/** The advisor's line as the builder screen shows it (src/core/view/builderView.ts `builderView`). */
export function advisorLine(state: SeedAct | BuildAct): AdvisorLine {
  const round = roundOf(state)
  const main: BuilderCommand = round === 'seed' ? { kind: 'presentDemo' } : { kind: 'openPark' }
  const check = checkCommand(state.park, state.risk, main, round)
  const demo = round === 'seed' ? demoDay(state.park, state.risk) : null
  return builderAdvice(state, check.ok ? [] : check.refusals, demo && { thrill: demo.demoThrill, needed: demo.gate })
}

const ok = (state: SeedAct | BuildAct, c: BuilderCommand): boolean => checkCommand(state.park, state.risk, c, roundOf(state)).ok

/** Manhattan distance between two cells. */
const steps = (a: SiteCell, b: SiteCell): number => Math.abs(cellX(a) - cellX(b)) + Math.abs(cellY(a) - cellY(b))
const nearestSteps = (c: SiteCell, to: readonly SiteCell[]): number => Math.min(...to.map((t) => steps(c, t)))

const gateCells = (park: ParkState): SiteCell[] => buildingCells('visitorCenter', park.visitorCenter)

/** Cells the walk may cross: dry and free of pens, buildings and stations. */
function walkable(park: ParkState): Set<SiteCell> {
  const taken = occupancy(park)
  return new Set(ALL_CELLS.filter((c) => park.terrain[c] !== 'water' && !taken.has(c)))
}

/** A shortest run of walkable cells from `from` (excluded) to any of `to` (included), dearer through `avoid`. */
function route(open: ReadonlySet<SiteCell>, from: readonly SiteCell[], to: ReadonlySet<SiteCell>, avoid: ReadonlySet<SiteCell> = new Set()): SiteCell[] | null {
  // Dijkstra with costs 1 and 4, by buckets; small grid.
  const dist = new Map<SiteCell, number>()
  const prev = new Map<SiteCell, SiteCell | null>()
  const buckets: SiteCell[][] = []
  const push = (c: SiteCell, d: number, p: SiteCell | null): void => {
    if ((dist.get(c) ?? Infinity) <= d) return
    dist.set(c, d)
    prev.set(c, p)
    ;(buckets[d] ??= []).push(c)
  }
  for (const f of from) push(f, 0, null)
  for (let d = 0; d < buckets.length; d++) {
    for (const c of buckets[d] ?? []) {
      if (dist.get(c) !== d) continue
      if (to.has(c) && !from.includes(c)) {
        const path: SiteCell[] = []
        let at: SiteCell | null = c
        while (at !== null && !from.includes(at)) {
          path.unshift(at)
          at = prev.get(at) ?? null
        }
        return path
      }
      for (const n of neighbours(c)) if (open.has(n)) push(n, d + (avoid.has(n) ? 4 : 1), c)
    }
  }
  return null
}

/** The cell each pen is seen from: its view's cell, or the free cell at its fence nearest the visitor center. */
function lookouts(park: ParkState, open: ReadonlySet<SiteCell>): Map<PenId, SiteCell> {
  const out = new Map<PenId, SiteCell>()
  const gate = gateCells(park)
  for (const pen of park.pens) {
    const view = park.views.find((v) => v.pen === pen.id && v.kind !== 'glass')
    if (view?.cells[0] !== undefined) {
      out.set(pen.id, view.cells[0])
      continue
    }
    const inside = new Set(penCells(pen))
    const ring = [...new Set(penCells(pen).flatMap(neighbours))].filter((c) => !inside.has(c) && open.has(c))
    ring.sort((a, b) => nearestSteps(a, gate) - nearestSteps(b, gate) || a - b)
    if (ring[0] !== undefined) out.set(pen.id, ring[0])
  }
  return out
}

/** The whole walk the follower would lay for the pens as they stand: out past each in order, and back. */
function plannedWalk(park: ParkState, shape: WalkShape): SiteCell[] | null {
  const open = walkable(park)
  for (const v of park.views) for (const c of v.cells) open.add(c)
  const gate = gateCells(park)
  const doors = [...new Set(gate.flatMap(neighbours))].filter((c) => open.has(c))
  const looks = lookouts(park, open)
  const targets = park.pens.flatMap((p) => {
    const c = looks.get(p.id)
    return c === undefined ? [] : [c]
  })
  if (doors.length === 0) return null
  // The first cell: the door nearest the first lookout.
  const first = targets[0]
  const start = [...doors].sort((a, b) => (first === undefined ? 0 : steps(a, first) - steps(b, first)) || a - b)[0] as SiteCell
  const walk: SiteCell[] = [start]
  for (const t of targets) {
    const at = walk[walk.length - 1] as SiteCell
    if (at === t) continue
    const leg = route(open, [at], new Set([t]))
    if (leg === null) return null
    walk.push(...leg)
  }
  if (shape === 'linear') {
    const back = walk.slice(0, -1).reverse()
    return [...walk, ...back]
  }
  const end = walk[walk.length - 1] as SiteCell
  if (doors.includes(end) && walk.length > 1) return walk
  const home = route(open, [end], new Set(doors), new Set(walk))
  return home === null ? null : [...walk, ...home]
}

/** The commands that bring the walk to the plan: trim back to where they part, then lay the rest. */
function walkTowardPlan(state: SeedAct | BuildAct, plan: readonly SiteCell[], upTo: number = plan.length): BuilderCommand | null {
  const walk = state.park.walk
  let shared = 0
  while (shared < walk.length && shared < plan.length && walk[shared] === plan[shared]) shared++
  if (shared < walk.length) return { kind: 'trimWalk', count: walk.length - shared }
  if (walk.length >= upTo) return null
  return { kind: 'extendWalk', cells: plan.slice(walk.length, upTo) }
}

/** The legal corner for a pen of `species` nearest the visitor center, keeping a free ring for the walk. */
export function penCorner(state: SeedAct | BuildAct, species: SpeciesId): SiteCell | null {
  const park = state.park
  const gate = gateCells(park)
  const open = walkable(park)
  const walk = new Set(park.walk)
  const candidates = ALL_CELLS.filter((corner) => {
    if (!ok(state, { kind: 'placePen', species, corner })) return false
    const cells = penCells({ species, corner })
    const inside = new Set(cells)
    // Every fence-side cell but the corners stays free, so the walk can come by.
    const ring = [...new Set(cells.flatMap(neighbours))].filter((c) => !inside.has(c))
    return ring.some((c) => open.has(c) && !walk.has(c)) || ring.some((c) => walk.has(c))
  })
  // Beside a finished walk a new pen goes where a platform's spur can reach it (R75); before, by the
  // visitor center. The demo platform's path, laid as Series A opens (R78), is not yet the player's walk.
  const finished = park.views.length > 1 && walkCheck(park).ok
  const near = finished ? [...walk] : gate
  const centre = (corner: SiteCell): number => {
    const cells = penCells({ species, corner })
    return Math.min(...cells.map((c) => nearestSteps(c, near)))
  }
  candidates.sort((a, b) => centre(a) - centre(b) || a - b)
  for (const corner of candidates) {
    const after = applyCommand(park, state.risk, { kind: 'placePen', species, corner }, roundOf(state))
    if (!('park' in after)) continue
    if (finished) {
      // A finished walk reaches it by a platform's spur, or already passes its fence.
      const cells = penCells({ species, corner })
      const inside = new Set(cells)
      const ring = [...new Set(cells.flatMap(neighbours))].filter((c) => !inside.has(c))
      if (ring.some((c) => after.park.walk.includes(c) || spurTo(after.park, c) !== null)) return corner
      continue
    }
    // Keep the walk's way out: a pen may not leave the visitor center without a free door.
    if (plannedWalk(after.park, 'linear') !== null) return corner
  }
  return null
}

/** The demo's viewing platform: the free cell at its fence nearest the visitor center. */
function viewCellFor(state: SeedAct | BuildAct, pen: PenState, onWalk: boolean): SiteCell | null {
  const park = state.park
  const gate = gateCells(park)
  const inside = new Set(penCells(pen))
  const ring = [...new Set(penCells(pen).flatMap(neighbours))].filter((c) => !inside.has(c))
  const candidates = ring.filter((cell) => (!onWalk || park.walk.includes(cell)) && ok(state, { kind: 'placeView', view: 'platform', pen: pen.id, cell }))
  candidates.sort((a, b) => nearestSteps(a, gate) - nearestSteps(b, gate) || a - b)
  if (candidates[0] !== undefined || !onWalk) return candidates[0] ?? null
  // Off a finished walk the platform brings its own spur (R75): the cheapest one.
  const spurred = ring.filter((cell) => ok(state, { kind: 'placeView', view: 'platform', pen: pen.id, cell }))
  const cost = (cell: SiteCell): number => {
    const check = checkCommand(park, state.risk, { kind: 'placeView', view: 'platform', pen: pen.id, cell }, roundOf(state))
    return check.ok ? check.costM : Infinity
  }
  spurred.sort((a, b) => cost(a) - cost(b) || nearestSteps(a, gate) - nearestSteps(b, gate) || a - b)
  return spurred[0] ?? null
}

/** A 1x1 building's legal cell nearest `near`, off the walk the follower would lay. */
function buildingCell(state: SeedAct | BuildAct, building: 'bunker' | 'strongpoint', near: readonly SiteCell[], shape: WalkShape): SiteCell | null {
  const park = state.park
  const planned = new Set(plannedWalk(park, shape) ?? park.walk)
  const pens = park.pens.flatMap(penCells)
  const candidates = ALL_CELLS.filter((c) => !planned.has(c) && nearestSteps(c, pens.length > 0 ? pens : near) >= 2 && ok(state, { kind: 'placeBuilding', building, corner: c }))
  candidates.sort((a, b) => nearestSteps(a, near) - nearestSteps(b, near) || a - b)
  for (const c of candidates) {
    const after = applyCommand(park, state.risk, { kind: 'placeBuilding', building, corner: c }, roundOf(state))
    if ('park' in after && plannedWalk(after.park, shape) !== null) return c
  }
  return null
}

/** The station that leaves the fewest walk cells uncovered, nearest the first uncovered one on a tie. */
function stationCell(state: SeedAct | BuildAct, uncovered: readonly SiteCell[]): SiteCell | null {
  const park = state.park
  const walk = new Set(park.walk)
  const near = new Set(park.walk.flatMap(neighbours))
  let best: { cell: SiteCell; left: number; d: number } | null = null
  for (const cell of ALL_CELLS) {
    if (!near.has(cell) || walk.has(cell)) continue
    const after = applyCommand(park, state.risk, { kind: 'placeStation', cell }, roundOf(state))
    if (!('park' in after)) continue
    const left = regulationOverlay(after.park).uncovered.length
    const d = uncovered[0] === undefined ? 0 : steps(cell, uncovered[0])
    if (best === null || left < best.left || (left === best.left && d < best.d)) best = { cell, left, d }
  }
  return best?.cell ?? null
}

/** The species a line names after its key's colon (`animal:tyrannosaurus`), if any. */
const named = (line: AdvisorLine): SpeciesId | null => {
  const s = line.key.split(':')[1]
  return s !== undefined && (SPECIES_IDS as readonly string[]).includes(s) ? (s as SpeciesId) : null
}

/** What the follower does for the advisor's line: one command, or null when the line asks nothing it can do. */
export function followLine(state: SeedAct | BuildAct, line: AdvisorLine, plan: FollowerPlan): BuilderCommand | null {
  const park = state.park
  const kind = line.key.split(':')[0]
  switch (kind) {
    case 'demoPen': {
      // R34: the first animal is the player's choice; the follower takes the first the lab lists.
      const species = named(line) ?? plan.demo ?? SPECIES_IDS.find((s) => SPECIES[s].builder.starter) ?? 'stegosaurus'
      const corner = penCorner(state, species)
      return corner === null ? null : { kind: 'placePen', species, corner }
    }
    case 'demoView': {
      const pen = park.pens[0]
      const cell = pen ? viewCellFor(state, pen, false) : null
      return pen && cell !== null ? { kind: 'placeView', view: 'platform', pen: pen.id, cell } : null
    }
    case 'demoReady':
    case 'demoLow':
    case 'demoOther':
      return { kind: 'presentDemo' }
    case 'bunker': {
      const near = park.pens.flatMap(penCells)
      const cell = buildingCell(state, 'bunker', near.length > 0 ? near : gateCells(park), plan.shape)
      return cell === null ? null : { kind: 'placeBuilding', building: 'bunker', corner: cell }
    }
    case 'strongpoint': {
      if (park.bunker === null) return null
      const bunker = park.bunker
      const far = ALL_CELLS.filter((c) => straightCells(c, bunker) >= PLACEMENT.strongpointMinCellsFromBunker)
      // The nearest cell to the walk that keeps its distance from the command center.
      const cell = buildingCell(state, 'strongpoint', park.walk.length > 0 ? park.walk : far, plan.shape)
      return cell === null ? null : { kind: 'placeBuilding', building: 'strongpoint', corner: cell }
    }
    case 'walk':
    case 'walkLoop':
    case 'walkOrder':
    case 'view': {
      // A finished walk reaches a new pen by a spur its platform brings (R75), not by a re-route; with
      // no walk yet the platform brings the whole walk (R78).
      if (kind === 'view' && (walkCheck(park).ok || park.walk.length === 0)) {
        const pen = park.pens.find((p) => String(p.id) === line.key.split(':')[1])
        const cell = pen ? viewCellFor(state, pen, true) : null
        if (pen && cell !== null) return { kind: 'placeView', view: 'platform', pen: pen.id, cell }
      }
      const planned = plannedWalk(park, plan.shape)
      if (planned === null) return null
      const lay = walkTowardPlan(state, planned)
      if (lay !== null) return lay
      // The walk is down: a viewing point on it beside each pen that has none.
      for (const pen of park.pens) {
        if (park.views.some((v) => v.pen === pen.id)) continue
        const cell = viewCellFor(state, pen, true)
        if (cell !== null) return { kind: 'placeView', view: 'platform', pen: pen.id, cell }
      }
      // The stops in the order the walk reaches them.
      const order = [...park.stops].sort((a, b) => firstReach(park, a) - firstReach(park, b))
      if (order.some((s, i) => park.stops[i] !== s)) return { kind: 'orderStops', stops: order }
      return null
    }
    case 'regulation': {
      const cell = stationCell(state, regulationOverlay(park).uncovered)
      return cell === null ? null : { kind: 'placeStation', cell }
    }
    case 'animal': {
      const species = named(line)
      const corner = species === null ? null : penCorner(state, species)
      return species === null || corner === null ? null : { kind: 'placePen', species, corner }
    }
    case 'deck':
    case 'look':
    case 'lighter': {
      const pen = park.pens.find((p) => String(p.id) === line.key.split(':')[1])
      if (!pen) return null
      return bestPlacement(park, state.risk, roundOf(state), { kind, pen: pen.id })?.command ?? null
    }
    case 'open':
    case 'short':
    case 'yours':
      return { kind: 'openPark' }
    default:
      return null
  }
}

const firstReach = (park: ParkState, view: ParkState['stops'][number]): number => {
  const cells = new Set(park.views.find((v) => v.id === view)?.cells ?? [])
  const i = park.walk.findIndex((c) => cells.has(c))
  return i < 0 ? Infinity : i
}

/** The follower's next input: what the advisor's line asks, when the act accepts it; null otherwise. */
export function nextFollowerInput(state: SeedAct | BuildAct, plan: FollowerPlan): BuilderInput | null {
  const line = advisorLine(state)
  const next = followLine(state, line, plan)
  return next !== null && ok(state, next) ? command(next) : null
}

