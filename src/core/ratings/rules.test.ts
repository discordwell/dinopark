/**
 * Unit `ratings`, rule by rule: small changes to the document's parks, each test naming the rule it
 * proves. The whole-park numbers are in ratings.test.ts.
 */
import { describe, expect, it } from 'vitest'
import type { SiteCell } from '../../contract/ids.ts'
import type { OpenPark, ParkState, Terrain } from '../../contract/park.ts'
import { BOARD, BONUS, FEAR, FUNDING, GUESTS, MONEY } from '../data/economy.ts'
import { SEAT } from '../data/risk.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { watchedPens } from '../park/facts.ts'
import { cashOf } from '../park/footprint.ts'
import { penId } from '../ids.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { demoDay, drill, gateReport, ipoValuation, isBoltHole, seatSeesHeadline } from './funding.ts'
import { gapAt, gapOf, moments } from './moments.ts'
import { fearFitOf, headlinePen, ratePark } from './rate.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
const careful = buildPark(PLANS.CAREFUL)
const carefulRisk = riskOf(PLANS.CAREFUL)
const steg = penId(0)

const withTerrain = (park: ParkState, cells: readonly SiteCell[], t: Terrain): ParkState => {
  const terrain = [...park.terrain]
  for (const c of cells) terrain[c] = t
  return { ...park, terrain }
}

describe('gaps (r20, r22)', () => {
  it('r20: a platform touching the fence is gap 0, one cell off near, two far, three unseen', () => {
    const at = (x: number) => gapOf(thrill, { pen: steg, kind: 'platform', cells: [cell(x, 10)] })
    expect([at(9), at(8), at(7), at(6)]).toEqual(['fence', 'near', 'far', null])
  })

  it('r20: on a ridge a view sees one cell farther and counts one gap closer', () => {
    const ridged = withTerrain(thrill, [cell(8, 10), cell(6, 10), cell(5, 10)], 'ridge')
    const at = (x: number) => gapOf(ridged, { pen: steg, kind: 'platform', cells: [cell(x, 10)] })
    expect([at(8), at(6), at(5)]).toEqual(['fence', 'far', null])
    expect(gapAt(ridged, steg, cell(6, 10))).toBe('far')
  })

  it('r22: a glass tunnel is inside its pen; glass that misses the pen sees nothing', () => {
    expect(gapOf(thrill, { pen: penId(2), kind: 'glass', cells: [cell(16, 12), cell(17, 12)] })).toBe('inside')
    expect(gapOf(thrill, { pen: penId(2), kind: 'glass', cells: [cell(2, 2)] })).toBeNull()
    expect(gapAt(thrill, penId(2), cell(18, 14))).toBe('inside')
  })
})

describe("the thrill-seeker's walk (r23 to r28)", () => {
  const list = moments(thrill, thrillRisk)

  it('r24 (R83): novelty is 1 for a species\' first moment, then a quarter', () => {
    expect(list.moments.map((m) => m.novelty)).toEqual([1, 0.25, 1, 0.25, 1, 0.25])
  })

  it('r25: every moment but the second dilophosaurus platform comes after five quiet cells', () => {
    expect(list.moments.map((m) => m.reveal)).toEqual([true, true, true, false, true, true])
  })

  it('r26: only the last moment is the finale', () => {
    expect(list.moments.map((m) => m.finale)).toEqual([false, false, false, false, false, true])
  })

  it('r27, r27b: one stretch of 13 cells before the T. rex deck is a lull costing 3 thrill; each cell walked again costs a little', () => {
    expect(list.lulls).toEqual([{ from: 33, to: 46, cells: 13, thrillCost: BONUS.lullThrill }])
    const r = ratePark(thrill, thrillRisk)
    const again = thrill.walk.length - new Set(thrill.walk).size
    expect(again).toBe(21)
    expect(r.thrill).toBeCloseTo(list.moments.reduce((s, m) => s + m.thrill, 0) - BONUS.lullThrill - again * BONUS.walkBackThrill, 9)
  })

  it('r28: fear is menace x proximity fear x fence fear (x deck), and its factors multiply to it', () => {
    for (const m of list.moments) {
      const product = m.fearFactors.reduce((p, f) => p * f.value, 1)
      expect(product).toBeCloseTo(m.fear, 9)
    }
    // The glass tunnel has no fence between guest and T. rex.
    expect(list.moments[4]?.fear).toBeCloseTo(SPECIES.tyrannosaurus.builder.menace, 9)
  })

  it('r23: a broken walk has no moments', () => {
    expect(moments({ ...thrill, walk: thrill.walk.slice(0, 10) }, thrillRisk)).toEqual({ moments: [], lulls: [] })
  })
})

