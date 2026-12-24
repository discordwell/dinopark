import { describe, expect, it } from 'vitest'
import { edgeMark, offWindow } from './edgeMark.ts'

const win = { width: 1280, height: 800 }
const none = () => false

describe("the tower's edge mark", () => {
  it('stands where the line to a spot off screen leaves the window, margin in', () => {
    expect(edgeMark(win, { x: 3000, y: 400 }, 34, none)).toEqual({ x: 1280 - 34, y: 400 })
    const up = edgeMark(win, { x: 640, y: -500 }, 34, none)
    expect(up.y).toBeCloseTo(34)
  })
  // The round's measure, seed 7: the spot was on screen under the investors' strip, and the mark stood under it too.
  it('stands clear of a panel over a spot on screen, towards the spot', () => {
    const strip = (p: { x: number; y: number }) => p.y < 70
    const at = edgeMark(win, { x: 700, y: 30 }, 34, strip)
    expect(strip(at)).toBe(false)
    expect(at.y).toBeLessThan(80)
    expect(at.y).toBeGreaterThanOrEqual(70)
  })
})

/** day-1, steps 680 to 695: the gold for her hedge lay off the window, and she looked for it a minute in another place. */
describe('the star for gold spots off the window', () => {
  const panel = (p: { x: number; y: number }): boolean => p.x > 1060 && p.y < 200
  it('points to them while none is seen: off the window, or under a panel', () => {
    for (const spots of [[{ x: 1500, y: 900 }, { x: 1512, y: 906 }], [{ x: 1100, y: 100 }]]) {
      const to = offWindow(win, spots, 26, panel)!
      expect(to).toEqual(spots[0])
      const at = edgeMark(win, to, 26, panel)
      expect(panel(at)).toBe(false)
      expect(at.x >= 26 && at.y >= 26 && at.x <= 1280 - 26 && at.y <= 800 - 26).toBe(true)
    }
  })
  it('is gone once one of them is seen, and where there are none', () => {
    expect(offWindow(win, [{ x: 1500, y: 900 }, { x: 900, y: 600 }], 26, panel)).toBeNull()
    expect(offWindow(win, [], 26, panel)).toBeNull()
    expect(offWindow(win, [null], 26, panel)).toBeNull()
  })
})
