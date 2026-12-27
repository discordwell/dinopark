import { describe, expect, it } from 'vitest'
import { ratingOf } from './ratingView.ts'

const draw = (...all: readonly (readonly [now: number, word: number])[]) => ({ draw: new Map(all.map(([now, word], i) => [i, { now, word }])) })

describe('the rating', () => {
  it('is nothing while nobody comes', () => {
    expect(ratingOf([])).toBeNull()
    expect(ratingOf([draw([0, 1])])).toBeNull()
  })
  it('counts each pen by the guests it draws, over all areas', () => {
    expect(ratingOf([draw([100, 1])])).toBe(100)
    expect(ratingOf([draw([300, 1], [100, 0])])).toBe(75)
    expect(ratingOf([draw([300, 1]), draw([100, 0])])).toBe(75)
  })
})
