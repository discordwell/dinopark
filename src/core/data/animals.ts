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
  /** Section 5: a hunting pack comes for you from this many cells, without sight. */
  huntCells: 6,
  /** Section 5: it stalks to this many world metres, then crouches. */
  stalkMetres: 8,
  /** Section 5: a leap carries this many world metres along its line. */
  leapMetres: 10,
  /** Section 5: out of sight this long, the pack goes back to feeding. */
  forgetSeconds: 10,
  /** [contract J] Seconds `alert` lasts before the pack stalks. */
  alertSeconds: 0.5,
  /** [contract J] World metres a second through the air. */
  leapSpeed: 16,
  /** [contract J] How far from the pack's cell centre its animals feed, world metres. */
  feedSpreadMetres: 2,
} as const

/** r70, table 3.7: large animals. */
export const LARGE = {
  territoryCells: 5,
  sightCells: 4,
  restWalkCells: 15,
  /** Table 3.5: the stegosaurus swings at anyone within this many cells. */
  tailSwingCells: 1,
  /** Section 5: a loose one wanders its territory at this many world metres a second. */
  wanderSpeed: 1.5,
  /** Section 5: the triceratops lowers its head this long before it charges. */
  chargeWindupSeconds: 1,
  /** [contract J] A charge runs this many world metres past where you stood. */
  chargeOvershootMetres: 8,
  /** [contract J] Seconds a tail swing takes. */
  swingSeconds: 0.6,
  /** [contract J] A wandering animal picks a new cell of its territory this often. */
  wanderLegSeconds: 12,
} as const

/** r71, table 3.5: the gallimimus flock. [contract J] It runs when you come this many cells close. */
export const FLOCK = {
  fleeCells: 2,
} as const

/** [contract J] A hit lands when an attacker comes this close to you, world metres. */
export const REACH = {
  fodderMetres: 1.2,
  largeMetres: 2.5,
} as const

/** r88 to r91 */
export const HEADLINE = {
  /** R18: from 10 to 18 cells walked (was 20 to 36). */
  strikeCells: { min: 10, max: 18 },
  /** How many strike distances the generator draws. */
  strikeDraws: 12,
  callCells: 3,
  loseSightSeconds: 5,
  /** Section 5: a strike begins at the nearest walkable cell this many cells away that you cannot see. */
  strikeStartCells: { min: 4, max: 6 },
} as const

/**
 * R43, R54: the truce. A loud act makes every animal within `cells` of it (straight line, cell
 * centres, through walls: it is heard) hostile for `seconds`; a pack goes as one. With no new cause
 * in that time it goes back to ignoring you. A relay's hold carries 6 cells, as far as R19's wake
 * of hunting packs, so it wakes the packs of the relays near by too. (Tried: only its own packs and
 * hunting packs within 6 cells, as R19 read. The packs then sleep until you are among them, and the
 * careful persona, opening fire on them from range with its poor aim, ran dry and never finished
 * 3 to 5 of 116 breaches; with 6 cells they come to you at the relay a pack at a time.) A shot
 * carries 3 cells, as far as fodder noticed a shot before the truce (table 3.7).
 */
export const TRUCE = {
  noise: {
    shot: { cells: 3, seconds: 30 },
    sprint: { cells: 1.5, seconds: 20 },
    flare: { cells: 3, seconds: 30 },
    relay: { cells: 6, seconds: 45 },
    door: { cells: 1.5, seconds: 20 },
  },
  /** R54: an ignoring large animal still hurts what blunders into it, within this many world metres. */
  blunderMetres: 6,
} as const

/** r82, R17 [contract J for the burn and lure range] */
export const FLARE = {
  burnSeconds: 15,
  lureCells: 4,
  /** R17: a flare thrown in a strike draws the headline to it this long; then the strike ends or the hunt resumes. */
  lureSeconds: 20,
} as const
