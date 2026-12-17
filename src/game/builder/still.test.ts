/**
 * Measured on the builder: every entity went to the moving layer (the split asked for a clip of
 * `undefined`, and views say `null`), so each tree was its own draw and the moving shadow pass
 * projected the woods again every frame: 157 ms of a 1440 by 900 frame, 193 draws.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import { seedOf } from '../../core/ids.ts'
import { builderView } from '../../core/view/builderView.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { splitStill } from './still.ts'

describe('the plan\'s still and moving layers', () => {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const act: BuildAct = { version: 1, seed: seedOf(1), act: 'build', park: { ...park, operations: null, ipo: null }, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA' }
  const { entities } = builderView(act, IDLE_UI.cursor, [])

  it('draws the trees, the ground, the fences and the walk as still scenery, and only what is posed as moving', () => {
    const { still, moving } = splitStill(entities)
    expect(still.length + moving.length).toBe(entities.length)
    expect(still.some((e) => e.asset === 'plant.sea-almond')).toBe(true)
    expect(still.some((e) => e.asset === 'ground.path')).toBe(true)
    for (const e of moving) expect(e.clip).not.toBeNull()
    // The animals, the gates and the posed buildings: a few dozen at most, never the woods.
    expect(moving.length).toBeLessThan(still.length / 10)
  })
})
