/**
 * Every number of the glass tunnel (R351): the piece by which a coaster's track or a gondola's cable goes through where an animal
 * lives, instead of over it. The rules that read them live in src/core/frontback/tunnel.ts (where it may lie, what it costs, who has
 * had enough of it), answers.ts and line.ts (what it is worth); the words are src/core/view/tunnelWords.ts's; how the animals come to it
 * is src/game/running/atGlass.ts's.
 *
 * A length is in squares (24 m of the walked world), a height in metres. Every number is a guess until tools/play/tunnels.ts or a player
 * has tried it.
 */
import type { SpeciesId } from '../../contract/park.ts'

export const TUNNEL = {
  /** Squares of a pen, a pool or a pasture it may cross. [R351] */
  most: 6,
  /** $M: its two mouths, and each square of glass. [measured: tools/play/tunnels.ts. At 3 and 1.5 it paid later than the same ride without one in 16 zoos of 20] */
  priceM: { mouths: 2, square: 1.1 },
  /** Metres over the ground of a coaster's rails in it, and of a cabin's floor. */
  railM: 1.2,
  floorM: 1.2,
  /** Metres to the top of its glass, and from its middle to its side, as the plan draws it: a train is drawn large. */
  topM: 9.5,
  halfM: 6,
  /** And to the lanterns of the gateways where it goes through the fence. */
  gateM: 12.8,
  /** Of what an animal at the glass is worth to a coaster's Thrill, what a gondola has of it: it goes by slowly, and shut in. */
  lineThrill: 0.65,
  /** Of the usual hang of a cable, what a span has that comes down to a mouth. */
  sag: 0.3,
  /** Metres a cabin's floor keeps over a walk or a lane, and over somebody's pen, on its way down to a mouth. */
  clearM: { path: 4, pen: 9 },
} as const

/** What each kind does at the glass. */
export const AT_GLASS = ['leaps', 'spits', 'bites', 'pushes', 'thumps', 'stoops', 'hops', 'lands', 'gathers'] as const
export type GlassKind = (typeof AT_GLASS)[number]

export interface GlassSpec {
  readonly does: GlassKind
  /** Thrill to a coaster's riders, whole. */
  readonly worth: number
  /** Metres a second to which it is all it can be, and from which it is half that. */
  readonly slow: number
  readonly fast: number
  /** How much sooner it tries its fence while the ride runs. */
  readonly stirs: number
  /** Trains a month it bears for good. Past them it has had enough, the sooner the more there are (GLASS_TIRES). */
  readonly bears: number
}
export const GLASS_ANSWERS: Readonly<Record<SpeciesId | 'pteranodon' | 'herd', GlassSpec>> = {
  velociraptor: { does: 'leaps', worth: 3.2, slow: 17, fast: 27, stirs: 1.2, bears: 9.3 },
  dilophosaurus: { does: 'spits', worth: 2.6, slow: 15, fast: 25, stirs: 1.1, bears: 9.3 },
  tyrannosaurus: { does: 'bites', worth: 3.8, slow: 14, fast: 24, stirs: 1.2, bears: 8.2 },
  triceratops: { does: 'pushes', worth: 2.1, slow: 15, fast: 25, stirs: 0.9, bears: 11 },
  stegosaurus: { does: 'thumps', worth: 1.8, slow: 14, fast: 24, stirs: 0.7, bears: 11 },
  diplodocus: { does: 'stoops', worth: 2.2, slow: 13, fast: 23, stirs: 0.5, bears: 14 },
  gallimimus: { does: 'hops', worth: 1.7, slow: 20, fast: 29, stirs: 0.7, bears: 11 },
  pteranodon: { does: 'lands', worth: 1.9, slow: 16, fast: 26, stirs: 0.5, bears: 14 },
  herd: { does: 'gathers', worth: 1.9, slow: 14, fast: 24, stirs: 0.4, bears: 15 },
}

export const GLASS_TIRES = {
  /** A cabin with its eight people is to an animal so much of a train. */
  cabin: 0.14,
  /** For each time over what it bears, how much of its patience goes in a month; and what comes back in a month under it, and in one with the blinds down. */
  aDay: 0.5,
  rests: 0.25,
  blinds: 0.5,
  /** From here it turns its back; and of what it is worth, what is gone when all its patience is. */
  turns: 0.6,
  takes: 0.75,
} as const

/** What goes through where they live adds to the View, seen from between them: beside `RIDE_SEES.worth`, passed close. */
export const GLASS_VIEW = { animal: 2, herd: 2.2, pack: 2.6, flock: 2, water: 1.2 } as const
