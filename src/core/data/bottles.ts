/**
 * R433 (playtest far-11, 2026-12-27: "a wall of 16 feeding bottles with teats and a hungry young one crying behind me: E does nothing. The one I minded most"): the bottles in the hatchery's hall. His free hand takes
 * one, the gun goes down by itself, the young one hears the glass and comes; he stands still with it, and it drinks. Nothing is written, counted or paid. The rules are breach/bottles.ts and breach/youngOne.ts, what is
 * seen of it view/bottleView.ts. Metres and seconds; every number a [guess] that may be turned.
 */
import type { Grown } from './halls.ts'

/** Where they stand on the wall's two shelves, in the frame of that piece of the hall (HALLS.hatchery `pieces`, its `own`): how high each shelf is, how many stand on one, the first and how far apart, and how far out from the wall; how large one is. */
export const SHELF = { own: 0, rows: [0.9, 1.55], each: 8, first: -1.33, apart: 0.38, out: 0.34, high: 0.47, wide: 0.115 } as const

export const BOTTLES = {
  /** His hand goes to the one he looks at, from so far off it. */
  reach: 1.95,
  /** It hears the glass so long after, and comes at this pace; from so near it goes round him to where he looks. */
  hears: 0.6, pace: 2.7, round: 0.55,
  /** The teat is so far before him, and he holds it out as soon as its mouth is so near to that, no farther off his look than this, radians. */
  hold: 0.66, offers: 0.8, look: 0.95,
  /** He bends down to it till the teat is no farther than `far` from his eye, by `most` at the most (game/fp/ownHands.ts); and his look comes down with him, so quickly a tick, till so long after it has the teat, to so much of the way there. */
  bends: { far: 0.72, most: 0.62 }, looks: { comes: 0.09, seconds: 0.5, share: 0.9 },
  /** It drinks while he goes no faster than `still` and it is before him, no farther off its place than `slack`; a whole bottle in `drinks`. */
  still: 0.5, slack: 0.3, drinks: 10,
  /** It pushes against his hand as a calf does, every so often, for so long, so far; and at each push some of it runs over: so many places of it on the floor. */
  butts: { first: 1.5, every: 1.85, seconds: 0.34, metres: 0.085, spills: 5 },
  /** Then it wipes its head on his sleeve, up and down it so often; and after that he puts the empty bottle down. */
  wipes: 2.6, rubs: 3,
  /** Fed, it stays a step behind him, comes no nearer than `gives`, and after so long, or once he has gone out of the hall, lies down by a warm tub: so far from the tub's middle. */
  behind: 1.55, gives: 0.95, follows: 2.6, wakes: 40, beside: 1.32,
  /** Without a bottle for it any more it goes back to its place by the cold tub at this pace. */
  back: 0.95,
} as const

/** Where a young one's mouth is as it drinks: so far before the middle of it, and so high. */
export const DRINKS: Readonly<Record<Grown, { readonly ahead: number; readonly high: number }>> = {
  gallimimus: { ahead: 0.6, high: 0.98 },
  triceratops: { ahead: 0.86, high: 0.66 },
  stegosaurus: { ahead: 0.82, high: 0.52 },
  diplodocus: { ahead: 1.1, high: 0.86 },
}
