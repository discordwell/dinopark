import { Box3, Group, Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { leverGrip, jobShapes, socketVariant, tile, worldLights } from './index.ts'
import { socketIds } from './jobs.ts'
import { fpLengths } from '../../firstperson/pose.ts'

function specimen(name: AssetName, variant: number) {
  const model = getAsset(name, assetSpec(name).size, variant, 'breach')
  const parts = (clip: string, t = 0) => {
    model.setPose(clip, t)
    model.root.updateMatrixWorld()
    const meshes: Mesh[] = []
    model.root.traverseVisible((node) => {
      if (node instanceof Mesh) meshes.push(node)
    })
    return meshes
  }
  return { ...model, parts }
}

function cost(meshes: Mesh[]) {
  return meshes.reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0)
}

function bounds(name: AssetName, meshes: Mesh[]) {
  const box = new Box3()
  for (const m of meshes) box.expandByObject(m, true)
  const [x, y, z] = assetSpec(name).size
  expect(box.min.y).toBeCloseTo(0)
  expect(box.max.y).toBeLessThanOrEqual(y + 0.001)
  expect(Math.max(-box.min.x, box.max.x)).toBeLessThanOrEqual(x / 2 + 0.001)
  expect(Math.max(-box.min.z, box.max.z)).toBeLessThanOrEqual(z / 2 + 0.001)
}

it('seeks the crossbar and pilot independently of the red count, even after rollback', () => {
  for (let n = 0; n <= 4; n++) {
    const a = specimen('relay.box', 10 + n)
    const initial = a.parts('dead').map((m) => m.geometry.getAttribute('paint').array.slice())
    for (const [clip, t, share] of [
      ['dead', 0, 0],
      ['hold', 0.49, 0.49],
      ['on', 0, 1],
      ['hold', 1, 1],
      ['dead', 0, 0],
    ] as const) {
      const parts = a.parts(clip, t)
      bounds('relay.box', parts)
      expect(parts).toHaveLength(2)
      expect(cost(parts)).toBeLessThanOrEqual(270)
      if (process.env.LOOK_COSTS && n === 4 && clip === 'on') console.log('lever', cost(parts))
      expect(parts[1]!.position.y).toBe(leverGrip(share)[1])
      expect(worldLights(a.root)).toHaveLength(clip === 'on' ? 1 : 0)
      const face = parts[0]!.geometry.getAttribute('paint')
      const pos = parts[0]!.geometry.getAttribute('position')
      const lenses = new Set<number>()
      for (let i = 0; i < face.count; i++) {
        if (face.getW(i) === tile.lens && face.getX(i) === 1 && face.getY(i) < 0.5)
          lenses.add(Math.round(pos.getX(i) / 0.34 + 1.5))
      }
      expect([...lenses]).toEqual(Array.from({ length: n }, (_, i) => i))
      expect(face.getX(face.count - 1) === 1).toBe(clip === 'on')
      if (clip === 'dead') expect(parts.map((m) => m.geometry.getAttribute('paint').array)).toEqual(initial)
    }
    a.dispose()
  }
})

it('fits both rows in the service pane and keeps the door clear with every stock level', () => {
  for (const offset of [100, 124, 148, 172]) {
    let high = 0
    for (let n = 0; n <= 16; n++) {
      const a = specimen('station.security', offset + n)
      const parts = a.parts('staffed')
      bounds('station.security', parts)
      expect(parts).toHaveLength(1)
      high = Math.max(high, cost(parts))
      expect(
        new Raycaster(new Vector3(-1.87, 1.65, 5), new Vector3(0, 0, -1), 0, 5).intersectObjects(parts, false),
      ).toHaveLength(0)
      const g = parts[0]!.geometry
      const paint = g.getAttribute('paint'),
        pos = g.getAttribute('position')
      let tips = 0
      for (let i = 0; i < paint.count; i += 3) {
        if (
          // A station's own walls carry a quarter over their kind (frontage.ts cutsTheFog).
          Math.floor(paint.getW(i)) === tile.lens &&
          Math.abs(pos.getZ(i) - 1.865) < 0.001 &&
          Math.round(paint.getX(i) * 255) === 215
        )
          tips++
      }
      expect(tips).toBe(n)
      a.dispose()
    }
    expect(high).toBeLessThanOrEqual(offset === 100 ? 980 : 1050)
    if (process.env.LOOK_COSTS) console.log('station', offset, high)
  }
})

