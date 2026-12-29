import { Box3, Mesh, PerspectiveCamera, Raycaster, Triangle, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { Cut, lookStock, tile, worldLights } from './index.ts'
import { NIGHT_PRINT } from '../../../core/data/look.ts'
import { OWN_CYPRESS, OWN_SOLIDS } from '../../../core/data/ownNight.ts'
import { PROWLERS } from '../../../core/data/prowl.ts'
import { garden } from './garden/hand.ts'
import { habitats, rosette } from './habitat.ts'

function specimen(name: AssetName, variant = 0) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  function parts(clip: string, time = 0) {
    a.setPose(clip, time)
    a.root.updateMatrixWorld()
    const visible: Mesh[] = []
    a.root.traverseVisible(o => { if (o instanceof Mesh) visible.push(o) })
    return visible
  }
  return { ...a, parts }
}

function triangles(meshes: Mesh[]) {
  return meshes.reduce((t, m) => t + m.geometry.getAttribute('position').count/3, 0)
}

it('keeps the flowering silhouette low at the largest understorey scale', () => {
  for (const name of ['plant.heliconia', 'plant.rosette'] as const) for (let v = 0; v < 6; v++) {
    const a = specimen(name, v)
    const size = new Box3().setFromObject(a.root, true).getSize(new Vector3())
    expect(size.y * 1.1).toBeLessThan(1.1)
    expect(Math.min(size.x, size.z)).toBeGreaterThan(1.4*size.y)
    expect(triangles(a.parts(''))).toBeLessThanOrEqual(name === 'plant.rosette' ? 80 : 466)
    a.dispose()
  }
  const bed = new Cut(lookStock('breach'))
  bed.at([0,.028,0], 0, () => rosette(bed, habitats.dilophosaurus, true), 1.4)
  const plant = bed.finish(false)
  const paint = plant.geometry.getAttribute('paint')
  for (let i = 0; i < paint.count; i++) expect(paint.getW(i)).toBe(tile.garden)
  expect(triangles([plant])).toBe(31)
  plant.geometry.dispose()
})

it('roots the wide parts of the night clumps and keeps the longest leaves low', () => {
  for (const name of ['plant.heliconia','plant.rosette'] as const) for (let v = 0; v < 6; v++) {
    const a = specimen(name, v)
    const p = a.parts('')[0]!.geometry.getAttribute('position')
    const toe = new Box3(), crown = new Box3()
    for (let i = 0; i < p.count; i++) {
      const v = new Vector3().fromBufferAttribute(p, i)
      if (v.y === 0) toe.expandByPoint(v)
      if (v.y > .6) crown.expandByPoint(v)
    }
    expect(crown.isEmpty()).toBe(false)
    for (const axis of ['x','z'] as const) {
      expect(crown.min[axis]).toBeGreaterThan(toe.min[axis])
      expect(crown.max[axis]).toBeLessThan(toe.max[axis])
    }
    expect(p.count/3).toBeLessThanOrEqual(name === 'plant.rosette' ? 60 : 398)
    a.dispose()
  }
})

// The boards' under-faces flashed as a bright line for single pictures (2026-12-29): printed over their fronts where the lower edge lay on the middle of a row.
it.each([0, 1])('never prints the under-face of the low rail %i over its front, however far he stands', (variant) => {
  const { rows, fovDegrees, near, far, snap } = NIGHT_PRINT, rail = specimen('fence.light', variant), camera = new PerspectiveCamera(fovDegrees, 320 / rows, near, far)
  const faces = rail.parts('').flatMap((part) => {
    const at = part.geometry.getAttribute('position')
    return Array.from({ length: at.count / 3 }, (_, i) => new Triangle(...([0, 1, 2].map((k) => new Vector3().fromBufferAttribute(at, 3 * i + k).applyMatrix4(part.matrixWorld)) as [Vector3, Vector3, Vector3])))
  }).filter((f) => Math.min(f.a.y, f.b.y, f.c.y) > 1.2).map((f) => ({ f, under: f.getNormal(new Vector3()).y < -0.9 }))
  const middle = new Vector3(), weights = new Vector3(), flashes: string[] = []
  for (let metres = 4; metres < 12; metres += 0.05) {
    camera.position.set(0, 1.65, metres)
    camera.updateMatrixWorld()
    const printed = new Map<number, { depth: number; under: boolean }>()
    for (const { f, under } of faces) {
      const [a, b, c] = [f.a, f.b, f.c].map((v) => {
        const p = v.clone().project(camera)
        return new Vector3(Math.round(160 * (1 + p.x) * snap.perPixel) / snap.perPixel, Math.round((rows / 2) * (1 + p.y) * snap.perPixel) / snap.perPixel, p.z)
      }) as [Vector3, Vector3, Vector3]
      const flat = new Triangle(a.clone().setZ(0), b.clone().setZ(0), c.clone().setZ(0))
      if (flat.getArea() === 0) continue
      for (let y = Math.floor(Math.min(a.y, b.y, c.y)); y <= Math.max(a.y, b.y, c.y); y++) for (const x of [90, 130, 200, 240]) {
        if (!flat.containsPoint(middle.set(x + 0.5, y + 0.5, 0))) continue
        flat.getBarycoord(middle, weights)
        const depth = weights.x * a.z + weights.y * b.z + weights.z * c.z, was = printed.get(y * 320 + x)
        if (was === undefined || depth <= was.depth + 1e-9) printed.set(y * 320 + x, { depth, under })
      }
    }
    expect(printed.size).toBeGreaterThan(0)
    if ([...printed.values()].some((p) => p.under)) flashes.push(metres.toFixed(2))
  }
  expect(flashes, 'metres off').toEqual([])
  rail.dispose()
})

