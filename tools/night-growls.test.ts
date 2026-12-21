// R177 (2), R182 (1): over scripted nights, no bite without its striker's growl the full time before it (2 s out of view,
// 1 s in view), and nothing starting in during the rest after a bite. Compact's first-timer seed 10 had two packs begin at
// once after a man's scene (each a growl, both leaping within half a second); sprawling's seed 1 is the place of
// night-local-9. `pnpm check:growls` runs the same over the six places and the batch.
import { describe, expect, it } from 'vitest'
import { ANIMAL_UNSEEN } from '../src/core/data/animals.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { doorNight } from './night-lead.ts'
import { answers, growlOn, nightBites, unfair, type Growl } from './night-growls.ts'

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

  // Found at the bodies' candidate (R212) on batch follower 8: a raptor growled out of view, the scripted player stood in
  // a station's doorway (in two ticks, out one) and it bit 18.2 s after its growl, 5.8 s of them outdoors. R190 (1) stands
  // a growl's clock still while you are in a refuge, so the rules let it bite; the check aged the growl by the 18.2 s and
  // called the bite growl-less.
  describe("a growl's seconds are the ones heard outdoors (R190 (1))", () => {
    /** Seconds heard outdoors of a growl given at tick 0, `ticks` on, you in a refuge on the ticks `inside` says; null: gone. */
    const heard = (ticks: number, inside: (tick: number) => boolean): number | null => {
      let g: Growl | null = { seen: false, outdoors: 0, inSince: null }
      for (let k = 1; k <= ticks && g !== null; k++) g = growlOn(g, k / TICK_HZ, inside(k))
      return g === null ? null : g.outdoors / TICK_HZ
    }

    it('kept through a doorway stepped in and out of for 18.2 s, it counts the third of them outdoors', () => {
      expect(heard(Math.round(18.2 * TICK_HZ), (k) => k % 3 !== 0)).toBeCloseTo(18.2 / 3, 1)
    })

    it('seconds in a station count for nothing: in 1.5 s and bitten 0.6 s after stepping out is 0.6 s of the 2 it asks', () => {
      expect(heard(Math.round(2.1 * TICK_HZ), (k) => k <= 1.5 * TICK_HZ)).toBeCloseTo(0.6, 5)
    })

    it('in one stint longer than growlHoldsSeconds, the growl is gone; within it, kept', () => {
      const hold = ANIMAL_UNSEEN.growlHoldsSeconds * TICK_HZ
      expect(heard(10 + hold + 2, (k) => k > 10)).toBeNull()
      expect(heard(10 + hold, (k) => k > 10)).toBeCloseTo(10 / TICK_HZ, 5)
    })
  })
})
