/**
 * Scripted players who lay coasters (11 section 2b, R324), so that one's worth can be measured: a good one, who climbs, falls
 * and runs low along the fences of animals that answer, tries a few dozen ways round, and then lifts and lowers single pieces
 * as long as the ride is better for it; and a careless one, who lays a few pieces anywhere and presses *Bring it home*. Both
 * use the hand's own functions, so neither lays what a person pointing at squares could not.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { COASTER } from '../data/coaster.ts'
import type { Action } from '../frontback/actions.ts'
import { answerOf } from '../frontback/answers.ts'
import { trainsMost } from '../frontback/coaster.ts'
import { coasterPrice, stood, trackFault, type Stood } from '../frontback/coasterAct.ts'
import { readCoaster } from '../frontback/coasterRead.ts'
import { nextPieces, wayHome, wayTo, type Half } from '../frontback/coasterWay.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { cellOf, sideOf, xOf, yOf, type CoasterStation, type FbPark, type FbPen, type TrackNode } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import type { LineBuilder } from './lineBuilders.ts'
import { gateOf, reachShare, stepsTo, wordShare } from './sights.ts'

export interface LaidCoaster { readonly station: CoasterStation; readonly track: readonly TrackNode[]; readonly trains: number; readonly priceM: number; readonly guests: number }

/** Stations worth trying: beside a path there is. */
const spots = (park: FbPark): CoasterStation[] => stationSpots(park).filter((s) => s.wayM <= 0.4).map((s) => ({ corner: s.post.corner, turn: s.post.turn, door: s.post.door, flip: false }))

/** A whole track as it would stand, with as many trains as pay; null where it cannot, or costs more than `mostM`. */
export function weighCoaster(park: FbPark, on: Stood, station: CoasterStation, track: readonly TrackNode[], mostM: number, manyTrains: boolean): LaidCoaster | null {
  const { fault, run } = trackFault(on.park, station, track, on.id)
  if (fault || !run) return null
  // In the zoo they walk there from the gate, and home again.
  const near = park.buildings.some((b) => b.kind === 'visitorCenter') ? wordShare(reachShare(stepsTo(on.park, gateOf(on.park))[station.door]!)) : 1
  let best: LaidCoaster | null = null
  for (let trains = 1; trains <= (manyTrains ? trainsMost(run) : 1); trains++) {
    const priceM = coasterPrice(park, station, track, run, null, undefined, trains).priceM + on.pathM
    if (priceM > mostM) break
    const guests = readCoaster(on.park, { station, track, trains })!.guests * near
    if (!best || worth({ guests, priceM }) > worth(best)) best = { station, track, trains, priceM, guests }
  }
  return best
}
/** Guests a day, less what the money would bring elsewhere. */
const worth = (l: Pick<LaidCoaster, 'guests' | 'priceM'>): number => l.guests - 4 * l.priceM

/** The two ends of a side of a pen, on the squares outside its fence, a corner further so that the whole side is run along. */
function alongside(p: FbPen, side: number): readonly [number, number] {
  const x = xOf(p.corner), y = yOf(p.corner), n = sideOf(p)
  return side === 0 ? [cellOf(x, y - 1), cellOf(x + n - 1, y - 1)] : side === 1 ? [cellOf(x + n, y), cellOf(x + n, y + n - 1)] : side === 2 ? [cellOf(x + n - 1, y + n), cellOf(x, y + n)] : [cellOf(x - 1, y + n - 1), cellOf(x - 1, y)]
}

/** Where a track could run beside somebody's fence, and how low he wants it: a pen, or a herd's range on the island. */
interface Fence { readonly x: number; readonly y: number; readonly up: number; ends(rng: Rng): readonly [number, number] | null }
const upFor = (species: SpeciesId): number => Math.max(COASTER.up.least, Math.ceil((answerOf(species).from + 2) / COASTER.stepM))
function fencesOf(park: FbPark): Fence[] {
  return [
    ...park.pens.map((p): Fence => ({ x: xOf(p.corner), y: yOf(p.corner), up: upFor(p.species), ends: (rng) => alongside(p, rng.int(4)) })),
    ...(park.about?.herds ?? []).map((h): Fence => {
      const own = new Set(h.cells), edge = h.cells.flatMap((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => cellOf(xOf(c) + dx!, yOf(c) + dy!)).filter((n) => n >= 0 && !own.has(n))), on = new Set(edge), at = h.cells[h.cells.length >> 1]!
      return {
        x: xOf(at), y: yOf(at), up: upFor((h.herd ?? h.pack)!.species),
        ends(rng) {
          if (!edge.length) return null
          // As far along its fence as it runs straight, to at most eight squares.
          const from = edge[rng.int(edge.length)]!, ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => { let to = from; for (let n = 1; n < 8; n++) { const next = cellOf(xOf(from) + dx! * n, yOf(from) + dy! * n); if (!on.has(next)) break; to = next } return to })
          const long = (c: number): number => Math.abs(xOf(c) - xOf(from)) + Math.abs(yOf(c) - yOf(from))
          return [from, ways.reduce((a, b) => (long(b) > long(a) ? b : a))]
        },
      }
    }),
  ]
}

