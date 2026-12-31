/** How soon guards are at each animal of a zone (core/control/soon.ts), as it is built and with a station more or elsewhere. */
import type { HeartId } from '../data/areas.ts'
import { leadsOut } from '../control/cases.ts'
import { comesAs, guardsFrom, guardsIn, guardsWith, roadOf, roadsTo, saysOf, soonAt, worksOutAt, type Comes, type Soon } from '../control/soon.ts'
import type { Case } from '../control/state.ts'
import { caseSeed } from '../running/unrest.ts'
import { cellMiddle, squareAt, type Spot } from '../control/ground.ts'
import { roadFor } from './escapes.ts'
import { fieldOf } from './night.ts'
import { underNet } from './reading.ts'
import { areaOf, type Area, type Isle } from './state.ts'
import { fitCorners } from './fits.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { TURNS, endsOf } from '../frontback/park.ts'

export { saysOf }
/** The pens of a zone something can get out of. */
export const canLeave = (area: Area): readonly number[] => area.site.pens.filter((p) => !underNet(area, p) && leadsOut(fieldOf(area), p.id)).map((p) => p.id)
/** The next alarm in a zone, if it is this one that goes. */
export const comesOf = (isle: Isle, id: HeartId, pen: number, rain = false): Comes => ({ seed: caseSeed(isle.seed, isle.outs), rain, ...roadFor(isle, id, pen), ...(rain && isle.storms?.now?.area === id && isle.storms.now.shut ? { empty: true as const } : {}) })
/** Null while it is not worked out yet (`worksOut`). */
export const soonIn = (isle: Isle, area: Area, pen: number, rain = false, out?: Case): Soon | null => soonAt(fieldOf(area), pen, out ? comesAs(out) : comesOf(isle, area.id, pen, rain))
/** Works out the first of these pens of a zone that is not known yet, a piece at a call. False once all of them are. `out`: the alarm there is. */
export const worksOut = (isle: Isle, id: HeartId, pens: readonly number[], rain = false, out?: Case): boolean => { const area = areaOf(isle, id); return area !== undefined && worksOutAt(fieldOf(area), pens, (pen) => (out ? comesAs(out) : comesOf(isle, id, pen, rain))) }

/** Of an animal: seconds till guards are there now, and as they would be then. */
export interface Changes { readonly pen: number; readonly now: number; readonly then: number }
/** What a zone built otherwise does to it, the most first; those of whom it is not known yet are left out. */
export function changedBy(isle: Isle, id: HeartId, after: Area): readonly Changes[] {
  const area = areaOf(isle, id)!
  return canLeave(area).flatMap((pen): Changes[] => {
    const now = soonIn(isle, area, pen)
    return now && after.site.pens.some((p) => p.id === pen) ? [{ pen, now: now.seconds, then: guardsWith(fieldOf(area), fieldOf(after), pen, comesOf(isle, id, pen)).seconds }] : []
  }).filter((c) => Math.round(c.now) !== Math.round(c.then)).sort((a, b) => (b.now - b.then) - (a.now - a.then))
}

