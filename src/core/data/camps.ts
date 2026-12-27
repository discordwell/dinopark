/**
 * R432: when the people by the island's roads are out (areas/campsOut.ts), and how seldom one of them speaks (view/campWords.ts). EVERY number of theirs that is of time stands here and nowhere else, for the park is to run in months
 * (R441): `turnNow` alone knows what a turn is, and it is an evening of the island today. When it is a month, that line is changed, and `hours` goes.
 */
import type { CampKind } from '../../contract/journey.ts'

/** The turn it is, by which everything of theirs is counted, and what he set for them (areas/roadThings.ts). `Isle.big` counts from 1. */
export const turnNow = (isle: { readonly day: number }): number => isle.day

/** Whose turn it is, one after another: the first of them, and mostly the one two places on as well. */
export const CAMP_TURNS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']

export const CAMPS = {
  /** From this hour of a turn to that one, when the last ferry goes. */
  hours: [18, 20.9],
  /** Of so many turns, on the one of this number there is one of them out and not two. */
  alone: { of: 3, on: 1 },
  /** On which turn after the big night each is there again, the first after it being 1. */
  back: { kettle: 3, easel: 4, gramophone: 6, kite: 7 } as Readonly<Record<CampKind, number>>,
  /** The painter goes on with a picture every so many of its own turns before the night; after it so many are left to do on it; and it hangs on his wall from the turn after the last of them, if it does not hang there by so many turns later. */
  picture: { every: 2, after: 3, hangs: 3 },
  /** On which of its own turns after the night there is a third mug by the kettle, the first of them being 0. */
  third: 1,
  /** One of them has a line on one of so many of its own turns; on the others nobody says anything. */
  says: 3,
} as const