/** The coaster of somebody who tries things: as many guests for the money as he can find, for no more than `mostM`. */
export function goodCoaster(park: FbPark, rng: Rng, mostM: number, tries = 90): Action | null {
  const at = spots(park), fences = fencesOf(park)
  if (!at.length || !fences.length) return null
  const found: LaidCoaster[] = []
  for (let k = 0; k < tries; k++) {
    const station = { ...at[rng.int(at.length)]!, flip: rng.next() < 0.5 }, on = stood(park, station)
    if ('code' in on) continue
    let h: Half = { station, before: [], after: [], of: on.id }
    const go = (add: readonly TrackNode[] | null | undefined): boolean => { if (add?.length) h = { ...h, before: [...h.before, ...add] }; return !!add?.length }
    // Up, by the chain; then to the fences of two or three animals, low where they want it low; a hill between.
    const top = 6 + rng.int(5)
    for (let i = 0; i < 4 && (h.before.at(-1)?.up ?? 0) < top; i++) {
      const next = nextPieces(on.park, h, top).filter((n) => !n.closes && n.to.up > (h.before.at(-1)?.up ?? COASTER.up.station))
      if (!next.length || !go([next[rng.int(next.length)]!.to])) break
    }
    const near = fences.map((p) => ({ p, d: Math.abs(p.x - xOf(station.corner)) + Math.abs(p.y - yOf(station.corner)) + rng.next() * 9 })).sort((a, b) => a.d - b.d).slice(0, 1 + rng.int(3))
    for (const { p } of near) {
      const { up } = p, ends = p.ends(rng)
      if (!ends) continue
      const [a, b] = ends, [from, to] = rng.next() < 0.5 ? [a, b] : [b, a]
      if (from < 0 || to < 0) continue
      if (go(wayTo(on.park, h, from, up))) go(wayTo(on.park, h, to, up))
      if (rng.next() < 0.4) { const hill = nextPieces(on.park, h, up + 3).filter((n) => !n.closes); if (hill.length) go([hill[rng.int(hill.length)]!.to]) }
    }
    if (h.before.length < 3) continue
    const home = wayHome(on.park, h), laid = home && weighCoaster(park, on, station, [...h.before, ...home], mostM, true)
    if (laid) found.push(laid)
  }
  found.sort((a, b) => worth(b) - worth(a))
  // After the ride: each piece's end a step higher or lower, as long as the ride is better for it.
  let best: LaidCoaster | null = null
  for (let l of found.slice(0, 3)) {
    const on = stood(park, l.station) as Stood
    for (let round = 0; round < 2; round++) {
      let moved = false
      for (let i = 0; i < l.track.length - 1; i++) for (const by of [-1, 1]) {
        const up = l.track[i]!.up + by
        if (up < COASTER.up.least || up > COASTER.up.most) continue
        const next = weighCoaster(park, on, l.station, l.track.map((n, j) => (j === i ? { ...n, up } : n)), mostM, true)
        if (next && worth(next) > worth(l) + 1) { l = next; moved = true }
      }
      if (!moved) break
    }
    if (!best || worth(l) > worth(best)) best = l
  }
  return best && layLaid(best)
}

/** A few pieces anywhere, and home. */
export function carelessCoaster(park: FbPark, rng: Rng, mostM: number): Action | null {
  const at = spots(park)
  for (let k = 0; k < 40 && at.length; k++) {
    const station = { ...at[rng.int(at.length)]!, flip: rng.next() < 0.5 }, on = stood(park, station)
    if ('code' in on) continue
    let h: Half = { station, before: [], after: [], of: on.id }
    for (let i = 0, n = 4 + rng.int(4); i < n; i++) {
      const next = nextPieces(on.park, h, 2 + rng.int(8)).filter((x) => !x.closes)
      if (!next.length) break
      h = { ...h, before: [...h.before, next[rng.int(next.length)]!.to] }
    }
    if (h.before.length < 3) continue
    const home = wayHome(on.park, h), laid = home && weighCoaster(park, on, station, [...h.before, ...home], mostM, false)
    if (laid) return layLaid(laid)
  }
  return null
}

export const layLaid = (l: LaidCoaster): Action => ({ type: 'coaster', do: 'lay', id: null, station: l.station, track: l.track, set: { open: true, trains: l.trains } })
export const COASTER_BUILDER: Readonly<Record<LineBuilder, (park: FbPark, rng: Rng, mostM: number) => Action | null>> = { good: goodCoaster, careless: carelessCoaster }
