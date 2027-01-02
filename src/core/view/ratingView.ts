/**
 * The park's rating, 0 to 100: of a hundred who came for one of its animals this month and the last, how many stood before it, and did not turn back from the walk,
 * the crowd or a shut gate. The zoo is one run, the island has one for each area. Null while nobody has come yet.
 */
import { isRide } from '../frontback/rides.ts'
import type { GaveUp, PenDay, Run } from '../running/state.ts'
import { nameOrGone } from './runView.ts'
import { roomHelps } from './roomHelps.ts'
import { farEnds } from './goodSpot.ts'
import { WHY_FEW } from './whyWords.ts'

type Counted = Pick<Run, 'today' | 'past'>
const WHYS = ['far', 'full', 'shut'] as const satisfies readonly GaveUp[]
/** The pens' counts that it is made of: this month's and the last one's. */
const pensOf = ({ today, past }: Counted): readonly (readonly [number, PenDay])[] => [past.at(-1), today].flatMap((day) => [...(day?.pens ?? [])])

/** So many have to have come for an animal before there is one: of the first alone it was 0 % or 100 %, and after an escape, with that pen closed, 0 % (2027-01-01). */
const ENOUGH = 20
export function ratingOf(runs: Iterable<Counted>): number | null {
  let looked = 0, came = 0
  for (const run of runs) for (const [, p] of pensOf(run)) { looked += p.looked; came += p.looked + WHYS.reduce((n, w) => n + p.gaveUp[w], 0) }
  return came < ENOUGH ? null : Math.round((looked / came) * 100)
}

/** One thing that takes points from it. `to`: where a press leads, the worst first; absent: nothing helps against it, or it has passed. */
export interface RatingLoss { readonly why: GaveUp; readonly says: string; readonly points: number; readonly to?: readonly string[] }
/** Of what somebody turned back from, by its id in its own run: its name, whether it is a ride and no pen, and where that can be helped. */
interface About { readonly name: string; readonly ride?: boolean; readonly to?: string }

/**
 * What takes the points that are missing, the largest first; together they are what is missing to a hundred. It fell from 100 to 94 in four games, all four players asked why, and its window had the number alone (2027-01-01).
 */
export function ratingLost<R extends Counted>(runs: readonly R[], about: (run: R, id: number, why: GaveUp) => About): readonly RatingLoss[] {
  const rating = ratingOf(runs)
  if (rating === null || rating === 100) return []
  const by = WHYS.map((why) => {
    const of = runs.flatMap((run) => { const n = new Map<number, number>(); for (const [id, p] of pensOf(run)) if (p.gaveUp[why]) n.set(id, (n.get(id) ?? 0) + p.gaveUp[why]); return [...n].map(([id, guests]) => ({ run, id, guests })) })
    return { why, of: of.sort((a, b) => b.guests - a.guests), guests: of.reduce((n, x) => n + x.guests, 0) }
  })
  const all = by.reduce((n, b) => n + b.guests, 0), share = by.map((b) => ({ ...b, exact: (b.guests / all) * (100 - rating) })).map((b) => ({ ...b, points: Math.floor(b.exact) }))
  // What rounding leaves goes to whoever it was taken from most.
  for (let left = 100 - rating - share.reduce((n, b) => n + b.points, 0); left > 0; left--) share.sort((a, b) => b.exact - b.points - (a.exact - a.points))[0]!.points++
  return share.filter((b) => b.points > 0).sort((a, b) => b.points - a.points || b.guests - a.guests).map(({ why, of, points }) => {
    const its = of.map((x) => about(x.run, x.id, why)), to = its.flatMap((a) => a.to ?? [])
    return { why, says: WHY_FEW[why](its.filter((a) => !a.ride).map((a) => a.name), its.filter((a) => a.ride).map((a) => a.name)), points, ...(to.length ? { to } : {}) }
  })
}

/** In the zoo: more room there, or a way that is not walked; nothing against a gate that was shut. */
export const ratingZoo = (run: Run): readonly RatingLoss[] => ratingLost([run], (_, id, why) => {
  const it = { name: nameOrGone(run, id), ride: isRide(run.park, id) }, to = String(id)
  return why === 'full' && roomHelps(run.park, id) ? { ...it, to } : why === 'far' && farEnds(run.park, id) ? { ...it, to } : it
})
