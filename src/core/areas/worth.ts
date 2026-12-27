/**
 * What it is worth to somebody that he does a small thing for them (R419). day-6, eleven hours in and in love with the island: "Money falls from the sky for things a child could do: five
 * lamps 35M, six trees 12M, a statue 44M. No choice at all, and far too much money." So who asks for something of a million or two and a minute pays its price and a few millions, and the
 * rest of it is something he can look at (view/partyWords.ts PARTY_GIVES). What costs him more is paid for as it was, and so is whatever is asked of one who is poor: it has to help him.
 */
import { SMALL } from '../data/areas.ts'
import type { Isle } from './state.ts'

/**
 * Whether so much would still be a help to him: what lies in his purse and what the last day left him are less than that together. An empty purse beside a good day is a man who builds, and
 * one with debts whose days leave him little is not.
 */
export function wouldHelp(isle: Pick<Isle, 'cashM' | 'nights'>, m: number): boolean {
  const last = isle.nights.at(-1)
  return isle.cashM + (last ? last.inM - last.outM : 0) < m
}
/** $M for something he sets there by his own hand. `asWas`: what it was worth before R419, over its price. */
export const setPaysM = (isle: Pick<Isle, 'cashM' | 'nights' | 'guests'>, priceM: number, asWas: number): number =>
  priceM + (wouldHelp(isle, asWas) ? asWas : Math.min(asWas, SMALL.overM + SMALL.guestM * isle.guests))
/** For something of his that is moved or built: over its price no more than so much and the price again. */
export const movedPaysM = (isle: Pick<Isle, 'cashM' | 'nights'>, priceM: number, asWas: number): number =>
  priceM + (wouldHelp(isle, asWas) ? asWas : Math.min(asWas, SMALL.overM + Math.max(0, priceM)))
