import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { tile, worldLights } from './index.ts'

function specimen(name: AssetName, variant = 0) {
  const asset = getAsset(name, assetSpec(name).size, variant, 'breach')
  function visible(clip: string, seconds = 0) {
    asset.setPose(clip, seconds)
    asset.root.updateMatrixWorld(true)
    const parts: Mesh[] = []
    asset.root.traverseVisible(o => { if (o instanceof Mesh) parts.push(o) })
    return parts
  }
  return { ...asset, visible }
}

// Sightlines through the physical meshes. The level supplies collision.
function blocked(parts: Mesh[], x: number, y: number, z: number, dz: number) {
  const ray = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, Math.sign(dz)), 0, Math.abs(dz))
  return ray.intersectObjects(parts, false).length > 0
}

it('keeps a way through both the swung gate and a single broken rail bay', () => {
  const gate = specimen('gate.pen', 105)
  const whole = specimen('fence.light'), broken = specimen('fence.light', 2)
  for (const x of [-.82, .01, .82]) {
    for (const clip of ['closed', 'open', 'closed']) {
      const parts = gate.visible(clip)
      expect(blocked(parts, x, 1.6, 4, -6)).toBe(clip === 'closed')
      expect(parts.reduce((n, p) => n + p.geometry.getAttribute('position').count / 3, 0)).toBeLessThanOrEqual(576)
      expect(parts.length).toBeLessThanOrEqual(3)
      expect(worldLights(gate.root).filter(p => p[4] === 'fence')).toEqual([])
    }
    expect(blocked(whole.visible(''), x, 1.32, 2, -4)).toBe(true)
    for (const y of [.12, .5, 1.32]) expect(blocked(broken.visible(''), x, y, 2, -4)).toBe(false)
  }
  gate.dispose()
  whole.dispose()
  broken.dispose()
})

it('counts each relay left to right, independent of which switches went on first', () => {
  for (let count = 1; count <= 6; count++) {
    const mask = 0b010101 & ((1 << count) - 1)
    const vault = specimen('building.strongpoint', 64 * count + mask)
    for (const clip of ['closed', 'open', 'closed']) {
      const parts = vault.visible(clip)
      expect(parts).toHaveLength(1)
      const { geometry } = parts[0]!
      const paint = geometry.getAttribute('paint'), position = geometry.getAttribute('position')
      expect(position.count / 3).toBeLessThanOrEqual(2654)
      const uv = geometry.getAttribute('uv')
      const lenses = []
      // Three printed quads per lamp, starting at U = 48 or 80.
      for (let i = 0; i < position.count; i+=6) {
        if (paint.getW(i) !== tile.socket || uv.getY(i) !== 1-430/1024) continue
        lenses.push(uv.getX(i) * 1024)
      }
      expect(lenses).toHaveLength(count)
      for (let i = 0; i < count; i++) expect(lenses[i]).toBe(clip === 'open' || mask & (1 << i) ? 80 : 48)
      expect(blocked(parts, 0, 1.65, 11, -1.7)).toBe(clip === 'closed')
      expect(worldLights(vault.root).filter(p => p[4] === 'rescue')).toHaveLength(1)
    }
    vault.dispose()
  }
})

it('moves a single hand lamp behind the shutter and restores it on a seek', () => {
  const station = specimen('station.security')
  function lamp(t: number) {
    const parts = station.visible('unpowered', t)
    expect(parts).toHaveLength(1)
    const spill = worldLights(station.root)
    expect(spill).toHaveLength(1)
    expect(spill[0]!.slice(3)).toEqual([1.45, undefined, 'torch'])
    const { geometry } = parts[0]!
    const paint = geometry.getAttribute('paint'), position = geometry.getAttribute('position')
    expect(position.count / 3).toBeLessThanOrEqual(860)
    const points = new Box3()
    for (let i = 0; i < position.count; i++) {
      if (paint.getW(i) === tile.lit) points.expandByPoint(new Vector3().fromBufferAttribute(position, i))
    }
    expect(points.max.z).toBeLessThan(1.85)
    const centre = points.getCenter(new Vector3())
    expect(centre.distanceTo(new Vector3().fromArray(spill[0]! as number[]))).toBeLessThan(.001)
    return centre
  }
  const left = lamp(.5)
  expect(lamp(3).x - left.x).toBeGreaterThan(2)
  // Look, round fourteen: a station without power is dark, no shelter lamp over its door.
  for (const [clip, signal] of [['empty', null], ['staffed', 'staffed']] as const) {
    station.visible(clip)
    expect(worldLights(station.root).filter(p => p[4]).map(p => p[4])).toEqual(signal ? [signal] : [])
    expect(lamp(.5)).toEqual(left)
  }
  station.dispose()
})

it('slides the spare dome doors without opening the roof or raising a command signal', () => {
  const dome = specimen('building.bunker')
  for (const clip of ['closed', 'breached', 'open', 'closed']) {
    const parts = dome.visible(clip)
    expect(parts).toHaveLength(1)
    // The wrecked one has 444 more since 2026-12-26: the steel that bars its doorway (275). The spare one, which he walks into, has none of it.
    expect(parts[0]!.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(clip === 'breached' ? 2534 : 2090)
    expect(worldLights(dome.root).filter(p => p[4]).map(p => p[4])).toEqual([clip === 'breached' ? 'command' : 'shelter'])
    if (clip === 'breached') continue
    for (const x of [-1, 1]) expect(blocked(parts, x, 1.65, -10, 5)).toBe(clip === 'closed')
    const ray = new Raycaster(new Vector3(0, 8, -3), new Vector3(0, -1, 0), 0, 6)
    expect(ray.intersectObjects(parts, false).length).toBeGreaterThan(0)
  }
  dome.dispose()
})

it('keeps broken bays and the low flower beds inside the original stock budgets', () => {
  for (const [name, variant, triangles] of [
    ['fence.broken', 1, 255], ['fence.light', 2, 198], ...[3, 4, 5].map(i => ['plant.heliconia', i, 466] as const),
  ] as const) {
    const a = specimen(name, variant)
    const parts = a.visible('')
    expect(parts).toHaveLength(1)
    expect(parts[0]!.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(triangles)
    const bounds = new Box3().setFromObject(a.root, true)
    const size = bounds.getSize(new Vector3())
    size.toArray().forEach((n, axis) => expect(n).toBeLessThanOrEqual(assetSpec(name).size[axis]! + .001))
    if (name === 'plant.heliconia') expect(bounds.max.y).toBeLessThan(1.5)
    a.dispose()
  }
})
