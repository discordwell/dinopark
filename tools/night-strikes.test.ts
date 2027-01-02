// 2026-12-19 (stranger R, at 11 to 13 fps, never left the opening in 249 s; stranger S was caught four times): whoever hesitates or dawdles is out of the beginning of the night, and it has him no more than SHUTTERS.killsMost times.
import { describe, expect, it } from 'vitest'
import { SHUTTERS } from '../src/core/data/openingNight.ts'
import { openingCatchesOf } from './night-strikes.ts'

describe('the beginning of the night, for who hesitates and who dawdles', () => {
  for (const [park, style] of [['compact', 'hesitant'], ['sprawling', 'hesitant'], ['exposed', 'dawdle']] as const) {
    it(`${park}, ${style}: out of it`, () => {
      const r = openingCatchesOf(park, style)
      expect(r.out).toBe(true)
      expect(r.caughtAt.length).toBeLessThanOrEqual(SHUTTERS.killsMost)
    }, 120_000)
  }
})
