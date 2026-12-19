import { expect, it } from 'vitest'
import { Vector3, Matrix4, InstancedMesh, Mesh } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { getAsset } from '../../registry.ts'
import { bounds } from './measure.ts'

function pose(a: AssetInstance, clip: string, t: number) {
  a.setPose(clip, t)
  a.root.updateMatrixWorld(true)
  const data: number[] = []
  a.root.traverse(o => {
    data.push(...o.matrixWorld.elements)
    if (o instanceof InstancedMesh) data.push(...o.instanceMatrix.array)
    if (o instanceof Mesh) for (const key of ['position', 'paint'])
      for (const n of o.geometry.getAttribute(key).array) data.push(n)
  })
  return data
}

function same(a: number[], b: number[]) {
  let error = 0
  for (let i = 0; i < a.length; i++) error = Math.max(error, Math.abs(a[i]! - b[i]!))
  expect(error).toBeLessThan(1e-5)
}

for (const name of ['animal.velociraptor', 'animal.dilophosaurus'] as const) {
  const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
  const small = name === 'animal.velociraptor'
  it(name + ' goes broadside, catches on the ground and hands off to the same wounded leg', () => {
    const a = make()
    const head = a.root.getObjectByName('skull')!
    expect(a.clipLength('knockdown')).toBe(14 / 30)
    for (const side of [-1, 1]) {
      a.root.userData.woundSide = side
      const start = pose(a, 'knockdown', 0)
      const h = bounds(a.root).max.y
      for (let f = 0; f <= 14; f += .25) {
        a.setPose('knockdown', f / 30)
        const box = bounds(a.root)
        if (process.env.MEASURE && side === -1 && Number.isInteger(f))
          console.log(name, f, ...[box.min.y, box.max.y, box.max.x - box.min.x, head.getWorldPosition(new Vector3()).y].map(x => x.toFixed(3)))
        expect(a.root.matrix.equals(new Matrix4())).toBe(true)
        expect(Math.abs(box.min.y)).toBeLessThan(.018)
        if (f >= 4 && f <= 10) {
          expect(box.max.y).toBeLessThan(h * .65)
          expect(box.max.x - box.min.x).toBeGreaterThan(small ? 2.25 : 3.65)
        }
      }
      same(pose(a, 'knockdown', 14 / 30), pose(a, 'limp', 0))
      same(pose(a, 'knockdown', 2), pose(a, 'limp', 0))
      a.setPose('death', 0)
      same(start, pose(a, 'knockdown', 0))
    }
    a.dispose()
  })
}
