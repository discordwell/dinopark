/**
 * What closing for a storm costs (data/storm.ts `takes`): a month played with the zone closed against the same month with no storm, as a share of what a month takes there.
 *   node tools/areas/stormCosts.ts zoo|isle SEED [DAYS]      one game, a minute at the most; several side by side
 */
import { startIsle, tickIsle } from '../../src/core/areas/run.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { STORM } from '../../src/core/data/storm.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { tickRun } from '../../src/core/running/step.ts'
import type { Storms } from '../../src/core/running/storm.ts'

const [what = 'zoo', seed = '1', days = what === 'zoo' ? '6' : '12'] = process.argv.slice(2), n = Number(seed)
/** One in the middle of the month that begins at `from`, closed from when it is told till it is over; nobody is out in it. */
const shutAt = (from: number, tick: number, area?: HeartId): Storms | undefined => {
  const on = from + MONTH_TICKS / 2
  return tick >= from && tick < on + STORM.lasts * MONTH_TICKS ? { n: 1, since: 0, now: { ...(area ? { area } : {}), pen: -1, on, told: tick, shut: true } } : undefined
}
const says = (where: string, lostM: number, monthM: number): void => console.log(`${what} ${n} ${where}: $${lostM.toFixed(2)}M of $${monthM.toFixed(2)}M a month, ${(lostM / monthM).toFixed(2)}`)
if (what === 'zoo') {
  const { run } = playRunning(n, 'careful', { days: Number(days), answers: 'closed' }), from = Math.ceil(run.tick / MONTH_TICKS) * MONTH_TICKS
  const month = (shut: boolean): { readonly cashM: number; readonly tookM: number } => {
    const r = structuredClone(run)
    while (r.tick < from + 1.5 * MONTH_TICKS) { r.storms = shut ? shutAt(from, r.tick) : undefined; r.escape = null; r.unrest = new Map(); tickRun(r) }
    return { cashM: r.park.cashM, tookM: r.past.at(-1)!.takenM }
  }
  const open = month(false)
  says('the zoo', open.cashM - month(true).cashM, open.tookM)
} else {
  const { isle } = playIsle(n, landingZoo(n), 'sensible', Number(days)), from = (isle.day + 1) * MONTH_TICKS
  const month = (area: HeartId | null): number => {
    const r = startIsle({ ...isle, storms: undefined })
    while (r.tick < from + 1.5 * MONTH_TICKS) { r.isle = { ...r.isle, storms: area ? shutAt(from, r.tick, area) : undefined, unrest: [] }; r.escape = null; tickIsle(r) }
    return r.isle.cashM
  }
  const open = month(null)
  // A zone with no animals loses nothing by it, and no storm is told for one.
  for (const a of readIsle(isle).areas) if (a.area.site.pens.length) says(a.area.id, open - month(a.area.id), a.takesM)
}
