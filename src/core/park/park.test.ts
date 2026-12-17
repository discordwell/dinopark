/**
 * Unit `park`: placement and its refusals (r4, r9 to r13, r18 to r21, r36 to r41), the regulation
 * overlay (r36, R10), opening the park. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { ParkState } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { FENCES, PARTS } from '../data/parts.ts'
import { REGULATION } from '../data/regulation.ts'
import { SPECIES } from '../data/species.ts'
import { penSide } from './footprint.ts'
import { memberId, penId, viewId } from '../ids.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { networkCells } from './facts.ts'
import { applyCommand, asOpenPark, checkCommand, describeRefusal } from './commands.ts'
import { regulationOverlay } from './regulation.ts'

const LIVE = true
const test = pending('park', LIVE)

const thrill = buildPark(PLANS.THRILL_SEEKER)
const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
/** The thrill-seeker with $100M more, so placement tests are not refused for money. */
const rich: ParkState = { ...thrill, rounds: [...thrill.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }] }

const codes = (park: ParkState, command: BuilderCommand, round: 'seed' | 'seriesA' = 'seriesA'): string[] => {
  const check = checkCommand(park, thrillRisk, command, round)
  return check.ok ? [] : check.refusals.map((r) => r.code)
}

describe('the regulation overlay (r36)', () => {
  test('every walk cell of the thrill-seeker is covered, and the sentence is the owner\'s', () => {
    const overlay = regulationOverlay(thrill)
    expect(overlay.uncovered).toEqual([])
    expect(new Set(overlay.cells.map((c) => c.cell))).toEqual(new Set(thrill.walk))
    expect(overlay.sentence).toBe(REGULATION.sentence)
    expect(overlay.sentence).toBe('Regulations require a security station located within 500m of all public areas.')
  })

  test('a cell is covered exactly when a station is at most 10 cells away along walk and roads', () => {
    for (const plan of Object.values(PLANS)) {
      const overlay = regulationOverlay(buildPark(plan))
      for (const c of overlay.cells) expect(c.covered).toBe(c.cells !== null && c.cells <= REGULATION.radiusCells)
      expect(overlay.uncovered).toEqual(overlay.cells.filter((c) => !c.covered).map((c) => c.cell))
    }
  })

  test('with no station, no walk cell is covered and the park cannot open', () => {
    const bare: ParkState = { ...thrill, stations: [] }
    const overlay = regulationOverlay(bare)
    expect(new Set(overlay.uncovered)).toEqual(new Set(thrill.walk))
    const check = checkCommand(bare, thrillRisk, { kind: 'openPark' }, 'seriesA')
    expect(check.ok).toBe(false)
    const regulation = check.ok ? undefined : check.refusals.find((r) => r.code === 'regulation')
    expect(regulation).toBeDefined()
    if (regulation) expect(describeRefusal(regulation)).toContain(REGULATION.sentence)
    expect(asOpenPark(bare)).toBeNull()
  })

  test('the overlay only ever names cells of the walk and roads network', () => {
    const net = networkCells(thrill)
    for (const c of regulationOverlay(thrill).cells) if (c.station !== null) expect(net.has(c.cell) || thrill.stations.includes(c.cell)).toBe(true)
  })
})

describe('placement and refusals', () => {
  test('the seed act places no station (r4)', () => {
    expect(codes(rich, { kind: 'placeStation', cell: cell(5, 5) }, 'seed')).toContain('notNow')
  })

  test('a pen may not touch another pen (r9)', () => {
    expect(codes(rich, { kind: 'placePen', species: 'gallimimus', corner: cell(11, 4) })).toContain('penTouches')
  })

  test('a pen two cells clear costs its side and its animal; R39 left no delivery fee (r10, r11)', () => {
    const check = checkCommand(rich, thrillRisk, { kind: 'placePen', species: 'gallimimus', corner: cell(11, 2) }, 'seriesA')
    expect(check).toEqual({ ok: true, costM: 2 + 3, riskPoints: 0 })
  })

  test('a pen costs the same for everyone and placing one is no risk (r11, R39)', () => {
    const applied = applyCommand(rich, thrillRisk, { kind: 'placePen', species: 'gallimimus', corner: cell(11, 2) }, 'seriesA')
    if ('refusals' in applied) throw new Error(`refused: ${applied.refusals.map((r) => r.code).join(', ')}`)
    const side = penSide({ species: 'gallimimus' })
    const cost = PARTS.pen.cost
    const penM = (cost.per === 'side' ? cost.costM[side] : 0) + SPECIES.gallimimus.builder.priceM + MONEY.deliveryM + 4 * side * FENCES[1].costPerFenceCellM
    expect(applied.park.spentM - rich.spentM).toBeCloseTo(penM)
    expect(applied.risk).toEqual(thrillRisk)
    expect(applied.park.pens).toHaveLength(rich.pens.length + 1)
  })

  test('a pen may not stand on water (r2)', () => {
    expect(codes(rich, { kind: 'placePen', species: 'gallimimus', corner: cell(17, 6) })).toEqual(expect.arrayContaining(['onWater']))
  })

  test('a deck must stand at the fence (r21)', () => {
    // (10, 13) is on the walk, one cell from the dilophosaurus pen at (12..14, 12..14).
    expect(codes(rich, { kind: 'placeView', view: 'deck', pen: penId(1), cell: cell(10, 13) })).toContain('deckNotAtFence')
    expect(codes(rich, { kind: 'placeView', view: 'platform', pen: penId(1), cell: cell(10, 13) })).toEqual([])
  })

  test('the stop order must be a permutation of the stops (r18)', () => {
    expect(codes(rich, { kind: 'orderStops', stops: [viewId(0), viewId(0)] })).toContain('notAPermutation')
  })

  test('a station costs $10M and covers the walk around it (r36, r37)', () => {
    const bare: ParkState = { ...rich, stations: [] }
    const applied = applyCommand(bare, thrillRisk, { kind: 'placeStation', cell: cell(14, 10) }, 'seriesA')
    if ('refusals' in applied) throw new Error(`refused: ${applied.refusals.map((r) => r.code).join(', ')}`)
    expect(applied.park.spentM).toBeCloseTo(bare.spentM + 10)
    expect(regulationOverlay(applied.park).uncovered.length).toBeLessThan(new Set(bare.walk).size)
  })

  test('the strongpoint stands at least 10 cells from the bunker (r41)', () => {
    const noStrongpoint: ParkState = { ...rich, strongpoint: null }
    expect(codes(noStrongpoint, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(16, 9) })).toContain('strongpointTooCloseToBunker')
  })

  test('every refusal reads as a sentence', () => {
    const check = checkCommand({ ...rich, stations: [] }, thrillRisk, { kind: 'openPark' }, 'seriesA')
    if (check.ok) throw new Error('a park with no station opened')
    for (const refusal of check.refusals) expect(describeRefusal(refusal)).toMatch(/^[A-Z].*\.$/)
  })
})
