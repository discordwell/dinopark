import { DEEP } from './staffway/index.ts'
import { describe, expect, it } from 'vitest'
import { GROUND_TILES } from './assets/ground.park.ts'
import { Box3, InstancedMesh, Mesh, Object3D, Vector3 } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, brochure, lookStock, shadowPass } from './index.ts'
import { nightBrowse } from './herbivores.ts'

// Edited by actors, R186 (2), 2026-12-20: the art's pose contract holds the night browse, drawn only when asked for.
nightBrowse.on = true

function cost(root: Object3D) {
  let triangles = 0,
    calls = 0
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    triangles += (o.geometry.attributes.position.count / 3) * (o instanceof InstancedMesh ? o.count : 1)
    calls++
  })
  return { triangles, calls }
}

function pose(asset: AssetInstance, clip: string, t: number) {
  asset.setPose(clip, t)
  asset.root.updateMatrixWorld()
  const values: number[] = []
  asset.root.traverse((node) => {
    values.push(...node.matrixWorld.elements, Number(node.visible))
    if (node instanceof InstancedMesh) values.push(...node.instanceMatrix.array)
  })
  return values
}

for (const look of ['builder', 'breach'] as const)
  describe(look, () => {
    const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, look)
    it('registers each file with the shared stock and the listed clips, size and pose contract', () => {
      expect(brochure.length).toBeGreaterThanOrEqual(13)
      for (const def of brochure) {
        const model = make(def.name, -7)
        expect(def.size).toEqual(assetSpec(def.name).size)
        expect(model.clips).toEqual(assetSpec(def.name).clips)
        expect(model.clipLength('unsupported')).toBe(0)
        model.root.traverse((node) => {
          // A building a far painting is mixed over has the one stock and that (frontage.ts).
          if (node instanceof Mesh) for (const m of [node.material].flat()) expect([lookStock(look).stock, lookStock(look).fades]).toContain(m)
        })
        for (const clip of model.clips) {
          const length = model.clipLength(clip)
          expect(length).toBeGreaterThan(0)
          const sample = pose(model, clip, length * 0.36)
          expect(sample.every(Number.isFinite)).toBe(true)
          pose(model, model.clips.at(-1)!, 7)
          pose(model, model.clips[0]!, 2)
          expect(pose(model, clip, length * 0.36)).toEqual(sample)
        }
        model.setPose(
          model.clips.includes('idle') ? 'idle' : model.clips.includes('closed') ? 'closed' : 'on',
          0,
        )
        const box = new Box3().setFromObject(model.root, true)
        // By night a planter's walls go on into the bank it stands level on (R374); the hoist hangs from its ridge, its lowest point over the floor it is placed on (647), and the shutters in their window, over the floor of the dome (R446). A tunnel lies as deep as it is under its square, and its ways up go down to there (R465).
        const sunk = def.name === 'staff.bore' || def.name === 'staff.stairs' ? DEEP : look === 'breach' && def.name === 'prop.flowerbed' ? 0.6 : def.name === 'barn.hoist' ? -2.35 : look === 'breach' && def.name === 'opening.shutters' ? -1.41 : 0
        box.min.y += sunk
        const size = box.getSize(new Vector3())
        size
          .toArray()
          .forEach((value, axis) => expect(value, def.name).toBeLessThanOrEqual((assetSpec(def.name).drawn ?? def.size)[axis]! + 0.005))
        // What stands has its foot at its origin; what is placed by its centre has its foot or its middle there (opening.wheel turns about its hub, gate.beacon hangs on a pier).
        const foot = Math.abs(box.min.y), middle = Math.abs(box.min.y + box.max.y) / 2
        expect(assetSpec(def.name).pivot === 'centre' ? Math.min(foot, middle) : foot, def.name).toBeLessThan(0.05)
        model.dispose()
      }
    })
    it('bounds the opaque submission and the extra vertices in the day stencil batch', () => {
      const check = (
        name: AssetName,
        triangles: number,
        calls: number,
        shadowTriangles: number,
        variant = 0,
      ) => {
        const a = make(name, variant)
        if (a.clips.includes('on')) a.setPose('on', 0)
        const draw = cost(a.root)
        expect(draw.triangles, name).toBeGreaterThan(0)
        expect(draw.triangles, name).toBeLessThanOrEqual(triangles)
        expect(draw.calls, name).toBeLessThanOrEqual(calls)
        if (look === 'builder') {
          const shadow = shadowPass([a.root])
          expect(cost(shadow.mesh).triangles, name).toBeLessThanOrEqual(shadowTriangles)
          shadow.dispose()
        }
        a.dispose()
      }
      check('building.visitor-center', 6200, 1, 240)
      check('animal.apex', 2500, 7, 1400)
      check('gate.pen', 600, 3, 600)
      check('fence.electric', 270, 2, 16)
      check('prop.lamp', 350, 2, 24)
      // At night the lawn is laid in GROUND_TILES squares a side (R218: one quad's two huge triangles drew over everything).
      check('ground.park', 2 * GROUND_TILES ** 2, 1, 0)
      check('ground.pen', 2, 1, 0)
      for (let variant = 0; variant < 32; variant++) check('ground.path', 280, 1, 0, variant)
      for (let i = 0; i < 4; i++) {
        check('person.guest', 280, 5, 32, i)
        for (const name of ['plant.areca', 'plant.sea-almond', 'plant.heliconia', 'plant.rosette'] as const)
          check(name, 500, 1, 500, i)
      }
    })
    it('keeps every pavement connection at grade and extends it to the cell edge', () => {
      for (let i = 0; i < 16; i++) {
        const path = make('ground.path', i)
        const box = new Box3().setFromObject(path.root, true)
        expect(box.max.y).toBe(0)
        expect(box.min.z).toBeCloseTo(!i || i & 1 ? -12 : -4)
        expect(box.max.x).toBeCloseTo(!i || i & 2 ? 12 : 4)
        expect(box.max.z).toBeCloseTo(!i || i & 4 ? 12 : 4)
        expect(box.min.x).toBeCloseTo(!i || i & 8 ? -12 : -4)
        path.dispose()
      }
    })
    it('changes the gate, fence and lamp with their clips', () => {
      for (const name of ['gate.pen', 'prop.lamp', 'fence.electric'] as const) {
        const a = make(name)
        expect(pose(a, a.clips[0]!, 0)).not.toEqual(pose(a, a.clips[1]!, 0))
        a.dispose()
      }
    })
    it('keeps a grounded stride and animates the head, jaw and tail in both looks', () => {
      const animal = make('animal.apex')
      for (const clip of ['walk', 'roar', 'attack', 'idle'])
        expect(pose(animal, clip, 0)).not.toEqual(pose(animal, clip, 0.46))
      for (let j = 0; j < 16; j++) {
        pose(animal, 'walk', (j * animal.clipLength('walk')) / 16)
        const box = new Box3().setFromObject(animal.root, true)
        expect(box.max.z - box.min.z).toBeGreaterThan(11)
        expect(box.max.z - box.min.z).toBeLessThan(13)
        expect(Math.abs(box.min.y)).toBeLessThan(0.06)
      }
      animal.dispose()
    })
    it('draws 100 independently posed guests in six calls and one shared day stencil pass', () => {
      const copies = Array.from({ length: 100 }, (_, i) => ({
        key: 'person.guest',
        asset: make('person.guest', i),
      }))
      const crowd = batchCopies(copies)
      copies.forEach(({ asset }, i) => pose(asset, 'walk', i / 30))
      crowd.update()
      expect(cost(crowd.root).calls).toBe(6)
      expect(cost(crowd.root).triangles).toBeLessThanOrEqual(28000)
      if (look === 'builder') {
        const pass = shadowPass([crowd.root])
        expect(cost(pass.mesh)).toEqual({ calls: 1, triangles: 3200 })
        pass.dispose()
      }
      crowd.dispose()
      copies.forEach(({ asset }) => asset.dispose())
    })
  })
