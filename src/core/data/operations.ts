/**
 * Operations (docs/design/01-mechanics.md rules 46 to 56 and table 3.4). Points are percentage
 * points a day.
 */
export const OPERATIONS = {
  /** r46 */
  days: 6,
  /**
   * R93: a day nothing asks the player about passes by itself in seconds. It was 30, and a fourth
   * stranger spent 13 minutes watching six days go by with nothing to do in them. A siren stops the
   * clock from inside the day whatever its length, and teams walk by their own clock.
   */
  secondsPerDay: 10,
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

/**
 * r55 as amended (R86): every stun sends the member who staffs the sending station with the team,
 * and the animal may injure them, by its strength (table 3.4); an injured member misses the night and
 * counts as an incident (r51). It was strength 3 only, at 30%, so a stun on anything smaller cost
 * nothing and a siren near a station was no decision. At these chances a stun is the cheaper button
 * for a strength-1 animal, about even with lethal for strength 2, and dearer for a tyrannosaurus.
 */
export const STUN = {
  injuryChance: { 1: 0.1, 2: 0.2, 3: 0.5 } as Readonly<Record<number, number>>,
} as const

/** R9: the standing order "stun unless strength 3" (scripted players only) answers with lethal rounds from this strength. */
export const STANDING_ORDERS = { lethalFromStrength: 3 } as const

/** R68: a pen's day counts as a near miss when its breach roll lands under this many times its chance (r47) without breaching. */
export const DAY_REPORT = {
  nearMissFactor: 1.5,
} as const
