/** What somebody says beside an open card (R412): two of the four said nothing next to a letter, for a corner of their words would have lain on it. */
import { expect, it } from 'vitest'
import { besidePanels } from './overheads.ts'

const size = { w: 250, h: 60 }, under = (left: number, right: number) => (x: number): boolean => x > left && x < right

it('moves aside for a card, its point still over his head, and lies on none', () => {
  const free = besidePanels({ x: 600, y: 440 }, size, 1280, () => false)!
  expect(free).toEqual({ x: 475, y: 364, tail: 125 })
  // The letter at the right of the page, 97 pixels from him.
  const beside = besidePanels({ x: 809, y: 444 }, size, 1280, under(906, 1280))!
  expect(beside.x + size.w).toBeLessThanOrEqual(906)
  expect(beside.x + beside.tail).toBeCloseTo(809)
  // And one at the left.
  const other = besidePanels({ x: 300, y: 444 }, size, 1280, under(0, 262))!
  expect(other.x).toBeGreaterThanOrEqual(262)
  expect(other.x + other.tail).toBeCloseTo(300)
  // Under a card on both sides there is no place for it.
  expect(besidePanels({ x: 600, y: 440 }, size, 1280, (x) => x < 560 || x > 640)).toBeNull()
})
