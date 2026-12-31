/** How soon guards are at each animal of a zone (core/control/soon.ts), as it is built and with a station more or elsewhere. */
import type { HeartId } from '../data/areas.ts'
import { leadsOut } from '../control/cases.ts'
import { guardsIn, guardsWith, isKnown, type Soon } from '../control/soon.ts'
import { othersRoad } from './escapes.ts'
import { fieldOf } from './night.ts'
import { underNet } from './reading.ts'
import { areaOf, type Area, type Isle } from './state.ts'

/** The pens of a zone something can get out of. */
export const canLeave = (area: Area): readonly number[] => area.site.pens.filter((p) => !underNet(area, p) && leadsOut(fieldOf(area), p.id)).map((p) => p.id)
/** Null while it is not worked out yet (`worksOut`). */
export const soonIn = (isle: Isle, area: Area, pen: number, rain = false): Soon | null => (isKnown(fieldOf(area), pen, othersRoad(isle, area.id), rain) ? guardsIn(fieldOf(area), pen, othersRoad(isle, area.id), rain) : null)
/** Works out the next of these that is not known yet, one at a call: a tenth of a second at the most. False once all of them are. */
export function worksOut(isle: Isle, of: readonly { readonly area: HeartId; readonly pen: number; readonly rain?: boolean }[]): boolean {
  for (const { area: id, pen, rain = false } of of) {
    const area = areaOf(isle, id)
    if (!area || soonIn(isle, area, pen, rain) || !area.site.pens.some((p) => p.id === pen) || !leadsOut(fieldOf(area), pen)) continue
    guardsIn(fieldOf(area), pen, othersRoad(isle, id), rain)
    return true
  }
  return false
}

/** Of an animal: seconds till guards are there now, and as they would be then. */
export interface Changes { readonly pen: number; readonly now: number; readonly then: number }
/** What a zone built otherwise does to it, the most first; those of whom it is not known yet are left out. */
export function changedBy(isle: Isle, id: HeartId, after: Area): readonly Changes[] {
  const area = areaOf(isle, id)!, road = othersRoad(isle, id)
  return canLeave(area).flatMap((pen): Changes[] => {
    const now = soonIn(isle, area, pen)
    return now && after.site.pens.some((p) => p.id === pen) ? [{ pen, now: now.seconds, then: guardsWith(fieldOf(area), fieldOf(after), pen, road).seconds }] : []
  }).filter((c) => Math.round(c.now) !== Math.round(c.then)).sort((a, b) => (b.now - b.then) - (a.now - a.then))
}

/** How much more a second saved is worth at one that may go within two months, and at the most so many seconds for one that no truck reaches now. */
const NAMED = 3, NONE = 60
/** What a station in a zone is good for: the seconds it saves over all its animals, those the Threat window names three times. `moved`: it is one that stands there already, whose place was as good as this comes to. */
export function savedBy(isle: Isle, id: HeartId, after: Area, station: number): number {
  const area = areaOf(isle, id)!, field = fieldOf(area), then = fieldOf(after), road = othersRoad(isle, id), named = new Set((isle.unrest ?? []).flatMap((u) => (u.area === id && u.since !== undefined ? [u.pen] : [])))
  return canLeave(area).reduce((n, pen) => {
    const now = Math.min(NONE, guardsIn(field, pen, road).seconds), by = Math.min(now, guardsWith(field, then, pen, road, station).seconds)
    return n + (now - by) * (named.has(pen) ? NAMED : 1)
  }, 0)
}
