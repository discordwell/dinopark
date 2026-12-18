/**
 * R68: every operations day ends with something that happened: one line, one moved number, one
 * cell, read from what the rules already computed that day.
 */
import { describe, expect, it } from 'vitest'
import type { OperationsAct } from '../../contract/game.ts'
import type { DayReport, StandingOrders } from '../../contract/operations.ts'
import type { OpenPark } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { cellX, cellY, seedOf } from '../ids.ts'
import { penFacts } from '../park/facts.ts'
import { ratePark } from '../ratings/rate.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceOperations, startOperations } from '../acts/operations.ts'
import { consoleView } from '../view/consoleView.ts'
import { ordersToCommand } from './orders.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }
const orders: StandingOrders = { rounds: 'stunUnlessStrength3', station: 'nearest', rebuild: [] }

/** Plays a seed under standing orders to the bell, keeping the act at each day's end. */
const played = new Map<number, OperationsAct[]>()
function daysOf(seed: number): OperationsAct[] {
  const known = played.get(seed)
  if (known) return known
  let act = startOperations(seedOf(seed), opening, risk, 1)
  const ends: OperationsAct[] = []
  for (let ticks = 0; ticks < 20000; ticks++) {
    const command = ordersToCommand(act, orders)
    if (command?.kind === 'ringBell') {
      played.set(seed, ends)
      return ends
    }
    const next = advanceOperations(act, { kind: 'tick', input: { command } })
    if (!next.ok || next.state.act !== 'operations') throw new Error('operations ended before the bell')
    if (next.events.some((e) => e.kind === 'dayEnded')) ends.push(next.state)
    act = next.state
  }
  throw new Error('operations did not reach the bell')
}

const onSite = (r: DayReport): boolean => cellX(r.cell) >= 0 && cellX(r.cell) < SITE.width && cellY(r.cell) >= 0 && cellY(r.cell) < SITE.height

describe('R68: a day ends with something that happened', () => {
  it('every day of six seeds ends with a line, a number and a cell on the site, and the console shows it', () => {
    const kinds = new Set<DayReport['kind']>()
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const ends = daysOf(seed)
      expect(ends.length).toBe(ends[0]?.ops.lastDay)
      for (const act of ends) {
        const report = act.ops.report ?? null
        expect(report).not.toBeNull()
        if (report === null) continue
        kinds.add(report.kind)
        expect(report.day).toBe(act.ops.day)
        expect(report.line).not.toMatch(/\{|\}|animal|park /)
        expect(Number.isFinite(report.moved.value)).toBe(true)
        expect(onSite(report)).toBe(true)
        expect(consoleView(act, []).dayReport).toEqual(report)
      }
    }
    // Over six seeds the days are not all one kind.
    expect(kinds.size).toBeGreaterThanOrEqual(2)
  })

  it('a day with a breach names the animal and puts it at its own pen gate', () => {
    const breachDay = [1, 2, 3, 4, 5, 6].flatMap(daysOf).find((a) => a.ops.report?.kind === 'caught')
    expect(breachDay).toBeDefined()
    if (!breachDay?.ops.report) return
    const event = (breachDay.park.operations?.events ?? []).find((e) => e.day === breachDay.ops.day)
    const pen = breachDay.park.pens.find((p) => p.id === event?.pen)
    expect(pen).toBeDefined()
    if (!pen) return
    expect(breachDay.ops.report.cell).toBe(penFacts(breachDay.park, breachDay.risk, pen).gate)
    expect(breachDay.ops.report.moved.unit).toBe('seconds')
  })

  it("a day guests loved shows its takings in $M, like every other sum on the screen (the builder's 03:10Z ask: '$41,589' beside a bar in $M)", () => {
    const loved = [1, 2, 3, 4, 5, 6].flatMap(daysOf).flatMap((a) => (a.ops.report?.kind === 'loved' ? [a.ops.report] : []))
    expect(loved.length).toBeGreaterThan(0)
    const revenueM = ratePark(thrill, risk).revenueM
    for (const report of loved) {
      expect(report.moved.unit).toBe('millions')
      expect(report.moved.value).toBeGreaterThan(0)
      expect(report.moved.value).toBeLessThanOrEqual(revenueM + 1e-9)
    }
  })

  it('R93: the report stays up while the next day runs, until that day ends', () => {
    const [first, second] = daysOf(2)
    expect(first?.ops.report).toBeTruthy()
    if (!first || !second) return
    const next = advanceOperations(first, { kind: 'tick', input: { command: null } })
    expect(next.ok && next.state.act === 'operations').toBe(true)
    if (!next.ok || next.state.act !== 'operations') return
    expect(next.state.ops.phase.phase).toBe('day')
    expect(consoleView(next.state, []).dayReport).toEqual(first.ops.report)
    expect(second.ops.report?.day).toBe(2)
  })
})
