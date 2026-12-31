/** The night's ground as the day shows it (R315): banks where nothing was placed, all that was placed still flat and in sight, and a drop where guests look in. */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { EntityView } from '../../contract/view.ts'
import { landUnder } from '../breach/oneNight.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { KIND, W } from '../frontback/park.ts'
import { railSquares } from '../frontback/rules.ts'
import { groundOf } from '../land/ground.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { SPOT } from '../data/scenery.ts'
import { SW, cornerSpot, sxOf, syOf } from '../frontback/pieces.ts'
import { onRelief, reliefAt, reliefOf, squareOf } from './dayRelief.ts'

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

  // Seen by three who looked at the day's pictures: "hard-edged patches of lawn in the grey paving, under each pair of flower boxes".
  it('is level under the paving from a walk to the rail of the pen it runs along, where it had banks without the pen', () => {
    const rails = railSquares(park), most = (r: typeof relief): number => Math.max(...rails.flatMap(({ cell }) => [1, 4, 8, 12, 16, 20, 23].flatMap((dx) => [1, 4, 8, 12, 16, 20, 23].map((dz) => reliefAt(r, (cell % W) * M + dx, Math.floor(cell / W) * M + dz)))))
    expect(rails.length).toBeGreaterThan(5)
    expect(most(reliefOf(land, { ...park, pens: [] }))).toBeGreaterThan(0.3)
    expect(most(relief)).toBe(0)
  })

  it('is level under what he sets beside a lane or a walk: far-8\'s bench stood half in the bank at a lane\'s end (D287)', () => {
    const S = SPOT.metres, over = (r: typeof relief, spot: number): number => { let most = 0; for (let dx = 0; dx <= S; dx++) for (let dz = 0; dz <= S; dz++) most = Math.max(most, reliefAt(r, sxOf(spot) * S + dx, syOf(spot) * S + dz)); return most }
    // The spots of the ways' own squares that have the most ground over them, one in each of six squares.
    const steep = cells.filter(({ kind }) => kind === KIND.path || kind === KIND.lane).flatMap(({ c }) => { const at = [...Array(16).keys()].map((i) => cornerSpot(c) + (i % 4) + (i >> 2) * SW).sort((a, b) => over(relief, b) - over(relief, a))[0]!; return [{ spot: at, up: over(relief, at) }] }).sort((a, b) => b.up - a.up).slice(0, 6)
    for (const { up } of steep) expect(up).toBeGreaterThan(1.5)
    const decor = steep.map(({ spot }, i) => ({ id: 9000 + i, kind: 'bench' as const, spot, turn: 'south' as const, look: 0, ink: 0, day: 0 })), after = reliefOf(land, { ...park, decor })
    for (const { spot } of steep) expect(over(after, spot)).toBe(0)
  })

  it('has whoever stands on it on the very faces that are drawn', () => {
    // Every square of it, at nine places: between the heights of its corners, and on one of the two faces it is folded into.
    for (let j = 0; j + 1 < relief.rows; j += 3) for (let i = 0; i + 1 < relief.cols; i += 3) {
      const q = squareOf(relief, i, j)
      for (const s of [0.2, 0.5, 0.8]) for (const t of [0.2, 0.5, 0.8]) {
        const at = reliefAt(relief, (i + s) * relief.step, (j + t) * relief.step)
        if (!q) { expect(at).toBe(0); continue }
        const [p, e, f] = q.folds === 'ac' ? (t >= s ? [[0, 0, q.a], [0, 1, q.b], [1, 1, q.c]] : [[0, 0, q.a], [1, 1, q.c], [1, 0, q.d]]) : s + t <= 1 ? [[0, 0, q.a], [0, 1, q.b], [1, 0, q.d]] : [[0, 1, q.b], [1, 1, q.c], [1, 0, q.d]]
        // By the weights of the three corners of its face.
        const [ax, ay, ah] = p as [number, number, number], [bx, by, bh] = e as [number, number, number], [cx, cy, ch] = f as [number, number, number], whole = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        const u = ((by - cy) * (s - cx) + (cx - bx) * (t - cy)) / whole, v = ((cy - ay) * (s - cx) + (ax - cx) * (t - cy)) / whole
        expect(at).toBeCloseTo(u * ah + v * bh + (1 - u - v) * ch, 5)
      }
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
    // Seen at eye height, 2026-12-27: a fence he had chosen himself (`:look1`) stood on across the drop, and a wood's flat floor hung in the air over its bank.
    const keys = (from: readonly EntityView[], fenced?: ReadonlySet<number>): string[] => onRelief(relief, from, fenced).map((e) => e.key), own = { ...entity, key: `pen:${drop!.pen}:fence:${drop!.side}:a:look1` }
    expect(keys([own])).toEqual([])
    expect(keys([own], new Set([drop!.pen]))).toEqual([own.key])
    expect(onRelief(relief, [{ ...tree, asset: 'ground.forest' }])[0]!.at.y).toBe(0)
  })
})
