import { Box3, Mesh, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { REGULATION } from '../../../core/data/regulation.ts'
import { SPECIES, SPECIES_IDS } from '../../../core/data/species.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, lookStock, shadowPass } from './index.ts'
import { notice, speciesLabel } from './index.ts'

const limits = [
  ['fence.wire', 220, 1, 6],
  ['fence.heavy', 270, 1, 12],
  ['ground.moat', 230, 1, 0],
  ['fence.broken', 270, 1, 10],
  ['fence.light', 220, 1, 8],
  ['tunnel.glass', 600, 1, 36],
  ['tunnel.keeper.hatch', 1150, 3, 18],
  ['relay.box', 350, 2, 14],
  ['prop.sign.exhibit', 270, 1, 6],
  ['prop.sign.regulation', 320, 1, 6],
] as const

function variants(name: AssetName) {
  if (name === 'fence.wire') return [0, 81]
  if (name === 'prop.sign.exhibit') return [0, ...SPECIES_IDS.map((_, i) => i + 1)]
  if (name === 'fence.heavy') return [0, 1, 2]
  if (name === 'fence.light' || name === 'tunnel.glass') return [0, 1]
  return [0]
}

function cost(root: Object3D) {
  let triangles = 0, calls = 0
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    triangles += o.geometry.getAttribute('position').count / 3
    calls++
  })
  return [triangles, calls] as const
}

for (const look of ['builder', 'breach'] as const) describe(look, () => {
  const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, look)
  for (const [name, triangles, calls, shadow] of limits) {
    it.each(variants(name))(name + ' variant %i fits both budgets in every state', (variant) => {
      const a = make(name, variant)
      const spec = assetSpec(name)
      expect(a.clips).toEqual(spec.clips)
      a.root.traverse((o) => {
        if (o instanceof Mesh) expect(o.material).toBe(lookStock(look).stock)
      })
      for (const clip of a.clips.length ? a.clips : ['']) {
        if (clip) a.setPose(clip, 1.14)
        const [count, draws] = cost(a.root)
        const stencil = look === 'builder' ? shadowPass([a.root]) : undefined
        const extra = stencil ? cost(stencil.mesh)[0] : 0
        if (process.env.PENS_STATS) console.log(look, name, variant, clip, count, draws, extra)
        expect(count).toBeGreaterThan(0)
        expect(count).toBeLessThanOrEqual(triangles)
        if (name === 'fence.wire' && variant === 81 && look === 'builder') expect(count).toBeLessThanOrEqual(22)
        expect(draws).toBeLessThanOrEqual(calls)
        expect(extra).toBeLessThanOrEqual(shadow)
        stencil?.dispose()
        const bounds = new Box3().setFromObject(a.root, true)
        expect(bounds.max.y).toBeLessThanOrEqual(spec.size[1] + 0.005)
        expect(bounds.min.y).toBeGreaterThanOrEqual(-0.005)
        expect(bounds.max.z - bounds.min.z).toBeLessThanOrEqual(spec.size[2] + 0.005)
        if (spec.pivot === 'span') {
          expect(bounds.min.x).toBeGreaterThanOrEqual(-4.001)
          expect(bounds.max.x).toBeLessThanOrEqual(4.001)
          if (name === 'ground.moat') expect(bounds.max.z).toBeLessThan(-0.8)
        }
      }
      a.dispose()
    })
  }
  it('uses the same textures and draw count for three cells of each repeated bay', () => {
    const shop = lookStock(look)
    for (const [name] of limits) {
      if (assetSpec(name).pivot !== 'span') continue
      const row = Array.from({ length: 9 }, (_, i) => {
        const asset = make(name)
        asset.root.position.x = i * 8
        return { key: name, asset }
      })
      const copies = batchCopies(row)
      expect(cost(copies.root)[1]).toBe(1)
      expect(shop.bytes).toBe(look === 'builder' ? 7689552 : 1376256)
      copies.dispose()
      for (const { asset } of row) asset.dispose()
    }
  })
  it('slides both doors clear and changes the single relay indicator', () => {
    const hatch = make('tunnel.keeper.hatch')
    hatch.setPose('open', 0)
    for (const leaf of hatch.root.children) expect(Math.abs(leaf.position.x)).toBeGreaterThan(1)
    hatch.setPose('closed', 3)
    for (const leaf of hatch.root.children) expect(Math.abs(leaf.position.x)).toBeLessThan(0.4)
    hatch.dispose()
    const relay = make('relay.box')
    for (const clip of ['dead', 'on', 'dead']) {
      relay.setPose(clip, 0)
      expect(relay.root.children.map((c) => c.visible)).toEqual([clip === 'dead', clip === 'on'])
    }
    relay.dispose()
  })
})

it('sets the complete station sentence and each catalogue name', () => {
  expect(notice.join(' ')).toBe(REGULATION.sentence)
  expect(speciesLabel(0)).toBe(SPECIES.tyrannosaurus.name)
  SPECIES_IDS.forEach((id, i) => expect(speciesLabel(i + 1)).toBe(SPECIES[id].name))
})
