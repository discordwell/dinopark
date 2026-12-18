import { Box3, InstancedMesh, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { EntityView } from '../../../contract/view.ts'
import { penId } from '../../../core/ids.ts'
import { getAsset } from '../../registry.ts'
import { escapeBay, loosePieces, type DayLoose, type DayOrder } from './day-loose.ts'
import { escapeWalks, scatterGuests } from './scatter.ts'
import { shadowPass } from './shadows.ts'

const point = (x: number, z: number) => ({ x, y: 0, z })
const at = point(12, 12)
const alarm: DayLoose = {
  key: 'out',
  species: 'velociraptor',
  exit: { x: 12, z: 0, facing: 0 },
  at,
  halfHeight: 40,
  seconds: 1.14,
}
const order: DayOrder = {
  route: Array.from({ length: 7 }, (_, i) => point(-132 + i * 24, 12)),
  progress: 1,
  seconds: 0.4,
  rounds: 'stun',
  member: 1,
}

it('opens the actual gate or cuts one whole bay out of the correct long span, reversibly', () => {
  const pen = { pen: penId(3) }
  const gate: EntityView = {
    key: 'pen:3:gate',
    asset: 'gate.pen',
    variant: 4,
    at: point(12, 0),
    facing: 0,
    length: null,
    scale: 1,
    clip: 'closed',
    clipTime: 0,
    tint: 'none',
  }
  const fence: EntityView = {
    ...gate,
    asset: 'fence.wire',
    key: 'pen:3:fence:south:b',
    at: point(44, 0),
    length: 56,
    clip: null,
  }
  const original = [gate, fence]
  const opened = escapeBay(original, pen, at)
  expect(opened.pieces[0]).toMatchObject({ clip: 'open', variant: 4 })
  expect(opened.pieces[1]).toBe(fence)
  const cut = escapeBay(original, pen, point(36, 12))
  expect(cut.exit).toEqual({ x: 36, z: 0, facing: 0 })
  expect(cut.pieces.map((e) => [e.asset, e.at.x, e.length])).toEqual([
    ['gate.pen', 12, null],
    ['fence.wire', 24, 16],
    ['fence.broken', 36, null],
    ['fence.wire', 56, 32],
  ])
  expect(original).toHaveLength(2)
  expect(gate.clip).toBe('closed')
  const east = { ...fence, at: point(0, 44), facing: Math.PI / 2 }
  expect(escapeBay([east], pen, point(12, 36)).exit.z).toBeCloseTo(36)
})

it('clears the opening locally, turns the runners with the walk and leaves its other end untouched', () => {
  const paths = escapeWalks([{ points: [point(-72, 0), point(0, 0), point(12, 0), point(12, 60)] }])
  const guests = [-8, 5, 22, -68].map((x, i) => ({ x, z: 1, variant: i, clip: 'wave' as const, facing: 0 }))
  const here = point(0, 0)
  expect(scatterGuests(guests, paths, here, 0)).toEqual(guests)
  const frame = scatterGuests(guests, paths, here, 0.9)
  expect(frame[0]!.x).toBeLessThan(-8)
  expect(frame[0]!.facing).toBeCloseTo(-Math.PI / 2)
  expect(frame[1]).toMatchObject({ clip: 'flee', facing: 0, x: 11 })
  expect(frame[1]!.z).toBeGreaterThan(2)
  expect(frame[3]).toBe(guests[3])
  expect(frame.map((p) => p.variant)).toEqual([0, 1, 2, 3])
  expect(scatterGuests(guests, paths, here, 3, point(-68, 0))[3]!.z).toBeGreaterThan(3)
  expect(scatterGuests(guests, paths, here, 0.9)).toEqual(frame)
  // A closed walk has no dead end at the survey's first point.
  const loop = escapeWalks([{ points: [here, point(48, 0), point(48, 48), point(0, 48), here] }])
  const [turn] = scatterGuests([guests[1]!], loop, point(12, 0), 1)
  expect(turn!.clip).toBe('flee')
  expect(turn!.z).toBeGreaterThan(5)
  expect(turn!.facing).toBeCloseTo(0)
})

it('stages eight distinct occupants around the alarm at both lenses, with staggered packs', () => {
  const counts = {
    velociraptor: 3,
    compy: 5,
    gallimimus: 3,
    dilophosaurus: 3,
    triceratops: 1,
    tyrannosaurus: 1,
    diplodocus: 1,
    stegosaurus: 1,
  }
  for (const halfHeight of [40, 60])
    for (const species of Object.keys(counts) as (keyof typeof counts)[]) {
      const input = { ...alarm, species, halfHeight }
      const run = loosePieces(input)
      const runners = run.pieces.filter((e) => e.asset.startsWith('animal.'))
      expect(runners).toHaveLength(counts[species])
      expect(new Set(runners.map((e) => e.clipTime)).size).toBe(counts[species])
      for (const e of runners) {
        expect(e.at.z).toBeGreaterThan(0)
        expect(['charge', 'run']).toContain(e.clip)
        expect((assetSpec(e.asset).size[2] * e.scale * 450) / halfHeight).toBeGreaterThan(48)
      }
      expect(run.pieces.find((e) => e.key === 'out:kerb')!.at).toMatchObject(run.centre)
      expect(run.pieces.some((e) => e.asset === 'fx.dust')).toBe(true)
      expect(loosePieces({ ...input, seconds: 1.8 }).pieces.some((e) => e.clip === 'warn')).toBe(true)
      expect(loosePieces(input)).toEqual(run)
    }
})

it('shows the real head start exactly once, then shows the team and its actual outcome', () => {
  const sample = (o: DayOrder) =>
    loosePieces({ ...alarm, order: o, seconds: 7.14 + (o.result?.seconds ?? 0) })
  const early = sample({ ...order, early: { center: point(-72, 72), cells: 3 } })
  const van = (f: typeof early) => f.pieces.find((e) => e.asset === 'prop.jeep')!
  expect(van(early).at.x - van(sample(order)).at.x).toBeCloseTo(72, 0)
  expect(early.pieces.filter((e) => e.key.startsWith('out:call:'))).toHaveLength(3)
  const arrival = { ...order, progress: 6, seconds: 6 }
  expect(sample(arrival).pieces.find((e) => e.asset === 'person.detail')?.variant).toBe(7)
  const rescue = sample({ ...arrival, result: { seconds: 1.93, injured: true } })
  expect(rescue.centre.z).toBeLessThan(0)
  expect(rescue.pieces.some((e) => e.clip === 'stunned')).toBe(true)
  expect(rescue.pieces.find((e) => e.key === 'out:shield')?.variant).toBe(13)
  expect(rescue.pieces.find((e) => e.key === 'out:patient')?.clip).toBe('wait')
  const lethal = sample({
    ...arrival,
    member: null,
    rounds: 'lethal',
    result: { seconds: 1.5, injured: false },
  })
  expect(lethal.pieces.some((e) => e.asset.startsWith('animal.') || e.asset === 'person.detail')).toBe(false)
  expect(lethal.pieces.some((e) => e.key === 'out:loss')).toBe(true)
  expect(sample({ ...arrival, result: { seconds: 2.4, injured: false } }).pieces).toHaveLength(0)
})

it('departs on the side apron even on a single edge and parks immediately on a short watched trip', () => {
  const car = (route: DayOrder['route'], progress: number, early?: DayOrder['early']) =>
    loosePieces({ ...alarm, order: { ...order, route, progress, early } }).pieces.find(
      (e) => e.asset === 'prop.jeep',
    )!
  for (const station of [point(-12, 12), point(36, 12), point(12, -12), point(12, 36)]) {
    const route = [station, at]
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      const p = car(route, u).at
      expect(Math.abs(p.z - station.z) > 8 || p.x < station.x - 7 || p.x > station.x + 10).toBe(true)
    }
    expect(car(route, 0, { center: at, cells: 3 }).at).toEqual(car(route, 1).at)
  }
  expect(car([at], 0).at.x).toBeCloseTo(at.x - 8.16)
  const east = [point(-36, 12), point(-12, 12), at]
  expect(car(east, 0.5).at.z).toBeGreaterThan(20)
  expect(car(east, 1).at.x).toBeCloseTo(-12)
  const instant = loosePieces({
    ...alarm,
    order: {
      ...order,
      route: east,
      progress: 0,
      early: { center: point(-36, 60), cells: 3 },
      result: { seconds: 0.4, injured: false },
    },
  })
  expect(instant.pieces.some((e) => e.key === 'out:call:0')).toBe(true)
  expect(instant.pieces.some((e) => e.key === 'out:safe')).toBe(true)
})

