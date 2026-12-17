/**
 * The breach's animals (docs/design/01-mechanics.md rules 68 to 73, 81, 82, 88 to 93 and table
 * 3.7), owned by unit `breach-animals`. Cells are paper cells. Numbers marked [contract J] are the
 * contract's judgment for the walked world where the document gives none.
 */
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
