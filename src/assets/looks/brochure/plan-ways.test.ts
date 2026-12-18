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
