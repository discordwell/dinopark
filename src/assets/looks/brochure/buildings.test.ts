import { Box3, Mesh, Object3D, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { lookStock, shadowPass, worldLights } from './index.ts'
import { STRONGPOINT_DECK_HEIGHT } from './assets/building.strongpoint.ts'

const budget = [
  ['building.lab', 4400, 4200, 1, 192],
  ['building.bunker', 2800, 2200, 1, 72],
  ['station.security', 1400, 1200, 1, 24],
  ['platform.viewing', 3300, 3000, 1, 144],
  ['platform.deck', 2600, 2100, 1, 144],
  ['building.strongpoint', 3300, 2900, 1, 60],
  ['vehicle.helicopter', 1700, 1500, 3, 88],
] as const

function meshes(root: Object3D) {
  const items: Mesh[] = []
  root.updateMatrixWorld(true)
  root.traverseVisible((node) => {
    if (node instanceof Mesh) items.push(node)
  })
  return items
}

for (const look of ['builder', 'breach'] as const)
  describe('buildings in ' + look, () => {
    const make = (name: AssetName) => getAsset(name, assetSpec(name).size, 0, look)
    for (const [name, day, night, draws, stencil] of budget) {
      it(name + ' uses shared stock and stays in budget in every state', () => {
        const asset = make(name)
        const spec = assetSpec(name)
        expect(asset.clips).toEqual(spec.clips)
        for (const clip of asset.clips.length ? asset.clips : ['']) {
          asset.setPose(clip, 0)
          const parts = meshes(asset.root)
          expect(parts).toHaveLength(look === 'breach' && clip === 'heliFar' ? 1 : draws)
          let triangles = 0
          for (const { geometry, material } of parts) {
            for (const m of [material].flat()) expect([lookStock(look).stock, lookStock(look).fades]).toContain(m)
            triangles += geometry.getAttribute('position').count / 3
          }
          expect(triangles).toBeGreaterThan(0)
          // By night the wrecked control room's doorway is barred with 444 more (275; doors.test.ts).
          expect(triangles).toBeLessThanOrEqual(look === 'builder' ? day : night + (clip === 'breached' && name === 'building.bunker' ? 444 : 0))
          if (look === 'builder') {
            const pass = shadowPass([asset.root])
            expect(pass.mesh.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(stencil)
            pass.dispose()
          }
          const box = new Box3().setFromObject(asset.root, true)
          expect(box.min.y).toBeCloseTo(0)
          expect(box.max.y).toBeLessThanOrEqual(spec.size[1] + 0.001)
          for (const axis of ['x', 'z'] as const)
            expect(Math.max(-box.min[axis], box.max[axis])).toBeLessThanOrEqual(
              spec.size[axis === 'x' ? 0 : 2] / 2 + 0.001,
            )
        }
        asset.dispose()
      })
    }

    it('opens the rear roof and the vault entrance at the first frame and seals them again', () => {
      for (const [name, from, direction, limit] of [
        ['building.bunker', new Vector3(0, 8, -3), new Vector3(0, -1, 0), 6],
        ['building.strongpoint', new Vector3(0, 1.64, 12), new Vector3(0, 0, -1), 6],
      ] as const) {
        const a = make(name)
        const ray = new Raycaster(from, direction, 0, limit)
        for (const state of [0, 1, 0]) {
          a.setPose(a.clips[state]!, 0)
          expect(ray.intersectObjects(meshes(a.root), false).length > 0, name).toBe(state === 0)
        }
        a.dispose()
      }
    })

    it('places the lookout lights on a rotated cell and moves the single red tail light with its rotorcraft', () => {
      if (look !== 'breach') return
      const lookout = make('platform.viewing')
      lookout.root.position.set(12, 0, 36)
      lookout.root.rotation.y = Math.PI / 2
      const front = worldLights(lookout.root)[0]!
      expect(front[0]).toBeCloseTo(9.6)
      expect(front[2]).toBeCloseTo(36)
      expect(front[3]).toBeLessThan(0)
      lookout.dispose()

      const heli = make('vehicle.helicopter')
      heli.root.position.y = STRONGPOINT_DECK_HEIGHT
      const light = (t: number) => {
        heli.setPose('takeoff', t)
        const lamps = worldLights(heli.root)
        expect(lamps).toHaveLength(1)
        expect(lamps[0]![3]).toBeLessThan(0)
        return lamps[0]!
      }
      const before = light(0)
      expect(light(4)[1]).toBeGreaterThan(before[1] + 4)
      expect(light(0)).toEqual(before)
      heli.dispose()
    })

    it('keeps the landing site clear and lifts both skids off the disc', () => {
      const strongpoint = make('building.strongpoint'),
        heli = make('vehicle.helicopter')
      const h = STRONGPOINT_DECK_HEIGHT
      expect(h).toBe(8.01)
      strongpoint.setPose('open', 0)
      const roof = meshes(strongpoint.root)
      const down = new Raycaster(new Vector3(0, 18, 0), new Vector3(0, -1, 0))
      expect(down.intersectObjects(roof, false)[0]!.point.y).toBeCloseTo(h, 4)
      // The maximum main blade radius is 5.83 m. Check a little beyond its tip.
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24
        down.ray.origin.set(5.9 * Math.sin(a), 18, 0.64 + 5.9 * Math.cos(a))
        expect(down.intersectObjects(roof, false)[0]!.point.y).toBeLessThan(h + 0.01)
      }
      heli.root.position.y = h
      const height = () => new Box3().setFromObject(heli.root, true).min.y
      heli.setPose('takeoff', 0)
      expect(height()).toBeCloseTo(h, 4)
      const initial = meshes(heli.root).map((node) => node.matrixWorld.clone())
      heli.setPose('takeoff', 0.3)
      const spinning = meshes(heli.root).filter((node, i) => !node.matrixWorld.equals(initial[i]!))
      expect(spinning).toHaveLength(2)
      heli.setPose('takeoff', heli.clipLength('takeoff'))
      expect(height()).toBeGreaterThan(h + 4)
      heli.setPose('idle', 0)
      expect(height()).toBeCloseTo(h, 4)
      heli.dispose()
      strongpoint.dispose()
    })
  })
