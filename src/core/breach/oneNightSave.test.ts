/** R267: a one night left in the browser takes as little room as the night did, and is opened again on the same ground, with the same map. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { decodeSave, encodeSave } from '../save.ts'
import { FRESH_SNEAK, nextSneakStep } from '../scripted/sneakBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { oneNightAgain, withOneNight } from './oneNight.ts'

describe('a saved one night', () => {
  const { park, seed } = referencePark('compact')
  for (const [when, cut] of [['at the cut', nightOf(park, seed as Seed).act], ['at the door', atTheDoor(nightOf(park, seed as Seed).act)]] as const)
    it(`is opened again on the ground it was left on, ${when}`, () => {
      const night = withOneNight(cut, { built: park })
      const text = encodeSave(night, 0)
      // Written whole it was 3.2 MB; a browser keeps about 5 for everything.
      expect(text.length).toBeLessThan(500_000)
      const back = decodeSave(text, oneNightAgain)
      if (!back.ok || back.game.act !== 'breach') throw new Error('the save was refused')
      expect(back.game.level).toEqual(night.level)
      expect(back.game.laidOn).toEqual(night.laidOn)
      expect(back.game.breach.rooms).toEqual(night.breach.rooms)
      // A page that has not the one night does not open it as another.
      expect(decodeSave(text)).toEqual({ ok: false, reason: 'otherRules' })
    }, 120_000)

  // R313: it came back at the door whatever had been done in it, twenty minutes into a night too.
  it('goes on from the middle as it was left: the same to the bit, and the same a minute later', () => {
    let act = withOneNight(atTheDoor(nightOf(park, seed as Seed).act), { built: park })
    let mind = FRESH_SNEAK
    const on = (from: BreachAct, seconds: number): BreachAct => {
      for (let i = 0; i < seconds * TICK_HZ; i++) {
        const step = nextSneakStep(from, NIGHT_PLAYERS.firstTimer, mind)
        mind = step.mind
        const next = advanceBreach(from, step.input)
        if (!next.ok || next.state.act !== 'breach') throw new Error('the night was over')
        from = next.state
      }
      return from
    }
    act = on(act, 150)
    expect(act.breach.save.at).toBe('door')
    const kept = mind
    const back = decodeSave(encodeSave(act, 0), oneNightAgain)
    if (!back.ok || back.game.act !== 'breach') throw new Error('the save was refused')
    expect(back.game.breach).toStrictEqual(act.breach)
    expect(back.game.level).toEqual(act.level)
    const stayed = on(act, 60).breach
    mind = kept
    expect(on(back.game, 60).breach).toStrictEqual(stayed)
  }, 240_000)
})
