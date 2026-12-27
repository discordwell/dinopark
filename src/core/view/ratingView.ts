/**
 * The park's rating, 0 to 100: of a hundred who come for its animals now, how many see what they came for (the word they take home, `Draw.word`), each pen by
 * the guests it draws. Null while nobody comes for anything.
 */
import type { Run } from '../running/state.ts'

export function ratingOf(runs: Iterable<Pick<Run, 'draw'>>): number | null {
  let guests = 0, glad = 0
  for (const { draw } of runs) for (const d of draw.values()) { guests += d.now; glad += d.now * d.word }
  return guests < 1 ? null : Math.round((glad / guests) * 100)
}
