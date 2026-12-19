/**
 * Round twenty-one, step 5 (07's step 6 begun: the night past one site): each unit leaves every existing night exactly
 * as it is. The three test parks and the three prebuilt islands, at the test door's seed 1, generate these levels to
 * the last field (a hash of the level as JSON), pinned at 3f300c0f before the unit (ii) heap. A change that means to
 * change a level re-pins here and says so in its commit.
 * Re-pinned at the merge of 2026-12-19: rich, because R170's riding and dearer eggs (ISLAND_RIDING, ISLAND_EGGS)
 * change what the rich island holds at its cut; with both undone the old pin 725b22bd02 holds.
 * Re-pinned by core eighteen, all six: R171's tower view [5, 7] saves the three test parks again (compact, sprawling,
 * exposed) and moves the follower's zoo, so every island at its cut; the investors' land beside the town, Hunt's guns
 * and the pen tours (ISLAND_TOWN, HUNT.party, ISLAND_PEN_TOURS) move them again, and the thin and fenced islands are
 * re-picked (seed 10's neglecter, seed 15's careful player; src/core/testing/islands.ts). Printed by
 * .audit/c18/levelpins.ts on lane/core.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'

const PINNED = {
  compact: '652f3eb05c',
  sprawling: '8e8518afb4',
  exposed: 'bad8fa74e9',
  thin: '934c3649cb',
  rich: '020f8afca6',
  fenced: '756b1c24e2',
} as const

describe('the six places generate the same level (round twenty-one, step 5)', () => {
  for (const [place, pin] of Object.entries(PINNED)) {
    it(`${place} at seed 1`, () => {
      const level = doorNight(place as never, 1).level
      expect(createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)).toBe(pin)
    })
  }
})
