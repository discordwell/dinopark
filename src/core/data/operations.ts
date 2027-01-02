/**
 * Operations (notes/design/01-mechanics.md rules 46 to 56 and table 3.4). Points are percentage
 * points a day.
 */
export const OPERATIONS = {
  /**
   * r46 as amended (R93): the fewest opening days in which a park's danger can show itself and
   * Series B can land: two days of takings and sirens before the board pays (FUNDING.seriesB), two
   * after to show what it bought. It was six, which a stranger spent watching.
   */
  days: 4,
  /**
   * R93: a day nothing asks the player about passes by itself in seconds. It was 30, and a fourth
   * stranger spent 13 minutes watching six days go by with nothing to do in them. A siren stops the
   * clock from inside the day whatever its length, and teams walk by their own clock.
   */
  secondsPerDay: 10,
  /**
   * A siren comes at least this many seconds of the day's running clock after the one before, and a
   * day's first no sooner after the day begins, so the last decision has a few seconds of quiet
   * before the next, across a day's end too. With 10 s days the rolled times put one siren within a
   * second of the last (round five, `pnpm play:node arc`); a day fits three at this spacing.
   */
  sirenQuietSeconds: 3,
  /**
   * r48 as amended (R94): the week shows the console at least once, on its likeliest pen. It was
   * two, so a park of gentle animals met two sirens whatever its owner chose; past the first, the
   * sirens a week brings are the park's own.
   */
  minBreaches: 1,
  maxConsoleBreaches: 4,
  /** r49: the team walks one cell a second. */
  teamCellsPerSecond: 1,
} as const

/**
 * Table 3.4 and r47 as amended (R94). A pen's chance a day starts from its animal's menace, the red
 * bar the player chooses by, behind its fence: points = perMenace * menace * fence[tier]. It was
 * perPoint 3 * (strength - tier + 2), so a stegosaurus got out as often as a velociraptor and a
 * careful park of plant-eaters saw more sirens than the thrill-seeker's: the bar the player read
 * said nothing about the week. Now a gallimimus behind wire is 2 points, a velociraptor 14, a
 * tyrannosaurus 18, and each heavier fence halves it.
 */
export const SMALL_BREACH = {
  perMenace: 2,
  fence: { 1: 1, 2: 0.5, 3: 0.25 } as Readonly<Record<number, number>>,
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
