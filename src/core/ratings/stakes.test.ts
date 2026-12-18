import { describe, expect, test } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Hit } from '../../contract/breach.ts'
import { FOUNDER_SHARE } from '../data/breach.ts'
import { memberId, seedOf, tickOf } from '../ids.ts'
import { endingCard, nightFacts } from '../breach/ending.ts'
import { FUNDING } from '../data/economy.ts'
import { breachView } from '../view/firstPersonView.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { containStakes, founderKeeps, founderShare } from './stakes.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const base: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }
const death = (tick: number): Hit => ({ tick: tickOf(tick), cause: { kind: 'headline' }, takenBy: memberId(0), died: true })
/** At the strongpoint, saved there at `saved`, with these hits, contain first chosen at `containFrom` (absent: never). */
const atStrongpoint = (hits: readonly Hit[], containFrom?: number, saved = 100): BreachAct => {
  const b = base.breach
  return {
    ...base,
    breach: {
      ...b,
      phase: 'atStrongpoint',
      tick: tickOf(400),
      hits,
      ...(containFrom === undefined ? {} : { containFrom: tickOf(containFrom) }),
      save: { at: level.strongpoint, snapshot: { ...b.save.snapshot, tick: tickOf(saved) } },
    },
  }
}

describe('R97: contain is a gamble whose stakes are on its card', () => {
  test('escape pays its share; contain the whole only if finished; a death while containing costs two; a failed contain pays under the escape refused', () => {
    const escape = founderShare({ ending: 'escape', containTried: false, deathsOnWay: 1, deathsContaining: 0 })
    expect(escape).toBe(FOUNDER_SHARE.escapePercent - FOUNDER_SHARE.perDeathPercent)
    expect(founderShare({ ending: 'contain', containTried: true, deathsOnWay: 1, deathsContaining: 0 })).toBe(FOUNDER_SHARE.containPercent - FOUNDER_SHARE.perDeathPercent)
    const oneContaining = founderShare({ ending: 'contain', containTried: true, deathsOnWay: 1, deathsContaining: 1 })
    expect(oneContaining).toBe(FOUNDER_SHARE.containPercent - FOUNDER_SHARE.perDeathPercent * (1 + FOUNDER_SHARE.containDeathTimes))
    // The escape refused was `escape`: a contain that fails pays less, with or without more deaths, even at the floor.
    expect(founderShare({ ending: 'escape', containTried: true, deathsOnWay: 1, deathsContaining: 0 })).toBeLessThan(escape)
    const atFloor = founderShare({ ending: 'escape', containTried: false, deathsOnWay: 9, deathsContaining: 0 })
    expect(atFloor).toBe(FOUNDER_SHARE.floorPercent)
    expect(founderShare({ ending: 'escape', containTried: true, deathsOnWay: 9, deathsContaining: 0 })).toBeLessThan(atFloor)
  })

  test('the card: what escape pays now, what contain pays if finished, what it pays if it fails, in $M of the share', () => {
    const s = containStakes(1000, { containTried: false, deathsOnWay: 0, deathsContaining: 0 })
    expect(s).toEqual({ escapeM: 10 * FOUNDER_SHARE.escapePercent, containM: 10 * FOUNDER_SHARE.containPercent, failM: 10 * FOUNDER_SHARE.failedPercent })
    expect(s.failM).toBeLessThan(s.escapeM)
    expect(s.escapeM).toBeLessThan(s.containM)
  })

  test('the facts so far: contain is tried from the tick it was first chosen, and every death from then on is a death while containing', () => {
    expect(nightFacts(atStrongpoint([death(50)]))).toEqual({ containTried: false, deathsOnWay: 1, deathsContaining: 0 })
    expect(nightFacts(atStrongpoint([death(50), death(200)], 150))).toEqual({ containTried: true, deathsOnWay: 1, deathsContaining: 1 })
    expect(nightFacts(atStrongpoint([death(50)], 150))).toEqual({ containTried: true, deathsOnWay: 1, deathsContaining: 0 })
    // A death after the strongpoint's save with no contain chosen is a death on the way, not a contain tried.
    expect(nightFacts(atStrongpoint([death(50), death(200)]))).toEqual({ containTried: false, deathsOnWay: 2, deathsContaining: 0 })
  })

  test('a lone member lost on the contain walk before a walk back and a later save counts as a death while containing (round five: 8 of 254 nights, the card 10 points too generous)', () => {
    // Contain chosen at 150, the member dies at 200, the player walks back and the strongpoint saves again at 300.
    expect(nightFacts(atStrongpoint([death(50), death(200)], 150, 300))).toEqual({ containTried: true, deathsOnWay: 1, deathsContaining: 1 })
  })

  test('the strongpoint prompt carries the stakes when contain is offered, and none when it is not', () => {
    const arrived = atStrongpoint([death(50)])
    const prompt = breachView(arrived, []).hud.prompt
    expect(prompt?.stakes).toEqual(containStakes(park.ipo.valuationM, { containTried: false, deathsOnWay: 1, deathsContaining: 0 }))
    // After a contain that went wrong, escaping now is the failed contain.
    expect(breachView(atStrongpoint([death(50), death(200)], 150), []).hud.prompt?.stakes?.escapeM).toBe((park.ipo.valuationM * founderShare({ ending: 'escape', containTried: true, deathsOnWay: 1, deathsContaining: 1 })) / 100)
    const noLine = { ...arrived, level: { ...level, ending: { ...level.ending, containOffered: false } } }
    expect(breachView(noLine, []).hud.prompt?.stakes).toBeUndefined()
  })
})

describe('rule 59a: the bridge is a second chance that costs the founder, never a better road', () => {
  const bridged: BreachAct = { ...atStrongpoint([]), park: { ...park, rounds: [...park.rounds, { kind: 'bridge', amountM: FUNDING.bridgeRoundM, demoThrill: null }] } }
  const keep = 1 - FUNDING.bridgeStakeShare

  test('the founder gives up a share of the stake for the bridge money, and something real', () => {
    expect(founderKeeps(park)).toBe(1)
    expect(founderKeeps(bridged.park)).toBeCloseTo(keep, 12)
    expect(FUNDING.bridgeStakeShare).toBeGreaterThan(0)
  })

  test('the ending card and the strongpoint card count the stake the founder still holds', () => {
    expect(endingCard(atStrongpoint([])).sharePercent).toBe(FOUNDER_SHARE.escapePercent)
    expect(endingCard(bridged).sharePercent).toBeCloseTo(FOUNDER_SHARE.escapePercent * keep, 1)
    expect(breachView(bridged, []).hud.prompt?.stakes).toEqual(containStakes(park.ipo.valuationM * keep, { containTried: false, deathsOnWay: 0, deathsContaining: 0 }))
  })
})
