import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { leftPieces, shadowPass, worldLights } from './index.ts'
import { dutyPhoto } from './duty.ts'

for (const look of ['builder', 'breach'] as const)
  it('rests each ' + look + ' souvenir on the surface in one draw without a light', () => {
    const { size } = assetSpec('prop.left')
    for (let v = 0; v < 6; v++) {
      const a = getAsset('prop.left', size, v, look)
      const b = new Box3().setFromObject(a.root, true)
      expect(b.min.y, String(v)).toBeCloseTo(0, 2)
      expect(b.max.y).toBeLessThanOrEqual(size[1])
      expect(Math.max(-b.min.x, b.max.x)).toBeLessThanOrEqual(size[0] / 2)
      expect(Math.max(-b.min.z, b.max.z)).toBeLessThanOrEqual(size[2] / 2)
      expect(worldLights(a.root)).toEqual([])
      const draws: number[] = []
      a.root.traverseVisible(o => {
        if (o instanceof Mesh) draws.push(o.geometry.getAttribute('position').count / 3)
      })
      expect(draws).toHaveLength(1)
      expect(draws[0]).toBeLessThanOrEqual(434)
      if (look === 'builder') {
        const pass = shadowPass([a.root])
        expect(pass.mesh.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(12)
        pass.dispose()
      }
      a.dispose()
    }
  })

it('carries spacing across corners and keeps the same belongings and seats after the cut', () => {
  const p = (x: number, z: number) => ({ x, y: .02, z })
  const path = [p(0, 0), p(0, 0), p(0, 24), p(180, 24)]
  const day = leftPieces('a', path, 'builder')
  const night = leftPieces('a', path, 'breach')
  expect(day.map(e => e.key)).toEqual(night.map(e => e.key))
  expect(new Set(night.map(e => e.key)).size).toBe(night.length)
  expect(day.filter(e => e.asset === 'prop.bench' && e.variant === 1)).toHaveLength(5)
  expect(day.filter(e => e.asset === 'prop.bench')).toEqual(night.filter(e => e.asset === 'prop.bench'))
  expect(day.filter(e => e.asset === 'prop.left').map(e => e.variant)).toEqual([0, 1, 4, 2, 3, 5])
  expect(night[0]!.at.z).toBe(12)
  expect(night[2]!.at.x).toBe(19)
  for (const e of night) {
    expect(e.at.y).toBe(.02)
    expect(e.scale).toBe(1)
    expect(e.clip).toBeNull()
    const offset = e.at.x > 6 ? e.at.z - 24 : e.at.x
    expect(Math.abs(offset)).toBeGreaterThanOrEqual(1.8)
    expect(Math.abs(offset)).toBeLessThan(3.5)
  }
  const retry = leftPieces('a', path, 'builder', 0, at => at.x < 3 || at.z > 14)
  expect(retry[0]!.at.z).toBe(16)
  expect(leftPieces('a', path, 'breach', 0, () => false)).toEqual([])
  expect(leftPieces('a', [], 'breach')).toEqual([])
})

it('keeps a clear doorway and removes the guard at handoff without losing the lamp or photograph', () => {
  const photos = new Set<string>()
  for (let variant = 0; variant < 12; variant++) {
    const a = getAsset('station.security', assetSpec('station.security').size, variant, 'breach')
    a.setPose('staffed', 0)
    a.root.updateMatrixWorld(true)
    const meshes: Mesh[] = []
    a.root.traverseVisible(o => { if (o instanceof Mesh) meshes.push(o) })
    expect(meshes).toHaveLength(1)
    const g = meshes[0]!.geometry
    expect(g.getAttribute('position').count / 3).toBeLessThanOrEqual(920)
    const [u, v] = dutyPhoto(variant % 6)
    const uv = g.getAttribute('uv')
    expect(Array.from({ length: uv.count }, (_, i) =>
      uv.getX(i) === u / 1024 && uv.getY(i) === 1 - v / 1024).some(Boolean)).toBe(true)
    photos.add([u, v].join())
    const lamps = worldLights(a.root)
    expect(lamps).toHaveLength(3)
    expect(lamps.filter(l => l[4]).map(l => l[4])).toEqual(['staffed'])
    const doorway = new Raycaster(new Vector3(-1.87, 1.76, 3), new Vector3(0, 0, -1), 0, 3.5)
    expect(doorway.intersectObjects(meshes)).toHaveLength(0)
    for (const angle of [-.56, 0, .56]) {
      const origin = new Vector3(15 * Math.sin(angle), 1.65, 2.19 + 15 * Math.cos(angle))
      const towards = new Vector3(.167, 2, 1.314).sub(origin).normalize()
      const hit = new Raycaster(origin, towards).intersectObjects(meshes)[0]!
      // The first surface is the head. Afterwards it's the glass divider.
      expect(hit.point.z > 1.31).toBe(variant < 6)
    }
    a.dispose()
  }
  expect(photos.size).toBe(6)
})
