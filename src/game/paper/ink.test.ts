/** What his own pen writes on the printed map (ink.ts). */
import { describe, expect, it } from 'vitest'
import type { MapView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { distance } from '../../core/geom/vec2.ts'
import { AREA_SHAPE } from './areaSheet.ts'
import { crossesOf, drawGuess, drawMarks, guessOf, tieOf, type Guess } from './ink.ts'
import { offSheet } from './sheet.ts'

describe('the ring where he thinks he is', () => {
  // Fresh player two-4, 2026-12-23 (817): by the park's edge the ring's middle, which is never quite where he stands, lay off the printed sheet.
  it('has its middle on what is printed, and still holds the place he stands on', () => {
    const at = (x: number, y: number) => guessOf(AREA_SHAPE, { circle: { x, y, radius: 2 }, way: { fan: { x, y, yaw: 0, halfAngle: 0.3 } } } as unknown as MapView)!, ground = offSheet(AREA_SHAPE)
    for (const [x, y, you] of [[-1.4, 8, [0.2, 8.4]], [31, 21, [29.6, 19.7]], [12, 9, [12.5, 9.5]]] as const) {
      const g = at(x, y), middle = ground([g.x, g.y])
      expect(middle.x).toBeGreaterThanOrEqual(-1e-6)
      expect(middle.x).toBeLessThanOrEqual(30 * M + 1e-6)
      expect(middle.z).toBeGreaterThanOrEqual(-1e-6)
      expect(middle.z).toBeLessThanOrEqual(20 * M + 1e-6)
      expect(distance({ x: you[0] * M, z: you[1] * M }, middle)).toBeLessThanOrEqual(g.r / AREA_SHAPE.k)
    }
  })
})

/** A pen that writes down its strokes: each a list of points, as the page has them. */
function written(): { readonly ctx: CanvasRenderingContext2D; readonly strokes: (readonly [number, number])[][] } {
  const strokes: (readonly [number, number])[][] = []
  let now: [number, number][] = []
  const set = new Set(['moveTo', 'lineTo']), ctx = new Proxy({} as Record<string, unknown>, {
    get: (o, name: string) => name in o ? o[name] : name === 'measureText' ? (t: string) => ({ width: t.length * 8 }) : (...a: number[]) => { if (name === 'beginPath') now = []; else if (set.has(name)) now.push([a[0]!, a[1]!]); else if ((name === 'stroke' || name === 'fill') && now.length > 1) strokes.push([...now]) },
    set: (o, name: string, v) => { o[name] = v; return true },
  })
  return { ctx: ctx as unknown as CanvasRenderingContext2D, strokes }
}
/** Two strokes that cross near the middle of both: a cross, as a hand sets it down. */
const crosses = (strokes: readonly (readonly (readonly [number, number])[])[]): readonly (readonly [number, number])[] => strokes.flatMap((a, i) => strokes.slice(i + 1).flatMap((b) => {
  if (a.length > 4 || b.length > 4) return []
  const [p, q, r, s] = [a[0]!, a.at(-1)!, b[0]!, b.at(-1)!], d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0])
  if (Math.abs(d) < 1e-6) return []
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d
  return t > 0.3 && t < 0.7 && u > 0.3 && u < 0.7 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as const] : []
}))

// 2027-01-01: his own mark was a cross in a ring, and on a sheet where a cross says done, or gone, four players of four read "the road is crossed out".
describe('a cross on his sheets', () => {
  const guess = (r: number, facing = 0.7): Guess => ({ x: 0, y: 0, r, facing, half: 0.4 })
  it('is never in his own mark, wide or closed; while it is wide nothing stands in its middle at all', () => {
    for (const r of [19, 22, 30, 48, 90]) for (const facing of [0, 1.1, 2.9, -2]) {
      const { ctx, strokes } = written()
      drawGuess(ctx, 512, guess(r, facing))
      expect(crosses(strokes), `a ring of ${r}`).toEqual([])
      if (r > 28) for (const [x, y] of strokes.flat()) expect(Math.hypot(x, 2 * y), `in a ring of ${r}`).toBeGreaterThan(r * 0.7)
      else expect(strokes.flat().some(([x, y]) => Math.hypot(x, 2 * y) < r * 0.7)).toBe(r < 28 && r <= 22)
    }
  })
  const sheet = (crossed: boolean, struck: boolean) => {
    const at = { x: 10, y: 10, crossed, since: 9, hall: { hatches: [{ x: 5, y: 12 }] }, kind: 'job', name: 'Keepers’ room' }, night = { rings: [at, { kind: 'town', x: 20, y: 4, crossed: false, since: 9, name: 'Town gate', radius: 1.25 }], points: null, sighted: { hunters: [{ x: 8, y: 8, large: true }], huts: [{ x: 14, y: 9, rounds: true, aid: true }] }, ...(struck ? { struck: [{ what: 'bridge', a: { x: 3, y: 3 }, b: { x: 4, y: 3 }, since: 9 }] } : {}) } as never, { ctx, strokes } = written()
    drawMarks(ctx, AREA_SHAPE, { words: [], things: [] }, night)
    return { crosses: crosses(strokes), struck: crossesOf(AREA_SHAPE, night) }
  }
  it('stands on what is done, and on what is gone, and on nothing else he marks', () => {
    expect(sheet(false, false).crosses).toEqual([])
    expect(sheet(true, false).crosses).toHaveLength(1)
    const gone = sheet(false, true)
    expect(gone.crosses).toHaveLength(1)
    expect(Math.hypot(gone.crosses[0]![0] - gone.struck[0]![0], gone.crosses[0]![1] - gone.struck[0]![1])).toBeLessThan(4)
  })
})

describe('his words and what they name', () => {
  const of = { x: 100, y: 100, rx: 15, ry: 15 }, words = (x: number, y: number) => ({ x, y, w: 90, h: 14.4 })
  // A player walked to the building beside which "Keepers' room" stood.
  it('have a line between them as soon as the words stand farther off than they are high', () => {
    expect(tieOf(words(118, 93), of)).toBeNull()
    const [from, to] = tieOf(words(150, 60), of)!
    expect(Math.hypot(to[0] - of.x, to[1] - of.y)).toBeCloseTo(15, 5)
    expect(from[0]).toBeGreaterThanOrEqual(148)
  })
  it('and where his own ring comes between, however near they are', () => {
    expect(tieOf(words(122, 93), of)).toBeNull()
    expect(tieOf(words(122, 93), of, [{ x: 70, y: 70, w: 46, h: 60 }])).not.toBeNull()
  })
})
