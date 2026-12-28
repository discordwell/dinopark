/**
 * The town's last day (R382): the goodbye, in a month the player names, with on it what he pays for, all of it of his own things. His animals go
 * once round his own paths (walkWay.ts), each on a float or on its own feet, in the order he gives; rockets go up over the pens and rides he
 * points at; and one ride goes last. In months 4 to 6 a player had $80M to $120M "and nothing here I want to buy with it any more" (day-4,
 * 2026-12-26). With nothing on it, it is the goodbye the town always had, and costs nothing.
 *
 * Until half of its month is over it can be changed or called off, and what was paid comes back; so does what was paid for whoever is gone as the month
 * begins, and all of it where he leaves before they have set out. No animal tries its fence in that month (escapes.ts).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { EVENING_TIMES, LAST_DAY } from '../data/running.ts'
import { penById, type FbPark } from '../frontback/park.ts'
import { rideById } from '../frontback/rides.ts'
import { months, ofMonth } from './clock.ts'
import { ridesOpen, stillTime } from './evening.ts'
import { setPark, settled } from './rounds.ts'
import { cashOf, type LastDay, type Run } from './state.ts'
import { walkWay } from './walkWay.ts'

/** What he asks for: who goes round, the first first; over which pens and rides rockets go up; the ride that goes last, or none, and whose picture is on its front; and in how many months from this one. */
export interface LastDayAsked {
  readonly walk: readonly { readonly pen: number; readonly float: boolean }[]
  readonly sky: readonly number[]
  readonly ride: number | null
  readonly face: number | null
  readonly ahead: number
}
export const NOTHING_ON_IT = { walk: [], sky: [], ride: null, face: null } as const satisfies Omit<LastDayAsked, 'ahead'>

/** Those that count as large in a walk: a pen of four squares and more. */
const walksLarge = (species: SpeciesId): boolean => FB_SPECIES[species].side > 3
/** $M for one of them to go round. */
export const walkM = (species: SpeciesId, float: boolean): number => LAST_DAY.walkM[float ? 'float' : 'foot'][walksLarge(species) ? 'large' : 'usual']
/** $M for all that is asked for. */
export const lastDayM = (park: FbPark, { walk, sky, ride }: Omit<LastDayAsked, 'ahead' | 'face'>): number =>
  walk.reduce((m, w) => { const p = penById(park, w.pen); return p ? m + walkM(p.species, w.float) : m }, 0) + sky.length * LAST_DAY.skyM + (ride === null ? 0 : LAST_DAY.rideM)
/** There is more on it than the goodbye that costs nothing. */
export const isBig = (d: { readonly walk: readonly unknown[]; readonly sky: readonly unknown[]; readonly ride: number | null }): boolean => d.walk.length > 0 || d.sky.length > 0 || d.ride !== null

/** The one named and not over yet, this month's among them. */
export const lastDayAhead = (run: Pick<Run, 'lastDay'>): LastDay | null => (run.lastDay?.guests === null ? run.lastDay : null)
/** This month's. */
export const lastDayNow = (run: Pick<Run, 'lastDay' | 'park'>): LastDay | null => (run.lastDay?.on === run.park.day ? run.lastDay : null)
/** It can still be changed: its month is not here yet, or not half over. */
export const lastDayOpen = (run: Pick<Run, 'lastDay' | 'park' | 'tick'>): boolean => { const d = lastDayAhead(run); return d !== null && (d.on > run.park.day || stillTime(run.tick)) }

/** The share of its draw the zoo has more that month for what is on it and for how early the town was told, beside what a goodbye brings (guests.ts staysOn). */
export const drawsMore = (paidM: number, ahead: number): number => (paidM > 0 ? paidM * LAST_DAY.perM + LAST_DAY.told[Math.min(ahead, LAST_DAY.told.length - 1)]! : 0)
export const lastDayPull = (run: Pick<Run, 'lastDay' | 'park'>): number => { const d = lastDayNow(run); return d ? drawsMore(d.paidM, d.on - d.hung) : 0 }

