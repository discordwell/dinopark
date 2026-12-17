/** The fourth stranger's findings 12 and 14: day six's line named only the first of its two escapes, and cash left the bar once the park opened. */
import { describe, expect, it } from 'vitest'
import type { OpenPark, OperationsEvent } from '../../contract/park.ts'
import { SPECIES } from '../data/species.ts'
import { seedOf } from '../ids.ts'
import { dayReport } from '../ops/dayReport.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { startOperations } from '../acts/operations.ts'
import { cashOf } from '../park/footprint.ts'
import { builderView } from './builderView.ts'
import { consoleView, withEveryEscape } from './consoleView.ts'
import { IDLE_UI } from './screen.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)

describe("the day's report", () => {
  it('names every animal that got out that day, and only that day', () => {
    const [a, b, c] = thrill.pens
    const out = (day: number, pen: typeof a): OperationsEvent => ({ day, pen: pen!.id, team: thrill.stations[0]!, rounds: 'stun', pathCells: 6, incident: null, injured: null })
    const park: OpenPark = { ...thrill, operations: { events: [out(5, c), out(6, a), out(6, b)], bridgeRounds: 0 } }
    const line = withEveryEscape(dayReport(seedOf(1), park, risk, 6), park).line.toLowerCase()
    for (const pen of [a!, b!]) expect(line).toContain(SPECIES[pen.species].name.toLowerCase())
    if (c!.species !== a!.species && c!.species !== b!.species) expect(line).not.toContain(SPECIES[c!.species].name.toLowerCase())
  })

  it('leaves a day with one escape, or none, as the rules wrote it', () => {
    const [a] = thrill.pens
    const park: OpenPark = { ...thrill, operations: { events: [{ day: 2, pen: a!.id, team: thrill.stations[0]!, rounds: 'stun', pathCells: 6, incident: null, injured: null }], bridgeRounds: 0 } }
    for (const day of [2, 3]) {
      const report = dayReport(seedOf(1), park, risk, day)
      expect(withEveryEscape(report, park)).toEqual(report)
    }
  })
})

describe('the console after opening', () => {
  it('shows the cash the builder showed before the click', () => {
    const opening: OpenPark = { ...thrill, operations: null, ipo: null }
    const before = builderView({ version: 1, act: 'build', seed: seedOf(1), park: opening, risk, round: 'seriesA' }, IDLE_UI.cursor, []).cashM
    const view = consoleView(startOperations(seedOf(1), opening, risk, 1), [])
    expect(view.cashM).toBe(before)
    expect(view.cashM).toBe(cashOf(opening))
  })
})
