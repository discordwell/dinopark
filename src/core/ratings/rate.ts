/** Unit `ratings`. The ratings (r28 to r35, tables 3.1 to 3.3), with the breakdown a panel shows. */
import type { PenId } from '../../contract/ids.ts'
import type { ParkState, PenState, RiskRecord } from '../../contract/park.ts'
import type { BreakdownLine, Factor, FearBand, Gap, Headline, Ratings } from '../../contract/ratings.ts'
import { CITE, DOLLARS_PER_M, FEAR, GUESTS, MONEY, PROXIMITY } from '../data/economy.ts'
import { PARTS, VIEWS } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import { cashOf, penSide } from '../park/footprint.ts'
import { closestGap, momentsWith, type MomentOptions } from './moments.ts'

/** What-ifs the board's levers ask of the ratings (r59). Empty for the rules as written. */
export interface RateOptions extends MomentOptions {
  /** No lull costs thrill (the lull lever). */
  readonly noLulls?: boolean
  /** The fear fit taken as this instead (the fear lever). */
  readonly fearFit?: number
  /** Guests' capacity raised by this many (the capacity lever). */
  readonly extraCapacity?: number
  /** The headline's closest moment taken at this gap (the headline lever). */
  readonly headlineGap?: Gap
}

// Adding 0 turns -0 (a negated zero cost) into 0, which survives JSON.
const plus = (label: string, value: number, rule: number): Factor => ({ label, op: 'plus', value: value + 0, rule })
const times = (label: string, value: number, rule: number): Factor => ({ label, op: 'times', value, rule })
const line = (label: string, value: number, unit: BreakdownLine['unit'], factors: readonly Factor[]): BreakdownLine => ({ label, value: value + 0, unit, factors })

/** r29 and table 3.3: the band a park's fear falls in and the fit it gives appeal. */
export function fearFitOf(fear: number): { readonly band: FearBand; readonly fit: number } {
  if (fear < FEAR.low) return { band: 'tooTame', fit: Math.max(FEAR.fitFloor, 1 - FEAR.fitPerPointBelow * (FEAR.low - fear)) }
  if (fear > FEAR.high) return { band: 'tooScary', fit: Math.max(FEAR.fitFloor, 1 - FEAR.fitPerPointAbove * (fear - FEAR.high)) }
  return { band: 'right', fit: 1 }
}

/** r34: the most menacing species' pen; on a tie the larger pen, then the one placed first. */
export function headlinePen(park: Pick<ParkState, 'pens'>): PenState | null {
  let best: PenState | null = null
  for (const pen of park.pens) {
    if (best === null) {
      best = pen
      continue
    }
    const menace = SPECIES[pen.species].builder.menace - SPECIES[best.species].builder.menace
    const side = penSide(pen) - penSide(best)
    if (menace > 0 || (menace === 0 && (side > 0 || (side === 0 && pen.id < best.id)))) best = pen
  }
  return best
}

/** r33: the yearly operating cost and its terms. */
function operatingCost(park: ParkState): { readonly costM: number; readonly factors: readonly Factor[] } {
  const prices = park.pens.reduce((sum, pen) => sum + SPECIES[pen.species].builder.priceM, 0)
  const factors = [
    plus('base', GUESTS.operatingBaseM, CITE.operating),
    plus(`${park.stations.length} security stations`, park.stations.length * PARTS.station.upkeepPerYearM, CITE.operating),
    plus(`${park.pens.length} pens`, park.pens.length * PARTS.pen.upkeepPerYearM, CITE.operating),
    plus("share of the animals' prices", GUESTS.animalPriceShare * prices, CITE.operating),
  ]
  return { costM: factors.reduce((sum, f) => sum + f.value, 0), factors }
}

/** Thrill, fear, appeal, guests, ticket, revenue, costs, headline, multiple and valuation. Never stored. */
export function ratePark(park: ParkState, risk: RiskRecord): Ratings {
  return rateWith(park, risk, {})
}

