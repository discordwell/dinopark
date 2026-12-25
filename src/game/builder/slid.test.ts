/** Three quick clicks on "Take it back" sold a gondola: the button was gone after the first, and "Sell" stood where it had been (day-3, 2026-12-25). */
import { expect, it } from 'vitest'
import { createSpots } from './slid.ts'

it('a click where another button was pressed last does not sell, until the pointer has been elsewhere', () => {
  const s = createSpots()
  expect(s.meant('back', 'back:', 300, 500)).toBe(true)
  // The same again is what he wants: five cabins, five clicks.
  expect(s.meant('back', 'back:', 301, 500)).toBe(true)
  expect(s.meant('sell', 'sell:', 302, 501)).toBe(false)
  expect(s.meant('sell', 'sell:', 302, 501)).toBe(false)
  // What takes nothing away is pressed as ever, and it is the last one then.
  expect(s.meant('ride', 'ride:', 302, 501)).toBe(true)
  s.moved(360, 501)
  s.moved(302, 501)
  expect(s.meant('sell', 'sell:', 302, 501)).toBe(true)
  // Its second press, "Sure?", is on the same button.
  expect(s.meant('sell', 'sell:', 302, 501)).toBe(true)
})

it('in a list whose rows move up, the next one is not sold by the click that sold the last', () => {
  const s = createSpots()
  expect(s.meant('sellYoung', 'sellYoung:4', 900, 300)).toBe(true)
  expect(s.meant('sellYoung', 'sellYoung:5', 900, 300)).toBe(false)
})
