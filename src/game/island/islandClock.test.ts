/**
 * The page clock in stretches (a bug seen in round two's frames: the council's letter met at a month's end never showed
 * its moment, because the frame's whole step, the month's last second and all, was counted against it at once).
 */
import { describe, expect, it } from 'vitest'
import { runClock } from './islandClock.ts'

describe("the island's page clock", () => {
  it('counts what a month end puts up only from that end', () => {
    let moment: number | null = null
    const passed = (s: number) => void (moment !== null && (moment -= s))
    const at = runClock(59, 2, 60, passed, () => {
      moment = 3
      return true
    })
    expect(at).toBeCloseTo(1)
    expect(moment).toBeCloseTo(2)
  })

  it('runs over two month ends in one long step, each end in its turn', () => {
    const ends: number[] = []
    let t = 0
    runClock(30, 100, 60, (s) => void (t += s), () => {
      ends.push(t)
      return true
    })
    expect(ends.map((e) => Math.round(e))).toEqual([30, 90])
    expect(t).toBeCloseTo(100)
  })

  it("stands at the end when the day is over, the page's time running on", () => {
    let t = 0
    let ends = 0
    const over = () => {
      ends++
      return false
    }
    const at = runClock(50, 30, 60, (s) => void (t += s), over)
    expect(at).toBe(60)
    expect(t).toBeCloseTo(30)
    // The stranger at the move (113): the bar looped on "Month 21" at the cut; it stays full, frame after frame.
    let again = at
    for (let i = 0; i < 5; i++) again = runClock(again, 20, 60, (s) => void (t += s), over)
    expect(again).toBe(60)
    expect(t).toBeCloseTo(130)
  })
})
