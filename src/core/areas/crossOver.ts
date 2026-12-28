/**
 * Guests who walk over (R449; docs/design/13, "From zone to zone"): where his path crosses from one zone into the next, some of those who come for the next sleep in this one or get down at
 * its halt. They set out from its door, go through the arch, see what they came for beyond it, and come back the way they went. Each zone has its own walkers (walks.ts), so such a party is
 * three in turn: on its way to the arch, about beyond it, and on its way home; it is counted and pays once, where it goes. Which are under way is no part of a save: whoever is, as a
 * game is put away, goes home from where he stands.
 */
import { areaSpec, type HeartId } from '../data/areas.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { CLOSES, OPEN_TICKS, ofDay } from '../running/clock.ts'
import { goesOver } from '../running/cameOver.ts'
import { enters } from '../running/guests.ts'
import { stepsTo } from '../running/sights.ts'
import { pay, type Party, type Run } from '../running/state.ts'
import { crossingsOn } from './crossings.ts'
import type { AreaReading, IsleReading } from './reading.ts'
import type { Area, Isle } from './state.ts'

/** Of those who come for a zone so many walk over from one beside it at the least, where a path leads through; more where they sleep there; and at the most. [guess] */
const OVER = { least: 0.4, most: 0.85 } as const

interface Way { readonly from: HeartId; /** The door they leave there, and the walk's last cell before the line and first beyond it. */ readonly door: number; readonly out: number; readonly into: number; readonly steps: number; readonly rooms: number }
const known = new WeakMap<IsleReading, ReadonlyMap<HeartId, readonly Way[]>>()
/** For each zone the ways one can walk over to it. */
export function waysOver(isle: Pick<Isle, 'areas'>, read: IsleReading): ReadonlyMap<HeartId, readonly Way[]> {
  let out = known.get(read)
  if (out) return out
  const at = new Map(read.areas.map((a) => [a.area.id, a])), all = new Map<HeartId, Way[]>()
  for (const c of crossingsOn(isle)) for (const [from, to] of [[c.a, c.b], [c.b, c.a]] as const) {
    const a = at.get(from.id)!, door = a.homes[from.cell]!
    if (door < 0) continue
    all.set(to.id, [...(all.get(to.id) ?? []), { from: from.id, door, out: from.cell, into: to.cell, steps: stepsTo(a.area.site, door)[from.cell]!, rooms: a.resorts.reduce((n, r) => n + r.rooms, 0) }])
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

interface Trip { readonly to: HeartId; readonly way: Way; readonly came: number; readonly wants: number; readonly legs: number; readonly spentM: number; there: boolean; party: Party }
type Walks = ReadonlyMap<HeartId, { readonly run: Run; readonly of: Area }>
const under = new WeakMap<Walks, Trip[]>()

/** One counted already where it goes, or going home: the zone it walks through does not count it a second time. */
function entersUncounted(run: Run, p: Parameters<typeof enters>[1]): Party {
  const party = enters(run, p), half = Math.floor((ofDay(run.tick) * 2) / RUN_CLOCK.hourTicks)
  run.today.guests -= p.size
  run.today.byHalf[half] = run.today.byHalf[half]! - p.size
  return party
}

/** A party due for zone `to` that walks over to it sets out where it slept; false: it comes by the road like the rest. */
export function setsOver(walks: Walks, to: HeartId, ways: readonly Way[], p: { readonly size: number; readonly came: number; readonly front: number; readonly wants: number; readonly legs: number }, roll: number, share: number, roomM: number): boolean {
  if (roll >= share) return false
  const run = walks.get(to)!.run, on = (w: Way): number => { const d = stepsTo(run.park, w.into)[p.front]!; return d < 0 ? Infinity : d + w.steps }
  const way = ways.reduce<Way | null>((a, w) => (on(w) < (a === null ? Infinity : on(a)) ? w : a), null)
  if (way === null || (on(way) - way.steps) * 2 > p.legs) return false
  const there = walks.get(way.from)!.run, spentM = p.size * roomM
  const party = entersUncounted(there, { id: there.nextParty++, size: p.size, home: way.out, came: -1, wants: 0, legs: 2 * way.steps + p.legs })
  party.at = party.to = way.door
  run.today.guests += p.size
  pay(there, spentM, way.door)
  under.set(walks, [...(under.get(walks) ?? []), { to, way, came: p.came, wants: p.wants, legs: p.legs, spentM, there: false, party }])
  return true
}

/** After the walkers' tick: whoever has come to an arch is on the other side of it. */
export function crossOver(walks: Walks): void {
  const trips = under.get(walks)
  if (!trips?.length) return
  const left = trips.filter((t) => {
    const [here, beyond] = t.there ? [t.to, t.way.from] : [t.way.from, t.to], run = walks.get(here)?.run, next = walks.get(beyond)?.run
    if (!run || !next) return false
    if (run.parties.includes(t.party)) return true
    const hour = ofDay(run.tick)
    // Whom the night or an alarm has sent home on the way is not on the other side of the arch.
    if (hour >= OPEN_TICKS || (!t.there && (hour >= CLOSES || t.party.thought === 'scared')) || t.party.at !== t.party.home) return false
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
