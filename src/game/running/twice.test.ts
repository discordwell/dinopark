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

it('of one animal is answered by the second click however soon it comes, unless the row has moved under it (2026-12-29: four clicks for one sale)', () => {
  let now = 0
  const t = createTwice(() => now), row = { left: 40, top: 200 }
  expect(t.pressed('3:Archie', true, row)).toBe(false)
  now += 60
  expect(t.pressed('3:Archie', true, { ...row })).toBe(true)
  expect(t.pressed('3:Archie', true, row)).toBe(false)
  now += 60
  expect(t.pressed('3:Archie', true, { ...row, top: 236 })).toBe(false)
})

// The fifth jobs, 2026-12-30 (e 31): "Sell North Shore for $6.0M? Click again." and a second click half a second later did nothing.
it('hears the second click of somebody who answers at once', () => {
  let t = 0
  const twice = createTwice(() => t)
  expect(twice.pressed('sell', true)).toBe(false)
  t += 400
  expect(twice.pressed('sell', true)).toBe(true)
})
