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

  it('stops at the end when the day is over', () => {
    let t = 0
    const at = runClock(50, 30, 60, (s) => void (t += s), () => false)
    expect(t).toBeCloseTo(10)
    expect(at).toBe(0)
  })
})
