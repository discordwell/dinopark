/** The one short line under the rating: what kept the most of them from an animal is what would raise it most (the coordinator, 2026-12-28). */
import { expect, it } from 'vitest'
import type { Run } from '../running/state.ts'
import { raisesOf } from './ratingView.ts'

const month = (looked: number, far: number, full: number, shut: number) => ({ pens: new Map([[1, { looked, gaveUp: { far, full, shut } }]]) })
const run = (...m: ReturnType<typeof month>[]): Pick<Run, 'today' | 'past'> => ({ today: m[0], past: m.slice(1) }) as unknown as Pick<Run, 'today' | 'past'>

it('names the worst of the three, over all zones and the last two months, and nothing where next to nobody went without', () => {
  expect(raisesOf([run(month(100, 1, 20, 0), month(100, 5, 0, 0))])).toMatch(/room/)
  expect(raisesOf([run(month(100, 1, 20, 0)), run(month(50, 60, 0, 0))])).toMatch(/paths/)
  expect(raisesOf([run(month(1000, 3, 2, 0))])).toBeNull()
  expect(raisesOf([])).toBeNull()
})
