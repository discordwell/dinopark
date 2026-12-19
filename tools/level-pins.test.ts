/**
 * Round twenty-one, step 5 (07's step 6 begun: the night past one site): each unit leaves every existing night exactly
 * as it is. The three test parks and the three prebuilt islands, at the test door's seed 1, generate these levels to
 * the last field (a hash of the level as JSON), pinned at 3f300c0f before the unit (ii) heap. A change that means to
 * change a level re-pins here and says so in its commit.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'

const PINNED = {
  compact: '377674ef33',
  sprawling: '70586d8cee',
  exposed: 'ee1bbbe4c8',
  // Re-pinned 2026-12-19, round twenty-two: R172 (1)'s walk as long as its fights shortens the three islands' walks (e2eeb860).
  thin: '02c1104dad',
  rich: '3953e790fd',
  fenced: '0c4f9abf76',
} as const

describe('the six places generate the same level (round twenty-one, step 5)', () => {
  for (const [place, pin] of Object.entries(PINNED)) {
    it(`${place} at seed 1`, () => {
      const level = doorNight(place as never, 1).level
      expect(createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)).toBe(pin)
    })
  }
})
