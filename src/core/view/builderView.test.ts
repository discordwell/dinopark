/**
 * Unit `park-screens`: the builder's and the console's view models, pure and in Node. The screens
 * in src/game draw only what these return. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { BuildAct, OperationsAct } from '../../contract/game.ts'
import { isAssetName } from '../../contract/asset-names.ts'
import { penId, seedOf, tickOf } from '../ids.ts'
import { cashOf } from '../park/footprint.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { builderView } from './builderView.ts'
import { consoleView } from './consoleView.ts'
import { IDLE_UI } from './screen.ts'

const LIVE = false
const test = pending('park-screens', LIVE)

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const build: BuildAct = { version: 1, seed: seedOf(1), act: 'build', park: { ...park, operations: null, ipo: null }, risk, round: 'seriesA', walk: null }

describe('the builder view', () => {
  test('every placed thing is an entity with a unique key and a listed asset; cash is the park\'s', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const keys = v.entities.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const e of v.entities) expect(isAssetName(e.asset)).toBe(true)
    expect(v.cashM).toBeCloseTo(cashOf(park), 5)
    expect(v.route).toEqual(park.walk)
    expect(v.stops).toHaveLength(park.stops.length)
  })

  test('the regulation overlay shows when asked, quoting the owner\'s sentence', () => {
    const v = builderView(build, { ...IDLE_UI.cursor, showRegulation: true }, [])
    expect(v.regulation?.sentence).toBe('Regulations require a security station located within 500m of all public areas.')
  })

  test('a pen ghost over a touching cell is refused with sentences', () => {
    const cursor = { ...IDLE_UI.cursor, tool: { tool: 'pen', species: 'gallimimus', errand: null } as const, hover: cell(11, 4) }
    const ghost = builderView(build, cursor, []).ghost
    expect(ghost?.ok).toBe(false)
    expect(ghost?.refusals.length).toBeGreaterThan(0)
  })
})

describe('the console view', () => {
  test('day, alarms and the gate come from the operations act', () => {
    const act: OperationsAct = {
      version: 1,
      seed: seedOf(1),
      act: 'operations',
      park: build.park as OperationsAct['park'],
      risk,
      ops: { day: 2, lastDay: 6, phase: { phase: 'day', tickInDay: tickOf(100) }, speed: 1, alarms: [], schedule: [{ tick: tickOf(300), pen: penId(0) }], consoleBreaches: 1, replacing: [], testRide: null },
      walk: null,
    }
    const v = consoleView(act, [])
    expect(v.day).toBe(2)
    expect(v.lastDay).toBe(6)
    expect(v.alarms).toEqual([])
    expect(v.gate.gate).toBe('ipo')
    expect(v.canRingBell).toBe(false)
  })
})
