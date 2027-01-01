import { Box3, Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { cellAt } from '../../../core/ids.ts'
import { SPECIES, SPECIES_IDS } from '../../../core/data/species.ts'
import { getAsset } from '../../registry.ts'
import { commandGlow, commandReach, exhibitPieces, serviceApproaches, stationReach, tile } from './index.ts'
import { exhibition, type Resident } from './exhibits.ts'

const residents: Resident[] = [...SPECIES_IDS, 'compy']
const floor = (span: number) => ({ x: 48, z: 24, span })
const cut = (species: Resident, id: number, side: number, look: 'builder' | 'breach') => {
  const e = exhibitPieces(species, floor(side * 24), id)[0]!
  return getAsset(e.asset, assetSpec(e.asset).size, e.variant, look)
}

it('places exactly one cut identically from plan or unordered survey cells', () => {
  const cells = [cellAt(2, 2)!, cellAt(3, 1)!, cellAt(3, 2)!, cellAt(2, 1)!]
  expect(exhibitPieces('stegosaurus', [], 14)).toEqual([])
  const result = exhibitPieces('stegosaurus', cells, 14)
  expect(result).toEqual(exhibitPieces('stegosaurus', floor(48), 14))
  expect(result).toHaveLength(1)
  expect(result[0]).toMatchObject({ at: { x: 72, y: 0.02, z: 48 }, scale: 2, length: null, clip: null })
  expect(exhibitPieces('stegosaurus', floor(48), 15)[0]!.variant).not.toBe(result[0]!.variant)
})

/** '#935d31', the deepest earth of a hollow. */
const isDeep = (r: number, g: number, b: number): boolean => Math.hypot(r - 0x93 / 255, g - 0x5d / 255, b - 0x31 / 255) < 0.01

// Most pens were drawn with a pond, which three of four players took for the Pool a party had asked for (2027-01-01).
it('has no water in any pen of itself, by day or by night, but dry hollows', () => {
  let deep = 0
  for (const species of residents) for (let id = 0; id < 6; id++) for (const look of ['builder', 'breach'] as const) {
    const a = cut(species, id, species === 'compy' ? 3 : SPECIES[species].builder.side, look), paint = (a.root as Mesh).geometry.getAttribute('paint')
    let wet = 0
    for (let i = 0; i < paint.count; i++) { if (Math.abs(paint.getW(i) - tile.pond) < 0.5) wet++; if (isDeep(paint.getX(i), paint.getY(i), paint.getZ(i))) deep++ }
    expect(wet, `${species} ${id} ${look}`).toBe(0)
    a.dispose()
  }
  expect(deep).toBeGreaterThan(1000)
})

it.each(residents)('keeps all six %s orientations in bounds and identical after closing', (species) => {
  const side = species === 'compy' ? 3 : SPECIES[species].builder.side
  const cuts = new Set<string>()
  for (let id = 0; id < 6; id++) {
    const a = cut(species, id, side, 'builder')
    const b = cut(species, id, side, 'breach')
    const root = a.root as Mesh,
      geo = root.geometry
    const points = geo.getAttribute('position'),
      paint = geo.getAttribute('paint')
    if (process.env.LOOK_COSTS) console.log('exhibit', species, id, points.count / 3, geo.userData.casts / 3)
    expect(a.clips).toEqual([])
    expect(root.children).toHaveLength(0)
    expect(points.count / 3).toBeLessThanOrEqual(11000)
    expect(geo.userData.casts / 3).toBeLessThanOrEqual(500)
    expect(
      Buffer.from(points.array.buffer).equals(
        Buffer.from((b.root as Mesh).geometry.getAttribute('position').array.buffer),
      ),
    ).toBe(true)
    const box = new Box3().setFromObject(root, true)
    for (const axis of ['x', 'z'] as const) {
      expect(box.max[axis]).toBeCloseTo(12, 4)
      expect(box.min[axis]).toBeCloseTo(-12, 4)
    }
    expect(box.min.y).toBeGreaterThanOrEqual(-0.005)
    let above = 0,
      north = -12
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i),
        z = points.getZ(i)
      if (Math.abs(x) < 7.68 && z >= 1.44 && z <= 9.12) above = Math.max(above, points.getY(i) * side)
      // The darkest earth of a hollow.
      if (isDeep(paint.getX(i), paint.getY(i), paint.getZ(i))) north = Math.max(north, z)
    }
    expect(above, 'low cover in the roaming box').toBeLessThan(0.3)
    expect(north, 'hollow crosses the centre line').toBeLessThan(0)
    // Hash the tall landmarks only. Ground scatter alone cannot distinguish a layout.
    let hash = 0
    for (let i = 0; i < points.count; i++)
      if (points.getY(i) * side > 2) {
        hash = Math.imul(hash, 31) + Math.round(points.getX(i) * 10)
      }
    cuts.add(String(hash))
    a.dispose()
    b.dispose()
  }
  expect(cuts.size).toBe(6)
})

