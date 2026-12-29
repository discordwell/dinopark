/** What lies under the lawn is pressed up to it along the day's own line of sight: on the screen it stays where it was, in every turn a piece can lie. */
import { Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { applyIso, createIsoCamera, isoScreenAt } from '../../../../gfx/rigs/iso.ts'
import { Cut, tile, type Press, type V } from '../ink.ts'
import { PRESS, toEye, under } from './under.ts'
import type { Quarter } from './seam.ts'

const press = { night: false, stock: undefined } as unknown as Press, camera = createIsoCamera()
applyIso(camera, { target: { x: 0, z: 0 }, step: 1 }, 1)
const onScreen = (x: number, y: number, z: number): { x: number; y: number } => isoScreenAt(camera, 1000, 1000, x, z, y)
/** From a piece's own metres to the park's, as an entity turned by so many quarters lies (staffway.ts, runEntity). */
const laid = (turn: Quarter, [x, y, z]: V): V => new Vector3(x, y, z).applyMatrix4(new Matrix4().makeRotationY((-turn * Math.PI) / 2)).toArray() as V
const cut = (turn: Quarter, hole: readonly (readonly [number, number])[], draw: (m: Cut) => void): { at: V; ink: number }[] => {
  const m = new Cut(press), out: { at: V; ink: number }[] = []
  under(m, turn, hole, draw)
  m.facets((corners, ink) => { for (const c of corners) out.push({ at: c, ink }) })
  return out
}
const WIDE = [[-40, -40], [40, -40], [40, 40], [-40, 40]] as const, GAP = [[-3, -3], [3, -3], [3, 3], [-3, 3]] as const

describe.each([0, 1, 2, 3] as const)('what lies under the lawn, turned by %i quarters', (turn) => {
  it('is seen where it is', () => {
    const corners: V[] = [[-1, -2.5, 0.5], [1.5, -2.5, 0.5], [0.4, -6, -1.7]], got = cut(turn, WIDE, (m) => m.tri('#ffffff', ...(corners as [V, V, V])))
    expect(got).toHaveLength(3)
    const wants = corners.map((c) => onScreen(...laid(turn, c)))
    for (const { at } of got) {
      expect(at[1]).toBeGreaterThan(0)
      expect(at[1]).toBeLessThan(0.5)
      const s = onScreen(...laid(turn, at))
      expect(Math.min(...wants.map((w) => Math.hypot(w.x - s.x, w.y - s.y)))).toBeLessThan(0.01)
    }
  })

  it('hides what lies behind it, and is seen through its opening alone', () => {
    // One point on the eye's line at two depths: the nearer lies higher.
    const [ex, ez] = toEye(turn), high = (deep: number): number => Math.max(...cut(turn, WIDE, (m) => m.tri('#ffffff', [-deep * ex, -deep, -deep * ez], [-deep * ex + 0.01, -deep, -deep * ez], [-deep * ex, -deep, -deep * ez + 0.01])).map((p) => p.at[1]))
    expect(high(1)).toBeGreaterThan(high(1.1))
    const floor = cut(turn, GAP, (m) => m.quad('#ffffff', [-30, -3, 30], [30, -3, 30], [30, -3, -30], [-30, -3, -30]))
    expect(floor.length).toBeGreaterThan(0)
    // Back down the eye's line to the grass: within the opening, and up to its edges.
    const down = floor.map(({ at: [x, y, z] }) => [x - y * ex, z - y * ez] as const)
    for (const k of [0, 1] as const) { expect(Math.min(...down.map((p) => p[k]))).toBeCloseTo(-3, 4); expect(Math.max(...down.map((p) => p[k]))).toBeCloseTo(3, 4) }
  })

  it('leaves what stands above the grass as it is, and what shines its own ink', () => {
    const post = cut(turn, GAP, (m) => { m.surface = tile.evening; m.quad('#ffcc66', [0, -1, 0], [1, -1, 0], [1, 2, 0], [0, 2, 0]) })
    expect(Math.max(...post.map((p) => p.at[1]))).toBe(2)
    expect(new Set(post.map((p) => p.ink))).toEqual(new Set([0xffcc66]))
  })
})

it('presses a keeper who stands below just as it does the floor he stands on', () => {
  for (const at of [[5, -4, -7], [5.3, -2.3, -7.1], [5, 0.9, -7]] as const) {
    const p = new Vector3(at[0], at[1], at[2]).applyMatrix4(PRESS), [a, b] = [onScreen(p.x, p.y, p.z), onScreen(at[0], at[1], at[2])]
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.01)
    // Under whatever stands on the grass, his head too.
    expect(p.y).toBeLessThan(0.45)
  }
  const [floor] = cut(0, WIDE, (m) => m.tri('#ffffff', [5, -4, -7], [6, -4, -7], [5, -4, -6])), foot = new Vector3(5, -4, -7).applyMatrix4(PRESS)
  expect(foot.y).toBeCloseTo(floor!.at[1], 6)
})
