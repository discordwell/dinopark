/**
 * Who sits by the island's roads of an evening (R432; journey/camps.ts has where): two with a kettle, two who dance to a gramophone, a painter, a child with a kite and whoever holds its coat. One or two of them on an
 * evening, now here, now there, always the same people. Nobody speaks of them, nothing leads to them, they cost and bring nothing. On the evening of the big night all are out whom its roads will have; after it each is there
 * again some days later, one after another, where they were. Functions of the island alone; how they are drawn and what they say is game/areas/camps.ts's.
 */
import type { Camp, CampKind, Goal, RoadKind } from '../../contract/journey.ts'
import { CAMPS, CAMP_TURNS } from '../data/camps.ts'
import { SITS } from '../data/landmarks.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { areasOfTheNight } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import { thingsBy } from './roadThings.ts'
import type { Isle } from './state.ts'

/** The third at the kettle, one evening: one of the men who came home; `of`: whose mug it was, of those who fell. */
export interface ThirdMug { readonly man: string; readonly of: string | null }
/** One of them now: before whose gate, and how many evenings it has been out before this one, since the night where that has been. */
export interface CampOut { readonly kind: CampKind; readonly by: Goal; readonly at: Vec2; readonly nth: number; readonly after: boolean; readonly third?: ThirdMug; /** How far the picture on the easel is (looks/brochure/still/a-easel.ts `daySheet`). */ readonly picture?: number;
  /** What he set for them, from the day after on; and what of it is new to them this evening, which one of them says. */
  readonly has?: readonly RoadKind[]; readonly told?: RoadKind }

/** Whether it is one of the evenings of a kind, by the island's own turns. */
function turnOf(seed: number, day: number, kind: CampKind): boolean {
  const n = CAMP_TURNS.length, first = (day + seed) % n
  return CAMP_TURNS[first] === kind || ((day + seed) % 3 !== CAMPS.alone && CAMP_TURNS[(first + 2) % n] === kind)
}
type Dated = Pick<Isle, 'seed' | 'big'>
/** Whether a kind is out on the evening of a day (isle.day). */
function outOn({ seed, big }: Dated, day: number, kind: CampKind): boolean {
  if (!big || day + 1 < big.on) return turnOf(seed, day, kind)
  // The evening it comes on, or could; and none of them on the first after it.
  if (big.came === null || day + 1 <= big.came) return true
  const since = day + 1 - big.came, back = CAMPS.back[kind]
  return since === back || (since > back && turnOf(seed, day, kind))
}
/** It is the evening of the big night, or could be. */
const nights = ({ big, day }: Pick<Isle, 'big' | 'day'>): boolean => big?.came === null && day + 1 >= big.on
/** The evenings of a kind before this day's: since the big night where that has been. */
function evenings(isle: Dated & Pick<Isle, 'day'>, kind: CampKind): number[] {
  const from = isle.big?.came ?? 0
  return Array.from({ length: Math.max(0, isle.day - from) }, (_, i) => from + i).filter((d) => outOn(isle, d, kind))
}

/** Where each of them has its place: where the night had them, once that has been. */
export const campsAt = (isle: Isle): readonly Camp[] => isle.camps ?? campsOf(areasOfTheNight(isle))
/** The island on the morning after the big night, with their places as that night had them: whatever he builds from then on, they stay where they were. */
export const withCamps = (isle: Isle, before: Isle): Isle => ({ ...isle, camps: campsOf(areasOfTheNight(before)) })

function thirdOf({ crew, seed }: Isle): ThirdMug | undefined {
  const man = crew?.men[seed % Math.max(1, crew.men.length)]
  return man && { man: man.name, of: crew!.lost.find((l) => l.how === 'fell')?.name ?? null }
}

/** Those who are out this evening, whatever the hour. */
export function campsThis(isle: Isle): readonly CampOut[] {
  if (isle.areas.length === 0) return []
  const came = isle.big?.came ?? null, after = came !== null && isle.day >= came
  return campsAt(isle).filter((c) => outOn(isle, isle.day, c.kind)).map(({ kind, by }) => {
    const [x, z] = SITS[by], nth = evenings(isle, kind).length, third = after && kind === 'kettle' && nth === CAMPS.third ? thirdOf(isle) : undefined
    // On the evening of the night the picture is as the night finds it, however few evenings the painter had.
    const set = thingsBy(isle, by).filter((t) => t.day < isle.day), told = set.filter((t) => !evenings(isle, kind).some((d) => d > t.day)).at(-1)
    return { kind, by, at: { x, z }, nth, after, ...(set.length ? { has: set.map((t) => t.kind) } : {}), ...(told ? { told: told.kind } : {}), ...(third ? { third } : {}), ...(kind === 'easel' ? { picture: nights(isle) ? PAINTED : pictureOn(nth, after) } : {}) }
  })
}

let asked: { readonly of: readonly unknown[]; readonly out: readonly CampOut[] } | null = null
/** Those who are out now. Asked every frame, and worked out again when something of the island has changed that it hangs on. */
export function campsNow(isle: Isle, hour: number): readonly CampOut[] {
  if (hour < CAMPS.hours[0] || hour >= CAMPS.hours[1]) return []
  const of = [isle.areas, isle.day, isle.big, isle.bred, isle.camps, isle.crew?.men, isle.byRoad]
  if (asked === null || of.some((o, i) => o !== asked!.of[i])) asked = { of, out: campsThis(isle) }
  return asked.out
}

/** The animal is painted, all but its legs. */
const PAINTED = 3
/** How far the painter's picture is on the `nth` evening: before the night from a moon in pencil to all but done; after it what the rain left, done, and then the next one. */
function pictureOn(nth: number, after: boolean): number {
  const { every, after: left } = CAMPS.picture
  if (!after) return Math.min(PAINTED, Math.floor(nth / every))
  return nth < left - 1 ? 4 : nth === left - 1 ? 5 : Math.min(PAINTED, Math.floor((nth - left) / every))
}
/** Whether the finished picture may come with the post today, and from before whose gate; `loud`: it has waited for a quiet morning for long enough. Null: it does not come. */
export function pictureComes(isle: Isle): { readonly by: Goal; readonly loud: boolean } | null {
  if (isle.big?.came == null || isle.day < isle.big.came) return null
  const { after, loud, comes } = CAMPS.picture, done = evenings(isle, 'easel')[after - 1], by = campsAt(isle).find((c) => c.kind === 'easel')?.by
  return done === undefined || by === undefined || isle.day - done > comes ? null : { by, loud: isle.day - done >= loud }
}
