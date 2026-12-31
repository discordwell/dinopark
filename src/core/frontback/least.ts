/**
 * What a thing costs him at the least on his ground as it is, its ways with it (the fifth jobs, 2026-12-30: the price said first is the price paid): a tile said $8.0M, and at every place it was $11M and more, for
 * the way to it. Every place is looked at by what the ways there cost as the ground lies, which is never more than what is then laid, and the cheapest are tried whole till none that is left can be cheaper.
 * In small steps, so that the page can ask while it draws.
 */
import { cachedField } from './actions.ts'
import { foodSteps } from './facing.ts'
import { TURNS, doorIn, endsOf, type FbPark, type Turn } from './park.ts'
import { hasKeepers } from './rules.ts'

/** One way it can be had at a place: its whole price, and whether it is fed there. */
export interface Had { readonly priceM: number; readonly fed: boolean }
export interface LeastOf {
  readonly park: FbPark
  /** An animal's pen, with how far off it is fed; a house the keepers go to; or one that guests walk to. */
  readonly is: { readonly reach: number } | 'house' | 'open'
  readonly side: number
  /** Its price with no way to it. */
  readonly ownM: number
  readonly corners: (turn: Turn) => readonly number[]
  readonly tries: (corner: number, turn: Turn) => readonly Had[]
}
/** Places tried whole, at the most: where so many come out dearer than they lie, for a way that goes round, the cheapest of them is it. */
const LOOKS = 40

/** $M, or null where it fits nowhere. Of an animal it is the least at which it is fed, as long as there is such a place. */
export function* leastM({ park, is, side, ownM, corners, tries }: LeastOf): Generator<void, number | null> {
  const reach = typeof is === 'object' ? is.reach : null, keepers = hasKeepers(park), path = cachedField(park, 'path').dist, lane = cachedField(park, 'lane').dist, below = cachedField(park, 'tunnel').dist
  const at = (of: Float64Array, c: number): number => (c < 0 ? Infinity : of[c]!)
  yield
  const all: { readonly corner: number; readonly turn: Turn; readonly m: number; readonly near: boolean }[] = []
  for (const turn of TURNS) {
    for (const corner of corners(turn)) {
      const { front, back } = endsOf(corner, side, turn)
      const near = reach === null || !keepers || (['back', 'tunnel'] as const).some((way) => { const n = foodSteps(park, corner, side, turn, way); return n >= 0 && n <= reach })
      const staff = !keepers || is === 'open' ? 0 : reach === null ? Math.min(at(lane, front), at(below, front)) : Math.min(at(lane, back), at(below, doorIn(corner, side, turn)))
      const m = (is === 'house' ? 0 : at(path, front)) + staff
      if (m < Infinity) all.push({ corner, turn, m, near })
    }
    yield
  }
  for (const near of [true, false]) {
    let top: number | null = null, looks = 0
    for (const s of all.filter((x) => x.near === near).sort((a, b) => a.m - b.m)) {
      if ((top !== null && ownM + s.m >= top - 1e-9) || ++looks > LOOKS) break
      for (const t of tries(s.corner, s.turn)) if ((t.fed || !near || reach === null || !keepers) && (top === null || t.priceM < top)) top = t.priceM
      yield
    }
    if (top !== null) return top
  }
  return null
}
/** The same at once. */
export function leastNow(of: LeastOf): number | null {
  const steps = leastM(of)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
