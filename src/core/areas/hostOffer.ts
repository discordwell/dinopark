/**
 * One more resort, offered as one thing by the hotel manager (R422): how many beds are wanting, what it costs with the seats it needs, and the place on the whole island whose windows see
 * most. Where a resort stands is the player's design, so nothing is built by itself: the place is gold ground he can take or leave. It is looked for in small steps, as places.ts does.
 */
import { HOST, RESORT, type HeartId } from '../data/areas.ts'
import { chalkGround } from '../frontback/coasterWay.ts'
import { better } from '../frontback/facing.ts'
import { resortPriceM } from './acts.ts'
import { hostKeepsM, hostSees } from './host.ts'
import { bestOf, type InHand, type Place } from './places.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'

export interface ResortOffer {
  /** Those who want to come and have no bed. */
  readonly beds: number
  readonly area: HeartId
  readonly place: Place
  /** What it costs there, the way to it and larger planes with it, and what it brings a day, $M. */
  readonly priceM: number
  readonly bringsM: number
  /** Larger planes are bought with it. */
  readonly planes: boolean
}

/** A new resort in the hand. `drawn`: ground he has drawn a ride on. */
export const newResort = (drawn?: ReadonlySet<number>): InHand => ({ part: { resort: true }, ignore: -1, drawn, act: (area, corner, turn) => ({ do: 'resort', area, corner, turn }) })

export const bedsWanting = (isle: Isle): number => { const r = readIsle(isle); return Math.max(0, Math.round(r.wanted) - r.rooms) }

/** Whether one more is wanted that he may speak of: he sees to it, nobody has just told him no, and there are people without a bed. */
export const wantsResort = (isle: Isle): boolean => hostSees(isle) && (isle.host!.left === undefined || isle.day >= isle.host!.left + HOST.leftDays) && bedsWanting(isle) >= RESORT.beds * HOST.fills
/** Whether there is so much money, over what stays in the purse. */
export const hasFor = (isle: Isle, priceM: number): boolean => isle.cashM - priceM >= hostKeepsM(isle)
/** Whether he speaks of one more now, before its place is looked for. */
export const maySpeakOfBeds = (isle: Isle): boolean => wantsResort(isle) && hasFor(isle, resortPriceM(isle))

/** Where one more would stand, looked for over every area of ours, but not where he has drawn a ride (R360); null where there is no such ground. The money is not asked. */
export function* findOffer(isle: Isle): Generator<void, ResortOffer | null> {
  let top: { readonly area: HeartId; readonly place: Place } | null = null
  for (const { id, site } of isle.areas) {
    const place = yield* bestOf(isle, id, newResort(site.chalk && chalkGround(site.chalk)), HOST.looks)
    if (place && (!top || better(place.way, top.place.way) > 0)) top = { area: id, place }
  }
  if (!top) return null
  const { tried } = top.place.way
  return tried.netM <= 0 ? null : { beds: bedsWanting(isle), ...top, priceM: tried.priceM, bringsM: tried.netM, planes: tried.isle.planes > isle.planes }
}
/** What he offers now, at once, for the scripted players and the tests. */
export function offerNow(isle: Isle): ResortOffer | null {
  if (!maySpeakOfBeds(isle)) return null
  const steps = findOffer(isle)
  for (;;) { const s = steps.next(); if (s.done) return s.value && hasFor(isle, s.value.priceM) ? s.value : null }
}
