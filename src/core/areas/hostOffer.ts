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

/** Whether he speaks of one more now, before its place is looked for: he sees to it, nobody has just told him no, beds are wanting, and there is the money. */
export function maySpeakOfBeds(isle: Isle): boolean {
  const { host } = isle
  return hostSees(isle) && (host!.left === undefined || isle.day >= host!.left + HOST.leftDays) && bedsWanting(isle) >= RESORT.beds * HOST.fills && isle.cashM - resortPriceM(isle) >= hostKeepsM(isle)
}

/** The offer, looked for over every area of ours, but not where he has drawn a ride (R360); null where he would not speak of it, there is no such ground, or it would not bring its price in soon. */
export function* findOffer(isle: Isle): Generator<void, ResortOffer | null> {
  if (!maySpeakOfBeds(isle)) return null
  let top: { readonly area: HeartId; readonly place: Place } | null = null
  for (const { id, site } of isle.areas) {
    const place = yield* bestOf(isle, id, newResort(site.chalk && chalkGround(site.chalk)), HOST.looks)
    if (place && (!top || better(place.way, top.place.way) > 0)) top = { area: id, place }
  }
  if (!top) return null
  const { tried } = top.place.way
  if (tried.priceM > isle.cashM - hostKeepsM(isle) || tried.netM * HOST.backDays < tried.priceM) return null
  return { beds: bedsWanting(isle), ...top, priceM: tried.priceM, bringsM: tried.netM, planes: tried.isle.planes > isle.planes }
}
/** The same at once, for the scripted players and the tests. */
export function offerNow(isle: Isle): ResortOffer | null {
  const steps = findOffer(isle)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
