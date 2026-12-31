/**
 * How soon guards are at an animal, known by day (2026-12-31): the very number the control screen opens with, the escape that will come played on by its own rules (ahead.ts) on the ground as it is built, or as it would be with a
 * station more. Two players paid $10.7M and $9.2M for stations to have guards there in half the time, and it took 32 and 30 seconds where it had been 27: no place had said a word of seconds before the next alarm.
 */
import type { FbPark } from '../frontback/park.ts'
import { breakOf } from '../running/unrest.ts'
import { ifSent, meets, trackOf, type Track } from './ahead.ts'
import { leadsOut } from './cases.ts'
import { answeredBy, startEscape } from './escape.ts'
import { TEAM } from '../data/control.ts'
import { groundOf, secondsToAll, truckTo, wayTo, type Spot } from './ground.ts'
import type { Beast, Case, Escape, Unit } from './state.ts'

/** Whose truck is there first, in how many seconds; Infinity where none can come. `outruns`: a road leads there, but it runs, and is gone before any of them has it: "No road for guards" was said of such a one (6 of 194 that the Threat window named, 2026-12-31). */
export interface Soon { readonly seconds: number; readonly building: number; readonly outruns?: true }
/** What is known by day of the next alarm, whoever it is: the number it is played by (where the people are goes by it, and what hunts goes to them), a storm, in which darts reach less far, whether he has closed the place for it, and the road of the truck that always comes, which the zoo has none of. */
export type Comes = Pick<Case, 'seed' | 'road' | 'enters' | 'empty'> & { readonly rain?: boolean; /** Once it is out: all that are. */ readonly pens?: readonly number[] }
/** The one that is out. */
export const comesAs = ({ seed, road, enters, empty, rain, pens }: Case): Comes => ({ seed, rain, pens, ...(road === undefined ? {} : { road }), ...(enters === undefined ? {} : { enters }), ...(empty ? { empty } : {}) })

interface Alarm { readonly e: Escape; readonly b: Beast; readonly teams: Unit[]; readonly soon: Soon[] }
const alarms = new WeakMap<FbPark, Map<string, Alarm>>()
const keyOf = (pen: number, { seed, road, enters, empty, rain, pens = [pen] }: Comes): string => [pen, seed, road, enters, empty, rain === true, pens.join('+')].join()
/** The alarm of one animal, as its first tick has it. Its people are looked for over all the paths, up to a tenth of a second: so it is worked out once for a ground, and each of its trucks after it, one a frame (`worksOutAt`). */
function alarmOf(field: FbPark, pen: number, comes: Comes): Alarm {
  let of = alarms.get(field)
  if (!of) alarms.set(field, (of = new Map()))
  const key = keyOf(pen, comes)
  let a = of.get(key)
  if (!a) { const { rain, pens = [pen], ...more } = comes, e = startEscape(field, { ...breakOf(field, pens, comes.seed, rain), ...more }); of.set(key, (a = { e, b: e.beasts.find((b) => b.pen === pen)!, teams: e.units.filter((u) => u.kind === 'team'), soon: [] })) }
  return a
}
const goesOn = ({ e, b, teams, soon }: Alarm): boolean => { const u = teams[soon.length]; if (u) soon.push({ building: u.building, seconds: ifSent(e, u, b) }); return u !== undefined }
const known = (field: FbPark, pen: number, comes: Comes): Alarm | null => { const a = alarms.get(field)?.get(keyOf(pen, comes)); return a && a.soon.length === a.teams.length ? a : null }
export const isKnown = (field: FbPark, pen: number, comes: Comes): boolean => known(field, pen, comes) !== null

