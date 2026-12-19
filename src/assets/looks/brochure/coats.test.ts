import { expect, it } from 'vitest'
import { Mesh } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { FB_PLAYERS } from '../../../core/data/frontBack.ts'
import { getAsset } from '../../registry.ts'
import { coatInk, setCoat } from './coats.ts'
import { parties, stationery } from './ui/letters.ts'

it('uses the six rule names', () => {
  expect(Object.keys(coatInk)).toEqual(FB_PLAYERS.coats)
})

for (const name of ['animal.apex', 'animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus',
  'animal.gallimimus', 'animal.velociraptor', 'animal.dilophosaurus', 'animal.mammoth'] as const) {
  it(name + ' can be repainted and restored without overwriting markings or pose data', () => {
    const variants = name === 'animal.mammoth' ? [0, 1, 81, 82] : [0, 81]
    for (const look of ['builder', 'breach'] as const) {
      if (look === 'breach' && name === 'animal.mammoth') continue
      for (const variant of look === 'builder' ? variants : [0]) {
        const a = getAsset(name, assetSpec(name).size, variant, look)
        const cuts: Mesh[] = []
        a.root.traverse(o => { if (o instanceof Mesh) cuts.push(o) })
        expect(cuts.length).toBe(variant >= 81 ? 1 : 7)
        const uvs = cuts.map(o => o.geometry.getAttribute('uv'))
        const codes = new Set<number>()
        const original = cuts.map(o => [
          o.geometry.getAttribute('paint').array.slice(),
          o.geometry.getAttribute('uv').array.slice(),
        ])
        for (const coat of FB_PLAYERS.coats) {
          setCoat(a, coat)
          if (a.clips.includes('warn')) a.setPose('warn', .3)
          const code = uvs[0]!.getX(0)
          expect(uvs.every(uv => uv.getX(0) === code && uv.getX(uv.count - 1) === code)).toBe(true)
          codes.add(code)
          a.setPose('idle', 0)
        }
        expect(codes.size).toBe(6)
        setCoat(a, null)
        cuts.forEach(({ geometry }, i) => {
          expect(geometry.getAttribute('paint').array).toEqual(original[i]![0])
          expect(geometry.getAttribute('uv').array).toEqual(original[i]![1])
        })
        a.dispose()
      }
    }
  })
}

it('keeps the short sheet and strip and fits each tall sheet', () => {
  for (const party of parties) {
    expect(stationery(party)).toContain('viewBox="0 0 352 174"')
    expect(stationery(party, true)).toContain('viewBox="0 0 586 52"')
    expect(stationery(party, 'tall')).toContain('viewBox="0 0 352 232"')
  }
})
