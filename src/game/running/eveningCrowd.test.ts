/** day-2, 2026-12-24: "They are three deep at Bramble's rail", and the picture was nearly empty: a handful of people for 2,229 guests. */
import { expect, it } from 'vitest'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { penById, sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { DAY_TICKS, OPEN_TICKS, tickAt } from '../../core/running/clock.ts'
import { putOn } from '../../core/running/evening.ts'
import { playRunning } from '../../core/running/play.ts'
import { createEveningCrowd } from './eveningCrowd.ts'

it('is there by the star’s fence at dusk and at one at night, whichever animal has the night, and on no other day', () => {
  const { run } = playRunning(106, 'careful', { days: 12, leaves: true, lines: 'good' })
  expect(run.stage).toBe('closing')
  const at = (tick: number) => { run.tick = run.park.day * DAY_TICKS + tick; return createEveningCrowd().frame(run, 0.1, 0, false) }
  expect(at(tickAt(19))).toHaveLength(0)
  for (const { id } of run.park.pens) {
    // Asked for in the morning: past noon it is too late for the same day.
    run.tick = run.park.day * DAY_TICKS
    run.evenings = undefined
    run.park = { ...run.park, cashM: 100 }
    expect(putOn(run, { pen: id, ride: run.park.lines?.find((l) => l.open)?.id ?? null, ahead: 0 })).toBe(true)
    const p = penById(run.park, id)!, half = sideOf(p) * 12, x = xOf(p.corner) * 24 + half, z = yOf(p.corner) * 24 + half
    for (const tick of [tickAt(19), OPEN_TICKS + 40]) {
      const there = at(tick).filter((w) => !w.hidden)
      expect(there.length).toBeLessThanOrEqual(PLAN_LOOK.eveningGuests)
      const rail = there.filter((w) => { const off = Math.max(Math.abs(w.x - x), Math.abs(w.z - z)) - half; return off > 0 && off < 9 })
      expect(rail.length, `${p.name} at tick ${tick}`).toBeGreaterThan(35)
    }
    expect(at(tickAt(12)).every((w) => w.hidden)).toBe(true)
  }
}, 60_000)
