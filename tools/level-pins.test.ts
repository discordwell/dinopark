/**
 * Round twenty-one, step 5 (07's step 6 begun: the night past one site): each unit leaves every existing night exactly
 * as it is. The three test parks and the three prebuilt islands, at the test door's seed 1, generate these levels to
 * the last field (a hash of the level as JSON), pinned at 3f300c0f before the unit (ii) heap. A change that means to
 * change a level re-pins here and says so in its commit.
 * Re-pinned at the merge of 2026-12-19: rich, because R170's riding and dearer eggs (ISLAND_RIDING, ISLAND_EGGS)
 * change what the rich island holds at its cut; with both undone the old pin 725b22bd02 holds.
 * Re-pinned by lane/pack, 2026-12-19 (R169 (3)): all six, because BAND_05.woundRoundsPerFight 1.06 -> 1.3 changes each
 * station's `woundRounds` (the second fight's racks); at 1.06 the old pins (377674ef33, 70586d8cee, ee1bbbe4c8,
 * c377cfe284, 3953e790fd, 510ccf86e8) hold.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'

const PINNED = {
  compact: 'e0d5da7650',
  sprawling: 'a05ab3e6b8',
  exposed: '73f8d9abf9',
  thin: '67ef52ab80',
  rich: '22cd45b7ff',
  fenced: 'a8f315cdde',
} as const

describe('the six places generate the same level (round twenty-one, step 5)', () => {
  for (const [place, pin] of Object.entries(PINNED)) {
    it(`${place} at seed 1`, () => {
      const level = doorNight(place as never, 1).level
      expect(createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)).toBe(pin)
    })
  }
})
