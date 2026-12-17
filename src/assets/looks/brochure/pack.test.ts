import { describe, expect, it } from 'vitest'
import { Box3, InstancedMesh, Mesh, Object3D, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { shadowPass, lookStock } from './index.ts'
import { compyPack } from './pack-stock.ts'

function cost(root: Object3D) {
  let triangles = 0,
    draws = 0
  root.traverseVisible((o) => {
    if (o instanceof Mesh) {
      draws++
      triangles +=
        (o.geometry.getAttribute('position').count * (o instanceof InstancedMesh ? o.count : 1)) / 3
    }
  })
  return { triangles, draws }
}

const budgets = [
  ['animal.velociraptor', 2350, 7, 1100],
  ['animal.dilophosaurus', 2350, 7, 1100],
  ['animal.compy', 400, 7, 270],
  ['person.detail', 1360, 8, 80],
  ['person.keeper', 1200, 7, 70],
] as const
for (const look of ['builder', 'breach'] as const)
  describe(look + ' pack', () => {
    const make = (name: AssetName, i = 0) => getAsset(name, assetSpec(name).size, i, look)
    for (const [name, max, draws, stencil] of budgets)
      it(name + ' fits the contract and opaque and stencil budgets', () => {
        for (let i = 0; i < (name === 'person.detail' ? 6 : 1); i++) {
          const a = make(name, i)
          const bounds = new Box3().setFromObject(a.root, true)
          const size = bounds.getSize(new Vector3()).toArray()
          const opaque = cost(a.root)
          const shadow = look === 'builder' ? shadowPass([a.root]) : undefined
          expect(opaque.draws).toBe(draws)
          expect(opaque.triangles).toBeLessThanOrEqual(max)
          if (shadow) {
            expect(cost(shadow.mesh).triangles).toBeLessThanOrEqual(stencil)
            shadow.dispose()
          }
          size.forEach((v, j) => expect(v).toBeLessThanOrEqual(assetSpec(name).size[j]! + 0.005))
          a.root.traverse((o) => {
            if (o instanceof Mesh) expect(o.material).toBe(lookStock(look).stock)
          })
          a.dispose()
        }
      })
    it('draws twenty compys with independent leg poses in seven calls', () => {
      const pack = Array.from({ length: 20 }, () => make('animal.compy'))
      const batch = compyPack(pack)
      pack.forEach((animal, i) => {
        animal.setPose(i % 2 ? 'walk' : 'eat', i * 0.113)
        animal.root.position.set(i - 10, 0, 1)
        animal.root.rotation.y = i * 0.27
      })
      batch.update()
      expect(cost(batch.root)).toEqual({ draws: 7, triangles: 20 * cost(pack[0]!.root).triangles })
      expect(batch.root.children.map((m) => (m as InstancedMesh).count)).toEqual([20, 20, 20, 20, 40, 40, 40])
      const whole = new Box3()
      for (const animal of pack) whole.expandByObject(animal.root)
      const actual = new Box3().setFromObject(batch.root)
      expect(actual.max.distanceTo(whole.max)).toBeLessThan(0.05)
      expect(actual.min.distanceTo(whole.min)).toBeLessThan(0.05)
      batch.dispose()
      for (const a of pack) a.dispose()
    })
  })
