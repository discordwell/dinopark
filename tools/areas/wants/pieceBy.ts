/** Where a piece of the garden goes that somebody sets by an animal's rail (wants.ts). */
import { act, type Action, type Put } from '../../../src/core/frontback/actions.ts'
import { W, cellOf, penEnds, xOf, yOf, type FbPark, type FbPen } from '../../../src/core/frontback/park.ts'
import { SW, cornerSpot, hasCome, refusedAt } from '../../../src/core/frontback/pieces.ts'

/** A piece of the garden set down by the walk before a pen, where the ground takes it. */
export function pieceBy(park: FbPark, pen: FbPen, kind: Put['kind']): Action | null {
  const { front } = penEnds(pen)
  if (front < 0 || !hasCome(park, kind)) return null
  for (let r = 1; r <= 3; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const c = Math.max(Math.abs(x), Math.abs(y)) === r && xOf(front) + x >= 0 && xOf(front) + x < W ? cellOf(xOf(front) + x, yOf(front) + y) : -1
    if (c < 0) continue
    for (const at of [0, 1, SW, SW + 1]) { const put: Put = { kind, spot: cornerSpot(c) + at, turn: pen.turn, look: 0, ink: 0, ...(kind === 'statue' ? { of: pen.id } : {}) } as Put, a: Action = { type: 'decor', put: [put], take: [] }; if (!refusedAt(park, put) && act(park, a).ok) return a }
  }
  return null
}
