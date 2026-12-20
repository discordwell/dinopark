/**
 * A siren answered on the response screen (`?desk=1`): the day settles the breakout the core plays from the orders
 * given, its bill comes off the day's money, and a reload (the run replayed) gives the same park.
 */
import { describe, expect, it } from 'vitest'
import { flowAnswer, flowReplay, flowTick, parkOnScreen, type Flow } from '../view/fbFlow.ts'
import { firstSiren } from '../testing/firstSiren.ts'
import { breakoutSeed, outcomeOf, playBreakout } from './breakout.ts'
import { scripted } from './script.ts'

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
    // Back from the response screen the builder's cash has the bill off already, as the response screen's cash had;
    // a card's bill waits for the day's end (frames2/041: the cash went back up on the way back).
    const back = flowAnswer(sirened, { kind: 'response', orders: played.orders })
    expect(parkOnScreen(back).cashM).toBeCloseTo(park.cashM - outcomeOf(played).billM, 9)
    expect(parkOnScreen(back)).toBe(parkOnScreen(back))
    expect(parkOnScreen(flowAnswer(sirened, waiting!.answers[0]!)).cashM).toBe(park.cashM)
    const again = flowReplay({ seed: answered.seed, steps: answered.steps })
    expect(again.park.cashM).toBe(answered.park.cashM)
    expect(again.park.breakouts).toEqual(answered.park.breakouts)
  })
})
