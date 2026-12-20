/**
 * lane/way, 2026-12-20 (the coordinator's 04:47Z, stranger B on sprawling: eleven minutes penned outside the outer fence):
 * on the reference parks under the map's night, every place a player walks to from the post (movePlayer, a 2 m grid, 8
 * ways) can walk back to every ring. tools/way-pockets.ts runs it over the built parks (0 of 63 at dc922660).
 */
import { describe, expect, it } from 'vitest'
import { referenceWayPark } from '../src/core/testing/wayParks.ts'
import { REFERENCE_PARK_NAMES } from '../src/core/testing/referenceParks.ts'
import { pockets } from './way-pockets.ts'

describe('no pocket with no way back, under the map\'s night', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(name, () => {
      const { reached, pocket } = pockets(referenceWayPark(name).act)
      expect(reached).toBeGreaterThan(1000)
      expect(pocket.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`)).toEqual([])
    })
  }
})
