/**
 * R93: the opening week is the player's, or it is short. A day nothing asks the player about passes
 * by itself in seconds; the clock stops only for a siren, Series B and the bell; and the value the
 * console shows never moves without a cause in a word.
 */
import { describe, expect, it } from 'vitest'
import type { OperationsAct } from '../../contract/game.ts'
import type { ConsoleCommand } from '../../contract/operations.ts'
import type { OpenPark } from '../../contract/park.ts'
import { CONSOLE_LINES } from '../data/advisor.ts'
import { FUNDING } from '../data/economy.ts'
import { OPERATIONS } from '../data/operations.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf } from '../ids.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceOperations, startOperations } from '../acts/operations.ts'
import { seriesBToSpend } from '../ratings/funding.ts'
import { consoleView } from '../view/consoleView.ts'
import { ordersToCommand } from './orders.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

/** A player who answers sirens and Series B's card and otherwise only watches: no Start day click. */
function watcher(act: OperationsAct): ConsoleCommand | null {
  if (act.ops.phase.phase === 'day') return ordersToCommand(act, { rounds: 'stun', station: 'nearest', rebuild: [] })
  if (seriesBToSpend(act)) return { kind: 'startDay' }
  return null
}

interface Week {
  readonly ticks: number
  /** The days at whose end the clock waited for the player. */
  readonly waitedAfter: readonly number[]
  /** At every tick: the console's value less the value at opening, and the sum of the moves it lists. */
  readonly drift: number
  readonly seriesBLine: string | null
  readonly words: readonly string[]
  /** What the advisor said during each day while no siren was up, by day. */
  readonly quiet: ReadonlyMap<number, ReadonlySet<string>>
}

function playWeek(seed: number): Week {
  let act = startOperations(seedOf(seed), opening, risk, 1)
  const start = consoleView(act, []).valuationM
  const waited = new Set<number>()
  let drift = 0
  let seriesBLine: string | null = null
  let ticks = 0
  const quiet = new Map<number, Set<string>>()
  for (; ticks < 100_000 && !(act.ops.phase.phase === 'betweenDays' && act.ops.day >= act.ops.lastDay); ticks++) {
    const command = watcher(act)
    if (act.ops.phase.phase === 'betweenDays' && seriesBToSpend(act)) {
      waited.add(act.ops.day)
      seriesBLine = consoleView(act, []).seriesB?.line ?? null
    }
    const next = advanceOperations(act, { kind: 'tick', input: { command } })
    if (!next.ok || next.state.act !== 'operations') throw new Error('operations ended before the bell')
    // A tick that carried nothing and left the clock between days: the clock waited.
    if (command === null && act.ops.phase.phase === 'betweenDays' && next.state.ops.phase.phase === 'betweenDays') waited.add(act.ops.day)
    act = next.state
    const view = consoleView(act, [])
    if (act.ops.phase.phase === 'day' && act.ops.alarms.length === 0) quiet.set(act.ops.day, (quiet.get(act.ops.day) ?? new Set()).add(view.advice.text))
    drift = Math.max(drift, Math.abs(view.valuationM - start - view.moves.reduce((s, m) => s + m.deltaM, 0)))
  }
  waited.add(act.ops.day)
  return { ticks, waitedAfter: [...waited].sort((a, b) => a - b), drift, seriesBLine, words: consoleView(act, []).moves.map((m) => m.word), quiet }
}

const weeks = [1, 2, 3].map(playWeek)

describe('R93: the week', () => {
  it('waits for the player only after Series B is paid and when the bell is due; quiet days begin by themselves', () => {
    for (const week of weeks) expect(week.waitedAfter).toEqual([FUNDING.seriesB.afterDay, OPERATIONS.days])
  })

  it('a quiet day passes in seconds: the four days run in under a minute and a half of clock at Play', () => {
    for (const week of weeks) expect(week.ticks / TICK_HZ).toBeLessThan(90)
  })

  it('Series B arrives as a moment: its money and what it is for', () => {
    for (const week of weeks) expect(week.seriesBLine).toMatch(/^\$\d+\.\dM from the board\. Build with it before day 3\.$/)
  })

  it('the value never moves without a cause on screen: the moves listed add up to every change since opening', () => {
    for (const week of weeks) {
      expect(week.drift).toBeLessThan(0.01)
      expect(week.words).toContain('Series B')
    }
    // Some week of the three has a siren that cost something, and it is named.
    expect(weeks.flatMap((w) => w.words).some((w) => w !== 'Series B')).toBe(true)
  })

  it("a line the player has read is not said again: 'Guests in' on the first day, nothing on the quiet days after it (the builder's 03:10Z ask)", () => {
    for (const week of weeks) {
      expect([...(week.quiet.get(1) ?? [])]).toEqual([CONSOLE_LINES.running])
      const later = [...week.quiet].filter(([day]) => day > 1)
      expect(later.length).toBeGreaterThan(0)
      for (const [, said] of later) expect([...said]).toEqual([''])
    }
  })

  it('a paused clock holds between days', () => {
    const [day1] = [1].map(() => {
      let act = startOperations(seedOf(1), opening, risk, 1)
      for (let n = 0; n < 10_000 && !(act.ops.phase.phase === 'betweenDays' && act.ops.day === 1); n++) {
        const next = advanceOperations(act, { kind: 'tick', input: { command: watcher(act) } })
        if (!next.ok || next.state.act !== 'operations') throw new Error('refused')
        act = next.state
      }
      return act
    })
    if (!day1) return
    const paused = advanceOperations(day1, { kind: 'tick', input: { command: { kind: 'setSpeed', speed: 0 } } })
    if (!paused.ok || paused.state.act !== 'operations') throw new Error('refused')
    const still = advanceOperations(paused.state, { kind: 'tick', input: { command: null } })
    expect(still.ok && still.state.act === 'operations' && still.state.ops.phase.phase).toBe('betweenDays')
  })
})
