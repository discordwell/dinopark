/**
 * Looks for the place of what is in hand while the page draws (R330): a few thousandths of a second a frame, begun again when
 * the thing in hand, the area in view or anything on the island's ground has changed. The rule is core/areas/places.ts.
 */
import { findPlace, type Found, type InHand } from '../../core/areas/places.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'

/** Milliseconds of a frame it may take: at a middling fifty in all it is there within a few of them. */
const MS = 7

export interface Seek {
  /** What is known now, or null while it is looked for or nothing is in hand. `key`: which thing that is. */
  look(isle: Isle, area: HeartId, key: string, hand: InHand | null): Found | null
  /** Rises whenever the answer changes. */
  readonly version: number
}

export function createSeek(now: () => number = () => performance.now()): Seek {
  let of: { readonly areas: Isle['areas']; readonly area: HeartId; readonly key: string } | null = null
  let steps: Generator<void, Found> | null = null, found: Found | null = null, version = 0
  const set = (f: Found | null): void => { if (f !== found) { found = f; version++ } }
  return {
    look(isle, area, key, hand) {
      if (!hand) { of = steps = null; set(null); return null }
      if (of?.areas !== isle.areas || of.area !== area || of.key !== key) { of = { areas: isle.areas, area, key }; steps = findPlace(isle, area, hand); set(null) }
      for (const end = now() + MS; steps; ) {
        const s = steps.next()
        if (s.done) { steps = null; set(s.value) } else if (now() >= end) break
      }
      return found
    },
    get version() { return version },
  }
}
