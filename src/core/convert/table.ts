/** The one table of the conversion: what the night makes of every kind of the day, and in what it still falls short of that (kinds.ts). */
import { nightOfPiece } from '../data/houses/hearts/index.ts'
import { SCENERY_KINDS, type SceneryKind } from '../data/scenery.ts'
import type { Conversion, ConvertedPark, Day, DayId, DayThing, NightForm, NightThing, Owes, Step } from './kinds.ts'
import { thingsOf } from './day.ts'

const owes = (step: Step, how: Owes['how'], why: string, part?: string): Owes => ({ step, how, why, ...(part === undefined ? {} : { part }) })
/** The same of so many in a zone at the most, and of no larger a share of them: the worst of 473 zones (`node tools/areas/nightGround.ts --things`, islands 1 to 72 as the players of 309 build them, 2026-12-30); a share is asked where they are more than four. They go down and never up. */
const some = (most: readonly [number, number], step: Step, how: Owes['how'], why: string): Owes => ({ ...owes(step, how, why), most })
const byDay = (...faults: readonly Owes[]) => (): NightForm => ({ stands: 'as by day', owes: faults })
/** Laid yet by the old way (frontback/night.ts, breach/, land/place/), which reads the park itself. */
const theOldWay = (...faults: readonly Owes[]) => (): NightForm => ({ stands: 'the old way', owes: faults })
/** A house: with its rooms where they are written (data/houses/hearts), or as a body; what has no rooms by day either stands as it is. */
const house = (...faults: readonly Owes[]) => (is: { readonly key: string; readonly what: string; readonly walls: string }): NightForm =>
  ({ stands: nightOfPiece(is) !== undefined ? 'with an inside' : is.walls === 'rooms' ? 'as a block' : 'as by day', owes: faults })

const givesWay = (many: number, share: number): Owes => some([many, share], 'the staff ways', 'missing', 'it gives way to a ramp, a door or a gate'), ROLLS = 'the ground under it lies higher or lower than by day'
const onTheGround = owes('the one ground', 'anew', ROLLS, 'height')
const garden = byDay(onTheGround)

export const CONVERSION: Conversion = {
  ...(Object.fromEntries(SCENERY_KINDS.map((k) => [`garden.${k}`, garden])) as { readonly [K in SceneryKind as `garden.${K}`]: typeof garden }),
  line: byDay(), passing: byDay(), glass: byDay(),
  coaster: byDay(owes('what is left out', 'anew', 'its rails stand on trestles of the night\'s own, and not on the posts of the day', 'posts')),
  'heart.strip': house(), 'heart.hotel': house(), 'heart.barn': house(), 'heart.treats': house(), 'heart.rideYard': house(), 'heart.lodge': house(), 'heart.jeepYard': house(), 'heart.gunRoom': house(), 'heart.gorge': house(),
  'heart.nestHouse': house(), 'heart.incubator': house(), 'heart.nursery': house(), 'heart.silo': house(), resort: house(), nursery: house(),
  mast: house(), lookout: house(), crag: house(some([2, 1], 'what is left out', 'missing', 'one on another thing\'s ground')), net: house(owes('what is left out', 'missing', 'nobody is told where it hung')),
  yard: byDay(), halt: byDay(), arch: byDay(), visitorCenter: theOldWay(),
  trail: byDay(), lamp: byDay(givesWay(4, 1)), beside: byDay(givesWay(12, 0.09)),
  clump: byDay(),
  tree: ({ built }) => (built === 'on a walk' ? theOldWay() : built === 'by a staff way' ? theOldWay(owes('the staff ways', 'missing', 'nobody hands it over'))
    : built === 'on a range or under a ride' ? theOldWay(owes('what is left out', 'missing', 'nobody hands it over')) : byDay(givesWay(26, 0.25)))(),
  walk: byDay(
    owes('the staff ways', 'anew', 'a footbridge, over the river or a staff path'), onTheGround, owes('the flowers', 'missing', 'nobody hands them over', 'flowers')),
  staff: byDay(), bridge: byDay(),
  keepersDoor: theOldWay(some([4, 1], 'the staff ways', 'missing', 'the night gives this pen no way below'), some([2, 1], 'the staff ways', 'moved', 'something bars it there, and it is hung elsewhere along the fence')),
  pen: theOldWay(
    owes('the pens', 'anew', 'the look he gave its fence is lost', 'fence'), owes('the pens', 'anew', 'planted by the land, and not as by day', 'inside'), owes('the pens', 'missing', 'where the pen broke its gate is not drawn', 'gate'), owes('the pens', 'anew', 'its fence is drawn lying and stops him all the same', 'fence drawn down'),
    owes('the pens', 'anew', 'boards along the fence in place of the one over the gate', 'board'), owes('the pens', 'anew', 'a feeding deck in place of his platform or tower', 'platform'), owes('the pens', 'missing', 'a pen without guests has no platform', 'platform')),
  emptyPen: theOldWay(owes('what is left out', 'missing', 'only those whose animal broke out are handed over')),
  station: theOldWay(owes('the houses', 'moved', 'it stands on the square beside its door')),
  control: theOldWay(owes('the houses', 'moved', 'it stands on the square beside its door'), owes('the houses', 'missing', 'taken out of a zone he comes to by road')),
  shelter: theOldWay(owes('the houses', 'moved', 'it stands on the square beside its door'), owes('the houses', 'missing', 'taken out of a zone he comes to by road')),
  range: theOldWay(owes('what is left out', 'missing', 'nobody lives on it, or it is a length by its gate, its corner or a house', 'fence'), owes('what is left out', 'missing', 'nobody hands it over', 'gate'), owes('what is left out', 'missing', 'nobody hands it over', 'platform')),
  crate: theOldWay(owes('what is left out', 'missing', 'nobody hands it over')),
  river: theOldWay(owes('the one ground', 'anew', 'a bed of five metres where the day has twenty of water'), some([7, 0.78], 'the one ground', 'missing', 'the bed goes round it')),
  ridge: ({ built }) => (built ? theOldWay(owes('the one ground', 'anew', 'a hill of earth where the day has rock'), owes('what is left out', 'missing', 'nobody hands it over')) : theOldWay(owes('the one ground', 'anew', 'a hill of earth where the day has rock')))(),
}

/** What the table says of one thing. Its place is the day's. */
const formOf = (t: DayThing): NightForm => (CONVERSION[t.kind] as (is: DayThing['is']) => NightForm)(t.is)

/** A zone's day converted: each thing by its id, where it was. It never throws: what cannot be told is left lying, and `failed` says so. */
export function converted(day: Day): ConvertedPark {
  const { things: all, failed: unread } = thingsOf(day), things = new Map<DayId, NightThing>(), failed = [...unread]
  for (const t of all) {
    if (things.has(t.id)) failed.push(`${t.id}: there twice`)
    let form: NightForm | null = null
    try { form = formOf(t) } catch (e) { failed.push(`${t.id}: ${String(e)}`) }
    things.set(t.id, { ...t, form } as NightThing)
  }
  return { things, failed }
}
