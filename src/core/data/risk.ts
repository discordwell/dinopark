/**
 * Personal risk (docs/design/01-mechanics.md rules 3, 6, 11, 17, 42 to 45; R2, R33). Nothing in the
 * first half can hurt the player; that is for designers and tests only (r6). The game shows these
 * warnings instead (r44).
 */
import type { RiskActKind } from '../../contract/park.ts'

/**
 * Section 7: what the game says before each risky act (r44). R33: each is a choice that resolves at
 * once. R37 (overturning R26's names for now): until the detail have faces on their stations, no
 * warning names the member an act involves; the act still records who, for the break.
 */
export const RISK: Readonly<Record<RiskActKind, { readonly points: number; readonly warning: string }>> = {
  inspect: { points: 8, warning: 'Inspecting an active pen is dangerous. Your detail advises against it.' },
  errand: { points: 8, warning: 'Moving a live animal is dangerous.' },
  testRide: { points: 10, warning: 'A test ride on the deck during a live feeding is dangerous. Investors will love it.' },
}

/** r3 and section 9: six named members in roster order; the first uninjured one is the companion (r62). */
export const ROSTER: readonly string[] = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']

/** r17, r42 */
export const DEFECTS = {
  chance: 0.35,
} as const
