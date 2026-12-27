/** R432: when the people of the evenings are out by the island's roads (areas/campsOut.ts). */
import type { CampKind } from '../../contract/journey.ts'

/** By turns, one evening after another: the first of them, and on two evenings of three the one two places on as well. */
export const CAMP_TURNS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']

export const CAMPS = {
  /** From this hour to that one, when the last ferry goes. */
  hours: [18, 20.9],
  /** Of three evenings the one on which there is one of them and not two. */
  alone: 1,
  /** On which evening after the big night each is there again, the evening after it being the first. */
  back: { kettle: 3, easel: 4, gramophone: 6, kite: 7 } as Readonly<Record<CampKind, number>>,
  /** The painter goes on with a picture every so many evenings before the night; after it so many are left to do on it. It comes on the first quiet morning after the last of them; from the `loud`th day on at any hour nobody speaks; and it waits no longer than `comes` days. */
  picture: { every: 2, after: 3, loud: 3, comes: 7 },
  /** On which of its evenings after the night there is a third mug by the kettle, the first of them being 0. */
  third: 1,
} as const
