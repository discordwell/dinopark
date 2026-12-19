import { Box3, Mesh, Vector3, type Object3D } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { fieldVariant, salePieces, spaceSigns, suburbPiece, towerMarks, towerVariant } from './index.ts'
import { calendar, lobbyIcon, movePicture } from './ui/move.ts'
import { saleIcon, threatMeter } from './ui/zoo.ts'

function make(name: AssetName, variant = 0) {
  return getAsset(name, assetSpec(name).size, variant, 'builder')
}
function cost(root: Object3D) {
  let triangles = 0,
    calls = 0,
    stencil = 0
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    calls++
    triangles += o.geometry.getAttribute('position').count / 3
    stencil += (o.geometry.userData.casts ?? 0) / 3
  })
  return { triangles, calls, stencil }
}

it('fits all roof marks, tiers and shares over the original viewing footprint', () => {
  const plain = assetSpec('platform.viewing')
  const tower = assetSpec('platform.tower')
  expect(tower.pivot).toBe(plain.pivot)
  expect(tower.size[0]).toBe(plain.size[0])
  expect(tower.size[2]).toBe(plain.size[2])
  const ids = new Set<number>()
  for (const tier of [3, 5] as const) {
    let max = 0
    for (const mark of towerMarks)
      for (const shared of [false, true]) {
        const v = towerVariant(mark, tier, shared)
        ids.add(v)
        const a = make('platform.tower', v)
        const bounds = new Box3().setFromObject(a.root, true)
        expect(bounds.min.y).toBe(0)
        expect(bounds.max.y).toBeGreaterThan(tier === 3 ? 12 : 17)
        bounds
          .getSize(new Vector3())
          .toArray()
          .forEach((n, i) => expect(n).toBeLessThanOrEqual(tower.size[i]! + 0.005))
        const c = cost(a.root)
        expect(c.calls).toBe(2)
        expect(c.stencil).toBe(tier === 3 ? 48 : 60)
        max = Math.max(max, c.triangles)
        a.dispose()
      }
    if (process.env.LOOK_COSTS) console.log('Tower', tier, max)
    expect(max).toBeLessThan(2400)
  }
  expect(ids.size).toBe(24)
})

it('extends the roof mount on a collision and leaves the galleries fixed', () => {
  const a = make('platform.tower'),
    b = make('prop.sign.gate')
  b.root.position.y = 5.15
  const face = a.root.children[0] as Mesh
  const before = new Box3().setFromObject(a.root, true)
  const feet = () => face.geometry.getAttribute('position').getY(0)
  expect(feet()).toBe(0)
  spaceSigns([a.root, b.root], 273, 800)
  expect(feet()).toBeLessThan(0)
  expect(a.root.position.toArray()).toEqual([0, 0, 0])
  spaceSigns([a.root], 273, 800)
  expect(Math.abs(feet())).toBe(0)
  expect(new Box3().setFromObject(a.root, true)).toEqual(before)
  a.dispose()
  b.dispose()
})

it('keeps the field inside each survey and clears it on purchase', () => {
  for (const width of [3, 4, 5, 6])
    for (const depth of [1, 8, 16, 20, 63]) {
      const survey = (state: 'field' | 'sale' | 'bought') => salePieces(1, 2, width, depth, state)
      const pieces = survey('sale')
      expect(survey('field')).toEqual([pieces[0]])
      expect(survey('bought')).toEqual([{ ...pieces[1], variant: 1 }])
      expect(pieces[0]!.at).toEqual({ x: 24 + 12 * width, y: 0, z: 48 + 12 * depth })
      const a = make('ground.field', pieces[0]!.variant)
      const bounds = new Box3().setFromObject(a.root, true)
      expect([bounds.min.x, bounds.max.x, bounds.min.z, bounds.max.z]).toEqual([
        -12 * width,
        12 * width,
        -12 * depth,
        12 * depth,
      ])
      expect(bounds.max.y).toBeLessThanOrEqual(2.6)
      expect(cost(a.root)).toMatchObject({ calls: 1, stencil: 0 })
      if (process.env.LOOK_COSTS && depth === 16) console.log('Field', width, cost(a.root))
      a.dispose()
    }
  expect(() => fieldVariant(2, 10)).toThrow()
  expect(() => fieldVariant(7, 10)).toThrow()
  for (const variant of [0, 1]) {
    const a = make('prop.sign.sale', variant)
    expect(cost(a.root)).toMatchObject({ calls: 1, stencil: 0 })
    if (process.env.LOOK_COSTS) console.log('Board', variant, cost(a.root))
    a.dispose()
  }
})

