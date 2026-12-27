import { Box3, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { EntityView } from '../../../contract/view.ts'
import { getAsset } from '../../registry.ts'
import {
  fallenPieces,
  spoorPieces,
  spoorLamp,
  brokenRun,
  memorialPieces,
  repairPieces,
  wreathPieces,
  wreathOf,
  worldLights,
} from './index.ts'
import { readWreath } from './signs.ts'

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

it('carries tracks from the dry bank through one tear and changes only the barricade on a keeper visit', () => {
  for (const [tier, asset] of (['fence.wire', 'fence.electric', 'fence.heavy'] as const).entries())
    for (const length of [72, 96, 120])
      for (const facing of [0, Math.PI / 2]) {
        const run = { ...base, asset, length, facing }
        const waiting = brokenRun(run, false)
        const crew = brokenRun(run, true)
        const [left, tear, right, tracks] = waiting
        expect(tear).toMatchObject({ asset: 'prop.repair', variant: tier })
        expect(left!.length! + right!.length! + 24).toBe(length)
        expect(tracks).toMatchObject({ asset: 'prop.trample', facing })
        expect(tracks!.at.x).toBeCloseTo(tear!.at.x - 16 * Math.sin(facing))
        expect(tracks!.at.z).toBeCloseTo(tear!.at.z - 16 * Math.cos(facing))
        expect(crew).toEqual([left, { ...tear, variant: tier + 3 }, right, tracks])
      }
})

it('flies a single still flag only where names are assigned', () => {
  for (const asset of ['station.security', 'building.bunker', 'building.lab'] as const)
    for (const facing of turns) {
      const room = { ...base, asset, facing, scale: 41.28 / assetSpec(asset).size[0] }
      expect(memorialPieces(room, [])).toEqual([])
      for (const names of [['Marsh'], ['Dana', 'Okafor', 'Reyes']]) {
        const pieces = memorialPieces(room, names)
        expect(pieces.slice(0, -1)).toEqual(wreathPieces(room, names))
        expect(pieces.at(-1)).toMatchObject({
          asset: 'prop.half-mast', facing: Math.PI / 4, variant: 0, scale: 1,
          clip: null, at: { x: room.at.x + 13, z: room.at.z - 11 },
        })
      }
    }
})

it('leaves an unhurt door alone and gives each name its own place', () => {
  const names = ['O’Neil', 'Ruiz', 'Reyes', 'Lindqvist', 'Évelyn', 'Okafor']
  expect(wreathPieces(base, [])).toEqual([])
  for (const facing of turns) {
    const wreaths = wreathPieces({ ...base, facing }, names)
    expect(new Set(wreaths.map((p) => p.key)).size).toBe(6)
    expect(new Set(wreaths.map((p) => JSON.stringify(p.at))).size).toBe(6)
    expect(wreaths.map((p) => readWreath(p.variant!))).toEqual([
      "O'NEIL",
      'RUIZ',
      'REYES',
      'LINDQVIST',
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
  check('prop.repair', [0, 1, 2, 3, 4, 5], 596)
  check('prop.trample', [0], 140)
  check('prop.half-mast', [0], 128)
  check('prop.wreath', ['Lee', 'Okafor', 'Lindqvist', '88888888'].map(wreathOf), 800)
})

it('hands off the rifle once and restores the carried gun on a seek', () => {
  for (let variant = 12; variant < 18; variant++) {
    const a = getAsset('person.detail', assetSpec('person.detail').size, variant, 'breach')
    const end = a.clipLength('death')
    const meshes = (time: number) => {
      a.setPose('death', time)
      const visible: Mesh[] = []
      a.root.traverseVisible((o) => {
        if (o instanceof Mesh) visible.push(o)
      })
      return visible
    }
    const before = meshes(end - 0.001)
    const atRest = meshes(end)
    expect(before.length - atRest.length).toBe(1)
    expect(meshes(end + 20)).toEqual(atRest)
    expect(meshes(end - 0.001)).toEqual(before)
    for (const facing of turns) {
      const member = { ...base, asset: 'person.detail' as const, facing, variant }
      const [mark, gun] = fallenPieces(member)
      expect(mark!.at).toEqual({ ...member.at, y: 0.021 })
      expect(gun!.variant).toBe(variant - 12)
      expect(Math.hypot(gun!.at.x - member.at.x, gun!.at.z - member.at.z)).toBeCloseTo(1.13)
    }
    a.dispose()
  }
})

it('adds just one local torch inside the accepted spoor', () => {
  for (const species of ['tyrannosaurus', 'velociraptor', 'triceratops', 'stegosaurus'] as const)
    for (const facing of turns) {
      let available = 0
      const [spoor] = spoorPieces('break', species, base.at, facing, (_, radius) => {
        available = radius
        return true
      })
      const lamp = spoorLamp(spoor!)
      expect(Math.hypot(lamp.at.x - spoor!.at.x, lamp.at.z - spoor!.at.z) + 0.45).toBeLessThan(available)
      const a = getAsset(lamp.asset, assetSpec(lamp.asset).size, 0, 'breach')
      a.root.position.copy(lamp.at)
      a.root.rotation.y = facing
      const light = worldLights(a.root)
      expect(light).toHaveLength(1)
      expect(light[0]!.slice(3)).toEqual([1.45, undefined, 'torch'])
      a.dispose()
    }
  check('prop.handlamp', [0], 300)
  check('prop.fall', [0], 100)
  check('prop.rifle', [0, 1, 2, 3, 4, 5], 220)
})
