/** The clumps of the open ground (core/data/growth.ts): what the day draws covers the ground the night's stand on, and is no higher or lower than one can hide behind. */
import { Box3, type Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { CLUMPS, GROWTH } from '../../../core/data/growth.ts'
import { getAsset } from '../../registry.ts'

it('draws each clump by day as broad and as high as its parts are by night', () => {
  // A bough of the trunk reaches a step out of it.
  CLUMPS.forEach((parts, look) => {
    const { root } = getAsset('growth.clump', assetSpec('growth.clump').size, look, 'builder')
    const { min, max } = new Box3().setFromObject(root, true), reach = (of: (p: (typeof parts)[number]) => number): number => Math.max(...parts.map(of))
    expect(((root as Mesh).geometry.getAttribute('position').count)).toBeGreaterThan(60)
    const far = reach((p) => Math.hypot(p.x, p.z) + p.radius + (p.half ?? 0)), high = reach((p) => p.top)
    expect(Math.max(-min.x, max.x, -min.z, max.z)).toBeLessThanOrEqual(far + 1.6)
    expect(Math.max(-min.x, max.x, -min.z, max.z)).toBeGreaterThan(far * 0.6)
    expect(max.y).toBeGreaterThan(high * 0.8)
    expect(max.y).toBeLessThan(high * 1.35)
    expect(far).toBeLessThanOrEqual(GROWTH.reach + 1.2)
  })
})