it('keeps the new variants inside their original material, volume and cost limits', () => {
  const check = (name: AssetName, variant: number, limit: number, drawLimit: number) => {
    const spec = assetSpec(name)
    const model = getAsset(name, spec.size, variant, 'builder')
    const box = new Box3().setFromObject(model.root, true)
    const span = box.getSize(new Vector3()).toArray()
    span.forEach((v, i) => expect(v, name + ' ' + variant).toBeLessThanOrEqual(spec.size[i]! + 0.005))
    let calls = 0,
      triangles = 0
    model.root.traverseVisible((node) => {
      if (!(node instanceof Mesh)) return
      calls++
      triangles +=
        (node.geometry.getAttribute('position').count / 3) * (node instanceof InstancedMesh ? node.count : 1)
    })
    const shadow = shadowPass([model.root])
    expect(shadow.mesh.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(
      name === 'person.detail' ? 76 : 0,
    )
    shadow.dispose()
    expect(calls).toBe(drawLimit)
    expect(triangles).toBeLessThanOrEqual(limit)
    model.dispose()
  }
  for (let i = 1; i <= 5; i++) check('marker.incident', i, 336, 1)
  for (let i = 1; i <= 17; i++) if (i !== 5) check('marker.team', i, 112, 1)
  for (let i = 6; i <= 11; i++) check('person.detail', i, 1354, 7)
})
