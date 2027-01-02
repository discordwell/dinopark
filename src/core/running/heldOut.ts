/**
 * One that is due while nobody may get out: a ride is on its test run, or he sits in one. It had been counted down all the same, "Bruno breaks out in 1 s: storm", and with the zoo closed for it the storm was over before the train came home;
 * nobody went, and the next storm was told at once (2027-01-02). What is counted down comes: nothing is while it is held, and then whoever the storm had let out goes, after seconds that are counted, storm or not.
 */
import type { Case } from '../control/state.ts'
import { RUN_CLOCK } from '../data/running.ts'

/** Seconds of the clock's first speed that are counted down once nothing holds it any more. */
const COUNTS = 6
/** The same break with the storm gone by. */
const dry = <D extends { readonly case: Case }>(d: D): D => { const { empty: _, ...c } = d.case; return { ...d, case: { ...c, rain: false, kind: c.kind === 'rain' ? 'hunter' : c.kind } } }

export interface HeldOut<D> {
  /** Asked at each tick: who goes now, of who is due by the rules, or was while it was held. */
  due(now: D | null, holds: boolean, tick: number): D | null
  /** Who is counted down for it, and the tick at which it goes. */
  next(): { readonly who: D; readonly at: number } | null
}
/** `there`: whether its animal is there yet. Only who goes in a storm is kept: any other is due for as long as nothing is done about it. */
export function createHeldOut<D extends { readonly case: Case }>(there: (who: D) => boolean): HeldOut<D> {
  let kept: { readonly who: D; readonly at: number | null } | null = null
  return {
    due(now, holds, tick) {
      if (holds) { if (now?.case.rain) kept = { who: now, at: null }; else if (kept) kept = { ...kept, at: null }; return null }
      if (now) { kept = null; return now }
      if (!kept || !there(kept.who)) return (kept = null)
      const at = kept.at ?? tick + COUNTS * RUN_CLOCK.ticksASecond
      kept = { ...kept, at }
      if (tick < at) return null
      const { who } = kept
      kept = null
      return dry(who)
    },
    next: () => (kept && kept.at !== null ? { who: kept.who, at: kept.at } : null),
  }
}
