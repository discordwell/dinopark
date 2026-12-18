/** Unit `ops`. Rules 47 and 48: which pens breach on a day, and when. */
import type { PenId, Seed, Tick } from '../../contract/ids.ts'
import type { OperationsState } from '../../contract/operations.ts'
import type { OpenPark, RiskRecord } from '../../contract/park.ts'
import { OPERATIONS } from '../data/operations.ts'
import { TICK_HZ } from '../data/scale.ts'
import { tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { breachPoints } from './chance.ts'

export const TICKS_PER_DAY = OPERATIONS.secondsPerDay * TICK_HZ

/** The stream that decides whether and when a pen breaches on a day. */
const penDayRng = (seed: Seed, day: number, pen: PenId) => createRng(seed).fork(`ops:day:${day}:pen:${pen}`)

/** r47: the pen's breach roll for a day, under its chance to breach (R68 reads how close it came). */
export const breachRoll = (seed: Seed, day: number, pen: PenId): number => penDayRng(seed, day, pen).next()

/**
 * Rolls each pen with `createRng(seed).fork('ops:day:<day>:pen:<id>')`; on the last day forces the
 * likeliest pens until there have been OPERATIONS.minBreaches. Pens waiting for a replacement skip.
 * Sorted by tick, then pen.
 */
export function rollDay(seed: Seed, park: OpenPark, risk: RiskRecord, ops: OperationsState, day: number): { readonly tick: Tick; readonly pen: PenId }[] {
  const out: { tick: Tick; pen: PenId }[] = []
  const candidates: { pen: PenId; points: number; tick: Tick }[] = []
  for (const pen of park.pens) {
    if (ops.replacing.includes(pen.id)) continue
    const rng = penDayRng(seed, day, pen.id)
    const points = breachPoints(park, risk, pen.id).points
    const breaches = rng.next() < points / 100
    const tick = tickOf(rng.int(TICKS_PER_DAY))
    if (breaches) out.push({ tick, pen: pen.id })
    else candidates.push({ pen: pen.id, points, tick })
  }
  // r48 (R94): the last opening day makes up the minimum, likeliest pens first (on a tie, the pen placed first).
  if (day === OPERATIONS.days) {
    candidates.sort((a, b) => b.points - a.points || a.pen - b.pen)
    for (const c of candidates) {
      if (ops.consoleBreaches + out.length >= OPERATIONS.minBreaches) break
      out.push({ tick: c.tick, pen: c.pen })
    }
  }
  return out.sort((a, b) => a.tick - b.tick || a.pen - b.pen)
}
