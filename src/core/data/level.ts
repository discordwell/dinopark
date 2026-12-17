/**
 * The generator (docs/design/01-mechanics.md rules 68 to 79, R11 and table 3.7).
 */
export const LEVEL = {
  /** r76 */
  relays: { min: 2, max: 6 },
  minutes: { min: 30, max: 40 },
  /** R11 */
  coverageTarget: 0.7,
  /** World metres per nav cell and the agent the nav grid is built for [contract J]. */
  navCellSize: 1,
  agentRadius: 0.4,
  /** How many member-death rolls the generator draws for the runtime (cycled if a run uses more). */
  memberRollDraws: 32,
} as const

/**
 * Table 3.7's estimate: scale x (opening + perCell x tour cells + perPack x packs + perRelay x relays
 * + perStationStop x tour cells / cellsPerStationStop) minutes.
 */
export const ESTIMATE = {
  scale: 1.3,
  opening: 3,
  perCell: 0.3,
  perPack: 0.5,
  perRelay: 1,
  perStationStop: 1.5,
  cellsPerStationStop: 28,
} as const

/** r78, r79 */
export const PACK_SPAWNS = {
  labPacks: 2,
  valuationPerCrowdPackM: 150,
  packsPerLooseDilophosaurus: 1,
  packsPerLooseVelociraptor: 2,
  riskPerHuntingPack: 20,
  perIncident: 1,
} as const
