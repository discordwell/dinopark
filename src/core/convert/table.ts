/** The one table of the conversion: what the night makes of every kind of the day, and in what it still falls short of that (kinds.ts). */
import { nightOfPiece } from '../data/houses/hearts/index.ts'
import { SCENERY_KINDS, type SceneryKind } from '../data/scenery.ts'
import type { Conversion, ConvertedPark, Day, DayId, DayThing, NightForm, NightThing, Owes, Step } from './kinds.ts'
import { thingsOf } from './day.ts'

const owes = (step: Step, how: Owes['how'], why: string, part?: string): Owes => ({ step, how, why, ...(part === undefined ? {} : { part }) })
/** The same of a share of them at the most: a little over the worst of 477 zones (2026-12-29). */
const some = (most: number, step: Step, how: Owes['how'], why: string): Owes => ({ ...owes(step, how, why), most })
const byDay = (...faults: readonly Owes[]) => (): NightForm => ({ stands: 'as by day', owes: faults })
/** Laid yet by the old way (frontback/night.ts, breach/, land/place/), which reads the park itself. */
const theOldWay = (...faults: readonly Owes[]) => (): NightForm => ({ stands: 'the old way', owes: faults })
/** A house: with its rooms where they are written (data/houses/hearts), or as a body; what has no rooms by day either stands as it is. */
const house = (...faults: readonly Owes[]) => (is: { readonly key: string; readonly what: string; readonly walls: string }): NightForm =>
  ({ stands: nightOfPiece(is) !== undefined ? 'with an inside' : is.walls === 'rooms' ? 'as a block' : 'as by day', owes: faults })

const givesWay = some(0.15, 'the staff ways', 'missing', 'it gives way to a trench, its stairs or a court'), ROLLS = 'the ground under it lies higher or lower than by day'
const onTheGround = owes('the one ground', 'anew', ROLLS, 'height')
const garden = byDay(onTheGround)

export const CONVERSION: Conversion = {
  ...(Object.fromEntries(SCENERY_KINDS.map((k) => [`garden.${k}`, garden])) as { readonly [K in SceneryKind as `garden.${K}`]: typeof garden }),
  line: byDay(), passing: byDay(), glass: byDay(),
  coaster: byDay(owes('what is left out', 'anew', 'its rails stand on trestles of the night\'s own, and not on the posts of the day', 'posts')),
  'heart.strip': house(), 'heart.hotel': house(), 'heart.barn': house(), 'heart.treats': house(), 'heart.rideYard': house(), 'heart.lodge': house(), 'heart.jeepYard': house(), 'heart.gunRoom': house(), 'heart.gorge': house(),
  'heart.nestHouse': house(), 'heart.incubator': house(), 'heart.nursery': house(), 'heart.silo': house(), resort: house(), nursery: house(),
  mast: house(), lookout: house(), crag: house(some(0.15, 'what is left out', 'missing', 'one on another thing\'s ground')), net: house(owes('what is left out', 'missing', 'nobody is told where it hung')),
  yard: byDay(), halt: byDay(), arch: byDay(), visitorCenter: theOldWay(),
  trail: byDay(), lamp: byDay(givesWay), beside: byDay(givesWay),
  clump: byDay(givesWay),
  tree: ({ built }) => (built === true ? theOldWay(owes('what is left out', 'missing', 'a way or a range of his lies on its square, and the handover has none there')) : byDay(givesWay, some(0.1, 'the one ground', 'moved', 'it steps aside for a bank')))(),
  walk: theOldWay(
    some(0.35, 'the walk', 'moved', 'a line is searched over its squares and rounded'), some(0.1, 'the walk', 'missing', 'the line ends short of it, or turns back'),
    owes('the staff ways', 'anew', 'a footbridge over a trench or the river'), onTheGround, owes('the flowers', 'missing', 'nobody hands them over', 'flowers')),
  staff: theOldWay(owes('the staff ways', 'anew', 'an open trench'), some(0.1, 'the staff ways', 'missing', 'a square alone makes no line, and a net that touches no walk of his is taken for open ground')),
  keepersDoor: theOldWay(owes('the staff ways', 'missing', 'the night gives this pen no way below'), owes('the staff ways', 'moved', 'something bars it there, and it is hung elsewhere along the fence')),
  pen: theOldWay(
    owes('the pens', 'anew', 'the look he gave its fence is lost', 'fence'), owes('the pens', 'anew', 'planted by the land, and not as by day', 'inside'), owes('the pens', 'missing', 'where the pen broke its gate is not drawn', 'gate'), owes('the pens', 'anew', 'its fence is drawn lying and stops him all the same', 'fence drawn down'),
    owes('the pens', 'anew', 'boards along the fence in place of the one over the gate', 'board'), owes('the pens', 'anew', 'a feeding deck in place of his platform or tower', 'platform'), owes('the pens', 'missing', 'a pen without guests has no platform', 'platform')),
  emptyPen: theOldWay(owes('what is left out', 'missing', 'only those whose animal broke out are handed over')),
  station: theOldWay(owes('the houses', 'moved', 'it stands on the square beside its door')),
  control: theOldWay(owes('the houses', 'moved', 'it stands on the square beside its door'), owes('the houses', 'missing', 'taken out of a zone he comes to by road')),
  shelter: theOldWay(owes('the houses', 'moved', 'it stands on the square beside its door'), owes('the houses', 'missing', 'taken out of a zone he comes to by road')),
  range: theOldWay(owes('what is left out', 'missing', 'nobody lives on it, or it is a length by its gate, its corner or a house', 'fence'), owes('what is left out', 'missing', 'nobody hands it over', 'gate'), owes('what is left out', 'missing', 'nobody hands it over', 'platform')),
  crate: theOldWay(owes('what is left out', 'missing', 'nobody hands it over')),
  river: theOldWay(owes('the one ground', 'anew', 'a bed of five metres where the day has twenty of water'), some(0.3, 'the one ground', 'missing', 'the bed goes round it')),
  ridge: theOldWay(owes('the one ground', 'anew', 'a hill of earth where the day has rock'), owes('the one ground', 'missing', 'the hill lies beside it')),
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