it('keeps the fallen plate and all three sheared rails clear of the gate-width passage', () => {
  for (const variant of [0,1,105,199]) {
    const bay = specimen('fence.broken', variant)
    const parts = bay.parts('')
    expect(triangles(parts)).toBeLessThanOrEqual(255)
    const paint = parts[0]!.geometry.getAttribute('paint')
    let portraits = 0
    for (let i = 0; i < paint.count; i += 6) if (paint.getW(i) === tile.number) portraits++
    expect(portraits).toBe(variant >= 100 ? 2 : 0)
    for (const x of [-.84,0,.84]) for (const y of [.1,.38,1,1.6]) {
      const ray = new Raycaster(new Vector3(x,y,3), new Vector3(0,0,-1), 0, 6)
      expect(ray.intersectObjects(parts, false)).toHaveLength(0)
    }
    bay.dispose()
  }
})

it('seeks the hold in both directions on four sides of the case, retaining two draws per asset', () => {
  const box = specimen('relay.box'), mast = specimen('marker.relay')
  function at(clip: string, t: number, n: number) {
    const parts = box.parts(clip,t), top = mast.parts(clip,t)
    expect(parts).toHaveLength(2)
    expect(top).toHaveLength(2)
    expect(triangles(parts)).toBeLessThanOrEqual(280)
    expect(triangles(top)).toBeLessThanOrEqual(590)
    expect(worldLights(mast.root)[0]![4]).toBe(clip === 'on' ? 'live' : clip === 'hold' ? 'holding' : 'fault')
    const paint = parts[0]!.geometry.getAttribute('paint')
    let windows = 0
    for (let i = 0; i < paint.count; i++) if (paint.getW(i) === tile.lit) windows++
    expect(windows).toBe(4 * 6 * n)
    return [parts[1]!.geometry.getAttribute('position'), top[1]!.geometry.getAttribute('paint'), paint]
      .map(attr => attr.array.slice())
  }
  const rest = at('dead',0,0)
  const half = at('hold',.5,3)
  expect(half[0]).not.toEqual(rest[0])
  expect(half[1]).not.toEqual(rest[1])
  at('on',0,6)
  // Look lane, round eleven (stranger F's 165.jpg): a window lights for a whole sixth held, so all six only when the relay is on.
  at('hold',.82,4)
  at('hold',.99,5)
  expect(at('hold',.5,3)).toEqual(half)
  expect(at('dead',0,0)).toEqual(rest)
  box.dispose()
  mast.dispose()
})

it('keeps the two front panes independent at eye height after a handoff', () => {
  for (const v of [1,7,13,19]) {
    const a = specimen('station.security', v)
    const parts = a.parts('staffed')
    expect(parts).toHaveLength(1)
    // R333: a sign for the rounds and one for a dressing on all four sides.
    expect(triangles(parts)).toBeLessThanOrEqual(980)
    const through = (x: number) => {
      const ray = new Raycaster(new Vector3(x,2,17.19), new Vector3(0,0,-1))
      return ray.intersectObjects(parts,false)[0]!.point.z
    }
    expect(through(.167) > 1.3).toBe(v === 1 || v === 13)
    expect(through(1.71) > 1.3).toBe(v === 1 || v === 19)
    a.dispose()
  }
})

it('draws four lit returns and one paved pool even on the last visit, then restores the pickable room', () => {
  for (const variant of [0, 100, 116, 132, 148, 188]) {
    const station = specimen('station.security', variant)
    station.root.position.set(29, 0, -4)
    station.root.rotation.y = Math.PI / 2
    const room = station.parts('staffed')[0]!
    expect(room.frustumCulled).toBe(false)
    const near = { ...room.geometry.drawRange }
    const paint = room.geometry.getAttribute('paint')
    // R226: a station whose rack is empty (100, and 148 with an armoury's shelf) has no lit pool on the paving.
    const pool = variant === 100 || variant === 148 ? 0 : 6
    expect(paint.count - near.count).toBe(24 + pool)
    for (let i = near.count; i < paint.count; i++)
      expect(paint.getW(i)).toBe(i < near.count + pool ? tile.apron : tile.frontage)
    const camera = new PerspectiveCamera()
    function draw(x: number, z: number) {
      camera.position.copy(station.root.position).add(new Vector3(x, 1.65, z))
      camera.updateMatrixWorld()
      Reflect.apply(room.onBeforeRender, room, [null, null, camera])
      const range = { ...room.geometry.drawRange }
      Reflect.apply(room.onAfterRender, room, [])
      expect(room.geometry.drawRange).toEqual(near)
      return range
    }
    expect(draw(250, 0)).toEqual({ start: near.count, count: Infinity })
    expect(draw(0, -250)).toEqual(draw(40, 0))
    expect(draw(321, 0).count).toBe(0)
    // R226 (the coordinating session's, 2026-12-22; night-step-52: "At one step they turn into dark, different buildings"):
    // the building and its far painting over it are both drawn all the way through the fog, never one for the other.
    for (let d = 15; d < 34; d++) expect(draw(d, 0), `${d} m`).toEqual({ start: 0, count: Infinity })
    expect(draw(7, 0)).toEqual(near)
    station.dispose()
  }
})

