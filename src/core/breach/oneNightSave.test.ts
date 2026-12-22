/** R267: a one night left in the browser takes as little room as the night did, and is opened again on the same ground, with the same map. */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { nightOf } from '../frontback/night.ts'
import { decodeSave, encodeSave } from '../save.ts'
import { atTheDoor } from '../testing/cut.ts'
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
})
