/**
 * The rides on the running clock (R288, R324): who waits at a station, who gets on which cabin or train, who gets off where and
 * what they paid. What carries them goes by the clock alone (frontback/rides.ts); a party remembers only its own ride.
 */
import { COASTER_TASTE } from '../data/coaster.ts'
import { LINE_CABINS, LINE_CARRIES, RIDE_TASTE } from '../data/gondola.ts'
import type { FbPark } from '../frontback/park.ts'
import { boardedHere, readingOf, rideById, type Ride } from '../frontback/rides.ts'
import type { RideReading } from '../frontback/rideSight.ts'
import { createRng } from '../rng.ts'
import { linksOf } from './sights.ts'
import { pay, penDay, type Party, type Run } from './state.ts'

/** What a party likes: families go gently, the bold do not, some do not mind. Its own for the day. */
export type Taste = 'family' | 'bold' | 'any'
export function tasteFor(run: Pick<Run, 'seed'>, p: Pick<Party, 'id' | 'size'>): Taste {
  const r = createRng(run.seed).fork(`party:${p.id}:taste`).next()
  return p.size >= 3 ? (r < 0.8 ? 'family' : 'any') : r < 0.67 ? 'bold' : 'any'
}
/** Why a party would not ride at that Thrill, or null. A coaster is meant to be wild: it takes more of it to put anybody off, and over `few` nearly everybody is. */
export function putOff(run: Pick<Run, 'seed'>, p: Pick<Party, 'id' | 'size'>, thrill: number, coaster = false): 'tame' | 'wild' | null {
  const t = tasteFor(run, p)
  if (coaster) return thrill > COASTER_TASTE.few + 0.4 && (t !== 'bold' || p.id % 2 === 0) ? 'wild' : t === 'family' && thrill > COASTER_TASTE.families + 0.5 ? 'wild' : t === 'bold' && thrill < COASTER_TASTE.bold - 0.5 ? 'tame' : null
  return t === 'family' && thrill > RIDE_TASTE.families + 0.5 ? 'wild' : t === 'bold' && thrill < RIDE_TASTE.bold - 0.5 ? 'tame' : null
}

/** How many rode a ride this month up to now, and last month; null for last month where it did not run the whole of it. */
export function rodeIn(run: Pick<Run, 'park' | 'past' | 'today'>, id: number): { readonly today: number; readonly yesterday: number | null } {
  const was = run.past.at(-1)?.pens.get(id), c = run.park.coasters?.find((x) => x.id === id)
  return { today: run.today.pens.get(id)?.looked ?? 0, yesterday: was && !(c?.open !== undefined && run.park.day - c.open <= 1) ? was.looked : null }
}

/** Puts a party in the line for a cabin at the station whose door it stands at, to ride for the ride. */
export function joinTour(run: Run, p: Party, line: Ride): 'waits' | 'full' | 'shut' {
  const stations = line.stops, here = stations.findIndex((s) => s.door === p.at)
  if (here < 0) return 'shut'
  if (crowded(run, line, stations[here]!.post, line.lineFor.tour)) return 'full'
  // To the end it is farther from; round and back where the line is a ring, or ends in another zone.
  const end = line.ring ? here : here >= stations.length / 2 ? 0 : stations.length - 1, to = stations[end]!.door < 0 ? here : end
  wait(run, p, line, stations[here]!.post, stations[to]!.post, true)
  return 'waits'
}
/** What a ride shows: of one from zone to zone what the island has read of it. */
export const rideRead = (run: Pick<Run, 'park' | 'offers'>, id: number): RideReading | undefined => run.offers?.far?.get(id) ?? readingOf(run.park, id)
/** So many times a wait's patience one has who rides to another zone: the road is behind him. */
const TO_ZONE = 4
/** Whether there is room in the line for the cabin at a station of a line from zone to zone; and a party that stands at its door put there, to ride to its stop `to`. It is out of this zone as it gets off (areas/crossOver.ts). */
export const roomFor = (run: Run, line: Ride, from: number): boolean => !crowded(run, line, from, line.lineFor.hop)
export function ridesOver(run: Run, p: Party, line: Ride, from: number, to: number): void {
  wait(run, p, line, from, to, false)
  p.until = run.tick + TO_ZONE * line.patience
  run.parties.push(p)
}
/** So many cabins' worth of people wait at a station already. */
const crowded = (run: Run, line: Ride, from: number, cabins: number): boolean =>
  run.parties.reduce((n, q) => n + (q.doing === 'wait' && q.ride?.line === line.id && q.ride.from === from ? q.size : 0), 0) >= line.seats * cabins
