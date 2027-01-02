/**
 * Which areas the big night goes through (R339): the landing, where he sits, and up to three more, those he cared for most: what he
 * built, painted, named and bred there, and never what it earned. What he gave his time to comes back (the owner, 2026-12-19). Pure:
 * the same island gives the same night.
 */
import type { Dear, FieldSpec, Goal, HisHunters, HisOut, HuntersOf, Journey, Leg, RoadSpec, ShutArea } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import type { PackSpecies, ParkStray, SpeciesId } from '../../contract/park.ts'
import { areaOrder, MORNING, heartOf, kindOf, type AreaSpec, type HeartId } from '../data/areas.ts'
import { DEAR } from '../data/dear.ts'
import { HIS_HUNTERS, JOURNEY, ROAD_LIFE, WORSE } from '../data/journey.ts'
import { FIELD } from '../data/field.ts'
import { SPECIES } from '../data/species.ts'
import { attentionOf } from '../frontback/attention.ts'
import { chairIn } from '../areas/bigOne.ts'
import { kinOf } from '../areas/bred.ts'
import { areaOf, inOrder, landOf, zonesOn, type Area, type Isle } from '../areas/state.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { penId } from '../ids.ts'
import { ratingOf } from '../areas/reading.ts'
import { saddlesOf } from '../areas/ride.ts'
import { builtKinds } from '../breach/ownFolk.ts'
import { campsOn } from './camps.ts'
import { thingsFor } from './roadThings.ts'
import { goesBy, placeOnIsle, waysFor } from './place.ts'
import { metresOf } from './roadLine.ts'
import { roadPairs } from '../breach/hisHunters.ts'
import { asItBegins, hisHunters, legNumber, onSale } from './hunters.ts'

/** How much of the player is in an area (JOURNEY.cares). */
export function caredFor(isle: Pick<Isle, 'bred'>, a: Area): number {
  const C = JOURNEY.cares
  const pens = a.site.pens.reduce((n, p) => n + C.pen + (p.named ? C.named : 0) + (p.coat || p.look ? C.painted : 0) + (kinOf(isle.bred, p.who)?.of ? C.bred : 0)
    + (p.zoo ? C.zoo : 0) + (p.tower ? C.tower : 0) + C.attention * attentionOf(a.site.attention[p.id]), 0)
  const young = (a.brood?.young.length ?? 0) + (a.brood?.clutches.length ?? 0)
  const grounds = a.resorts.filter((r) => !r.given).length * C.resort + a.ranges.filter((r) => r.prey || r.pack).length * C.range + (a.ride ? C.ride : 0)
  const fun = (a.site.lines?.length ?? 0) * C.line + (a.site.coasters?.length ?? 0) * C.coaster + Math.min(C.decorMost, (a.site.decor?.length ?? 0) * C.decor)
  return pens + young * C.bred + grounds + fun
}

