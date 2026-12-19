/**
 * Measured on the builder: every entity went to the moving layer (the split asked for a clip of
 * `undefined`, and views say `null`), so each tree was its own draw and the moving shadow pass
 * projected the woods again every frame: 157 ms of a 1440 by 900 frame, 193 draws.
 * Round sixteen: read from the builder the site serves (fbScene's entities), not the old one's view.
 */
import { describe, expect, it } from 'vitest'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { fbEntities } from './fbScene.ts'
import { splitStill } from './still.ts'

describe('the plan\'s still and moving layers', () => {
  const entities = fbEntities(referencePark('sprawling').park, -1)

  it('draws the trees, the ground, the fences and the walk as still scenery, and only what is posed as moving', () => {
    const { still, moving } = splitStill(entities)
    expect(still.length + moving.length).toBe(entities.length)
    expect(still.some((e) => e.asset.startsWith('plant.'))).toBe(true)
    expect(still.some((e) => e.asset === 'ground.path')).toBe(true)
    for (const e of moving) expect(e.clip).not.toBeNull()
    // The animals, the gates and the posed buildings: a few dozen at most, never the woods.
    expect(moving.length).toBeLessThan(still.length / 10)
  })
})
