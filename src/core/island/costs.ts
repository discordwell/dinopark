/**
 * R187, 06 section 10 (core nineteen, ADDENDUM 31 (C)): what the island costs to run, behind ISLAND_COSTS.on. Every
 * built thing has a budget, paid each month at its setting (full, half, shut), and does that share of its work; every
 * animal eats food bought in unless its zone's fields grow it; the lease is owed every month. Off, every share is 1 and
 * nothing here is billed (07 section 7's upkeep stands).
 */
import { BEDS, BUILD, FIELD, ISLAND_COSTS, ISLAND_LEASE, KEEP, SECURITY_BUDGETS, ZONE_UPKEEP_M, isLargeKind, type BudgetKind } from '../data/island.ts'
import type { CostStatement, Island, OurZone, StatementLead } from './state.ts'
import { oursOf } from './zones.ts'

/** The share of its work (and of its budget) a zone's buildings of `kind` do at their setting: 1 at full or with costs off. */
export function budgetShare(z: Pick<OurZone, 'budget'>, kind: BudgetKind): number {
  if (!ISLAND_COSTS.on) return 1
  const s = z.budget?.[kind]
  return s === 'shut' ? 0 : s === 'half' ? ISLAND_COSTS.half : 1
}

/** The island's beds: each resort's BEDS.resort at its budget's share. */
export const bedsOf = (island: Pick<Island, 'zones'>): number => oursOf(island).reduce((s, z) => s + z.buildings.resorts * BEDS.resort * budgetShare(z, 'resort'), 0)

/** The heads the restaurants serve a month, at their budgets' share. */
export const coversOf = (island: Pick<Island, 'zones'>): number => oursOf(island).reduce((s, z) => s + (z.buildings.restaurant ? KEEP.restaurantCovers * budgetShare(z, 'restaurant') : 0), 0)

/** How many of each kind of building stand in the zone (pens count the animals bought singly into a hunt zone). */
function countsOf(z: OurZone): Readonly<Record<BudgetKind, number>> {
  const b = z.buildings
  return {
    resort: b.resorts, restaurant: +b.restaurant, pen: z.pens.length + (z.use.setting === 'hunt' ? z.use.singles.length : 0),
    station: b.stations, fence: +b.fence, moat: +b.moat, armoury: +b.armoury, guestShelter: +b.guestShelter, guestEscape: +b.guestEscape,
    track: +(z.use.setting !== 'locked' && z.use.track), stable: +b.stable,
  }
}

/** A zone's food bill: its penned heads by size (every head with ISLAND_COSTS.foodLoose), less what its fields grow (ISLAND_COSTS.fieldHeads small heads a field that feeds). */
export function foodOf(z: OurZone, month: number): number {
  const C = ISLAND_COSTS
  const heads: [string, number][] = [
    ...(C.foodLoose && z.herd ? [[z.herd.kind, z.herd.n] as [string, number]] : []),
    ...(C.foodLoose && z.pack ? [[z.pack.kind, z.pack.n] as [string, number]] : []),
    ...z.pens.map((p): [string, number] => [p.species, p.heads]),
    ...(z.use.setting === 'hunt' ? z.use.singles.map((k): [string, number] => [k, 1]) : []),
  ]
  const bill = heads.reduce((s, [k, n]) => s + n * (isLargeKind(k as never) ? C.foodLargeM : C.foodSmallM), 0)
  const grown = z.fields.filter((f) => month - f.planted >= FIELD.months).length * C.fieldHeads * C.foodSmallM
  return Math.max(0, bill - grown)
}

/**
 * 07 section 7's upkeep, which these costs replace with ISLAND_COSTS off: ZONE_UPKEEP_M and BUILD's upkeepM, added to
 * `startM` (the breakout bill) in the order the month's end always added them, so the cash comes out to the last bit.
 */
