/**
 * Whether a resort in the hand would have more before its windows one square further on (D309). From far off a square is a few pixels: day-6 had read "Ghost" beside the hand, set the resort down one
 * square off, and it looked out on nothing, $30M and a quarter of an hour. The hand says what the square under it gives, and now also what it would have beside it.
 */
import { RESORT } from '../data/areas.ts'
import { cellOf, xOf, yOf, type Turn } from '../frontback/park.ts'
import { lookedAt, viewCells } from './reading.ts'
import type { Area } from './state.ts'

export interface WindowOver { readonly corner: number; readonly turn: Turn; /** What it would look on that it does not from here, and the pens of the animals among it. */ readonly views: readonly string[]; readonly sees: readonly number[] }

/** `turns`: the ways round it may stand; `fits`: whether it can stand there so. Null where no square beside this one gives more. */
export function windowOver(area: Area, at: { readonly corner: number; readonly turn: Turn }, turns: readonly Turn[], fits: (corner: number, turn: Turn) => boolean): WindowOver | null {
  const looks = lookedAt(area), { side } = RESORT
  const from = (corner: number, turn: Turn): ReadonlyMap<string, number | null> => new Map(viewCells({ corner, side, turn }).flatMap((c) => looks(c).map((v) => [v.view, v.pen] as const)))
  const here = from(at.corner, at.turn)
  let best: WindowOver | null = null
  if (here.size >= RESORT.viewsMost) return null
  for (const [dx, dy] of BESIDE) {
    const corner = cellOf(xOf(at.corner) + dx, yOf(at.corner) + dy)
    if (corner < 0) continue
    for (const turn of turns) {
      if (!fits(corner, turn)) continue
      const there = from(corner, turn), more = [...there].filter(([view]) => !here.has(view))
      if (Math.min(there.size, RESORT.viewsMost) <= here.size || (best && more.length <= best.views.length)) continue
      best = { corner, turn, views: more.map(([view]) => view), sees: more.flatMap(([, pen]) => (pen === null ? [] : [pen])) }
    }
  }
  return best
}
/** The squares beside one, those that share a side with it first. */
const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const
