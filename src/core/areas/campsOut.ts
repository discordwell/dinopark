/**
 * Who sits by the island's roads (R432; journey/camps.ts has where): two with a kettle, two who dance to a gramophone, a painter, a child with a kite and whoever holds its coat. One or two of them at a time, now here, now
 * there, always the same people. Nobody speaks of them, nothing leads to them, they cost and bring nothing: they are there to be found (R443). As the big night begins all are out whom its roads will have; after it each is there again
 * by and by, one after another, where they were. Functions of the island alone; how they are drawn and what they say is game/areas/camps.ts's.
 */
import type { Camp, CampKind, Goal, RoadKind } from '../../contract/journey.ts'
import { CAMPS, CAMP_TURNS, turnNow } from '../data/camps.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { areasOfTheNight } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import { roadSpots, thingsBy } from './roadThings.ts'
import { areaOf, waysOn, type Isle } from './state.ts'

/** The third at the kettle, once: one of the men who came home; `of`: whose mug it was, of those who fell. */
export interface ThirdMug { readonly man: string; readonly of: string | null }
/** One of them now: before whose gate, and how many times it has been out before, since the night where that has been. */
export interface CampOut { readonly kind: CampKind; readonly by: Goal; readonly at: Vec2; /** Where their bench stands, or would. */ readonly bench?: Vec2; readonly nth: number; readonly after: boolean; readonly third?: ThirdMug; /** How far the picture on the easel is (looks/brochure/still/a-easel.ts `daySheet`). */ readonly picture?: number;
  /** What he has set for them there. */
  readonly has?: readonly RoadKind[] }

/** Whether a turn is a kind's, by the island's own order. */
function turnOf(seed: number, turn: number, kind: CampKind): boolean {
  const n = CAMP_TURNS.length, first = (turn + seed) % n, { of, on } = CAMPS.alone
  return CAMP_TURNS[first] === kind || ((turn + seed) % of !== on && CAMP_TURNS[(first + 2) % n] === kind)
}
type Dated = Pick<Isle, 'seed' | 'big'>
function outOn({ seed, big }: Dated, turn: number, kind: CampKind): boolean {
  if (!big || turn + 1 < big.on) return turnOf(seed, turn, kind)
  // The one the night comes on, or could; and none of them on the first after it.
  if (big.came === null || turn + 1 <= big.came) return true
  const since = turn + 1 - big.came, back = CAMPS.back[kind]
  return since === back || (since > back && turnOf(seed, turn, kind))
}
/** The big night comes now, or could. */
const nights = (isle: Pick<Isle, 'big' | 'day'>): boolean => isle.big?.came === null && turnNow(isle) + 1 >= isle.big.on
/** The turns of a kind before this one: since the big night where that has been. */
function before(isle: Dated & Pick<Isle, 'day'>, kind: CampKind): number[] {
  const from = isle.big?.came ?? 0
  return Array.from({ length: Math.max(0, turnNow(isle) - from) }, (_, i) => from + i).filter((t) => outOn(isle, t, kind))
}
const isAfter = (isle: Pick<Isle, 'big' | 'day'>): boolean => isle.big?.came != null && turnNow(isle) >= isle.big.came

/** Where each of them has its place: where the night had them, once that has been; but none before a zone he has sold. */
export const campsAt = (isle: Isle): readonly Camp[] => (isle.camps ?? campsOf(areasOfTheNight(isle))).filter((c) => c.by === 'town' || areaOf(isle, c.by) !== undefined)
/** The island as it wakes from the big night, with their places as that night had them: whatever he builds from then on, they stay where they were. */
export const withCamps = (isle: Isle, was: Isle): Isle => ({ ...isle, camps: campsOf(areasOfTheNight(was)) })

function thirdOf({ crew, seed }: Isle): ThirdMug | undefined {
  const man = crew?.men[seed % Math.max(1, crew.men.length)]
  return man && { man: man.name, of: crew!.lost.find((l) => l.how === 'fell')?.name ?? null }
}

/** Those who are out this turn, whatever the hour. */
export function campsThis(isle: Isle): readonly CampOut[] {
  if (isle.areas.length === 0) return []
  const after = isAfter(isle)
  return campsAt(isle).filter((c) => outOn(isle, turnNow(isle), c.kind)).map(({ kind, by }) => {
    const ways = waysOn(isle), at = ways.sits(by), nth =before(isle, kind).length, third = after && kind === 'kettle' && nth === CAMPS.third ? thirdOf(isle) : undefined, set = thingsBy(isle, by)
    // As the night begins the picture is as the night finds it, however few turns the painter had.
    return { kind, by, at, bench: roadSpots(ways, by).bench, nth, after, ...(set.length ? { has: set.map((t) => t.kind) } : {}), ...(third ? { third } : {}), ...(kind === 'easel' ? { picture: nights(isle) ? PAINTED : pictureOn(nth, after) } : {}) }
  })
}

let asked: { readonly of: readonly unknown[]; readonly out: readonly CampOut[] } | null = null
/** Those who are out now. Asked every frame, and worked out again when something of the island has changed that it hangs on. */
export function campsNow(isle: Isle, hour: number): readonly CampOut[] {
  if (hour < CAMPS.hours[0] || hour >= CAMPS.hours[1]) return []
  const of = [isle.areas, turnNow(isle), isle.big, isle.bred, isle.camps, isle.crew?.men, isle.byRoad]
  if (asked === null || of.some((o, i) => o !== asked!.of[i])) asked = { of, out: campsThis(isle) }
  return asked.out
}

/** The animal is painted, all but its legs. */
const PAINTED = 3
/** How far the painter's picture is on the `nth` turn: before the night from a moon in pencil to all but done; after it what the rain left, done, and then the next one. */
function pictureOn(nth: number, after: boolean): number {
  const { every, after: left } = CAMPS.picture
  if (!after) return Math.min(PAINTED, Math.floor(nth / every))
  return nth < left - 1 ? 4 : nth === left - 1 ? 5 : Math.min(PAINTED, Math.floor((nth - left) / every))
}
/** Whether the finished picture is to hang on his wall by now, if it does not yet. */
export function pictureHangs(isle: Isle): boolean {
  const { after, hangs } = CAMPS.picture, done = isAfter(isle) && campsAt(isle).some((c) => c.kind === 'easel') ? before(isle, 'easel')[after - 1] : undefined
  return done !== undefined && turnNow(isle) - done <= hangs
}
