/**
 * R187, 06 section 10 (core nineteen, ADDENDUM 31 (C)): the island's running costs behind ISLAND_COSTS.on. Off, nothing
 * changes and a budget cannot be set; on, the month's statement bills the lease, every budget at its setting and the
 * food, a budget at half does half its work (half a station's men: the rating falls by half what they were worth), and
 * cash below zero three months running brings the investors' bridge once and then the forced sale.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { BEDS, FIELD, ISLAND_COSTS, ISLAND_LEASE, SECURITY } from '../data/island.ts'
import { islandAct } from './acts.ts'
import { bedsOf, foodOf } from './costs.ts'
import { cutReading } from './cut.ts'
import { holdsOf } from './holds.ts'
import { endMonth } from './month.ts'
import { islandView } from './view.ts'
import { ratingOf } from './rating.ts'
import { islandStart } from './start.ts'
import type { Island, IslandAct, OurZone, ZooAtTheMove } from './state.ts'

const ZOO: ZooAtTheMove = {
  cashM: 300,
  crates: [
    { species: 'gallimimus', heads: 1, name: 'Rook', stars: 3, attention: 2.1 },
    { species: 'velociraptor', heads: 6, name: 'Fang', stars: 2, attention: 1.4 },
  ],
  leaseMonth: 7,
  movedMonth: 7,
}
const costs = (on: boolean): void => void Object.assign(ISLAND_COSTS as { on: boolean }, { on })
const rises = (leaseRises: boolean): void => void Object.assign(ISLAND_COSTS as { leaseRises: boolean }, { leaseRises })
const RISES = ISLAND_COSTS.leaseRises
afterEach(() => (costs(false), rises(RISES)))

function ok(island: Island, a: IslandAct): Island {
  const r = islandAct(island, a)
  if (!r.ok) throw new Error(`${a.do}: ${JSON.stringify(r.refusal)}`)
  return r.island
}
const landingOf = (i: Island): OurZone => i.zones[i.landing] as OurZone

describe('running costs off (every page and every check until his side reads the table)', () => {
  it('bill 07\'s upkeep as before, write no statement, and refuse a budget', () => {
    expect(ISLAND_COSTS.on).toBe(false)
    const island = ok(islandStart(2, ZOO), { do: 'build', zone: islandStart(2, ZOO).landing, what: 'station' })
    const e = endMonth(island)
    expect(e.report.costs).toBeUndefined()
    expect(e.island.debt).toBeUndefined()
    expect(islandAct(island, { do: 'budget', zone: island.landing, what: 'station', to: 'half' })).toEqual({ ok: false, refusal: { code: 'not-allowed' } })
  })
})

describe('running costs on (R187)', () => {
  it("open the month's statement with the lease, and take exactly the lease, the budgets, the food and the breakouts off the takings", () => {
    costs(true)
    rises(false)
    const island = islandStart(2, ZOO)
    const e = endMonth(island)
    const c = e.report.costs!
    expect(Object.keys(c)[0]).toBe('leaseM')
    expect(c.leaseM).toBeCloseTo(ISLAND_COSTS.leaseM + ISLAND_COSTS.leasePerZoneM, 9)
    expect(c.totalM).toBeCloseTo(c.leaseM + c.foodM + Object.values(c.budgetM).reduce((s, m) => s + m, 0), 9)
    expect(c.budgetM.resort).toBeCloseTo(ISLAND_COSTS.budgetM.resort * landingOf(island).buildings.resorts, 9)
    const took = Object.values(c.tookM).reduce((s, m) => s + m, 0)
    const bills = e.report.zones.reduce((s, z) => s + z.billM, 0)
    expect(e.report.netM).toBeCloseTo(took - c.totalM - bills, 9)
    expect(e.island.cashM).toBeCloseTo(island.cashM + e.report.netM, 9)
  })

  it('cut a station to half: half its budget, and the rating falls by half its points (rounded down); shut: none of either', () => {
    costs(true)
    let island = islandStart(2, ZOO)
    island = ok(island, { do: 'build', zone: island.landing, what: 'station' })
    const full = ratingOf(island, landingOf(island))
    const half = ok(island, { do: 'budget', zone: island.landing, what: 'station', to: 'half' })
    expect(ratingOf(half, landingOf(half))).toBe(full - Math.ceil(SECURITY.station[0] * (1 - ISLAND_COSTS.half)))
    expect(endMonth(half).report.costs!.budgetM.station).toBeCloseTo(ISLAND_COSTS.budgetM.station * ISLAND_COSTS.half, 9)
    const shut = ok(half, { do: 'budget', zone: island.landing, what: 'station', to: 'shut' })
    expect(ratingOf(shut, landingOf(shut))).toBe(full - SECURITY.station[0])
    expect(endMonth(shut).report.costs!.budgetM.station).toBe(0)
    // Full again: no budget left on the zone, the rating back.
    const back = ok(shut, { do: 'budget', zone: island.landing, what: 'station', to: 'full' })
    expect(landingOf(back).budget).toBeUndefined()
    expect(ratingOf(back, landingOf(back))).toBe(full)
    expect(islandAct(island, { do: 'budget', zone: island.landing, what: 'fence', to: 'half' })).toEqual({ ok: false, refusal: { code: 'none' } })
  })

  it("shut a resort's desks: its beds take no one", () => {
    costs(true)
    const island = islandStart(2, ZOO)
    const resorts = landingOf(island).buildings.resorts
    expect(bedsOf(island)).toBe(resorts * BEDS.resort)
    const shut = ok(island, { do: 'budget', zone: island.landing, what: 'resort', to: 'shut' })
    expect(bedsOf(shut)).toBe(0)
    expect(endMonth(shut).report.filled).toBe(0)
  })

  it('feed a zone from its fields: each field that feeds takes fieldHeads small heads off its food', () => {
    costs(true)
    const z = landingOf(islandStart(2, ZOO))
    const herd: OurZone = { ...z, herd: { kind: 'gallimimus', n: 40 } }
    const bill = foodOf(herd, 10)
    expect(bill).toBeGreaterThan(0)
    const fed: OurZone = { ...herd, fields: [{ planted: 10 - FIELD.months }] }
    expect(foodOf(fed, 10)).toBeCloseTo(Math.max(0, bill - ISLAND_COSTS.fieldHeads * ISLAND_COSTS.foodSmallM), 9)
    // A field planted this month grows nothing yet.
    expect(foodOf({ ...herd, fields: [{ planted: 10 }] }, 10)).toBeCloseTo(bill, 9)
  })

  it('raise the lease with the years held when it rises: each year its own row, the last row after (ADDENDUM 33)', () => {
    costs(true)
    rises(true)
    const island = islandStart(2, ZOO)
    const Y = ISLAND_LEASE.years
    const leaseAt = (month: number): number => endMonth({ ...island, month }).report.costs!.leaseM
    expect(leaseAt(0)).toBeCloseTo(Y[0]!.leaseM + Y[0]!.perZoneM, 9)
    expect(leaseAt(ISLAND_LEASE.monthsAYear - 1)).toBeCloseTo(Y[0]!.leaseM + Y[0]!.perZoneM, 9)
    expect(leaseAt(ISLAND_LEASE.monthsAYear)).toBeCloseTo(Y[1]!.leaseM + Y[1]!.perZoneM, 9)
    expect(leaseAt(ISLAND_LEASE.monthsAYear * (Y.length + 3))).toBeCloseTo(Y.at(-1)!.leaseM + Y.at(-1)!.perZoneM, 9)
    expect(leaseAt(ISLAND_LEASE.monthsAYear)).toBeGreaterThan(leaseAt(0))
    rises(false)
    expect(leaseAt(ISLAND_LEASE.monthsAYear)).toBeCloseTo(ISLAND_COSTS.leaseM + ISLAND_COSTS.leasePerZoneM, 9)
  })

  it('show a hotel nobody sleeps in at a loss on its card', () => {
    costs(true)
    let island = islandStart(2, ZOO)
    for (let k = 0; k < 5; k++) island = ok(island, { do: 'build', zone: island.landing, what: 'resort' })
    const card = endMonth(island).report.costs!.resorts.find((r) => r.zone === island.landing)!
    expect(card.tookM).toBeLessThan(card.costM)
  })

  it('bring the investors\' bridge after three months below zero, once, and the forced sale the next time', () => {
    costs(true)
    let island: Island = { ...islandStart(2, ZOO), cashM: -100 }
    const seen: (Island['debt'])[] = []
    for (let k = 0; k < ISLAND_COSTS.belowMonths; k++) { island = endMonth(island).island; seen.push(island.debt) }
    expect(seen.map((d) => d!.below)).toEqual([1, 2, 0])
    expect(island.debt).toEqual({ below: 0, rescued: island.month - 1, sold: null })
    expect(island.cashM).toBe(ISLAND_COSTS.rescueM)
    island = { ...island, cashM: -100 }
    for (let k = 0; k < ISLAND_COSTS.belowMonths; k++) island = endMonth(island).island
    expect(island.debt!.sold).toBe(island.month - 1)
    expect(island.cashM).toBeLessThan(0)
    expect(() => endMonth(island)).toThrow(/sold/)
  })

  // Found by tools/island-costs.ts (the shown player on a seed whose next month's end was the sale): holdsOf played a
  // second month's end on the sold island and threw.
  it('let the screen read what holds guests in the month the sale comes', () => {
    costs(true)
    let island: Island = { ...islandStart(2, ZOO), cashM: -100 }
    for (let k = 0; k < ISLAND_COSTS.belowMonths; k++) island = endMonth(island).island
    island = { ...island, cashM: -100, debt: { below: ISLAND_COSTS.belowMonths - 1, rescued: 0, sold: null } }
    expect(endMonth(island).island.debt!.sold).not.toBeNull()
    expect(() => holdsOf(island)).not.toThrow()
  })

  // Found by tools/island-costs.ts (core twenty: the follower in debt at month 6 could not cut its security): a free
  // act was refused for cash whenever the cash stood below zero, so a player in debt could not set a budget down.
  it('let a player below zero cut a budget, set a keep, or do anything else that costs nothing', () => {
    costs(true)
    let island = islandStart(2, ZOO)
    island = { ...ok(island, { do: 'build', zone: island.landing, what: 'station' }), cashM: -5 }
    const cut = ok(island, { do: 'budget', zone: island.landing, what: 'station', to: 'shut' })
    expect(landingOf(cut).budget).toEqual({ station: 'shut' })
    expect(cut.cashM).toBe(-5)
    expect(islandAct(island, { do: 'build', zone: island.landing, what: 'fence' })).toMatchObject({ ok: false, refusal: { code: 'cash' } })
  })

  // Core twenty, step 4 (06 section 10: "at night it is a post with nobody at it"): the cut carries each station's manning.
  it("carry each station's manning to the cut: manned at full, half-manned at half, nobody at a shut post", () => {
    costs(true)
    let island = islandStart(2, ZOO)
    const at = island.landing
    island = ok(ok(island, { do: 'build', zone: at, what: 'station' }), { do: 'build', zone: at, what: 'station' })
    const manning = (i: Island): string[] => cutReading(i).stations.filter((s) => s.zone === at).map((s) => s.manning)
    expect(manning(island)).toEqual(['manned', 'manned'])
    expect(cutReading(island).stations.filter((s) => s.zone === at).map((s) => s.station)).toEqual([0, 1])
    expect(manning(ok(island, { do: 'budget', zone: at, what: 'station', to: 'half' }))).toEqual(['half', 'half'])
    const shut = ok(island, { do: 'budget', zone: at, what: 'station', to: 'shut' })
    expect(manning(shut)).toEqual(['shut', 'shut'])
    // With the running costs off no budget is read: every post is manned.
    costs(false)
    expect(manning(shut)).toEqual(['manned', 'manned'])
  })

  // Core twenty, step 5: the cash near zero for months with no reason given (core nineteen's report). The view carries
  // what a statement would lead with: the largest cost, the building that lost most, and the month against the last.
  it("give the view the statement's lead each month: its largest cost, the resort that lost most, above or below the last", () => {
    costs(true)
    let island = islandStart(2, ZOO)
    expect(islandView(island).statement).toBeNull()
    for (let k = 0; k < 5; k++) island = ok(island, { do: 'build', zone: island.landing, what: 'resort' })
    const one = endMonth(island)
    const lead = islandView(one.island).statement!
    const c = one.report.costs!
    const lines = { lease: c.leaseM, food: c.foodM, ...c.budgetM }
    expect(lead.largest.m).toBe(Math.max(...Object.values(lines)))
    expect(lead.largest.line).toBe('resort')
    expect(lead.lost).toEqual({ zone: island.landing, building: 'resort', m: c.resorts[0]!.tookM - c.resorts[0]!.costM })
    expect(lead.lost!.m).toBeLessThan(0)
    expect([lead.cashM, lead.ended]).toEqual([one.island.cashM, null])
    const two = endMonth(one.island).island
    expect(islandView(two).statement!.ended).toBe(two.cashM < one.island.cashM ? 'below' : 'above')
    // Off, no statement is written.
    costs(false)
    expect(islandView(endMonth(islandStart(2, ZOO)).island).statement).toBeNull()
  })
})
