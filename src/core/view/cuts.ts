/**
 * R129 (6), "the row of faces starts whole": a row with faces crossed before anything had happened was read by three strangers as men already lost. It shows everyone alive at the cut. On the one night (R446) the man
 * of his who is taken is the one under the lamp outside, and the rest did not answer by then either.
 */
import type { OpeningState } from '../../contract/breach.ts'

/** Whether the opening has taken whom it takes by now. */
export const cutYet = (opening: OpeningState | null): boolean => opening === null || (opening.out !== undefined && opening.out.seconds >= opening.out.has)
