/**
 * The front-and-back builder's screen numbers (round twelve): how the plan draws the core's park and
 * how long its beats last. Drawing only; the rules' numbers are in frontBack.ts.
 */
export const FB_VIEW = {
  /** Palette tiles shown full (name over price) before each goes to one line, so the column fits a 540 px window. */
  paletteFullTiles: 8,
  /** art/signs: the gate sign stands this many metres over its gate's base. */
  signLift: 5.15,
  /** art/signs: on the plan the front gate is `gate.pen` variant 1800 + its number, the bare lintel under the sign. */
  bareLintel: 1800,
  /** art/morning's day `prop.plot` for a three-cell part: the first part's variant, and the step per part after it (brochure.md, "Project"). */
  plotFirstVariant: 13,
  plotVariantStep: 10,
  /** art/back: a certified armoury is its station's variant plus 24. */
  armouryVariant: 24,
  /** Cells of ground the opening view keeps round what is built, once a pen stands. */
  openingRoomCells: 1,
  /** Seconds a day runs on screen before its end, while the guests walk in. */
  daySeconds: 6,
  /** Guests drawn walking for each guest a day the park draws, and at most this many. */
  guestsDrawnPer: 0.08,
  guestsDrawnMax: 60,
  /** Metres a drawn guest walks a second along the path. */
  guestSpeed: 7,
  /** Seconds the line at a day's end stays before the next frame asks for anything. */
  dayEndSeconds: 3.5,
  /** The share of that time the line stands alone before a decided round's verdict comes. */
  verdictAfter: 0.6,
  /** Seconds the advisor's reaction to a star earned stays. */
  reactSeconds: 4,
  /** Seconds after the first large predator arrives before the owner's "Underwhelmed?" (R118 (5): "a beat after"). */
  ownerBeatSeconds: 2,
  /** Seconds a lack's first line stands before the owner's line that came with it (the words lane's item 3: the eye named first; the owner's line then follows, not lost). */
  introBeatSeconds: 5,
  /** Round twenty-four: the owner's line stands this long before the advisor's tower move takes the chat after it. [builder's guess] */
  ownerThenMoveSeconds: 8,
  /** On the running clock, a long line of his is put away after its letters at this many a second. */
  readCharsPerSecond: 20,
  /** Up for less than this before a hand is filled or a day turns, it has not been said. */
  ownerBegunSeconds: 4,
  /**
   * The move (round twenty-two): seconds a chat line stands alone before a card said after it opens, so the lease
   * ("Great news! ...") is read, with its print, before the resorts card. [builder's guess]
   */
  chatBeforeCardSeconds: 4,
  /**
   * Round twenty-three: the window's left the move's chat keeps (its column, 16 + 360 px, and a gap); the zoo behind is
   * framed in the room beside it, so the lease's bubble stands over no pen's sign. [builder's guess]
   */
  moveChatRoomPixels: 392,
  /** Round twenty-four: the gap kept under the move's bar and its buttons' captions before the zoo behind begins. [builder's guess] */
  moveTopGapPixels: 8,
  /**
   * Round twenty-five (round twenty-four's hand play: "I'm looking for options", "nothing great" and the lease stacked
   * over the zoo and never left): the move's chat shows this many of its newest lines; an older line leaves when a newer
   * one is said. Undo: 3. [builder's guess]
   */
  moveChatShown: 1,
  /**
   * Round twenty-five (R179, 08 section 3.1): the guard post's look by day, art's `station.checkpoint` variant 0 (the one
   * the art's own day proof stands at a tunnel door); 81 is its far print. [builder's choice]
   */
  checkpointVariant: 0,
  /**
   * Round twenty-five: the containment barrier on the road out, this far beyond the site's gate along the drive (art's
   * day proof, brochure.md "Placement and ownership": the pedestrian gate.site 59.5 m inboard of it). [art's number]
   */
  containmentOutMetres: 59.5,
  /** Round twenty-five: seconds a month's takings stand by the move's cash once the month turns (a Next month that does nothing seen). [builder's guess] */
  moveEarnedSeconds: 2.5,
  /** Round twenty-three (stranger Y): a click this near a pen's middle, on the move's screen, is a click on the pen. [builder's guess] */
  movePenPickPixels: 70,
  /** Round twenty-four: a pen's answer stands this far over its sign, and this far inside the window. [builder's guess] */
  movePenSaidGapPixels: 10,
  /** How strongly the cells a held part fits on are lit. */
  fitsOpacity: 0.35,
  /** The same ground where no keeper would feed what is held (R312). */
  hungryOpacity: 0.2,
  /**
   * How strongly the advisor's one good spot is washed gold over the lit ground. Round twenty-three: at 0.35 stranger Y
   * read "The gold square is a good spot." and found no square that looked gold. [builder's guess]
   */
  suggestedOpacity: 0.75,
  /** Metres outside its back gate a broken-out animal is drawn while its siren sounds. */
  looseMetres: 9,
  /** Pixels from the window's edge inside which the advisor's spot counts as in view. */
  spotMarginPixels: 160,
  /** CSS pixels round a hand's ticket that must stay clear of the panels and the window's edge (round sixteen, frame 18: 'NEED…' cut off under the cash; seventeen: 'NEEDS CLE' at the window's edge). */
  ticketClearPixels: 70,
  /** A shut ticket (the hand's click would shut the park) stands at least this many cells from the ghost's own ticket, on the shut's place. [builder's guess] */
  shutTicketCells: 4,
  /**
   * Round twenty-one: with a pen in hand, the ground where placing it lets a platform become a tower is washed in the
   * tower's own mark, this strong; a spot off screen is shown by the mark at the window's edge, this many pixels in.
   */
  towerSpotOpacity: 0.5,
  towerEdgePixels: 34,
  /** A held part goes to the nearest corner where it fits within this many cells of the pointer's (Chebyshev). */
  snapCells: 2,
  /** The camera half-height (m) the landed herd's fence and animals are posed for, art/mammoth's `halfHeight` (the plan's camera is not known where the park is laid). [guess] */
  herdHalfHeight: 60,
  /** An open ground's animals drawn this much over life size (a pen's grows with the view to about this by day; a ground's stand still). [guess, the seventeenth play: life size they were specks] */
  groundAnimalScale: 3,
  /** Seconds the view takes to glide to the advisor's spot. */
  glideSeconds: 0.8,
  /** The zoom step (src/core/data/planLook.ts's zoomSteps) the view glides in to while a siren's card is up, or nearer if it already is. */
  sirenStep: 4,
  /** Lane cells a second the lab's lanes are drawn being laid when Series A opens. */
  laneCellsPerSecond: 6,
  /** A gate sign's name button is at least this many CSS pixels across, however small the sign is drawn (one can aim at it). */
  nameMinPixels: 18,
  /** R148: seconds the land just bought keeps art/zoo's BOUGHT board, and a refused click's ticket stays on the sale sign. [guess] */
  boughtSeconds: 3,
  /** A letter's note longer than this many characters is printed under its number on a taller sheet, not a line over its date. */
  letterNoteChars: 34,
  /** The taller sheet's height in pixels before the letter's scale, as art draws it (stationery(party, 'tall')): its note in three lines under the number. */
  tallLetterPixels: 232,
  /**
   * Round twenty-one: the most characters a note on the tall sheet may have; its room under the rule is three lines of
   * 300 px in 13 px bold Arial. Measured on w2 (.audit/r21/noteFit.ts): the investors' 143 fit three, but other wordings
   * of about that length took four, so this is a guard, not a promise.
   */
  tallNoteChars: 143,
  saleTicketSeconds: 2,
  /** Columns of land that just became ours are washed gold this strongly until the next day runs (stranger I, 298). */
  freshLandOpacity: 0.28,
  /** Cells across the purple ring round the occupied control room (R39): a 2x2 room and a little ground about it. */
  glowCells: 2.7,
  /**
   * R137: the lost's sign over a building's half-mast flag is lettered at this share of a gate board's drawn
   * height (the median board as the view draws them), and never smaller than this many CSS pixels.
   */
  lostOfBoard: 0.3,
  lostMinPixels: 11,
  /** R136: the days chip sits on a broken board's hammer, this many board heights in from its left edge. */
  daysAlong: 0.45,
  /** R150, round twenty: seconds the brush takes over a pen's animal; the coat changes halfway. [builder's guess] */
  paintSeconds: 1.4,
  /**
   * Round twenty-one: the brush is drawn on the page, not on the animal, so it is seen at the day's ordinary zoom
   * (round twenty's frames: on the animal it was lost without zooming in): its height and how far either side of the animal it sweeps, in CSS
   * pixels. [builder's guess]
   */
  brushPixels: 44,
  brushSweepPixels: 26,
} as const

/**
 * Round twenty-one: each tower mark's enamel, as art/zoo paints the tower's roof badge (src/assets/looks/brochure/
 * tower.ts, `enamel`, not exported): the ground where a held pen would open a tower is washed in it.
 */
export const TOWER_MARK_COLOUR = {
  hunter: '#ff9864',
  grazer: '#b4e759',
  large: '#83e8eb',
  colossal: '#bca3ff',
  jurassic: '#ffcf47',
  cretaceous: '#ff9fc2',
} as const
