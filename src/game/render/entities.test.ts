/** The entity layer's packs: the look's compys draw as one batch of every live one (src/game/fp/fpScreen.ts). */
import { Group } from 'three'
import { describe, expect, test, vi } from 'vitest'
import { WARNING } from '../../core/data/look.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView } from '../../contract/view.ts'
import { createEntityLayer, type Pack } from './entities.ts'

const shadowed = vi.hoisted(() => [] as { seconds: number; metres: number; lift: number }[])
vi.mock('../../assets/looks/brochure/motion.ts', async (load) => {
  const real = await load<typeof import('../../assets/looks/brochure/motion.ts')>()
  return {
    ...real,
    poseShadow: (asset: AssetInstance, seconds: number, metres: number, lift = 1) => {
      shadowed.push({ seconds, metres, lift })
      real.poseShadow(asset, seconds, metres, lift)
    },
  }
})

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

// Found playing the owner's moment (2026-12-17): warned compys standing at their mark from you walked on the spot.
describe('a warned animal\'s feet', () => {
  test('R55: they step only as far as it really travels, and come down and stay planted when it stops', () => {
    const parent = new Group()
    const layer = createEntityLayer(parent, { look: 'breach' })
    const warned = (z: number, seconds: number): EntityView => ({ ...compy('a', 0), at: { x: 0, y: 0, z }, clip: 'warn', clipTime: seconds })
    const tick = 1 / TICK_HZ
    // Closing on you along its own +Z, a tick at a time: its stride is its travel, the foot lifted.
    for (let i = 0; i <= 3; i++) layer.sync([warned(i * 0.1, i * tick)])
    expect(shadowed.at(-1)).toMatchObject({ metres: expect.closeTo(0.3), lift: 1 })
    // Stopped: the stride holds, the lifted foot comes down over WARNING.footDownSeconds and stays down while it breathes on.
    layer.sync([warned(0.3, 4 * tick)])
    expect(shadowed.at(-1)).toMatchObject({ metres: expect.closeTo(0.3), lift: 1 })
    layer.sync([warned(0.3, 4 * tick + WARNING.footDownSeconds / 2)])
    expect(shadowed.at(-1)!.lift).toBeGreaterThan(0)
    expect(shadowed.at(-1)!.lift).toBeLessThan(1)
    layer.sync([warned(0.3, 5)])
    expect(shadowed.at(-1)).toMatchObject({ seconds: 5, metres: expect.closeTo(0.3) })
    expect(shadowed.at(-1)!.lift).toBeLessThanOrEqual(0)
    // Backing away it steps backwards; any other clip, and its next warning starts from no travel.
    layer.sync([warned(0.1, 5.1)])
    expect(shadowed.at(-1)).toMatchObject({ metres: expect.closeTo(0.1), lift: 1 })
    layer.sync([{ ...warned(0.1, 6), clip: 'walk' }])
    layer.sync([warned(0.1, 7)])
    expect(shadowed.at(-1)).toMatchObject({ metres: 0 })
    layer.dispose()
  })
})

test('a layer that shares some assets builds each of those once, however many stand, and lays its spans in whole bays', () => {
  const parent = new Group()
  let built = 0
  const layer = createEntityLayer(parent, { look: 'breach', shareStill: (asset) => asset.startsWith('keeper.'), prepare: () => void built++ })
  const at = (key: string, x: number): EntityView => ({ key, asset: 'keeper.lamp', at: { x, y: 0, z: 0 }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' })
  layer.sync([at('a', 0), at('b', 8), at('c', 16), { ...at('w', 0), asset: 'keeper.wall', length: 12 }])
  expect(built).toBe(2)
  expect(parent.children.find((o) => o.name === 'keeper.wall')!.children.length).toBe(3)
  layer.dispose()
})