function wait(run: Run, p: Party, { id: line, patience }: Ride, from: number, to: number, tour: boolean): void {
  const taken = new Set(run.parties.filter((q) => q.doing === 'wait' && q.ride?.line === line && q.ride.from === from).map((q) => q.slot))
  let slot = 0
  while (taken.has(slot)) slot++
  p.doing = 'wait'
  p.to = p.at
  p.step = 0
  p.slot = slot
  p.until = run.tick + patience
  p.ride = { line, from, to, cabin: -1, tour, on: -1 }
}

/** On the way somewhere, and the next of it is by cable: into the line for the cabin that goes there, or on foot where too many wait; null where no cable goes on from here. */
export function joinHop(run: Run, p: Party, field: Int16Array): 'waits' | 'walks' | null {
  for (const k of linksOf(run.park)) {
    const here = k.stations.findIndex((s) => s.door === p.at)
    if (here < 0) continue
    const to = k.stations.find((s, i) => i !== here && field[s.door]! >= 0 && field[s.door]! === field[p.at]! - LINE_CARRIES.steps)
    if (!to) continue
    const ride = rideById(run.park, k.line)!
    if (crowded(run, ride, k.stations[here]!.post, ride.lineFor.hop)) return 'walks'
    wait(run, p, ride, k.stations[here]!.post, to.post, false)
    return 'waits'
  }
  return null
}

/** Every cabin that stands at a station now lets out who has arrived and takes in who waits, as many as it seats. */
export function rideTick(run: Run): void {
  const { park } = run
  const rides = boardedHere(park)
  for (const line of rides) {
    if (!line.open) continue
    const riders = run.parties.filter((p) => p.ride?.line === line.id)
    if (!riders.length) continue
    const { seats } = line
    for (let k = 0; k < line.cars; k++) {
      const c = line.at(park, k, run.tick)
      if (c.stand === null || c.into < 4) continue
      for (const p of riders) {
        const r = p.ride
        if (r && p.doing === 'ride' && r.cabin === k && r.to === c.stand && run.tick - r.on > line.standTicks) getOff(run, p, line)
      }
      if (c.boards === false) continue
      let room = seats - riders.reduce((n, p) => n + (p.doing === 'ride' && p.ride?.cabin === k ? p.size : 0), 0)
      const waiting = riders.filter((p) => p.doing === 'wait' && p.ride!.from === c.stand && (line.ring || c.turns || p.ride!.to === p.ride!.from || Math.sign(p.ride!.to - p.ride!.from) === c.way)).sort((a, b) => a.slot - b.slot)
      for (const p of waiting) {
        // A party goes together; one larger than the cabin takes an empty one.
        if (p.size > room && room < seats) break
        p.doing = 'ride'
        p.ride = { ...p.ride!, cabin: k, on: run.tick }
        room -= p.size
        const m = p.size * (rideRead(run, line.id)?.fareM ?? 0) * (run.offers?.fares ?? 1)
        if (m > 0) { p.spentM += m; penDay(run.today, line.id).earnedM += m; pay(run, m, doorAt(line, p.ride.from), 'rides') }
        if (room <= 0) break
      }
    }
  }
}
const doorAt = (line: Ride, post: number): number => line.stops.find((s) => s.post === post)?.door ?? -1

function getOff(run: Run, p: Party, line: Ride): void {
  const { to, tour } = p.ride!
  const day = penDay(run.today, line.id)
  day.looked += p.size
  if (doorAt(line, to) < 0) {
    // In the next zone, where he is somebody of that one's.
    p.ride = { ...p.ride!, cabin: -1, done: true }
    run.parties.splice(run.parties.indexOf(p), 1)
    return
  }
  if (!tour) {
    const for_ = p.pen < 0 ? -1 : p.pen, carried = (run.today.carried ??= new Map())
    const of = carried.get(line.id) ?? new Map<number, number>()
    carried.set(line.id, of.set(for_, (of.get(for_) ?? 0) + p.size))
    p.legs -= LINE_CARRIES.steps
  }
  p.at = p.to = doorAt(line, to)
  p.doing = 'walk'
  p.step = 0
  p.ride = tour ? { ...p.ride!, cabin: -1, to, done: true } : undefined
}

/** A ride taken away, shut or set elsewhere under those who wait for it or ride it: they are on the ground, at the nearest door. */
export function ridesChanged(run: Run, before: FbPark): void {
  for (const p of run.parties) {
    const r = p.ride
    if (!r) continue
    const was = rideById(before, r.line), now = rideById(run.park, r.line)
    if (was === now) continue
    const same = now?.open && was && was.same === now.same
    if (same) continue
    if (p.doing === 'ride' || p.doing === 'wait') {
      p.doing = 'walk'
      p.to = p.at
      p.step = 0
    }
    p.ride = undefined
  }
}
