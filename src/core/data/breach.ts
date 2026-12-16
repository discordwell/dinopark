/**
 * Breach numbers (section 3 of docs/design/01-mechanics.md: table 3.7, rules 46 to 57, rulings
 * R4, R5, R12, R13). World speeds and ranges, marked [contract J], are the contract's judgment for
 * the walked world at CELL_WORLD_METRES; the referee and the simulation may change any of them here.
 */
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

export const DETAIL_BREACH = {
  /** r46 */
  size: 5,
  /** R4: the cull's size by the headline's strength; one member always leaves with you. */
  cullByStrength: { 1: 1, 2: 1, 3: 1 } as Readonly<Record<number, number>>,
  alwaysWithYou: 1,
  /** r54: chance a member who takes a lethal hit for you dies. */
  dieTakingHit: { fodder: 0.65, large: 0.85 },
} as const

export const AMMO = {
  /** r53 */
  startRounds: 12,
  stationRefill: 24,
  roundsPerPackStrength: 3,
  startFlares: 2,
  stationFlares: 2,
  /** [contract J] */
  fireCooldownSeconds: 0.35,
  rangeMetres: 40,
} as const

/** R13 and seat-d r56: the headline's strikes. Distances are paper metres. */
export const HEADLINE = {
  /** The walking distance to each strike is drawn uniformly from this range. */
  strikeWalkPaperMetres: { min: 600, max: 1100 },
  callPaperMetres: 150,
  loseSightSeconds: 4,
  /** [contract J] */
  huntSpeed: 6.5,
  attackRangeMetres: 4,
} as const

/** r49 and table 3.7: territories and encounters. */
export const TERRITORY = {
  cells: 5,
  encounterPerCell: 0.04,
  quietCellsAfter: 15,
} as const

/** Flares (R13, seat-b): a flare draws the headline off. */
export const FLARE = {
  burnSeconds: 12,
  lureRadiusMetres: 60,
} as const

/** Rule 57 and R1: the founder share, only as the ending card's score line. */
export const FOUNDER_SHARE = {
  contain: 1,
  escape: 0.35,
  perDeath: 0.1,
  floor: 0.05,
  /** R1: the score line counts these deaths. */
} as const

/** Movement and fights in the walked world. All [contract J]. */
export const PLAYER = {
  walkSpeed: 2.2,
  sprintSpeed: 5,
  crouchSpeed: 1.1,
  radius: 0.35,
  eyeHeight: 1.65,
  interactRadius: 2.5,
  /** R13: a strike also ends when the player reaches a station. */
  stationRadius: 6,
} as const

export const ANIMAL_BREACH: Readonly<Record<SpeciesId | PackSpecies | 'compy', { readonly speed: number; readonly health: number; readonly radius: number; readonly biteRange: number; readonly sightMetres: number }>> = {
  gallimimus: { speed: 7, health: 3, radius: 0.6, biteRange: 0, sightMetres: 20 },
  stegosaurus: { speed: 2.5, health: 40, radius: 2, biteRange: 4, sightMetres: 15 },
  triceratops: { speed: 6, health: 40, radius: 1.8, biteRange: 3.5, sightMetres: 25 },
  dilophosaurus: { speed: 4.5, health: 3, radius: 0.6, biteRange: 1.8, sightMetres: 25 },
  velociraptor: { speed: 6, health: 3, radius: 0.5, biteRange: 1.8, sightMetres: 35 },
  tyrannosaurus: { speed: 6.5, health: Infinity, radius: 2.2, biteRange: 4, sightMetres: 45 },
  compy: { speed: 4, health: 1, radius: 0.25, biteRange: 1, sightMetres: 15 },
}