export type LastDayRefused = 'closed' | 'early' | 'held' | 'late' | 'months' | 'evening' | 'nobody' | 'way' | 'who' | 'ride' | 'many' | 'cash'
/** Why it cannot be so; null where it can. What an earlier plan had cost is his again first. */
export function lastDayRefused(run: Run, a: LastDayAsked): LastDayRefused | null {
  if (run.stage !== 'closing' || !run.move) return 'closed'
  if (run.move.month < LAST_DAY.from) return 'early'
  if (run.goodbye !== null && !lastDayOpen(run)) return 'held'
  if (a.ahead === 0 && !stillTime(run.tick)) return 'late'
  if (a.ahead < 0 || a.ahead >= LAST_DAY.told.length || run.move.month + a.ahead >= MOVE_CLOCK.months) return 'months'
  if (isBig(a) && run.evenings?.some((e) => e.on === run.park.day + a.ahead)) return 'evening'
  // The walk is what the rest goes with.
  if (isBig(a) && !a.walk.length) return 'nobody'
  if (a.walk.length && !walkWay(run.park)) return 'way'
  const { park } = run, stands = (id: number): boolean => penById(park, id) !== undefined || rideById(park, id) !== undefined
  if (a.walk.length > LAST_DAY.walkers || a.sky.length > LAST_DAY.skies || new Set(a.walk.map((w) => w.pen)).size < a.walk.length || new Set(a.sky).size < a.sky.length) return 'many'
  if (a.walk.some((w) => !penById(park, w.pen)) || (a.face !== null && !penById(park, a.face)) || a.sky.some((id) => !stands(id))) return 'who'
  if (a.ride !== null && !ridesOpen(park).some((r) => r.id === a.ride)) return 'ride'
  return cashOf(run) + (lastDayAhead(run)?.paidM ?? 0) < lastDayM(park, a) - 1e-9 ? 'cash' : null
}

const pays = (run: Run, m: number): void => { if (m !== 0) { const now = settled(run); setPark(run, { ...now, cashM: now.cashM - m }) } }

/** The town is told the day, or that it is another, or that something else is on it. */
export function nameLastDay(run: Run, a: LastDayAsked): boolean {
  if (lastDayRefused(run, a)) return false
  const { park } = run, paidM = lastDayM(park, a), was = lastDayAhead(run), month = run.move!.month + a.ahead
  pays(run, paidM - (was?.paidM ?? 0))
  run.lastDay = {
    on: park.day + a.ahead, hung: was ? Math.min(was.hung, park.day) : park.day, month,
    walk: a.walk.map((w) => { const p = penById(park, w.pen)!; return { pen: p.id, name: p.name, species: p.species, float: w.float } }),
    sky: [...a.sky], ride: a.ride, rideName: a.ride === null ? null : rideById(park, a.ride)!.name, face: a.ride === null ? null : a.face, paidM, guests: null,
  }
  run.goodbye = month
  return true
}

/** It is called off, and paid back: by him, or as he leaves before anybody has set out. */
export function callOffLastDay(run: Run): boolean {
  if (!lastDayOpen(run)) return false
  pays(run, -lastDayAhead(run)!.paidM)
  run.lastDay = undefined
  run.goodbye = null
  return true
}
/** $M he would have back if he left now: for one still to come, and for this month's while nobody has set out. */
export const lastDayBackM = (run: Pick<Run, 'lastDay' | 'park' | 'tick'>): number => { const d = lastDayAhead(run); return d && (d.on > run.park.day || ofMonth(run.tick) < months(EVENING_TIMES.sets)) ? d.paidM : 0 }
/** He leaves: one still to come is called off, and of this month's what nobody has seen; both are paid back. */
export function lastDayUnheld(run: Run): void {
  const d = lastDayAhead(run), later = d !== null && d.on > run.park.day, backM = lastDayBackM(run)
  if (!d || (!later && backM === 0)) return
  pays(run, -backM)
  run.lastDay = later ? undefined : { ...d, ...NOTHING_ON_IT, rideName: null, paidM: 0 }
  if (later) run.goodbye = null
}

/** A month is over: its last day is counted, and handed back; the next month's is held with whoever is here, and what was paid for the others comes back. */
export function lastDayDawn(run: Run, counted: number): LastDay | null {
  const d = lastDayAhead(run), { park } = run
  if (!d || d.on > park.day) return null
  if (d.on < park.day) return (run.lastDay = { ...d, guests: counted })
  const walk = !walkWay(park) ? [] : d.walk.flatMap((w) => { const p = penById(park, w.pen); return p && p.species === w.species ? [{ ...w, name: p.name }] : [] }), sky = !walk.length ? [] : d.sky.filter((id) => penById(park, id) !== undefined || rideById(park, id) !== undefined)
  const ride = (walk.length ? ridesOpen(park).find((r) => r.id === d.ride) : null) ?? null, now = { walk, sky, ride: ride?.id ?? null }, paidM = lastDayM(park, now)
  pays(run, paidM - d.paidM)
  run.lastDay = { ...d, ...now, rideName: ride?.name ?? null, face: ride && d.face !== null && penById(park, d.face) ? d.face : null, paidM }
  return null
}
