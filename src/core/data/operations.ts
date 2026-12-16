/**
 * Operations numbers (section 3 of docs/design/01-mechanics.md: table 3.4 and rules 39 to 45,
 * with R3, R8 and R9). Percent values are percentage points a day.
 */
export const OPERATIONS = {
  /** r39 */
  days: 6,
  /** r45: days after a bridge round. */
  bridgeDays: 3,
  /** Real seconds per console day at speed 1 (seat-a: "a day passes in thirty seconds"). */
  secondsPerDay: 30,
  /** r40 */
  minBreaches: 2,
  maxConsoleBreaches: 4,
  /** R9: members in one response team. */
  teamSize: 1,
  /** Team speed on the console map, cells per second at speed 1. */
  teamCellsPerSecond: 2,
} as const

/** Table 3.4: chance a pen breaches each day, in points (percent). */
export const SMALL_BREACH = {
  perPoint: 3,
  /** base = perPoint * (strength - tier + offset) */
  offset: 2,
  hungry: 4,
  deck: 4,
  habitat: -4,
  keeperTunnel: -4,
  vetCare: -3,
  defect: 6,
  floor: 1,
} as const

/** Rule 42: guests hurt during a small breach. */
export const HURT = {
  perResponseCellPercent: 6,
  freeResponseCells: 3,
  stunMultiplier: 1.5,
  perBunkerCellPercent: 4,
  /** 300 m: the bunker's free distance from the pen. */
  bunkerFreePaperMetres: 300,
  maxPercent: 70,
  /** Halved within 500 m of the strongpoint. */
  strongpointShelterPaperMetres: 500,
  strongpointShelterMultiplier: 0.5,
  /** R8 (seat-b r48): a stun hurts this many more guests. */
  stunExtraGuests: { pack: 1, large: 2 },
} as const

/** Rule 44: stunning a strength-3 animal. */
export const STUN = {
  injuryStrength: 3,
  injuryChance: 0.3,
} as const

/** R3 (seat-d r21, r44): the underwriters' drill at the IPO. */
export const DRILL = {
  /** A bunker at least this far from every pen is a bolt hole. */
  boltHolePaperMetres: 600,
  /** Valuation lost per guest the drill's response would hurt. */
  valuationPerGuestM: 10,
} as const
