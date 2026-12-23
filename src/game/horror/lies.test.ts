import { expect, it } from 'vitest'
import { layBy } from './lies.ts'

// Playtest one-1, 2026-12-23, picture 715: shot on the wall of a sunk pen, a raptor's body lay in the air a wall's height over its floor.
it('a dead one lies on the ground under it and never over a drop', () => {
  const wall = (x: number): number => (x > 0 ? 0 : -2.4)
  const own = { x: 0.5, z: 0 }
  const middle = { x: -1.3, z: 0.4 }
  const by = layBy(own, 0, middle, wall)
  const lies = { x: middle.x + by.x, z: middle.z + by.z }
  expect(wall(lies.x)).toBe(0)
  expect(by.y).toBeCloseTo(0)
  // Down a slope it lies on the slope; on a deck over the land it stays as it fell.
  const slope = (x: number): number => x * 0.3
  expect(layBy(own, slope(own.x), middle, slope).y).toBeCloseTo(slope(middle.x) - slope(own.x))
  expect(layBy(own, 3, middle, wall)).toEqual({ x: 0, y: 0, z: 0 })
})
