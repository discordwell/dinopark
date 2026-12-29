/** day-7, 2026-12-27 (D388): on the whole island "The town road" lies over the card "Heather begins here", under the hatchery's sign (its pictures 4547 and 5340, whose places these are). */
import { expect, it } from 'vitest'
import { clearOf, setApart, type Box } from './clearOf.ts'

const box = (left: number, top: number, wide: number, high: number): Box => ({ left, top, right: left + wide, bottom: top + high })
const road = box(416, 432, 78, 16), hatchery = box(493, 367, 94, 44), heather = box(453, 414, 174, 38), town = box(604, 449, 104, 42)

it('a name that lies over a card goes under it, by as little as it takes', () => {
  const by = clearOf(road, [hatchery, heather, town])
  expect(by).toBe(24)
  expect(clearOf(box(416, 432 + by, 78, 16), [hatchery, heather, town])).toBe(0)
})

it('goes up where that is nearer, and not on to a second one that is in its way there', () => {
  expect(clearOf(box(0, 100, 50, 10), [box(0, 105, 60, 40)])).toBe(-9)
  expect(clearOf(box(0, 100, 50, 10), [box(0, 105, 60, 40), box(20, 60, 60, 36)])).toBe(49)
})

// The coordinator, 2026-12-29: "Safari" and "Resort 2" at arches side by side, with large words in a small window.
it('several at once lie over none of what stands there, nor over each other', () => {
  const names = [box(300, 200, 110, 40), box(360, 210, 130, 40), box(340, 236, 90, 40), box(700, 200, 90, 40)], stands = [box(280, 250, 160, 30)]
  const now = setApart(names, stands).map((by, i) => ({ ...names[i]!, top: names[i]!.top + by, bottom: names[i]!.bottom + by })), all = [...now, ...stands]
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)
  expect(now.at(-1)).toEqual(names.at(-1))
})

it('stands still where nothing is in its way', () => {
  expect(clearOf(road, [town])).toBe(0)
  expect(clearOf(road, [])).toBe(0)
  // Close by, and over nothing.
  expect(clearOf(box(0, 100, 50, 10), [box(0, 111, 60, 40)])).toBe(0)
})
