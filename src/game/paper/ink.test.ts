/** What his own pen writes on the printed map (ink.ts). */
import { describe, expect, it } from 'vitest'
import { byLoop, NAMES_APART } from './ink.ts'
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
