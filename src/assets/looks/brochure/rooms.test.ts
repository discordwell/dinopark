import { expect, it } from 'vitest'
import { InstancedMesh, Mesh, Object3D, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { batchCopies, hatchSight, dartAdvance, flankDarts, shadowPass, worldLights, penPlateVariant } from './index.ts'
import { PLATES } from '../../../core/view/roomPieces.ts'
import { bounds } from './measure.ts'
import { ROOM_ART } from '../../../core/data/roomArt.ts'
import { gateVariant } from '../../../core/data/hubs.ts'
import { JOURNEY } from '../../../core/data/journey.ts'
import { ZONE_NAME } from '../../../core/data/squares.ts'
import { ALONG } from './assets/keeper.along.ts'

function make(name: AssetName, v = 0, day = false) {
  return getAsset(name, assetSpec(name).size, v, day ? 'builder' : 'breach')
}
function count(root: Object3D) {
  let faces = 0,
    calls = 0
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    faces += (o.geometry.getAttribute('position').count / 3) * (o instanceof InstancedMesh ? o.count : 1)
    calls++
  })
  return [faces, calls, worldLights(root).length] as const
}

it('a pen\'s plate below is the one the kit prints on its gate', () => {
  expect(PLATES.map((species) => penPlateVariant(species) - 200)).toEqual(PLATES.map((_, i) => i))
})

it('keeps every piece of the keeper area within its budget, whatever it shows', () => {
  expect(ALONG).toBe(ROOM_ART.along.animals + ROOM_ART.along.keepers)
  for (const [name, variants, faces, calls, lights] of [
    ['keeper.tunnel', [0, 1, 652, 653, 4, 5, 656], 870, 1, 0],
    ['keeper.corner', [0, 651], 400, 1, 0],
    ['keeper.lamp', [0, 1], 220, 1, 1],
    ['keeper.lamp', [2], 230, 1, 0],
    // What stands along one tunnel and no other: two of them have a lamp of their own.
    ['keeper.along', Array.from({ length: ALONG }, (_, i) => i).filter((i) => !(ROOM_ART.along.lit as readonly number[]).includes(i)), 900, 1, 0],
    ['keeper.along', ROOM_ART.along.lit, 900, 1, 1],
    ['keeper.shaft', [1850], 1100, 1, 1],
    ['keeper.door', [1840], 1100, 4, 1],
    ['keeper.hall', [0], 2200, 1, 6],
    ['keeper.wall', [0, 1, 2, 3, 4], 220, 1, 0],
    // R447: with the little gate's slats and leaves, the picture's three rows, and what flies as the wires come out. The dearest: twenty zones, of every kind.
    ['keeper.terminal', [0, gateVariant({ held: ['The landing', 'Stables', 'Zoo', 'Zoo 2'], own: 0, wet: false }), gateVariant({ held: Array.from({ length: JOURNEY.areas }, () => 'W'.repeat(ZONE_NAME)), own: 2, wet: true })], 4200, 15, 1],
    // Whose room it is (src/core/view/roomDress.ts): the bay's hunter on its table is the dearest of them.
    // R389: with the winch of its sling on this side of the glass. 548: and lids to its eyes.
    ['keeper.bay', [0], 3440, 11, 2],
    ['keeper.bay', [2], 3500, 9, 2],
    ['keeper.bay', [3], 3300, 8, 2],
    ['keeper.bay', [1, 4], 3300, 8, 1],
    ['keeper.rack', [0, 1, 2, 3, 4], 1700, 1, 1],
    ['keeper.board', [0, 2840], 210, 2, 0],
    ['keeper.bench', [0, 1, 2, 3, 4], 1500, 1, 1],
    ['keeper.lockers', [0, 1, 2, 3, 4], 1200, 1, 0],
    ['keeper.stores', [0, 1, 2, 3, 4], 900, 1, 0],
    ['keeper.trolley', [0, 1, 2, 3, 4], 900, 1, 0],
    ['keeper.bed', [0], 400, 1, 0],
  ] as const) for (const v of variants) {
    const a = make(name, v)
    const cost = count(a.root)
    if (process.env.LOOK_COSTS) console.log(name, v, cost)
    if (process.env.LOOK_COSTS) continue
    expect(cost[0], `${name} ${v} triangles`).toBeLessThanOrEqual(faces)
    expect(cost[1], `${name} ${v} draws`).toBeLessThanOrEqual(calls)
    expect(cost[2], `${name} ${v} lamps`).toBe(lights)
    a.dispose()
  }
})

