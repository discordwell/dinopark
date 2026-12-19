import { describe, expect, it } from 'vitest'
import { edgeMark } from './edgeMark.ts'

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
