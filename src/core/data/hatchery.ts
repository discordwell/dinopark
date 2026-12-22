/**
 * The hatchery's numbers (docs/design/round-13/heart-hatchery.md; R277, R278). Its question is who can see whom: one
 * rule, sight over the ground (areas/sight.ts), used three ways: two of a kind that see each other pair; no mother sits
 * where a hunter of another kind sees her; a parent that sees the nursery yard calls to its young, and guests stay for it.
 *
 * Each number is a [guess] unless marked [tuned] from tools/areas/hatchery.ts and table.ts.
 */
export const HATCHERY = {
  /** How far an animal sees, squares, from the nearest square of its pen. Houses, trees and rocks stop it. */
  sight: 7,
  /** Pairs that have a nest: one for each long house. */
  nests: 3,
  /** Days between a settled pair's eggs, and how many of them are gone already for a pair just made. */
  seasonDays: 90,
  soonDays: 60,
  /** Days an egg lies under the lamps, and a young one grows in the yard. */
  hatchDays: 30,
  growDays: 120,
  /** Young the yard holds; past it an egg waits under its lamp. Lamps in the hall; with none free nobody lays. */
  room: 6,
  lamps: 6,
  /** Guests a month for a young one, of those its kind draws at three stars; the first of its kind, the second, the rest. */
  draw: 0.9,
  sameKind: [1, 0.5, 0.25],
  /** Once grown it is only another animal in a small yard. */
  grownDraw: 0.3,
  /** With a parent that calls to it from its own fence. */
  calls: 1.5,
  feeM: 0.05,
  upkeepM: 0.4,
  /**
   * What a buyer pays for a grown one, of its kind's price; less for each of the kind sold within `sellMonths`. Every other
   * park wants teeth, so a hatchery of hunters lives by its buyers and one of plant-eaters by its guests. [tuned]: at 1.25 the three keepers of tools/areas/hatchery.ts end level
   */
  sellShare: { hunter: 1.25, grazer: 0.6 },
  sellLess: 0.75,
  sellMonths: 12,
} as const
