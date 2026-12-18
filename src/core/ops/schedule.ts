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
 * Sorted by tick, then pen, and spaced by `OPERATIONS.sirenQuietSeconds`.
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
  return quietBetween(out.sort((a, b) => a.tick - b.tick || a.pen - b.pen))
}

/**
 * Each siren at least `OPERATIONS.sirenQuietSeconds` after the one before it and after the day's
 * start, in order, and none past the day's last tick: pushed later where it came too soon, and
 * earlier where that would pass the day's end. A day fits three at 10 s; a fourth comes sooner.
 */
function quietBetween(sirens: readonly { tick: Tick; pen: PenId }[]): { tick: Tick; pen: PenId }[] {
  const quiet = OPERATIONS.sirenQuietSeconds * TICK_HZ
  const ticks = sirens.map((s) => s.tick as number)
  for (let i = 0; i < ticks.length; i++) ticks[i] = Math.max(ticks[i] as number, (i === 0 ? 0 : (ticks[i - 1] as number)) + quiet)
  for (let i = ticks.length - 1; i >= 0; i--) ticks[i] = Math.min(ticks[i] as number, i === ticks.length - 1 ? TICKS_PER_DAY - 1 : (ticks[i + 1] as number) - quiet)
  return sirens.map((s, i) => ({ tick: tickOf(Math.max(0, ticks[i] as number)), pen: s.pen }))
}
