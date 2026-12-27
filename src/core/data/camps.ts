/** R432: when the people of the evenings are out by the island's roads (areas/campsOut.ts). */
import type { CampKind } from '../../contract/journey.ts'

/** By turns, one evening after another: the first of them, and on two evenings of three the one two places on as well. */
export const CAMP_TURNS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']

export const CAMPS = {
  /** From this hour to that one, when the last ferry goes. */
  hours: [18, 20.9],
  /** Of three evenings the one on which there is one of them and not two. */
  alone: 1,
} as const
