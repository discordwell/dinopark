/**
 * A siren answered on the response screen (`?desk=1`): the day settles the breakout the core plays from the orders
 * given, its bill comes off the day's money, and a reload (the run replayed) gives the same park.
 */
import { describe, expect, it } from 'vitest'
import { advice } from '../frontback/players.ts'
import { flowAct, flowAnswer, flowRead, flowReplay, flowRunDay, flowStart, flowTick, type Flow } from '../view/fbFlow.ts'
import { breakoutSeed, outcomeOf, playBreakout } from './breakout.ts'
import { scripted } from './script.ts'

function buildToOpen(f: Flow): Flow {
  for (let i = 0; i < 40; i++) {
    const a = advice(f.park).click
    const next = a && flowAct(f, a)
    if (!next) return f
    f = next
  }
  return f
}

/** Seed 16 as the follower builds, to its first siren (the flow's own test finds one on Series A's second day). */
function firstSiren(): Flow {
  let f = flowRead(flowStart(16))
  for (let day = 0; day < 8 && f.beat.kind !== 'end'; day++) {
    f = flowRunDay(buildToOpen(f))
    for (let i = 0; i < 1000 && f.beat.kind === 'day'; i++) {
      if (f.beat.waiting) return f
      f = flowTick(f, 0.25)
    }
    while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
    if (f.beat.kind === 'verdict') f = flowRead(f)
    if (f.beat.kind === 'letter') f = flowRead(f)
  }
  throw new Error('no siren')
}

const dayOver = (f: Flow): Flow => {
  for (let i = 0; i < 1000 && f.beat.kind === 'day' && !f.beat.waiting; i++) f = flowTick(f, 0.25)
  return f
}

describe('a siren answered on the response screen', () => {
  it('settles the breakout the core plays from the orders, and replays to the same park', () => {
    const sirened = firstSiren()
    const waiting = sirened.beat.kind === 'day' ? sirened.beat.waiting! : null
    const park = sirened.park
    const played = playBreakout(park, waiting!.pen, breakoutSeed(park, waiting!.pen), scripted('first'))
    const answered = dayOver(flowAnswer(sirened, { kind: 'response', orders: played.orders }))
    const step = answered.steps.at(-1)!
    expect(step.kind).toBe('day')
    if (step.kind !== 'day') return
    expect(step.responses).toEqual([[waiting!.pen, played.orders]])
    expect(step.answers.some(([pen]) => pen === waiting!.pen)).toBe(false)
    const recorded = answered.park.breakouts.at(-1)!
    expect(recorded.pen).toBe(waiting!.pen)
    expect(recorded.billM).toBeCloseTo(outcomeOf(played).billM, 9)
    // The same day answered with the siren's card's cheapest answer costs what the card says, not the response's bill.
    const carded = dayOver(flowAnswer(sirened, waiting!.answers[0]!))
    expect(answered.park.cashM - carded.park.cashM).toBeCloseTo(waiting!.answers[0]!.billM - outcomeOf(played).billM, 9)
    const again = flowReplay({ seed: answered.seed, steps: answered.steps })
    expect(again.park.cashM).toBe(answered.park.cashM)
    expect(again.park.breakouts).toEqual(answered.park.breakouts)
  })
})
