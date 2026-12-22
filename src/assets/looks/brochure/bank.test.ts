import { expect, it } from 'vitest'
import { InstancedMesh, Mesh, Vector3 } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { PLAYER } from '../../../core/data/breach.ts'
import { BANK_RAIL, NIGHT_PRINT } from '../../../core/data/look.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, shadowPass } from './index.ts'
import { bounds } from './measure.ts'

const name = 'prop.rail.bank'

// R213 as amended (the coordinating session's, 2026-12-22; the cold check's frame 893): pressed against the water, the rail that
// says why you stopped was below the frame, and only a splash told it. Where the walk stops (PLAYER.radius off the water)
// its top plank is within the frame, looking level.
it('has its top plank in the frame of a walker stopped at the water', () => {
  const bay = getAsset(name, assetSpec(name).size, 0, 'breach')
  const off = PLAYER.radius - BANK_RAIL.out
  const down = Math.atan2(PLAYER.eyeHeight - bounds(bay.root).max.y, off)
  expect((down * 180) / Math.PI).toBeLessThan(NIGHT_PRINT.fovDegrees / 2 - 4)
  bay.dispose()
})
for (const look of ['builder', 'breach'] as const) {
  const make = (variant: number) => getAsset(name, assetSpec(name).size, variant, look)
  // By night it stands as tall as the park's edge (R213 as amended, 2026-12-22).
  const up = look === 'breach' ? .27 : 0
  it(look + ' closes a run with a single square post at either kind of joint', () => {
    const [bay, end, turn] = [make(0), make(1), make(2)] as const
    const box = bounds(bay.root)
    expect([box.min.x, box.max.x, box.min.y]).toEqual([-1, 1, 0])
    expect(box.max.y).toBeCloseTo(1.16 + up)
    expect(box.max.z - box.min.z).toBeCloseTo(.136)
    for (const a of [end, turn]) {
      const b = bounds(a.root)
      const size = b.getSize(new Vector3())
      expect(b.min.y).toBeCloseTo(0)
      expect(size.y).toBeCloseTo(1.2 + up)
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
