/**
 * The seats and the beds, seen to by the hotel manager once he is told to (R422). Twelve hours in they had become bookkeeping: "want / rooms / seats, five clicks and a look for windows" at each
 * new resort (day-6). He asks once. Told yes, he orders the next larger planes by himself when they would bring more people than the ones we have, and their bill stands among the day's
 * bills from the dawn until it is paid; a resort set down meanwhile comes with the seats it needs; and he offers one more where beds are wanting (hostOffer.ts). He borrows nothing and
 * never takes the last of the money. Functions of the island alone.
 */
import { HOST, PLANES } from '../data/areas.ts'
import { billM, type Passed } from './day.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'

export interface Host {
  /** 'asks': his question lies there; 'later': he asks again some days on; 'yes': he sees to them; 'no': he never asks again. */
  readonly says: 'asks' | 'later' | 'yes' | 'no'
  /** The island's day on which that was said. */
  readonly on: number
  /** Larger planes are ordered: their bill is paid with the first of today's. */
  readonly planes?: true
  /** The day he was last told that an offered resort is not wanted. */
  readonly left?: number
}

/** Whether he sees to them. */
export const hostSees = (isle: Pick<Isle, 'host'>): boolean => isle.host?.says === 'yes'

/** It is time he asked: the resorts and the planes have been bought often enough, or he was told to ask later and it is later. */
export function hostMayAsk({ host, day, planes, areas }: Pick<Isle, 'host' | 'day' | 'planes' | 'areas'>): boolean {
  if (host) return host.says === 'later' && day >= host.on + HOST.laterDays
  return planes >= HOST.planes && areas.reduce((n, a) => n + a.resorts.filter((r) => !r.given).length, 0) >= HOST.resorts
}

/** What he is told, or asks; `leave`: not this resort. Null where that changes nothing. */
export function hostTold(isle: Isle, says: Host['says'] | 'leave'): Isle | null {
  const { host, day } = isle
  if (says === 'asks') return hostMayAsk(isle) ? { ...isle, host: { says, on: day } } : null
  if (says === 'leave') return host?.says === 'yes' ? { ...isle, host: { ...host, left: day } } : null
  if (!host || host.says === says || (says === 'later' && host.says !== 'asks')) return null
  return { ...isle, host: { says, on: day } }
}

/** What stays in the purse whatever he buys: the next of the day's bills, and something over. */
export const hostKeepsM = (isle: Isle): number => billM(isle) + HOST.keepsM
const netM = (isle: Isle): number => { const r = readIsle(isle); return r.takesM - r.costsM }

/** The next larger planes, where the seats hold people back and these would bring their price in again soon; null: ours will do, or there are none larger. */
export function planesWanted(isle: Isle): (typeof PLANES.bigger)[number] | null {
  const next = PLANES.bigger[isle.planes]
  if (!next || readIsle(isle).heldBy !== 'seats') return null
  return (netM({ ...isle, planes: isle.planes + 1 }) - netM(isle)) * HOST.backDays >= next.priceM ? next : null
}
const affords = (isle: Isle, priceM: number): boolean => isle.cashM - priceM >= hostKeepsM(isle)

/** Larger planes bought: an order for them is an order no longer. */
export function withPlanes(isle: Isle): Isle {
  const next = { ...isle, planes: isle.planes + 1 }
  return isle.host?.planes ? { ...next, host: unordered(isle.host) } : next
}
const unordered = ({ planes: _, ...host }: Host): Host => host

/** The island with a resort just set down, and the larger planes its guests need, where he sees to it and there is money for both; `priceM`: theirs. */
export function withSeats(isle: Isle): { readonly isle: Isle; readonly priceM: number } {
  const next = hostSees(isle) ? planesWanted(isle) : null
  return next && affords(isle, next.priceM) ? { isle: withPlanes(isle), priceM: next.priceM } : { isle, priceM: 0 }
}

/** The bill for the planes he has ordered, $M; null with none. */
export const planesDueM = ({ host, planes }: Pick<Isle, 'host' | 'planes'>): number | null => (host?.planes ? PLANES.bigger[planes]?.priceM ?? null : null)

/** A dawn: a question that had no answer is asked again some other day; and he looks whether larger planes are wanted, and whether what the morning brings will have made up the money by the hour of the bills. */
export function hostDawn(isle: Isle): Isle {
  const { host, day } = isle
  if (host?.says === 'asks') return host.on < day ? { ...isle, host: { says: 'later', on: day } } : isle
  if (host?.says !== 'yes') return isle
  const next = planesWanted(isle), orders = next !== null && affords({ ...isle, cashM: isle.cashM + Math.max(0, netM(isle)) / 2 }, next.priceM)
  return orders === (host.planes === true) ? isle : { ...isle, host: orders ? { ...host, planes: true } : unordered(host) }
}

/** The hour of the first bills, once they are paid: the planes too, if they are wanted still and the money is still there. */
export function hostPays(isle: Isle): Passed {
  const { host } = isle
  if (!host?.planes) return { isle, happened: [] }
  const next = planesWanted(isle)
  if (!next || !affords(isle, next.priceM)) return { isle: { ...isle, host: unordered(host) }, happened: next ? [{ kind: 'planes', seats: next.seats, paidM: null }] : [] }
  return { isle: { ...withPlanes(isle), cashM: isle.cashM - next.priceM }, happened: [{ kind: 'planes', seats: next.seats, paidM: next.priceM }] }
}
