import { Group, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchWays } from './plan-ways.ts'

it('prints joined strips at their source transforms and restores the layout on zoom', () => {
  const root = new Group()
  const make = (name: AssetName) => getAsset(name, assetSpec(name).size, 0, 'builder')
  const path = make('ground.path'), rail = make('fence.service'), board = make('prop.sign.gate')
  path.root.name = 'ground.path'
  const run = new Group()
  run.name = 'fence.service'
  run.position.set(72, 0, 64)
  run.rotation.y = Math.PI / 2
  run.add(rail.root)
  root.add(run, path.root, board.root)
  const position = (mesh: Mesh) => mesh.geometry.getAttribute('position')
  const batch = batchWays(root)
  const merged = root.children.at(-1) as Mesh
  const p = position(merged)
  expect(p.count).toBe(position(path.root as Mesh).count + position(rail.root as Mesh).count)
  expect(new Vector3().fromBufferAttribute(p, 0).distanceTo(
    rail.root.localToWorld(new Vector3().fromBufferAttribute(position(rail.root as Mesh), 0))
  )).toBeLessThan(0.00001)
  expect(rail.root.visible || path.root.visible).toBe(false)
  expect(board.root.visible).toBe(true)
  batch.dispose()
  expect(rail.root.visible && path.root.visible).toBe(true)
  expect(root.children).toHaveLength(3)
  for (const a of [rail, path, board]) a.dispose()
})

it('carries three map prints out through either near fence in the same batch', () => {
  for (const yaw of [0, Math.PI / 2]) {
    const mat = getAsset('prop.trample', assetSpec('prop.trample').size)
    const root = new Group()
    mat.root.name = 'prop.trample'
    mat.root.rotation.y = yaw
    mat.root.position.set(34, 0.25, 12)
    root.add(mat.root)
    const original = (mat.root as Mesh).geometry.getAttribute('position')
    const batch = batchWays(root)
    const merged = root.children.at(-1) as Mesh
    const p = merged.geometry.getAttribute('position')
    const arrow = 6 * 3
    const stride = (p.count - original.count - arrow) / 3
    expect(stride).toBeGreaterThan(0)
    expect(p.count / 3).toBeLessThan(240)
    const screenX = (i: number) => (p.getX(i) - p.getZ(i)) * Math.SQRT1_2
    const gate = (34 - 12 + (yaw ? 16 : -16)) * Math.SQRT1_2
    const side = yaw ? 1 : -1
    for (const step of [0, 1, 2]) {
      const distance = side * (screenX(original.count + step * stride) - gate)
      if (step < 2) expect(distance).toBeLessThan(0)
      else expect(distance).toBeGreaterThan(0)
    }
    const point = p.count - 2
    expect(side * (screenX(point) - screenX(point - 1))).toBeGreaterThan(0)
    batch.dispose()
    expect(mat.root.visible).toBe(true)
    mat.dispose()
  }
})
