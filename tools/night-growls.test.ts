// R177 (2), R182 (1): over scripted nights, no bite without its striker's growl the full time before it (2 s out of view,
// 1 s in view), and nothing starting in during the rest after a bite. Compact's first-timer seed 10 had two packs begin at
// once after a man's scene (each a growl, both leaping within half a second); sprawling's seed 1 is the place of
// night-local-9. `pnpm check:growls` runs the same over the six places and the batch.
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'
import { nightBites, unfair } from './night-growls.ts'

describe('tools/night-growls.ts', () => {
  for (const [place, seed] of [['compact', 10], ['sprawling', 1]] as const) {
    it(`${place} ${seed}, the first-timer: every bite after its growl's full seconds, none in a rest, no empty growl`, () => {
      // Round twenty-four (core's 07:58Z: a re-saved place can leave its night without a bite): the next seed with a bite, up to two on.
      let n = nightBites(doorNight(place, seed), place, 'firstTimer', seed)
      for (let next = seed + 1; n.bites.length === 0 && next <= seed + 2; next++) n = nightBites(doorNight(place, next), place, 'firstTimer', next)
      expect(n.bites.length).toBeGreaterThan(0)
      expect(n.bites.filter(unfair)).toEqual([])
      expect(n.restBreaks).toBe(0)
      expect(n.empties).toEqual([])
    }, 180_000)
  }
})
