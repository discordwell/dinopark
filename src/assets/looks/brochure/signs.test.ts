import { Box3, Mesh, Vector3, type Object3D } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { residentOrder } from './exhibits.ts'
import { readGate } from './signs.ts'
import {
  gateSign,
  coatInk,
  setCoat,
  type Coat,
  brokenSign,
  handPreview,
  lookStock,
  sceneBanner,
  sceneTags,
  signName,
  spaceSigns,
  worldLights,
} from './index.ts'
import { dater, guestsMark, parties, seal, stationery } from './ui/letters.ts'

const make = (name: AssetName, variant: number, night = false) =>
  getAsset(name, assetSpec(name).size, variant, night ? 'breach' : 'builder')
function cost(root: Object3D) {
  let faces = 0,
    calls = 0
  root.traverseVisible((o) => {
    if (o instanceof Mesh) {
      expect(o.geometry.userData.casts).toBeUndefined()
      faces += o.geometry.getAttribute('position').count / 3
      calls++
    }
  })
  return { faces, calls }
}

it('keeps every resident, letter, space, final star and overflow mark through a numeric variant', () => {
  expect(signName('  Zoë’s  3  ')).toBe("ZOE'S 3")
  expect(signName('Dandelion')).toBe('DANDELI…')
  expect(signName('')).toBe('PIP')
  expect(signName('Mia🦕')).toBe('MIA?')
  const ids = new Set<number>()
  for (const animal of residentOrder)
    for (const stars of [0, 1, 2, 3] as const)
      for (const name of [
        'ABCDEFGH',
        'IJKLMNOP',
        'QRSTUVWX',
        'YZ012345',
        '6789-. ?',
        "O'NEILL",
        '????????',
        'Dandelion',
      ]) {
        for (const pennant of [true, false]) {
          const v = gateSign(animal, name, stars, pennant)
          expect(Number.isSafeInteger(v)).toBe(true)
          expect(readGate(v)).toEqual({ animal, name: signName(name), stars, pennant })
          ids.add(v)
        }
      }
  expect(ids.size).toBe(8 * 4 * 8 * 2)
})

it('adds just one star flourish and seeks it from either end', () => {
  for (const stars of [1, 2, 3] as const) {
    const board = make('prop.sign.gate', gateSign('stegosaurus', 'XO-JAZZ', stars))
    const pose = (t: number) => {
      board.setPose('earn', t)
      return [...(board.root.children[0] as Mesh).geometry.getAttribute('position').array]
    }
    const raised = pose(0.14)
    expect(cost(board.root).calls).toBe(2)
    expect(pose(0.48)).not.toEqual(raised)
    pose(board.clipLength('earn'))
    expect(cost(board.root).calls).toBe(1)
    expect(pose(0.14)).toEqual(raised)
    board.setPose('idle', 0)
    expect(cost(board.root).calls).toBe(1)
    board.dispose()
  }
})

it('extends just the feet under a crowded sign, undoing the change when space opens', () => {
  const a = make('prop.sign.gate', 1),
    b = make('prop.sign.gate', 2)
  a.root.position.set(10, 5.15, 10)
  b.root.position.set(13, 5.15, 13)
  const feet = () => new Box3().setFromObject(a.root, true).min.y
  const y = feet()
  spaceSigns([a.root, b.root], 175, 900)
  expect(feet()).toBeLessThan(y)
  spaceSigns([a.root], 175, 900)
  expect(feet()).toBeCloseTo(y)
  a.dispose()
  b.dispose()
})

it('keeps the bolt of a tipped sign in place through spacing and removal', () => {
  const a = make('prop.sign.gate', brokenSign('gallimimus', 'Rook', 'bowl'))
  const b = make('prop.sign.gate', 2)
  b.root.position.set(12, 0, 12)
  const p = (a.root as Mesh).geometry.getAttribute('position')
  const x = p.getX(0)
  spaceSigns([a.root, b.root], 175, 900)
  expect(p.getY(0)).toBeLessThan(0)
  expect((p.getX(0) - x) * Math.cos(-0.23) - p.getY(0) * Math.sin(-0.23)).toBeCloseTo(0)
  spaceSigns([a.root], 175, 900)
  expect(p.getY(0)).toBeCloseTo(0)
  expect(p.getX(0)).toBeCloseTo(x)
  a.dispose()
  b.dispose()
})

for (const night of [false, true])
  it('bounds all cuts in ' + (night ? 'breach' : 'builder') + ' without extra lights or shadows', () => {
    function measure(name: AssetName, variants: number[], limit: number, draws: number) {
      let faces = 0
      for (const v of variants) {
        const a = make(name, v, night)
        a.setPose('earn', 0.1)
        const count = cost(a.root)
        expect(count.calls).toBeLessThanOrEqual(draws)
        faces = Math.max(faces, count.faces)
        expect(worldLights(a.root)).toEqual([])
        a.setPose('idle', 0)
        const box = new Box3().setFromObject(a.root, true)
        box
          .getSize(new Vector3())
          .toArray()
          .forEach((d, i) => expect(d).toBeLessThanOrEqual(assetSpec(name).size[i]! + 0.005))
        if (name === 'prop.plot')
          expect(Math.max(box.max.x, box.max.z, -box.min.x, -box.min.z)).toBeLessThan((v % 10) * 12)
        a.dispose()
      }
      if (process.env.LOOK_COSTS) console.log(name, night ? 'night' : 'day', faces)
      expect(faces).toBeLessThanOrEqual(limit)
    }
    measure(
      'prop.sign.gate',
      [...residentOrder, 'mammoth' as const].flatMap((animal) =>
        [0, 1, 2, 3].map((_, i) => gateSign(animal, '88888888', i as 0 | 1 | 2 | 3)),
      ),
      night ? 644 : 478,
      night ? 1 : 2,
    )
    measure(
      'prop.sign.gate',
      residentOrder.flatMap((animal) =>
        (['path', 'bowl', 'eye', null] as const).map(need => brokenSign(animal, '88888888', need)),
      ),
      night ? 644 : 478,
      1,
    )
    measure(
      'prop.sign.scene',
      sceneTags.flatMap((tag) => [sceneBanner(tag, 1), sceneBanner(tag, 2), sceneBanner(tag, 3)]),
      1000,
      1,
    )
    measure('prop.plot', [3, 4, 5, 13, 23, 33, 43, 53, 63, 73], night ? 2147 : 2017, 2)
  })

