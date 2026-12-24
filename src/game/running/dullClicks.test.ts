import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { stop } from '../front/stopped.ts'
import { dullClicks } from './dullClicks.ts'

beforeEach(() => vi.stubGlobal('window', new EventTarget()))
afterEach(() => vi.unstubAllGlobals())

/** Whether a click reaches what stands behind the dulling. */
function reaches(): boolean {
  let heard = false
  const hear = (): void => { heard = true }
  window.addEventListener('click', hear)
  window.dispatchEvent(new Event('click'))
  window.removeEventListener('click', hear)
  return heard
}

test('a click goes nowhere while the alarm comes up, and somewhere before and after', () => {
  let alarm = false
  const end = dullClicks(() => alarm, () => {})
  expect(reaches()).toBe(true)
  alarm = true
  expect(reaches()).toBe(false)
  end()
  expect(reaches()).toBe(true)
})

// Candidates 118 and 119 (2026-12-24): a zoo or an island left while an animal was out could not be gone on with, for its alarm was up under the title and "Go on" was eaten.
test('a game left in the middle of an escape can be gone on with from the title', () => {
  const end = dullClicks(() => true, () => {}), gone = stop(true)
  expect(reaches()).toBe(true)
  gone()
  expect(reaches()).toBe(false)
  end()
})
