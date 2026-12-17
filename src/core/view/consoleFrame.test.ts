/** An operations day's frame: the console's view of the park is made once a park, not once a frame. */
import { describe, expect, it } from 'vitest'
import type { OperationsAct } from '../../contract/game.ts'
import type { OpenPark } from '../../contract/park.ts'
import { seedOf, tickOf } from '../ids.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { startOperations } from '../acts/operations.ts'
import { consoleView } from './consoleView.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

describe('an operations day\'s frame', () => {
  it('rates the park once while its day runs: the same value, plans and log from tick to tick', () => {
    const act = startOperations(seedOf(1), opening, risk, 1)
    const running: OperationsAct = { ...act, ops: { ...act.ops, day: 1, phase: { phase: 'day', tickInDay: tickOf(30) } } }
    const a = consoleView(running, [])
    const b = consoleView({ ...running, ops: { ...running.ops, phase: { phase: 'day', tickInDay: tickOf(31) } } }, [])
    expect(b.gate).toBe(a.gate)
    expect(b.pens).toBe(a.pens)
    expect(b.log).toBe(a.log)
    // A changed park is rated again.
    const c = consoleView({ ...running, park: { ...running.park } }, [])
    expect(c.gate).not.toBe(a.gate)
    expect(c.gate).toEqual(a.gate)
  })
})
