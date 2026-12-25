/** isle-4b, step 1058: "A twin of it" took $12M at one click he had not meant. */
import { expect, it } from 'vitest'
import { SURE_MS, createTwice, isMuch } from './twice.ts'

it('asks once of what is more than a tenth of the purse, and of nothing small', () => {
  expect(isMuch(12, 52)).toBe(true)
  expect(isMuch(6, 11)).toBe(true)
  expect(isMuch(3, 5)).toBe(false)
  expect(isMuch(12, 200)).toBe(false)
  let now = 0
  const t = createTwice(() => now)
  expect(t.pressed('twin:3', true)).toBe(false)
  expect(t.asks('twin:3')).toBe(true)
  // Something else pressed in between: it asks again.
  expect(t.pressed('sell', false)).toBe(true)
  expect(t.pressed('twin:3', true)).toBe(false)
  now += SURE_MS
  expect(t.pressed('twin:3', true)).toBe(true)
  expect(t.asks('twin:3')).toBe(false)
})

it('is not answered by a click that was already on its way (day-3: three quick clicks sold a gondola)', () => {
  let now = 0
  const t = createTwice(() => now)
  expect(t.pressed('sell', true)).toBe(false)
  for (let i = 0; i < 6; i++) { now += 180; expect(t.pressed('sell', true)).toBe(false) }
  expect(t.asks('sell')).toBe(true)
  now += SURE_MS
  expect(t.pressed('sell', true)).toBe(true)
})
