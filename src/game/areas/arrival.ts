/**
 * The island begins with who came (R421). "Words: rooms, planes, loan, '-$2.9M a day'. My heart sank a little: this smells of a business. Then the list 'Off the plane' with my thirteen
 * names, and it was all right" (day-7, 2026-12-27, D344). So the names stand there first, each on its crate, over the ground they could have, and nobody speaks of anything else until one of
 * them has a place; and rooms, planes, what a day costs and the bank are where he can look for them, and come forward the first time one of them stands in his way.
 */
import type { IsleReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'

/** Seconds of the page after which the council writes though every crate is shut yet; and that one of them has stood before it does. */
export const ARRIVAL = { waits: 90, after: 4 } as const

/** Somebody he brought stands on his ground, or runs on a range of his. */
const oneStands = (isle: Isle): boolean => isle.areas.some((a) => a.site.pens.some((p) => p.zoo) || a.ranges.some((r) => (r.founders?.length ?? 0) > 0))
/** On the first morning, till the first of them has a place: they are all there is. */
export const onlyThey = (isle: Isle): boolean => isle.day === 0 && isle.crates.some((c) => c.zoo) && !oneStands(isle)

/** What stands in his way for the first time: no room or no seat for who would come, or too little money for what the day still costs. */
export function inTheWay(isle: Isle, read: Pick<IsleReading, 'heldBy'>, bills: { readonly m: number } | null): { readonly guests: boolean; readonly money: boolean } {
  return { guests: read.heldBy !== 'wanted', money: isle.loanM > 0 || isle.cashM < (bills?.m ?? 0) * 3 }
}
/** Whether the money's panel is all of it there: from the second day on, or once it is needed or he has asked for it. */
export const tellsMoney = (isle: Isle, way: { readonly money: boolean }, asked: boolean): boolean => isle.day > 0 || asked || way.money
/** And whether the rooms are spoken of: from the second day on, or once somebody finds none. */
export const tellsRooms = (isle: Isle, way: { readonly guests: boolean }): boolean => isle.day > 0 || way.guests
