/**
 * Every number of the player's own scenery (11 section 3, R289, R299 to R301): what each piece is, where it may stand,
 * what it costs and what it does. The rules that read them live in src/core/frontback/pieces.ts, hides.ts and scenery.ts.
 *
 * Tags as in frontBack.ts: [measured] by tools/play/scenery.ts, [guess] nobody measured it.
 */
import type { BuildingKind } from './frontBack.ts'

/** A spot is a quarter of a cell across: six metres of the walked world, sixteen to a cell (11 section 3). */
export const SPOT = { aCell: 4, metres: 6 } as const

/**
 * How tall what stood in the park already is to somebody looking across it, in metres of the walked world. The plan
 * draws a building far over life size to fill its ground; these are the heights a line of sight meets. [guess]
 */
export const STANDS_M = {
  building: { visitorCenter: 12, lab: 9, yard: 7, station: 8, control: 7, shelter: 9 } satisfies Record<BuildingKind, number>,
  /** A house of an area's heart, whose own height the zoo's rules do not know. */
  other: 12,
  ridge: 6,
  /** A tree of a wood: half its crown across, and its top. Under the crowns stand ferns and heliconia: nobody sees through. */
  tree: { half: 3.4, tall: 7.5 },
  /** Trees on a forest cell. */
  treesACell: 5,
} as const

/** What people at a platform look with, and at. [guess] */
export const LOOKS = {
  /** Metres of the eyes of those on a platform's steps and at its rail, and how far either side of its middle they stand. */
  eyeM: 2.2,
  aside: 7,
  /** What is seen of the works: how high it stands off the ground. A lane's keepers and their truck; a building's doors and roof. */
  lane: 1.8,
  building: { visitorCenter: 5, lab: 5, yard: 4.5, station: 5, control: 5, shelter: 5 } satisfies Record<BuildingKind, number>,
  /** Works are looked at in four places, this far either way of a cell's middle. */
  spread: 4,
  /** A glimpse between two trees is not a sight: works count as seen when more than this share of the looks reach them. */
  glimpse: 0.3,
} as const
