/** The fourth stranger's finding 6: the strongpoint's hint stood half under the top bar. */
import { describe, expect, it } from 'vitest'
import { tipAt } from './tipAt.ts'

const window = { w: 1280, h: 800 }
const bar = { left: 405, right: 1035, top: 10, bottom: 64 }
const tip = { w: 150, h: 40 }

describe('the tip beside the pointer', () => {
  it('stands above and right of the pointed cell where there is room', () => {
    expect(tipAt({ x: 600, y: 400 }, tip, window, bar)).toEqual({ x: 624, y: 344 })
  })

  it('never stands under the top bar: near the top it goes below the cell', () => {
    for (const y of [20, 60, 90, 110]) {
      const at = tipAt({ x: 600, y }, tip, window, bar)
      expect(at.y >= bar.bottom || at.x >= bar.right || at.x + tip.w <= bar.left).toBe(true)
      expect(at.y + tip.h).toBeLessThanOrEqual(window.h)
    }
  })

  it('stays above the cell near the top where the bar is not', () => {
    expect(tipAt({ x: 100, y: 90 }, tip, window, bar).y).toBe(34)
  })
})
