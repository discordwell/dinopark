// The coordinator, 2026-12-19 09:16Z (stranger R, at 11 to 13 fps, never left the opening in 249 s): a hesitant player is out
// of the opening by the third try at the latest, and every catch on the way is seen (R154).
import { describe, expect, it } from 'vitest'
import { openingCatchesOf } from './night-strikes.ts'

describe('the opening for a hesitant player', () => {
  for (const park of ['compact', 'sprawling'] as const) {
    it(`${park}: out by the third try, each catch seen`, () => {
      const r = openingCatchesOf(park, 3, 'hesitant')
      expect(r.out).toBe(true)
      expect(r.catches.n).toBeLessThanOrEqual(2)
      expect(r.catches.seen).toBe(r.catches.n)
    }, 120_000)
  }
})

// Round eighteen (the coordinator, after stranger S's "CAUGHT. BACK AT THE EXIT SIGN" and round seventeen's dawdler,
// caught four times before the fifth try let it out): two catches at most, for one who dawdles at a third of the walk
// and one who keeps turning back to look at the raptor; after the second the raptor drops only as you reach the door and
// you shut it on the raptor (OPENING.catchesMost).
describe('the opening catches no one more than twice', () => {
  for (const style of ['dawdle', 'glance'] as const) {
    it(`${style}: out by the third try, each catch seen`, () => {
      const r = openingCatchesOf('exposed', 1, style)
      expect(r.out).toBe(true)
      expect(r.catches.n).toBeLessThanOrEqual(2)
      expect(r.catches.seen).toBe(r.catches.n)
    }, 120_000)
  }
})
