/** The night's walk goes round the rocks of the cliffs (2026-12-31): a piece of his keepers' lane that no way of his joins was joined to his walk over a rock with a mast on it, and an aviary of island 257 could not be cut. */
import { expect, it } from 'vitest'
import { KIND } from '../frontback/park.ts'
import { withKind } from '../testing/isleWith.ts'
import { landIsle } from './acts.ts'
import { areaNight } from './night.ts'

it('no square of it lies under a rock, wherever a piece of lane lies behind one', () => {
  const { isle, id, area } = withKind(landIsle(1, { cashM: 1e3, crates: [] }), 'aviary'), { site } = area
  const rocks = new Set(site.terrain.flatMap((t, c) => (t === 'ridge' ? [c] : []))), free = (c: number): boolean => site.kind[c] === KIND.free && site.terrain[c] === 'open'
  const behind = [...rocks].flatMap((c) => [1, -1, 30, -30].map((d) => c + d)).filter(free)
  expect(behind.length).toBeGreaterThan(5)
  for (const c of behind) {
    const kind = site.kind.slice()
    kind[c] = KIND.lane
    const { walk } = areaNight({ ...isle, areas: isle.areas.map((a) => (a.id === id ? { ...area, site: { ...site, kind } } : a)) }, id)!.state
    expect(walk.filter((w) => rocks.has(w)), `a lane on square ${c}`).toEqual([])
  }
})
