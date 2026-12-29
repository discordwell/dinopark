/** Every number of seconds on the control screen says that it is seconds: without it, it was read as health, metres or shots (2026-12-28). */
import { expect, it } from 'vitest'
import { clockOf, saidIn } from './look.ts'

it('says seconds with their unit, tenths of the last two, and a dash where nobody can come', () => {
  expect([28.4, 2, 1.23, 0, -1, Infinity].map(saidIn)).toEqual(['29 s', '2 s', '1.2 s', '0.0 s', '0.0 s', '–'])
})
it('has a clock that runs down to nothing', () => {
  expect([90, 60, 30, 0, -1].map(clockOf)).toEqual([1, 1, 0.5, 0, 0])
})
