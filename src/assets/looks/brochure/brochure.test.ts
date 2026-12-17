import { describe, expect, it } from 'vitest'
import { Box3, Mesh, ShaderMaterial, Vector3 } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { Cut, instance } from './ink.ts'
import { hall } from './hall.ts'
import { guest } from './guest.ts'
import { tyrant } from './crown.ts'
import { slab } from './grounds.ts'

function pose(asset: AssetInstance, clip: string, t: number) {
  asset.setPose(clip, t)
  const matrices: number[] = []
  asset.root.updateMatrixWorld()
  asset.root.traverse((node) => matrices.push(...node.matrixWorld.elements))
  return matrices
}

for (const night of [false, true])
  describe(night ? 'Caldera at night' : 'Caldera by day', () => {
    // No canvas or WebGL needed. Include the extra stencil draw of each day mesh.
    const press = {
      night,
      stock: new ShaderMaterial(),
      shadow: night ? undefined : new ShaderMaterial({ transparent: true }),
    }
    const multiplier = night ? 1 : 2
    it('stays within the packet budgets, including the shadow pass', () => {
      const check = (a: AssetInstance, tris: number, calls: number, casts = true) => {
        let total = 0,
          draws = 0
        a.root.traverse((node) => {
          if (node instanceof Mesh) {
            total += node.geometry.attributes.position.count / 3
            draws++
          }
        })
        expect(total).toBeGreaterThan(0)
        expect(total).toBeLessThanOrEqual(tris * (casts ? multiplier : 1))
        expect(draws).toBeLessThanOrEqual(calls * (casts ? multiplier : 1))
        a.dispose()
      }
      check(hall(press), 9000, 1)
      check(tyrant(press), 3200, 10)
      for (let i = 0; i < 4; i++) check(guest(press, i), 500, 5)
      for (const grass of [false, true]) {
        const m = new Cut(press)
        slab(m, 0, 0, 6, 6, grass)
        check(instance(m.finish(false)), 2, 1, false)
      }
    })

    it('returns to the same pose after playing another clip', () => {
      const animal = tyrant(press)
      expect(animal.clips).toEqual(night ? ['idle', 'walk', 'roar'] : ['idle', 'walk'])
      for (const model of [animal, guest(press, 0)]) {
        for (const clip of model.clips) {
          const t = model.clipLength(clip) * 0.35
          expect(t).toBeGreaterThan(0)
          const sample = pose(model, clip, t)
          expect(sample.every(Number.isFinite)).toBe(true)
          if (model !== animal && clip === 'idle') expect(pose(model, clip, 0)).toEqual(sample)
          else expect(pose(model, clip, 0)).not.toEqual(sample)
          pose(model, 'walk', 5)
          expect(pose(model, clip, t)).toEqual(sample)
        }
        model.dispose()
      }
    })

    it('keeps a twelve metre animal grounded through the stride', () => {
      const animal = tyrant(press)
      for (let j = 0; j < 16; j++) {
        pose(animal, 'walk', (j * animal.clipLength('walk')) / 16)
        const box = new Box3().setFromObject(animal.root, true)
        const size = box.getSize(new Vector3())
        expect(size.z).toBeGreaterThan(11)
        expect(size.z).toBeLessThan(13)
        expect(Math.abs(box.min.y)).toBeLessThan(0.06)
      }
      animal.dispose()
    })
  })
