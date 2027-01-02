/**
 * Personal risk (notes/design/01-mechanics.md rules 3, 6, 11, 17, 42 to 45; R2, R39). Nothing in the
 * first half can hurt the player; that is for designers and tests only (r6). The advisor calls a near
 * seat risky instead (r44, src/core/data/advisor.ts).
 */
import type { RiskActKind } from '../../contract/park.ts'

/**
 * R39: where you sit. The player occupies one command center (`park.bunker`) and may build more and
 * move between them. One close to the animals watches the pens within `watchCells` cells (straight
 * line, nearest cell to nearest cell) and shows what a far one cannot, the effects R33's three
 * stand-in acts had: a watched pen's hidden defect is found and fixed and its moments get the sweet
 * spot (the inspection, r17, r42); a small breach in a watched pen is answered as if the team's walk
 * were `soonerCells` shorter (r50); and investors value the park `valuationShare` more at the bell
 * when the seat watches the headline's pen (the test ride, r58). It is risky only at the break: every
 * operations day that starts in a seat watching a pen records a risky act of `pointsPerDay` (r45),
 * naming the member on watch with you, and the occupied dome is the one the claw comes through.
 */
export const SEAT = {
  watchCells: 4,
  soonerCells: 3,
  valuationShare: 0.1,
  pointsPerDay: 8,
} as const

/** What a risky act counts for at the break (r45): R39's one act, a day in a seat that watches a pen. */
export const RISK: Readonly<Record<RiskActKind, { readonly points: number }>> = {
  seat: { points: SEAT.pointsPerDay },
}

/** r3 and section 9: six named members in roster order; the first uninjured one is the companion (r62). */
export const ROSTER: readonly string[] = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']

/**
 * R37: each security station is staffed by one member of the detail, in the order the stations were
 * built, from `firstMember` on (the one before stays beside you in the command center), round again
 * when there are more stations than members. The station's member is who goes with its team.
 */
export const STATION_STAFF = { firstMember: 1 } as const

/** r17, r42 */
export const DEFECTS = {
  chance: 0.35,
} as const
