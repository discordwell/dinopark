/** The entity layer's packs: the look's compys draw as one batch of every live one (src/game/fp/fpScreen.ts). */
import { Group } from 'three'
import { describe, expect, test } from 'vitest'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView } from '../../contract/view.ts'
import { createEntityLayer, type Pack } from './entities.ts'

const compy = (key: string, x: number): EntityView =>
  ({ key, asset: 'animal.compy', at: { x, y: 0, z: 0 }, facing: 0, clip: 'walk', clipTime: 0, scale: 1, length: null, tint: 'none' })

describe('packs', () => {
  test('one batch for every live compy, made again only when they change, and gone with them', () => {
    const parent = new Group()
    const made: AssetInstance[][] = []
    let updates = 0
    let disposed = 0
    const pack = (animals: readonly AssetInstance[]): Pack => {
      made.push([...animals])
      return { root: new Group(), update: () => void updates++, dispose: () => void disposed++ }
    }
    const layer = createEntityLayer(parent, { look: 'breach', packs: { 'animal.compy': pack } })
    layer.sync([compy('a', 0), compy('b', 1)])
    expect(made).toHaveLength(1)
    expect(made[0]).toHaveLength(2)
    expect(parent.children).toHaveLength(1)
    expect(made[0]!.every((a) => a.root.parent === null)).toBe(true)

    layer.sync([compy('a', 0.5), compy('b', 1.5)])
    expect(made).toHaveLength(1)
    expect(updates).toBe(1)
    expect(made[0]![0]!.root.position.x).toBe(0.5)

    layer.sync([compy('b', 2)])
    expect(made).toHaveLength(2)
    expect(disposed).toBe(1)
    expect(parent.children).toHaveLength(1)

    layer.sync([])
    expect(disposed).toBe(2)
    expect(parent.children).toHaveLength(0)
    layer.dispose()
  })
})

describe('one-shots', () => {
  test("an effect the view shows for one frame plays its clip to the end, then goes (Astra's note: one-shots arrived at time zero and stayed there)", () => {
    const parent = new Group()
    const spark: EntityView = { key: 'fx:10:0:spark', asset: 'fx.spark', at: { x: 0, y: 1, z: 0 }, facing: 0, clip: 'on', clipTime: 0, scale: 1, length: null, tint: 'none' }
    const layer = createEntityLayer(parent, { look: 'breach', oneShots: (e) => e.key.startsWith('fx:') })
    layer.sync([spark], 0)
    expect(parent.children).toHaveLength(1)
    layer.sync([], 0.05)
    expect(parent.children).toHaveLength(1)
    layer.sync([], 60)
    expect(parent.children).toHaveLength(0)
    layer.dispose()
  })
})
