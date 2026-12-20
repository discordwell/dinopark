import { InstancedMesh, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import type { AssetInstance } from '../../../contract/assets.ts'
import { bounds } from './measure.ts'
import { homeward, openPen, responsePiece, type ResponsePiece, type ResponseVariant } from './response/index.ts'
import { pictureShake, transferPose } from './response/transfer.ts'
import { lastPose, lastSeconds, lastWall } from './response/last.ts'
import { evacuation, orders, penHead, plate, switchPlate, switchRelease, unitCard, units } from './response/paper.ts'

it('reverses every crossing sample, keeps the picture still before .3, and continues the last pull', () => {
  for (let i = 0; i <= 128; i++) {
    const p = transferPose(i / 128)
    expect(p).toEqual(transferPose(1 - i / 128, true))
    if (i / 64 <= 0.3) expect(p.size).toBe(1)
    if (i / 64 >= 0.8 && i / 64 <= 1.4) expect(p.defocus).toBeGreaterThan(0.45)
    if (i) expect(lastPose(i / 128).pair.size).toBeLessThanOrEqual(lastPose((i - 1) / 128).pair.size)
  }
  expect(transferPose(0.55)).toMatchObject({ defocus: 1, glass: 1, fuzz: 0 })
  expect(lastPose(1).openingTime).toBeCloseTo(1.393)
  expect(lastPose(1).pair).toMatchObject({ fuzz: 0, defocus: 0, centre: 0.5 })
  expect(pictureShake(-0.1)).toBe('none')
  expect(pictureShake(0.03)).not.toBe('none')
  expect(pictureShake(0.6)).toBe('none')
})

it('keeps the day prints anonymous, distinguishes outcomes and requires a deliberate throw', () => {
  const a = { x: 53, y: 36 },
    b = { x: 189, y: 32 }
  expect(switchRelease('stun', b, b)).toBe('stun')
  expect(switchRelease('stun', a, b)).toBe('lethal')
  expect(switchRelease('lethal', b, a)).toBe('stun')
  expect(switchRelease('stun', { x: 118, y: 24 }, { x: 151, y: 29 })).toBe('stun')
  expect(switchRelease('stun', a, { x: 175, y: -3 })).toBe('stun')
  const routes = units.map((unit) => ({ unit, from: a, to: b }))
  const impressions = [
    ...units.map((u) => unitCard(u)),
    unitCard('station', 2),
    unitCard('helicopter', 4, false, true),
    evacuation(),
    evacuation(true),
    switchPlate('stun'),
    switchPlate('lethal'),
    plate(82, 'dead'),
    plate(82, 'asleep'),
    plate(82, 'loose'),
    penHead('velociraptor'),
    orders(1280, 800, routes),
  ]
  expect(new Set(impressions).size).toBe(impressions.length)
  expect(orders(1280, 800, routes.reverse())).toBe(impressions.at(-1))
  for (const print of impressions) expect(print).not.toMatch(/<text|<image|<script|href=|\bid=|NaN|Infinity/i)
})

function measure(a: AssetInstance, clip: string, t: number) {
  a.setPose(clip, t)
  const box = bounds(a.root)
  let calls = 0,
    triangles = 0,
    stencil = 0
  a.root.traverseVisible((part) => {
    if (!(part instanceof Mesh)) return
    const count = part instanceof InstancedMesh ? part.count : 1
    calls++
    triangles += (part.geometry.getAttribute('position').count * count) / 3
    stencil += ((part.geometry.userData.casts ?? 0) * count) / 3
  })
  return { calls, triangles, stencil, box }
}

function sample(name: string, a: AssetInstance) {
  const peak = new Vector3()
  let calls = 0,
    faces = 0,
    stencil = 0
  for (const clip of a.clips.length ? a.clips : ['']) {
    const duration = a.clipLength(clip)
    if (clip) expect(duration).toBeGreaterThan(0)
    const poses = Array.from({ length: clip ? 25 : 1 }, (_, i) => measure(a, clip, (duration * i) / 24))
    for (const p of poses) {
      if (p.calls === 0) {
        expect(clip).toBe('fall')
        continue
      }
      const size = p.box.getSize(new Vector3())
      peak.max(size)
      calls = Math.max(calls, p.calls)
      faces = Math.max(faces, p.triangles)
      stencil = Math.max(stencil, p.stencil)
    }
    expect(measure(a, clip, 0)).toEqual(poses[0])
  }
  expect(peak.toArray().every((n) => n > 0 && Number.isFinite(n))).toBe(true)
  expect(calls).toBeLessThan(40)
  expect(faces + stencil).toBeLessThan(18000)
  if (process.env.RESPONSE_MEASURE)
    console.log(
      name,
      peak
        .toArray()
        .map((n) => Math.ceil(n * 10) / 10)
        .join('×'),
      faces,
      calls,
      stencil,
    )
  a.dispose()
}

it('restores visible meshes and metre bounds on reverse seeks and stays within single-piece costs', () => {
  const examples: [ResponsePiece, ResponseVariant?][] = [
    ['keepers'],
    ['truck'],
    ['truck', { count: 2 }],
    ['team'],
    ['team', { count: 2 }],
    ['helicopter'],
    ['helicopter', { storm: true }],
    ['van'],
    ['tracks'],
    ['gates'],
    ['helipad'],
    ['aviary'],
    ['hatchery'],
    ['helipad', { far: true }],
    ['aviary', { far: true }],
    ['hatchery', { far: true }],
    ['aviary', { torn: true }],
  ]
  for (let i = 0; i < 12; i++) examples.push(['guest', { outfit: i }])
  for (const [key, v] of examples) sample(key + JSON.stringify(v ?? {}), responsePiece(key, v))
  sample('openPen', openPen('velociraptor', 'grass'))
  sample('carry', homeward('velociraptor', 'carry', 'rust'))
  sample('lead', homeward('triceratops', 'lead'))
  const wall = lastWall()
  expect(wall.clipLength('pull')).toBe(lastSeconds)
  sample('lastWall', wall)
})
