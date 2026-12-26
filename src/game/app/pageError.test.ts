import { expect, it } from 'vitest'
import { isTheGames } from './pageError.ts'

it('says an error of the game, and not the browser\'s remark that a size was answered a frame late', () => {
  expect(isTheGames({ error: undefined, message: 'ResizeObserver loop completed with undelivered notifications.' })).toBe(false)
  expect(isTheGames({ error: undefined, message: 'ResizeObserver loop limit exceeded' })).toBe(false)
  expect(isTheGames({ error: new TypeError('x is undefined'), message: 'Uncaught TypeError: x is undefined' })).toBe(true)
  expect(isTheGames({ error: undefined, message: 'Script error.' })).toBe(true)
})