/** R381: whom of an area's animals he has done most for: named, painted, bred, brought from the zoo, given a tower, his attention, or its head on the front of a train; of two as dear the one he had first. */
export function dearestIn(isle: Pick<Isle, 'bred'>, a: Area): Dear | undefined {
  const p = dearestPen(isle, a)
  return p === undefined ? undefined : asDear(p)
}
const asDear = (p: Area['site']['pens'][number]): Dear => ({ species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}), ...(p.carer === undefined ? {} : { carer: p.carer }) })
/** How much he has done for one of an area's animals. */
function doneFor(isle: Pick<Isle, 'bred'>, a: Area): (p: Area['site']['pens'][number]) => number {
  const C = JOURNEY.cares, heads = new Set((a.site.coasters ?? []).flatMap((c) => (c.head === undefined ? [] : [c.head.pen])))
  return (p) => (p.named ? C.named : 0) + (p.coat || p.look ? C.painted : 0) + (kinOf(isle.bred, p.who)?.of ? C.bred : 0) + (p.zoo ? C.zoo : 0) + (p.tower ? C.tower : 0) + (heads.has(p.id) ? C.painted : 0) + C.attention * attentionOf(a.site.attention[p.id])
}
function dearestPen(isle: Pick<Isle, 'bred'>, a: Area, of: readonly Area['site']['pens'][number][] = a.site.pens): Area['site']['pens'][number] | undefined {
  const much = doneFor(isle, a)
  return of.reduce<{ readonly p: Area['site']['pens'][number]; readonly much: number } | null>((m, p) => (m === null || much(p) > m.much + 1e-9 ? { p, much: much(p) } : m), null)?.p
}
/** Whether one of his can come to a fence on the road he is going out on: once in a night, and in a long one with another once half of it is behind him; not on his first. */
function comesOn(j: Journey): boolean {
  const nth = j.seen.length, had = j.met?.length ?? 0
  return nth >= DEAR.from && (had === 0 || (had === 1 && j.areas.length >= DEAR.twice && 2 * nth >= j.areas.length))
}
/** Whoever of a zone he has seen to can come to its fence: none that hunts, for it has been after him; nor one that is dead, that he has shot at or that somebody rode away on (R434); nor, of the area his chair is in, one of the opening's kind, which has the last road. */
const canCome = (j: Journey, a: Area): Area['site']['pens'] => {
  const left = j.past.find((p) => p.area === a.id), not = new Set([...(left?.dead ?? []).map((d) => d.home), ...(left?.struck ?? []), ...(j.rode?.area === a.id ? [j.rode.pen] : [])])
  return a.site.pens.filter((p) => { const { role } = SPECIES[p.species].breach; return !not.has(p.id) && role.kind !== 'fodder' && !(role.kind === 'large' && role.attack === 'hunt') && !(a.id === j.areas[0] && p.species === j.big?.species) })
}
/**
 * The entrances that stand shut by the road from the area he is in to `to`. Since every zone with an animal in it is the night's: those the road goes by on his map that he has seen to, or that the night does not go through, of which the
 * first with a good place stands there and no other (road.ts): before the rest the one behind which whoever he has done most for can come to him, then the one he goes by on most arms. In a night from before that: each area that is not
 * the night's, with the animal that will come to its fence, unless it has tonight.
 */
function shutOn(isle: Pick<Isle, 'areas' | 'bred'>, j: Journey, to: readonly Goal[]): readonly ShutArea[] {
  if (j.seenTo !== true) return j.owns.filter((id) => !j.areas.includes(id)).flatMap((area) => { const a = areaOf(isle, area), dear = a === undefined || j.met?.includes(area) === true ? undefined : dearestIn(isle, a); return [{ area, ...(dear === undefined ? {} : { dear }) }] })
  const from = j.seen.at(-1)!, road = { from, to, zones: j.zones }, comes = comesOn(j)
  return j.owns.filter((id) => id !== from && (j.done.includes(id) || !j.areas.includes(id))).flatMap((area) => {
    const arms = goesBy(road, area).length, a = areaOf(isle, area), lives = a !== undefined && j.done.includes(area) ? dearestPen(isle, a, canCome(j, a)) : undefined, its = comes && j.met?.includes(area) !== true ? lives : undefined
    // He takes one arm, nobody knows which: one behind an entrance on every arm counts for as much more as he is likelier to come by it.
    return arms === 0 ? [] : [{ arms, worth: its === undefined ? 0 : arms * (1 + doneFor(isle, a!)(its)), one: { area, near: true as const, ...(its === undefined ? {} : { dear: asDear(its) }), ...(lives !== undefined && SPECIES[lives.species].breach.role.kind === 'flock' ? { small: true as const } : {}) } }]
  }).sort((p, q) => q.worth - p.worth || q.arms - p.arms).map(({ one }) => one)
}

/**
 * Whether a night can go to an area: by its animals and not by its kind, for he may keep some in a resort, and a resort with none has no hall. One way down is enough, a pen's hatch or, where they run in herds, that of the house: he goes
 * down and comes up by it, for a door is bolted behind him only where two others are left (breach/roomDoors.ts). (Till 2026-12-28 a hall wanted two, and a zone more than one square.)
 */
