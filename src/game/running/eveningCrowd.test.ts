/** day-2, 2026-12-24: "They are three deep at Bramble's rail", and the picture was nearly empty: a handful of people for 2,229 guests. */
import { expect, it } from 'vitest'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { penById, sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { MONTH_TICKS } from '../../core/running/clock.ts'
import { putOn } from '../../core/running/evening.ts'
import { playRunning } from '../../core/running/play.ts'
import { createEveningCrowd } from './eveningCrowd.ts'
import { EVENING } from './walkTime.ts'

it('is there by the star’s fence once the light goes and till it is over, whichever animal has the night, and in no other month', () => {
  const { run } = playRunning(107, 'careful', { days: 12, leaves: true, lines: 'good' })
  expect(run.stage).toBe('closing')
  const at = (tick: number) => { run.tick = run.park.day * MONTH_TICKS + tick; return createEveningCrowd().frame(run, 0.1, 0, false) }
  expect(at(EVENING.sets)).toHaveLength(0)
  for (const { id } of run.park.pens) {
    // Asked for as the month begins: past its middle it is too late for the same one.
    run.tick = run.park.day * MONTH_TICKS
    run.evenings = undefined
    run.park = { ...run.park, cashM: 100 }
    expect(putOn(run, { pen: id, ride: run.park.lines?.find((l) => l.open)?.id ?? null, ahead: 0 })).toBe(true)
    const p = penById(run.park, id)!, half = sideOf(p) * 12, x = xOf(p.corner) * 24 + half, z = yOf(p.corner) * 24 + half
    for (const tick of [EVENING.sets, EVENING.over]) {
      const there = at(tick).filter((w) => !w.hidden)
      expect(there.length).toBeLessThanOrEqual(PLAN_LOOK.eveningGuests)
      const rail = there.filter((w) => { const off = Math.max(Math.abs(w.x - x), Math.abs(w.z - z)) - half; return off > 0 && off < 9 })
      expect(rail.length, `${p.name} at tick ${tick}`).toBeGreaterThan(35)
    }
    expect(at(MONTH_TICKS / 3).every((w) => w.hidden)).toBe(true)
  }
}, 60_000)
