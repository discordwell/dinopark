/**
 * Round fifteen (the core lane's report, asks/gameplay.md 2026-12-19T06:00Z): with `BAND_05.pull` at 0.5 the thrill-seeker's
 * seed 59 first-timer never ended its night. The shelter open and its rifle dry, a raptor came at it; it ran from it
 * toward a rack, turned for home when the raptor gave up, and met the raptor again on the way, hurt and mended, for six
 * hours. Dry with the shelter open, home is the refuge it runs for.
 */
import { describe, expect, it } from 'vitest'
import { BAND_05 } from '../data/frontBack.ts'
import { seedOf } from '../ids.ts'
import { runOnFrom, runToBreach } from './run.ts'

describe('dry, with the shelter open, the scripted player runs home', () => {
  it("ends the thrill-seeker's seed 59 first-timer night with the pull at 0.5", () => {
    const saved = BAND_05.pull
    ;(BAND_05 as { pull: number }).pull = 0.5
    try {
      const options = { seed: seedOf(59), persona: 'thrillSeeker' as const, maxInputs: 400_000 }
      const night = runOnFrom(runToBreach(options), { ...options, profile: 'firstTimer' })
      expect(night.ended, `${night.ticks.breach} breach ticks`).toBe(true)
      expect(night.ticks.breach / 1800).toBeLessThan(30)
    } finally {
      ;(BAND_05 as { pull: number }).pull = saved
    }
  }, 900_000)
})
