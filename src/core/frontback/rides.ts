/**
 * What carries guests, whatever it is: a gondola's line or a coaster, as those who wait, ride and get off know it. The guests'
 * day (src/core/running) and the ground ask here, so that a rule about riding is written once.
 */
import { COASTER_DRAW, COASTER_RUN } from '../data/coaster.ts'
import { LINE_CABINS, LINE_CARRIES, LINE_DRAW } from '../data/gondola.ts'
import { cabinAt, roundFor } from './cabins.ts'
import { roundOf, runFor, trainAt } from './coaster.ts'
import { coasterById, readCoasters } from './coasterRead.ts'
import { stationPost } from './coasterAct.ts'
import { goesOut, readLines } from './line.ts'
import { KIND, linesHere, type FbCoaster, type FbLine, type FbPark, type LinePost } from './park.ts'
import type { RideReading } from './rideSight.ts'

export interface Stop { readonly post: number; readonly door: number }
export interface Ride {
  readonly id: number
  readonly name: string
  readonly kind: 'line' | 'coaster'
  readonly open: boolean
  /** It comes round to where it began; else there and back. */
  readonly ring: boolean
  /** People one of its cabins or trains takes, and how many of them it has. */
  readonly seats: number
  readonly cars: number
  /** Ticks a cabin or train stands at a stop, ticks a party waits for one, and how many of them may be filled by those before it for it to join: somebody who comes to ride, and somebody on his way. */
  readonly standTicks: number
  readonly patience: number
  readonly lineFor: { readonly tour: number; readonly hop: number }
  readonly stops: readonly Stop[]
  /** $M a month to run. */
  readonly upkeepM: number
  /** Cabin or train `k` when the rides have run `clock` ticks: the stop it stands at or null, for how long, whether it takes people on there, and which way it goes on. */
  at(park: FbPark, k: number, clock: number): { readonly stand: number | null; readonly into: number; readonly boards?: boolean; readonly way: 1 | -1; readonly turns: boolean }
  /** What must not change under those who are on it. */
  readonly same: string
}

/** $M a month to run: a line with its cabins, a coaster with its trains. */
/** `out`: it goes from one zone to another. */
export const lineUpkeepM = (cabins: number, out = false): number => LINE_DRAW.upkeepM + (out ? LINE_DRAW.farCabinUpkeepM : LINE_DRAW.cabinUpkeepM) * cabins
export const coasterUpkeepM = (trains: number): number => COASTER_DRAW.upkeepM + COASTER_DRAW.trainUpkeepM * trains

const lines = new WeakMap<FbLine, Ride>(), coasters = new WeakMap<FbCoaster, Ride>()
function ofLine(l: FbLine): Ride {
  let r = lines.get(l)
  if (!r) lines.set(l, (r = {
    id: l.id, name: l.name, kind: 'line', open: l.open === true, ring: l.ring, seats: LINE_CABINS.seats[l.cabin], cars: l.cabins, standTicks: LINE_CABINS.standTicks, patience: LINE_CARRIES.patience, lineFor: LINE_CARRIES.lineFor, stops: l.posts.flatMap((p, post) => (p.what === 'station' ? [{ post, door: p.door }] : [])),
    upkeepM: lineUpkeepM(l.cabins, goesOut(l.posts)), at: (park, k, clock) => cabinAt(roundFor(park, l), l, k, clock), same: `${JSON.stringify(l.posts)}:${l.cabins}`,
  }))
  return r
}
function ofCoaster(c: FbCoaster): Ride {
  let r = coasters.get(c)
  if (!r) coasters.set(c, (r = {
    id: c.id, name: c.name, kind: 'coaster', open: c.open !== undefined, ring: true, seats: COASTER_RUN.people, cars: c.trains, standTicks: COASTER_RUN.standTicks, patience: Math.round((roundOf(runFor(c)!) / c.trains) * COASTER_RUN.patience), lineFor: COASTER_RUN.lineFor, stops: [{ post: 0, door: c.station.door }],
    upkeepM: coasterUpkeepM(c.trains),
    at(_, k, clock) { const t = trainAt(runFor(c)!, c.trains, k, clock); return { stand: t.stands ? 0 : null, into: t.into, boards: t.boards, way: 1, turns: false } },
    same: `${JSON.stringify(c.track)}:${c.trains}`,
  }))
  return r
}
const NONE: readonly Ride[] = []
/** Every ride of a park: its lines, then its coasters, each in the order they were built. */
export const ridesOf = (park: Pick<FbPark, 'lines' | 'coasters'>): readonly Ride[] => (park.lines?.length || park.coasters?.length ? [...(park.lines ?? []).map(ofLine), ...(park.coasters ?? []).map(ofCoaster)] : NONE)
/** A ride by its number, a line from zone to zone that comes by here among them: a stop of that on other ground has the door -1. */
export function rideById(park: Pick<FbPark, 'lines' | 'farLines' | 'coasters'>, id: number): Ride | undefined {
  const l = linesHere(park).find((x) => x.id === id)
  if (l) return ofLine(l)
  const c = coasterById(park, id)
  return c && ofCoaster(c)
}
/** Everything people get on here: its own rides, and the lines from zone to zone that have a station here. */
export const boardedHere = (park: Pick<FbPark, 'lines' | 'farLines' | 'coasters'>): readonly Ride[] => { const far = (park.farLines ?? []).map(ofLine).filter((r) => r.stops.some((s) => s.door >= 0)); return far.length ? [...ridesOf(park), ...far] : ridesOf(park) }
export const readingOf = (park: FbPark, id: number): RideReading | undefined => readLines(park).get(id) ?? readCoasters(park).get(id)

/** The stations of every ride, for whoever asks only for the ground: two squares by two with a door on a path. */
export const stationsIn = (park: Pick<FbPark, 'lines' | 'farLines' | 'coasters'>): readonly Extract<LinePost, { what: 'station' }>[] => [
  ...linesHere(park).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' && !p.at ? [p] : []))), ...(park.coasters ?? []).map((c) => stationPost(c.station)),
]
/** A cell's owner is a ride. */
export const isRide = (park: Pick<FbPark, 'lines' | 'farLines' | 'coasters'>, id: number): boolean => rideById(park, id) !== undefined

/** The park as if no ride stood in it, its paths as they are: what the night is cut from until it has a use for one (11 sections 2b and 6). */
export function withoutRides(park: FbPark): FbPark {
  if (!park.lines?.length && !park.farLines?.length && !park.coasters?.length) return park
  const { lines = [], farLines = [], lineBack: _, coasters = [], coasterBack: __, chalk: ___, sold: ____, ...rest } = park, ids = new Set([...lines, ...farLines, ...coasters].map((r) => r.id)), kind = park.kind.slice(), owner = park.owner.slice()
  for (let c = 0; c < kind.length; c++) if (ids.has(owner[c]!)) { kind[c] = KIND.free; owner[c] = -1 }
  return { ...rest, kind, owner }
}
