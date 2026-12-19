import { describe, expect, it } from 'vitest'
import { islandView } from '../../core/island/view.ts'
import { decodeIsland, encodeIsland } from '../../core/island/save.ts'
import { referenceIsland } from '../../core/testing/islands.ts'
import { islandCutNight, islandMorningOf } from './islandNightOf.ts'
import { endNight } from './testDoor.ts'

// Round twenty-three, step 3: the island day goes on past the bell, to the night over the island and the morning after
// on it. The shell's part with no page: the night the cut island makes, and the island its morning leaves.
describe("the island day's night and morning", () => {
  it('makes the night from the island at its cut, and the morning after on the same island, saved and opened again', () => {
    for (const name of ['thin', 'rich'] as const) {
      const { island } = referenceIsland(name)
      expect(island.cut).not.toBeNull()
      const { night, act } = islandCutNight(island)
      expect(act.act).toBe('breach')
      // Every animal the night places is one the island holds (core's islandNight).
      expect(night.placed.length).toBeGreaterThan(0)
      const ended = endNight(act, night.park)
      const morning = islandMorningOf(island, night, act.level, ended.card)
      expect(morning.island.morning).not.toBeNull()
      expect(morning.island.month).toBe(island.month)
      expect(islandView(morning.island).morning).toMatchObject({ ending: expect.any(String) })
      expect(morning.lost.length).toBe(morning.island.morning!.fallen.length)
      // A reload on the morning opens the same island (the save's text, core's encodeIsland).
      const reopened = decodeIsland(encodeIsland(morning.island, 0))
      expect(reopened.ok && reopened.island.morning).toEqual(morning.island.morning)
    }
  })
  it('refuses an island not yet cut', () => {
    const { island } = referenceIsland('thin')
    expect(() => islandCutNight({ ...island, cut: null })).toThrow()
  })
})
