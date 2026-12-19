import { expect, it } from 'vitest'
import { Mesh, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { bounds } from './measure.ts'

const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, 'breach')
const pack = ['animal.velociraptor', 'animal.dilophosaurus'] as const

for (const name of ['animal.stegosaurus', 'animal.triceratops', 'animal.gallimimus', 'animal.diplodocus'] as const) {
  it(name + ' crops low, shifts across its feet and raises its head to defend itself', () => {
    const a = make(name)
    const head = a.root.getObjectByName('head')!
    const position = new Vector3()
    for (const clip of ['idle', 'walk']) {
      let low = Infinity, high = -Infinity, across = 0
      for (let i = 0; i < 60; i++) {
        a.setPose(clip, a.clipLength(clip) * i / 60)
        head.getWorldPosition(position)
        high = Math.max(high, position.y)
        low = Math.min(low, position.y)
        across = Math.max(across, Math.abs(position.x))
        expect(bounds(a.root).min.y).toBeGreaterThan(-.01)
      }
      expect(high).toBeLessThan(name === 'animal.diplodocus' ? 3.1 : 1.85)
      expect(high - low).toBeGreaterThan(.08)
      expect(across).toBeGreaterThan(.16)
    }
    a.setPose('roar', .7)
    expect(head.getWorldPosition(position).y).toBeGreaterThan(1.5)
    a.dispose()
  })
}

for (const name of pack) {
  it(name + ' carries the limp across the hips and trails the tip at grade through every hitch', () => {
    const a = make(name)
    const tail = a.root.getObjectByName('tail') as Mesh
    const uv = tail.geometry.getAttribute('uv')
    for (const side of [-1, 1]) for (const clip of ['limpRun', 'limp']) {
      Object.assign(a.root.userData, { woundSide: side, travelYaw: side * 1.8 })
      let low = Infinity, high = -Infinity
      for (let f = 0; f <= 60; f++) {
        a.setPose(clip, a.clipLength(clip) * f / 60)
        const x = tail.parent!.getWorldPosition(new Vector3()).x
        high = Math.max(x, high)
        low = Math.min(x, low)
        const y = bounds(tail).min.y
        expect(y).toBeGreaterThan(0)
        expect(y).toBeLessThan(.25)
        expect(uv.getY(0)).toBe(5)
      }
      expect(high - low).toBeGreaterThan(.4)
    }
    delete a.root.userData.woundSide
    a.setPose('walk', 0)
    expect(uv.getY(0)).toBe(1)
    a.dispose()
  })
}