// The step-mode walk, 2026-12-20 (frames 241, 244): the wheel let go at half its turn looked as it did untouched. 
it('a kept turn shows: the wheel stands at an angle of its own for every share', () => {
  for (const [name, clip] of [['zone.hatch', 'turn']] as const) {
    const a = make(name)
    const places = [0, 0.125, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1].map((t) => {
      a.setPose(clip, t)
      a.root.updateMatrixWorld(true)
      const all: number[] = []
      a.root.traverse((o) => { if (o instanceof Mesh) all.push(...o.matrixWorld.elements) })
      return all
    })
    for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
      const moved = Math.hypot(...places[i]!.map((x, k) => x - places[j]![k]!))
      expect(moved, `${name} ${i} against ${j}`).toBeGreaterThan(0.1)
    }
    a.dispose()
  }
})

it('keeps the crossing and the exterior within separate budgets', () => {
  const scene = [
    ['zone.floor', 1],
    ['zone.wall', 16],
    ['zone.mouth', 3],
    ['zone.ladder', 3],
    ['zone.panel', 1],
    ['zone.rack', 1],
    ['zone.bay', 1],
    ['zone.hatch', 1],
    ['gate.wicket', 1],
    ['prop.mast', 1],
    ['fp.dart', 1],
    ['fp.hands', 1],
  ] as const
  const totals = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (const [i, [name, n]] of scene.entries()) {
    const a = make(name, name === 'fp.hands' ? 8 : 0)
    if (name === 'gate.wicket') a.setPose('bent', 0)
    const cost = count(a.root)
    if (name === 'zone.hatch') expect(cost[0]).toBeLessThanOrEqual(1600)
    if (name === 'gate.wicket') {
      a.setPose('closed', 0)
      expect(count(a.root)).toEqual(cost)
      if (process.env.LOOK_COSTS) console.log('gate closed', count(a.root))
    }
    if (name === 'zone.panel') {
      a.setPose('dead', 0)
      expect(count(a.root)).toEqual([392, 2, 0])
    }
    const total = totals[i < 7 ? 0 : i < 10 ? 1 : 2]!
    cost.forEach((v, j) => (total[j] = total[j]! + n * v))
    if (process.env.LOOK_COSTS) console.log(name, n, cost)
    a.dispose()
  }
  if (process.env.LOOK_COSTS) console.log('crossing, pen and held', totals)
  for (let v = 1; v <= 4; v++) {
    const port = make('zone.hatch', v)
    expect(count(port.root)).toEqual([[1495, 1497, 1504, 1476][v - 1], 3, 1])
    if (process.env.LOOK_COSTS) console.log('glass', v, count(port.root))
    port.dispose()
  }
  expect(totals).toEqual([
    [8730, 35, 16],
    [2783, 6, 1],
    [2047, 6, 0],
  ])
  const copies = ['zone.wall', 'zone.ladder'].flatMap((key, i) =>
    Array.from({ length: i ? 3 : 16 }, () => ({ key, asset: make(key as AssetName) })),
  )
  const batch = batchCopies(copies)
  expect(count(batch.root)).toEqual([2700, 2, 0])
  batch.dispose()
  copies.forEach((c) => c.asset.dispose())
  for (const v of [0, 81, 82]) {
    const mast = make('prop.mast', v, true)
    const pass = shadowPass([mast.root])
    if (process.env.LOOK_COSTS) console.log('day', v, count(mast.root), count(pass.mesh))
    expect(count(mast.root)[0]).toBeLessThanOrEqual(v ? 12 : 350)
    pass.dispose()
    mast.dispose()
  }
})

it('keeps the six cartridges, the gun and both flares independent on a partially emptied rack', () => {
  function stock(variant: number) {
    const a = make('zone.rack', variant)
    const [triangles, calls, lamps] = count(a.root)
    expect([calls, lamps]).toEqual([1, 1])
    a.dispose()
    return triangles
  }
  const full = stock(0)
  expect(stock(1 + 6)).toBe(full)
  const flare = full - stock(1 + 6 + 16)
  expect(flare).toBeGreaterThan(0)
  for (let n = 0; n <= 6; n++) {
    const left = full - (6 - n) * 56
    expect(stock(1 + n)).toBe(left)
    expect(stock(1 + n + 32)).toBe(left - flare)
    expect(stock(1 + n + 8 + 16 + 32)).toBe(left - (429 - 56) - 2 * flare)
  }
})

