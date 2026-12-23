/**
 * What the animals do as a train goes by (11 section 2b, R324): a raptor runs beside it along its fence, a tyrannosaurus comes
 * and roars, a diplodocus looks in at the riders. Which of them answer, where, for how long and how well is worked out here
 * from the track, the pens and what the player set in them; how it looks is src/game/running/life.ts's.
 */
import { COASTER_ANSWER, COASTER_ANSWERS, type AnswerKind, type AnswerSpec } from '../data/coaster.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { TrackPoint } from './coaster.ts'
import { penEnds, sideOf, xOf, yOf, type FbPark } from './park.ts'
import { middleOf } from './pieces.ts'
import { STAR_ROUND, keeperSteps } from './rules.ts'
import { furnitureOf } from './scenery.ts'

export interface Answer {
  /** Its pen, or for one under the cliffs' net IN_THE_NET less its number. */
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId | 'pteranodon'
  readonly does: AnswerKind
  /** Squares along the track from where it comes to where it stops, and where it is at its best. */
  readonly from: number
  readonly to: number
  readonly at: number
  /** How far of all it can be it is, by the train's speed: 1, or less for one that is outrun. */
  readonly pace: number
  /** Which of its kind it is on this ride, from 1. */
  readonly nth: number
  /** Thrill. */
  readonly worth: number
}
/** Why one that is close by does nothing: it is hungry, its pen is broken, it stands too far in, or the track is too high or too low for it. */
export type Silent = 'hungry' | 'broken' | 'far' | 'high' | 'low'
export interface Quiet { readonly pen: number; readonly name: string; readonly at: number; readonly why: Silent }
export interface Answers { readonly answers: readonly Answer[]; readonly quiet: readonly Quiet[] }

/** What stands for a pen where a pteranodon answers: this, less its place among those of its net. */
export const IN_THE_NET = -100
export const answerOf = (species: SpeciesId | 'pteranodon'): AnswerSpec => COASTER_ANSWERS[species] ?? COASTER_ANSWERS.other

const hungry = new WeakMap<FbPark, ReadonlySet<number>>()
/** The pens no keeper brings food to: whoever waits for his dinner does not run beside a train. */
function hungryIn(park: FbPark): ReadonlySet<number> {
  let out = hungry.get(park)
  if (!out) {
    const steps = park.round >= STAR_ROUND.kept ? keeperSteps(park) : null
    hungry.set(park, (out = new Set(steps ? park.pens.filter((p) => { const { back } = penEnds(p), s = back >= 0 ? steps[back]! : -1; return s < 0 || s > FB_SPECIES[p.species].reach }).map((p) => p.id) : [])))
  }
  return out
}

/** Squares from a point to one that stands on `side` by `side` from (x, y). */
const gapTo = (p: TrackPoint, x: number, y: number, side: number): number => {
  const dx = Math.max(x - p.x, 0, p.x - x - side), dy = Math.max(y - p.y, 0, p.y - y - side)
  return Math.sqrt(dx * dx + dy * dy)
}
/** Whoever might answer: a pen's animal, or one under the cliffs' net, with the squares it has. */
interface Neighbour { readonly pen: number; readonly name: string; readonly species: SpeciesId | 'pteranodon'; readonly gap: (p: TrackPoint) => number }
const neighbours = (park: FbPark): Neighbour[] => [
  ...park.pens.map((p): Neighbour => { const side = sideOf(p), x = xOf(p.corner), y = yOf(p.corner); return { pen: p.id, name: p.name, species: p.species, gap: (q) => gapTo(q, x, y, side) } }),
  ...(park.about?.net?.flyers ?? []).map((name, i): Neighbour => ({ pen: IN_THE_NET - i, name, species: 'pteranodon', gap: (q) => park.about!.net!.cells.reduce((d, c) => Math.min(d, gapTo(q, xOf(c), yOf(c), 1)), Infinity) })),
]

/** What of a kind's best is left at a speed. */
export function paceAt(spec: AnswerSpec, v: number): number {
  return v <= spec.slow ? 1 : v >= spec.fast ? 0.5 : 1 - (0.5 * (v - spec.slow)) / (spec.fast - spec.slow)
}

/** Who answers a train on this track, in the order it comes to them. */
export function answersTo(park: FbPark, points: readonly TrackPoint[]): Answers {
  const found: Omit<Answer, 'nth'>[] = [], quiet: Quiet[] = [], none = hungryIn(park), A = COASTER_ANSWER
  for (const pen of neighbours(park)) {
    const spec = answerOf(pen.species)
    const own = furnitureOf(park, pen.pen).map((f) => { const m = middleOf(f); return { x: m.x / CELL_WORLD_METRES, y: m.z / CELL_WORLD_METRES } })
    /** The stretches it keeps up over. */
    const stretches: { from: number; to: number; ds: number; pace: number; best: TrackPoint; bestGap: number }[] = []
    let closest: { p: TrackPoint; gap: number; why: Silent } | null = null
    let was: TrackPoint | null = null
    for (const p of points) {
      const gap = pen.gap(p)
      if (gap > A.far) { was = null; continue }
      const why: Silent | null = none.has(pen.pen) ? 'hungry' : park.broken.includes(pen.pen) ? 'broken' : p.h > spec.to ? 'high' : p.h < spec.from ? 'low'
        : gap > A.near && !own.some((o) => (o.x - p.x) * (o.x - p.x) + (o.y - p.y) * (o.y - p.y) <= A.own * A.own) ? 'far' : null
      if (why) {
        // Of several reasons the one where it came nearest to it.
        if (!closest || gap < closest.gap - 1e-9) closest = { p, gap, why }
        was = null
        continue
      }
      const last = stretches.at(-1), ds = was ? p.s - was.s : 0, pace = paceAt(spec, p.v)
      if (last && p.s - last.to <= A.gap) {
        last.to = p.s
        last.pace = Math.min(1, (last.pace * last.ds + pace * ds) / Math.max(1e-9, last.ds + ds))
        last.ds += ds
        if (gap + p.v / 40 < last.bestGap) { last.best = p; last.bestGap = gap + p.v / 40 }
      } else stretches.push({ from: p.s, to: p.s, ds: 1e-9, pace, best: p, bestGap: gap + p.v / 40 })
      was = p
    }
    let top: Omit<Answer, 'nth'> | null = null
    for (const q of stretches) {
      const worth = (spec.worth + spec.aSquare * Math.min(spec.squares, q.ds)) * q.pace
      if (!top || worth > top.worth) top = { pen: pen.pen, name: pen.name, species: pen.species, does: spec.does, from: q.from, to: q.to, at: spec.aSquare ? (q.from + q.to) / 2 : q.best.s, pace: q.pace, worth }
    }
    if (top) found.push(top)
    else if (closest) quiet.push({ pen: pen.pen, name: pen.name, at: closest.p.s, why: closest.why })
  }
  const count = new Map<string, number>()
  // The best of a kind counts whole, whichever the train comes to first.
  const nth = new Map([...found].sort((a, b) => b.worth - a.worth || a.pen - b.pen).map((a) => { const n = (count.get(a.species) ?? 0) + 1; count.set(a.species, n); return [a.pen, n] }))
  return {
    answers: found.map((a): Answer => { const n = nth.get(a.pen)!; return { ...a, nth: n, worth: Math.round(Array.from({ length: n - 1 }).reduce<number>((w) => w * A.again, a.worth) * 100) / 100 } }).sort((a, b) => a.from - b.from || a.pen - b.pen),
    quiet,
  }
}
