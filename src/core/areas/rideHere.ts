/**
 * What a ride is to the place it stands in on the island, besides those who come to ride it (R358): the rooms that look out on it, those
 * who come the long way for it, and what holds back the rest. Read from the island before and after the click, as the hand reads
 * everything there, so that nothing is said of a ride that the island does not count.
 */
import type { HeartId } from '../data/areas.ts'
import { readingOf } from '../frontback/rides.ts'
import type { Tried } from './acts.ts'
import type { AreaReading, IsleReading } from './reading.ts'

type Ok = Extract<Tried, { ok: true }>
/** Why hardly anybody would come for it there: the first of these that is so. */
export type Shy = 'path' | 'walk' | 'safety' | 'taste' | 'dull'
export interface RideGives {
  /** Guests more who want to come, everything counted. */
  readonly guests: number
  /** Rooms that look out on it, and what they take more for it a night when they are let, $M. */
  readonly rooms: number
  readonly roomsM: number
  /** Those of them whom the road would have kept away. */
  readonly far: number
  /** They want to come and find no bed, or no seat. */
  readonly held: 'beds' | 'seats' | null
  readonly shy: Shy | null
}

/** Rooms before whose windows the ride goes by, and what that makes of their price. */
function windows(a: AreaReading, name: string, was?: AreaReading): { rooms: number; roomsM: number } {
  let rooms = 0, roomsM = 0
  for (const r of a.resorts) {
    if (!r.views.includes(`ride:${name}`)) continue
    const before = was?.resorts.find((q) => q.resort.id === r.resort.id)
    if (before && before.roomM >= r.roomM - 1e-9) continue
    rooms += r.rooms
    roomsM += r.rooms * (r.roomM - (before?.roomM ?? r.roomM))
  }
  return { rooms, roomsM }
}
/** Of those who come to a place, the ones it owes to what it is known for. */
const farOf = (a: AreaReading): number => { const share = a.knownFor?.share ?? 0, road = (a.road - share) / (1 - share); return a.road > 0 ? a.wanted * (1 - road / a.road) : 0 }

export function rideGives(t: Ok, area: HeartId, id: number): RideGives {
  const is = t.after.areas.find((a) => a.area.id === area)!, was = t.before.areas.find((a) => a.area.id === area)!, row = is.lines.find((l) => l.id === id), read = readingOf(is.area.site, id)
  const name = [...(is.area.site.lines ?? []), ...(is.area.site.coasters ?? [])].find((r) => r.id === id)?.name ?? '', guests = Math.round(t.wanted)
  return {
    guests, ...windows(is, name, was), far: Math.round(farOf(is) - farOf(was)),
    held: guests >= 1 && t.guests < t.wanted * 0.4 && t.after.heldBy !== 'wanted' ? t.after.heldBy : null,
    shy: guests >= 2 ? null : !row || row.front < 0 ? 'path' : row.walk < 0.5 ? 'walk' : is.comfort < 0.6 ? 'safety' : read && read.taste < 0.5 ? 'taste' : 'dull',
  }
}
/** The same of a line from zone to zone: to every zone it has a station in, and past whose windows it goes, together. */
export function farGives(t: Ok, id: number): RideGives {
  const each = t.after.areas.filter((a) => a.area.site.farLines?.some((l) => l.id === id)), was = (a: AreaReading): AreaReading | undefined => t.before.areas.find((b) => b.area.id === a.area.id), rows = each.flatMap((a) => a.lines.filter((l) => l.id === id))
  const seen = each.map((a) => windows(a, a.area.site.farLines!.find((l) => l.id === id)!.name, was(a))), read = each.map((a) => a.farReads?.get(id)).find((r) => r !== undefined), guests = Math.round(t.wanted)
  return {
    guests, rooms: seen.reduce((n, w) => n + w.rooms, 0), roomsM: seen.reduce((n, w) => n + w.roomsM, 0), far: Math.round(each.reduce((n, a) => { const b = was(a); return n + farOf(a) - (b ? farOf(b) : 0) }, 0)),
    held: guests >= 1 && t.guests < t.wanted * 0.4 && t.after.heldBy !== 'wanted' ? t.after.heldBy : null,
    shy: guests >= 2 ? null : !rows.some((r) => r.front >= 0) ? 'path' : rows.every((r) => r.walk < 0.5) ? 'walk' : read && read.taste < 0.5 ? 'taste' : 'dull',
  }
}
export function farStands(isle: IsleReading, id: number): { readonly guests: number; readonly rooms: number } {
  const each = isle.areas.filter((a) => a.area.site.farLines?.some((l) => l.id === id))
  return { guests: Math.round(each.reduce((n, a) => n + (a.lines.find((l) => l.id === id)?.guests ?? 0) * a.comfort * a.road, 0)), rooms: each.reduce((n, a) => n + windows(a, a.area.site.farLines!.find((l) => l.id === id)!.name).rooms, 0) }
}
/** The same of one that stands: who comes to ride it, the rooms that look out on it, and whether the place is known for it. */
export function rideStands(isle: IsleReading, area: HeartId, id: number, name: string): { readonly guests: number; readonly rooms: number; readonly known: number } {
  const a = isle.areas.find((x) => x.area.id === area)!, row = a.lines.find((l) => l.id === id)
  return { guests: Math.round((row?.guests ?? 0) * a.comfort * a.road), rooms: windows(a, name).rooms, known: a.knownFor?.id === id ? Math.round(farOf(a)) : 0 }
}
