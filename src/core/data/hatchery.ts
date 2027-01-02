/**
 * The hatchery's numbers (notes/design/round-13/heart-hatchery.md; R277, R278). Its question is who can see whom: one
 * rule, sight over the ground (areas/sight.ts), used three ways: two of a kind that see each other pair; no mother sits
 * where a hunter of another kind sees her; a parent that sees the nursery yard calls to its young, and guests stay for it.
 *
 * Each number is a [guess] unless marked [tuned] (tools/areas/table.ts, and one of three keepers on the whole areas of 2026-12-22, which is gone with them).
 */
import { LOOKS } from './scenery.ts'

export const HATCHERY = {
  /** How far an animal sees, squares, from the nearest square of its pen. Houses, trees and rocks stop it. */
  sight: LOOKS.animals,
  /** Pairs that have a nest: one for each long house. */
  nests: 3,
  /** How often in a month a brood is moved on, each time by an equal share of it: so what is laid, hatches and is grown falls all through the month and never on its first. All its days are months (R441). */
  steps: 4,
  /** Months between a settled pair's eggs, and how many of them are gone already for a pair just made. */
  seasonDays: 2,
  soonDays: 1,
  /** Days an egg lies under the lamps, and a young one grows in the yard. */
  hatchDays: 1,
  growDays: 3,
  /** Young the yard holds; past it an egg waits under its lamp. Lamps in the hall; with none free nobody lays. */
  room: 6,
  lamps: 6,
  /** Guests a day for a young one, of those its kind draws at three stars; the first of its kind, the second, the rest. */
  draw: 0.9,
  sameKind: [1, 0.5, 0.25],
  /** Once grown it is only another animal in a small yard. */
  grownDraw: 0.3,
  /** With a parent that calls to it from its own fence. */
  calls: 1.5,
  feeM: 0.09,
  /**
   * R373: what the second of two that lay together draws, of what the first of its kind does (one that only stands there draws half: NOVELTY); and
   * whether one that shows something all over that no other of its kind here shows draws as a first (1), as one in new colours does. `got`: what one
   * he had drawn before there was one draws, of a first of its kind: nobody else has it, and he worked ten days for it.
   */
  couple: 0.75,
  newLook: 1,
  got: 1.5,
  upkeepM: 0.7,
  /**
   * What a buyer pays for a grown one, of its kind's price; less for each of the kind sold within `sellDays`. It was 1.25 for
   * a hunter while only the hatchery had nests; since a nursery stands anywhere from the first morning (R291) a pair of raptors
   * would pay for the island by itself, and what an animal is worth over its price is in what it shows (orders.ts).
   */
  sellShare: { hunter: 0.6, grazer: 0.5 },
  sellLess: 0.75,
  sellDays: 8,
} as const
