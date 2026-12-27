/**
 * What would better a standing coaster where nothing thrills for a long stretch. The adviser said "there could be a hump there", the player built one, and the ride was worse for it, 8.9 to
 * 8.8, for the train is slow by then (day-6, D347). So a hump and a dip of every height are tried on the drawing at each piece of that stretch before a word is said, and where none of them
 * makes the ride more thrilling by as much as its card shows, nothing is.
 */
import { COASTER } from '../data/coaster.ts'
import { trackFault } from '../frontback/coasterAct.ts'
import { readCoaster, type CoasterReading } from '../frontback/coasterRead.ts'
import type { FbCoaster, FbPark, TrackNode } from '../frontback/park.ts'
import { lullOf, quietIn } from './coasterView.ts'

export interface Better {
  readonly kind: 'hump' | 'dip'
  /** The square its middle is on, and the whole track with it. */
  readonly cell: number
  readonly track: readonly TrackNode[]
  /** The Thrill as it is and as it would be. */
  readonly was: number
  readonly then: number
}

/** Steps it goes up or down in the middle, and what it loses to each side with every piece: so it rises and falls as steeply as a train likes and no more. */
const BY = [1, 2, 3, -1, -2, -3, -4] as const, SLOPES = [1, 2] as const
/** The Thrill as the card shows it, in tenths. */
const shown = (thrill: number): number => Math.round(thrill * 10)

/** The same track with a hump (or a dip) of so many steps round its node `at`; what runs below the ground stays there. */
function shaped(track: readonly TrackNode[], at: number, by: number, slope: number): TrackNode[] {
  return track.map((n, i) => { const d = Math.max(0, Math.abs(by) - Math.abs(i - at) * slope); return d && n.up > 0 ? { ...n, up: Math.max(COASTER.up.least, Math.min(COASTER.up.most, n.up + Math.sign(by) * d)) } : n })
}

/** Looked for a drawing at a time, for a screen that draws meanwhile; null where no such change betters it. `r`: how it reads now. */
export function* betterRide(park: FbPark, c: FbCoaster, r: CoasterReading): Generator<void, Better | null> {
  if (!lullOf(r)) return null
  const quiet = quietIn(r), { points, pieces } = r.run
  let best: Better | null = null
  for (const [i, p] of pieces.entries()) {
    const at = points[p.b]!.s
    // The last node is the station's own mouth.
    if (at <= quiet.from || at >= quiet.to || i >= c.track.length - 1) continue
    for (const by of BY) for (const slope of SLOPES) {
      const track = shaped(c.track, i, by, slope)
      if (track.every((n, k) => n.up === c.track[k]!.up)) continue
      const { fault } = trackFault(park, c.station, track, c.id), then = fault ? null : readCoaster(park, { ...c, track })
      if (then && shown(then.thrill) > shown(r.thrill) && (!best || then.thrill > best.then)) best = { kind: by > 0 ? 'hump' : 'dip', cell: track[i]!.cell, track, was: r.thrill, then: then.thrill }
      yield
    }
  }
  return best
}
/** The same at once, for the tests. */
export function betterRideOf(park: FbPark, c: FbCoaster, r: CoasterReading): Better | null {
  const steps = betterRide(park, c, r)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
