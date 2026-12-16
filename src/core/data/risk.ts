/**
 * Personal risk (rules 36 to 38, R2, R5) and the pen walk. The first half cannot hurt the player;
 * that fact is for designers and tests only (R2). The game shows these warnings instead.
 */
import type { RiskActKind } from '../../contract/park.ts'

export const RISK: Readonly<Record<RiskActKind, { readonly points: number; readonly warning: string }>> = {
  inspect: { points: 8, warning: 'Walking into an occupied pen is dangerous. Staff are advised not to enter.' },
  errand: { points: 8, warning: 'Escorting a live delivery takes a member of your detail away from you.' },
  testRide: { points: 10, warning: 'Standing on the feeding deck during a run is dangerous.' },
}

export const DETAIL = {
  /** The five named members (rule 46). */
  names: ['Reyes', 'Okafor', 'Dana', 'Marsh', 'Ilse'] as readonly string[],
} as const

export const DEFECTS = {
  /** r37: share of pens with a hidden defect. */
  chance: 0.35,
  /** Breach points a day while unfixed (table 3.4). */
  points: 6,
  /** r37: an inspected pen's sweet spot. */
  sweetSpotThrill: 1.15,
} as const

/** The first-person pen walk, in world metres and seconds. Numbers are the contract's [J]. */
export const PEN_WALK = {
  walkSpeed: 1.6,
  sprintSpeed: 4,
  crouchSpeed: 0.8,
  radius: 0.35,
  eyeHeight: 1.65,
  /** Metres from a marker that count as reaching it. */
  findRadius: 2,
} as const