describe('the fear band and money (r29 to r35)', () => {
  it('r29: each point under 4 costs 10%, each over 7 costs 15%, never below 40%', () => {
    expect(fearFitOf(3)).toEqual({ band: 'tooTame', fit: 0.9 })
    expect(fearFitOf(5)).toEqual({ band: 'right', fit: 1 })
    expect(fearFitOf(8).fit).toBeCloseTo(0.85, 9)
    expect(fearFitOf(12).fit).toBe(FEAR.fitFloor)
    expect(fearFitOf(0).fit).toBeCloseTo(0.6, 9)
  })

  it('r31 (R83): capacity counts every view and stops at 8,000', () => {
    const doubled = { ...thrill, views: [...thrill.views, ...thrill.views, ...thrill.views, ...thrill.views] }
    expect(ratePark(doubled, thrillRisk).capacity).toBe(GUESTS.maxPerDay)
  })

  it('r33 (R67): operating cost is the base ($1M) plus $1M a station, $1M a pen and 10% of the animals\' prices', () => {
    expect(ratePark(thrill, thrillRisk).operatingCostM).toBeCloseTo(GUESTS.operatingBaseM + 1 * 2 + 1 * 3 + 0.1 * (6 + 5 + 18), 9)
  })

  it('r34: the most menacing species heads; on a tie the larger pen, then the one placed first', () => {
    expect(headlinePen(thrill)?.species).toBe('tyrannosaurus')
    const rexA = { id: penId(7), species: 'tyrannosaurus' as const, corner: cell(0, 0), tier: 3 as const, dve: 0 }
    const rexB = { ...rexA, id: penId(3) }
    expect(headlinePen({ pens: [rexA, rexB] })?.id).toBe(penId(3))
    expect(headlinePen({ pens: [] })).toBeNull()
  })

  it('r34 (R67): a species nobody sees cannot head; the most menacing one a moment sees does', () => {
    const unseen = { ...thrill, views: thrill.views.filter((v) => v.pen !== penId(2)), stops: thrill.stops.filter((s) => s < 4) }
    const r = ratePark(unseen, thrillRisk)
    expect(r.headline).toMatchObject({ species: 'dilophosaurus', closeness: 0.5 })
    expect(r.multiple).toBe(GUESTS.multipleBase + 5 * 0.5)
  })

  it('r34: with no moment at all the most menacing species heads, at closeness 0', () => {
    const r = ratePark({ ...thrill, walk: [] }, thrillRisk)
    expect(r.headline).toMatchObject({ species: 'tyrannosaurus', closeness: 0 })
    expect(r.multiple).toBe(GUESTS.multipleBase)
  })

  it('r35: the breakdown ends with the valuation line', () => {
    const r = ratePark(thrill, thrillRisk)
    expect(r.breakdown.at(-1)).toMatchObject({ label: 'Valuation', value: r.valuationM, unit: 'millions' })
  })
})

describe('demo day (r7)', () => {
  const seedPark = (species: 'gallimimus' | 'stegosaurus', tier: 1 | 3, x: number): ParkState => ({
    ...thrill,
    // The seed round has no command center yet (R34), so nobody watches the demo pen (R39).
    bunker: null,
    pens: [{ id: steg, species, corner: cell(10, 7), tier, dve: 0 }],
    views: [{ id: thrill.views[0]!.id, pen: steg, kind: 'platform', cells: [cell(x, 10)], dve: 0 }],
    walk: [],
    stops: [thrill.views[0]!.id],
  })

  it('r7: a gallimimus at the fence is 4.5 thrill and pays $93.5M', () => {
    const r = demoDay(seedPark('gallimimus', 1, 9), { acts: [] })
    expect(r.demoThrill).toBeCloseTo(4.5, 9)
    expect(r.seriesAM).toBeCloseTo(93.5, 9)
  })

  it('r7: below 3 the demo fails and pays nothing', () => {
    const r = demoDay(seedPark('gallimimus', 3, 7), { acts: [] })
    expect(r.demoThrill).toBeLessThan(MONEY.demoGateThrill)
    expect(r).toMatchObject({ passed: false, seriesAM: 0, gate: MONEY.demoGateThrill })
    const report = gateReport(seedPark('gallimimus', 3, 7), { acts: [] }, 'seriesA')
    expect(report.reached).toBe(false)
    expect(report.gaps[0]).toMatchObject({ lever: 'proximity', sentence: BOARD.proximity })
    expect(report.gaps[0].worthM).toBeGreaterThan(0)
  })

  it('r7: no view of the demo pen is no thrill', () => {
    expect(demoDay({ ...thrill, views: [], stops: [] }, { acts: [] }).passed).toBe(false)
  })
})