it('holds the latch and only kills the alarm at full throw', () => {
  const a = make('zone.hatch')
  const hinge = a.root.children[0]!,
    wheel = hinge.children[0]!
  a.setPose('turn', 0.5)
  const mid = wheel.quaternion.clone()
  a.setPose('open', hatchSight.listen)
  const angle = hinge.rotation.x
  a.setPose('open', 1)
  expect(hinge.rotation.x).toBeLessThan(-1)
  a.setPose('turn', 0.5)
  expect(wheel.quaternion.equals(mid)).toBe(true)
  expect(2 * Math.sin(hinge.rotation.x - angle)).toBeCloseTo(0.114, 2)
  const panel = make('zone.panel')
  for (const t of [1, 0.99, 0, 1]) {
    panel.setPose('hold', t)
    expect(worldLights(panel.root).length).toBe(t < 1 ? 1 : 0)
  }
  a.dispose()
  panel.dispose()
})

it('contains the whole breathing patient', () => {
  const a = make('zone.bay')
  const patient = a.root.children[0]!
  for (let f = 0; f <= 75; f++) {
    a.setPose('idle', f / 30)
    const box = bounds(patient)
    if (!f && process.env.LOOK_COSTS) console.log('patient', box)
    expect(box.min.y).toBeCloseTo(0.47)
    expect(box.min.z).toBeGreaterThan(-2.86)
    expect(box.max.z).toBeLessThan(2.8)
  }
  a.dispose()
})

for (const name of [
  'animal.velociraptor',
  'animal.dilophosaurus',
  'animal.triceratops',
  'animal.stegosaurus',
  'animal.diplodocus',
  'animal.apex',
] as const)
  it(name + ' carries the dose on its ribs and keeps breathing or moving', () => {
    const a = make(name)
    const small = name === 'animal.velociraptor' || name === 'animal.dilophosaurus'
    const before = count(a.root)
    flankDarts(a, name, small ? 1 : 3, -1)
    const shot = a.root.getObjectByName('darts')!
    const cost = count(a.root)
    if (process.env.LOOK_COSTS) console.log(name, cost)
    expect(cost[1] - before[1]).toBe(1)
    expect(cost[0] - before[0]).toBe((small ? 1 : 3) * 56)
    const clip = small ? 'sleep' : 'stumble'
    const point = new Vector3()
    let low = Infinity,
      high = -Infinity
    for (let f = 0; f <= 40; f++) {
      a.setPose(clip, (a.clipLength(clip) * f) / 40)
      const y = shot.getWorldPosition(point).y
      low = Math.min(low, y)
      high = Math.max(high, y)
      expect(bounds(a.root).min.y).toBeCloseTo(0)
    }
    expect(high - low).toBeGreaterThan(0.04)
    if (small) {
      expect(dartAdvance(name, 4)).toBe(name === 'animal.velociraptor' ? 21 : 18)
      a.setPose('dartFall', 4)
      const end = shot.getWorldPosition(new Vector3())
      a.setPose('sleep', 0)
      expect(shot.getWorldPosition(point).distanceTo(end)).toBeLessThan(1e-6)
    }
    flankDarts(a, name, 0, -1)
    expect(count(a.root)).toEqual(before)
    a.dispose()
  })

it('opens away from the walker on both approaches and leaves a passable opening after a breakout', () => {
  const a = make('gate.wicket', 205)
  const [leaf, bent] = a.root.children
  for (const sign of [1, -1]) {
    a.root.userData.swing = sign
    a.setPose('open', 0.6)
    const b = bounds(leaf!)
    expect(b.max.x).toBeLessThan(-0.5)
    expect(sign > 0 ? b.max.z : -b.min.z).toBeGreaterThan(1.5)
    a.setPose('closed', 0)
    expect(bounds(leaf!).max.x).toBeGreaterThan(0.7)
    a.setPose('bent', 0)
    expect(leaf!.visible).toBe(false)
    expect(bent!.visible).toBe(true)
  }
  a.dispose()
})

it('matches the two wrists to every dart pose, including a last round without a reload', () => {
  for (const last of [0, 1]) {
    const hand = make('fp.hands', 8 + last),
      tool = make('fp.dart', last)
    const eye = new Object3D()
    eye.add(hand.root, tool.root)
    for (const clip of tool.clips) expect(hand.clipLength(clip)).toBe(tool.clipLength(clip))
    for (const t of [0, 0.53, 1.1, 2, 0]) {
      hand.setPose('fire', t)
      tool.setPose('fire', t)
      expect(count(tool.root)[1]).toBe(!last && t >= 0.47 ? 2 : 1)
      expect(count(hand.root)[1]).toBe(4)
    }
    hand.dispose()
    tool.dispose()
  }
})
