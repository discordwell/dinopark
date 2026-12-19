/**
 * R164 (the coordinator's, 2026-12-19): the racks are sized by the fight, BAND_05.roundsPerFight for today's and
 * woundRoundsPerFight for the second. Today's racks on the three test parks are pinned as they stood before R164
 * (lane/pack 2cbcb2f6, the night the test door opens, at each park's own seed and at seeds 1 and 2), and pinned again on
 * the parks core eighteen saved at TOWER.view [5, 7] (R171), by .audit/c18/racks.ts on lane/core.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../../contract/ids.ts'
import { nightOf } from '../../frontback/night.ts'
import { referencePark } from '../../testing/referenceParks.ts'
import { withFight } from './pack.ts'

const BEFORE_R164: Record<'compact' | 'sprawling' | 'exposed', Record<number, number[]>> = {
  compact: { 4: [0, 0, 0, 0, 2, 0, 2, 2, 0, 2, 0, 0], 1: [0, 0, 6, 0, 0, 5, 6, 0, 0, 6, 0, 0], 2: [0, 0, 5, 0, 0, 3, 5, 0, 0, 5, 0, 0] },
  sprawling: { 33: [3, 3, 0, 0, 0, 4, 0, 3, 0, 0, 0, 0], 1: [0, 0, 0, 3, 0, 0, 0, 0, 3, 0, 3, 4], 2: [0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 2, 2] },
  exposed: { 16: [5, 0, 5, 0, 5, 0, 5, 0, 0, 0], 1: [5, 0, 5, 0, 5, 0, 5, 0, 0, 0], 2: [5, 0, 5, 0, 5, 0, 5, 0, 0, 0] },
}

describe('the racks are sized by the fight (R164)', () => {
  for (const name of ['compact', 'sprawling', 'exposed'] as const) {
    it(`${name}: today's racks are what they were, to the round; the second fight's are fewer, and none fuller`, () => {
      const found = referencePark(name)
      for (const [seed, before] of Object.entries(BEFORE_R164[name])) {
        const { act } = nightOf(found.park, Number(seed) as Seed)
        const today = act.level.stations.map((s) => s.rounds)
        expect(today, `${name} ${seed}`).toEqual(before)
        const second = withFight(act, 'wound').level.stations.map((s) => s.rounds)
        const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)
        expect(sum(second), `${name} ${seed}`).toBeLessThan(sum(today))
        second.forEach((n, i) => expect(n).toBeLessThanOrEqual(today[i]!))
        // The door's load is the same under both.
        expect(withFight(act, 'wound').level.start).toEqual(act.level.start)
      }
    })
  }
})
