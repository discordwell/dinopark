import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { lookStock, shadowPass } from './index.ts'
import { tile } from './ink.ts'
import { advisor } from './ui/advisor.ts'
import { cards } from './ui/cards.ts'
import { emblem } from './ui/emblem.ts'
import { pennants } from './ui/pennants.ts'
import { glyph, icons } from './ui/icons.ts'

it('supplies standalone, repeatable prints without words or dependencies', () => {
  const pictures = Object.values(cards).flatMap(group => Object.values(group))
  expect(pictures).toHaveLength(8)
  expect(Object.keys(icons)).toHaveLength(26)
  expect(new Set([icons.yard, icons.station, icons.strongpoint, icons.plot]).size).toBe(4)
  expect(icons.plot).toContain('class="ic"')
  expect(icons.yard).not.toBe(icons.lab)
  expect(glyph({ tool: 'building', building: 'yard' })).toBe(icons.yard)
  expect(glyph({ tool: 'turn' })).toBe(icons.turn)
  for (const art of [...pictures, ...Object.values(pennants), ...Object.values(icons), ...Object.values(advisor), ...Object.values(emblem)]) {
    expect(art).toMatch(/^<svg .*viewBox="0 0 \d+ \d+".*<\/svg>$/)
    expect(art).not.toMatch(/<(text|image|use|style)|\bid=|href|url\(|font/i)
  }
  for (const art of Object.values(icons)) expect(Buffer.byteLength(art)).toBeLessThan(2048)
  expect(glyph({ tool: 'pen', species: 'diplodocus' })).toBe(icons.diplodocus)
  expect(glyph({ tool: 'view', kind: 'deck' })).toBe(icons.deck)
  expect(glyph({ tool: 'building', building: 'bunker' })).toBe(icons.bunker)
  expect(glyph({ tool: 'building', building: 'visitorCenter' })).toBe(icons.visitorCenter)
  expect(glyph({ tool: 'tier', tier: 2 })).toBe(icons[2])
})

for (const look of ['builder', 'breach'] as const) {
  it(`bunker.console in ${look} cuts power and restores the screens within budget`, () => {
    const name = 'bunker.console'
    const asset = getAsset(name, assetSpec(name).size, 0, look)
    function cost(clip: string) {
      asset.setPose(clip, 0)
      let draws = 0, triangles = 0, lit = false
      asset.root.traverseVisible((o) => {
        if (!(o instanceof Mesh)) return
        expect(o.material).toBe(lookStock(look).stock)
        const paint = o.geometry.getAttribute('paint')
        for (let i = 0; i < paint.count; i++) {
          if (paint.getW(i) === tile.lit || paint.getW(i) === tile.stop) lit = true
        }
        draws++
        triangles += o.geometry.getAttribute('position').count / 3
      })
      expect(lit).toBe(clip === 'idle')
      return { draws, triangles }
    }
    const live = cost('idle')
    const dead = cost('dead')
    expect(live.draws).toBe(2)
    expect(live.triangles).toBeLessThanOrEqual(700)
    expect(dead.draws).toBe(1)
    expect(dead.triangles).toBeLessThan(live.triangles)
    expect(cost('idle')).toEqual(live)
    if (look === 'builder') {
      const pass = shadowPass([asset.root])
      expect(pass.mesh.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(28)
      pass.dispose()
    }
    asset.dispose()
  })
}
