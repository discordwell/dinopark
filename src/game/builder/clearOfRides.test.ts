/** R444, day-7's island, 2026-12-27: the cabins of its first gondola went through the crown of a tree for twenty metres, at the height of his eyes. */
import { expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { LINE } from '../../core/data/gondola.ts'
import { act, type Action } from '../../core/frontback/actions.ts'
import { ropeAt, ropeOf } from '../../core/frontback/line.ts'
import { cellOf, newFbPark, type LinePost } from '../../core/frontback/park.ts'
import { clearOfRides } from './clearOfRides.ts'

const station = (x: number, y: number): LinePost => ({ what: 'station', corner: cellOf(x, y), turn: 'south', door: cellOf(x + 1, y + 2) })

it('cuts back the trees a cabin would go through, and no others', () => {
  const bare = { ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e6 }
  const laid = act(bare, { type: 'line', do: 'lay', id: null, posts: [station(3, 8), { what: 'mast', cell: cellOf(9, 9), high: false }, station(15, 8)], ring: false } satisfies Action)
  if (!laid.ok) throw new Error(JSON.stringify(laid.refusal))
  const { park } = laid, rope = ropeOf(park, park.lines![0]!), mid = ropeAt(rope, rope.long * 0.3), tall = assetSpec('plant.sea-almond').size[1]
  const tree = (key: string, off: number, scale: number): EntityView => ({ key, asset: 'plant.sea-almond', at: { x: mid.x * 24, y: 0, z: mid.y * 24 + off }, facing: 0, scale }) as unknown as EntityView
  const onBank = tree('bank', 1, 0.8), views = [tree('under', 1, 1.6), tree('beside', 30, 1.6), tree('low', 1, 0.3), { ...onBank, at: { ...onBank.at, y: 3 } }]
  const [under, beside, low, bank] = clearOfRides(views, park), floor = mid.h - LINE.hangM
  expect(under!.scale * tall).toBeLessThan(floor)
  expect(under!.scale).toBeGreaterThan(0.4)
  // One on a bank stands so much higher under it.
  expect(3 + bank!.scale * tall).toBeLessThan(floor)
  expect([beside!.scale, low!.scale]).toEqual([1.6, 0.3])
  expect(clearOfRides(views, park)).toBe(clearOfRides(views, park))
})

// A kept zoo's train left its station low over the walk beside a pen, and through the rail that had come there (tools/play/struck.test.ts, zoo 17, 2026-12-29).
it('leaves out a rail that a ride goes through, and no other', () => {
  const bare = { ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e6 }
  const laid = act(bare, { type: 'line', do: 'lay', id: null, posts: [station(3, 8), { what: 'mast', cell: cellOf(9, 9), high: false }, station(15, 8)], ring: false } satisfies Action)
  if (!laid.ok) throw new Error(JSON.stringify(laid.refusal))
  const { park } = laid, rope = ropeOf(park, park.lines![0]!), at = ropeAt(rope, 1), high = ropeAt(rope, rope.long * 0.3)
  const rail = (key: string, x: number, y: number, up: number): EntityView => ({ key, asset: 'walk.lookout', at: { x: x * 24, y: up, z: y * 24 }, facing: 0, scale: 1 }) as unknown as EntityView
  // On the ground under the cabins it stays; raised to where they go it does not.
  const views = [rail('under', high.x, high.y, 0), rail('through', high.x, high.y, high.h - LINE.hangM - 1), rail('beside', at.x, at.y + 6, 0)]
  expect(clearOfRides(views, park).map((v) => v.key)).toEqual(['under', 'beside'])
})
