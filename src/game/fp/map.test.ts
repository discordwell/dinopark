/** The breach map's labels (src/game/fp/map.ts): none overlaps another or a mark, none leaves the frame. */
import { describe, expect, test } from 'vitest'
import { placeLabels, type LabelAsk, type Rect } from './map.ts'

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

describe('map labels', () => {
  test('crowded marks: every placed label is inside the frame and clear of the others and of the marks', () => {
    // The old map's trouble: a relay and a pack on one spot, two packs on another, a mark at the edge.
    const frame = { x: 0, y: 0, w: 300, h: 200 }
    const at = [[100, 100], [102, 101], [180, 60], [181, 60], [296, 100], [150, 4], [100, 120]]
    const marks = at.map(([x, y]) => ({ x: x! - 6, y: y! - 6, w: 12, h: 12 }))
    const asks: LabelAsk[] = at.map(([x, y], i) => ({ text: `label ${i}`, w: 60, h: 14, ax: x!, ay: y!, r: 6, must: i === 0 }))
    const spots = placeLabels(asks, marks, frame)
    const placed = spots.filter((s): s is Rect => s !== null)
    expect(placed.length).toBeGreaterThanOrEqual(5)
    for (const [i, s] of placed.entries()) {
      expect(s.x >= frame.x && s.y >= frame.y && s.x + s.w <= frame.w && s.y + s.h <= frame.h).toBe(true)
      for (const other of placed.slice(i + 1)) expect(overlap(s, other)).toBe(false)
    }
    spots.forEach((s, i) => {
      if (s && i !== 0) for (const m of marks) expect(overlap(s, m)).toBe(false)
    })
  })
})
