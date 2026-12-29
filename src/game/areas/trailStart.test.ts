/** 2026-12-29: a click on the edge of the trail he had just laid was a click on nothing, twice; it opens its window only on the very squares it was drawn over. */
import { expect, it } from 'vitest'
import { cellOf } from '../../core/frontback/park.ts'
import { mid } from './areaEntities.ts'
import { byTrail } from './trailStart.ts'

const line = [[4, 4], [5, 4], [6, 4], [6, 5], [6, 6]].map(([x, y]) => cellOf(x!, y!))

it('a click on the trail or right beside it is the trail’s, and one two squares off is not', () => {
  const at = (x: number, y: number, dx = 0, dz = 0): { x: number; z: number } => { const m = mid(cellOf(x, y)); return { x: m.x + dx, z: m.z + dz } }
  for (const [x, y] of [[4, 4], [6, 4], [6, 6]] as const) expect(byTrail(line, at(x, y))).toBe(true)
  expect(byTrail(line, at(5, 4, 4, 20))).toBe(true)
  expect(byTrail(line, at(7, 5))).toBe(true)
  expect(byTrail(line, at(8, 5))).toBe(false)
  expect(byTrail(line, at(3, 7))).toBe(false)
  expect(byTrail(null, at(4, 4))).toBe(false)
  expect(byTrail(line, null)).toBe(false)
})
