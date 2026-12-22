/** The cliffs' two sleights: a hole laid on the ground that looks as it would from the day's one camera, and a net that settles between its masts. */
import { Vector3, type Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { Cut } from '../../ink.ts'
import { lookStock } from '../../press.ts'
import { CLIFF, cliffs, sunk, unsunk } from './index.ts'
import { hang } from './net.ts'

/** Where a point is drawn: across the page and up it, by the day's camera (yaw 45, pitch 30). */
const page = (p: Vector3): [number, number] => [(p.x - p.z) * Math.SQRT1_2, -(p.x + p.z) * Math.SQRT1_2 * 0.5 + p.y * Math.cos(Math.PI / 6)]

describe('the gorge under the ground', () => {
  const deep = CLIFF.gorge.deepM
  it('is laid on the ground where the camera would see it down there', () => {
    for (const [x, y, z] of [[-40, -27, -20], [10, -8, -30], [60, -1, 0]] as const) {
      const [a, b, c] = unsunk(x, y, z, deep), was = page(new Vector3(x, y, z)), is = page(new Vector3(a, b, c))
      expect(b).toBeGreaterThan(0)
      expect(is[0]).toBeCloseTo(was[0], 6)
      expect(is[1]).toBeCloseTo(was[1], 6)
    }
    expect(unsunk(3, 12, 4, deep)).toEqual([3, 12, 4])
  })
  it('shows nothing past its lip, and what is nearer the eye stays in front', () => {
    const m = new Cut(lookStock('builder'))
    // A floor much wider than the hole, and a box standing on it.
    m.box('#2b4459', 0, -deep - 1, 0, 900, 2, 900)
    m.box('#ed4034', -40, -deep + 5, -20, 10, 10, 10)
    const mesh = sunk(m.finish(false) as Mesh, cliffs.opening, deep), p = mesh.geometry.getAttribute('position')
    const xs = cliffs.opening.map((o) => o[0]), zs = cliffs.opening.map((o) => o[1])
    expect(p.count).toBeGreaterThan(0)
    for (let i = 0; i < p.count; i++) {
      expect(p.getX(i)).toBeGreaterThanOrEqual(Math.min(...xs) - 0.01)
      expect(p.getX(i)).toBeLessThanOrEqual(Math.max(...xs) + 1.5)
      expect(p.getZ(i)).toBeLessThanOrEqual(Math.max(...zs) + 1.5)
      expect(p.getY(i)).toBeGreaterThan(0)
      expect(p.getY(i)).toBeLessThan(1.3)
    }
  })
  it('is cut to the size every piece agrees on, and gives the animals places on what is drawn', () => {
    for (const [x, z] of cliffs.opening) { expect(Math.abs(x)).toBeLessThanOrEqual(CLIFF.gorge.w / 2); expect(Math.abs(z)).toBeLessThanOrEqual(CLIFF.gorge.d / 2) }
    expect(cliffs.perches.some((q) => q.hang)).toBe(true)
    expect(cliffs.perches.some((q) => !q.hang)).toBe(true)
    for (const q of cliffs.perches) { expect(q.y).toBeLessThan(0); expect(q.y).toBeGreaterThanOrEqual(-deep) }
  })
})

describe('the net', () => {
  const pins = [[0, 0], [220, 10], [200, 160], [10, 140], [110, 70]].map(([x, z]) => ({ x: x!, z: z!, y: 52 }))
  it('hangs from every mast, sags between them, and covers nothing outside them', () => {
    const net = hang(pins)!
    for (const p of pins) expect(net.over(p.x, p.z)).toBeGreaterThan(44)
    const middle = net.over(60, 40)
    expect(middle).toBeLessThan(50)
    expect(middle).toBeGreaterThan(26)
    expect(net.over(-30, 70)).toBe(0)
    expect(net.outline).toHaveLength(4)
  })
  it('leaves them room to fly however wide it is hung', () => {
    // Four masts at the corners of the whole site, and one in the middle: wider than the rope ever lets it be.
    const wide = hang([[0, 0], [700, 0], [700, 460], [0, 460], [350, 230]].map(([x, z]) => ({ x: x!, z: z!, y: 52 })))!
    for (const k of wide.knots) expect(k.y).toBeGreaterThan(22)
  })
  it('is nothing between two masts, or three in a row', () => {
    expect(hang(pins.slice(0, 2))).toBeNull()
    expect(hang([{ x: 0, y: 52, z: 0 }, { x: 50, y: 52, z: 0 }, { x: 100, y: 52, z: 0 }])).toBeNull()
  })
})