describe('the bunker, the drill and the IPO (r40, r51, r52, r57 to r59)', () => {
  it('r40: a bunker 12 cells or more from every pen is a bolt hole', () => {
    const far: OpenPark = { ...thrill, bunker: cell(29, 0) }
    expect(isBoltHole(far)).toBe(true)
    expect(isBoltHole(thrill)).toBe(false)
  })

  it('r57: the drill loses 2% a cell beyond 6, at most 30%', () => {
    const far: OpenPark = { ...thrill, bunker: cell(29, 0) }
    const d = drill(far, thrillRisk)
    expect(d.cells).toBeGreaterThan(FUNDING.drillFreeCells)
    expect(d.lossShare).toBeCloseTo(Math.min(FUNDING.drillMaxShare, FUNDING.drillPerCellShare * (d.cells - FUNDING.drillFreeCells)), 9)
    const corner: OpenPark = { ...thrill, bunker: cell(0, 0) }
    expect(drill(corner, thrillRisk).lossShare).toBe(FUNDING.drillMaxShare)
  })

  it('r52: a lethal response costs 2% of the park\'s valuation (its cash counts at face value, r8) and half the animal\'s price', () => {
    const v = ipoValuation(careful, carefulRisk)
    expect(v.killsM).toBeCloseTo(-(0.02 * (v.ratingM - cashOf(careful)) + SPECIES.triceratops.builder.priceM / 2), 9)
    expect(v.incidentsM).toBe(0)
  })

  it('r51 (R86): each incident costs 10% of the park\'s valuation (its cash counts at face value, r8), and a keeper injured stunning is one', () => {
    const v = ipoValuation(thrill, thrillRisk)
    const events = thrill.operations?.events ?? []
    // Section 9's week: guests hurt twice (T. rex deck, dilophosaurus platform) and Reyes injured stunning the T. rex.
    expect(events.filter((e) => e.incident !== null)).toHaveLength(2)
    expect(events.filter((e) => e.injured !== null)).toHaveLength(1)
    expect(v.incidentsM).toBeCloseTo(-0.3 * (v.ratingM - cashOf(thrill)), 9)
  })

  it('r58, R39: a seat that does not watch the headline adds nothing', () => {
    const corner = Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell).find((c) => watchedPens(thrill, c).length === 0)
    const afar = { ...thrill, bunker: corner as SiteCell }
    expect(seatSeesHeadline(afar)).toBe(false)
    const v = ipoValuation(afar, thrillRisk)
    expect(v.seatM).toBe(0)
    expect(v.totalM).toBeCloseTo(v.afterOperationsM - v.drillLossM, 9)
  })

  it("r59: the board names the two largest gaps, each with the board's sentence", () => {
    const report = gateReport(thrill, thrillRisk, 'contain')
    expect(report.reached).toBe(false)
    expect(report.gaps.map((g) => g.lever)).toEqual(['incidents', 'capacity'])
    expect(report.gaps[0].sentence).toBe(BOARD.incidents)
    // Two incidents at 10% each, through the seat beside the headline (R39).
    expect(report.gaps[0].worthM).toBeCloseTo(-ipoValuation(thrill, thrillRisk).incidentsM * (1 + SEAT.valuationShare), 6)
  })

  it('r59: before operations the gate is measured on the rating', () => {
    const building: ParkState = { ...thrill, operations: null, ipo: null }
    const report = gateReport(building, thrillRisk, 'ipo')
    expect(report.valuationM).toBeCloseTo(ratePark(building, thrillRisk).valuationM, 9)
    expect(report.reached).toBe(true)
  })
})
