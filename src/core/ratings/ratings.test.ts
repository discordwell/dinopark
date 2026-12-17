/**
 * Unit `ratings`: the moments and the ratings (r20 to r35, tables 3.1 to 3.3), demo day (r7), the
 * gates (r59), the drill and the IPO valuation (r51, r52, r57, r58).
 *
 * The thrill-seeker's numbers are seat-a's measured table [Ma] (section 8 of
 * docs/design/01-mechanics.md and drafts/seat-a/sim/ratings.mjs); the careful first-timer's are
 * hand numbers [D], so their bounds are loose. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { OpenPark, ParkState } from '../../contract/park.ts'
import { FUNDING, GUESTS, MONEY } from '../data/economy.ts'
import { cashOf } from '../park/footprint.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { demoDay, drill, gateReport, ipoValuation, isBoltHole, seatSeesHeadline } from './funding.ts'
import { ratePark } from './rate.ts'

const LIVE = true
const test = pending('ratings', LIVE)

const thrill = buildPark(PLANS.THRILL_SEEKER)
const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
const careful = buildPark(PLANS.CAREFUL)
const carefulRisk = riskOf(PLANS.CAREFUL)

describe("the thrill-seeker's ratings (seat-a's table)", () => {
  test('each moment in stop order has the table\'s thrill and fear', () => {
    const r = ratePark(thrill, thrillRisk)
    expect(r.moments.map((m) => m.species)).toEqual(['stegosaurus', 'stegosaurus', 'dilophosaurus', 'dilophosaurus', 'tyrannosaurus', 'tyrannosaurus'])
    // Rounded to 0.1 in the table, so each must round to it.
    // R83: a second look counts a quarter (seat-a's table had a half: 5.4, 3.7 and 18.3).
    const expected: readonly (readonly [number, number])[] = [
      [16.2, 2.9],
      [2.7, 2.4],
      [9.3, 5.0],
      [1.9, 5.0],
      [31.0, 9.0],
      [9.2, 6.5],
    ]
    r.moments.forEach((m, i) => {
      const [t, f] = expected[i] ?? [Number.NaN, Number.NaN]
      expect(Math.abs(m.thrill - t)).toBeLessThanOrEqual(0.051)
      expect(Math.abs(m.fear - f)).toBeLessThanOrEqual(0.051)
    })
    expect(r.moments.at(-1)?.finale).toBe(true)
    expect(r.moments.filter((m) => m.finale)).toHaveLength(1)
  })

  test('one lull, 21 cells walked again, thrill 64.1, fear 5.6 in the band (R84: the three scariest animals), 2,300 guests at one $88 ticket (R83, R86), multiple 10.5', () => {
    const r = ratePark(thrill, thrillRisk)
    expect(r.lulls).toHaveLength(1)
    // R85 (r27b): 67.3 before the 21 cells guests walk again, at 0.15 each.
    expect(r.thrill).toBeCloseTo(64.1, 0)
    expect(r.fear).toBeCloseTo(5.6, 1)
    expect(r.fearBand).toBe('right')
    expect(r.guestQuote).toBe('I screamed. Again!')
    expect(r.capacity).toBe(2300)
    expect(r.guestsPerDay).toBe(2300)
    expect(r.ticketDollars).toBe(GUESTS.ticketDollars)
    expect(GUESTS.ticketDollars).toBe(88)
    expect(r.headline?.species).toBe('tyrannosaurus')
    expect(r.multiple).toBeCloseTo(10.5, 5)
  })

  test('valuation is profit times the multiple plus unspent cash (r35)', () => {
    const r = ratePark(thrill, thrillRisk)
    expect(r.valuationM).toBeCloseTo(r.profitM * r.multiple + cashOf(thrill), 5)
    // R83, R86: one $88 ticket and a second look at a quarter: 2,300 guests clear $62M a year at 10.5 times.
    expect(r.valuationM).toBeGreaterThan(630)
    expect(r.valuationM).toBeLessThan(690)
  })

  test('every number comes with the factors that made it, each naming a rule', () => {
    const r = ratePark(thrill, thrillRisk)
    for (const m of r.moments) {
      const product = m.thrillFactors.filter((f) => f.op === 'times').reduce((p, f) => p * f.value, 1)
      expect(product).toBeCloseTo(m.thrill, 5)
      for (const f of [...m.thrillFactors, ...m.fearFactors]) expect(f.rule).toBeGreaterThanOrEqual(20)
    }
    expect(r.breakdown.length).toBeGreaterThan(5)
  })
})

describe("the careful first-timer's ratings (hand numbers, loose)", () => {
  test('a velociraptor headline at the fence makes the multiple 9.5; fear sits in the band', () => {
    const r = ratePark(careful, carefulRisk)
    expect(r.headline?.species).toBe('velociraptor')
    expect(r.multiple).toBeCloseTo(9.5, 5)
    expect(r.fear).toBeGreaterThan(4)
    expect(r.fear).toBeLessThan(5.5)
    // Section 8's "thrill about 59" is a hand number [D] the rules do not give for this map: its own
    // "2,360 guests" is over the park's capacity of 2,300 (r31). Rules 20 to 27 give 47.9 here
    // (five reveals, no lull, the raptor deck's finale behind a moat), less 3.45 for the 23 cells its
    // guests walk again (R85, r27b): 44.5. The bound is the rules'.
    expect(r.thrill).toBeGreaterThan(40)
    expect(r.thrill).toBeLessThan(70)
  })
})

describe('funding', () => {
  test('demo day: a stegosaurus at the fence is 7.5 thrill and pays $102.5M (r7)', () => {
    const steg = thrill.pens[0]
    const deck = thrill.views[0]
    if (!steg || !deck) throw new Error('fixture changed')
    const seedPark: ParkState = {
      ...thrill,
      rounds: [{ kind: 'seed', amountM: MONEY.seedRoundM, demoThrill: null }],
      pens: [steg],
      views: [{ ...deck, kind: 'platform', cells: [cell(13, 11)] }],
      walk: [],
      stops: [deck.id],
      stations: [],
      bunker: null,
      strongpoint: null,
      operations: null,
      ipo: null,
    }
    const result = demoDay(seedPark, { acts: [] })
    expect(result.demoThrill).toBeCloseTo(7.5, 5)
    expect(result.passed).toBe(true)
    expect(result.seriesAM).toBeCloseTo(102.5, 5)
  })

  test('the thrill-seeker clears the IPO gate; the board names two gaps for the contain line', () => {
    expect(gateReport(thrill, thrillRisk, 'ipo').reached).toBe(true)
    const report = gateReport(careful, carefulRisk, 'contain')
    expect(report.targetM).toBe(FUNDING.containLineM)
    expect(report.reached).toBe(false)
    expect(report.gaps[0].worthM).toBeGreaterThanOrEqual(report.gaps[1].worthM)
    expect(report.gaps[1].worthM).toBeGreaterThan(0)
  })

  test('the thrill-seeker\'s bunker is no bolt hole and its 4-cell drill costs nothing (r40, r57)', () => {
    const open: OpenPark = thrill
    expect(isBoltHole(open)).toBe(false)
    expect(drill(open, thrillRisk)).toEqual({ cells: expect.any(Number), lossShare: 0 })
    expect(drill(open, thrillRisk).cells).toBeLessThanOrEqual(6)
  })

  test('incidents, kills and the seat by the headline move the IPO valuation (r51, r52, r58, R39)', () => {
    const v = ipoValuation(thrill, thrillRisk)
    expect(v.ratingM).toBeCloseTo(ratePark(thrill, thrillRisk).valuationM, 5)
    expect(v.incidentsM).toBeLessThan(0)
    expect(v.killsM).toBe(0)
    expect(seatSeesHeadline(thrill)).toBe(true)
    expect(v.seatM).toBeGreaterThan(0)
    expect(v.totalM).toBeCloseTo(v.afterOperationsM - v.drillLossM + v.seatM, 5)
    // Section 8: "the test ride makes the IPO $900M", before incidents; ours has two. R39: the seat beside the headline stands in for the ride.
    const quiet = ipoValuation({ ...thrill, operations: { ...thrill.operations, events: [] } }, thrillRisk)
    // R83: one ticket price ($88 since R86) and a quarter for a second look put this park at about $724M, quiet.
    expect(quiet.totalM).toBeGreaterThan(690)
    expect(quiet.totalM).toBeLessThan(760)
  })
})
