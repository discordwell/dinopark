/** day-6, 2026-12-27 (D353): "The list of the young shifts by a row under the hand (opened Turnip for Russet)". */
import { expect, it } from 'vitest'
import { GONE, movesUnder } from './stillList.ts'

const LIST = ['tab', 'egg:1', 'egg:2', 'young:russet', 'young:turnip', 'sell']

it('waits with whatever would push the row under the hand up or down, and with nothing else', () => {
  const at = LIST.indexOf('young:russet')
  // A clutch has hatched above it: Turnip would lie where Russet was.
  expect(movesUnder(LIST, LIST.filter((k) => k !== 'egg:1'), at)).toBe(true)
  // A clutch more on the lamp pushes it down.
  expect(movesUnder(LIST, ['tab', 'egg:1', 'egg:2', 'egg:3', ...LIST.slice(3)], at)).toBe(true)
  // Russet himself taken out, and the rest closed up.
  expect(movesUnder(LIST, LIST.filter((k) => k !== 'young:russet'), at)).toBe(true)
  // The same rows, somebody more in the yard below, or the last row gone.
  expect(movesUnder(LIST, LIST, at)).toBe(false)
  expect(movesUnder(LIST, [...LIST.slice(0, 5), 'young:lion', 'sell'], at)).toBe(false)
  expect(movesUnder(LIST, LIST.slice(0, 5), at)).toBe(false)
  // Whoever has left keeps the place open.
  expect(movesUnder(LIST, LIST.map((k) => (k === 'young:russet' ? GONE : k)), at)).toBe(false)
})
