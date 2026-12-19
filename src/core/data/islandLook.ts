/**
 * The island's first screen (07's build order step 7, behind the test door): how it draws the core's island and how long
 * its beats last. Drawing only; the rules' numbers are in island.ts. The pieces are art/island's
 * (src/assets/looks/brochure/island), placed as its brochure.md says unless an entry here says otherwise.
 */
export const ISLAND_LOOK = {
  /**
   * Seconds a month runs on the wall clock (the round-5 prototype's MONTH_SECONDS, "06: a month about a minute"); the
   * bar under "Month N" fills over it.
   */
  monthSeconds: 60,
  /** The frame's longest step: a slow frame never runs the month on by more than this. */
  stepMostSeconds: 0.25,
  /** The share of the view's half-height left round the island when zoomed out, and round a zone when zoomed in. */
  outMargin: 0.16,
  inMargin: 0.3,
  /** The view's middle is lifted by this share of its half-height when zoomed out, under the top bar. */
  outLift: 0.05,
  /** Seconds the view takes to glide in to a zone and back out. */
  glideSeconds: 0.35,
  /** Seconds a refusal's ticket stays over the zone clicked. */
  ticketSeconds: 1.6,
  /** CSS pixels the ticket stands below the zone's middle, clear of the hover's tip at the pointer. */
  ticketDrop: 34,
  /** Seconds the money's drop ("−$4M") rises from a zone taken. */
  dropSeconds: 1.4,
  /**
   * A line stays up at least this long a word, and never under `lineLeastSeconds`, before a newer line due may take its
   * place; it leaves sooner on a click on it, and at the month's end (07 section 2: one new thing at a time).
   */
  lineSecondsPerWord: 0.3,
  lineLeastSeconds: 3,
  /** Seconds a new pen's name stays up while the view is zoomed out (zoomed in, every pen's name shows). */
  newPenNameSeconds: 4,
  /**
   * Below this half-height (metres) the camera is close and the pieces are art/island's close cuts, built only for the
   * zones within `closeReach` of the one in the middle; above it, their map cuts for the whole island (art's `far: H > 500`).
   */
  farHalf: 500,
  closeReach: 2,
  /** The sun as art/island photographed the island (brochure.md, The island: "builder stock with sun [-0.49, 0.55, 0.71]"). */
  sun: [-0.49, 0.55, 0.71] as readonly [number, number, number],
  /**
   * The island is drawn again only when it changes (the view, a piece, a crate opening). Art's sea moves with the clock:
   * it is drawn again for its waves this often, in seconds, or never at 0. 0: on w2's software GL a frame of the whole
   * island costs about 300 ms (tools/island-cost.ts), so a moving sea would hold the page near three frames a second.
   */
  seaRedrawSeconds: 0,
  /**
   * How the kept picture is mended (islandScene.ts). A new view is drawn in this many strips, one a frame, zoomed out and
   * zoomed in; a change redraws the screen's rectangle round its world box, padded by `padPx`, the box grown by
   * `shadowReach` of its height on every side for its shadow (art's sun throws a shadow about 0.8 of a thing's height);
   * a clearing that came or went is grown by `clearingMargin` metres and stands `treeTop` metres high (the trees it
   * cleared); a crate opening has `openingRoom` metres round it for its lid. After `quietFrames` frames with nothing to
   * draw, one zone's pieces are made ahead of a zoom each frame.
   */
  redraw: { stripsFar: 2, stripsClose: 4, padPx: 2, shadowReach: 0.8, clearingMargin: 12, treeTop: 40, openingRoom: 10, quietFrames: 10 },
  /** A crate opening into its pen is drawn at this share of art's crate. */
  openingScale: 1,
  /** The sea behind the island's own coast (art's photographs' background). */
  sea: '#20b9cc',
  /**
   * art/island's pen (72 to 120 m) drawn at this share of its size, so the landing's zone holds the zoo's crates (nine and
   * more) beside the strip and a resort; art drew three at full size. A pen's animal stands in it at the same share.
   */
  penScale: 0.42,
  /**
   * The pens' places in a zone, local metres from its middle (+z toward the viewer's lower left), in order. The landing uses
   * the first ten (its north is the strip's); another zone all.
   */
  penSlots: [
    [-25, 36], [35, 36], [95, 36], [150, 36],
    [-150, 92], [-90, 92], [-30, 92], [30, 92], [90, 92], [150, 92],
    [-60, -40], [0, -40], [60, -40], [120, -40],
  ] as readonly (readonly [number, number])[],
  landingPenSlots: 10,
  /** Metres of ground kept clear round a pen beyond art's own clearing, so no tree of its zone stands over it. */
  penClearMargin: 14,
  /** The landing's pieces, local metres from its zone's middle, as art/island places them (brochure.md, Landing, resort and pens). */
  landing: {
    /** Ground kept clear of trees for the strip and the control room. */
    clear: [[0, -56, 355, 106], [109, -19, 50, 50]] as readonly (readonly [number, number, number, number])[],
    strip: { x: 0, z: -78, w: 254, d: 34 },
    plane: { x: -50, z: -78, turn: Math.PI / 2, lift: 0.08 },
    control: { x: 116, z: -23 },
    /** The crates in rows by the plane: art's first row (-75 + 36i, -24), five to a row, the next row this far toward the viewer. */
    crates: { x: -75, z: -24, step: 36, perRow: 5, rowStep: 22, w: 25, d: 18 },
  },
  /** Resorts: on the landing, then in another zone, in these places (local metres), and further ones this far east of the last. */
  resortsLanding: [[-116, 40], [-136, -28]] as readonly (readonly [number, number])[],
  resortsElsewhere: [[-136, -28], [-116, 40]] as readonly (readonly [number, number])[],
  resortStepX: 90,
  /** Ground a resort keeps clear (art: 78 by 64 m). */
  resortClear: [78, 64] as readonly [number, number],
  /** The town keeps this much of its zone clear (art: 325 by 214 m). */
  townClear: [325, 214] as readonly [number, number],
  /** The threat meter's needle until the core reads one for the island (asks/core.md, 2026-12-19): low, as nothing is loose. */
  threatStandIn: 0.12,
} as const
