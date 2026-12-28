/** R446: a night left in its new beginning is found as it was left; and one from before it goes on on the ground it was laid on, but for one left in the old first scene, which begins again the new way. */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TICK_HZ } from '../data/scale.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { stepNight } from '../testing/oneNight.ts'
import { encodeNight, journeyIn, openNight } from './nightKeep.ts'

let isle: Isle, cut: BreachAct
const on = (from: BreachAct, till: (a: BreachAct) => boolean): BreachAct => { let a = from; for (let i = 0; i < 120 * TICK_HZ && !till(a); i++) a = stepNight(a, a.breach.opening === null ? undefined : nextOpeningInput(a)).act; return a }
const seconds = (from: BreachAct, n: number): BreachAct => { let i = 0; return on(from, () => i++ >= n * TICK_HZ) }
/** The night as a version without the shutters kept it. */
const before = (act: BreachAct): string => { const t = JSON.parse(encodeNight(act, 0)) as { journey: { opens?: string } }; delete t.journey.opens; return JSON.stringify(t) }

describe('a night left in its beginning', () => {
  beforeAll(() => {
    isle = playIsle(5, landingZoo(5), 'sensible', 8).isle
    cut = layLeg(isle, startJourney(isle))
  }, 120_000)

  it.each([
    ['as he runs down the tunnel', (a: BreachAct) => a.breach.opening?.beat === 'tunnel'],
    ['as the man outside is taken', (a: BreachAct) => { const n = a.breach.opening?.out; return n !== undefined && n.seconds > n.has + 1 }],
  ] as const)('is found as it was left, and goes on the same: %s', (_name, till) => {
    const left = on(cut, till), text = encodeNight(left, 0), j = journeyIn(text, isle)!, back = openNight(text, layLeg(isle, j))!
    expect(left.breach.opening).not.toBeNull()
    expect(back.breach).toStrictEqual(left.breach)
    expect(seconds(back, 5).breach).toStrictEqual(seconds(left, 5).breach)
  }, 120_000)

  it('kept before there were shutters, and past its first scene, it is laid as it was then; in that scene, it begins again with them', () => {
    expect(layLeg(isle, startJourney(isle)).level.opening.out).toBeDefined()
    const under = on(cut, (a) => a.breach.opening?.beat === 'tunnel'), past = on(cut, (a) => a.breach.opening === null)
    const later = journeyIn(before(past), isle)!
    expect(later.opens).toBeUndefined()
    expect(layLeg(isle, later).level.opening.out).toBeUndefined()
    const again = journeyIn(before(under), isle)!
    expect(again.opens).toBe('shutters')
    expect(layLeg(isle, again).breach.opening?.shutters).toBeDefined()
  }, 120_000)
})
