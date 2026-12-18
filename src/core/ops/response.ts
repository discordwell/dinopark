/** Unit `ops`. Rules 49, 50, 51 and 55: a team's route, the chance guests are hurt, where, and who goes along. */
import type { MemberId, PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { OpenPark, ParkState, Rounds } from '../../contract/park.ts'
import { HURT, STUN } from '../data/operations.ts'
import { SPECIES } from '../data/species.ts'
import { buildingCells, neighbours, penCells, straightCells } from '../park/footprint.ts'
import { networkRoute, occupancy, penFacts, walkCheck, watchedPens } from '../park/facts.ts'
import { SEAT, STATION_STAFF } from '../data/risk.ts'

const NO_RISK = { acts: [] } as const

function penOf(park: ParkState, pen: PenId) {
  const state = park.pens.find((p) => p.id === pen)
  if (!state) throw new Error(`ops: no pen ${pen}`)
  return state
}

/** r13: the cell outside the fence where a team arrives. */
export const gateCell = (park: ParkState, pen: PenId): SiteCell => penFacts(park, NO_RISK, penOf(park, pen)).gate

/** R70: where a loose animal stands while it waits for the team: outside its gate, where the team meets it (r13, r49). */
export const looseCell = gateCell

/**
 * The team's walk from a station to the pen's gate along the walk and service roads, or null.
 * A gate off the network (a pen far from the walk) is reached across dry open ground instead.
 * R39: a breach in a pen the seat watches is seen at once, so its team has left before the siren:
 * the walk left to it starts SEAT.soonerCells along, and the console shows the team that far out.
 */
export function teamRoute(park: OpenPark, station: SiteCell, pen: PenId): SiteCell[] | null {
  const gate = gateCell(park, pen)
  const route = networkRoute(park, [station], [gate]) ?? groundRoute(park, station, gate)
  if (route === null || !watchedPens(park).some((p) => p.id === pen)) return route
  return route.slice(Math.min(SEAT.soonerCells, route.length - 1))
}

/** The shortest run over dry cells outside pens and buildings, both ends included, or null. */
function groundRoute(park: ParkState, from: SiteCell, to: SiteCell): SiteCell[] | null {
  const taken = occupancy(park)
  const prev = new Map<SiteCell, SiteCell | null>([[from, null]])
  const queue = [from]
  while (queue.length > 0) {
    const cell = queue.shift() as SiteCell
    if (cell === to) {
      const out: SiteCell[] = []
      for (let c: SiteCell | null = cell; c !== null; c = prev.get(c) ?? null) out.push(c)
      return out.reverse()
    }
    for (const n of neighbours(cell)) {
      if (prev.has(n) || park.terrain[n] === 'water') continue
      const what = taken.get(n)
      if (n !== to && (what === 'pen' || what === 'building')) continue
      prev.set(n, cell)
      queue.push(n)
    }
  }
  return null
}

/** Cells a team walks on a route (its steps): the station itself is not walked. */
export const routeSteps = (route: readonly SiteCell[]): number => Math.max(0, route.length - 1)

/** r41: the pen lies within HURT.strongpointCells of the strongpoint, cell to cell in a straight line. */
export function nearStrongpoint(park: OpenPark, pen: PenId): boolean {
  const strongpoint = buildingCells('strongpoint', park.strongpoint)
  return penCells(penOf(park, pen)).some((c) => strongpoint.some((s) => straightCells(c, s) <= HURT.strongpointCells))
}

/**
 * r50: 6% per cell beyond 3, x1.5 with stun, at most 70%, x0.5 within 10 cells of the strongpoint. As
 * 0 to 1. `pathCells` is the walk left to the team (R39: shorter for a pen the seat watches, teamRoute).
 */
export function hurtChance(park: OpenPark, pen: PenId, pathCells: number, rounds: Rounds): number {
  const base = HURT.perPathCellPercent * Math.max(0, pathCells - HURT.freePathCells)
  const percent = Math.min(HURT.maxPercent, rounds === 'stun' ? base * HURT.stunMultiplier : base)
  return (nearStrongpoint(park, pen) ? percent * HURT.strongpointMultiplier : percent) / 100
}

/** r51: the first viewing point on the walk that faces the pen, or null when none does. */
export function incidentView(park: ParkState, pen: PenId): ViewId | null {
  const check = walkCheck(park)
  const byWalk = check.ok ? [...check.stops].sort((a, b) => a.at - b.at).map((s) => s.view) : park.stops
  const facing = new Set(park.views.filter((v) => v.pen === pen).map((v) => v.id))
  return byWalk.find((v) => facing.has(v)) ?? park.views.find((v) => v.pen === pen)?.id ?? null
}

/** R37: the member who staffs `station` (STATION_STAFF), or null when it is not a station or nobody can. */
export function stationMember(park: Pick<ParkState, 'stations' | 'detail'>, station: SiteCell): MemberId | null {
  const i = park.stations.indexOf(station)
  const staff = park.detail.slice(STATION_STAFF.firstMember)
  return i < 0 || staff.length === 0 ? null : (staff[i % staff.length]?.id ?? null)
}

/** r55 as amended (R86): the chance a stun's member is injured, by the animal's strength. */
export const injuryChance = (park: ParkState, pen: PenId): number => STUN.injuryChance[SPECIES[penOf(park, pen).species].breach.strength] ?? 0

/**
 * r55 as amended (R86): every stun takes a member along: R37, the one who staffs the sending
 * station; when that one is injured or already out, the first free member after the first in roster order.
 */
export function stunMember(park: ParkState, pen: PenId, rounds: Rounds, unavailable: readonly MemberId[], station: SiteCell | null): MemberId | null {
  if (rounds !== 'stun') return null
  const own = station === null ? null : stationMember(park, station)
  if (own !== null && !unavailable.includes(own)) return own
  return park.detail.slice(STATION_STAFF.firstMember).find((m) => !unavailable.includes(m.id))?.id ?? null
}

/** Members injured in operations so far (r55). */
export const injuredMembers = (park: ParkState): MemberId[] =>
  (park.operations?.events ?? []).flatMap((e) => (e.injured === null ? [] : [e.injured]))

/**
 * R70: who a loose animal puts at risk. Guests, at the viewing point that faces it (r51), when even
 * the nearest station's team could arrive too late for them (r50); and the member a stun from the
 * nearest station takes along (r55): R37, the one who staffs it.
 */
export function atRisk(park: OpenPark, pen: PenId): { readonly guests: ViewId | null; readonly member: MemberId | null } {
  const view = incidentView(park, pen)
  const routes = park.stations.flatMap((s) => {
    const r = teamRoute(park, s, pen)
    return r ? [{ station: s, steps: routeSteps(r) }] : []
  })
  const first = routes.reduce<(typeof routes)[number] | null>((best, r) => (best === null || r.steps < best.steps ? r : best), null)
  const guests = view !== null && (first === null || hurtChance(park, pen, first.steps, 'lethal') > 0) ? view : null
  // R37: the member at risk is the nearest station's, whom a stun from there takes along.
  return { guests, member: stunMember(park, pen, 'stun', injuredMembers(park), first?.station ?? null) }
}
