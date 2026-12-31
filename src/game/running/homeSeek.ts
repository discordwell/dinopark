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

const alike = (a: ArrayLike<unknown> | undefined, b: ArrayLike<unknown> | undefined): boolean => { if (a === b) return true; if (!a || a.length !== b?.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true }
/** Whether on both a track goes where it goes on the other: the park is another thing twice a day, and all that was known of the ground was looked for again (2026-12-31). */
const sameGround = (a: FbPark | null, b: FbPark): boolean => a === b || (a !== null && a.about === b.about && a.bought === b.bought && (['kind', 'owner', 'terrain', 'pens', 'buildings', 'lines', 'farLines', 'coasters'] as const).every((k) => alike(a[k], b[k])))

/** Behind the name of a track of which the way that costs least was asked. */
const CHEAPEST = '$'
/** Milliseconds of a frame it may take. */
const MS = 5
export interface HomeSeek {
  /**
   * The track with these pieces on it: true, it comes home, by the way that costs least where `costs` is asked; false, no way was found; null while it is looked for. What was looked for goes on where it was when it is asked for
   * again, as long as the track that lies is the same.
   */
  look(park: FbPark, half: Half, add: readonly TrackNode[], costs?: (of: Half, way: readonly TrackNode[]) => number): boolean | null
  /** What is known of that, or null: nothing is looked for. */
  knows(park: FbPark, half: Half, add: readonly TrackNode[]): boolean | null
  /** The way that was found for it, or null: nothing is looked for. */
  way(park: FbPark, half: Half, add: readonly TrackNode[]): readonly TrackNode[] | null
}
export function createHomeSeek(now: () => number = () => performance.now()): HomeSeek {
  const known = new Map<string, readonly TrackNode[] | null>()
  const keyOf = ({ station, before, after }: Half, add: readonly TrackNode[]): string => `${station.corner},${station.turn},${station.door},${station.flip}:${after.length}:${[...before, ...add].map((n) => `${n.cell}.${n.way}.${n.up}`).join()}`
  const begun = new Map<string, ReturnType<typeof seekHome>>()
  let on: FbPark | null = null, lies = ''
  /** What was found; the cheapest way before any, which answers the plain question as well, as no way at all answers both. */
  const had = (half: Half, add: readonly TrackNode[], cheapest: boolean): readonly TrackNode[] | null | undefined => { const key = keyOf(half, add), dear = known.get(key + CHEAPEST), any = known.get(key); return dear !== undefined ? dear : cheapest && any ? undefined : any }
  return {
    look(park, half, add, costs) {
      if (on !== park) { if (!sameGround(on, park)) { known.clear(); begun.clear() } on = park }
      const is = had(half, add, costs !== undefined)
      if (is !== undefined) return is !== null
      const base = keyOf(half, [])
      if (lies !== base) { lies = base; begun.clear() }
      const key = keyOf(half, add) + (costs ? CHEAPEST : ''), whole = { ...half, before: [...half.before, ...add] }
      let steps = begun.get(key)
      if (!steps) begun.set(key, (steps = seekHome(park, whole, undefined, undefined, true, costs && ((way) => costs(whole, way)))))
      for (const end = now() + MS; ; ) {
        const s = steps.next()
        if (s.done) { known.set(key, s.value); begun.delete(key); return s.value !== null }
        if (now() >= end) return null
      }
    },
    knows: (park, half, add) => { const is = on !== null && sameGround(on, park) ? had(half, add, false) : undefined; return is === undefined ? null : is !== null },
    way: (park, half, add) => (on !== null && sameGround(on, park) ? had(half, add, false) ?? null : null),
  }
}
