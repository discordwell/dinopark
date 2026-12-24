import { Box3, Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { EntityView } from '../../../contract/view.ts'
import { getAsset } from '../../registry.ts'
import { coastPiece, landForms, landmarkPieces, meadowPieces, rockContacts, scrubPieces, survey } from './land.ts'
import { apron, groundFields, soil } from './fields.ts'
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
    expect(p.count / 3).toBeLessThanOrEqual(w === 12 ? 38648 : 61619)
    expect(geometry.userData.casts).toBeUndefined()
    let wetLeaves = 0
    for (let i = 0; i < p.count; i++) if (paint.getW(i) === tile.lagoon && p.getY(i) > 1) wetLeaves++
    expect(wetLeaves).toBe(0)
    if (process.env.LOOK_COSTS) {
      const catalogue = source(coast.asset, variant, true)
      console.log('Coast', w, d, g, p.count / 3, catalogue.p.count / 3, bounds.max.y)
      catalogue.a.dispose()
    }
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

it('leaves no sand in the middle of four squares of water that meet, and meets them edge to edge', () => {
  const at = [[12, 12], [36, 12], [36, 36], [12, 36]] as const, joins = [6, 12, 9, 3]
  const forms = landForms(at.map(([x, z], i) => piece('ground.water', x, z, joins[i])))
  expect(landForms(forms)).toEqual(forms)
  // Of three the inside of the bend stays bank.
  expect(landForms(at.slice(0, 3).map(([x, z], i) => piece('ground.water', x, z, [2, 12, 1][i]))).every((e) => e.variant! < 128)).toBe(true)
  const middle = new Set<string>()
  let area = 0
  for (const e of forms) {
    const { a, p, paint } = source('ground.water', e.variant!)
    for (let i = 0; i < p.count; i += 3) {
      const [q, r, s] = [0, 1, 2].map((k) => ({ x: p.getX(i + k) + e.at.x - 24, z: p.getZ(i + k) + e.at.z - 24, d: paint.getX(i + k) }))
      const inner = [q!, r!, s!].every((v) => Math.max(Math.abs(v.x), Math.abs(v.z)) <= 12.001)
      if (inner && [q!, r!, s!].some((v) => Math.abs(v.x) < 0.001 && Math.abs(v.z) < 0.001)) middle.add([q!.d, r!.d, s!.d].map((d) => d.toFixed(3)).join())
      if (inner) area += Math.abs((r!.x - q!.x) * (s!.z - q!.z) - (s!.x - q!.x) * (r!.z - q!.z)) / 2
    }
    a.dispose()
  }
  // Deep water on every side of the point where they meet, and over all the ground round it.
  expect([...middle]).toEqual(['1.000,1.000,1.000'])
  expect(area).toBeCloseTo(24 * 24, 0)
})

// The red of a face is how deep it lies, which only the bank's and the water's own paint read: on any other surface it is drawn red
// (seen on the landing, 2026-12-24: two ponds with a flat red middle).
it('has the bank or the water on every face, by its depth, for every shape of shore', () => {
  const shore = 0x3d / 255
  let shapes = 0
  for (let mask = 0; mask < 16; mask++) for (let full = 0; full < 16; full++) {
    // A corner is full only between two sides that are joined.
    if ([0, 1, 2, 3].some((i) => full & (1 << i) && !(mask & (1 << i) && mask & (1 << ((i + 1) % 4))))) continue
    for (let form = 0; form < 8; form++) {
      const { a, p, paint } = source('ground.water', mask + 16 * form + 128 * full), odd = new Set<string>()
      for (let i = 0; i < p.count; i += 3) {
        const is = [0, 1, 2].map((k) => paint.getW(i + k)), d = [0, 1, 2].map((k) => paint.getX(i + k))
        const well = is.every((w) => w === is[0]) && (is[0] === tile.water ? d.every((x) => x >= shore - 0.005) : is[0] === tile.bank && d.every((x) => x <= shore + 0.005))
        if (!well) odd.add(`${is} ${d.map((x) => x.toFixed(2))}`)
      }
      expect([...odd], `sides ${mask}, full corners ${full}, form ${form}`).toEqual([])
      a.dispose()
      shapes++
    }
  }
  expect(shapes).toBe(47 * 8)
}, 60_000)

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

it('prints discrete ground kinds at half cells, independent of order, and uses the same indices at night', () => {
  const plots = [
    piece('ground.forest', 12, 12),
    piece('ground.forest', 36, 12),
    piece('ground.ridge', 108, 12),
    piece('ground.water', 180, 12),
  ]
  const field = groundFields(12, 8, plots)
  const { data, width } = field
  const sample = (x: number) => data[4 * (apron + x / 12 + width * (apron + 1)) + 3]!
  expect([12, 36, 60, 108, 180].map(sample)).toEqual([soil.scrub, soil.scrub, soil.scrub, soil.ochre, soil.shell])
  const swapped = groundFields(12, 8, [piece('ground.pen', 108, 12), ...plots.reverse(), plots[0]!])
  expect(data.every((v, i) => swapped.data[i] === v)).toBe(true)
  expect(new Set(data.filter((_, i) => i % 4 === 3))).toEqual(new Set(Object.values(soil)))
  const night = lookStock('breach')
  night.setGround(field)
  const pixels = night.maps.lawn.image.data
  // The meadow exists even with no canvas. Ground labels change only alpha.
  const rgb = (x: number, y: number) => {
    const i = 4 * (x + (127 - y) * 128)
    return [...pixels.slice(i, i + 3)]
  }
  expect(rgb(64, 1)).toEqual([120, 152, 75])
  expect(rgb(39, 25)).toEqual([163, 173, 88])
  expect(rgb(58, 55)).toEqual([230, 199, 130])
  expect(rgb(77, 104)).toEqual([86, 125, 66])
  for (const x of [12, 36, 60, 108, 180]) expect(pixels[4 * (128 + x / 12) + 3]).toBe(sample(x))
})

it('packs two headlands across the first corner without losing the gate or survey', () => {
  const ridge = [piece('ground.ridge', 12, 12), piece('ground.ridge', 36, 12), piece('ground.ridge', 708, 228)]
  const v = coastPiece(30, 20, 10, ridge).variant!
  expect(v).toBeGreaterThan(2 ** 32)
  expect(survey(v)).toEqual({ w: 360, d: 240, x: -96 })
  expect(rockContacts(v)).toEqual([
    { x: -360, z: -228 },
    { x: -348, z: -240 },
    { x: -324, z: -240 },
    { x: 360, z: -12 },
  ])
  expect(rockContacts(coastPiece(30, 20, -1, [piece('ground.ridge', 36, 36)]).variant!)).toEqual([])
  for (const variant of [v, coastPiece(12, 8, 2).variant!]) {
    const { p, a } = source('ground.coast', variant)
    expect(p.count / 3).toBeLessThanOrEqual(variant === v ? 61619 : 38648)
    a.dispose()
  }
})

it('restores the same inland scrub after construction and keeps rotated clumps within their cells', () => {
  const full = scrubPieces(30, 20, 1, () => true)
  expect(new Set(full.map((e) => e.variant))).toEqual(new Set([4, 5]))
  expect(scrubPieces(30, 20, 1, (x, z) => x >= 10 && z < 15)).toEqual(
    full.filter((e) => e.at.x > 240 && e.at.z < 360),
  )
  for (const v of [4, 5]) {
    const { p, g, a } = source('plant.meadow', v)
    expect(p.count / 3).toBeLessThanOrEqual(224)
    expect(g.userData.casts).toBeUndefined()
    let radius = 0
    for (let i = 0; i < p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)))
    expect(radius + 1.8).toBeLessThan(12)
    const b = new Box3().setFromObject(a.root, true)
    expect(Math.max(-b.min.x, b.max.x)).toBeLessThanOrEqual(9)
    expect(Math.max(-b.min.z, b.max.z)).toBeLessThanOrEqual(5)
    expect(b.max.y).toBeLessThanOrEqual(1.4)
    a.dispose()
  }
})

