/**
 * R164 (the coordinator's, 2026-12-19): the racks are sized by the fight, BAND_05.roundsPerFight for today's and
 * woundRoundsPerFight for the second. Today's racks on the three test parks are pinned as they stood before R164
 * (lane/pack 2cbcb2f6, the night the test door opens, at each park's own seed and at seeds 1 and 2). Edited by the
 * gameplay lane, 2026-12-19: re-pinned at round twenty-one's step 2 (the fights counted no more than the walk meets,
 * BAND_05.metresPerFight, and roundsPerFight 1.7), which changes today's racks on purpose; the rest stands. Re-pinned by
 * the gameplay lane, round twenty-two (R172 (2): BAND_05.closeRoundsPerRaptor and roundsMost); the rest stands. Pinned
 * again at core twenty's merge of main c7a378d7, on the parks core eighteen saved at TOWER.view [5, 7] (R171) with
 * R172 (2)'s racks.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../../contract/ids.ts'
import { nightOf } from '../../frontback/night.ts'
import { referencePark } from '../../testing/referenceParks.ts'
import { withFight } from './pack.ts'

const BEFORE_R164: Record<'compact' | 'sprawling' | 'exposed', Record<number, number[]>> = {
  compact: { 4: [0, 0, 0, 0, 3, 0, 4, 3, 0, 3, 0, 0], 1: [0, 0, 4, 0, 0, 4, 5, 0, 0, 4, 0, 0], 2: [0, 0, 4, 0, 0, 4, 5, 0, 0, 4, 0, 0] },
  sprawling: { 33: [4, 4, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0], 1: [0, 0, 0, 4, 0, 0, 0, 0, 4, 0, 4, 4], 2: [0, 0, 0, 2, 0, 0, 0, 0, 4, 0, 4, 4] },
  exposed: { 16: [5, 0, 4, 0, 4, 0, 4, 0, 0, 0], 1: [5, 0, 4, 0, 4, 0, 4, 0, 0, 0], 2: [5, 0, 4, 0, 4, 0, 4, 0, 0, 0] },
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
