/**
 * The breach (docs/design/01-mechanics.md rules 61 to 94 and tables 3.5 and 3.7). Cells are paper
 * cells; speeds are world metres a second. Numbers marked [contract J] are the contract's
 * judgment for the walked world where the document gives none; the referee may change any of them.
 */
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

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
  /** [contract J] r82: a flare lands this far ahead where you look, or at the first wall. */
  flareThrowMetres: 12,
} as const

/** [contract J] How wide a target the rifle's ray meets, world metres, by what the actor is. */
export const SHOT_RADIUS: Readonly<Record<SpeciesId | PackSpecies, number>> = {
  compy: 0.4,
  dilophosaurus: 0.7,
  velociraptor: 0.7,
  gallimimus: 0.9,
  stegosaurus: 2,
  triceratops: 2,
  tyrannosaurus: 2.2,
}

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
  /** [contract J] Looking up or down stops short of straight up or down. */
  pitchLimit: 1.4,
  /** [contract J] World metres between footstep sounds. */
  strideMetres: 0.8,
} as const

/** r77, r93 */
export const HOLDS = {
  relaySeconds: 10,
  containSeconds: 10,
  /** r93: the headline strikes as you come within this many cells of its pen. */
  containStrikeCells: 3,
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
