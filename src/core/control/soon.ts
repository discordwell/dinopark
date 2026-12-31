/**
 * How soon guards are at an animal, known by day (2026-12-31): the very number the control screen opens with, worked out by the escape's own rules on the ground as it is built, or as it would be with a station more. Two
 * players paid $10.7M and $9.2M for stations to have guards there in half the time, and it took 32 and 30 seconds where it had been 27: no place had said a word of seconds before the next alarm.
 */
import type { FbPark } from '../frontback/park.ts'
import { leadsOut } from './cases.ts'
import { secondsTo } from './crew.ts'
import { answeredBy, startEscape } from './escape.ts'
import { TEAM } from '../data/control.ts'
import { groundOf, footing, secondsToAll, wayTo, type Spot } from './ground.ts'
import type { Escape } from './state.ts'

/** Whose truck is there first, in how many seconds; Infinity where none can come. */
export interface Soon { readonly seconds: number; readonly building: number }

const alarms = new WeakMap<FbPark, Map<string, Escape>>()
const keyOf = (pen: number, road: number | undefined, rain: boolean): string => `${pen}:${road ?? 'zoo'}:${rain}`
/**
 * The alarm of one animal, as its first tick has it, with nobody in the park. Where a quiet one or a runner is by the time it is missed is looked for over all the paths, up to a tenth of a second for one animal: so it is
 * worked out once for a ground (`isKnown`), a pen a frame.
 */
function alarmOf(field: FbPark, pen: number, road: number | undefined, rain: boolean): Escape {
  let of = alarms.get(field)
  if (!of) alarms.set(field, (of = new Map()))
  const key = keyOf(pen, road, rain)
  let e = of.get(key)
  if (!e) of.set(key, (e = startEscape(field, { kind: 'first', pens: [pen], rain, seed: 0, empty: true, ...(road === undefined ? {} : { road }) })))
  return e
}
export const isKnown = (field: FbPark, pen: number, road: number | undefined, rain = false): boolean => alarms.get(field)?.has(keyOf(pen, road, rain)) === true

const soons = new WeakMap<Escape, readonly Soon[]>()
const teamsAt = (e: Escape): readonly Soon[] => {
  let all = soons.get(e)
  if (!all) soons.set(e, (all = e.units.filter((u) => u.kind === 'team').map((u) => ({ building: u.building, seconds: secondsTo(e, u, e.beasts[0]!) })).sort((a, b) => a.seconds - b.seconds)))
  return all
}
const NONE: Soon = { seconds: Infinity, building: -1 }
/** `road`: seconds the truck that always comes is off (Case.road): absent in the zoo. `rain`: it is a storm that lets it out, and darts reach less far in it. */
export const guardsIn = (field: FbPark, pen: number, road: number | undefined, rain = false): Soon => teamsAt(alarmOf(field, pen, road, rain))[0] ?? NONE
/** The same, or null while it is not worked out yet (`worksOut`): for whatever is drawn. */
export const soonAt = (field: FbPark, pen: number, road: number | undefined, rain = false): Soon | null => (isKnown(field, pen, road, rain) ? guardsIn(field, pen, road, rain) : null)
/** Works out the first of these that is not known yet: a tenth of a second at the most. False once all of them are. */
export function worksOutAt(field: FbPark, pens: readonly number[], road: number | undefined, rain = false): boolean {
  const next = pens.find((pen) => !isKnown(field, pen, road, rain) && field.pens.some((p) => p.id === pen) && leadsOut(field, pen))
  if (next !== undefined) guardsIn(field, next, road, rain)
  return next !== undefined
}
/** The same of the truck of one house alone. */
export const guardsFrom = (field: FbPark, pen: number, road: number | undefined, building: number): number => teamsAt(alarmOf(field, pen, road, false)).find((s) => s.building === building)?.seconds ?? Infinity
/** The same with the ground built otherwise: `after`, on which the animal is where it is found on `field`. `only`: of that house's truck alone. */
export function guardsWith(field: FbPark, after: FbPark, pen: number, road: number | undefined, only?: number): Soon {
  const e = alarmOf(field, pen, road, false), then: Escape = { ...e, park: after, ground: groundOf(after), units: answeredBy(after, e.beasts[0]!.out, e.case) }
  return then.units.filter((u) => u.kind === 'team' && (only === undefined || u.building === only)).map((u): Soon => ({ building: u.building, seconds: secondsTo(then, u, e.beasts[0]!) })).sort((a, b) => a.seconds - b.seconds)[0] ?? NONE
}
/** Seconds of road from every square of the ground to where an animal is found (ground.ts `secondsToAll`): to choose places for a station by, before one of them is worked out whole. */
export function roadsTo(field: FbPark, pen: number, road: number | undefined): Float32Array {
  const e = alarmOf(field, pen, road, false)
  let of = roads.get(e)
  if (!of) roads.set(e, (of = secondsToAll(e.ground, 'truck', e.beasts[0]!.at, TEAM.truck)))
  return of
}
const roads = new WeakMap<Escape, Float32Array>()
/** The road a house's truck takes to an animal that is found as on `field`, on the ground as it is built on `after`: metres of the ground, the house's door first. */
export function roadOf(field: FbPark, after: FbPark, pen: number, road: number | undefined, building: number): readonly Spot[] {
  const e = alarmOf(field, pen, road, false), u = answeredBy(after, e.beasts[0]!.out, e.case).find((x) => x.kind === 'team' && x.building === building), ground = groundOf(after)
  return u ? [u.at, ...wayTo(ground, 'truck', u.at, footing(ground, 'truck', e.beasts[0]!.at))] : []
}
