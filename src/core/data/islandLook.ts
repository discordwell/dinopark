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
  /** A pen's animal walks a loop this share of its pen's side across (R163 (6)), once round in `penLapSeconds`. */
  penWalk: 0.22,
  penLapSeconds: 14,
  /**
   * The walkers are moved this often, each move a new picture: on w2 a picture of the island costs 150 to 500 ms, so the
   * pens walk in small steps a few times a second rather than every frame.
   */
  walkStepSeconds: 0.5,
  /**
   * The most of the page's time the walkers' pictures may take: a step waits until the last picture's cost is this share
   * of the time since the one before (round four, the coordinator's 19:04Z: a played island fell from 60 to 7 frames a
   * second by month 21, each walkers' step a whole picture of the island, 0.5 to 1.3 s on w2; tools/island-fps.ts
   * --played). Month 0's island has no walkers and is never drawn again; a tenth keeps month 20 within a fifth of it with
   * room for w2's noise (a fifth measured 53.5 to 59 frames a second in 4 s windows, and would sit at 48 on average).
   */
  walkDrawShare: 0.1,
  /** CSS pixels a press travels before it is a drag that moves the map, and no click (R163 (2)). */
  dragPixels: 6,
  /** Seconds the view takes to glide in to a zone and back out. */
  glideSeconds: 0.35,
  /**
   * A new island opens on the whole of it, as 07 section 2 has it, and eases in to the landing after this many seconds
   * unless the player has pressed, scrolled or keyed first (round five, step 4; the coordinator's 20:32Z (5): the third
   * cold player found the whole island by chance at minute ten and called it the best moment; R163 (5)'s landing close up
   * is where it ends).
   */
  openFarSeconds: 2.5,
  /**
   * A picture slower than this (ms) and the view moves at once instead of gliding: on w2's software GL a glide's frames
   * between the map and a zone cost 1 to 2 s each (tools/island-latency.ts), so a glide there is two stills a second apart.
   */
  glideMostFrameMs: 100,
  /** Seconds a letter met holds the top bar, its seal stamped and its line said, before the next letter shows. */
  metSeconds: 3,
  /** Seconds a zone whose pack crashed flashes (07 section 15: "its zone flashes"). */
  flashSeconds: 2.5,
  /** Seconds a refusal's ticket stays over the zone clicked. */
  ticketSeconds: 1.6,
  /** CSS pixels the ticket stands below the zone's middle, clear of the hover's tip at the pointer. */
  ticketDrop: 34,
  /** Pixels above a selected zone's middle its prices rise from, clear of its switch (whose top row starts 20 px above it, scaled). */
  dropOverSwitch: 70,
  /** CSS pixels between costs that land on one spot, one under the other (round two, frame 00a: three crates' −$1M). */
  costLine: 22,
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
   * Art's stencil shadows zoomed in: false leaves them out of the close cut. On w2's software GL they were 530 of a 779 ms
   * close frame (round one) and 265 of 364 ms at rest (tools/island-cost.ts); zoomed out they cost about 5 ms and stay.
   */
  closeShadows: false,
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
   * the first ten (its north is the strip's); another zone all. Round five, step 4: the places the selected zone's switch
   * stands over (the middle and right of the zone's middle row) come last, so the first pens of a zone are seen with its
   * switch open (the third cold player's switch stood over its own zone's pens).
   */
  penSlots: [
    [-150, 92], [-90, 92], [-30, 92], [150, 36], [90, 92], [150, 92],
    [-25, 36], [35, 36], [95, 36], [30, 92],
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
  /**
   * A zone of ours' pieces (art's brochure.md, "Settings and facilities on the ground"), local metres from its middle, with
   * a turn where one is given: art's example places repacked so that every piece fits beside the others in one zone. The
   * setting's paths (locked, track, roam) lie at the middle; a second station stands beside the first.
   */
  open: {
    shed: [-140, -85], lodge: [-140, -85], fuel: [-95, -90],
    stations: [[-40, -85], [5, -85]], armoury: [55, -85], guestShelter: [105, -85], guestEscape: [150, -20, Math.PI / 2],
    stable: [-60, 85], restaurant: [77, 68], fence: [0, 105], moat: [0, 82],
    fields: [[0, 24], [98, 24]],
  } as {
    readonly shed: readonly [number, number]; readonly lodge: readonly [number, number]; readonly fuel: readonly [number, number]
    readonly stations: readonly (readonly [number, number])[]; readonly armoury: readonly [number, number]
    readonly guestShelter: readonly [number, number]; readonly guestEscape: readonly [number, number, number]
    readonly stable: readonly [number, number]; readonly restaurant: readonly [number, number]
    readonly fence: readonly [number, number]; readonly moat: readonly [number, number]
    readonly fields: readonly (readonly [number, number])[]
  },
  /**
   * The herd and the pack loose on a zone (art: "break the columns every six, stagger the next row ... 23–28 m between
   * runners and 42–50 m between large animals"): where each group stands, local metres, how far a month moves it, and the
   * most of a kind drawn (the sign carries the count).
   */
  herd: { prey: [-40, -10], pack: [70, 40], drift: 60, perRow: 6, gapSmall: 26, gapLarge: 46, most: 24, tries: 36, edge: 12, clearance: 6 } as {
    readonly prey: readonly [number, number]; readonly pack: readonly [number, number]
    readonly drift: number; readonly perRow: number; readonly gapSmall: number; readonly gapLarge: number; readonly most: number
    /** Round three (step 1 (f)): places tried past the herd's own while some fall on a building; metres kept in from the zone's edge and round each building. */
    readonly tries: number; readonly edge: number; readonly clearance: number
  },
  /**
   * The chip's band (round three, step 1 (c)): a short scale under each zone's chip, 0 to 10 with the rules' comfortable
   * band filled and the number's place marked, in CSS pixels at the sign's own scale (art's chip is 56 by 14).
   */
  chipScale: { w: 56, h: 8, gap: 1 },
  /**
   * The far map's signs (round three, step 1 (e)): each kind's head, its count and its arrow, and the chip's number on
   * its scale, at a size read without hovering. A zone drawn narrower than `leastZonePx` shows its pin alone.
   */
  farSign: { leastZonePx: 110, headPx: 15, fontPx: 13, lift: 34 },
  /** A pen's stars at the zoo are 0 to 3 (R150): the most a tag or a crate draws, hollow past its own (round four, step 3). */
  starsMost: 3,
  /** A broken pen's mark from farther stands this many px under its zone's middle, below the night's losses (round four, step 3). */
  mendBelow: 78,
} as const