it('points both side walls towards local +Z and keeps the sign out of the landing pass', () => {
  const a = specimen('building.strongpoint', 405)
  for (const clip of ['open','closed']) {
    const parts = a.parts(clip)
    expect(triangles(parts)).toBeLessThanOrEqual(2448)
    if (process.env.LOOK_COSTS) console.log('six lamps', clip, triangles(parts))
    const wall = parts[0]!
    expect(wall.frustumCulled).toBe(false)
    const p = wall.geometry.getAttribute('position'), ink = wall.geometry.getAttribute('paint')
    const tips: number[] = []
    for (let i = 0; i < p.count; i += 3) {
      if (ink.getW(i) !== tile.runwaySign || Math.abs(p.getX(i)) < 9.9 || ink.getZ(i) > .2) continue
      if (Math.abs(p.getY(i)-p.getY(i+2)) < 2) continue
      expect(p.getZ(i+1)).toBeGreaterThan(p.getZ(i))
      tips.push(Math.sign(p.getX(i)))
    }
    expect(tips.sort()).toEqual([-1,-1,1,1])
    const near = { ...wall.geometry.drawRange }
    const camera = new PerspectiveCamera()
    function draw(y: number, z: number) {
      camera.position.set(0,y,z)
      camera.updateMatrixWorld()
      Reflect.apply(wall.onBeforeRender, wall, [null, null, camera])
      const range = { ...wall.geometry.drawRange }
      Reflect.apply(wall.onAfterRender, wall, [])
      expect(wall.geometry.drawRange).toEqual(near)
      return range
    }
    const pad = draw(9.63, 0)
    const far = draw(1.62, 70)
    expect(pad.start).toBe(0)
    expect(pad.count).toBeLessThan(far.start)
    expect(ink.getW(pad.count)).toBe(tile.runwaySign)
    expect(far.start).toBe(near.count)
    expect(far.start).toBeLessThan(ink.count)
    for (let i = 0; i < ink.count; i += 3)
      expect(ink.getW(i) === tile.frontage).toBe(i >= far.start)
    expect(draw(1.62, 250)).toEqual(far)
    expect(draw(1.62, 321).count).toBe(0)
    // R226: the far walls lie over the near building from 14 to 46 m.
    expect(draw(1.62, 12)).toEqual(near)
    expect(draw(1.62, 20).start).toBe(0)
    expect(draw(1.62, 20).count).toBeGreaterThan(near.count)
  }
  a.dispose()
})

// Playtest far-11, 2026-12-27 (551): "creeping left behind the clump I went INTO the rock and saw it from inside, hollow, painted walls": the shrubs round his trees, which are walked through (OWN_SOLIDS `soft`) and were drawn shut.
it('draws what he creeps into round his trees and in his beds as leaves by night, and nothing shut as high as his eyes', () => {
  const built = (draw: (m: Cut) => void) => { const m = new Cut(lookStock('breach')); draw(m); return m.finish(false).geometry }
  for (let look = 0; look < 4; look++) {
    const g = built((m) => garden.trees(m, look)), at = g.getAttribute('position'), paint = g.getAttribute('paint'), stems = (look === 0 ? OWN_CYPRESS : OWN_SOLIDS.trees).filter((s) => s.soft !== true)
    let leaves = 0
    for (let i = 0; i < at.count; i += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => (at.getComponent(i, k) + at.getComponent(i + 1, k) + at.getComponent(i + 2, k)) / 3) as [number, number, number]
      if (paint.getW(i) === tile.sedge) { leaves++; continue }
      // What is shut there is a trunk, or the foot of a tree that holds him.
      if (y < 1.5) expect(Math.min(...stems.map((s) => Math.hypot(x - s.at[0], z - s.at[1]) - (s.radius ?? 0))), `${look}: ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.45)
    }
    expect(leaves).toBeGreaterThan(100)
    g.dispose()
  }
  const bed = built((m) => garden.flowers(m, { north: false, south: false, east: false, west: false }, '#ff6fa3')), at = bed.getAttribute('position'), paint = bed.getAttribute('paint')
  for (let i = 0; i < at.count; i++) if (paint.getW(i) !== tile.sedge) expect(at.getY(i)).toBeLessThan(PROWLERS.stoop.eyeHeight)
  bed.dispose()
})
