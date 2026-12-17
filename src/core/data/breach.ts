/**
 * The breach (docs/design/01-mechanics.md rules 61 to 94 and tables 3.5 and 3.7). Cells are paper
 * cells; speeds are world metres a second. Numbers marked [contract J] are the contract's
 * judgment for the walked world where the document gives none; the referee may change any of them.
 */
import type { SpeciesId } from '../../contract/park.ts'

/** r62 to r65 and table 3.5's cull note. */
export const DETAIL_BREACH = {
  companions: 1,
  /** r63: the cull kills this many by the headline's strength, one fewer with a bolt hole. */
  cullPerStrength: 1,
  boltHoleSaves: 1,
  /** r64: the first this many risky acts scatter a member. */
  scatteredActs: 2,
  /** r84 */
  dieTakingHit: { fodder: 0.65, large: 0.85 },
} as const

/** r67, r83 */
export const AMMO = {
  startRounds: 12,
  startFlares: 1,
  stationRounds: 24,
  stationFlares: 1,
  /** [contract J] */
  fireSeconds: 0.3,
  rangeCells: 3,
} as const

/** r80 */
export const PLAYER = {
  walk: 3,
  sprint: 6,
  sprintSeconds: 6,
  crouch: 1.5,
  /** r74 */
  forestSpeedFactor: 0.5,
  /** [contract J] */
  radius: 0.35,
  eyeHeight: 1.65,
  useRangeMetres: 3,
  sprintRecoverPerSecond: 1,
} as const

/** r77, r93 */
export const HOLDS = {
  relaySeconds: 10,
  containSeconds: 10,
  /** r93: the headline strikes as you come within this many cells of its pen. */
  containStrikeCells: 3,
} as const

/** r81, table 3.7: fodder. */
export const FODDER = {
  packSize: 3,
  /** Rounds per animal = strength, plus one if hungry. */
  hungryExtraRounds: 1,
  noticeCells: 2,
  noticeCellsCrouched: 1,
  noticeCellsAfterShot: 3,
  crouchSeconds: 0.8,
} as const

/** r70, table 3.7: large animals. */
export const LARGE = {
  territoryCells: 5,
  sightCells: 4,
  restWalkCells: 15,
  /** Table 3.5: the stegosaurus swings at anyone within this many cells. */
  tailSwingCells: 1,
} as const

/** r88 to r91 */
export const HEADLINE = {
  strikeCells: { min: 20, max: 36 },
  /** How many strike distances the generator draws. */
  strikeDraws: 12,
  callCells: 3,
  loseSightSeconds: 5,
} as const

/** r82 [contract J for the burn and lure numbers] */
export const FLARE = {
  burnSeconds: 15,
  lureCells: 4,
} as const

/** r94 and R1: the founder share, only as the ending card's score line. */
export const FOUNDER_SHARE = {
  containPercent: 100,
  escapePercent: 35,
  perDeathPercent: 10,
  floorPercent: 5,
} as const

/** Table 3.5: the cull note (T. rex 3; velociraptor, triceratops, stegosaurus 2; dilophosaurus 1). Equals strength. */
export const CULL_BY_SPECIES: Readonly<Record<SpeciesId, number>> = {
  gallimimus: 1,
  stegosaurus: 2,
  triceratops: 2,
  dilophosaurus: 1,
  velociraptor: 2,
  tyrannosaurus: 3,
}