it('reserves the original IDs and omits the two grey spares after the four jobs', () => {
  expect(socketVariant(['station', null])).toBe(1024 + 11*11 + 8*11)
  const v = socketVariant(['compy', 'lever', 'lab', null])
  expect(socketIds(v)).toEqual([12, 11, 9, 0])
  const full = specimen('building.strongpoint', socketVariant(['compy', 'lever', 'lab', 'lab', 'station', 'yard']))
  const high = cost(full.parts('open'))
  expect(high).toBeLessThanOrEqual(2448)
  if (process.env.LOOK_COSTS) console.log('six sockets lit', high)
  full.dispose()
  const a = specimen('building.strongpoint', v)
  for (const clip of ['closed', 'open']) {
    const face = a.parts(clip)[0]!.geometry.getAttribute('paint')
    let grey = 0
    for (let i = 0; i < face.count; i++)
      if (face.getW(i) === tile.lens && Math.round(face.getX(i)*255) === 0x5c &&
          Math.round(face.getY(i)*255) === 0x66 && Math.round(face.getZ(i)*255) === 0x63) grey++
    expect(grey).toBe(0)
  }
  a.dispose()
})

it('preserves order, repeated silhouettes and empty holes in one shell with a clear stair', () => {
  for (let k = 1; k <= 6; k++)
    for (const [id, shape] of jobShapes.entries()) {
      const slots = Array.from({ length: k }, (_, i) => (i % 3 === 0 ? null : shape))
      const v = socketVariant(slots)
      expect(socketIds(v)).toEqual(slots.map((s) => (s === null ? 0 : id + 1)))
      const a = specimen('building.strongpoint', v)
      for (const clip of ['closed', 'open']) {
        const parts = a.parts(clip)
        expect(parts).toHaveLength(1)
        expect(cost(parts)).toBeLessThanOrEqual(2448)
        if (process.env.LOOK_COSTS && k === 6 && id === 0) console.log('six sockets', clip, cost(parts))
        const g = parts[0]!.geometry
        const paint = g.getAttribute('paint')
        let windows = 0
        for (let i = 0; i < paint.count; i++) if (paint.getW(i) === tile.socket) windows++
        expect(windows).toBe(18 * k)
        const entry = new Raycaster(new Vector3(0, 1.65, 11), new Vector3(0, 0, -1), 0, 1.7)
        expect(entry.intersectObjects(parts, false).length === 0).toBe(clip === 'open')
      }
      a.dispose()
    }
})

it('loads one shell on the shared clock and leaves a muzzle attachment on the barrel', () => {
  const a = specimen('fp.heavy', 0)
  const hands = specimen('fp.hands', 1)
  bounds('fp.heavy', a.parts('idle'))
  bounds('fp.hands', hands.parts('idle'))
  new Group().add(a.root, hands.root)
  for (const clip of a.clips) {
    expect(a.clipLength(clip)).toBe(fpLengths[clip as keyof typeof fpLengths])
    expect(hands.clipLength(clip)).toBe(a.clipLength(clip))
    const gloves = hands.parts(clip, 0.82)
    expect(gloves).toHaveLength(4)
    expect(cost(gloves)).toBeLessThanOrEqual(1618)
    const parts = a.parts(clip, 0.82)
    if (process.env.LOOK_COSTS) console.log('heavy', clip, cost(parts))
    expect(parts).toHaveLength(clip === 'reload' ? 2 : 1)
    expect(cost(parts)).toBeLessThanOrEqual(872)
    expect(a.root.getObjectByName('muzzle')!.position.z).toBeLessThan(-0.86)
  }
  const shell = a.root.getObjectByName('shell')!
  const p = shell.getWorldPosition(new Vector3())
  a.parts('fire', 0.01)
  expect(worldLights(a.root)).toHaveLength(1)
  a.parts('reload', 0.82)
  expect(shell.getWorldPosition(new Vector3())).toEqual(p)
  a.dispose()
  hands.dispose()
})

it('fits each static keycap in one draw with no spill', () => {
  for (let i = 0; i < 4; i++) {
    const a = specimen('prop.keycap', i)
    const parts = a.parts('')
    bounds('prop.keycap', parts)
    expect(parts).toHaveLength(1)
    expect(worldLights(a.root)).toHaveLength(0)
    if (process.env.LOOK_COSTS) console.log('keycap', i, cost(parts))
    a.dispose()
  }
})

it('submits no day geometry for night-only names and prints no night tiles on day fixtures', () => {
  for (const [name, v] of [
    ['fp.heavy', 0],
    ['prop.keycap', 2],
    ['station.security', 140],
    ['building.strongpoint', socketVariant(['lab'])],
    ['relay.box', 14],
  ] as const) {
    const model = getAsset(name, assetSpec(name).size, v, 'builder')
    for (const clip of ['', ...model.clips]) {
      model.setPose(clip, 0)
      model.root.traverseVisible((node) => {
        if (!(node instanceof Mesh)) return
        expect(['fp.heavy', 'prop.keycap']).not.toContain(name)
        const paint = node.geometry.getAttribute('paint')
        const kinds = new Set<number>()
        for (let i = 0; i < paint.count; i++) kinds.add(paint.getW(i))
        expect(kinds.has(tile.lens) || kinds.has(tile.socket)).toBe(false)
      })
    }
    model.dispose()
  }
})
