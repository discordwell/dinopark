import { describe, expect, it } from 'vitest'
import { emptyDay, type DayTally, type PenDay } from '../running/state.ts'
import { ratingOf } from './ratingView.ts'

const day = (...pens: readonly (readonly [looked: number, far: number, full?: number])[]): DayTally =>
  ({ ...emptyDay(1), pens: new Map(pens.map(([looked, far, full = 0], i): [number, PenDay] => [i, { looked, gaveUp: { far, full, shut: 0 }, earnedM: 0, promised: 0, stars: 0, lack: null, tower: null }])) })

describe('the rating', () => {
  it('is nothing while nobody has come', () => {
    expect(ratingOf([])).toBeNull()
    expect(ratingOf([{ today: day(), past: [] }])).toBeNull()
  })
  it('is how many of a hundred saw what they came for, over all pens and areas', () => {
    expect(ratingOf([{ today: day([100, 0]), past: [] }])).toBe(100)
    expect(ratingOf([{ today: day([60, 10, 10], [15, 5]), past: [] }])).toBe(75)
    expect(ratingOf([{ today: day([300, 0]), past: [] }, { today: day([0, 100]), past: [] }])).toBe(75)
  })
  it('has the last month in it, and none before that: it does not jump as a new one begins', () => {
    expect(ratingOf([{ today: day(), past: [day([0, 100]), day([80, 20])] }])).toBe(80)
  })
})
