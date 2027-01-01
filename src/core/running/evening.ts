/**
 * A night by lamplight, which the player puts on for the guests once his last goal is met, and through the closing year: he picks which of his animals is on the posters,
 * which ride runs late beside it, and which night. In months 3 and 4 a player had $65M in hand "and nothing I wanted that would not stay
 * behind" (day-1, 2026-12-23): this shows what he has built, people come for it, and the last card remembers it. The longer the posters
 * hang the more come, so there is a month to look forward to; an animal that has had its night draws fewer to a second.
 */
import { MOVE_CLOCK } from '../data/theMove.ts'
import { EVENING_TIMES, RUN_EVENING } from '../data/running.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { happenedTo } from '../frontback/moments.ts'
import { penById, penEnds, type FbPark } from '../frontback/park.ts'
import { rideById } from '../frontback/rides.ts'
import { dateOf, months, ofMonth } from './clock.ts'
import { sightsOf } from './sights.ts'
import { setPark, settled } from './rounds.ts'
import { cashOf, type Evening, type Run } from './state.ts'

/** Whether there are evenings to be called: from the last goal on, the moment it is met, as the sign of them says; where that was missed, from the letter on that closes the zoo. They had come with that letter, three to six months after the goal (two players of 2027-01-01). */
export const eveningsCome = (run: Pick<Run, 'stage' | 'endsAt' | 'park'>): boolean => run.stage === 'closing' || (run.stage === 'rounds' && run.endsAt !== null && run.park.record.some((r) => r.met && r.round + 1 >= run.endsAt!))

/** What he asks for: a pen, an open ride or none, and in how many months from this one. */
export interface EveningAsked { readonly pen: number; readonly ride: number | null; readonly ahead: number }

/** Until when in a month an evening can still be called for it, or changed. */
export const stillTime = (tick: number): boolean => ofMonth(tick) < months(EVENING_TIMES.till)

/** The one that is still to come, or is this month's. */
export const eveningAhead = (run: Pick<Run, 'evenings'>): Evening | null => run.evenings?.find((e) => e.guests === null) ?? null
/** Those that have been. */
export const eveningsPast = (run: Pick<Run, 'evenings'>): readonly Evening[] => (run.evenings ?? []).filter((e) => e.guests !== null)
/** This month's. */
export const eveningNow = (run: Pick<Run, 'evenings' | 'park'>): Evening | null => run.evenings?.find((e) => e.on === run.park.day) ?? null

/** The rides that could run late: those that stand open. */
export const ridesOpen = (park: FbPark): readonly { readonly id: number; readonly name: string }[] =>
  [...(park.lines ?? []).filter((l) => l.open), ...(park.coasters ?? []).filter((c) => c.open !== undefined)].map((r) => ({ id: r.id, name: r.name }))

/** The share of its draw the zoo has more that month, for the posters: by how long they hung, and how often this animal and this ride have been on them. */
export function postersShare(run: Pick<Run, 'evenings'>, { pen, ride, ahead }: EveningAsked): number {
  const past = eveningsPast(run), seen = past.filter((e) => e.pen === pen).length, rode = ride === null ? 0 : past.filter((e) => e.ride === ride).length
  let share: number = RUN_EVENING.posters[Math.min(ahead, RUN_EVENING.posters.length - 1)]!
  for (let i = 0; i < seen; i++) share *= RUN_EVENING.again.pen
  for (let i = 0; i < rode; i++) share *= RUN_EVENING.again.ride
  return share
}
const askedOf = (e: Evening): EveningAsked => ({ pen: e.pen, ride: e.ride, ahead: e.on - e.hung })
/** What this month's adds to the zoo's whole draw. */
export const eveningPull = (run: Pick<Run, 'evenings' | 'park'>): number => { const e = eveningNow(run); return e ? postersShare(run, askedOf(e)) : 0 }
/** And how many times as many come for the animal on the posters, and for the ride beside it. */
export const eveningFame = (run: Pick<Run, 'evenings' | 'park'>, sight: number): number => { const e = eveningNow(run); return !e ? 1 : e.pen === sight ? 1 + RUN_EVENING.star : e.ride === sight ? 1 + RUN_EVENING.ride : 1 }
/** By its rail and by the ride it is as light as on a lit walk, and people still set out for them. */
export const eveningLit = (run: Pick<Run, 'evenings' | 'park'>, sight: number): boolean => { const e = eveningNow(run); return e !== null && (e.pen === sight || e.ride === sight) }

