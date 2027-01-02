/**
 * R67 and R69, from the first-timer's play of trunk (notes/design/economy-account.md): a pen nobody
 * sees does not take the headline, a loss is not multiplied, the IPO valuation is never below zero,
 * a viewing point put on a finished walk never breaks it, and the board's card names the animal
 * that closes a large gap.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import { FUNDING, MONEY } from '../data/economy.ts'
import { PARTS } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import { penId, seedOf, viewId } from '../ids.ts'
import { applyCommand, checkCommand } from '../park/commands.ts'
import { walkCheck } from '../park/facts.ts'
import { cashOf } from '../park/footprint.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { builderAdvice } from '../view/advisor.ts'
import { gateReport, ipoValuation, missWhy } from './funding.ts'
import { ratePark } from './rate.ts'

const careful = buildPark(PLANS.CAREFUL)
const carefulRisk = riskOf(PLANS.CAREFUL)
const CELLS = Array.from({ length: careful.terrain.length }, (_, i) => i as SiteCell)

/** The park after placing a pen of `species` at the first corner the Series A round accepts. */
function withPen(park: ParkState, species: SpeciesId): ParkState {
  for (const corner of CELLS) {
    const command = { kind: 'placePen', species, corner, errand: null } as const
    if (!checkCommand(park, carefulRisk, command, 'seriesA').ok) continue
    const applied = applyCommand(park, carefulRisk, command, 'seriesA')
    if ('park' in applied) return applied.park
  }
  throw new Error(`no room for a ${species} pen`)
}

describe('R67: a pen nobody sees', () => {
  it('does not take the headline: it costs its price and upkeep, and the multiple stands', () => {
    // A bridge round's money, so the tyrannosaurus is affordable.
    const rich: ParkState = { ...careful, rounds: [...careful.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }] }
    const before = ratePark(rich, carefulRisk)
    const park = withPen(rich, 'tyrannosaurus')
    const after = ratePark(park, carefulRisk)
    expect(after.headline?.species).toBe(before.headline?.species)
    expect(after.multiple).toBe(before.multiple)
    const priceM = cashOf(rich) - cashOf(park)
    const upkeepM = PARTS.pen.upkeepPerYearM + 0.1 * SPECIES.tyrannosaurus.builder.priceM
    expect(priceM).toBeCloseTo(PARTS.pen.cost.per === 'side' ? PARTS.pen.cost.costM[5] + SPECIES.tyrannosaurus.builder.priceM + MONEY.deliveryM : 0, 6)
    expect(before.valuationM - after.valuationM).toBeCloseTo(priceM + upkeepM * before.multiple, 6)
  })
})

describe('R69: the valuation is never below zero', () => {
  it('a park that loses money is worth its cash, however high its multiple', () => {
    // The careful park with its walk taken up: no moment, no revenue, the same upkeep.
    const park: ParkState = { ...careful, walk: [] }
    const r = ratePark(park, carefulRisk)
    expect(r.profitM).toBeLessThan(0)
    expect(r.valuationM).toBe(cashOf(park))
  })

  it('the IPO valuation of a park with more incidents than value is its cash, not less (r8: cash at face value)', () => {
    const view = careful.views[0]?.id ?? viewId(0)
    const incident = { day: 1, pen: penId(0), team: careful.stations[0] as SiteCell, rounds: 'lethal' as const, pathCells: 9, incident: view, injured: null }
    const park = { ...careful, operations: { events: Array.from({ length: 12 }, () => incident), testRideDay: null, bridgeRounds: 0 as const } }
    expect(ipoValuation(park, carefulRisk).totalM).toBeCloseTo(cashOf(park) * MONEY.cashToValuation, 9)
  })
})

describe('R69: a miss says why in the park\'s own terms', () => {
  const opened = { ...careful, operations: { events: [], testRideDay: null, bridgeRounds: 0 as const } }
  const incident = { day: 1, pen: penId(0), team: careful.stations[0] as SiteCell, rounds: 'lethal' as const, pathCells: 9, incident: careful.views[0]?.id ?? viewId(0), injured: null }

  it('a park that makes no money says so, in guests and the ticket', () => {
    const why = missWhy({ ...opened, walk: [] }, carefulRisk, FUNDING.ipoGateM)
    expect(why).toMatch(/^The park loses \$\d+M a year: 0 guests a day at \$\d+/)
  })

  it('a park the week cost the IPO says what the week took', () => {
    const r = ratePark(opened, carefulRisk)
    expect(r.valuationM).toBeGreaterThan(FUNDING.ipoGateM * 0.9)
    const park = { ...opened, operations: { ...opened.operations, events: [incident, incident] } }
    expect(missWhy(park, carefulRisk, r.valuationM - 1)).toMatch(/until this week/)
  })

  it('otherwise it says what the park clears, what investors pay for it, and how far short it is', () => {
    const why = missWhy(opened, carefulRisk, 2000)
    expect(why).toMatch(/^The park clears \$\d+M a year from \d+ guests a day, and investors pay [\d.]+ times that.*It needed \$\d+(\.\d+B|M) more\.$/)
    expect(missWhy(opened, carefulRisk, 1)).toBeNull()
  })
})