it('submits the two elbows, quotes, stars and five rays together, or only a refusal', () => {
  const spot = { x: 12, z: 12 }
  const route = { cells: [spot, { x: 12, z: 36 }, { x: 36, z: 36 }], price: '$4M' }
  const seen = [
    { x: 36, z: 12 },
    { x: 36, z: 36 },
    { x: 12, z: 60 },
  ]
  const spoils = [
    { x: -12, z: 12 },
    { x: 12, z: -12 },
  ]
  const a = handPreview(
    { spot, seen, spoils, stars: 2, guests: -12, path: route, lane: { ...route, cells: spoils } },
    0.2,
  )
  const refused = handPreview({ spot, reason: 'WATER' }, 0.2)
  expect(cost(a.root).calls).toBe(1)
  expect((a.root as Mesh).material).toBe(lookStock('builder').stock)
  expect(cost(a.root).faces).toBeLessThan(800)
  expect(cost(refused.root).faces).toBeLessThan(100)
  a.dispose()
  refused.dispose()
})

it('prints six different impressions even with the inks covered', () => {
  const dies = parties.map(seal)
  expect(new Set(dies.map((s) => s.replace(/#[0-9a-f]{6}/gi, ''))).size).toBe(6)
  for (const svg of [
    ...dies,
    guestsMark,
    ...parties.flatMap((p) => [dater(p), stationery(p), stationery(p, true)]),
  ]) {
    expect(svg).toContain('aria-hidden="true"')
    expect(svg).not.toMatch(/<(text|image|style|use)|\bid=|href|url\(|font/i)
  }
})

it('hangs only what the round asks for, even after losing every star', () => {
  const name = '????????'
  for (const species of residentOrder) {
    const plain = gateSign(species, name, 1, false)
    expect(gateSign(species, name, 1)).toBe(gateSign(species, name, 1, true))
    const bare = make('prop.sign.gate', plain)
    const bowl = make('prop.sign.gate', gateSign(species, name, 1))
    expect(cost(bare.root).faces).toBeLessThan(cost(bowl.root).faces)
    bare.dispose()
    bowl.dispose()
    for (const [need, lack] of (['path', 'bowl', 'eye', null] as const).entries()) {
      const v = brokenSign(species, name, lack)
      expect(Number.isSafeInteger(v)).toBe(true)
      expect(readGate(v)).toEqual({ animal: species, name, stars: 0, need, pennant: lack !== null })
      const board = make('prop.sign.gate', v)
      board.setPose('earn', 0.12)
      expect(cost(board.root).calls).toBe(1)
      board.dispose()
    }
  }
})

it('dyes only the animal inside each day sign, including its smaller repair print', () => {
  const shapes = new Set<string>()
  for (const kind of [...residentOrder, 'mammoth'] as const) {
    const variants = [gateSign(kind, '88888888', 2)]
    if (kind !== 'mammoth') variants.push(brokenSign(kind, '88888888', 'bowl'))
    for (const [broken, variant] of variants.entries()) {
      const sign = make('prop.sign.gate', variant)
      sign.setPose('earn', .15)
      const board = sign.root as Mesh
      const uv = board.geometry.getAttribute('uv')
      const p = board.geometry.getAttribute('position')
      const paint = board.geometry.getAttribute('paint')
      const before = uv.array.slice()
      const costs = cost(board)
      expect(costs.faces).toBeLessThanOrEqual(broken ? 474 : 478)
      const codes = new Set<number>()
      let shape = ''
      for (const coat of Object.keys(coatInk) as Coat[]) {
        setCoat(sign, coat)
        let vertices = 0
        for (let i = 0; i < uv.count; i++) {
          if (uv.getX(i) === before[i * 2]) continue
          codes.add(uv.getX(i))
          vertices++
          const x = p.getX(i) + (broken ? 1.15 : 3.63)
          const y = p.getY(i) - (broken ? 1.04 : 1.71)
          expect(Math.hypot(x, y)).toBeLessThan(broken ? .76 : 1.46)
          // The middle band of paintedHide gets the unmodified tin colour.
          const luma = .29 * paint.getX(i) + .59 * paint.getY(i) + .12 * paint.getZ(i)
          expect(luma).toBeGreaterThanOrEqual(.3)
          expect(luma).toBeLessThan(.65)
          if (!broken && coat === 'moss') shape += x + ',' + y + ' '
        }
        expect(vertices).toBeGreaterThan(6)
        for (const flash of board.children)
          expect((flash as Mesh).geometry.getAttribute('uv').getX(0)).toBe(0)
      }
      if (!broken) shapes.add(shape)
      expect(codes.size).toBe(6)
      setCoat(sign, null)
      expect(uv.array).toEqual(before)
      expect(cost(board)).toEqual(costs)
      sign.dispose()
    }
  }
  expect(shapes.size).toBe(residentOrder.length + 1)
})
