import { expect, it } from 'vitest'
import { Group, Mesh, Vector3, PerspectiveCamera, Raycaster } from 'three'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { bearingShapes } from './pencil.ts'
import { issue, checkpointEye } from './pistol.ts'
import { shadowPass } from './shadows.ts'

function mounted(name: AssetName, variant = 0) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  new Group().add(a.root)
  return a
}
it('projects the estimated sector and circle as ground distances through the same rotated anisotropic crop', () => {
  const project = (x: number, z: number) => [19 + 0.2 * (x - z), 31 + 0.1 * (x + z)] as const
  for (const [radius, halfAngle] of [
    [60, 90],
    [12, 30],
    [3, 8],
  ] as const) {
    const yaw = 1.41,
      b = { x: 31, z: 24, radius, halfAngle, yaw }
    // Map night round three (R205): the circle (no smaller than the kit's least) and the fan's band on the ground's rays.
    const { centre, disc, beam, edges } = bearingShapes(project, b)
    expect(centre).toEqual(project(31, 24))
    const unproject = ([u, v]: readonly number[]) => {
      const a = (u! - centre[0]) * 2.5,
        d = (v! - centre[1]) * 5
      return [d + a, d - a] as const
    }
    const drawn = Math.hypot(...unproject(disc[0]!))
    expect(drawn).toBeGreaterThanOrEqual(radius - 1e-9)
    for (const p of disc) expect(Math.hypot(...unproject(p))).toBeCloseTo(drawn, 8)
    for (const p of beam) expect(Math.hypot(...unproject(p))).toBeGreaterThan(drawn)
    // Each side of the band on one ground ray, as wide as the fan or wider (vague, never wrong).
    edges.forEach((edge, i) => {
      const [inner, outer] = edge.map((p) => {
        const [x, z] = unproject(p)
        return Math.atan2(-x, -z) - yaw
      })
      expect(outer).toBeCloseTo(inner!, 8)
      expect((2 * i - 1) * inner!).toBeGreaterThanOrEqual((halfAngle * Math.PI) / 180 - 1e-9)
    })
  }
})
it('flashes once, cycles, locks on the last shot and rewinds', () => {
  for (const variant of [0, 1]) {
    const a = mounted('fp.pistol', variant)
    const slide = a.root.getObjectByName('slide')!,
      flash = a.root.getObjectByName('flash')!
    for (const t of [0, 0.03, 0.37, 0]) {
      a.setPose('fire', t)
      expect(flash.visible).toBe(t === 0)
      expect(a.root.userData.lights.length).toBe(Number(t === 0))
      expect(slide.position.z).toBe(t === 0.37 && !variant ? 0 : 0.066)
    }
    a.setPose('empty', 0)
    expect(slide.position.z).toBe(0.066)
    expect(flash.visible).toBe(false)
    a.dispose()
  }
})
it('keeps the eye roots fixed and hands each issue pose to the live carry', () => {
  expect(checkpointEye('takePistol', issue.takePistol)).toEqual(checkpointEye('takeMap', 0))
  for (const [name, variant, clip, at] of [
    ['fp.pistol', 0, 'takePistol', 0],
    ['fp.hands', 4, 'takePistol', 0],
    ['fp.map', 1, 'takeMap', 0.5],
  ] as const) {
    const a = mounted(name, variant)
    const sample = (c: string, t: number) => {
      a.setPose(c, t)
      a.root.updateMatrixWorld(true)
      expect(a.root.position.length()).toBe(0)
      const points: number[] = []
      a.root.traverseVisible((o) => {
        if (!(o instanceof Mesh)) return
        const pos = o.geometry.getAttribute('position')
        const p = new Vector3()
        for (let i = 0; i < pos.count; i++)
          points.push(
            ...p
              .fromBufferAttribute(pos, i)
              .applyMatrix4(o.matrixWorld)
              .toArray()
              .map((n) => Math.round(n * 1e6)),
          )
      })
      return points
    }
    const idle = sample('idle', at),
      start = sample(clip, 0)
    expect(start).not.toEqual(idle)
    expect(sample(clip, issue[clip])).toEqual(idle)
    expect(sample(clip, 0)).toEqual(start)
    expect(sample('idle', at)).toEqual(idle)
    a.dispose()
  }
})

