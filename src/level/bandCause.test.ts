/**
 * Actors' ask of 2026-12-19 07:20Z (stranger P: dead keepers "kneeling at a post" by raptor packs): 05's added raptor
 * packs carried the lab hatchery's cause, so the view laid a dead keeper by each. No raptor pack claims the lab; the
 * added ones are hunters your risk drew.
 */
import { describe, expect, it } from 'vitest'
import { cutAt } from '../core/testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../core/testing/referenceParks.ts'
import { buildReferencePark } from '../../tools/test-door/parks.ts'

describe("no raptor pack claims the lab's hatchery", () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(name, () => {
      const { level } = cutAt(buildReferencePark(name)).act
      const raptors = level.packs.filter((p) => p.species !== 'compy')
      expect(raptors.length).toBeGreaterThan(0)
      for (const p of raptors) expect(p.cause.kind === 'feeding' && p.cause.site === 'lab', `pack ${p.id} ${p.species}`).toBe(false)
    })
  }
})
