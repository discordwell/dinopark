/** R433: whoever had a bottle from him in the night comes to the rail when he looks into its yard from near, and goes again; from afar, or elsewhere, nothing of it is seen. */
import { expect, it } from 'vitest'
import { atTheRail, looksIn } from './brood.ts'

it('comes a moment after he begins to look, stays a while, goes about its day, and comes again', () => {
  const there = Array.from({ length: 90 }, (_, s) => atTheRail(s))
  expect(there.slice(0, 2)).toEqual([false, false])
  expect(there.slice(3, 20).every(Boolean)).toBe(true)
  expect(there.slice(30, 40).some(Boolean)).toBe(false)
  expect(there.slice(47, 60).every(Boolean)).toBe(true)
})
it('is asked from near alone, and of the yard he looks into', () => {
  const mid = { x: 500, z: 300 }
  expect(looksIn(mid, 1, { x: 510, z: 290, half: 60 })).toBe(true)
  expect(looksIn(mid, 1, { x: 510, z: 290, half: 240 })).toBe(false)
  expect(looksIn(mid, 1, { x: 700, z: 290, half: 60 })).toBe(false)
  expect(looksIn(mid, 0.52, { x: 545, z: 300, half: 60 })).toBe(false)
  expect(looksIn(mid, 1, null)).toBe(false)
})
