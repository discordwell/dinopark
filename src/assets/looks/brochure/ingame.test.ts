import { Box3, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { vergeTiles } from './terrain.ts'

it('keeps the full-grown canopies inside the catalogue at unit scale', () => {
  for (const name of ['plant.sea-almond', 'plant.areca', 'plant.heliconia'] as const) {
    const spec = assetSpec(name)
    for (const look of ['builder', 'breach'] as const) for (const v of [0, 1, 2]) {
      const a = getAsset(name, spec.size, v, look)
      const box = new Box3().setFromObject(a.root, true)
      if (process.env.LOOK_COSTS) console.log(name, v, box.getSize(new Vector3()).toArray(), box.max.x)
      expect(box.min.y).toBeCloseTo(0, 1)
      expect(box.max.y).toBeLessThanOrEqual(spec.size[1])
      expect(Math.max(-box.min.x, box.max.x)).toBeLessThanOrEqual(spec.size[0] / 2)
      expect(Math.max(-box.min.z, box.max.z)).toBeLessThanOrEqual(spec.size[2] / 2)
      a.dispose()
    }
  }
})

it('lays a continuous outer ring with two half aprons under the arrival lane', () => {
  const ring = vergeTiles(30, 20, 10)
  expect(new Set(ring.map(({ i, j }) => [i, j].join())).size).toBe(104)
  expect(ring.filter(t => t.variant === 1)).toHaveLength(4)
  expect(ring.filter(t => t.variant > 1).map(t => [t.i, t.j])).toEqual([[10, 20], [11, 20]])
  for (const t of ring) expect(t.i < 0 || t.i >= 30 || t.j < 0 || t.j >= 20).toBe(true)
})
