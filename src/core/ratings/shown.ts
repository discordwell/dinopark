/**
 * Unit `ratings`. R76: the value the screen shows while the player builds does not lurch. The
 * rules' valuation is what the bell pays; this is the same valuation with two things held still:
 *
 * - While the walk is open or being re-routed, the park is valued with its walk as it last stood
 *   finished (`ParkState.finishedWalk`), and `pendingM` says what finishing the walk the shortest way
 *   home would make it. A walk never yet finished is valued as it stands, with the same `pendingM`.
 * - An animal no moment sees yet is an investment out of sight: it is counted at what was paid for
 *   it (pen, fence, animal, delivery and any viewing point on it), not as the loss its price and
 *   upkeep make in the rules (`outOfSightM`).
 */
import type { SiteCell, ViewId } from '../../contract/ids.ts'
import type { ParkState, PenState, RiskRecord } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { eachCost, penPrice } from '../park/commands.ts'
import { occupancy, walkCheck } from '../park/facts.ts'
import { buildingCells, neighbours } from '../park/footprint.ts'
import { ipoShare, ipoValueM } from './funding.ts'
import { ratePark } from './rate.ts'

export interface ShownValue {
  /** What the gauge shows: the valuation with the walk as it last stood finished and unseen animals at cost. */
  readonly valueM: number
  /** While the walk is not whole: what finishing it the shortest way home would make the value; null otherwise or when no way home exists. */
  readonly pendingM: number | null
  /** The part of valueM that is animals nobody sees yet, at what they cost. */
  readonly outOfSightM: number
}

const existing = (park: ParkState, stops: readonly ViewId[]): ViewId[] => stops.filter((s) => park.views.some((v) => v.id === s))

/** The park as it last stood finished, when the walk is not whole now and the old walk still stands. */
function held(park: ParkState): ParkState {
  if (walkCheck(park).ok || !park.finishedWalk) return park
  const then: ParkState = { ...park, walk: park.finishedWalk.walk, stops: existing(park, park.finishedWalk.stops) }
  return walkCheck(then).ok ? then : park
}

/** What was paid for a pen and the viewing points on it (r10, r11, r12, r21). */
function paidFor(park: ParkState, risk: RiskRecord, pen: PenState): number {
  const views = park.views.filter((v) => v.pen === pen.id && v.kind !== 'glass').reduce((sum, v) => sum + eachCost(v.kind === 'deck' ? 'deck' : 'platform'), 0)
  return penPrice(pen.species, pen.tier) + MONEY.deliveryM + views
}

/** The valuation with every pen no moment sees taken out and counted at its price instead. */
function valued(park: ParkState, risk: RiskRecord): { readonly valueM: number; readonly outOfSightM: number } {
  const seen = new Set(ratePark(park, risk).moments.map((m) => m.pen))
  const unseen = park.pens.filter((p) => !seen.has(p.id))
  if (unseen.length === 0) return { valueM: ipoValueM(park, risk), outOfSightM: 0 }
  const gone = new Set(unseen.map((p) => p.id))
  const views = park.views.filter((v) => !gone.has(v.pen))
  const without: ParkState = { ...park, pens: park.pens.filter((p) => !gone.has(p.id)), views, stops: existing({ ...park, views }, park.stops) }
  // Counted as the cash it was would be: through the bell's drill and seat once the park could open,
  // or buying an animal moved the gauge by a tenth of its price (the seat's share).
  const outOfSightM = unseen.reduce((sum, p) => sum + paidFor(park, risk, p), 0) * ipoShare(without, risk)
  return { valueM: ipoValueM(without, risk) + outOfSightM, outOfSightM }
}

/** The shortest way home over walkable ground from the walk's last cell to the visitor center's door. */
function wayHome(park: ParkState): SiteCell[] | null {
  const end = park.walk[park.walk.length - 1]
  if (end === undefined) return null
  const vc = new Set(buildingCells('visitorCenter', park.visitorCenter))
  const touchesVc = (c: SiteCell): boolean => neighbours(c).some((n) => vc.has(n))
  if (touchesVc(end) && park.walk.length > 1) return []
  const taken = occupancy(park)
  const walkable = (c: SiteCell): boolean => park.terrain[c] !== 'water' && !taken.has(c)
  const prev = new Map<SiteCell, SiteCell | null>([[end, null]])
  const queue: SiteCell[] = [end]
  while (queue.length > 0) {
    const c = queue.shift() as SiteCell
    if (c !== end && touchesVc(c)) {
      const path: SiteCell[] = []
      for (let at: SiteCell | null = c; at !== null && at !== end; at = prev.get(at) ?? null) path.unshift(at)
      return path
    }
    for (const n of neighbours(c)) {
      if (prev.has(n) || !walkable(n)) continue
      prev.set(n, c)
      queue.push(n)
    }
  }
  return null
}

/** The stops in the order the walk first reaches them. */
function inWalkOrder(park: ParkState): ViewId[] {
  const reach = (id: ViewId): number => {
    const cells = new Set(park.views.find((v) => v.id === id)?.cells ?? [])
    const i = park.walk.findIndex((c) => cells.has(c))
    return i < 0 ? Infinity : i
  }
  return [...park.stops].sort((a, b) => reach(a) - reach(b))
}

/** What finishing the walk would make the value: home the shortest way, the stops in the order it reaches them. */
function finishedValueM(park: ParkState, risk: RiskRecord): number | null {
  const home = wayHome(park)
  if (home === null) return null
  const walk = [...park.walk, ...home]
  // Viewing points the finished walk would not pass are left out: their pens count as out of sight.
  const onWalk = new Set(walk)
  const views = park.views.filter((v) => v.cells.some((c) => onWalk.has(c)))
  const closed: ParkState = { ...park, walk, views, stops: existing({ ...park, views }, park.stops) }
  const ordered: ParkState = { ...closed, stops: inWalkOrder(closed) }
  if (!walkCheck(ordered).ok) return null
  return valued(ordered, risk).valueM
}

/** R76: the value the gauge shows and the hand's numbers are measured in. */
export function shownValue(park: ParkState, risk: RiskRecord): ShownValue {
  const whole = walkCheck(park).ok
  const { valueM, outOfSightM } = valued(held(park), risk)
  return { valueM, outOfSightM, pendingM: whole || park.walk.length === 0 ? null : finishedValueM(park, risk) }
}