it('uses the tiered canopies outside pens and leaves retained paddock trees alone', () => {
  const trees = [0, 1, 2].map((i) => piece('plant.sea-almond', 12 + 24 * i, 12, i))
  const pen = { ...piece('ground.pen', 36, 12), length: 24 }
  const retained = { ...trees[0]!, key: 'terrain:0:tree:1' }
  const forms = landForms([...trees, pen, retained])
  expect(forms.map((e) => e.variant)).toEqual([3, 1, 5, 0, 0])
  expect(landForms(forms)).toEqual(forms)
  for (const v of [3, 4, 5]) {
    const { a, p, g } = source('plant.sea-almond', v)
    const b = new Box3().setFromObject(a.root, true)
    expect(Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z)).toBeLessThanOrEqual(4.25)
    expect(b.max.y).toBeLessThanOrEqual(7.5)
    expect(g.userData.casts / 3).toBeLessThanOrEqual(26)
    expect(p.count / 3).toBeLessThanOrEqual(70)
    if (process.env.LOOK_COSTS) console.log('Day tree', v, p.count / 3, g.userData.casts / 3)
    a.dispose()
  }
})

it('cuts a walk or service road at grade and clears adjoining paved cells', () => {
  const ridge = piece('ground.ridge', 36, 36, 10)
  const path = piece('ground.path', 36, 36, 5)
  const next = piece('ground.ridge', 60, 36, 10)
  const road = piece('ground.service-road', 60, 36)
  expect(landForms([ridge, path])[0]!.variant! & 79).toBe(74)
  const forms = landForms([ridge, path, next, road])
  expect(forms.map((e) => e.variant! & 79)).toEqual([72, 5, 66, 0])
  expect(landForms(forms)).toEqual(forms)
  expect(landForms([ridge, road])[0]!.variant! & 79).toBe(10)
})

