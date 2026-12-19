/**
 * Lane/actors round twelve, step 2 (stranger P, breach-p: "a guard kneeling at a post and standing figures in tan by the 18
 * booth never move or speak; I could not tell guards from scenery"). The night drew a crumpled keeper in tan beside every
 * feeding pack, 19 to 25 on each test park, because the raptors 05's band stands along the way carry the lab's cause.
 * A keeper lies only where the level set his lab or incident: its compys.
 */
import { describe, expect, it } from 'vitest'
import { cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { breachScenery } from './firstPersonView.ts'

describe('the dead keepers of the night', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`lie only by a lab's or an incident's compys on the ${name} night`, () => {
      const act = cutAt(buildReferencePark(name)).act
      const keepers = breachScenery(act.level, act.park, act.risk).entities.filter((e) => e.asset === 'person.keeper')
      const theirs = act.level.packs.filter((p) => p.species === 'compy' && p.behaviour === 'feeding' && p.cause.kind === 'feeding' && p.cause.site !== 'crowd')
      expect(keepers.map((k) => k.key).sort()).toEqual(theirs.map((p) => `keeper:${p.id}`).sort())
      // The band's raptors feed with no keeper by them. Gameplay, round sixteen (actors' ask of 07:20Z): none claims the
      // lab. Core round eleven: since parkStateOf hands the night its grounds, the test parks own their nights and the
      // band's raptors are their own, the ground's or a pen's (feeding there), not the risk's scatter (merged by the builder).
      expect(act.level.packs.some((p) => p.species !== 'compy' && p.behaviour === 'feeding')).toBe(true)
      expect(act.level.packs.some((p) => p.species !== 'compy' && p.cause.kind === 'feeding' && p.cause.site === 'lab')).toBe(false)
    })
  }
})
