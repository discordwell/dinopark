/**
 * R432: whose things the night finds at the last tall thing before a gate (journey/camps.ts), and when the painter's picture is done after it (areas/campsOut.ts). `turnNow` alone knows what a turn is, and it is a month.
 */
import type { CampKind } from '../../contract/journey.ts'

/** The turn it is, by which everything of theirs is counted, and what he set for them (areas/roadThings.ts). `Isle.big` counts from 1. */
export const turnNow = (isle: { readonly day: number }): number => isle.day

/** Whose turn it is, one after another: the first of them, and mostly the one two places on as well. */
export const CAMP_TURNS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']

export const CAMPS = {
  /** Of so many turns, on the one of this number there is one of them and not two. */
  alone: { of: 3, on: 1 },
  /** On which turn after the big night the painter is at his picture again, the first after it being 1. */
  back: { easel: 4 },
  /** After the night so many of his turns are left to do on it; and it hangs on his wall from the turn after the last of them, if it does not hang there by so many turns later. */
  picture: { after: 3, hangs: 3 },
} as const
