/** day-6, 2026-12-26 (D284): "You must click LAB first, then the ground or the animal, every time." */
import { expect, it } from 'vitest'
import { createChoice } from './choice.ts'

const LAB = 1, KEEPERS = 0

it('whoever was chosen takes the next order too, whether his card is pressed again or not', () => {
  const c = createChoice()
  c.press(LAB)
  for (let i = 0; i < 3; i++) { c.sent(); expect(c.now()).toBe(LAB) }
  // The hand that has learned to press it before every throw.
  for (let i = 0; i < 3; i++) { c.press(LAB); expect(c.now()).toBe(LAB); c.sent() }
  c.press(KEEPERS)
  expect(c.now()).toBe(KEEPERS)
})

it('is let go by a second press with nothing sent between, by hand, and when nothing is loose any more', () => {
  const c = createChoice()
  c.press(LAB)
  c.press(LAB)
  expect(c.now()).toBeNull()
  c.press(LAB)
  c.letGo()
  expect(c.now()).toBeNull()
  c.press(LAB)
  c.rests()
  expect(c.now()).toBe(LAB)
  c.sent()
  c.rests()
  expect(c.now()).toBeNull()
})
