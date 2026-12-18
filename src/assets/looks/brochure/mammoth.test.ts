import { Box3, InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { shadowPass } from './index.ts'

const make = (asset: AssetName, variant: number, night = false) =>
  getAsset(asset, assetSpec(asset).size, variant, night ? 'breach' : 'builder')

function cost(root: Object3D) {
  let faces = 0, calls = 0
  root.traverseVisible(o => {
    if (!(o instanceof Mesh)) return
    faces += o.geometry.getAttribute('position').count / 3 * (o instanceof InstancedMesh ? o.count : 1)
    calls++
  })
  const shadow = shadowPass([root])
  const stencil = shadow.mesh.geometry.getAttribute('position').count / 3
  shadow.dispose()
  return { faces, calls, stencil }
}

for (const variant of [0, 1, 81, 82]) {
  it('keeps the feet down and the trunk clear through all three cycles, variant ' + variant, () => {
    const animal = make('animal.mammoth', variant)
    const { root } = animal
    const far = variant >= 81
    const draw = cost(root)
    const size = new Box3().setFromObject(root, true).getSize(new Vector3())
    if (process.env.LOOK_COSTS) console.log(variant, draw, size)
    expect(draw.calls).toBe(far ? 1 : 7)
    expect(draw.faces).toBeLessThanOrEqual(far ? 900 : 2500)
    expect(draw.stencil).toBeLessThanOrEqual(far ? 128 : 1400)
    expect(size.y).toBeCloseTo(variant === 1 || variant === 82 ? 2.06 : 3.52, 1)
    for (const clip of animal.clips) {
      const sample = (t: number) => {
        animal.setPose(clip, t * animal.clipLength(clip))
        const bounds = new Box3().setFromObject(root, true)
        expect(bounds.min.y, clip + ' at ' + t).toBeCloseTo(0, 3)
        return bounds.max.toArray()
      }
      const first = sample(0)
      const poses = new Set<string>()
      for (let i = 1; i < 48; i++) poses.add(sample(i / 48).map(x => x.toFixed(4)).join(','))
      expect(poses.size).toBeGreaterThan(12)
      sample(1).forEach((v, i) => expect(v).toBeCloseTo(first[i]!, 4))
      expect(sample(0)).toEqual(first)
    }
    const blank = make('animal.mammoth', variant, true)
    expect(cost(blank.root)).toEqual({ faces: 0, calls: 0, stencil: 0 })
    animal.dispose()
    blank.dispose()
  })
}

it('holds the planted rear foot fixed during contact', () => {
  const animal = make('animal.mammoth', 0)
  const feet = animal.root.getObjectByName('feet') as InstancedMesh
  function foot(cycle: number) {
    animal.root.position.z = cycle * 1.12 / 0.66
    animal.setPose('walk', animal.clipLength('walk') * cycle)
    animal.root.updateMatrixWorld(true)
    const m = new Matrix4()
    feet.getMatrixAt(0, m)
    return new Vector3().setFromMatrixPosition(m.premultiply(feet.matrixWorld))
  }
  expect(foot(0.05).distanceTo(foot(0.59))).toBeLessThan(1e-5)
  animal.dispose()
})