it('keeps each pickup in the frame, including the exchange from gun to paper', () => {
  const hands = mounted('fp.hands', 4),
    pistol = mounted('fp.pistol'),
    map = mounted('fp.map', 1)
  const camera = new PerspectiveCamera(52, 16 / 9, 0.09, 34)
  const point = new Vector3()
  const onScreen = (asset: typeof hands, fingersOnly = false) => {
    let count = 0
    asset.root.updateMatrixWorld(true)
    asset.root.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return
      const pos = o.geometry.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i)
        if (fingersOnly && Math.abs(point.z) < 0.012) continue
        point.applyMatrix4(o.matrixWorld).project(camera)
        if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1) count++
      }
    })
    return count
  }
  for (const clip of ['takePistol', 'takeMap'] as const) {
    for (let frame = 0; frame <= 45; frame++) {
      const t = frame / 30
      hands.setPose(clip, t)
      pistol.setPose(clip, t)
      map.setPose('takeMap', t)
      const visible = onScreen(hands) + (clip === 'takeMap' ? onScreen(map, true) : onScreen(pistol))
      expect(visible, clip + ' ' + frame).toBeGreaterThan(25)
    }
  }
  for (let frame = 0; frame <= 30; frame++) {
    const t = frame / 60
    const drop = Math.min(issue.lower, Math.max(0, t - 0.1))
    hands.setPose('lower', drop)
    pistol.setPose('lower', drop)
    map.setPose('idle', t)
    const visible = onScreen(hands) + onScreen(pistol) + onScreen(map, true)
    expect(visible, 'lift ' + frame).toBeGreaterThan(25)
  }
  for (const clip of ['idle', 'walk', 'run', 'aim', 'fire', 'empty']) {
    for (let frame = 0; frame <= 30; frame++) {
      const t = (pistol.clipLength(clip) * frame) / 30
      hands.setPose(clip, t)
      pistol.setPose(clip, t)
      expect(onScreen(pistol), clip + ' ' + frame).toBeGreaterThan(25)
      expect(onScreen(hands), clip + ' ' + frame).toBeGreaterThan(25)
    }
  }
  for (const asset of [hands, pistol, map]) asset.dispose()
})

it('seals the road across the full opening and draws both leaves past the jambs on either look', () => {
  for (const [look, variant] of [
    ['builder', 0],
    ['builder', 81],
    ['breach', 0],
  ] as const) {
    const a = getAsset('gate.containment', assetSpec('gate.containment').size, variant, look)
    for (const clip of ['closed', 'open', 'closed']) {
      a.setPose(clip, 0)
      a.root.updateMatrixWorld(true)
      const meshes: Mesh[] = []
      a.root.traverseVisible((o) => {
        if (o instanceof Mesh) meshes.push(o)
      })
      expect(meshes).toHaveLength(1)
      for (const x of [-5.24, -3.5, 0, 3.5, 5.24])
        for (const y of [0.06, 1.65, 4.9, 6.28]) {
          const ray = new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1), 0, 6)
          expect(ray.intersectObjects(meshes, false).length > 0, [clip, x, y].join(' ')).toBe(clip === 'closed')
        }
    }
    a.dispose()
  }
})

it('fits the distant day pair and its stencil into the remaining 400 triangles of the staffed survey', () => {
  for (const open of [false, true]) {
    let total = 0
    for (const name of ['station.checkpoint', 'gate.containment'] as const) {
      const a = getAsset(name, assetSpec(name).size, 81, 'builder')
      if (name === 'gate.containment') a.setPose(open ? 'open' : 'closed', 0)
      const pass = shadowPass([a.root])
      const stencil = pass.mesh.geometry.getAttribute('position').count / 3
      let faces = 0,
        calls = 0
      a.root.traverseVisible((o) => {
        if (!(o instanceof Mesh)) return
        faces += o.geometry.getAttribute('position').count / 3
        calls++
      })
      expect(calls).toBe(1)
      expect(stencil).toBeGreaterThan(0)
      if (process.env.LOOK_COSTS) console.log(name, 81, open, faces, stencil)
      total += faces + stencil
      pass.dispose()
      a.dispose()
    }
    expect(total).toBeLessThanOrEqual(400)
  }
})

it('bounds the visible costs on foot, including the flash and the independent map grips', () => {
  for (const [name, variant, clip, t, limit, calls, lights] of [
    ['fp.pistol', 0, 'idle', 0, 626, 2, 0],
    ['fp.pistol', 1, 'fire', 0, 650, 3, 1],
    ['fp.hands', 4, 'takePistol', 0.4, 809, 2, 0],
    ['fp.hands', 6, 'idle', 0, 809, 2, 0],
    ['fp.map', 1, 'takeMap', 0.82, 472, 2, 0],
    ['station.checkpoint', 0, '', 0, 784, 1, 1],
    ['vehicle.helicopter-wreck', 0, '', 0, 1458, 1, 0],
    ['vehicle.helicopter-wreck', 1, '', 0, 1458, 1, 0],
    // 331: GATE stands on its bare walls, 300 triangles.
    ['gate.containment', 0, 'closed', 0, 1276, 1, 0],
    // R214 (2026-12-21): open, two lamps under its lintel light the way through (gateOpen.test.ts).
    ['gate.containment', 0, 'open', 0, 1276, 1, 2],
  ] as const) {
    const a = mounted(name, variant)
    if (clip) a.setPose(clip, t)
    let triangles = 0,
      draws = 0
    a.root.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return
      triangles += o.geometry.getAttribute('position').count / 3
      draws++
    })
    if (process.env.LOOK_COSTS) console.log(name, variant, clip, t, triangles, draws)
    expect(triangles, name).toBeGreaterThan(0)
    expect(triangles, name).toBeLessThanOrEqual(limit)
    expect(draws, name).toBe(calls)
    expect(a.root.userData.lights?.length ?? 0, name).toBe(lights)
    a.dispose()
  }
})
