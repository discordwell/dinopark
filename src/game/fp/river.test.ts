import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { riverForms } from './fpScreen.ts'

const tile = (key: string, asset: string, x: number, variant: number): EntityView =>
  ({ key, asset, at: { x, y: 0, z: 12 }, facing: 0, clip: null, clipTime: 0, scale: 1, length: 24, tint: 'none', variant }) as EntityView

describe('art/land at night', () => {
  it('the river takes its bank forms and keeps its joined sides; the rest is as it was', () => {
    const before = [tile('w0', 'ground.water', 12, 2 | 8), tile('w1', 'ground.water', 36, 8), tile('w2', 'ground.water', 60, 2), tile('f', 'ground.forest', 84, 3)]
    const after = riverForms(before)
    for (const [i, e] of after.slice(0, 3).entries()) expect((e.variant ?? 0) & 15).toBe(before[i]!.variant)
    // The forms differ along the river, so it is not one shape repeated.
    expect(new Set(after.slice(0, 3).map((e) => (e.variant ?? 0) >> 4)).size).toBeGreaterThan(1)
    expect(after[3]).toBe(before[3])
  })
})
