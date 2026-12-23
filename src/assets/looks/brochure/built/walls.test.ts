import { expect, it } from 'vitest'
import { clearOf } from './walls.ts'

// Seen in play on compact, 2026-12-22: the staff's stripe along the yard wall's foot ran across its open gate at the height of a shin.
it("a stripe along a wall stops at its doors, and runs on under its windows", () => {
  const open = [{ at: 5, width: 3, from: 0, to: 2.9, fill: 'open' }, { at: 10, width: 2, from: 1, to: 2, fill: 'glass' }] as const
  expect(clearOf(0, 12, 0.62, { open })).toEqual([[0, 3.5], [6.5, 12]])
  expect(clearOf(4, 6, 0.62, { open })).toEqual([])
  expect(clearOf(7, 8, 0.62, {})).toEqual([[7, 8]])
})