/** About how many more would come that month than in one like this. */
export function eveningBrings(run: Run, asked: EveningAsked, pull: number): number {
  const sights = sightsOf(run.park), of = (id: number | null): number => sights.find((s) => s.pen === id)?.guests ?? 0, share = postersShare(run, asked)
  return Math.round(sights.reduce((n, s) => n + s.guests, 0) * share + (of(asked.pen) * RUN_EVENING.star + of(asked.ride) * RUN_EVENING.ride) * (pull + share))
}

export type EveningRefused = 'closed' | 'planned' | 'late' | 'months' | 'lastDay' | 'pen' | 'ride' | 'cash'
/** Why it cannot be put on so; null where it can. */
export function eveningRefused(run: Run, { pen, ride, ahead }: EveningAsked): EveningRefused | null {
  if (!eveningsCome(run)) return 'closed'
  if (eveningAhead(run)) return 'planned'
  if (ahead === 0 && !stillTime(run.tick)) return 'late'
  if (ahead < 0 || ahead >= RUN_EVENING.posters.length || pastItsEnd(run, ahead)) return 'months'
  // One such evening at a time: the walk of the town's last day has its own (lastDay.ts). A goodbye with nothing on it goes with either.
  if (run.lastDay && run.lastDay.paidM > 0 && run.lastDay.on === run.park.day + ahead) return 'lastDay'
  if (!penById(run.park, pen)) return 'pen'
  if (ride !== null && !ridesOpen(run.park).some((r) => r.id === ride)) return 'ride'
  return cashOf(run) < RUN_EVENING.priceM - 1e-9 ? 'cash' : null
}

/** In so many months the zoo is closed. */
export const pastItsEnd = (run: Pick<Run, 'move'>, ahead: number): boolean => run.move !== null && run.move.month + ahead >= MOVE_CLOCK.months

/** The posters go up. */
export function putOn(run: Run, asked: EveningAsked): boolean {
  if (eveningRefused(run, asked)) return false
  const p = penById(run.park, asked.pen)!, { day } = run.park
  const e: Evening = { on: day + asked.ahead, hung: day, month: (run.move?.month ?? 0) + asked.ahead, pen: p.id, name: p.name, species: p.species, ride: asked.ride, rideName: asked.ride === null ? null : rideById(run.park, asked.ride)!.name, guests: null }
  const now = settled(run)
  setPark(run, { ...now, cashM: now.cashM - RUN_EVENING.priceM })
  run.evenings = [...(run.evenings ?? []), e]
  return true
}

/** A month is over: its evening is counted, and handed back; the next month's is given by whoever is here: where the one on the posters has gone, by the one he cared for most. */
export function eveningDawn(run: Run, counted: number): Evening | null {
  const { day } = run.park, over = run.evenings?.find((e) => e.guests === null && e.on < day), done = over ? { ...over, guests: counted } : null
  const tonight = (e: Evening): Evening => {
    const p = penById(run.park, e.pen) ?? penById(run.park, attentionOrder(run.park)[0]?.pen ?? -1), r = ridesOpen(run.park).find((x) => x.id === e.ride)
    return { ...e, ...(p ? { pen: p.id, name: p.name, species: p.species } : {}), ride: r?.id ?? null, rideName: r?.name ?? null }
  }
  run.evenings = run.evenings?.map((e) => (e === over ? done! : e.on === day ? tonight(e) : e))
  // R349: whose night it was has had it; where it happened is at its own rail.
  const star = done && penById(run.park, done.pen)
  if (star && star.name === done.name) run.park = { ...run.park, pens: happenedTo(run.park.pens, star.id, { what: 'posters', when: dateOf(done.on), at: penEnds(star).front, on: 'zoo' }) }
  return done
}

/** Its lamps are lit now: from when the light has gone until the month is over. */
export const eveningShines = (run: Pick<Run, 'evenings' | 'park' | 'tick'>): Evening | null => (ofMonth(run.tick) >= months(EVENING_TIMES.away) ? eveningNow(run) : null)
/** The tick of its month at which one passed at a click stands still, for it to be seen: as the light begins to go. */
export const EVENING_SEEN = months(EVENING_TIMES.falls)