export function upkeep07(island: Pick<Island, 'zones'>, startM = 0): number {
  let upkeepM = BUILD.airstrip.upkeepM + startM
  for (const z of oursOf(island)) {
    const b = z.buildings
    upkeepM += ZONE_UPKEEP_M + b.resorts * BUILD.resort.upkeepM + b.stations * BUILD.station.upkeepM + (b.armoury ? BUILD.armoury.upkeepM : 0) +
      (z.use.setting !== 'locked' && z.use.track ? BUILD.track.upkeepM : 0) + (b.restaurant ? BUILD.restaurant.upkeepM : 0) +
      (z.pens.length + (z.use.setting === 'hunt' ? z.use.singles.length : 0)) * BUILD.pen.upkeepM + (b.stable ? BUILD.stable.upkeepM : 0) +
      (b.guestShelter ? BUILD.guestShelter.upkeepM : 0) + (b.guestEscape ? BUILD.guestEscape.upkeepM : 0)
  }
  return upkeepM
}

/** The month's lease with `zones` zones held, `month` months from the landing: flat, or by the year held (ISLAND_LEASE). */
export function leaseOf(month: number, zones: number): number {
  if (!ISLAND_COSTS.leaseRises) return ISLAND_COSTS.leaseM + ISLAND_COSTS.leasePerZoneM * zones
  const Y = ISLAND_LEASE.years
  const y = Y[Math.min(Math.floor(month / ISLAND_LEASE.monthsAYear), Y.length - 1)]!
  return y.leaseM + y.perZoneM * zones
}

/** The month's running costs as they stand now: the lease, every budget at its setting, the food. */
export function runningCosts(island: Pick<Island, 'zones' | 'runway' | 'month'>): Omit<CostStatement, 'tookM' | 'resorts'> {
  const C = ISLAND_COSTS
  const ours = oursOf(island)
  const budgetM: Record<BudgetKind | 'airstrip' | 'runway' | 'control', number> = {
    airstrip: C.budgetM.airstrip, runway: island.runway ? C.budgetM.runway : 0, control: C.budgetM.control,
    resort: 0, restaurant: 0, pen: 0, station: 0, fence: 0, moat: 0, armoury: 0, guestShelter: 0, guestEscape: 0, track: 0, stable: 0,
  }
  let foodM = 0
  for (const z of ours) {
    const n = countsOf(z)
    for (const k of Object.keys(n) as BudgetKind[]) budgetM[k] += n[k] * C.budgetM[k] * budgetShare(z, k)
    foodM += foodOf(z, island.month)
  }
  const leaseM = leaseOf(island.month, ours.length)
  const securityM = SECURITY_BUDGETS.reduce((s, k) => s + budgetM[k], 0)
  const totalM = leaseM + foodM + Object.values(budgetM).reduce((s, m) => s + m, 0)
  return { leaseM, budgetM, foodM, securityM, totalM }
}

/** One zone's resorts' budget this month at their setting. */
export const resortCostOf = (z: OurZone): number => z.buildings.resorts * ISLAND_COSTS.budgetM.resort * budgetShare(z, 'resort')

/** Core twenty, step 5: what the month's statement leads with (state.ts StatementLead), from its costs, the cash at its end and the last month's lead. */
export function statementLead(costs: CostStatement, cashM: number, last: StatementLead | undefined): StatementLead {
  const lines: [StatementLead['largest']['line'], number][] = [['lease', costs.leaseM], ['food', costs.foodM], ...(Object.entries(costs.budgetM) as [StatementLead['largest']['line'], number][])]
  const [line, m] = lines.reduce((a, b) => (b[1] > a[1] ? b : a))
  const worst = costs.resorts.map((r) => ({ zone: r.zone, building: 'resort' as const, m: r.tookM - r.costM })).filter((r) => r.m < 0).reduce<StatementLead['lost']>((a, b) => (a === null || b.m < a.m ? b : a), null)
  const ended = last === undefined ? null : cashM > last.cashM ? 'above' : cashM < last.cashM ? 'below' : 'level'
  return { largest: { line, m }, lost: worst, cashM, ended }
}
