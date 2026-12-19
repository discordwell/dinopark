import { expect, it } from 'vitest'
import { InstancedMesh, Mesh, Vector3 } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, shadowPass } from './index.ts'
import { bounds } from './measure.ts'

const name = 'prop.rail.bank'
for (const look of ['builder', 'breach'] as const) {
  const make = (variant: number) => getAsset(name, assetSpec(name).size, variant, look)
  it(look + ' closes a run with a single square post at either kind of joint', () => {
    const [bay, end, turn] = [make(0), make(1), make(2)] as const
    const box = bounds(bay.root)
    expect([box.min.x, box.max.x, box.min.y]).toEqual([-1, 1, 0])
    expect(box.max.y).toBeCloseTo(1.16)
    expect(box.max.z - box.min.z).toBeCloseTo(.136)
    for (const a of [end, turn]) {
      const b = bounds(a.root)
      const size = b.getSize(new Vector3())
      expect(b.min.y).toBeCloseTo(0)
      expect(size.y).toBeCloseTo(1.2)
      expect(size.x).toEqual(size.z)
      expect(size.x).toBeGreaterThan(.2)
      expect(size.x).toBeLessThanOrEqual(.32)
      a.dispose()
    }
    bay.dispose()
  })

  it(look + ' submits a 200 m straight and both ends in two calls without extra maps', () => {
    const sources = Array.from({ length: 102 }, (_, i) => {
      const variant = Number(i >= 100)
      const asset = make(variant)
      asset.root.position.x = i < 100 ? i * 2 + 1 : i === 100 ? 0 : 200
      return { key: name + variant, asset }
    })
    const batch = batchCopies(sources)
    let triangles = 0
    expect(batch.root.children).toHaveLength(2)
    batch.root.traverse(o => {
      if (o instanceof InstancedMesh) triangles += o.geometry.getAttribute('position').count / 3 * o.count
    })
    expect(triangles).toBe(5296)
    if (look === 'builder') {
      const pass = shadowPass([batch.root])
      expect((pass.mesh as Mesh).geometry.getAttribute('position').count / 3).toBe(604)
      pass.dispose()
    }
    batch.dispose()
    for (const { asset } of sources) asset.dispose()
  })
}
