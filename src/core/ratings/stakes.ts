/**
 * R97: contain is a gamble whose stakes are on its card. What the night's ending pays the founder, as
 * a share of the IPO valuation, from what happened at and after the strongpoint's choice; and the
 * three numbers the choice shows before it is made.
 */
import type { ContainStakes } from '../../contract/view.ts'
import type { ParkState } from '../../contract/park.ts'
import { FOUNDER_SHARE } from '../data/breach.ts'
import { FUNDING } from '../data/economy.ts'

/** What the ending needs to know of the night (the gameplay lane says what each means in the rules). */
export interface NightFacts {
  readonly ending: 'contain' | 'escape'
  /** Contain was chosen at the strongpoint at some point. An escape after it is a contain that failed. */
  readonly containTried: boolean
  /** Lethal hits, the player's included, before contain was chosen (all of them if it never was). */
  readonly deathsOnWay: number
  /** Lethal hits after contain was chosen. */
  readonly deathsContaining: number
}

/**
 * R97: escape pays what it pays for certain; contain pays the whole value only if it is finished;
 * each death while containing costs `containDeathTimes` deaths on the way out; a contain that fails
 * pays `failedPercent`, less its deaths, which is under the escape refused (and has no floor, so it
 * stays under it when that escape is at its floor).
 */
export function founderShare(f: NightFacts): number {
  const deaths = FOUNDER_SHARE.perDeathPercent * (f.deathsOnWay + FOUNDER_SHARE.containDeathTimes * f.deathsContaining)
  if (f.ending === 'contain') return Math.max(FOUNDER_SHARE.floorPercent, FOUNDER_SHARE.containPercent - deaths)
  if (f.containTried) return Math.max(0, FOUNDER_SHARE.failedPercent - deaths)
  return Math.max(FOUNDER_SHARE.floorPercent, FOUNDER_SHARE.escapePercent - deaths)
}

/**
 * Rule 59a: the share of the company the founder still holds: all of it, less what the bridge
 * round's investors took for its money. The bridge is a second chance that costs the founder,
 * never a better road (round six).
 */
export const founderKeeps = (park: Pick<ParkState, 'rounds'>): number => (park.rounds.some((r) => r.kind === 'bridge') ? 1 - FUNDING.bridgeStakeShare : 1)

/** R97: what each side pays from here, with no further deaths, for a park valued at `valuationM`. */
export function containStakes(valuationM: number, soFar: Omit<NightFacts, 'ending'>): ContainStakes {
  const m = (share: number): number => (valuationM * share) / 100
  return {
    escapeM: m(founderShare({ ...soFar, ending: 'escape' })),
    containM: m(founderShare({ ...soFar, ending: 'contain' })),
    failM: m(founderShare({ ...soFar, ending: 'escape', containTried: true })),
  }
}
