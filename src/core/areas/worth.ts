/**
 * What it is worth to somebody that he does a small thing for them (R419). day-6, eleven hours in and in love with the island: "Money falls from the sky for things a child could do: five
 * lamps 35M, six trees 12M, a statue 44M. No choice at all, and far too much money." So who asks for something of a million or two and a minute pays its price and a few millions, and the
 * rest of it is something he can look at (view/partyWords.ts PARTY_GIVES). What costs him more is paid for as it was, and so is whatever is asked of one who is poor: it has to help him.
 */
import { SMALL } from '../data/areas.ts'
import type { Isle } from './state.ts'

/** He has less than nothing, or not a day's bills in the purse after a day that left him next to nothing. An empty purse beside a good day is a man who builds. */
export function isPoor(isle: Pick<Isle, 'cashM' | 'nights'>): boolean {
  const last = isle.nights.at(-1), bills = last?.outM ?? 0
  return isle.cashM < 0 || (last !== undefined && isle.cashM < bills * SMALL.poor.days && last.inM - last.outM < bills * SMALL.poor.left)
}
/** $M for something he sets there by his own hand. `asWas`: what it was worth before R419, over its price. */
export const setPaysM = (isle: Pick<Isle, 'cashM' | 'nights' | 'guests'>, priceM: number, asWas: number): number =>
  priceM + (isPoor(isle) ? asWas : Math.min(asWas, SMALL.overM + SMALL.guestM * isle.guests))
/** For something of his that is moved or built: over its price no more than so much and the price again. */
export const movedPaysM = (isle: Pick<Isle, 'cashM' | 'nights'>, priceM: number, asWas: number): number =>
  priceM + (isPoor(isle) ? asWas : Math.min(asWas, SMALL.overM + Math.max(0, priceM)))
