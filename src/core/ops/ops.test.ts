/**
 * Unit `ops`: small breaches (r47, table 3.4), the team and guests hurt (r49, r50), standing
 * orders (R9) and the operations act through six days to the IPO bell (r46, r48, r57 to r59).
 * Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { Advance, GameState } from '../../contract/game.ts'
import type { OpenPark } from '../../contract/park.ts'
import { OPERATIONS, SMALL_BREACH } from '../data/operations.ts'
import { advanceGame } from '../game.ts'
import { penId, seedOf } from '../ids.ts'
import { allPenFacts } from '../park/facts.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { startOperations } from '../acts/operations.ts'
import { breachPoints } from './chance.ts'
import { ordersToCommand } from './orders.ts'
import { hurtChance, teamRoute } from './response.ts'

const LIVE = false
const test = pending('ops', LIVE)

const thrill = buildPark(PLANS.THRILL_SEEKER)
const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

describe('small breaches (r47, table 3.4)', () => {
  test('the stegosaurus: wire fence, strength 2, a deck, inspected: 13 points', () => {
    // 3 x (2 - 1 + 2) = 9, +4 for its feeding deck; the inspection found any defect.
    expect(breachPoints(thrill, thrillRisk, penId(0)).points).toBe(13)
  })

  test('the dilophosaurus: electric, strength 1, hungry, inspected: 7 points', () => {
    // 3 x (1 - 2 + 2) = 3, +4 hungry (section 9 has it hungry).
    expect(breachPoints(thrill, thrillRisk, penId(1)).points).toBe(7)
  })

  test('the factors sum to the points, and no pen falls below the floor', () => {
    for (const plan of Object.values(PLANS)) {
      const park = buildPark(plan)
      const risk = riskOf(plan)
      for (const pen of park.pens) {
        const { points, factors } = breachPoints(park, risk, pen.id)
        expect(points).toBeGreaterThanOrEqual(SMALL_BREACH.floor)
        const sum = factors.filter((f) => f.op === 'plus').reduce((s, f) => s + f.value, 0)
        expect(points).toBe(Math.max(SMALL_BREACH.floor, sum))
      }
    }
  })

  test('an uninspected pen with a defect breaches 6 points more (r17)', () => {
    const facts = allPenFacts(thrill, { acts: [] })
    for (const pen of thrill.pens) {
      const blind = breachPoints(thrill, { acts: [] }, pen.id).points
      const seen = breachPoints(thrill, thrillRisk, pen.id).points
      expect(blind - seen).toBe(facts.get(pen.id)?.defect ? SMALL_BREACH.defect : 0)
    }
  })
})

describe('the response (r49, r50)', () => {
  test('stun is half as much again as lethal; the first 3 cells are free; never over 70%', () => {
    expect(hurtChance(opening, penId(0), 3, 'lethal')).toBe(0)
    const lethal = hurtChance(opening, penId(0), 6, 'lethal')
    expect(hurtChance(opening, penId(0), 6, 'stun')).toBeCloseTo(lethal * 1.5, 10)
    expect(hurtChance(opening, penId(0), 200, 'stun')).toBeLessThanOrEqual(0.7)
  })

  test('the team walks from its station to the pen along walk and roads', () => {
    const route = teamRoute(opening, cell(14, 10), penId(1))
    expect(route).not.toBeNull()
    expect(route?.[0]).toBe(cell(14, 10))
    expect(route?.at(-1)).toBe(allPenFacts(thrill, thrillRisk).get(penId(1))?.gate)
  })
})

describe('the operations act', () => {
  test('standing orders play six days to the IPO bell, with at least two breaches (r46, r48)', () => {
    const orders = { rounds: 'stunUnlessStrength3', station: 'nearest', rebuild: [], testRide: null } as const
    let state: GameState = startOperations(seedOf(5), opening, thrillRisk, 1)
    const budget = OPERATIONS.days * OPERATIONS.secondsPerDay * 30 * 2 + 1000
    let steps = 0
    while (state.act === 'operations' && steps < budget) {
      const command = ordersToCommand(state, orders)
      const next: Advance = advanceGame(state, { act: 'operations', input: { kind: 'tick', input: { command } } })
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      state = next.state
      steps++
    }
    expect(state.act).toBe('ipo')
    if (state.act !== 'ipo') return
    expect(state.park.operations.events.length).toBeGreaterThanOrEqual(OPERATIONS.minBreaches)
    expect(state.valuation.totalM).toBeGreaterThan(0)
  })
})
