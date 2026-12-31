/**
 * How soon guards are at an animal, known by day (2026-12-31): the very number the control screen opens with, worked out by the escape's own rules on the ground as it is built, or as it would be with a station more. Two
 * players paid $10.7M and $9.2M for stations to have guards there in half the time, and it took 32 and 30 seconds where it had been 27: no place had said a word of seconds before the next alarm.
 */
import type { FbPark } from '../frontback/park.ts'
import { secondsTo } from './crew.ts'
import { answeredBy, startEscape } from './escape.ts'
import { groundOf, footing, wayTo, type Spot } from './ground.ts'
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
/** The same of the truck of one house alone. */
export const guardsFrom = (field: FbPark, pen: number, road: number | undefined, building: number): number => teamsAt(alarmOf(field, pen, road, false)).find((s) => s.building === building)?.seconds ?? Infinity
/** The same with the ground built otherwise: `after`, on which the animal is where it is found on `field`. `only`: of that house's truck alone. */
export function guardsWith(field: FbPark, after: FbPark, pen: number, road: number | undefined, only?: number): Soon {
  const e = alarmOf(field, pen, road, false), then: Escape = { ...e, park: after, ground: groundOf(after), units: answeredBy(after, e.beasts[0]!.out, e.case) }
  return then.units.filter((u) => u.kind === 'team' && (only === undefined || u.building === only)).map((u): Soon => ({ building: u.building, seconds: secondsTo(then, u, e.beasts[0]!) })).sort((a, b) => a.seconds - b.seconds)[0] ?? NONE
}
/** The road the truck that is there first takes, metres of the ground, its house's door first. */
export function roadOf(field: FbPark, pen: number, road: number | undefined, building: number): readonly Spot[] {
  const e = alarmOf(field, pen, road, false), u = e.units.find((x) => x.kind === 'team' && x.building === building), b = e.beasts[0]!
  return u ? [u.at, ...wayTo(e.ground, 'truck', u.at, footing(e.ground, 'truck', b.at))] : []
}
