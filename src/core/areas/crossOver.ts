/**
 * Guests who walk over (R449; notes/design/13, "From zone to zone"): where his path crosses from one zone into the next, some of those who come for the next sleep in this one or get down at
 * its halt. They set out from its door, go through the arch, see what they came for beyond it, and come back the way they went. Each zone has its own walkers (walks.ts), so such a party is
 * three in turn: on its way to the arch, about beyond it, and on its way home; it is counted and pays once, where it goes. Which are under way is no part of a save: whoever is, as a
 * game is put away, goes home from where he stands.
 */
import { areaSpec, type HeartId } from '../data/areas.ts'
import { rideById } from '../frontback/rides.ts'
import { ridesOver, roomFor } from '../running/ride.ts'
import { goesOver } from '../running/cameOver.ts'
import { enters } from '../running/guests.ts'
import { stepsTo } from '../running/sights.ts'
import { pay, type Party, type Run } from '../running/state.ts'
import { crossingsOn } from './crossings.ts'
import type { AreaReading, IsleReading } from './reading.ts'
import type { Area, Isle } from './state.ts'

/** Of those who come for a zone so many walk over from one beside it at the least, where a path leads through; more where they sleep there; and at the most. [guess] */
const OVER = { least: 0.4, most: 0.85 } as const

interface Way { readonly from: HeartId; /** The door they leave there, and the walk's last cell before the line and first beyond it: at an arch, or at the stairs of a gondola's two stations. */ readonly door: number; readonly out: number; readonly into: number; readonly steps: number; readonly rooms: number; /** The gondola they go over by, and its posts there. */ readonly line?: { readonly id: number; readonly out: number; readonly into: number } }
const known = new WeakMap<IsleReading, ReadonlyMap<HeartId, readonly Way[]>>()
/** For each zone the ways one can go over to it: on foot where the walks meet, and by a gondola that has a station in both. */
export function waysOver(isle: Pick<Isle, 'areas' | 'far'>, read: IsleReading): ReadonlyMap<HeartId, readonly Way[]> {
  let out = known.get(read)
  if (out) return out
  const at = new Map(read.areas.map((a) => [a.area.id, a])), all = new Map<HeartId, Way[]>()
  const add = (from: { readonly id: HeartId; readonly cell: number }, to: typeof from, line?: Way['line']): void => {
    const a = at.get(from.id)!, door = a.homes[from.cell]!
    if (door < 0) return
    all.set(to.id, [...(all.get(to.id) ?? []), { from: from.id, door, out: from.cell, into: to.cell, steps: stepsTo(a.area.site, door)[from.cell]!, rooms: a.resorts.reduce((n, r) => n + r.rooms, 0), ...(line ? { line } : {}) }])
  }
  for (const c of crossingsOn(isle)) { add(c.a, c.b); add(c.b, c.a) }
  for (const l of isle.far ?? []) {
    const stops = l.open ? l.posts.flatMap((p, post) => (p.post.what === 'station' ? [{ id: p.zone, cell: p.post.door, post }] : [])) : []
    for (const from of stops) for (const to of stops) if (from.id !== to.id) add(from, to, { id: l.id, out: from.post, into: to.post })
  }
  known.set(read, (out = all))
  return out
}
/** The share of those who come for a zone who walk over to it. */
export function shareOver(a: AreaReading, ways: readonly Way[]): number {
  if (ways.length === 0 || a.wanted <= 0) return 0
  const own = a.resorts.reduce((n, r) => n + r.rooms, 0), rooms = [...new Map(ways.map((w) => [w.from, w.rooms])).values()].reduce((n, r) => n + r, 0)
  return Math.max(OVER.least, Math.min(OVER.most, Math.min(rooms, Math.max(0, a.wanted - own)) / a.wanted))
}

interface Trip { readonly to: HeartId; readonly way: Way; readonly came: number; readonly wants: number; readonly legs: number; readonly spentM: number; there: boolean; /** In the line for a cabin, or in one. */ rides: boolean; party: Party }
type Walks = ReadonlyMap<HeartId, { readonly run: Run; readonly of: Area }>
const under = new WeakMap<Walks, Trip[]>()

/** One counted already where it goes, or going home: the zone it walks through does not count it a second time. */
function entersUncounted(run: Run, p: Parameters<typeof enters>[1]): Party {
  const party = enters(run, p)
  run.today.guests -= p.size
  return party
}

