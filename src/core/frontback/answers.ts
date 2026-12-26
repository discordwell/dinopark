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
import { cellOf, herdName, penEnds, sideOf, xOf, yOf, type FbPark } from './park.ts'
import { middleOf } from './pieces.ts'
import { stepsFed } from './rules.ts'
import { furnitureOf } from './scenery.ts'
import { glassShare, placeAt, specOf, turnsBack, type Bearing, type Place } from './tunnel.ts'

export interface Answer {
  /** Its pen, or for one under the cliffs' net IN_THE_NET less its number, or for a range's herd or pack herdKey. */
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId | 'pteranodon' | 'herd'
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
  /** At the glass of a tunnel through its home (R351): how worn it is by it, 0 at ease to 1. */
  readonly glass?: number
}
/** Why one that is close by does nothing: it is hungry, its pen is broken, it stands too far in, or the track is too high or too low for it. */
export type Silent = 'hungry' | 'broken' | 'far' | 'high' | 'low' | 'worn' | 'blinds'
export interface Quiet { readonly pen: number; readonly name: string; readonly at: number; readonly why: Silent }
export interface Answers { readonly answers: readonly Answer[]; readonly quiet: readonly Quiet[] }

/** What stands for a pen where a pteranodon answers: this, less its place among those of its net. */
export const IN_THE_NET = -100
/** What stands for a pen where a herd or a pack answers: for each range one of each, far under any pen's id. */
export const herdKey = (range: number, of: 'herd' | 'pack'): number => (of === 'herd' ? -1000 : -100000) - range
export const answerOf = (species: SpeciesId | 'pteranodon' | 'herd'): AnswerSpec => (species === 'herd' ? COASTER_ANSWERS.other : COASTER_ANSWERS[species] ?? COASTER_ANSWERS.other)

const hungry = new WeakMap<FbPark, ReadonlySet<number>>()
/** The pens no keeper brings food to: whoever waits for his dinner does not run beside a train. */
function hungryIn(park: FbPark): ReadonlySet<number> {
  let out = hungry.get(park)
  if (!out) {
    const steps = stepsFed(park)
    hungry.set(park, (out = new Set(steps ? park.pens.filter((p) => { const { back } = penEnds(p), s = back >= 0 ? steps[back]! : -1; return s < 0 || s > FB_SPECIES[p.species].reach }).map((p) => p.id) : [])))
  }
  return out
}

/** Squares from a point to one that stands on `side` by `side` from (x, y). */
const gapTo = (p: TrackPoint, x: number, y: number, side: number): number => {
  const dx = Math.max(x - p.x, 0, p.x - x - side), dy = Math.max(y - p.y, 0, p.y - y - side)
  return Math.sqrt(dx * dx + dy * dy)
}
interface Near { readonly i: number; readonly gap: number }
const nearBy = (points: readonly TrackPoint[], gap: (p: TrackPoint) => number): readonly Near[] => points.flatMap((p, i) => { const g = gap(p); return g > COASTER_ANSWER.far ? [] : [{ i, gap: g }] })
const nearPens = new WeakMap<readonly TrackPoint[], Map<number, readonly Near[]>>()
/** The same of a pen, kept as long as the track is the same: a pen stands where it stands (D217). */
function nearPen(points: readonly TrackPoint[], corner: number, side: number): readonly Near[] {
  let of = nearPens.get(points)
  if (!of) nearPens.set(points, (of = new Map()))
  const key = corner * 8 + side
  let out = of.get(key)
  if (!out) of.set(key, (out = nearBy(points, (q) => gapTo(q, xOf(corner), yOf(corner), side))))
  return out
}
/** Whoever might answer: a pen's animal, or one under the cliffs' net, with the squares it has. */
interface Neighbour { readonly pen: number; readonly name: string; readonly species: SpeciesId | 'pteranodon'; /** Which points of a track come near enough to matter, and how near. */ readonly near: (points: readonly TrackPoint[]) => readonly Near[]; /** How many times what one of them is. */ readonly times?: number; /** The one whose home stands for its own: the glass keeps both busy. */ readonly home?: number }
/** Squares from a point to the nearest of a range's: looked for within what matters to an answer. */
function gapToRange(cells: ReadonlySet<number>, p: TrackPoint): number {
  const r = Math.ceil(COASTER_ANSWER.far), x = Math.floor(p.x), y = Math.floor(p.y)
  let best = Infinity
  for (let cy = y - r; cy <= y + r; cy++) for (let cx = x - r; cx <= x + r; cx++) { const c = cellOf(cx, cy); if (c >= 0 && cells.has(c)) best = Math.min(best, gapTo(p, cx, cy, 1)) }
  return best
}
const neighbours = (park: FbPark): Neighbour[] => [
  ...park.pens.map((p): Neighbour => ({ pen: p.id, name: p.name, species: p.species, near: (points) => nearPen(points, p.corner, sideOf(p)) })),
  ...(park.about?.net?.flyers ?? []).map((name, i): Neighbour => ({ pen: IN_THE_NET - i, name, species: 'pteranodon', near: (points) => nearBy(points, (q) => park.about!.net!.cells.reduce((d, c) => Math.min(d, gapTo(q, xOf(c), yOf(c), 1)), Infinity)) })),
  ...(park.about?.herds ?? []).flatMap((life) => {
    const cells = new Set(life.cells), near = (points: readonly TrackPoint[]): readonly Near[] => nearBy(points, (q) => gapToRange(cells, q))
    return (['herd', 'pack'] as const).flatMap((of): Neighbour[] => { const h = life[of]; return h ? [{ pen: herdKey(life.id, of), name: herdName(life, of), species: h.species, near, times: 1 + (COASTER_ANSWER.herd - 1) * Math.min(1, (h.n - 1) / (COASTER_ANSWER.full - 1)), home: herdKey(life.id, 'herd') }] : [] })
  }),
]

