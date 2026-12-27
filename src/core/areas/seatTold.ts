/**
 * The front seat of his own rides (frontSeat.ts) has to be met. An old hand with a coaster on its island never opens a ride's card, and the button on it was all that spoke of it
 * (day-3b, D326). So one of those who came home with him says it, once: on a quiet morning after the night, with a ride of his running and the seat not taken yet. It waits for a morning
 * that brings nothing else, but for no more than so many. Never before that night, and never once he has sat there. Functions of the island alone; the words are view/seatTold.ts.
 */
import { OURS, type HeartId } from '../data/areas.ts'
import type { FbPark } from '../frontback/park.ts'
import { areaOf, type Isle } from './state.ts'

/** `since`: isle.day of the first morning it could be said on; `on`: the morning it is to be said; `said`: it has been. */
export interface SeatTold { readonly since: number; readonly on?: number; readonly said?: true }
/** Mornings it waits for a quiet one, the last of them whatever it brings. */
const WAITS = 4
export interface HisRide { readonly area: HeartId; readonly ride: number; readonly what: 'coaster' | 'gondola' }

/** The ride he is told of: a coaster before a gondola, and of those the last he laid. */
export function rideToTell(isle: Pick<Isle, 'areas'>): HisRide | null {
  const of = (what: HisRide['what'], open: (site: FbPark) => readonly { readonly id: number }[]): HisRide[] =>
    OURS.flatMap((area) => { const a = areaOf(isle, area); return a ? open(a.site).map(({ id }) => ({ area, ride: id, what })) : [] })
  return of('coaster', (s) => (s.coasters ?? []).filter((c) => c.open !== undefined)).at(-1) ?? of('gondola', (s) => (s.lines ?? []).filter((l) => l.open === true)).at(-1) ?? null
}
const mayTell = (isle: Isle): boolean => typeof isle.big?.came === 'number' && isle.day > isle.big.came && isle.sat === undefined && !isle.seat?.said && rideToTell(isle) !== null

/** That word is still to come. */
export const seatWaits = mayTell

/** Dawn. `quiet`: this morning brings nothing else. */
export function seatDawn(isle: Isle, quiet: boolean): Isle {
  if (!mayTell(isle)) return isle
  const since = isle.seat?.since ?? isle.day
  return { ...isle, seat: { since, ...(quiet || isle.day - since >= WAITS - 1 ? { on: isle.day } : {}) } }
}
/** Of which ride he is to be told now, and by whom: one of the men who came home with him, each island's its own, or null where none lives. Null while nobody is to say it. */
export function seatToTell(isle: Isle): (HisRide & { readonly by: string | null }) | null {
  const ride = isle.seat?.on === isle.day && mayTell(isle) ? rideToTell(isle) : null, men = isle.crew?.men ?? []
  return ride && { ...ride, by: men[(isle.seed + isle.day) % Math.max(1, men.length)]?.name ?? null }
}
/** It has been said; null where nobody was to say it. */
export const seatSaid = (isle: Isle): Isle | null => (seatToTell(isle) ? { ...isle, seat: { ...isle.seat!, said: true } } : null)