/** How much more a second saved is worth at the one that goes next, and at one that may go within two months; and at the most so many seconds for one that no truck reaches now. The next one had counted like any other that is named, and in a storm the best place was beside somebody else (a player of 2026-12-31). */
const NEXT = 8, NAMED = 3, NONE = 60
/** And at the one he takes it for, from its row in the Threat window: more than at all the others together. */
export const WHOM = 100
/** Who goes next, if it is of this zone: whom a storm that is told lets out, else whoever of those named is the most restless. */
function nextOf(isle: Isle, id: HeartId): number | null {
  const storm = isle.storms?.now
  if (storm && !storm.went) return storm.area === id ? storm.pen : null
  const first = (isle.unrest ?? []).filter((u) => u.since !== undefined).sort((a, b) => b.at - a.at)[0]
  return first?.area === id ? first.pen : null
}
/** How much a second counts at each animal of a zone: at those the Threat window names three times, at the next one eight. */
function weighed(isle: Isle, id: HeartId, whom?: number): readonly { readonly pen: number; readonly now: number; readonly by: number }[] {
  const area = areaOf(isle, id)!, field = fieldOf(area), named = new Set((isle.unrest ?? []).flatMap((u) => (u.area === id && u.since !== undefined ? [u.pen] : []))), next = nextOf(isle, id)
  return canLeave(area).map((pen) => ({ pen, now: Math.min(NONE, guardsIn(field, pen, comesOf(isle, id, pen)).seconds), by: pen === whom ? WHOM : pen === next ? NEXT : named.has(pen) ? NAMED : 1 }))
}
/** What a station in a zone is good for: the seconds it saves over all its animals, so weighed. Of one that is moved: against where it stands now. */
export function savedBy(isle: Isle, id: HeartId, after: Area, station: number, whom?: number): number {
  const field = fieldOf(areaOf(isle, id)!), then = fieldOf(after)
  return weighed(isle, id, whom).reduce((n, { pen, now, by }) => n + (now - Math.min(now, guardsWith(field, then, pen, comesOf(isle, id, pen), station).seconds)) * by, 0)
}
/** The same guessed for a door on any square of the site, by the roads as they lie: the likeliest places are looked at first, and only those whole. */
export function savedNear(isle: Isle, id: HeartId, whom?: number): (door: number) => number {
  const field = fieldOf(areaOf(isle, id)!), all = weighed(isle, id, whom).map((w) => ({ ...w, from: roadsTo(field, w.pen, comesOf(isle, id, w.pen)) }))
  return (door) => { const at = squareAt(cellMiddle(door)); return all.reduce((n, { now, by, from }) => n + Math.max(0, now - Math.min(NONE, from[at]!)) * by, 0) }
}

/** Seconds by which guards have to be there sooner, by the roads as they lie, for a further station to be offered for one animal. */
const SOONER = 5
const helped = new WeakMap<Area, Map<string, boolean>>()
/** Whether a further station in its zone would have guards at an animal a good deal sooner: from the door with the shortest road, of every place that takes one. False while it is not known how soon they are there now. */
export function stationHelps(isle: Isle, area: Area, pen: number): boolean {
  const now = soonIn(isle, area, pen) ?? soonIn(isle, area, pen, true), by = comesOf(isle, area.id, pen)
  if (!now) return false
  let of = helped.get(area)
  if (!of) helped.set(area, (of = new Map()))
  const key = `${pen}:${JSON.stringify(by)}`
  let is = of.get(key)
  if (is === undefined) {
    const from = roadsTo(fieldOf(area), pen, by), doors = TURNS.flatMap((turn) => fitCorners(area, { building: true }, turn).map((corner) => endsOf(corner, BUILDING_SIDE, turn).front)).filter((c) => c >= 0)
    of.set(key, (is = doors.some((c) => now.seconds - from[squareAt(cellMiddle(c))]! > SOONER)))
  }
  return is
}

/** Whom the truck of a house reaches, the soonest first: what its card says. Those of whom it is not known yet are left out. */
export const reachedBy = (isle: Isle, id: HeartId, building: number): readonly { readonly pen: number; readonly seconds: number }[] => {
  const area = areaOf(isle, id)!
  return canLeave(area).filter((pen) => soonIn(isle, area, pen)).map((pen) => ({ pen, seconds: guardsFrom(fieldOf(area), pen, comesOf(isle, id, pen), building) })).filter((x) => Number.isFinite(x.seconds)).sort((a, b) => a.seconds - b.seconds)
}

/** The road of the truck that is first at an animal, in a zone as it would be built, metres of the zone: none while it is not known where the animal is found. */
export function firstRoad(isle: Isle, id: HeartId, after: Area, pen: number): readonly Spot[] {
  const area = areaOf(isle, id)!, field = fieldOf(area), then = fieldOf(after), road = comesOf(isle, id, pen)
  if (!soonIn(isle, area, pen)) return []
  const { building } = guardsWith(field, then, pen, road)
  return building < 0 ? [] : roadOf(field, then, pen, road, building)
}
