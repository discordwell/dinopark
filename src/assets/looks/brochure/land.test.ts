import { Box3, Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { EntityView } from '../../../contract/view.ts'
import { getAsset } from '../../registry.ts'
import { coastPiece, landForms, meadowPieces, survey } from './land.ts'
import { lookStock } from './press.ts'
import { tile } from './ink.ts'
import { vergeTiles } from './terrain.ts'

function piece(asset: AssetName, x: number, z: number, variant = 0): EntityView {
  return { ...coastPiece(30, 20), asset, variant, at: { x, y: 0, z } }
}

function source(name: AssetName, variant: number, night = false) {
  const look = night ? 'breach' : 'builder'
  const a = getAsset(name, assetSpec(name).size, variant, look)
  const mesh = a.root as Mesh
  expect(mesh.material).toBe(lookStock(look).stock)
  expect(mesh.isMesh).toBe(true)
  const g = mesh.geometry
  return { a, g, p: g.getAttribute('position'), paint: g.getAttribute('paint') }
}

it('carries the hall and the exact survey in one unshadowed coast, including the no-hall plan', () => {
  for (const [w, d, g] of [
    [30, 20, 10],
    [30, 20, -1],
    [12, 8, 2],
    [30, 20, 28],
    [30, 20, 0],
  ] as const) {
    const coast = coastPiece(w, d, g)
    const variant = coast.variant!
    expect(survey(variant)).toEqual({ w: w * 12, d: d * 12, x: g < 0 ? null : (g + 1) * 24 - w * 12 })
    const { a, p, paint, g: geometry } = source(coast.asset, variant)
    const bounds = new Box3().setFromObject(a.root, true)
    expect(bounds.max.y).toBeLessThanOrEqual(assetSpec(coast.asset).size[1])
    expect(bounds.min.y).toBe(0)
    expect(p.count / 3).toBeLessThan(75000)
    expect(geometry.userData.casts).toBeUndefined()
    let wetLeaves = 0
    for (let i = 0; i < p.count; i++) if (paint.getW(i) === tile.lagoon && p.getY(i) > 1) wetLeaves++
    expect(wetLeaves).toBe(0)
    if (process.env.LOOK_COSTS) console.log('Coast', w, d, g, p.count / 3, bounds.max.y)
    a.dispose()
  }
  expect(vergeTiles(30, 20, -1).every((t) => t.variant < 2)).toBe(true)
  expect(() => coastPiece(30, 20, 29)).toThrow()
})

it('leaves occupied cells clear without displacing the remaining flowers on a rebuild', () => {
  const all = meadowPieces(30, 20, 452, () => true)
  const kept = meadowPieces(30, 20, 452, (i, j) => i > 4 && j < 10)
  expect(kept).toEqual(all.filter((e) => e.at.x > 120 && e.at.z < 240))
  expect(new Set(all.map((e) => e.key)).size).toBe(all.length)
  expect(new Set(all.map((e) => e.variant)).size).toBe(4)
  expect(all.length).toBeGreaterThan(95)
  for (const night of [true, false])
    for (let v = 0; v < 4; v++) {
      const { a, p, g } = source('plant.meadow', v, night)
      expect(p.count / 3).toBeLessThanOrEqual(224)
      expect(g.userData.casts).toBeUndefined()
      // The extra 1.5 m is the maximum scatter from the centre before yaw.
      let radius = 0,
        top = 0
      for (let i = 0; i < p.count; i++) {
        radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)))
        top = Math.max(top, p.getY(i))
      }
      expect(radius + 1.5).toBeLessThan(12)
      expect(top).toBeLessThanOrEqual(assetSpec('plant.meadow').size[1])
      a.dispose()
    }
})

it('joins only standing woodland and keeps the survey bits under the river and cliff variants', () => {
  const input = [
    piece('ground.forest', 12, 12),
    piece('ground.forest', 36, 12),
    piece('ground.forest', 36, 36),
    piece('ground.ridge', 12, 60, 2),
    piece('ground.water', 12, 84, 8),
    piece('ground.path', 36, 60, 17),
  ]
  const forms = landForms(input)
  expect(forms.map((e) => e.variant! & 15)).toEqual([2, 12, 1, 2, 8, 1])
  expect(forms.at(-1)).toBe(input.at(-1))
  expect(landForms(forms)).toEqual(forms)
  expect(landForms(input.slice(1))[0]!.variant).toBe(4)
})

it('thins only exposed woodland, preserving the first stem, interior joins and pen and walk trees', () => {
  const tree = (key: string, x: number) => ({ ...piece('plant.areca', x, 12), key })
  const first = tree('terrain:0:tree:0', 3)
  const edge = tree('terrain:0:tree:1', 3)
  const joined = tree('terrain:0:tree:2', 21)
  const pen = tree('terrain:2:tree:1', 51)
  const walk = tree('walk:0:tree:1', 3)
  const floors = [0, 1].map((i) => ({ ...piece('ground.forest', i * 24 + 12, 12), key: 'terrain:' + i }))
  const forms = landForms([first, edge, joined, pen, walk, ...floors])
  expect(forms.filter((e) => e.asset === 'plant.areca')).toEqual([first, joined, pen, walk])
  expect(landForms(forms)).toEqual(forms)
})

it('shares the same banks at every seam, even between unrelated phases of a bend', () => {
  let reference: string[] | undefined
  for (let v = 0; v < 128; v++) {
    const { a, p, paint } = source('ground.water', v)
    expect(p.count / 3).toBeLessThanOrEqual(156)
    const sides = Array.from({ length: 4 }, () => new Set<string>())
    let escaping = 0
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      if (Math.max(Math.abs(x), Math.abs(z)) > 12.001 || p.getY(i) !== 0) escaping++
      const d = paint.getX(i).toFixed(4)
      ;[-z, x, z, -x].forEach((coord, j) => {
        if (coord > 11.999) sides[j]!.add(Math.round(1000 * (j % 2 ? z : x)) + ',' + d)
      })
    }
    expect(escaping).toBe(0)
    sides.forEach((side, j) => {
      if (!(v & (1 << j))) return expect(side.size).toBe(0)
      expect(side.size).toBe(7)
      reference ??= [...side].sort()
      expect([...side].sort()).toEqual(reference)
    })
    a.dispose()
  }
})

it('changes the outline of a connected ridge three ways and keeps the same grassy summit', () => {
  const shapes = new Set<string>()
  for (const v of [10, 26, 42]) {
    const { a, p, paint } = source('ground.ridge', v)
    const rim: string[] = []
    for (let i = 0; i < p.count; i++)
      if (paint.getW(i) === tile.summit) {
        rim.push([p.getX(i), p.getZ(i)].join())
        expect(p.getY(i)).toBeCloseTo(6, 1)
      }
    expect(rim.length).toBeGreaterThan(0)
    shapes.add(rim.join('|'))
    a.dispose()
  }
  expect(shapes.size).toBe(3)
})