/** What of a kind's best is left at a speed. */
export function paceAt(spec: Pick<AnswerSpec, 'slow' | 'fast'>, v: number): number {
  return v <= spec.slow ? 1 : v >= spec.fast ? 0.5 : 1 - (0.5 * (v - spec.slow)) / (spec.fast - spec.slow)
}

const FRESH: Bearing = { worn: () => 0, blinds: false }
/** Whom it stands for: a pen, the first of a net's flock, or a herd by less than any of these. */
const idOf = (p: Place): number => (p.kind === 'net' ? IN_THE_NET : p.kind === 'herd' ? herdKey(p.id, 'herd') : p.id)
/** Who comes to the glass as somebody goes by in it, and who does not and why; each place once. */
export function atTheGlass(park: FbPark, points: readonly Pick<TrackPoint, 'x' | 'y' | 's' | 'v' | 'glass'>[], { worn, blinds }: Bearing = FRESH): Answers & { readonly homes: ReadonlySet<number> } {
  const answers: Answer[] = [], quiet: Quiet[] = [], homes = new Set<number>(), by = new Map<Place, { from: number; to: number; v: number; n: number }>(), none = hungryIn(park)
  for (const p of points) {
    const place = p.glass ? placeAt(park, cellOf(Math.floor(p.x), Math.floor(p.y))) : undefined
    if (!place?.lives) continue
    const was = by.get(place)
    if (was) { was.to = p.s; was.v += p.v; was.n++ } else by.set(place, { from: p.s, to: p.s, v: p.v, n: 1 })
  }
  for (const [place, q] of by) {
    if (q.to - q.from < 0.2) continue
    const spec = specOf(place)!, pen = idOf(place), at = (q.from + q.to) / 2, tired = worn(place)
    const name = place.kind === 'net' ? park.about!.net!.flyers[0]! : place.name
    homes.add(pen)
    if (place.kind === 'net') for (let i = 1; i < park.about!.net!.flyers.length; i++) homes.add(IN_THE_NET - i)
    const why: Silent | null = none.has(pen) ? 'hungry' : park.broken.includes(pen) ? 'broken' : blinds ? 'blinds' : turnsBack(tired) ? 'worn' : null
    if (why) quiet.push({ pen, name, at, why })
    if (why && why !== 'worn') continue
    const pace = paceAt(spec, q.v / q.n)
    answers.push({ pen, name, species: place.lives!, does: spec.does, from: q.from, to: q.to, at, pace, nth: 1, worth: spec.worth * pace * glassShare(tired), glass: tired })
  }
  return { answers, quiet, homes }
}

/** Who answers a train on this track, in the order it comes to them. */
export function answersTo(park: FbPark, points: readonly TrackPoint[], bearing?: Bearing): Answers {
  const inside = points.some((p) => p.glass) ? atTheGlass(park, points, bearing) : null
  const found: Omit<Answer, 'nth'>[] = [...(inside?.answers ?? [])], quiet: Quiet[] = [...(inside?.quiet ?? [])], none = hungryIn(park), A = COASTER_ANSWER
  for (const pen of neighbours(park)) {
    // One whose home it goes through has its hands full with the glass.
    if (inside?.homes.has(pen.home ?? pen.pen)) continue
    const spec = answerOf(pen.species)
    const own = furnitureOf(park, pen.pen).map((f) => { const m = middleOf(f); return { x: m.x / CELL_WORLD_METRES, y: m.z / CELL_WORLD_METRES } })
    /** The stretches it keeps up over. */
    const stretches: { from: number; to: number; ds: number; pace: number; best: TrackPoint; bestGap: number }[] = []
    let closest: { p: TrackPoint; gap: number; why: Silent } | null = null
    let was: TrackPoint | null = null, before = -1
    for (const { i, gap } of pen.near(points)) {
      const p = points[i]!
      // It had been too far off in between.
      if (i !== before + 1) was = null
      before = i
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
      const worth = (spec.worth + spec.aSquare * Math.min(spec.squares, q.ds)) * q.pace * (pen.times ?? 1)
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
