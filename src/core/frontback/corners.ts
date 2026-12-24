/**
 * Whose corner each square of the walks is (R350): a pen whose look goes out over the walk to it (`PenLook.walk`) has the walk
 * before its rail, as far as WALK.reach, where no other pen's rail is nearer. Worked out from what stands, never kept, so a
 * pen that moves takes its corner along. The day draws it, guests speak of it, and the night has it where it was (ownPark.ts).
 */
import { WALK, stonesOf, wearCode, type Paving, type WalkPiece, type Wear } from '../data/corners.ts'
import { N, TURNS, W, isPath, penEnds, type FbPark, type FbPen, type PenLook } from './park.ts'

const PLAIN: PenLook = { fence: 0, ground: 0, plants: 0, sign: 0 }
export const lookOfPen = (pen: Pick<FbPen, 'look'>): PenLook => pen.look ?? PLAIN

/** A square of walk that is somebody's: the pen, how many squares from its rail, and the pen that looks over it from the other side when both rails stand on it. */
export interface CornerCell { readonly pen: FbPen; readonly steps: number; readonly across?: FbPen }
export type Corners = ReadonlyMap<number, CornerCell>

type Ground = Pick<FbPark, 'pens' | 'kind'>
const NONE: Corners = new Map()
const known = new WeakMap<FbPark['pens'], { readonly kind: FbPark['kind']; readonly corners: Corners }>()
export function cornersOf(park: Ground): Corners {
  if (!park.pens.some((p) => p.look?.walk)) return NONE
  const had = known.get(park.pens)
  if (had?.kind === park.kind) return had.corners
  const nearest = new Map<number, CornerCell>()
  const queue: number[] = []
  for (const pen of park.pens) {
    const { front } = penEnds(pen)
    if (front < 0 || !isPath(park.kind[front]!)) continue
    const there = nearest.get(front)
    if (there) nearest.set(front, { ...there, across: there.across ?? pen })
    else { nearest.set(front, { pen, steps: 0 }); queue.push(front) }
  }
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i]!, { steps, pen } = nearest.get(c)!
    if (steps >= WALK.reach) continue
    const x = c % W
    for (const n of [c - W, x < W - 1 ? c + 1 : -1, c + W, x > 0 ? c - 1 : -1]) {
      if (n < 0 || n >= N || nearest.has(n) || !isPath(park.kind[n]!)) continue
      nearest.set(n, { pen: walkedFrom(nearest.get(c)!, pen), steps: steps + 1 })
      queue.push(n)
    }
  }
  // A pen whose look stays inside its fence has the nearest squares too, and leaves them as walks come.
  const corners = new Map([...nearest].filter(([, c]) => c.pen.look?.walk || c.across?.look?.walk).sort(([a], [b]) => a - b))
  known.set(park.pens, { kind: park.kind, corners })
  return corners
}
/** Of two that look over one square, the walk on from it is the one's whose look goes out over it. */
const walkedFrom = (at: CornerCell, pen: FbPen): FbPen => (pen.look?.walk || !at.across?.look?.walk ? pen : at.across)

/** What this piece of the walk to a pen wears; null: as walks come. */
export function wearOf(pen: Pick<FbPen, 'species' | 'look'>, piece: WalkPiece): Wear | null {
  const look = lookOfPen(pen), hand = look.walk?.[piece]
  if (!look.walk || hand === 0) return null
  const { fence, ground, plants, sign } = look
  return piece === 'paving' ? { species: pen.species, fence, ground: hand ?? ground, plants, sign, ink: 0 } : { species: pen.species, fence, ground, plants, sign, ink: hand ?? 0 }
}
/** The same as its code, 0 as walks come. */
export const wearsAt = (pen: Pick<FbPen, 'species' | 'look'> | undefined, piece: WalkPiece): number => { const w = pen && wearOf(pen, piece); return w ? wearCode(w) : 0 }

const stones = (pen: FbPen | undefined): number => { const w = pen && wearOf(pen, 'paving'); return w ? stonesOf(w) : 0 }
/** The stones of a square of walk, and into whose it goes over on each side; null where all of it is as walks come. */
export function pavingAt(park: Pick<FbPark, 'kind'>, corners: Corners, cell: number): Paving | null {
  const at = corners.get(cell), x = cell % W, own = stones(at?.pen)
  // Where no walk goes on there is nothing to go over into.
  const beside = [cell - W, x < W - 1 ? cell + 1 : -1, cell + W, x > 0 ? cell - 1 : -1].map((n) => (n >= 0 && n < N && isPath(park.kind[n]!) ? stones(corners.get(n)?.pen) : own))
  if (at?.across) {
    // Each has the stones on its own side of the walk.
    for (const pen of [at.pen, at.across]) beside[(TURNS.indexOf(pen.turn) + 2) % 4] = stones(pen)
  }
  return own === 0 && beside.every((s) => s === 0) ? null : { own, beside: beside as unknown as Paving['beside'] }
}
