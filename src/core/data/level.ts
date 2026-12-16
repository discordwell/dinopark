/**
 * Generator numbers (rules 48 to 52, R5, R7, R11, R13 and table 3.7's minutes). Paper units.
 */
export const LEVEL = {
  /** r50: relays in all, and the minutes band the estimate must land in. */
  relays: { min: 2, max: 5 },
  minutes: { min: 25, max: 40 },
  /** Table 3.7: the estimate's minutes. */
  minutesOpening: 3,
  minutesPerCell: 0.3,
  minutesPerFight: 0.5,
  minutesPerRelay: 1,
  /** R11: share of public cells the tour should walk. */
  coverageTarget: 0.7,
  /** World metres per nav cell and the agent radius the nav grid is built for. */
  navCellSize: 1,
  agentRadius: 0.4,
} as const

/** r51 and R13: where packs wait. */
export const PACK_SPAWNS = {
  labPacks: 2,
  /** One pack per this much IPO valuation, at the best relays. */
  valuationPerPackM: 150,
  /** One pack per this many risk points, at the relays nearest the bunker. */
  riskPerPack: 20,
  /** R13: packs at each viewing point where guests were hurt. */
  perHurtSite: 1,
  packSize: { compy: 5, dilophosaurus: 2, velociraptor: 3 },
} as const
