/** home/paper-map (R240): "Labels never lie over what they name or over each other", for whatever lies on the sheet. */
import { describe, expect, it } from 'vitest'
import { around, overlap, placeWords, roomsIn, type Ground, type Wish } from './labels.ts'
import { scatter, type Box } from './sheet.ts'

const field: Box = { x: 0, y: 0, w: 600, h: 400 }

describe('where names go', () => {
  it('keeps every name off every thing and every other name on a crowded sheet', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const next = scatter(seed)
      // Buildings on a grid's cells, close enough that their first choices clash.
      const things = Array.from({ length: 26 }, (_, i): Box => ({ x: 25 + (i % 7) * 80 + next() * 20, y: 30 + Math.floor(i / 7) * 90 + next() * 30, w: 20 + next() * 12, h: 20 }))
      const ground: Ground[] = things.map((box) => ({ box, cost: Infinity }))
      const wishes = things.map((t, i): Wish => {
        const w = 30 + next() * 40
        return { id: String(i), w, h: 9, spots: around(t, w, 9, 1.5, { rings: 6 }) }
      })
      const placed = [...placeWords(wishes, ground, field).values()]
      expect(placed.filter((p) => !p.clear)).toEqual([])
      placed.forEach((p, i) => {
        for (const t of things) expect(overlap(p.box, t)).toBe(0)
        for (const o of placed.slice(i + 1)) expect(overlap(p.box, o.box)).toBe(0)
      })
    }
  })

  it('finds the free ground of a pen of any shape, clear of its gates', () => {
    const cell = (x: number, y: number): Box => ({ x: x * 28, y: y * 28, w: 28, h: 28 })
    // An L of cells, a gate at its foot.
    const cells = [cell(0, 0), cell(0, 1), cell(0, 2), cell(1, 2), cell(2, 2)]
    const gate: Box = { x: 60, y: 78, w: 18, h: 8 }
    const rooms = roomsIn(cells, [gate], { w: 12, h: 12 })
    expect(rooms.length).toBeGreaterThan(0)
    for (const r of rooms) {
      expect(overlap(r, gate)).toBe(0)
      expect(cells.reduce((sum, c) => sum + overlap(r, c), 0)).toBeCloseTo(r.w * r.h, 6)
    }
  })
})
