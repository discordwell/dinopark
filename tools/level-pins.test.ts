/**
 * Round twenty-one, step 5 (07's step 6 begun: the night past one site): each unit leaves every existing night exactly
 * as it is. The three test parks and the three prebuilt islands, at the test door's seed 1, generate these levels to
 * the last field (a hash of the level as JSON), pinned at 3f300c0f before the unit (ii) heap. A change that means to
 * change a level re-pins here and says so in its commit.
 * Re-pinned at the merge of 2026-12-19: rich, because R170's riding and dearer eggs (ISLAND_RIDING, ISLAND_EGGS)
 * change what the rich island holds at its cut; with both undone the old pin 725b22bd02 holds.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'

const PINNED = {
  // Re-pinned 2026-12-19, round twenty-two: R172 (2)'s racks (BAND_05.closeRoundsPerRaptor, roundsMost).
  compact: '21ceb94038',
  sprawling: '6da2b5b548',
  exposed: '2cd04eaf8e',
  // Re-pinned 2026-12-19, round twenty-two: R172 (1)'s walk as long as its fights shortens the three islands' walks (e2eeb860),
  // rich as main re-pinned it (R170's riding and eggs; the walk leaves it as it was); fenced again for R172 (2)'s racks.
  thin: '02c1104dad',
  rich: '3953e790fd',
  fenced: '808547e643',
} as const

describe('the six places generate the same level (round twenty-one, step 5)', () => {
  for (const [place, pin] of Object.entries(PINNED)) {
    it(`${place} at seed 1`, () => {
      const level = doorNight(place as never, 1).level
      expect(createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)).toBe(pin)
    })
  }
})
