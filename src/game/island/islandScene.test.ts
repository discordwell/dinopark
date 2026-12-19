import { describe, expect, it } from 'vitest'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import { herdFree } from './islandScene.ts'

describe("the island's herd on its zone", () => {
  // Round two, frame 07: the beach zone set to Roam showed its triceratops walking through the resort.
  it('stands no head on a resort, a pen or a building of its zone, nor off the zone', () => {
    const [rw, rd] = ISLAND_LOOK.resortClear
    const resorts = ISLAND_LOOK.resortsElsewhere.map(([x, z]) => [x, z, rw, rd] as const)
    for (const [x, z] of ISLAND_LOOK.resortsElsewhere) expect(herdFree(x, z, resorts)).toBe(false)
    // The prey's own place, the middle of the zone, is clear of them.
    expect(herdFree(ISLAND_LOOK.herd.prey[0], ISLAND_LOOK.herd.prey[1], resorts)).toBe(true)
    expect(herdFree(500, 0, [])).toBe(false)
  })
})
