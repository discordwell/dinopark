/**
 * Who sits by the island's roads of an evening (R432; journey/camps.ts has where): two with a kettle, two who dance to a gramophone, a painter, a child with a kite and whoever holds its coat. One or two of them on an
 * evening, now here, now there, always the same people. Nobody speaks of them, nothing leads to them, they cost and bring nothing. On the evening of the big night all are out whom its roads will have.
 * Functions of the island alone; how they are drawn and what they say is game/areas/camps.ts's.
 */
import type { CampKind, Goal } from '../../contract/journey.ts'
import { CAMPS, CAMP_TURNS } from '../data/camps.ts'
import { SITS } from '../data/landmarks.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { areasOfTheNight } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import type { Isle } from './state.ts'

/** One of them now: before whose gate, and how many evenings it has been out before this one. */
export interface CampOut { readonly kind: CampKind; readonly by: Goal; readonly at: Vec2; readonly nth: number }

/** Whether it is one of the evenings of a kind, by the island's own turns. */
function turnOf(seed: number, day: number, kind: CampKind): boolean {
  const n = CAMP_TURNS.length, first = (day + seed) % n
  return CAMP_TURNS[first] === kind || ((day + seed) % 3 !== CAMPS.alone && CAMP_TURNS[(first + 2) % n] === kind)
}
const nights = (isle: Isle): boolean => isle.big?.came === null && isle.day + 1 >= isle.big.on

/** Those who are out this evening, whatever the hour. */
export function campsThis(isle: Isle): readonly CampOut[] {
  if (isle.areas.length === 0) return []
  const all = nights(isle), { seed, day } = isle
  return campsOf(areasOfTheNight(isle)).filter((c) => all || turnOf(seed, day, c.kind)).map(({ kind, by }) => {
    const [x, z] = SITS[by]
    return { kind, by, at: { x, z }, nth: Array.from({ length: day }, (_, d) => turnOf(seed, d, kind)).filter(Boolean).length }
  })
}

let asked: { readonly of: readonly unknown[]; readonly out: readonly CampOut[] } | null = null
/** Those who are out now. Asked every frame, and worked out again when something of the island has changed that it hangs on. */
export function campsNow(isle: Isle, hour: number): readonly CampOut[] {
  if (hour < CAMPS.hours[0] || hour >= CAMPS.hours[1]) return []
  const of = [isle.areas, isle.day, isle.big, isle.bred]
  if (asked === null || of.some((o, i) => o !== asked!.of[i])) asked = { of, out: campsThis(isle) }
  return asked.out
}
