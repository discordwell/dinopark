import { tile } from './ink.ts'
import { Box3, type Mesh, Vector3 } from 'three'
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

// The +Z end of each skull carries the muzzle. Test the whole breath,
// including contact with the ground and seeking back out of the warning.
for (const name of ['animal.velociraptor', 'animal.dilophosaurus', 'animal.apex'] as const)
  it(name + ' keeps a low feeding profile and holds a raised head through the warning', () => {
    const a = getAsset(name, assetSpec(name).size, 0, 'breach')
    const skull = a.root.getObjectByName('skull') as Mesh
    const jaw = skull.children[0] as Mesh
    function sample(clip: string) {
      let floor = Infinity, max = -Infinity, min = Infinity
      for (let step = 0; step <= 16; step++) {
        a.setPose(clip, a.clipLength(clip) * step / 16)
        a.root.updateMatrixWorld(true)
        const box = new Box3().setFromObject(skull, true)
        min = Math.min(min, box.max.y)
        max = Math.max(max, box.max.y)
        floor = Math.min(floor, box.min.y)
      }
      const paint = jaw.geometry.getAttribute('paint')
      const red = Array.from({ length: paint.count }, (_, i) => paint.getW(i)).includes(tile.flushed)
      return { min, max, floor, red }
    }
    const surface = () => [skull, jaw].flatMap(part =>
      ['position', 'normal', 'paint'].map(key => part.geometry.getAttribute(key).array.slice()))
    const eat = sample('eat'), folded = surface(), warn = sample('warn')
    if (process.env.LOOK_COSTS) console.log(name, eat, warn)
    expect(eat.floor).toBeGreaterThan(-0.018)
    expect(warn.min).toBeGreaterThan(1.7 * eat.max)
    expect(warn.red).toBe(true)
    expect(eat.red).toBe(false)
    expect(sample('eat')).toEqual(eat)
    expect(surface()).toEqual(folded)
    a.dispose()
  })
