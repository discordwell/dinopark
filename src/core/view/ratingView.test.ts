import { describe, expect, it } from 'vitest'
import { emptyDay, type DayTally, type PenDay } from '../running/state.ts'
import { playRunning } from '../running/play.ts'
import { lineById } from '../frontback/line.ts'
import { penById } from '../frontback/park.ts'
import { coasterById } from '../frontback/coasterRead.ts'
import { ratingLost, ratingOf, ratingZoo } from './ratingView.ts'

const day = (...pens: readonly (readonly [looked: number, far: number, full?: number])[]): DayTally =>
  ({ ...emptyDay(1), pens: new Map(pens.map(([looked, far, full = 0], i): [number, PenDay] => [i, { looked, gaveUp: { far, full, shut: 0 }, earnedM: 0, promised: 0, stars: 0, lack: null, tower: null }])) })

describe('the rating', () => {
  it('is nothing while nobody has come', () => {
    expect(ratingOf([])).toBeNull()
    expect(ratingOf([{ today: day(), past: [] }])).toBeNull()
    // After an escape the first who came stood before the closed pen, and the page said 0 % (2027-01-01).
    expect(ratingOf([{ today: day([0, 3]), past: [] }])).toBeNull()
    expect(ratingOf([{ today: day([18, 6]), past: [] }])).toBe(75)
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

// It fell from 100 to 94 in each of four games, all four players asked why, and nothing said so (2027-01-01).
describe('what takes points from the rating', () => {
  const lost = (...days: readonly DayTally[]) => ratingLost(days.map((today) => ({ today, past: [] })), (_, id) => ({ name: 'abcdef'[id]!, to: String(id) }))
  it('is nothing at a hundred, and else each reason with its points, the largest first, which make up what is missing', () => {
    expect(lost(day([100, 0]))).toEqual([])
    expect(lost(day([80, 3, 17]))).toEqual([{ why: 'full', says: 'Too crowded: a', points: 17, to: ['0'] }, { why: 'far', says: 'Too far to walk: a', points: 3, to: ['0'] }])
    // 2027-01-02: a coaster and two gondolas were "3 pens", and one sought the crowded pen for them from picture 17 to 51.
    const some = (who: readonly (readonly [name: string, ride: boolean])[]) => ratingLost([{ today: day(...who.map((_, i): readonly [number, number, number] => [40, 0, 9 - i])), past: [] }], (_, id) => ({ name: who[id]![0], ride: who[id]![1] }))[0]!.says
    expect([some([['The Big One', true]]), some([['The Big One', true], ['The High Line', true]]), some([['Ruby', false], ['The Big One', true], ['The High Line', true]])]).toEqual(['Too crowded: The Big One', 'Too crowded: 2 rides', 'Too crowded: Ruby, 2 rides'])
    // Of several pens the worst is gone to first.
    expect(lost(day([40, 0, 1], [40, 0, 9], [10, 0]))).toEqual([{ why: 'full', says: 'Too crowded: 2 pens', points: 10, to: ['1', '0'] }])
    for (let n = 1; n < 40; n++) {
      const d = day([300, n, (n * 7) % 31], [200, (n * 3) % 5, n * 2]), rows = lost(d)
      expect(rows.reduce((m, r) => m + r.points, 0)).toBe(100 - ratingOf([{ today: d, past: [] }])!)
      expect(rows.map((r) => r.points)).toEqual(rows.map((r) => r.points).sort((a, b) => b - a))
    }
  })

  it('names what is there in a zoo that is played, and leads only to what can be helped', () => {
    let rows = 0
    for (const seed of [2, 3]) playRunning(seed, 'follower', { days: 12, lines: 'good', coasters: 'good', answers: 'closed', onTick(run) {
      if (run.tick % 540 !== 7) return
      const all = ratingZoo(run), rating = ratingOf([run])
      expect(all.reduce((m, r) => m + r.points, 0)).toBe(rating === null ? 0 : 100 - rating)
      for (const r of all) {
        rows++
        expect(r.says).not.toMatch(/now gone|undefined/)
        for (const id of (r.to ?? []).map(Number)) expect(penById(run.park, id) ?? lineById(run.park, id) ?? coasterById(run.park, id)).toBeDefined()
      }
    } })
    expect(rows).toBeGreaterThan(5)
  }, 60_000)
})