describe('R67: a viewing point on a finished walk', () => {
  it('joins the stops where the walk reaches it, so the walk stays whole', () => {
    expect(walkCheck(careful).ok).toBe(true)
    const taken = new Set(careful.views.flatMap((v) => v.cells))
    // A walk cell at a pen's fence with no view on it, early in the walk: before the last stop.
    let placed: ParkState | null = null
    for (const cell of careful.walk.slice(0, Math.floor(careful.walk.length / 2))) {
      if (taken.has(cell)) continue
      for (const pen of careful.pens) {
        const command = { kind: 'placeView', view: 'platform', pen: pen.id, cell } as const
        if (!checkCommand(careful, carefulRisk, command, 'seriesA').ok) continue
        const applied = applyCommand(careful, carefulRisk, command, 'seriesA')
        if ('park' in applied && applied.park.stops.at(-1) !== applied.park.views.at(-1)?.id) placed = applied.park
        if (placed) break
      }
      if (placed) break
    }
    expect(placed).not.toBeNull()
    expect(placed && walkCheck(placed).ok).toBe(true)
    expect(placed && ratePark(placed, carefulRisk).moments.length).toBe(careful.views.length + 1)
  })
})

describe('R67: the advisor names what closes the gap', () => {
  const act = (park: ParkState): BuildAct => ({ version: 1, act: 'build', seed: seedOf(1), park, risk: carefulRisk, round: 'bridge' })

  it('in the bridge round, a park whose incidents keep it under the gate is not told it has an IPO number', () => {
    // Found by the sprawling follower, seed 20: rated $463M, valued $333M at the bell for its
    // incidents, then told "That's an IPO number" in the bridge round and sold at the second bell.
    const thrill = buildPark(PLANS.THRILL_SEEKER)
    const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
    const incident = { day: 1, pen: penId(0), team: thrill.stations[0] as SiteCell, rounds: 'stun' as const, pathCells: 9, incident: thrill.views[0]?.id ?? viewId(0), injured: null }
    const park: ParkState = { ...thrill, operations: { events: Array.from({ length: 7 }, () => incident), bridgeRounds: 1 } }
    expect(ratePark(park, thrillRisk).valuationM).toBeGreaterThan(FUNDING.ipoGateM * 1.2)
    expect(gateReport(park, thrillRisk, 'ipo').reached).toBe(false)
    const line = builderAdvice({ version: 1, act: 'build', seed: seedOf(1), park, risk: thrillRisk, round: 'bridge' }, [], null)
    expect(line.key).not.toBe('open')
  })

  it('a park that can open but is short of the IPO is told one thing to build, not "your call"', () => {
    // The careful park with one exhibit's views: a park that could open, far short of the gate.
    const pen = careful.pens.find((p) => p.species === 'stegosaurus')
    const keep = careful.views.filter((v) => v.pen === pen?.id).map((v) => v.id)
    const park: ParkState = { ...careful, pens: careful.pens.filter((p) => p.id === pen?.id), views: careful.views.filter((v) => keep.includes(v.id)), stops: careful.stops.filter((s) => keep.includes(s)) }
    expect(walkCheck(park).ok).toBe(true)
    const line = builderAdvice(act(park), [], null)
    expect(line.key.split(':')[0]).toMatch(/^(animal|deck|look|lighter|short)$/)
    expect(line.text).not.toMatch(/your call/i)
  })

  it("the board's card names the animal that closes a large gap, worth more than any what-if on a one-exhibit park", () => {
    const pen = careful.pens.find((p) => p.species === 'stegosaurus')
    const keep = careful.views.filter((v) => v.pen === pen?.id).map((v) => v.id)
    const park = { ...careful, pens: careful.pens.filter((p) => p.id === pen?.id), views: careful.views.filter((v) => keep.includes(v.id)), stops: careful.stops.filter((s) => keep.includes(s)), operations: { events: [], testRideDay: null, bridgeRounds: 0 as const } }
    const report = gateReport(park, carefulRisk, 'ipo')
    expect(report.reached).toBe(false)
    expect(report.gaps[0].lever).toBe('animal')
    expect(report.gaps[0].sentence).toMatch(/pen on the walk/)
    expect(report.gaps[0].worthM).toBeGreaterThan(report.gaps[1].worthM)
  })
})

it('the careful park still stands where the regulation leaves it: its station costs about a tenth of its value', () => {
  const r = ratePark(careful, carefulRisk)
  const stationM = careful.stations.length * ((PARTS.station.cost.per === 'each' ? PARTS.station.cost.costM : 0) + PARTS.station.upkeepPerYearM * r.multiple)
  expect(stationM / (r.valuationM + stationM)).toBeLessThanOrEqual(0.1)
})