it('submits one street mesh whose triangles all lie outside the buildable rectangle', () => {
  for (const [w, d, gate] of [
    [26, 16, 12],
    [30, 20, 10],
    [12, 8, 0],
    [12, 8, 10],
  ] as const) {
    const e = suburbPiece(w, d, gate)
    const a = make(e.asset, e.variant)
    const c = cost(a.root)
    if (process.env.LOOK_COSTS) console.log('Suburb', w, d, gate, c)
    expect(c).toMatchObject({ calls: 1, stencil: 0 })
    expect(c.triangles).toBeLessThan(32000)
    const p = (a.root as Mesh).geometry.getAttribute('position')
    // All three vertices must be on the same outside half-plane.
    let inside = 0
    for (let i = 0; i < p.count; i += 3) {
      const x = [p.getX(i), p.getX(i + 1), p.getX(i + 2)]
      const z = [p.getZ(i), p.getZ(i + 1), p.getZ(i + 2)]
      if (Math.max(...x) > -w * 12 && Math.min(...x) < w * 12 && Math.max(...z) > -d * 12 && Math.min(...z) < d * 12)
        inside++
    }
    expect(inside).toBe(0)
    expect(new Box3().setFromObject(a.root, true).max.y).toBeLessThanOrEqual(12)
    a.dispose()
  }
  expect(() => suburbPiece(12, 8, 11)).toThrow()
})

it('keeps zoo scenery out of the other look', () => {
  for (const name of ['platform.tower', 'ground.field', 'ground.suburb', 'prop.sign.sale'] as const) {
    const a = getAsset(name, assetSpec(name).size, 1, 'breach')
    a.setPose('idle', 1)
    expect(cost(a.root).calls).toBe(0)
    a.dispose()
  }
})

it('keeps the needle independent of the twelve monthly impressions and the plates self-contained', () => {
  const readings = [0, 0.25, 0.5, 0.75, 1].map(threatMeter)
  expect(new Set(readings).size).toBe(5)
  expect(threatMeter(-1)).toBe(readings[0])
  expect(threatMeter(1.1)).toBe(readings[4])
  const months = Array.from({ length: 13 }, (_, i) => calendar(i))
  expect(new Set(months).size).toBe(13)
  expect(calendar(-1)).toBe(months[0])
  expect(calendar(6.99)).toBe(months[6])
  expect(calendar(13)).toBe(months[12])
  months.forEach((art, i) => {
    expect(art.match(/M3 19L24 2/g) ?? []).toHaveLength(i)
    expect(movePicture('notice', i)).toContain(art.slice(art.indexOf('<path'), -6))
  })
  const prints = (['first', 'shut', 'notice', 'lobby', 'lease', 'resort'] as const).map((key) => movePicture(key))
  for (const print of prints) expect(print).toContain('viewBox="0 0 216 136"')
  for (const art of [...prints, ...months, ...readings, saleIcon, lobbyIcon]) {
    expect(art).toMatch(/^<svg .*aria-hidden="true".*<\/svg>$/)
    expect(art).not.toMatch(/<(text|image|use|style|animate|script)|\bid=|href|url\(|font|NaN/i)
  }
})
