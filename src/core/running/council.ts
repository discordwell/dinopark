/**
 * What the island council pays for (R373): whoever takes the zoo in comes and looks at it first. Its best day, those who came to say goodbye, and how
 * it looked, from every rail and on the way there. It is read off the zoo as it stands, so what he builds in the last months counts, and it says what
 * they liked best and what they missed, as a test ride does. Nothing of it is kept: the move takes the sum along (frontback/move.ts Carried).
 */
import { LANDING } from '../data/theMove.ts'
import type { Worth } from '../data/scenery.ts'
import { readCoasters } from '../frontback/coasterRead.ts'
import { reading } from '../frontback/hand.ts'
import { readLines } from '../frontback/line.ts'
import { isDressed } from '../frontback/packing.ts'
import type { FbPark } from '../frontback/park.ts'
import type { PenReading } from '../frontback/rules.ts'
import { eveningsPast, ridesOpen } from './evening.ts'
import type { Run } from './state.ts'

/** What they stopped for: a ride, something by the walk to an animal, its pen's look, or the animal itself. */
export type Liked = { readonly what: 'ride' | 'look' | 'animal'; readonly name: string } | { readonly what: 'walk'; readonly name: string; readonly piece: Worth }
/** What they missed: a view of the works, a walk with nothing by it or with one or two things alone, a pen as it came, or a ride; and where none of these, a day as full as they have seen elsewhere. */
export type Missed = { readonly what: 'works' | 'bare' | 'plain'; readonly name: string } | { readonly what: 'few'; readonly name: string; readonly piece: Worth } | { readonly what: 'ride' | 'full' }
export interface Council {
  /** $M they send. */
  readonly m: number
  readonly best: number
  /** Who came the month the town was told goodbye, so far if it is this one; null while it has not been, or is still to come. */
  readonly goodbye: number | null
  readonly liked: Liked | null
  readonly missed: Missed | null
}

/** Who came the month the town was told goodbye: a month is a day of the clock. */
function goodbyeOf(run: Run): number | null {
  if (run.goodbye === null || !run.move) return null
  // Who leaves before the new site is named has the months till then jumped over, and nobody came in them: they had been counted as the zoo's own, and another month than the farewell's was paid for ("You start with $340.2M" on the button, $339.3M on the card, 2027-01-02).
  const ago = run.move.month - (run.move.moved?.waited ?? 0) - run.goodbye
  return ago < 0 ? null : ago === 0 ? run.today.guests : run.past.at(-ago)?.guests ?? 0
}

const share = (n: number, from: number, to: number): number => Math.max(0, Math.min(1, (n - from) / (to - from)))
/** What a rail is worth to them, a point each: a clean view, things to stop for on the way to it, a look of its pen's own. */
const pointsOf = (p: PenReading): number => Number(p.stars === 3) + Math.min(1, p.walk.worth.length / LANDING.looks.stops) + Number(isDressed(p.pen))

/** The best number a ride has: its View or its Thrill. */
const rideWorth = (park: FbPark, id: number): number => { const r = readLines(park).get(id) ?? readCoasters(park).get(id); return r ? Math.max(r.view, r.thrill) : 0 }
/** A ride they would stop for has this of View or of Thrill at least. */
const RIDE_LIKED = 4

function likedOf(park: FbPark, pens: readonly PenReading[]): Liked | null {
  const ride = ridesOpen(park).map((r) => ({ ...r, worth: rideWorth(park, r.id) })).sort((a, b) => b.worth - a.worth)[0]
  if (ride && ride.worth >= RIDE_LIKED) return { what: 'ride', name: ride.name }
  const top = [...pens].sort((a, b) => pointsOf(b) - pointsOf(a) || b.walk.worth.length - a.walk.worth.length || b.guests - a.guests)[0]
  if (!top || top.stars === 0) return null
  const { name } = top.pen, piece = top.walk.worth.at(-1)
  return piece ? { what: 'walk', name, piece } : { what: isDressed(top.pen) ? 'look' : 'animal', name }
}
function missedOf(park: FbPark, pens: readonly PenReading[]): Missed | null {
  const most = [...pens].sort((a, b) => b.guests - a.guests), of = (what: 'works' | 'bare' | 'plain', p: PenReading | undefined): Missed | null => (p ? { what, name: p.pen.name } : null)
  const few = most.find((p) => p.walk.worth.length < LANDING.looks.stops)
  return of('works', most.find((p) => p.lack === 'eye')) ?? of('bare', most.find((p) => p.walk.worth.length === 0)) ?? (ridesOpen(park).length ? null : { what: 'ride' }) ?? of('plain', most.find((p) => !isDressed(p.pen))) ?? (few ? { what: 'few', name: few.pen.name, piece: few.walk.worth[0]! } : null)
}

export function councilOf(run: Run): Council {
  const { park } = run, { looks } = LANDING, pens = reading(park).pens, best = Math.max(run.park.best?.guests ?? 0, run.today.guests), goodbye = goodbyeOf(run)
  const points = pens.reduce((n, p) => n + pointsOf(p), 0) + looks.ride * ridesOpen(park).length + looks.evening * eveningsPast(run).length
  const m = LANDING.leastM + LANDING.best.m * share(best, LANDING.best.from, LANDING.best.to) + LANDING.goodbye.m * share(goodbye ?? 0, 0, LANDING.goodbye.to) + looks.m * share(points, 0, looks.to)
  return { m: Math.round(m * 10) / 10, best, goodbye, liked: likedOf(park, pens), missed: (points >= looks.to ? null : missedOf(park, pens)) ?? (best < LANDING.best.to ? { what: 'full' } : null) }
}
