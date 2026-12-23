/** What his own pen writes on the printed map (ink.ts). */
import { describe, expect, it } from 'vitest'
import type { MapView } from '../../contract/view.ts'
import { byLoop, guessOf, NAMES_APART } from './ink.ts'
import { between, overlap, placeWords, type Wish } from './labels.ts'
import type { Box } from './sheet.ts'

type Point = readonly [number, number]
const loop = (cx: number, cy: number, rx: number, ry: number): Point[] => Array.from({ length: 60 }, (_, i): Point => [cx + rx * Math.cos((i / 30) * Math.PI), cy + ry * Math.sin((i / 30) * Math.PI)])

describe("the names by the zones' loops", () => {
  // Fresh player one-4, 2026-12-23 (exposed): two loops that cross had their two "Keepers' room" one under the other in the middle.
  it('two loops that cross are each named by themselves', () => {
    const loops = [loop(190, 160, 170, 110), loop(480, 190, 190, 130), loop(170, 330, 160, 90)]
    const middles: Point[] = [[190, 160], [480, 190], [170, 330]]
    const [w, h] = [104, 14.4]
    const wishes = loops.map((ring, i): Wish => ({ id: String(i), w, h, spots: byLoop(ring, loops.filter((_, k) => k !== i), middles[i]!, w, h) }))
    const names = [...placeWords(wishes, [], { x: 0, y: 0, w: 700, h: 460 }, NAMES_APART).values()].map((p) => p.box)
    const to = (box: Box, ring: readonly Point[]): number => Math.min(...ring.map(([x, y]) => between(box, { x, y, w: 0, h: 0 })))
    names.forEach((box, i) => {
      for (const o of names.slice(i + 1)) expect(Math.min(between(box, o), overlap(box, o) > 0 ? -1 : Infinity)).toBeGreaterThan(NAMES_APART - 1)
      for (const [k, ring] of loops.entries()) if (k !== i) expect(to(box, loops[i]!)).toBeLessThan(to(box, ring))
    })
  })
})

describe('the ring where he thinks he is', () => {
  // Fresh player two-4, 2026-12-23 (817): by the park's edge the ring's middle, which is never quite where he stands, lay off the printed sheet.
  it('has its middle on what is printed, and still holds the place he stands on', () => {
    const shape = { width: 720, height: 480, map: { x: 40, y: 20, w: 600, h: 400 } }
    const at = (x: number, y: number) => guessOf(shape, { circle: { x, y, radius: 2 }, way: { fan: { x, y, yaw: 0, halfAngle: 0.3 } } } as unknown as MapView)!
    const cell = shape.map.w / 30
    for (const [x, y, you] of [[-1.4, 8, [0.2, 8.4]], [31, 21, [29.6, 19.7]], [12, 9, [12.5, 9.5]]] as const) {
      const g = at(x, y)
      expect(g.x).toBeGreaterThanOrEqual(shape.map.x)
      expect(g.x).toBeLessThanOrEqual(shape.map.x + shape.map.w)
      expect(g.y).toBeGreaterThanOrEqual(shape.map.y)
      expect(g.y).toBeLessThanOrEqual(shape.map.y + shape.map.h)
      expect(Math.hypot(shape.map.x + you[0] * cell - g.x, shape.map.y + you[1] * cell - g.y)).toBeLessThanOrEqual(g.r)
    }
  })
})
