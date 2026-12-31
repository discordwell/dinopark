/** The price on a drawing's tile is the one he pays as he sets it down whole, wherever that is: it said "half its price", and of what stood nowhere (the coordinator, 2026-12-28). */
import { expect, it } from 'vitest'
import { playRunning } from '../running/play.ts'
import { coasterPrice, drawingM, drawingOf, placed } from './coasterAct.ts'
import { runFor } from './coaster.ts'
import { TURNS } from './park.ts'

it('costs what its tile says, whichever way round it is set', () => {
  let tried = 0
  for (const seed of [3, 4, 5, 8]) {
    const { park } = playRunning(seed, 'careful', { days: 12, coasters: 'good', leaves: true }).run
    for (const c of park.coasters ?? []) for (const turn of TURNS) {
      const d = drawingOf(c, 1, 5), station = { ...c.station, corner: 30 * 14 + 14, turn }, track = placed(d, station), run = runFor({ station, track })
      // Off the edge of the plan nothing can be set down, and a piece there has no price.
      if (!run || track.some((n) => n.cell < 0)) continue
      expect(coasterPrice(park, station, track, run, null, d).priceM).toBeCloseTo(drawingM(d), 1)
      tried++
    }
  }
  expect(tried).toBeGreaterThan(3)
}, 120_000)
