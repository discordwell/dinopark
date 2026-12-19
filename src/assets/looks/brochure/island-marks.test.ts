import { Color, InstancedMesh, LinearSRGBColorSpace, Mesh } from 'three'
import { expect, it } from 'vitest'
import type { IslandMark } from '../../../contract/asset-names.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { batchCopies } from './batches.ts'
import { coatInk, setCoat, type Coat } from './coats.ts'
import {
  animalHead, buildIcon, headIcon, hunterFace, islandPiece, landIcon, rexWish,
  ridingIcon, settingIcon, wheelZoom,
} from './island/index.ts'
import { natural } from './island/portraits.ts'
import { shadowPass } from './shadows.ts'
import { councilSeal, parties } from './ui/letters.ts'
import { icons } from './ui/icons.ts'
import { tile } from './ink.ts'

const tins = Object.keys(coatInk) as Coat[]
const species = Object.keys(natural) as SpeciesId[]
const prints: Record<IslandMark, string> = {
  animalHead: animalHead('gallimimus', 'rust'), hunterFace, rexWish, ridingIcon,
  feeds: landIcon('feeds'), view: landIcon('view', 1), cover: landIcon('cover', 6),
  coast: landIcon('coast'), high: landIcon('high'), resortNear: landIcon('resortNear'),
  station: buildIcon('station'), guestEscape: buildIcon('guestEscape', false), wheelZoom,
  councilSeal: councilSeal(),
}
const shapes = (art: string) => (art.match(/<(?:path|circle) /g) ?? []).length

it('keeps independent wordless prints outside the zoo palette and party list', () => {
  for (const [key, art] of Object.entries(prints)) {
    expect(art).toContain('aria-hidden="true"')
    expect(art).not.toMatch(/<text|<image|<title|\bid=|href|url\(|undefined|NaN/)
    if (process.env.ISLAND_MEASURE) console.log(key, shapes(art), Buffer.byteLength(art))
  }
  expect(parties).toHaveLength(6)
  expect(prints.hunterFace).not.toBe(settingIcon('hunt', true))
  expect(prints.rexWish).not.toBe(animalHead('tyrannosaurus'))
  expect(prints.ridingIcon).not.toBe(buildIcon('stable'))
  expect(prints.station).not.toBe(icons.station)
  expect(prints.guestEscape).not.toBe(buildIcon('guestEscape', true))
  expect(prints.guestEscape).not.toBe(settingIcon('tours'))
  expect(buildIcon('guestEscape')).toBe(buildIcon('guestEscape', true))
})

it('shows all six tins on each profile and keeps the warning die separate', () => {
  const heads = new Set<string>()
  for (const kind of species) {
    const plain = animalHead(kind)
    expect(plain).toContain(natural[kind])
    expect(animalHead(kind, null)).toBe(plain)
    expect(animalHead(kind, 'constructor')).toBe(plain)
    expect(animalHead(kind, '"><text>')).toBe(plain)
    expect(headIcon(kind, true)).toContain('#ac1420')
    heads.add(plain)
    for (const tin of tins) {
      const art = animalHead(kind, tin)
      expect(art).toContain(coatInk[tin])
      expect(shapes(art)).toBe(shapes(headIcon(kind)))
      heads.add(art)
    }
  }
  expect(heads.size).toBe(49)
  if (process.env.ISLAND_MEASURE) {
    const bytes = [...heads].map(art => Buffer.byteLength(art))
    console.log('head bytes', Math.min(...bytes), Math.max(...bytes))
  }
})

it('maps the full survey range to ascending bars, including bare sand', () => {
  const filled = (art: string) => (art.match(/<path fill="(?:#107e96|#007b4f)" d="M\d+ 32V/g) ?? []).length
  expect([0.32, 0.56, 0.8, 1, 1.2, 1.44].map(n => filled(landIcon('view', n)))).toEqual([1, 2, 3, 4, 5, 6])
  expect([0, 4, 6, 8, 12].map(n => filled(landIcon('cover', n)))).toEqual([0, 2, 3, 4, 6])
  expect(landIcon('view', 5)).toBe(landIcon('view', 1.44))
  expect(landIcon('cover', -1)).toBe(landIcon('cover', 0))
})

it('restores the original on single cuts and keeps neighbouring pens independent when batched', () => {
  for (const kind of species) {
    const original = islandPiece('animal', { far: true, species: kind })
    let swatch: Mesh | undefined
    original.root.traverse(o => { if (o instanceof Mesh && o.userData.skin) swatch = o })
    const paint = swatch!.geometry.getAttribute('paint')
    const before = paint.array.slice()
    for (const tin of tins) {
      setCoat(original, tin)
      const hex = parseInt(coatInk[tin].slice(1), 16)
      expect(swatch!.userData.skin).toBe(hex)
      const colour = new Color().setHex(hex, LinearSRGBColorSpace)
      let changed = 0
      for (let i = 0; i < paint.count; i++) {
        if (paint.getW(i) !== tile.skin) continue
        expect(paint.getX(i)).toBeCloseTo(colour.r)
        expect(paint.getY(i)).toBeCloseTo(colour.g)
        expect(paint.getZ(i)).toBeCloseTo(colour.b)
        changed++
      }
      expect(changed).toBeGreaterThan(0)
    }
    setCoat(original, null)
    expect(paint.array).toEqual(before)
    original.dispose()
    for (const name of ['animal', 'pen'] as const) {
      const copies = tins.map(coat => ({
        key: name, asset: islandPiece(name, { far: true, species: kind, coat }),
      }))
      const batch = batchCopies(copies)
      const dyed = batch.root.children.filter(o => o instanceof InstancedMesh && o.instanceColor)
      expect(dyed).toHaveLength(1)
      const mesh = dyed[0] as InstancedMesh
      const colour = new Color()
      for (const [i, tin] of tins.entries()) {
        mesh.getColorAt(i, colour)
        expect('#' + colour.getHexString(LinearSRGBColorSpace)).toBe(coatInk[tin])
      }
      batch.dispose()
      for (const { asset } of copies) asset.dispose()
    }
  }
})

it('fits a hundred mixed heads into the original day geometry and submission counts', () => {
  const copies = Array.from({ length: 100 }, (_, i) => {
    const kind = species[i % species.length]!
    const coat = tins[i % tins.length]!
    const asset = islandPiece('animal', { species: kind, far: true, coat })
    asset.setPose('walk', i / 9)
    return { key: kind, asset }
  })
  const batch = batchCopies(copies)
  const shadow = shadowPass([batch.root])
  let triangles = 0
  for (const mesh of batch.root.children as InstancedMesh[]) {
    triangles += mesh.count * mesh.geometry.getAttribute('position').count / 3
  }
  // 9efc0250 had three opaque parts, one six-triangle shadow proxy
  // per body, and 104 / 176 / 188 / 128 triangles by body type.
  expect(batch.root.children).toHaveLength(3 * species.length)
  expect(triangles).toBe(100 * 104 + 14 * (72 + 84 + 24))
  expect(shadow.mesh.geometry.getAttribute('position').count / 3).toBe(600)
  shadow.dispose()
  batch.dispose()
  for (const { asset } of copies) asset.dispose()
})
