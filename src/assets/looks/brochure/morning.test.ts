import { Box3, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { EntityView } from '../../../contract/view.ts'
import { getAsset } from '../../registry.ts'
import { repairPieces, wreathPieces, wreathName, worldLights } from './index.ts'
import { readName } from './signs.ts'

const base: EntityView = {
  asset: 'station.security',
  key: 'building:9',
  facing: 0,
  scale: 1,
  at: { x: 24, y: 0, z: 12 },
  length: null,
  clip: null,
  clipTime: 0,
  tint: 'none',
}
const turns = [0, Math.PI / 2, Math.PI, -Math.PI / 2]

it('leaves the end seams in place on every fence, side and heading', () => {
  for (const [variant, asset] of (['fence.wire', 'fence.electric', 'fence.heavy'] as const).entries())
    for (const length of [72, 96, 120])
      for (const facing of turns) {
        const run = { ...base, asset, length, facing }
        let x = -length / 2
        const parts = repairPieces(run)
        expect(parts.map((p) => p.asset)).toEqual([asset, 'prop.repair', asset])
        expect(parts[1]).toMatchObject({ length: null, variant, clip: null })
        for (const p of parts) {
          const w = p.length ?? 24
          expect(p.at.x).toBeCloseTo(base.at.x + Math.cos(facing) * (x + w / 2))
          expect(p.at.z).toBeCloseTo(base.at.z - Math.sin(facing) * (x + w / 2))
          x += w
        }
        expect(x).toBe(length / 2)
      }
  expect(() => repairPieces(base)).toThrow()
})

it('leaves an unhurt door alone and gives each name its own place', () => {
  const names = ['O’Neil', 'Ruiz', 'Reyes', 'Lindqvist', 'Évelyn', 'Okafor']
  expect(wreathPieces(base, [])).toEqual([])
  for (const facing of turns) {
    const wreaths = wreathPieces({ ...base, facing }, names)
    expect(new Set(wreaths.map((p) => p.key)).size).toBe(6)
    expect(new Set(wreaths.map((p) => JSON.stringify(p.at))).size).toBe(6)
    expect(wreaths.map((p) => readName(p.variant!))).toEqual([
      "O'NEIL",
      'RUIZ',
      'REYES',
      'LINDQVI…',
      'EVELYN',
      'OKAFOR',
    ])
  }
})

function check(asset: AssetName, variants: number[], budget: number) {
  let max = 0
  for (const variant of variants) {
    const size = assetSpec(asset).size
    const a = getAsset(asset, size, variant, 'builder')
    const box = new Box3().setFromObject(a.root, true)
    expect(Math.abs(box.min.y)).toBeLessThan(0.05)
    box
      .getSize(new Vector3())
      .toArray()
      .forEach((d, i) => expect(d).toBeLessThanOrEqual(size[i]! + 0.005))
    expect(worldLights(a.root)).toEqual([])
    expect(a.root.children.length).toEqual(0)
    const g = (a.root as Mesh).geometry
    max = Math.max(max, g.getAttribute('position').count / 3)
    a.dispose()
  }
  if (process.env.LOOK_COSTS) console.log(asset, max)
  expect(max).toBeLessThanOrEqual(budget)
}

it('keeps the plan additions in the stock in one draw each', () => {
  check('prop.repair', [0, 1, 2], 650)
  check('prop.wreath', ['Lee', 'Okafor', '88888888'].map(wreathName), 800)
})
