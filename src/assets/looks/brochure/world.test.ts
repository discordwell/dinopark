import { Box3, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { lookStock, shadowPass } from './index.ts'

// Opaque triangles, draws, stencil. Include every mask and both shell states.
const budget = [
  ['ground.water', 280, 1, 0],
  ['ground.ridge', 250, 1, 28],
  ['ground.forest', 280, 1, 0],
  ['ground.service-road', 104, 1, 0],
  ['prop.bench', 480, 1, 16],
  ['prop.crate', 400, 1, 12],
  ['prop.jeep', 2100, 1, 24],
  ['prop.carcass', 650, 1, 12],
  ['prop.debris', 580, 1, 24],
  ['prop.radio', 300, 1, 12],
  ['prop.flare', 220, 2, 0],
  ['station.ammo', 1100, 1, 12],
  ['tunnel.keeper', 1100, 1, 12],
] as const

for (const look of ['builder', 'breach'] as const)
  describe('world in ' + look, () => {
    const make = (name: AssetName, v = 0) => getAsset(name, assetSpec(name).size, v, look)
    for (const [name, limit, draws, stencil] of budget)
      it(name + ' fits its cell and shares the press', () => {
        const spec = assetSpec(name)
        const counts: number[] = []
        for (let i = 0; i < (name === 'ground.water' || name === 'ground.ridge' ? 16 : 1); i++) {
          const asset = make(name, i)
          expect(asset.clips).toEqual(spec.clips)
          for (const clip of asset.clips.length ? asset.clips : ['']) {
            asset.setPose(clip, 1.14)
            let count = 0,
              calls = 0
            asset.root.traverseVisible((node) => {
              if (!(node instanceof Mesh)) return
              calls++
              expect(node.material).toBe(lookStock(look).stock)
              count += node.geometry.getAttribute('position').count / 3
            })
            counts.push(count)
            expect(calls).toBe(draws)
            expect(count).toBeGreaterThan(0)
            expect(count).toBeLessThanOrEqual(limit)
            if (look === 'builder') {
              const pass = shadowPass([asset.root])
              expect(pass.mesh.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(stencil)
              pass.dispose()
            }
            const box = new Box3().setFromObject(asset.root, true)
            expect(box.min.y).toBeCloseTo(0)
            expect(box.max.y).toBeLessThanOrEqual((spec.drawn ?? spec.size)[1] + 0.001)
            expect(Math.max(-box.min.x, box.max.x)).toBeLessThanOrEqual((spec.drawn ?? spec.size)[0] / 2 + 0.001)
            expect(Math.max(-box.min.z, box.max.z)).toBeLessThanOrEqual((spec.drawn ?? spec.size)[2] / 2 + 0.001)
          }
          asset.dispose()
        }
        if (process.env.WORLD_COUNTS) console.log(name, look, counts.join('/'), draws)
      })

    it('switches the parked vehicle and the shutter at time zero, and gutters the ember', () => {
      for (const name of ['prop.jeep', 'station.ammo'] as const) {
        const a = make(name)
        const visible = (clip: string) => {
          a.setPose(clip, 0)
          return a.root.children.filter((c) => c.visible).map((c) => c.uuid)
        }
        const first = visible(a.clips[0]!)
        expect(visible(a.clips[1]!)).not.toEqual(first)
        expect(visible(a.clips[0]!)).toEqual(first)
        a.dispose()
      }
      const flare = make('prop.flare')
      const tip = (t: number) => {
        flare.setPose('burn', t)
        return flare.root.children[0]!.scale.toArray()
      }
      const initial = tip(0)
      expect(tip(0.25)).not.toEqual(initial)
      expect(tip(0)).toEqual(initial)
      flare.dispose()
    })

    for (const name of ['ground.water', 'ground.ridge'] as const)
      it(name + ' matches the same edge profile in every orientation, including elbows', () => {
        let reference: string[] | undefined
        for (let mask = 0; mask < 16; mask++) {
          const a = make(name, mask)
          const position = (a.root as Mesh).geometry.getAttribute('position')
          for (let face = 0; face < 4; face++) {
            const edge = new Set<string>()
            for (let i = 0; i < position.count; i++) {
              const x = position.getX(i),
                z = position.getZ(i)
              if ([-z, x, z, -x][face]! > 11.999)
                edge.add(
                  (face % 2 ? z : x).toFixed(3).replace('-0.000', '0.000') +
                    ',' +
                    position.getY(i).toFixed(3),
                )
            }
            if (mask & (1 << face)) {
              expect(edge.size).toBeGreaterThan(2)
              reference ??= [...edge].sort()
              expect([...edge].sort()).toEqual(reference)
            } else expect(edge.size).toBe(0)
          }
          a.dispose()
        }
      })
  })