export const nightGoesTo = (a: Area): boolean => a.site.pens.length > 0 || (heartOf(a).pieces.length > 0 && a.ranges.some((r) => r.prey || r.pack))
/** The areas of the night: the one his chair is in first, then every other in which animals live (R449), those he cared for most before the rest; of two as dear, the one that is nearer it in the island's own order. */
export function areasOfTheNight(isle: Isle): readonly HeartId[] {
  const first = chairIn(isle)
  const rest = isle.areas.filter((a) => a.id !== first && nightGoesTo(a))
    .map((a) => ({ id: a.id, dear: caredFor(isle, a) }))
    .sort((a, b) => b.dear - a.dear || areaOrder(a.id) - areaOrder(b.id))
  return [first, ...rest.map((a) => a.id)]
}

/** What he called his zones, where he did. */
function namesOf(isle: Pick<Isle, 'areas'>): Pick<Journey, 'names'> {
  const named = isle.areas.flatMap((a) => (a.name === undefined ? [] : [[a.id, a.name] as const]))
  return named.length === 0 ? {} : { names: Object.fromEntries(named) }
}

/** The journey as the night begins: in the first of its areas, nothing done. */
export function startJourney(isle: Isle): Journey {
  const areas = areasOfTheNight(isle), on = Math.round(isle.guests), had = HIS_HUNTERS.on ? asItBegins(isle) : undefined, rode = FIELD.on ? takenBy(isle, areas) : undefined
  return { seenTo: true, opens: 'shutters', small: true, ...(rode === undefined ? {} : { rode }), ...(on > 0 ? { guests: { on, out: on - Math.round(on * MORNING.guests) } } : {}), ...(had === undefined ? {} : { hunters: had }), areas, owns: isle.areas.map((a) => a.id), ...namesOf(isle), zones: zonesOn(isle), seen: [areas[0]!], done: [], leg: { kind: 'area', area: areas[0]!, ...(had === undefined ? {} : { had }) }, before: 0 as Tick, past: [] }
}

/** Where he can still go from an area: those whose halls have not sounded; with none left, the town. */
export function goalsOf(j: Journey): readonly Goal[] {
  const left = j.areas.filter((a) => !j.done.includes(a))
  return left.length === 0 ? ['town'] : left
}

/** Of those the ones the road out of an area goes to: where they are more than it has arms for, the nearest by the island's roads, in the order the night has them in. */
function armsFrom(j: Journey, from: HeartId): readonly Goal[] {
  const left = goalsOf(j)
  if (left.length <= JOURNEY.arms) return left
  const ways = waysFor({ from, to: left, zones: j.zones }), far = new Map(left.map((g) => [g, metresOf(ways.between(from, g))]))
  const near = [...left].sort((a, b) => far.get(a)! - far.get(b)! || left.indexOf(a) - left.indexOf(b)).slice(0, JOURNEY.arms)
  return left.filter((g) => near.includes(g))
}

/** Whether every area's sensor is torn out: the town's gate stands open. */
export const allDone = (j: Journey): boolean => j.areas.every((a) => j.done.includes(a))

/** How far the night has gone by the `nth` of its `of` areas, 0 (the landing) to 3 (R341): one more with each in a night of four; one of more takes the whole of itself over it, so that the last is as late as it was. */
export const stageOf = (nth: number, of: number): number => (of <= 4 ? Math.min(3, nth) : Math.min(3, Math.ceil((3 * nth) / (of - 1))))
/** The same by the time he comes into the next area. */
export const lateness = (j: Journey): number => stageOf(j.seen.length - 1, j.areas.length)

/** How far an area has gone by the time he comes to it, the night being at that stage (`stageOf`): 0 as it was, 1 hurt, 2 lost, 3 theirs. */
export function gone(isle: Pick<Isle, 'areas'>, area: HeartId, stage: number): 0 | 1 | 2 | 3 {
  if (stage <= 0) return 0
  const a = areaOf(isle, area), safe = a === undefined ? 5 : ratingOf(a)
  return Math.max(1, Math.min(3, stage + (safe < WORSE.unsafe ? 1 : safe >= WORSE.safe ? -1 : 0))) as 1 | 2 | 3
}

