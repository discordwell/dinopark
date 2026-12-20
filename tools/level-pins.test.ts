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
 * Re-pinned by core eighteen, all six: R171's tower view [5, 7] saves the three test parks again (compact, sprawling,
 * exposed) and moves the follower's zoo, so every island at its cut; the investors' land beside the town, Hunt's guns
 * and the pen tours (ISLAND_TOWN, HUNT.party, ISLAND_PEN_TOURS) move them again, and the thin and fenced islands are
 * re-picked (seed 10's neglecter, seed 15's careful player; src/core/testing/islands.ts). Printed by
 * .audit/c18/levelpins.ts on lane/core.
 * Re-pinned by core nineteen at its merge of main 17462c2d, all six: lane/pack's woundRoundsPerFight 1.3 (above) on top
 * of core eighteen's islands, and the council's ask 27 and grant $18M (data/island.ts LETTERS) moving each island's
 * months; core eighteen's pins held on lane/core before the merge.
 * Re-pinned by core twenty, the three islands (09 section 14, step 2 froze them as data, which moved no level): each
 * island's stations now stand on its night where its day draws them (ISLAND_LOOK.open.stations; night.ts
 * dayStationCell) and not at the zone's anchor, so the regulation's stations the cut supplies round them move too; at
 * the anchor (islandNight's `spot` (_o, _s, anchor) => anchor) the old pins 60243e5564, a6bf0cd883, 7d5c7ebd3f hold.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'

const PINNED = {
  compact: '36e2b5abef',
  sprawling: 'd51c149c0f',
  exposed: 'eb5881c427',
  thin: 'f9d469d626',
  rich: '12b6c9c13e',
  fenced: '8c1f2f9df6',
} as const

describe('the six places generate the same level (round twenty-one, step 5)', () => {
  for (const [place, pin] of Object.entries(PINNED)) {
    it(`${place} at seed 1`, () => {
      const level = doorNight(place as never, 1).level
      expect(createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)).toBe(pin)
    })
  }
})
