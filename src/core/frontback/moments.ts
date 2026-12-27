/**
 * What has happened to an animal, as a mason can cut it (R349): it got out, it answers a coaster's train, it was on the posters, it hatched. What is
 * over is written on the animal as it happens (`FbPen.had`) and goes where it goes; what it does beside a ride is read from the ride, for as long
 * as that stands. Never counted, and nobody is told that there could be more.
 */
import type { CoasterReading } from './coasterRead.ts'
import { readCoasters } from './coasterRead.ts'
import { calledDay } from '../running/clock.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { MOMENT } from '../data/scenery.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { cellOf, isSolid, xOf, yOf, type FbPark, type FbPen, type FbPiece, type Had, type Moment } from './park.ts'
import { middleOf, type Placed } from './pieces.ts'
import { seenFrom } from './scenery.ts'

const same = (a: Had, b: Had): boolean => a.what === b.what && a.when === b.when && a.ride === b.ride && a.on === b.on
/** A day of the island's, which began to count anew: Sorrel got out on day 7 of the zoo and on day 7 there. */
export const isleDay = (day: number): string => `Day ${day} of the island`
/** The animals of a park with one thing more behind them. */
export const happenedTo = <P extends Pick<FbPen, 'id' | 'had'>>(pens: readonly P[], id: number, had: Had): P[] =>
  pens.map((p) => (p.id === id && !p.had?.some((h) => same(h, had)) ? { ...p, had: [...(p.had ?? []), had] } : p))

/** The square of the track where the best of an answer is. */
function besideAt(r: CoasterReading, from: number, to: number): number {
  const s = (from + to) / 2, p = r.run.points.reduce((best, q) => (Math.abs(q.s - s) < Math.abs(best.s - s) ? q : best))
  return cellOf(Math.floor(p.x), Math.floor(p.y))
}

/** What this pen's animal has had, on the ground `on`, the oldest first. `dayOf`: a day of the park as its calendar says it. */
export function momentsOf(park: FbPark, pen: FbPen, on: string, dayOf: (day: number) => string): Had[] {
  // Since both of them stand there: Nettle came in month 2, and was offered "Running beside The Big Snowdrop, Day 6", which had been Sorrel (day-3).
  // Of one from an older save it is known only whether it came after the ride, by their numbers.
  const since = (c: { readonly id: number; readonly open?: number }): number => Math.max(c.open!, pen.stands ?? (pen.id > c.id ? park.day : 0))
  const beside = (park.coasters ?? []).flatMap((c): Had[] => {
    const r = c.open === undefined ? undefined : readCoasters(park).get(c.id), a = r?.answers.find((x) => x.pen === pen.id)
    return a ? [{ what: 'beside', when: dayOf(since(c)), at: besideAt(r!, a.from, a.to), on, ride: c.name, does: a.does }] : []
  })
  return [...(pen.had ?? []), ...beside.filter((b) => !pen.had?.some((h) => same(h, b)))]
}
/** A moment as it is cut on the ground `on`: the square it happened on only where that is a square of this ground. */
export function cutOn(had: Had, on: string): Moment {
  const { on: was, at, ...moment } = had
  return was === on && at !== undefined && at >= 0 ? { ...moment, at } : moment
}

/** Whether a statue stands where the thing it shows happened. */
export function onTheSpot(p: Placed & Pick<FbPiece, 'of'>): boolean {
  const at = p.of?.moment?.at
  if (p.kind !== 'statue' || at === undefined) return false
  const m = middleOf(p)
  return hypot2(m.x - (xOf(at) + 0.5) * M, m.z - (yOf(at) + 0.5) * M) <= MOMENT.spotM
}

/** What a zoo kept from before 2026-12-24 knows of an animal by the day alone: when it got out and was brought home, and whose night it was. Nobody wrote down where. */
export function hadBefore(run: Parameters<typeof calledDay>[0] & { readonly park: Pick<FbPark, 'breakouts' | 'day'>; readonly evenings?: readonly { readonly pen: number; readonly name: string; readonly month: number; readonly guests: number | null }[] | undefined }, pen: FbPen): Had[] {
  const mine = run.park.breakouts.filter((b) => b.pen === pen.id), shot = Math.max(-1, ...mine.filter((b) => b.rounds === 'lethal').map((b) => b.day))
  return [
    // Since the last time rounds were fired: before that it may have been another animal's pen.
    ...mine.filter((b) => b.day > shot).map((b): Had => ({ what: 'out', when: calledDay(run, b.day - 1), on: 'zoo' })),
    ...(run.evenings ?? []).filter((e) => e.guests !== null && e.pen === pen.id && e.name === pen.name).map((e): Had => ({ what: 'posters', when: `Month ${e.month + 1}`, on: 'zoo' })),
  ].filter((h) => !pen.had?.some((x) => same(x, h)))
}

/** Whether people on this square of walk can go up to a piece over open ground: no fence, no house and no water between. */
export function walksUp(park: Pick<FbPark, 'kind' | 'terrain'>, cell: number, p: Placed): boolean {
  const m = middleOf(p), a = { x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M }, far = hypot2(m.x - a.x, m.z - a.z), n = Math.ceil(far / 3)
  if (far > 40) return false
  for (let i = 1; i < n; i++) {
    const c = cellOf(Math.floor((a.x + ((m.x - a.x) * i) / n) / M), Math.floor((a.z + ((m.z - a.z) * i) / n) / M))
    if (c < 0 || isSolid(park.kind[c]!) || park.terrain[c] === 'water' || park.terrain[c] === 'ridge') return false
  }
  return true
}
const stopsKept = new WeakMap<FbPiece, { readonly kind: FbPark['kind']; readonly at: ReadonlySet<number> }>()
/** The squares of walk at which people stop for a statue of what happened there: those one can go up to it from, or where there are none all it is seen from. */
export function stopsFor(park: FbPark, p: FbPiece): ReadonlySet<number> {
  const had = stopsKept.get(p)
  if (had?.kind === park.kind) return had.at
  const seen = onTheSpot(p) ? seenFrom(park, p) : [], near = seen.filter((c) => walksUp(park, c, p)), at = new Set(near.length ? near : seen)
  stopsKept.set(p, { kind: park.kind, at })
  return at
}
