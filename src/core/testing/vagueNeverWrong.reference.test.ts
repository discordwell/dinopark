/**
 * lane/way, 2026-12-19 (R182 (2): "vague, never wrong"; Addendum 30 (1); the brief's step 2 (a) to (c)): on each reference
 * park, the skilled map reader's whole night read every second as the paper shows it: no ringed place moves on the paper
 * and the paper does not change under it, every ring stands in its thing's true site cell, and the true place and facing
 * are inside the circle and the fan every second, the map up or down (vagueNeverWrong.ts).
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES } from './referenceParks.ts'
import { readTheNight } from './vagueNeverWrong.ts'
import { referenceWayPark } from './wayParks.ts'

describe("the map's night is vague, never wrong, on the reference parks", () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: a whole night`, () => {
      const read = readTheNight(referenceWayPark(name), 60 * 60, false)
      expect(read.lies).toEqual([])
      // The night was read past the lockdown's moment: the two rings and every job's.
      expect(read.rings).toBeGreaterThan(2)
      expect(read.seconds).toBeGreaterThan(5 * 60)
    }, 120_000)
  }
})
