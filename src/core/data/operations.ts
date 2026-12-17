/**
 * Operations (docs/design/01-mechanics.md rules 46 to 56 and table 3.4). Points are percentage
 * points a day.
 */
export const OPERATIONS = {
  /** r46 */
  days: 6,
  secondsPerDay: 30,
  /** r48 */
  minBreaches: 2,
  maxConsoleBreaches: 4,
  /** r49: the team walks one cell a second. */
  teamCellsPerSecond: 1,
} as const

/** Table 3.4 and r47 */
export const SMALL_BREACH = {
  perPoint: 3,
  /** base points = perPoint * (strength - tier + offset) */
  offset: 2,
  hungry: 4,
  deck: 4,
  defect: 6,
  habitat: -4,
  keeperTunnel: -4,
  floor: 1,
} as const

/** r50 and table 3.4: guests hurt. */
export const HURT = {
  perPathCellPercent: 6,
  freePathCells: 3,
  stunMultiplier: 1.5,
  maxPercent: 70,
  /** r41: within this many cells of the strongpoint the chance halves. */
  strongpointCells: 10,
  strongpointMultiplier: 0.5,
} as const

/** r55 */
export const STUN = {
  injuryStrength: 3,
  injuryChance: 0.3,
} as const

/** R68: a pen's day counts as a near miss when its breach roll lands under this many times its chance (r47) without breaching. */
export const DAY_REPORT = {
  nearMissFactor: 1.5,
} as const
