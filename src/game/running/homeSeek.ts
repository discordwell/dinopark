/**
 * Whether a track can still come home, looked for while the page draws. The hand had said it only to whoever pressed *Finish the track*: of 232 tracks laid piece by piece without a plan 129 had come to a
 * point from which none could, and it went on lighting rings (the whole mouse test on 310, 2026-12-29).
 */
import { seekHome, type Half } from '../../core/frontback/coasterWay.ts'
import type { FbPark, TrackNode } from '../../core/frontback/park.ts'
import type { HandRow } from '../../core/view/lineView.ts'
import { CANNOT_FINISH, NO_WHY } from '../../core/view/refusals.ts'

/**
 * What the hand says with that in it: of what lies (`comes`), and what undoes it; else of the piece he points at (`next`), before it lies there. It is the first of the lines: two rows are all there is beside
 * the pointer, and what finds no room in them is left out without a word (core/view/twoRows.ts); behind the height of the track it was.
 */
export function saysLost(rows: readonly HandRow[], comes: boolean | null, next: boolean | null): readonly HandRow[] {
  const no = comes === false ? NO_WHY.finish : comes && next === false ? CANNOT_FINISH : null
  return no === null ? rows : [{ icon: null, text: no, bad: true }, ...rows]
}

/** Milliseconds of a frame it may take; a search of its own may be longer, and then that is all of the frame. */
const MS = 5
export interface HomeSeek {
  /** The track with these pieces on it: true, it comes home, by the way that costs least where `costs` is asked; false, no way was found; null while it is looked for. One track at a time: another asked for meanwhile is begun anew. */
  look(park: FbPark, half: Half, add: readonly TrackNode[], costs?: (of: Half, way: readonly TrackNode[]) => number): boolean | null
  /** The way that was found for it, or null: nothing is looked for. */
  way(park: FbPark, half: Half, add: readonly TrackNode[]): readonly TrackNode[] | null
}
export function createHomeSeek(now: () => number = () => performance.now()): HomeSeek {
  const known = new Map<string, readonly TrackNode[] | null>()
  const keyOf = ({ station, before, after }: Half, add: readonly TrackNode[]): string => `${station.corner},${station.turn},${station.door},${station.flip}:${after.length}:${[...before, ...add].map((n) => `${n.cell}.${n.way}.${n.up}`).join()}`
  let on: FbPark | null = null, of = '', steps: ReturnType<typeof seekHome> | null = null
  return {
    look(park, half, add, costs) {
      if (on !== park) { on = park; known.clear(); of = ''; steps = null }
      const before = [...half.before, ...add], key = keyOf(half, add)
      const is = known.get(key)
      if (is !== undefined) return is !== null
      if (of !== key || !steps) { of = key; const now_ = { ...half, before }; steps = seekHome(park, now_, undefined, undefined, true, costs && ((way) => costs(now_, way))) }
      for (const end = now() + MS; ; ) {
        const s = steps.next()
        if (s.done) { known.set(key, s.value); steps = null; return s.value !== null }
        if (now() >= end) return null
      }
    },
    way: (park, half, add) => (on === park ? known.get(keyOf(half, add)) ?? null : null),
  }
}