const whole = (field: FbPark, pen: number, comes: Comes): Alarm => { const a = alarmOf(field, pen, comes); while (goesOn(a)); return a }
const NONE: Soon = { seconds: Infinity, building: -1 }
const first = (all: readonly Soon[]): Soon => all.reduce((p, q) => (q.seconds < p.seconds ? q : p), NONE)
const firstOf = ({ e, b, teams, soon }: Alarm): Soon => {
  const it = first(soon)
  return it.building < 0 && b.wild.nature === 'runner' && teams.some((u) => wayTo(e.ground, 'truck', u.at, truckTo(e.ground, b.at, u.at)).length > 0) ? { ...it, outruns: true } : it
}
export const guardsIn = (field: FbPark, pen: number, comes: Comes): Soon => firstOf(whole(field, pen, comes))
/** The same, or null while it is not worked out yet (`worksOut`): for whatever is drawn. */
export const soonAt = (field: FbPark, pen: number, comes: Comes): Soon | null => { const a = known(field, pen, comes); return a && firstOf(a) }
/** The seconds as they are said; null where there is nothing to say of them: they are not known yet, or it outruns whoever comes. */
export const saysOf = (soon: Soon | null): number | null => (soon === null || soon.outruns ? null : soon.seconds)
/** Works out a piece of the first of these that is not known yet: a tenth of a second at the most. False once all of them are. */
export function worksOutAt(field: FbPark, pens: readonly number[], comes: (pen: number) => Comes): boolean {
  const next = pens.find((pen) => !isKnown(field, pen, comes(pen)) && field.pens.some((p) => p.id === pen) && leadsOut(field, pen))
  if (next === undefined) return false
  const had = alarms.get(field)?.has(keyOf(next, comes(next))), a = alarmOf(field, next, comes(next))
  if (had) goesOn(a)
  return true
}
/** The same of the truck of one house alone. */
export const guardsFrom = (field: FbPark, pen: number, comes: Comes, building: number): number => whole(field, pen, comes).soon.find((s) => s.building === building)?.seconds ?? Infinity

const tracks = new WeakMap<Escape, Track>()
/** The same with the ground built otherwise: `after`, on which the animal goes as on `field`. `only`: of that house's truck alone. Whoever stands where he stood is there as soon as before. */
export function guardsWith(field: FbPark, after: FbPark, pen: number, comes: Comes, only?: number): Soon {
  const { e, b, teams, soon } = whole(field, pen, comes), ground = groundOf(after), then: Escape = { ...e, park: after, ground, closed: ground }
  return first(answeredBy(after, b.out, e.case).filter((u) => u.kind === 'team' && (only === undefined || u.building === only)).map((u): Soon => {
    const was = teams.findIndex((x) => x.building === u.building && x.post.x === u.post.x && x.post.y === u.post.y)
    if (was >= 0) return soon[was]!
    // One that runs keeps off whatever it sees of ours, and minds nobody else.
    if (b.wild.nature === 'runner') { const units = answeredBy(after, b.out, e.case); return { building: u.building, seconds: ifSent({ ...then, guests: [], units }, units[u.id]!, b) } }
    let track = tracks.get(e)
    if (!track) tracks.set(e, (track = trackOf(e, b)))
    return { building: u.building, seconds: meets(then, u, b, track) }
  }))
}
/** Seconds of road from every square of the ground to where an animal is found (ground.ts `secondsToAll`): to choose places for a station by, before one of them is worked out whole. */
export function roadsTo(field: FbPark, pen: number, comes: Comes): Float32Array {
  const { e, b } = alarmOf(field, pen, comes)
  let of = roads.get(e)
  if (!of) roads.set(e, (of = secondsToAll(e.ground, 'truck', b.at, TEAM.truck)))
  return of
}
const roads = new WeakMap<Escape, Float32Array>()
/** The road a house's truck takes to an animal that is found as on `field`, on the ground as it is built on `after`: metres of the ground, the house's door first. */
export function roadOf(field: FbPark, after: FbPark, pen: number, comes: Comes, building: number): readonly Spot[] {
  const { e, b } = alarmOf(field, pen, comes), u = answeredBy(after, b.out, e.case).find((x) => x.kind === 'team' && x.building === building), ground = groundOf(after)
  return u ? [u.at, ...wayTo(ground, 'truck', u.at, truckTo(ground, b.at, u.at))] : []
}
