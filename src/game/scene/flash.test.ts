// Look round eighteen, step 2 (the feel lane, docs/proof/feel/tracer/hit-20m-on-body.jpg: "a raptor hit at 18 m in the
// dark is almost invisible; only a pale splash at the sight shows"): the shot lights the scene ahead for its instant.
import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { nightDefaults } from '../../assets/looks/brochure/index.ts'
import { MUZZLE_FLASH, NIGHT_LIGHTS } from '../../core/data/look.ts'
import { createMuzzleFlash } from './brief.ts'
import { flashLight } from './night.ts'

const rifle = (clip: string, clipTime: number) => [{ key: 'held:rifle', asset: 'fp.rifle', clip, clipTime } as unknown as EntityView]

describe('the muzzle\'s flash', () => {
  it('lights the scene out past the far plane at the shot, the fog held back, and gives the night back after', () => {
    const at = flashLight(1)
    expect(at.eye.by).toBeGreaterThanOrEqual(34)
    expect(at.fog.near).toBeGreaterThan(nightDefaults.fog.near)
    expect(at.eye.power).toBeGreaterThan(nightDefaults.eye.power)
    expect(flashLight(0)).toEqual({ eye: { power: nightDefaults.eye.power, spread: nightDefaults.eye.spread, by: nightDefaults.eye.by }, fog: { near: nightDefaults.fog.near } })
  })
  it('is full at the shot and gone by its seconds, and the first frame after a shot shows it however late it comes', () => {
    const flash = createMuzzleFlash()
    expect(flash(rifle('aim', 0))).toBe(0)
    expect(flash(rifle('fire', 0))).toBe(1)
    expect(flash(rifle('fire', NIGHT_LIGHTS.muzzle.seconds / 2))).toBeCloseTo(0.5)
    expect(flash(rifle('fire', NIGHT_LIGHTS.muzzle.seconds))).toBe(0)
    // A machine drawing 8 frames a second: the first frame after the next shot lands 0.1 s in.
    const slow = createMuzzleFlash()
    expect(slow(rifle('aim', 0))).toBe(0)
    expect(slow(rifle('fire', 0.1))).toBe(MUZZLE_FLASH.firstShare)
    expect(slow(rifle('fire', 0.2))).toBe(0)
    // A second shot before the clip ended starts it again.
    expect(slow(rifle('fire', 0.11))).toBe(MUZZLE_FLASH.firstShare)
  })
})
