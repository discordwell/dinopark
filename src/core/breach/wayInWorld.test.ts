/**
 * R157 (2), the measure of round eighteen (stranger S, notes/play/breach-s: lost 65% of the compact night and 41% of
 * the exposed one "behind an arrow that your scripted walkers follow to every job in seconds"). A walker that knows no
 * nav graph and reads no arrow (tools/night-blind.ts --world): it walks to the lamps that burn on the lead's way
 * (`Lead.lamps`), the farthest it can see a straight walk to, else at the light over the lead's place; turns along
 * anything solid 2 m ahead the way the lead leans; and holds E only where E's keycap shows. On the three reference
 * parks it reaches every job and the shelter, lost under a quarter of the night, the first job inside two minutes.
 * The same walker with every lamp lit (before R157: no lamp says the way, so it walks at the light) was lost 66% of
 * compact and 88% of exposed, and ended neither.
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { blindNight } from '../../../tools/night-blind.ts'

describe('R157 (2): a walker who reads only the lit way reaches every job', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(name, () => {
      const r = blindNight(name, 0, 20, 0, { world: true })
      expect(r.ended, `${name}: ${JSON.stringify(r.jobs)}`).toBe(true)
      expect(r.lostShare, `${name}: lost ${r.lost} of ${r.seconds} s`).toBeLessThan(0.25)
      expect(r.firstJob, name).not.toBeNull()
      expect(r.firstJob!, name).toBeLessThan(120)
    }, 120_000)
  }
})
