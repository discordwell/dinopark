/** The night's ground as the day shows it (R315): banks where nothing was placed, all that was placed still flat and in sight, and a drop where guests look in. */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { landUnder } from '../breach/oneNight.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { KIND, W } from '../frontback/park.ts'
import { groundOf } from '../land/ground.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { onRelief, reliefAt, reliefOf } from './dayRelief.ts'

const { park, seed } = referencePark('sprawling')
const land = landUnder(nightOf(park, seed as Seed).act)!
const relief = reliefOf(land, park)
const middle = (c: number): { x: number; z: number } => ({ x: ((c % W) + 0.5) * M, z: (Math.floor(c / W) + 0.5) * M })
const cells = Array.from(park.kind, (kind, c) => ({ kind, c }))

describe('the day\'s ground', () => {
  it('has the night\'s banks, and none higher', () => {
    const g = groundOf(land)
    expect([...relief.height].filter((h) => h > 1).length).toBeGreaterThan(1000)
    relief.height.forEach((h, k) => { if (h > 0) expect(h).toBeLessThanOrEqual(g.top[Math.floor(k / relief.cols) * relief.step * g.cols + (k % relief.cols) * relief.step]! + 1e-6) })
  })

  it('leaves what was placed flat: every path and lane from cell to cell, every pen and house to its edge', () => {
    for (const { kind, c } of cells) {
      if (kind === KIND.free) continue
      const at = middle(c)
      expect(reliefAt(relief, at.x, at.z)).toBe(0)
      for (const n of [1, W]) if ((n === W || c % W < W - 1) && c + n < cells.length && park.kind[c + n] !== KIND.free) expect(reliefAt(relief, at.x + (n === 1 ? M / 2 : 0), at.z + (n === W ? M / 2 : 0))).toBe(0)
      if (kind === KIND.pen || kind === KIND.building) for (const [dx, dz] of [[-11, -11], [11, 11], [11, -11], [-11, 11]] as const) expect(reliefAt(relief, at.x + dx, at.z + dz)).toBe(0)
    }
  })

  it('stands no bank before a path as the day looks at it, from the south-east and thirty degrees down', () => {
    for (const { kind, c } of cells) {
      if (kind !== KIND.path) continue
      const at = middle(c)
      // Up the line of sight from the path's middle: a bank under it hides nothing.
      for (let d = 2; d < 20; d += 2) expect(reliefAt(relief, at.x + d * Math.SQRT1_2, at.z + d * Math.SQRT1_2)).toBeLessThan(d * Math.tan(Math.PI / 6))
    }
  })

  it('has no fence where guests look in over a drop, and lifts what grows on a bank', () => {
    const [drop] = relief.drops
    const entity = { asset: 'fence.wire', at: { x: 0, y: 0, z: 0 }, facing: 0, clip: null, clipTime: 0, scale: 1, length: 24, tint: 'none' } as const
    const at = relief.height.findIndex((h) => h > 2)
    const tree = { ...entity, key: 'tree', asset: 'plant.areca', length: null, at: { x: (at % relief.cols) * relief.step, y: 0, z: Math.floor(at / relief.cols) * relief.step } } as const
    const sides = ['north', 'south', 'west', 'east'].map((s) => ({ ...entity, key: `pen:${drop!.pen}:fence:${s}` }))
    const out = onRelief(relief, [...sides, { ...entity, key: `pen:${drop!.pen}:fence:${drop!.side}:a` }, tree])
    const open = relief.drops.filter((d) => d.pen === drop!.pen).map((d) => d.side as string)
    expect(out.filter((e) => e.key.includes('fence')).map((e) => e.key.split(':')[3])).toEqual(['north', 'south', 'west', 'east'].filter((s) => !open.includes(s)))
    expect(out.at(-1)!.at.y).toBeCloseTo(relief.height[at]!)
  })
})
