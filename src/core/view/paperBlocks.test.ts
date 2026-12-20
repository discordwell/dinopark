/**
 * Look round thirty-two (R199, ruling F's drawing half; night-step-22: "caught on walls among the buildings by the start",
 * "did not know which way the railing ran"): the held paper draws what stops a walk, as the park was built. The owner:
 * "The map is of the park in a pristine state." So a pen whose animal is out at night (its fence open) is fenced on the
 * paper as built, and the wrecks, which are the night's, are never drawn.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { cellX, cellY } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { SITE } from '../data/scale.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { paperBlocks } from './paperBlocks.ts'
import { blockerKindOf } from '../../level/geometry.ts'

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6

describe.each(REFERENCE_PARK_NAMES)("the paper's fences on %s", (name) => {
  const found = referencePark(name)
  const act = withWay(nightOf(found.park, found.seed as Seed).act, 'map')
  const blocks = paperBlocks(act.level, act.park)
  /** Whether a block lies along the cell edge from (x0, y0) to (x1, y1), site cells. */
  const along = (x0: number, y0: number, x1: number, y1: number) =>
    blocks.some(({ a, b }) => {
      const flat = near(a.y, b.y) && near(a.y, y0) && near(y0, y1)
      const upright = near(a.x, b.x) && near(a.x, x0) && near(x0, x1)
      const [lo, hi] = flat ? [Math.min(a.x, b.x), Math.max(a.x, b.x)] : [Math.min(a.y, b.y), Math.max(a.y, b.y)]
      const mid = flat ? (x0 + x1) / 2 : (y0 + y1) / 2
      return (flat || upright) && lo <= mid && mid <= hi
    })

  it('fences every pen all round as built, its animal out or not', () => {
    const glass = (x: number, y: number) => act.level.grid[x + y * SITE.width] === 'glass'
    for (const pen of act.park.pens) {
      const cells = penCells(pen)
      const own = (x: number, y: number) => cells.some((o) => cellX(o) === x && cellY(o) === y)
      for (const c of cells) {
        const [x, y] = [cellX(c), cellY(c)]
        if (glass(x, y)) continue
        const sides = [[0, -1, x, y, x + 1, y], [0, 1, x, y + 1, x + 1, y + 1], [-1, 0, x, y, x, y + 1], [1, 0, x + 1, y, x + 1, y + 1]] as const
        for (const [dx, dy, x0, y0, x1, y1] of sides) {
          if (own(x + dx, y + dy) || glass(x + dx, y + dy)) continue
          expect(along(x0, y0, x1, y1), `pen ${pen.id}, cell ${c}, side ${dx},${dy}`).toBe(true)
        }
      }
    }
  })

  it('draws the town gate and the checkpoint\'s booth, and never a wreck', () => {
    const m = act.level.cellWorldMetres
    const kinds = (prefix: string) => act.level.geometry.colliders.filter((c) => c.id.startsWith(prefix) && blockerKindOf(c) !== null)
    const hit = (prefix: string) => kinds(prefix).some((c) => c.shape.kind === 'wall' && blocks.some(({ a, b }) => near(a.x * m, c.shape.kind === 'wall' ? c.shape.a.x : 0) && near(a.y * m, c.shape.kind === 'wall' ? c.shape.a.z : 0)))
    expect(kinds('way:gate:').length).toBeGreaterThan(0)
    expect(hit('way:gate:')).toBe(true)
    expect(hit('way:booth:')).toBe(true)
    expect(kinds('way:wreck:').length).toBeGreaterThan(0)
    expect(hit('way:wreck:')).toBe(false)
  })
})

it('a pen whose animal is out at night is one of the test parks\' (so the pristine fence is tested)', () => {
  const out = REFERENCE_PARK_NAMES.some((name) => {
    const found = referencePark(name)
    return nightOf(found.park, found.seed as Seed).act.level.grid.includes('emptyPen')
  })
  expect(out).toBe(true)
})