const hunterOf = (s: SpeciesId | undefined): PackSpecies[] => (s === 'velociraptor' || s === 'dilophosaurus' ? [s] : [])

/** The kinds of the island's own that hunt in pairs, the commonest first; raptors where it has none (the wild ones, R343). */
export function huntersOnIsle(isle: Pick<Isle, 'areas'>): readonly PackSpecies[] {
  const n = new Map<PackSpecies, number>()
  for (const a of isle.areas) for (const s of [...a.site.pens.flatMap((p) => hunterOf(p.species)), ...a.ranges.flatMap((r) => hunterOf(r.pack?.kind))]) n.set(s, (n.get(s) ?? 0) + 1)
  const own = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([s]) => s)
  return own.length > 0 ? own : ['velociraptor']
}

/** R427: whom of his hunters the leg `leg` of the journey can have, from what the night had had of them as it was laid; undefined for a night from before that. */
export function hisOn(isle: Pick<Isle, 'areas' | 'bred' | 'seed'> & Partial<Pick<Isle, 'day'>>, j: Pick<Journey, 'areas' | 'seen' | 'hunters'>, leg: Pick<Leg, 'kind'> & { readonly area?: HeartId; readonly had?: Journey['hunters'] }): HisHunters | undefined {
  const had = leg.kind === 'area' ? leg.had : j.hunters
  return had === undefined ? undefined : hisHunters(isle, j.areas, had, leg.area ?? null, legNumber({ seen: j.seen, leg: { kind: leg.kind } as Leg }), (a) => dearestPen(isle, a)?.id, onSale({ ...isle, day: isle.day ?? 0 }), j.areas.filter((a) => !j.seen.includes(a)))
}

/** Those that got away by day, each on one of the night's roads, of which there are as many as areas. */
const lostOn = (isle: Pick<Isle, 'lost'>, j: Journey): NonNullable<Isle['lost']> => (isle.lost ?? []).filter((_, i) => i % j.areas.length === j.seen.length - 1)
export function straysOn(isle: Pick<Isle, 'lost' | 'day'>, j: Journey): readonly ParkStray[] {
  return lostOn(isle, j).map(({ key, animal: { species, name, coat, genes }, day, tries }): ParkStray =>
    ({ pen: penId(AWAY_PEN + key), here: false, name, species, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}), days: isle.day - day, tries }))
}
/**
 * R434: whoever of his that eats plants stands OUT on the board of the hall he comes from is somewhere, and that is out here: those he has done most for first. Till 2026-12-27 it went about its own pen in the area behind him and was on no
 * road. Not one that has stood before him there, nor one that is dead.
 */
function outBy(isle: Pick<Isle, 'areas' | 'bred'>, j: Journey): FieldSpec {
  const { met: _m, ...rode } = j.rode ?? {}
  return { ...(j.field === undefined ? {} : { had: j.field }), his: [...(j.rode !== undefined && rodeOn(j, j.rode.area) ? [rode as HisOut] : []), ...outOf(isle, j)] }
}
/** On which road the one that somebody rode away on is met: out of its stables, where he has just seen the trestle with no saddle on it; or, where the night does not go there, on its second. */
const rodeOn = (j: Journey, from: HeartId): boolean => (j.areas.includes(from) ? j.seen.at(-1) === from : j.seen.length === Math.min(2, j.areas.length))
/** Of those the grooms can saddle, in the first stables on the night's way where they can (where it goes through none, in his first), the one he has done most for. */
function takenBy(isle: Pick<Isle, 'areas' | 'bred'>, night: readonly HeartId[]): HisOut | undefined {
  const all = inOrder(isle).filter((a) => kindOf(a.id) === 'stables'), on = all.filter((a) => night.includes(a.id)).sort((a, b) => night.indexOf(a.id) - night.indexOf(b.id))
  return [...on, ...all].flatMap((a): HisOut[] => {
    const can = new Set(saddlesOf(a).pens), much = doneFor(isle, a), p = a.site.pens.filter((q) => can.has(q.id) && q.species !== 'gallimimus').sort((x, y) => much(y) - much(x) || x.id - y.id)[0]
    return p === undefined ? [] : [{ ...asDear(p), area: a.id, pen: p.id, saddled: true }]
  })[0]
}
function outOf(isle: Pick<Isle, 'areas' | 'bred'>, j: Journey): readonly HisOut[] {
  const left = j.past.at(-1), a = left === undefined ? undefined : areaOf(isle, left.area)
  if (left === undefined || a === undefined) return []
  const much = doneFor(isle, a), gone = new Set([...left.dead.map((d) => d.home), ...(left.seen ?? []), ...(a.id === j.rode?.area ? [j.rode.pen] : [])])
  return a.site.pens.filter((p) => left.broken.includes(p.id) && !gone.has(p.id) && ['large', 'gentle'].includes(SPECIES[p.species].breach.role.kind) && p.species !== 'tyrannosaurus').sort((p, q) => much(q) - much(p) || p.id - q.id).slice(0, FIELD.his.most).map((p): HisOut => ({ ...asDear(p), area: a.id, pen: p.id }))
}

