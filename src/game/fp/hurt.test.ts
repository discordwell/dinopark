/**
 * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): hurt rims the frame in
 * blood, unlike the haze of an animal that has seen you (soft, bright, one side, pulsing) and R139's strike mark (hard
 * slashes on one side, blinking): all four edges, still, the middle of the frame clear.
 */
import { describe, expect, it } from 'vitest'
import { Object3D } from 'three'
import { flinchHeld, flinchSeconds, hurtVariant } from '../../assets/looks/brochure/index.ts'
import { HURT_EDGE, HURT_HELD, NIGHT_PRINT } from '../../core/data/look.ts'
import { hurtSvg, rimDepth } from './hurt.ts'

const [W, H] = [320, NIGHT_PRINT.rows]

describe('hurt, the frame rimmed in blood', () => {
  it('stands on all four edges all along them, deepest in the corners, and leaves the middle of the frame clear', () => {
    for (const [edge, length] of [['top', W], ['right', H], ['bottom', W], ['left', H]] as const) {
      const depths = Array.from({ length }, (_, p) => rimDepth(edge, p, length))
      expect(Math.min(...depths), edge).toBeGreaterThanOrEqual(HURT_EDGE.base - HURT_EDGE.ripple)
      expect(rimDepth(edge, 0, length)).toBeGreaterThan(rimDepth(edge, length / 2, length))
      // Never into the middle half of the frame.
      expect(Math.max(...depths), edge).toBeLessThan(0.25 * Math.min(W, H))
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

// Astra's art/stun ("Look"): the hurt hands and rifle are the kit's hurtVariant, and its flinch runs flinchSeconds on the
// group under the eye, which is identity again from then on (fpScreen.ts samples it there every frame after).
describe('the hurt hands and the flinch', () => {
  it('are the kit\'s: its variant, its length, and the group under the eye whole after it', () => {
    expect(HURT_HELD.variant).toBe(hurtVariant)
    expect(HURT_HELD.flinchSeconds).toBe(flinchSeconds)
    const mount = new Object3D()
    flinchHeld(mount, 0.1)
    expect(mount.position.length()).toBeGreaterThan(0.01)
    flinchHeld(mount, HURT_HELD.flinchSeconds)
    expect(mount.position.length()).toBeCloseTo(0, 6)
    expect(Math.abs(mount.rotation.x) + Math.abs(mount.rotation.y) + Math.abs(mount.rotation.z)).toBeCloseTo(0, 6)
  })
})
