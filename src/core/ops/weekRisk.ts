/**
 * Unit `ops`. R94: what the game knows about a pen's danger this week, as numbers a screen can draw
 * as marks. For each pen: the chance its animal gets out in the opening days still to come as the
 * park stands (r47's chance a day, r48's forced siren on the last day), what one breakout would
 * cost answered with the console's cheapest button (R86: guests hurt, a keeper hurt, an animal
 * shot), and the two together as what the week is expected to cost. A station shortens the team's
 * walk and a seat finds a defect and sees a breakout sooner, so both show here as risk taken off.
 */
import type { OperationsAct } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { OpenPark, ParkState, RiskRecord } from '../../contract/park.ts'
import { HURT, OPERATIONS } from '../data/operations.ts'
import { SPECIES } from '../data/species.ts'
import { sirenCostBasis } from '../ratings/funding.ts'
import { breachPoints } from './chance.ts'
import { hurtChance, injuryChance, routeSteps, teamRoute } from './response.ts'
import * as exact from '../geom/exactMath.ts'

export interface PenWeekRisk {
  readonly pen: PenId
  /** 0 to 1: the chance the animal gets out at least once in the days to come. */
  readonly chance: number
  /** What one breakout costs the value with the cheapest button, in millions. */
  readonly breakoutCostM: number
  /** The breakouts the days to come are expected to bring, times what each costs. */
  readonly expectedCostM: number
}

/** The opening days still to roll and whether r48's forced siren is still ahead. */
export interface DaysAhead {
  readonly days: number
  /** The last of them is the week's last day and fewer breaches than OPERATIONS.minBreaches have sounded. */
  readonly forced: boolean
}

/** Before the park opens: the whole opening week, its forced siren ahead. */
export const WHOLE_WEEK: DaysAhead = { days: OPERATIONS.days, forced: true }

/** During the week: the days not yet rolled (today's breaches were rolled at its start), and r48's forced siren if still owed. */
export function opsDaysAhead(act: OperationsAct): DaysAhead {
  const { ops } = act
  return { days: Math.max(0, ops.lastDay - ops.day), forced: ops.day < OPERATIONS.days && ops.lastDay === OPERATIONS.days && ops.consoleBreaches < OPERATIONS.minBreaches }
}

const isOpen = (park: ParkState): park is OpenPark => park.visitorCenter !== null && park.lab !== null && park.bunker !== null && park.strongpoint !== null

/**
 * R86: one breakout of `pen`'s animal answered with the button that costs least: from each station
 * the team can walk from, stun (guests hurt at stun's pace, the member it sends hurt) or lethal
 * (guests hurt, the animal shot). With no station or no open park yet, nobody comes in time: the
 * worst guests-hurt chance, and the cheaper of a keeper hurt and the animal shot.
 */
function breakoutCost(park: ParkState, basis: ReturnType<typeof sirenCostBasis>, pen: PenId): number {
  const injury = injuryChance(park, pen)
  const animal = park.pens.find((p) => p.id === pen)
  const { incidentM, killM } = basis(animal ? SPECIES[animal.species].builder.priceM : 0)
  const late = (HURT.maxPercent / 100) * incidentM + Math.min(injury * incidentM, killM)
  if (!isOpen(park)) return late
  let best: number | null = null
  for (const station of park.stations) {
    const route = teamRoute(park, station, pen)
    if (route === null) continue
    const steps = routeSteps(route)
    const stun = hurtChance(park, pen, steps, 'stun') * incidentM + injury * incidentM
    const lethal = hurtChance(park, pen, steps, 'lethal') * incidentM + killM
    best = Math.min(best ?? Infinity, stun, lethal)
  }
  return best ?? late
}

/**
 * R94: every pen's danger in the days ahead. A pen gets out on a day with its chance (r47); if no
 * pen gets out all week, the last day forces the likeliest (r48: most points, then the pen placed
 * first), so that pen's chance carries the chance of a quiet week too.
 */
export function weekRisk(park: ParkState, risk: RiskRecord, ahead: DaysAhead = WHOLE_WEEK): readonly PenWeekRisk[] {
  // Screens ask every frame about the same park: made once a park, its risk record and the days ahead.
  const key = `${ahead.days}:${ahead.forced}`
  const hit = MADE.get(park)
  if (hit && hit.risk === risk && hit.key === key) return hit.week
  const week = penWeekRisk(park, risk, ahead)
  MADE.set(park, { risk, key, week })
  return week
}

const MADE = new WeakMap<ParkState, { readonly risk: RiskRecord; readonly key: string; readonly week: readonly PenWeekRisk[] }>()

function penWeekRisk(park: ParkState, risk: RiskRecord, ahead: DaysAhead): readonly PenWeekRisk[] {
  const days = Math.max(0, ahead.days)
  const daily = park.pens.map((p) => ({ pen: p.id, p: Math.min(1, breachPoints(park, risk, p.id).points / 100) }))
  const quietWeek = daily.reduce((q, d) => q * exact.powInt(1 - d.p, days), 1)
  const likeliest = [...daily].sort((a, b) => b.p - a.p || a.pen - b.pen)[0]?.pen
  const basis = sirenCostBasis(park, risk)
  return daily.map(({ pen, p }) => {
    const forced = ahead.forced && days > 0 && pen === likeliest ? quietWeek : 0
    const chance = Math.min(1, 1 - exact.powInt(1 - p, days) + forced)
    const costM = breakoutCost(park, basis, pen)
    return { pen, chance, breakoutCostM: costM, expectedCostM: (days * p + forced) * costM }
  })
}

/** R94: what the week's breakouts are expected to cost the whole park, in millions. */
export const weekCostM = (park: ParkState, risk: RiskRecord, ahead: DaysAhead = WHOLE_WEEK): number =>
  weekRisk(park, risk, ahead).reduce((sum, r) => sum + r.expectedCostM, 0)

/**
 * R94: what a part in hand risks: how much more (or, a station or a seat, less) the week is
 * expected to cost, and for the pen it is about, its animal's chance of getting out this week after.
 */
export function handRisk(park: ParkState, risk: RiskRecord, pen: PenId | null, after: ParkState, afterRisk: RiskRecord): { readonly weekCostM: number; readonly pen: PenId | null; readonly chance: number | null } {
  const chance = pen === null ? null : (weekRisk(after, afterRisk).find((r) => r.pen === pen)?.chance ?? null)
  return { weekCostM: weekCostM(after, afterRisk) - weekCostM(park, risk), pen, chance }
}