it('joins every ridge and cutting profile within the same stencil and tile', () => {
  let reference: string[] | undefined
  let count = 0,
    shadow = 0
  for (const form of [0, 16, 32, 64, 80, 96])
    for (let mask = 0; mask < 16; mask++) {
      const { a, p, g } = source('ground.ridge', form + mask)
      count = Math.max(count, p.count / 3)
      shadow = Math.max(shadow, g.userData.casts / 3)
      const faces = Array.from({ length: 4 }, () => new Set<string>())
      let extent = 0,
        top = 0,
        base = 6,
        throat = 12
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        const r = Math.max(Math.abs(x), Math.abs(z))
        extent = Math.max(extent, r)
        throat = Math.min(throat, r)
        top = Math.max(top, y)
        base = Math.min(base, y)
        ;[-z, x, z, -x].forEach((s, j) => {
          if (s > 11.999) faces[j]!.add([Math.round(1000 * (j % 2 ? z : x)), Math.round(1000 * y)].join())
        })
      }
      expect(extent).toBeLessThanOrEqual(12)
      expect(top).toBeLessThanOrEqual(6)
      expect(base).toBe(0)
      if (form >= 64) expect(throat).toBeGreaterThanOrEqual(5.4)
      faces.forEach((side, j) => {
        if (!(mask & (1 << j))) return expect(side.size).toBe(0)
        reference ??= [...side].sort()
        expect([...side].sort()).toEqual(reference)
      })
      a.dispose()
    }
  expect(count).toBeLessThanOrEqual(216)
  expect(shadow).toBeLessThanOrEqual(20)
  if (process.env.LOOK_COSTS) console.log('Day ridge', count, shadow)
})

it('keeps the three landmark footprints off the survey and bridge as the river seed changes', () => {
  const head = [piece('ground.ridge', 12, 12), piece('ground.ridge', 708, 228)]
  const water = [piece('ground.water', 12, 36), piece('ground.water', 36, 36)]
  const places = (gate: number, pieces: EntityView[]) => {
    const v = coastPiece(30, 20, gate, pieces).variant!
    expect(Number.isSafeInteger(v)).toBe(true)
    expect(rockContacts(v)).toEqual(rockContacts(coastPiece(30, 20, gate, head).variant!))
    const out = landmarkPieces(v)
    expect(out.map((p) => p.kind)).toEqual(['almond', 'arch', 'falls'])
    for (const p of out) {
      expect(Math.max(Math.abs(p.x) - 360, Math.abs(p.z) - 240)).toBeGreaterThan(33)
      if (gate >= 0 && p.z > 240) expect(Math.abs(p.x - 24 * (gate + 1) + 360)).toBeGreaterThan(33 + 18 + 11)
    }
    return out
  }
  for (const gate of [-1, 0, 10, 14, 28]) {
    const a = places(gate, [...water, ...head])
    expect(places(gate, [...head, ...water.toReversed(), piece('ground.forest', 36, 12)])).toEqual(a)
    expect(places(gate, [...head, water[0]!])).not.toEqual(a)
  }
})

it('grows small trees only inside standing groves and restores the same gaps on a rebuild', () => {
  const floor = { ...piece('ground.forest', 12, 12), key: 'terrain:0' }
  const stem = { ...piece('plant.sea-almond', 10, 14), key: 'terrain:0:tree:0', facing: 0.57 }
  const known = landForms([floor, stem])
  expect(known.length).toBeGreaterThan(2)
  expect(landForms(known)).toEqual(known)
  for (const e of known.slice(2)) {
    expect(e.scale).toBeGreaterThan(0.6)
    expect(e.scale).toBeLessThanOrEqual(1)
    expect(Math.max(Math.abs(e.at.x - 12), Math.abs(e.at.z - 12)) + 4.25 * e.scale).toBeLessThanOrEqual(12)
  }
  expect(landForms([stem])).toEqual([stem])
})

it('keeps the understorey low and each planted tier within the same box in both forms', () => {
  for (const night of [true, false]) {
    for (const [name, variants, limit] of [
      ['plant.heliconia', [0, 1, 2], 1],
      ['plant.rosette', [0, 1, 2, 3], 0.81],
      ['plant.meadow', [4, 5], 1],
      ['plant.sea-almond', [3, 4, 5], 7.5],
      ['ground.forest', [0, 15], 0.01],
    ] as const)
      for (const variant of variants) {
        const { a } = source(name, variant, night)
        const b = new Box3().setFromObject(a.root, true)
        expect(b.max.y).toBeLessThanOrEqual(limit)
        if (process.env.LOOK_COSTS)
          console.log(name, night, variant, b.max.x - b.min.x, b.max.y, b.max.z - b.min.z)
        if (name === 'plant.sea-almond') expect(b.max.y * 0.62).toBeGreaterThan(2.5)
        a.dispose()
      }
  }
})
