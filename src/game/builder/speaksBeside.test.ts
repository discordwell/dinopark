import { expect, it } from 'vitest'
import { speaksBeside } from './speaksBeside.ts'

const page = { w: 1280, h: 800 }, list = { left: 8, top: 60, right: 240, bottom: 585 }, money = { left: 1064, top: 8, right: 1272, bottom: 738 }, gears = { left: 1168, top: 760, right: 1272, bottom: 792 }

it('speaks in the middle where nothing reaches so low', () => {
  expect(speaksBeside(530, 100, [list, { left: 364, top: 180, right: 632, bottom: 600 }], page)).toBeNull()
  expect(speaksBeside(530, 100, [list, gears], page)).toBeNull()
})

// day-3, picture 13162: a young one's card from 364 to 632, down to the window's foot.
it('stands beside a card that is open there, never on it, and narrower where it must', () => {
  const card = { left: 364, top: 180, right: 632, bottom: 788 }, at = speaksBeside(530, 100, [list, card, money, gears], page)!
  expect(at.x - Math.min(530, at.most) / 2).toBeGreaterThanOrEqual(card.right)
  expect(at.x + Math.min(530, at.most) / 2).toBeLessThanOrEqual(gears.left)
  expect(at.most).toBeGreaterThan(400)
  // A card on the right of the middle: to its left.
  const right = { left: 700, top: 100, right: 1040, bottom: 790 }, left = speaksBeside(420, 100, [list, right, money, gears], page)!
  expect(left.x + 210).toBeLessThanOrEqual(right.left)
  expect(left.x - 210).toBeGreaterThanOrEqual(8)
})

it('stays where it is when there is no room anywhere', () => {
  expect(speaksBeside(300, 100, [{ left: 100, top: 100, right: 1200, bottom: 790 }], page)).toBeNull()
})
