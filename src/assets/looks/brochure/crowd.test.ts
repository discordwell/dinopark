import { Box3, InstancedMesh, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, guestOutfits, guestScale } from './index.ts'

for (const look of ['builder', 'breach'] as const) {
  it('preserves every ' + look + ' shirt colour through six shared draws', () => {
    const key = 'person.guest', { size } = assetSpec(key)
    const copies = Array.from({ length: guestOutfits }, (_, v) => {
      const asset = getAsset(key, size, v, look)
      asset.setPose('idle', 0)
      const box = new Box3().setFromObject(asset.root, true)
      box.getSize(new Vector3()).toArray().forEach((n, i) => expect(n).toBeLessThanOrEqual(size[i]!))
      let triangles = 0
      asset.root.traverse(o => {
        if (o instanceof Mesh) triangles += o.geometry.getAttribute('position').count / 3
      })
      expect(triangles).toBeLessThanOrEqual(268)
      return { key, asset }
    })
    const group = batchCopies(copies)
    expect(group.root.children).toHaveLength(6)
    const inks = new Set<string>()
    for (const o of group.root.children) {
      if (!(o instanceof InstancedMesh) || !o.name.startsWith('shirt')) continue
      const batch = o.instanceColor!
      for (let i = 0; i < batch.count; i++) {
        const paint = (copies[Number(o.name.at(-1)) + 4 * i]!.asset.root.getObjectByName(o.name) as Mesh).geometry.getAttribute('paint')
        const rgb = new Vector3().fromBufferAttribute(batch, i)
        expect(rgb).toEqual(new Vector3().fromBufferAttribute(paint, 0))
        inks.add(rgb.toArray().join(','))
      }
    }
    if (look === 'builder') expect(inks.size).toBe(guestOutfits)
    group.dispose()
    copies.forEach(c => c.asset.dispose())
  })
}

it('holds the old scale through 135 m, keeping a hat inside one walk lane at the widest zoom', () => {
  expect([12, 27, 60, 90, 135].map(guestScale)).toEqual([1, 1, 2, 3, 3.2])
  expect(guestScale(200)).toBeGreaterThan(3.2)
  expect(guestScale(273) * .68).toBeLessThan(4)
})