/** A party due for zone `to` that walks over to it sets out where it slept; false: it comes by the road like the rest. */
export function setsOver(walks: Walks, to: HeartId, ways: readonly Way[], p: { readonly size: number; readonly came: number; readonly front: number; readonly wants: number; readonly legs: number }, roll: number, share: number, roomM: number): boolean {
  if (roll >= share) return false
  const run = walks.get(to)!.run, on = (w: Way): number => { const d = stepsTo(run.park, w.into)[p.front]!; return d < 0 ? Infinity : d + w.steps }
  // Not by a gondola so many wait for already.
  const open = ways.filter((w) => { if (!w.line) return true; const there = walks.get(w.from)!.run, line = rideById(there.park, w.line.id); return line !== undefined && roomFor(there, line, w.line.out) })
  const way = open.reduce<Way | null>((a, w) => (on(w) < (a === null ? Infinity : on(a)) ? w : a), null)
  if (way === null || (on(way) - way.steps) * 2 > p.legs) return false
  const there = walks.get(way.from)!.run, spentM = p.size * roomM
  const party = entersUncounted(there, { id: there.nextParty++, size: p.size, home: way.out, came: -1, wants: 0, legs: 2 * way.steps + p.legs })
  party.at = party.to = way.door
  run.today.guests += p.size
  pay(there, spentM, way.door, 'rooms')
  under.set(walks, [...(under.get(walks) ?? []), { to, way, came: p.came, wants: p.wants, legs: p.legs, spentM, there: false, rides: false, party }])
  return true
}

/** Somebody who gets no further walks home from there, to a door of the zone he is in: he is no longer under way. */
function walksHome(run: Run, was: Party, at: number, door: number): false {
  if (run.parties.includes(was)) run.parties.splice(run.parties.indexOf(was), 1)
  if (door < 0) return false
  const p = entersUncounted(run, { id: run.nextParty++, size: was.size, home: door, came: -1, wants: 0, legs: was.legs })
  p.at = p.to = at
  p.seen.push(...was.seen)
  ;({ spentM: p.spentM, thought: p.thought, thoughtAt: p.thoughtAt } = was)
  goesOver(was, p, 0, 0)
  return false
}
/**
 * One end of a trip is closed for a storm, `ahead` the one he is on his way to: nobody goes there by the arch to see anything, and at its station nobody gets on or off (the coordinator, 2026-12-29). Whoever comes to
 * the stairs or stands in the line goes home from there on foot, to his own door or by the road; a cabin on its way there takes him back. True: still under way; false: no longer; null: as on any other day.
 */
function whileClosed(t: Trip, run: Run, ahead: boolean): boolean | null {
  const { line } = t.way, about = run.parties.includes(t.party), [stop, cell, door] = t.there ? [line?.into, t.way.into, run.offers?.homes[t.way.into] ?? -1] : [line?.out, t.way.out, t.way.door]
  // On foot he goes home as always, also into it; and out of it.
  if (stop === undefined && (t.there || !ahead)) return null
  if (about && t.party.doing === 'ride') { if (ahead && t.party.ride!.to !== stop) t.party.ride = { ...t.party.ride!, to: stop! }; return true }
  if (about && !(t.rides && t.party.doing === 'wait')) return true
  // Down on the other side as it was closed.
  if (!about && t.party.ride?.done) return null
  return t.party.thought === 'scared' ? false : walksHome(run, t.party, cell, door)
}

/** After the walkers' tick: whoever has come to an arch is on the other side of it. `closed`: zones into which nobody goes just now. */
export function crossOver(walks: Walks, closed: (id: HeartId) => boolean = () => false): void {
  const trips = under.get(walks)
  if (!trips?.length) return
  const left = trips.filter((t) => {
    const [here, beyond] = t.there ? [t.to, t.way.from] : [t.way.from, t.to], run = walks.get(here)?.run, next = walks.get(beyond)?.run
    if (!run || !next) return false
    const still = closed(here) || closed(beyond) ? whileClosed(t, run, closed(beyond)) : null
    if (still !== null) return still
    if (run.parties.includes(t.party)) return true
    // Whom an alarm has sent home on the way is not on the other side of the arch.
    if ((!t.there && t.party.thought === 'scared') || t.party.at !== t.party.home) return false
    // At the stairs of a gondola: up them, and over once it has set them down on the other side.
    if (t.way.line && !t.rides) {
      const line = rideById(run.park, t.way.line.id), { out, into } = t.way.line
      if (!line?.open) return false
      ridesOver(run, t.party, line, t.there ? into : out, t.there ? out : into)
      return (t.rides = true)
    }
    if (t.rides && !t.party.ride?.done) return false
    t.rides = false
    const was = t.party, a = areaSpec(here), b = areaSpec(beyond), sight = t.there ? null : next.offers?.sights.find((s) => s.pen === t.came)
    if (!t.there && !sight) return false
    t.party = entersUncounted(next, t.there ? { id: next.nextParty++, size: was.size, home: t.way.door, came: -1, wants: 0, legs: 2 * t.way.steps } : { id: next.nextParty++, size: was.size, home: t.way.into, came: t.came, wants: t.wants, legs: t.legs })
    // What they have seen and what they say of it goes home with them.
    if (t.there) { t.party.at = t.party.to = t.way.out; t.party.seen.push(...was.seen); t.party.thought = was.thought; t.party.thoughtAt = was.thoughtAt }
    t.party.spentM = t.there ? was.spentM : t.spentM
    goesOver(was, t.party, a.x - b.x, a.z - b.z)
    if (t.there) return false
    t.there = true
    return true
  })
  if (left.length !== trips.length) under.set(walks, left)
}

/** Where a party is on its way over to, before it has crossed. */
export const boundFor = (walks: Walks, p: Party): HeartId | null => under.get(walks)?.find((t) => t.party === p && !t.there)?.to ?? null
