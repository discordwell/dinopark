/**
 * The numbers of breeding anywhere on the island (notes/design/11 sections 4 and 5; R291 to R293, R302 to R305): the
 * nursery, a clutch, the animals for sale, orders, and the laboratory. What a trait is and does is genes.ts; the great
 * hatchery's own numbers are hatchery.ts. Read by src/core/areas and its screen.
 *
 * Every number is a [guess] unless marked [tuned] (tools/areas/breeding.ts prints the runs).
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { Kind } from './areas.ts'
import type { Copy, Trait } from './genes.ts'

/**
 * A lamp room with a yard before it, for any area that has no hatchery (R291). `nests`: pairs that may lay at once; `lamps`:
 * clutches on the lamp; `room`: young its yard holds.
 *
 * Its price, an egg's and the laboratory's are those at which working for an animal he has drawn costs a player a twentieth of what the island takes, in
 * place of an eighth (R373). [tuned: tools/play/wise/isle.ts, 38 islands]
 */
export const NURSERY = { side: 3, priceM: 4, upkeepM: 0.35, nests: 2, lamps: 2, room: 3, back: 0.5 } as const

export const EGGS = {
  /** What another park gives for an egg not kept, of its kind's price. */
  soldShare: 0.08,
  /** The island's first pair has been courting since the zoo: its first clutch comes this many days after the two are settled. */
  firstDays: 0.5,
  /** The share of eggs with a copy that neither parent has, of its own kind: so a clutch is seldom three alike. */
  luck: 0.14,
  /** What the nurse keeps free for the kind of the animal he wants, while two of it are a pair in sight of her: a lamp, and places in the yard. */
  saves: { lamps: 1, room: 2 },
  /**
   * Months that eggs he is to choose from lie on once they are ready, before the nurse chooses. Without them she chose at once: who came to an island where they had lain a while was told
   * "I chose for you" and had never been asked (2026-12-29). The clock stands while an animal is out and through the night, so neither takes any of it.
   */
  waits: 1,
} as const

/** The order in which clutches show a trait nobody has named yet, one a clutch; glow is the laboratory's. */
export const MEETS: readonly Trait[] = ['size', 'marking', 'crown', 'coat', 'temper', 'voice', 'brood', 'build']

/**
 * Animals for sale: the next of each kind is somebody, and there is another in its place every so many days. For a fee the
 * dealer finds one that shows a thing its kind has by nature (R304): it is the one for sale so many days later, until it is bought.
 */
export const MARKET = { days: 2, askM: 2, askDays: 1 } as const