/** `ratePark` with the board's what-ifs (r59). */
export function rateWith(park: ParkState, risk: RiskRecord, options: RateOptions): Ratings {
  const { moments, lulls } = momentsWith(park, risk, options)

  // r23 to r27: the park's thrill is its moments less its lulls, never below zero.
  const counted = options.noLulls ? [] : lulls
  const thrillTerms = [
    ...moments.map((m) => plus(`${SPECIES[m.species].name} ${m.kind} ${m.order + 1}`, m.thrill, CITE.bonus)),
    ...counted.map((l) => plus(`lull of ${l.cells} cells`, -l.thrillCost, CITE.lull)),
  ]
  const thrill = Math.max(0, thrillTerms.reduce((sum, f) => sum + f.value, 0))

  // r28: the mean of the scariest moments.
  const scariest = [...moments].sort((a, b) => b.fear - a.fear).slice(0, FEAR.scariestCount)
  const fearTerms = scariest.map((m) => plus(`${SPECIES[m.species].name} ${m.kind} ${m.order + 1}`, m.fear / FEAR.scariestCount, CITE.fear))
  const fear = fearTerms.reduce((sum, f) => sum + f.value, 0)
  const { band, fit: bandFit } = fearFitOf(fear)
  const fearFit = options.fearFit ?? bandFit
  const guestQuote = FEAR.quotes[band]

  // r30
  const appeal = thrill * fearFit

  // r31
  const viewCapacity = park.views.reduce((sum, v) => sum + VIEWS[v.kind].capacity, 0) + (options.extraCapacity ?? 0)
  const capacity = Math.min(GUESTS.maxPerDay, viewCapacity)
  const demand = GUESTS.perAppeal * appeal
  const guestsPerDay = Math.min(capacity, demand)

  // r32
  const ticketDollars = GUESTS.ticketBaseDollars + GUESTS.ticketPerAppealDollars * appeal
  const revenueM = (guestsPerDay * ticketDollars * GUESTS.daysPerYear) / DOLLARS_PER_M

  // r33
  const operating = operatingCost(park)
  const profitM = revenueM - operating.costM

  // r34
  const head = headlinePen(park)
  let headline: Headline | null = null
  if (head !== null) {
    const samePens = new Set<PenId>(park.pens.filter((p) => p.species === head.species).map((p) => p.id))
    const seen = options.headlineGap ?? closestGap(moments, samePens)
    headline = { species: head.species, pen: head.id, closeness: seen === null ? 0 : PROXIMITY[seen].closeness }
  }
  const menace = head === null ? 0 : SPECIES[head.species].builder.menace
  const multiple = GUESTS.multipleBase + menace * (headline?.closeness ?? 0)

  // r35, r8
  const cashM = cashOf(park) * MONEY.cashToValuation
  const valuationM = profitM * multiple + cashM

  const breakdown: BreakdownLine[] = [
    line('Thrill', thrill, 'points', thrillTerms),
    line('Fear', fear, 'points', fearTerms),
    line(`Fear fit: "${guestQuote}"`, fearFit, 'times', [times(band, fearFit, CITE.fearFit)]),
    line('Appeal', appeal, 'points', [times('thrill', thrill, CITE.appeal), times('fear fit', fearFit, CITE.appeal)]),
    line('Capacity', capacity, 'guests', park.views.map((v) => plus(v.kind, VIEWS[v.kind].capacity, CITE.guests))),
    line('Guests a day', guestsPerDay, 'guests', [plus(`demand: ${GUESTS.perAppeal} per point of appeal`, demand, CITE.guests), plus('capacity', capacity, CITE.guests)]),
    line('Ticket', ticketDollars, 'dollars', [plus('base', GUESTS.ticketBaseDollars, CITE.ticket), plus('appeal', GUESTS.ticketPerAppealDollars * appeal, CITE.ticket)]),
    line('Revenue a year', revenueM, 'millions', [times('guests a day', guestsPerDay, CITE.revenue), times('ticket', ticketDollars, CITE.revenue), times('days', GUESTS.daysPerYear, CITE.revenue)]),
    line('Operating cost a year', operating.costM, 'millions', operating.factors),
    line('Profit a year', profitM, 'millions', [plus('revenue', revenueM, CITE.valuation), plus('operating cost', -operating.costM, CITE.valuation)]),
    line('Multiple', multiple, 'times', [
      plus('base', GUESTS.multipleBase, CITE.multiple),
      plus(headline ? `${SPECIES[headline.species].name} menace ${menace} x closeness ${headline.closeness}` : 'no headline', menace * (headline?.closeness ?? 0), CITE.multiple),
    ]),
    line('Valuation', valuationM, 'millions', [plus('profit x multiple', profitM * multiple, CITE.valuation), plus('unspent cash', cashM, CITE.cash)]),
  ]

  return {
    moments,
    lulls: counted,
    thrill,
    fear,
    fearBand: band,
    fearFit,
    guestQuote,
    appeal,
    capacity,
    guestsPerDay,
    ticketDollars,
    revenueM,
    operatingCostM: operating.costM,
    profitM,
    headline,
    multiple,
    valuationM,
    breakdown,
  }
}