it('increases the number of features with the number of cells', () => {
  const counts = [1, 3, 5].map((side) => {
    const a = cut('diplodocus', 4, side, 'builder')
    const n = (a.root as Mesh).geometry.getAttribute('position').count
    a.dispose()
    return n
  })
  expect(counts[2]!).toBeGreaterThan(counts[1]!)
  expect(counts[1]!).toBeGreaterThan(counts[0]!)
})

it('leaves feeding lanes, glass and hatches clear in both hands of the plan', () => {
  for (const id of [0, 3]) {
    const pen = { ...floor(120), feeding: { x: 60, z: 12 } }
    const sample = exhibitPieces('diplodocus', pen, id)[0]!
    const glass = { ...sample, asset: 'tunnel.glass' as const, at: { x: 156, z: 36, y: 0 } }
    const hatch = { ...sample, asset: 'tunnel.keeper.hatch' as const, at: { x: 156, z: 132, y: 0 } }
    const e = exhibitPieces('diplodocus', pen, id, [hatch, glass, hatch])[0]!
    const { reserved } = exhibition(e.variant!)
    expect([0, 1, 2, 3, 4].map((j) => reserved(0, j))).toEqual([true, true, true, false, false])
    expect([0, 1, 2, 3, 4].map((j) => reserved(4, j))).toEqual([true, false, false, false, true])
    const a = getAsset(e.asset, assetSpec(e.asset).size, e.variant)
    const points = (a.root as Mesh).geometry.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i) * 5 + 60,
        z = points.getZ(i) * 5 + 60
      if (Math.abs(x - 12) < 5 && z < 60) expect(points.getY(i) * 5).toBeLessThan(0.56)
    }
    a.dispose()
  }
})

it('uses the numbered sign only at the gate', () => {
  for (const name of ['ground.pen', 'ground.exhibit', 'gate.pen'] as const) {
    const a = getAsset(name, assetSpec(name).size, 7, 'builder')
    const paint = (a.root as Mesh).geometry.getAttribute('paint')
    let digits = 0
    for (let i = 0; i < paint.count; i++) if (paint.getW(i) === tile.number) digits++
    expect(digits).toBe(name === 'gate.pen' ? 12 : 0)
    a.dispose()
  }
})

it('turns a service arm into its neighbour and opens the matching side of the walk', () => {
  const [sample] = exhibitPieces('compy', floor(24), 0)
  const plan = serviceApproaches([
    { ...sample!, key: 'b', asset: 'building.bunker', at: { x: 12, z: 12, y: 0 } },
    { ...sample!, key: 'r', asset: 'ground.service-road', at: { x: 12, z: 36, y: 0.03 } },
    { ...sample!, key: 'w', asset: 'ground.path', variant: 5, at: { x: 36, z: 36, y: 0.04 } },
  ])
  expect(plan.map((p) => p.variant)).toEqual([sample!.variant, 3, 13, 16])
  for (let variant = 0; variant <= 16; variant++) {
    const a = getAsset('ground.service-road', assetSpec('ground.service-road').size, variant)
    expect((a.root as Mesh).geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(62)
    a.dispose()
  }
})

it('reaches the inset lab apron from both directions and leaves a freestanding lab alone', () => {
  const e = exhibitPieces('compy', floor(24), 0)[0]!
  const lab = { ...e, asset: 'building.lab' as const, at: { x: 48, z: 48, y: 0 } }
  expect(serviceApproaches([lab])).toEqual([lab])
  const plan = serviceApproaches([
    lab,
    { ...e, asset: 'ground.path', key: 'walk', variant: 10, at: { x: 36, z: 12, y: 0.04 } },
    { ...e, asset: 'ground.service-road', key: 'road', at: { x: 12, z: 36, y: 0.03 } },
  ])
  expect(plan.map((p) => p.variant)).toEqual([lab.variant, 14, 2, 0, 0])
  expect(plan.slice(3).map((p) => p.facing)).toEqual([0, Math.PI / 2])
  for (const p of plan.slice(3)) {
    expect(p).toMatchObject({ asset: 'ground.path', at: { x: 36, y: 0.015, z: 36 }, length: 8, scale: 1 })
  }
})

it('clips reach to free ground independently of the occupied ring', () => {
  const c = { x: 420, z: 204, span: 24, watchMetres: 108 }
  expect(commandReach(c, () => false)).toBeNull()
  const rule = commandReach(c, (_, z, r) => z - r > 120)!
  expect(new Box3().setFromObject(rule).min.z).toBeGreaterThan(120)
  const ring = commandGlow()
  expect(ring.material.transparent).toBe(true)
  expect(new Box3().setFromObject(ring).max.x).toBe(12)
  expect(stationReach([])).toBeNull()
  rule.geometry.dispose()
  ring.material.dispose()
  ring.geometry.dispose()
})
