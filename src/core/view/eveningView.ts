/** The night by lamplight as its card reads it (running/evening.ts), pure: who could be on the posters, which rides run late, which nights there are and how many more would come; and what is said of one that is planned, tonight's, or over. */
import type { SpeciesId } from '../../contract/park.ts'
import { bornCoat, type Genes } from '../data/genes.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_EVENING } from '../data/running.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { penById } from '../frontback/park.ts'
import { eveningAhead, eveningBrings, eveningRefused, eveningsPast, ridesOpen, type EveningAsked, type EveningRefused } from '../running/evening.ts'
import { dateOf, monthNamed, monthOf } from '../running/clock.ts'
import { pull } from '../running/guests.ts'
import { cashOf, type Evening, type Run } from '../running/state.ts'

export interface EveningView {
  /** Those who could be on the posters, the one he cares for most first. */
  readonly who: readonly { readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly coat?: string; readonly genes?: Genes }[]
  readonly rides: readonly { readonly id: number; readonly name: string }[]
  /** What is picked now: as he picked it, or where that is gone what comes nearest. */
  readonly asked: EveningAsked
  /** The nights there are: the month each is in, and how many more would come than on a day like today. */
  readonly nights: readonly { readonly ahead: number; readonly month: number; readonly more: number }[]
  readonly priceM: number
  readonly haveM: number
  readonly refused: EveningRefused | null
}

/** Null while none can be put on: not in the closing year, or one is planned already. */
export function eveningView(run: Run, picked: Partial<EveningAsked>): EveningView | null {
  if (run.stage !== 'closing' || !run.move || eveningAhead(run)) return null
  const who = attentionOrder(run.park).flatMap(({ pen }) => { const p = penById(run.park, pen), coat = p && (p.coat ?? bornCoat(p.genes)); return p ? [{ pen: p.id, name: p.name, species: p.species, ...(coat ? { coat } : {}), ...(p.genes ? { genes: p.genes } : {}) }] : [] })
  const rides = ridesOpen(run.park), past = eveningsPast(run)
  if (!who.length) return null
  // Whoever has not had a night yet, and a ride if there is one.
  const pen = who.find((w) => w.pen === picked.pen)?.pen ?? (who.find((w) => !past.some((e) => e.pen === w.pen)) ?? who[0]!).pen
  const ride = picked.ride === null ? null : rides.find((r) => r.id === picked.ride)?.id ?? rides.at(-1)?.id ?? null
  const can = RUN_EVENING.posters.map((_, ahead) => ahead).filter((ahead) => run.move!.month + ahead < MOVE_CLOCK.months && eveningRefused(run, { pen, ride, ahead }) !== 'late')
  const ahead = can.includes(picked.ahead ?? -1) ? picked.ahead! : can.includes(1) ? 1 : can[0] ?? 0, asked = { pen, ride, ahead }
  return {
    who, rides, asked, priceM: RUN_EVENING.priceM, haveM: cashOf(run), refused: eveningRefused(run, asked),
    nights: can.map((n) => ({ ahead: n, month: run.park.day + n + 1, more: eveningBrings(run, { pen, ride, ahead: n }, pull(run)) })),
  }
}

/** The planned one or this month's, for the line under its button. */
export const eveningPlanned = (run: Run): { readonly evening: Evening; readonly now: boolean } | null => { const e = eveningAhead(run); return e && { evening: e, now: e.on === run.park.day } }
/** The card can be opened: he has not planned one, and there is money for it. */
export const eveningCan = (run: Run): boolean => eveningView(run, {}) !== null && cashOf(run) >= RUN_EVENING.priceM

const people = (n: number): string => n.toLocaleString('en-US')
const possessive = (name: string): string => (name.endsWith('s') ? `${name}’` : `${name}’s`)
/** The one way to have it dark (the owner, 2026-12-27: no night of its own; design/13-the-park-builder.md): the button under the clock, in the zoo and on the island, whichever of the three evenings it is for. */
export const CALL_EVENING = 'Call an evening'
export const EVENING_WORDS = {
  title: 'A night by lamplight',
  who: 'On the posters',
  ride: 'Runs late',
  noRide: 'No ride',
  when: 'When',
  month: (ahead: number, month: number): string => (ahead === 0 ? 'This month' : monthNamed(month)),
  more: (n: number): string => `+${people(n)} guests`,
  longer: 'The longer the posters hang, the more come.',
  hang: (m: string): string => `Hang the posters ${m}`,
  /** The clock is to go on over posters that are made and not hung: a player had missed the button, and waited two months for a night nobody knew of (day-2, 2026-12-24). */
  notHung: 'These posters are not hung: start the clock again to drop them.',
  short: (m: string, have: string): string => `Posters, lamps and a band are ${m}, and we have ${have}.`,
  /** On the poster itself. */
  one: 'ONE NIGHT ONLY',
  by: (month: number): string => `by lamplight, ${monthNamed(month)}`,
  and: (ride: string): string => `and ${ride}`,
  /** Under the button, while one is planned, and in its month. */
  planned: (e: Evening): string => `${possessive(e.name)} night is in ${monthOf(e.on)}.`,
  now: (e: Evening): string => `${possessive(e.name)} night is this month.`,
} as const

/** The assistant's: that one could be put on; as its month begins; and what it came to. */
export const EVENING_SAYS = {
  could: (name: string): string => `We could open one night by lamplight, with ${name} on the posters.`,
  now: (e: Evening): string => `${possessive(e.name)} night is this month: the lamps go on when the light goes.`,
  over: (e: Evening): string => `${people(e.guests ?? 0)} came on ${possessive(e.name)} night.`,
} as const
/** Of all of them, on the last card. */
export function eveningsTold(past: readonly Evening[]): string {
  if (!past.length) return ''
  const one = (e: Evening): string => `${possessive(e.name)}${e.rideName ? `, with ${e.rideName}` : ''}, in ${dateOf(e.on)}: ${people(e.guests ?? 0)} people`
  return past.length === 1 ? `One night by lamplight: ${one(past[0]!)}.` : `${['Two', 'Three', 'Four', 'Five', 'Six'][past.length - 2] ?? past.length} nights by lamplight. ${past.map(one).join('. ')}.`
}