/** One thing an order asks to be seen or heard. */
export type Asked = readonly [Trait, Copy]
/** Whom it may be: any of the island's animals, any that hunts or eats plants, or one kind. */
export type Whom = 'any' | 'hunter' | 'grazer' | SpeciesId
export interface OrderForm {
  readonly id: string
  readonly whom: Whom
  readonly wants: readonly Asked[]
  /** Only once a zone of this kind is ours: somebody there asks. */
  readonly needs?: Kind
  /** What it brings besides money: a sample no animal here can give. */
  readonly gives?: Asked
}
/** Orders for one thing, by what it is: whoever asks for it has a reason (areas' words). Any kind will do, so that one of the three can be filled from what is here. */
export const ORDERS_ONE: readonly Asked[] = [
  ['size', 'small'], ['size', 'big'], ['marking', 'stripes'], ['marking', 'spots'], ['marking', 'back'], ['marking', 'mask'],
  ['crown', 'crest'], ['crown', 'horns'], ['crown', 'frill'], ['crown', 'plates'], ['crown', 'ruff'], ['voice', 'high'], ['voice', 'deep'], ['temper', 'gentle'], ['temper', 'fierce'],
  ['build', 'lean'], ['build', 'stout'], ['brood', 'red'], ['coat', 'sand'], ['coat', 'rust'], ['coat', 'moss'], ['coat', 'slate'], ['coat', 'ochre'], ['coat', 'ash'],
]
export const ORDERS_MORE: readonly OrderForm[] = [
  { id: 'petting', whom: 'grazer', wants: [['size', 'small'], ['temper', 'gentle']] },
  { id: 'museum', whom: 'grazer', wants: [['size', 'big'], ['build', 'stout']] },
  { id: 'circus', whom: 'any', wants: [['marking', 'spots'], ['temper', 'gentle']] },
  { id: 'chase', whom: 'hunter', wants: [['marking', 'stripes'], ['build', 'lean']] },
  { id: 'burglars', whom: 'hunter', wants: [['temper', 'fierce'], ['voice', 'deep']] },
  { id: 'jungle', whom: 'grazer', wants: [['marking', 'stripes'], ['size', 'big']] },
  { id: 'masque', whom: 'hunter', wants: [['marking', 'mask'], ['size', 'small']] },
  { id: 'duel', whom: 'triceratops', wants: [['crown', 'frill'], ['temper', 'fierce']] },
  { id: 'knights', whom: 'stegosaurus', wants: [['crown', 'plates'], ['marking', 'back']] },
  { id: 'racing', whom: 'gallimimus', wants: [['build', 'lean'], ['marking', 'stripes']] },
  { id: 'quartet', whom: 'any', wants: [['voice', 'high'], ['size', 'small']] },
  { id: 'saddle', whom: 'grazer', wants: [['temper', 'gentle'], ['size', 'big']], needs: 'stables' },
  { id: 'trophy', whom: 'hunter', wants: [['temper', 'fierce'], ['crown', 'ruff']], needs: 'safari' },
  { id: 'film', whom: 'hunter', wants: [['size', 'big'], ['marking', 'stripes'], ['voice', 'deep']] },
  { id: 'bedtime', whom: 'any', wants: [['size', 'small'], ['temper', 'gentle'], ['marking', 'spots']] },
  { id: 'opera', whom: 'any', wants: [['voice', 'deep'], ['build', 'stout'], ['size', 'big']] },
  { id: 'coronation', whom: 'triceratops', wants: [['crown', 'frill'], ['temper', 'gentle'], ['size', 'big']] },
  { id: 'cartoon', whom: 'dilophosaurus', wants: [['crown', 'crest'], ['marking', 'spots'], ['voice', 'high']] },
  { id: 'aquarium', whom: 'any', wants: [['voice', 'high'], ['marking', 'spots']], gives: ['glow', 'pale'] },
]
/**
 * The board (R292). `open`: orders on it at most, and `wanted` more while none of them is for what he has drawn (R373); `after`: clutches laid before the first comes. What one pays over what any
 * buyer gives, $M, for one thing, two and three shown fully, half of it for a little; more for a hunter.
 */
export const BOARD = { open: 3, wanted: 1, after: 2, paysM: [7, 18, 36], hunter: 1.4 } as const

/**
 * The laboratory (R293), in the hatchery's hall. $M and days, both seen before the click. `extra`: the share of written eggs
 * that have one more thing in them than was ordered.
 */
export const LAB = { nudgeM: 0.5, writeM: 2, borrowM: 4, writeDays: 1, extra: 0.2, twinShare: 1.5, twinDays: 3 } as const
/** A sample that comes with a wish done, and from nowhere else as early: the falconer finds one under the net. */
export const WISH_GIVES: Readonly<Record<string, Asked>> = { flock: ['crown', 'crest'] }
/**
 * Animals of one kind that share so many traits make a breed, once so many of them live here. Named, it is a thing people come
 * for (R311): each of it draws as the first of its kind does, so many of them in one area; without a name the second draws half.
 */
export const BREED = { animals: 3, traits: 3, most: 4, /** Letters its name has: it stands on cards and on the printed map, never on a pen's board, which takes eight (day-2, 2026-12-24: "Brambling" became "The Bramblin"). */ nameMax: 14 } as const
