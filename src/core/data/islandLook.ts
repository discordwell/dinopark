/**
 * The island's first screen (07's build order step 7, behind the test door): how it draws the core's island and how long
 * its beats last. Drawing only; the rules' numbers are in island.ts. Every placeholder the art job (`art/island`) will
 * replace is one named entry of ISLAND_PLACEHOLDER, drawn by one named function of src/game/island/islandPieces.ts.
 */
import type { IslandTerrain } from './island.ts'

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
  /** A pen on the island is the zoo's pen drawn at this share of its size: a zone (15 by 10 cells) holds ten. */
  penScale: 0.5,
  /** The pens' places in a zone: cells from its north-west corner, in order (the landing's strip and buildings take its north). */
  penSlots: [
    [1.6, 5], [4.4, 5], [7.2, 5], [10, 5], [12.9, 5],
    [1.6, 7.7], [4.4, 7.7], [7.2, 7.7], [10, 7.7], [12.9, 7.7],
    [1.6, 1.6], [4.4, 1.6], [7.2, 1.6], [10, 1.6], [12.9, 1.6],
  ] as readonly (readonly [number, number])[],
  /** The landing's pieces, in cells from its zone's north-west corner (07 rule 1: the strip along it, the control room at its near end, a resort beside it). */
  landing: {
    /** The strip runs west to east along the zone's north edge, this many cells deep. */
    strip: { fromX: 0.3, toX: 11, z: 0.5, depth: 1.6 },
    /** The plane at the strip's west end; the crates beside it. */
    plane: { x: 1.6, z: 1.4 },
    crates: { x: 2.8, z: 2.7, step: 0.62, perRow: 8 },
    control: { x: 12.3, z: 1.4 },
    resort: { x: 14.1, z: 1.3 },
  },
  /** A second resort and more stand down the zone's east edge, this many cells apart; in another zone, from this cell on. */
  resortStep: 1.5,
  resortElsewhere: { x: 12.8, z: 2 },
  /** The kit's crate (1.2 m) grown this many times, to be seen from the island's height; turned by this much, in this many ways. */
  crateScale: 7,
  crateTurn: 0.4,
  crateTurns: 3,
  /** The town's roofs on its zone: rows and columns of houses, and a house's side in cells. */
  town: { rows: 4, cols: 6, side: 1.3, gap: 0.9 },
  /** The edges as the screen draws them, in CSS pixels: a wild zone's dashes, our zone's solid line, the hovered zone's. */
  edge: { wild: 1.6, wildDash: '7 6', ours: 3.4, hover: 3 },
  /** The threat meter's needle until the core reads one for the island (asks/core.md, 2026-12-19): low, as nothing is loose. */
  threatStandIn: 0.12,
} as const

/** The placeholders, each a flat colour until art/island lands; one entry, one thing to swap. */
export const ISLAND_PLACEHOLDER = {
  /** The land by its ground: bright, flat. */
  land: {
    grass: '#9fd65a',
    forest: '#4f9e48',
    scrub: '#cfc574',
    beach: '#f4df9c',
    high: '#c2b49a',
  } as Readonly<Record<IslandTerrain, string>>,
  /** The town's ground and its roofs. */
  townGround: '#e9d3b4',
  roofs: ['#e2553f', '#f08a3c', '#3f8fc9', '#f2c14e', '#d9534f', '#5bb4a8'],
  walls: '#fff5e6',
  /** The sea round the island. */
  sea: '#139ec5',
  /** The airstrip's tarmac and its painted line. */
  strip: '#7d8a93',
  stripLine: '#fff5d5',
  /** The plane: body and wings. */
  plane: '#f6f3ea',
  planeTrim: '#2f6fa8',
  /** The resort: walls and roof. */
  resortWalls: '#fff2d6',
  resortRoof: '#2fa7a0',
  /** Edges: a wild zone's dashes, our zone's line, the hovered zone's fill. */
  wildEdge: '#fff9e8',
  oursEdge: '#123849',
  /** Our zones' wash over their land, so the land that is ours reads at a glance from the whole island's height. */
  oursFill: 'rgba(255,245,213,0.22)',
  hoverFill: 'rgba(255,185,40,0.28)',
  refusedFill: 'rgba(237,64,52,0.22)',
} as const
