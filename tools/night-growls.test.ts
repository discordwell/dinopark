// R177 (2), R182 (1): over scripted nights, no bite without its striker's growl the full time before it (2 s out of view,
// 1 s in view), and nothing starting in during the rest after a bite. Compact's first-timer seed 10 had two packs begin at
// once after a man's scene (each a growl, both leaping within half a second); sprawling's seed 1 is the place of
// night-local-9. `pnpm check:growls` runs the same over the six places and the batch.
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'
import { answers, nightBites, unfair } from './night-growls.ts'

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

  // Found at the bodies' join (R212) on compact 10: the big one's charge from 36 m outlasted its growl (closed by a
  // strikeOff as it charged on), it growled again 6 m from you, and your third hit turned it 0.16 s later. The player
  // stopped it, as a kill stops an animal; the night was counted an empty growl.
  it('counts the big one turned by your shots as answering its growl, as a kill does, and nothing that lets a growl come to nothing', () => {
    const turned = [{ kind: 'strikeEnd', why: 'turned' }, { kind: 'strikeOff', by: 'headline', at: { x: 357.1, z: 268.8 } }] as const
    expect(answers(turned[0], turned)).toBe('headline')
    expect(answers(turned[1], turned)).toBeNull()
    expect(answers({ kind: 'actorDown', actor: 3 } as never, [])).toBe('a3')
    for (const why of ['lostSight', 'underground', 'station'] as const) expect(answers({ kind: 'strikeEnd', why }, [])).toBeNull()
    expect(answers({ kind: 'strikeOff', by: 2, at: { x: 0, z: 0 } } as never, [])).toBeNull()
  })
})
