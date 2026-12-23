/**
 * The numbers of breeding anywhere on the island (docs/design/11 sections 4 and 5; R291 to R293, R302 to R305): the
 * nursery, a clutch, the animals for sale, orders, and the laboratory. What a trait is and does is genes.ts; the great
 * hatchery's own numbers are hatchery.ts. Read by src/core/areas and its screen.
 *
 * Every number is a [guess] unless marked [tuned] (tools/areas/breeding.ts prints the runs).
 */
import type { Trait } from './genes.ts'

/**
 * A lamp room with a yard before it, for any area that has no hatchery (R291). `nests`: pairs that may lay at once; `lamps`:
 * clutches on the lamp; `room`: young its yard holds.
 */
export const NURSERY = { side: 3, priceM: 7, upkeepM: 0.35, nests: 2, lamps: 2, room: 3, back: 0.5 } as const

export const EGGS = {
  /** What another park gives for an egg not kept, of its kind's price. */
  soldShare: 0.07,
  /** The island's first pair has been courting since the zoo: its first clutch comes this many days after the two are settled. */
  firstDays: 0.5,
  /** One clutch in so many has a copy in it that neither parent has, of its own kind. */
  luck: 0.16,
} as const

/** The order in which clutches show a trait nobody has named yet, one a clutch; glow is the laboratory's. */
export const MEETS: readonly Trait[] = ['size', 'marking', 'crown', 'coat', 'temper', 'voice', 'brood', 'build']

/** Animals for sale: the next of each kind is somebody, and there is another in its place every so many days. */
export const MARKET = { days: 2 } as const
