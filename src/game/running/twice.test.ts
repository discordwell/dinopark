/** isle-4b, step 1058: "A twin of it" took $12M at one click he had not meant. */
import { expect, it } from 'vitest'
import { createTwice, isMuch } from './twice.ts'

it('asks once of what is more than a tenth of the purse, and of nothing small', () => {
  expect(isMuch(12, 52)).toBe(true)
  expect(isMuch(6, 11)).toBe(true)
  expect(isMuch(3, 5)).toBe(false)
  expect(isMuch(12, 200)).toBe(false)
  const t = createTwice()
  expect(t.pressed('twin:3', true)).toBe(false)
  expect(t.asks('twin:3')).toBe(true)
  // Something else pressed in between: it asks again.
  expect(t.pressed('sell', false)).toBe(true)
  expect(t.pressed('twin:3', true)).toBe(false)
  expect(t.pressed('twin:3', true)).toBe(true)
  expect(t.asks('twin:3')).toBe(false)
})
