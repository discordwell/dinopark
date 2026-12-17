import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchPack, tile } from './index.ts'

const make = (name: AssetName) => getAsset(name, assetSpec(name).size, 0, 'breach')

it('keeps a mixed compy pack in seven draws when the leading animal stops warning', () => {
  const pack = Array.from({ length: 4 }, () => make('animal.compy'))
  const batch = batchPack(pack)
  const marks = batch.root.children.filter((m): m is InstancedMesh => m instanceof InstancedMesh && !!m.instanceColor)
  expect(marks).toHaveLength(2) // jaw and throat
  for (const first of [true, false]) {
    pack.forEach((a, i) => a.setPose((i === 0) === first ? 'warn' : 'eat', 0.35))
    batch.update()
    expect(batch.root.children).toHaveLength(7)
    for (const mesh of marks) {
      const colors = mesh.instanceColor!
      expect(pack.map((_, i) => colors.getX(i))).toEqual(first ? [1, 0, 0, 0] : [0, 1, 1, 1])
    }
  }
  batch.dispose()
  pack.forEach(a => a.dispose())
})