/** A number no pen has, for one whose pen is on no road. */
const AWAY_PEN = 900

/** What large animal lives wild in the country round an area. */
const WILD_LARGE = { shore: 'stegosaurus', meadow: 'triceratops', plain: 'triceratops', cliff: 'stegosaurus', high: 'stegosaurus', forest: 'diplodocus' } as const satisfies Record<AreaSpec['land'], SpeciesId>

/** The road out of the area he is in, to every place he can still go. */
export function roadFrom(isle: Pick<Isle, 'seed' | 'areas' | 'lost' | 'day' | 'bred' | 'byRoad'>, j: Journey): RoadSpec {
  // What he has built of them stands on his land and by no road (13 "People"); but where he had set a bench for those who sat there, they sat there.
  const to = armsFrom(j, j.seen.at(-1)!), later = goalsOf(j).filter((g): g is HeartId => g !== 'town' && !to.includes(g))
  const built = builtKinds(isle.areas), camps = campsOn(j.areas, j.seen.at(-1)!, to).filter((c) => !built.includes(c.kind) || isle.byRoad?.some((t) => t.by === c.by)), things = thingsFor(isle.byRoad, camps)
  const from = j.seen.at(-1)!, shut = shutOn(isle, j, to), his = hisOn(isle, j, { kind: 'road' })
  const away = lostOn(isle, j).flatMap(({ from: at, animal: { species, name, coat, genes } }): HuntersOf[] => hunterOf(species).map((s) => ({ area: at.area, home: at.pen, species: s, n: 1, name, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}) })))
  // R418: one of the night's roads has one alone on it, the first he comes by.
  const lone = j.seen.length === 1 + isle.seed % Math.max(1, j.areas.length - 1) && !allDone(j)
  return { ...(j.names === undefined ? {} : { names: j.names }), zones: j.zones, ...(shut.length === 0 ? {} : { shut }), camps, ...(built.length === 0 ? {} : { built }), ...(things.length === 0 ? {} : { things }), seed: isle.seed * 16 + j.seen.length, from, to, ...(later.length === 0 ? {} : { later }), came: j.seen, late: lateness(j), bad: to.map((g) => (g === 'town' ? 0 : gone(isle, g, stageOf(j.seen.length, j.areas.length)))), hunters: huntersOnIsle(isle), ...(his === undefined ? {} : { pairs: roadPairs(his, away, ROAD_LIFE.pairs.most, lone) }), ...(j.big !== undefined && allDone(j) ? { big: j.big } : {}), ...(j.crossed === true ? { crossed: true as const } : {}), cars: j.cars ?? { drove: 0 }, ...(lone ? { lone: true as const } : {}), wild: WILD_LARGE[landOf(areaOf(isle, from) ?? { id: from })], strays: straysOn(isle, j), ...(FIELD.on ? { field: outBy(isle, j) } : {}) }
}
