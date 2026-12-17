/**
 * Personal risk (docs/design/01-mechanics.md rules 3, 5, 6, 11, 17, 42 to 45; R2) and the pen walk.
 * Nothing in the first half can hurt the player; that is for designers and tests only (r6). The
 * game shows these warnings instead (r44).
 */
import type { RiskActKind } from '../../contract/park.ts'

/**
 * Section 7: what the game says before each risky act; `{member}` is the member it names (r44).
 * R26: every warning names who pays: the errand's sentence names its escort, and the inspection and
 * the test ride add `names`, the sentence that names theirs (riskWarning in src/core/park/penWalk.ts).
 */
export const RISK: Readonly<Record<RiskActKind, { readonly points: number; readonly role: 'cover' | 'escort' | 'spotter'; readonly warning: string; readonly names: string | null }>> = {
  inspect: { points: 8, role: 'cover', warning: 'Entering an active pen is dangerous. Your detail advises against it.', names: '{member} goes in with you.' },
  errand: { points: 8, role: 'escort', warning: 'Escort duty takes {member} off the rota. Moving a live animal is dangerous.', names: null },
  testRide: { points: 10, role: 'spotter', warning: 'Standing on the deck during a live run is dangerous. Investors will love it.', names: '{member} spots for you.' },
}

/** r5: the warning on the demo walk. */
export const DEMO_WALK_WARNING = 'Entering an active pen is dangerous.'

/** r3 and section 9: six named members in roster order; the first uninjured one is the companion (r62). */
export const ROSTER: readonly string[] = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']

/** r17, r42 */
export const DEFECTS = {
  chance: 0.35,
} as const

/** The first-person pen walk, world metres and seconds [contract J]; speeds as the breach (r80). */
export const PEN_WALK = {
  eyeHeight: 1.65,
  radius: 0.35,
  /** Metres from a marker that count as reaching it. */
  findRadius: 2,
  /** Seconds of holding use at the gate that end the walk. */
  leaveHoldSeconds: 1,
  /** Radians the view may look up or down. */
  maxPitch: 1.4,
  /** Metres the sweet spot and the defect keep from the fence when drawn. */
  markerInsetMetres: 3,
} as const
