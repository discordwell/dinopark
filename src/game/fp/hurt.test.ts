/**
 * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): hurt rims the frame in
 * blood, unlike the haze of an animal that has seen you (soft, bright, one side, pulsing) and R139's strike mark (hard
 * slashes on one side, blinking): all four edges, still, the middle of the frame clear.
 */
import { describe, expect, it } from 'vitest'
import { HURT_EDGE, NIGHT_PRINT } from '../../core/data/look.ts'
import { hurtSvg, rimDepth } from './hurt.ts'

const [W, H] = [320, NIGHT_PRINT.rows]

describe('hurt, the frame rimmed in blood', () => {
  it('stands on all four edges all along them, deepest in the corners, and leaves the middle of the frame clear', () => {
    for (const [edge, length] of [['top', W], ['right', H], ['bottom', W], ['left', H]] as const) {
      const depths = Array.from({ length }, (_, p) => rimDepth(edge, p, length))
      expect(Math.min(...depths), edge).toBeGreaterThanOrEqual(HURT_EDGE.base - HURT_EDGE.ripple)
      expect(rimDepth(edge, 0, length)).toBeGreaterThan(rimDepth(edge, length / 2, length))
      // Never into the middle three fifths of the frame.
      expect(Math.max(...depths), edge).toBeLessThan(0.2 * Math.min(W, H))
    }
    const svg = hurtSvg(W, H, 5)
    expect(svg.match(/<polygon /g)).toHaveLength(4 * HURT_EDGE.layers.length)
    expect(svg).not.toMatch(/gradient|animate/i)
  })

  it('is wet at the hit and still once dry: the same picture at 3 s and 30 s', () => {
    expect(hurtSvg(W, H, 0)).toContain(HURT_EDGE.wet)
    expect(hurtSvg(W, H, HURT_EDGE.wetSeconds)).not.toContain(HURT_EDGE.wet)
    expect(hurtSvg(W, H, 3)).toEqual(hurtSvg(W, H, 30))
  })
})
