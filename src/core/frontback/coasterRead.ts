/**
 * What a coaster is worth (11 section 2b, R324): its Thrill, which is falls, speed, rises that lift one out of the seat and
 * most of all the animals that answer; its View, read as a cabin's is (rideSight.ts), what goes by fast at half; and the people
 * it takes up. Thrill is the sum of its marks too, each with its place on the track.
 */
import { COASTER_DRAW, COASTER_RUN, COASTER_SEES, COASTER_TASTE, COASTER_THRILL } from '../data/coaster.ts'
import { LINE, LINE_DRAW } from '../data/gondola.ts'
import { GLASS_ANSWERS } from '../data/tunnel.ts'
import { answerOf, answersTo, herdKey, type Answer, type Quiet } from './answers.ts'
import { roughIn, roundsAMonth, runFor, trainsMost, type TrackPoint, type TrackRun } from './coaster.ts'
import { fareShare, readLines } from './line.ts'
import type { FbCoaster, FbPark } from './park.ts'
import { STEP, showsOf, type RideReading, type Sample } from './rideSight.ts'
import { bearingOf } from './tunnel.ts'

/** What adds to a coaster's Thrill or takes from it, and where. */
export interface ThrillAt {
  readonly why: 'fall' | 'speed' | 'lift' | 'press' | 'rough' | 'answer'
  readonly at: number
  readonly worth: number
  /** Of an answer, which it is; of a rough curve, the piece it is on and by how many kilometres an hour it is too fast; of a fall, its metres; of the top speed, that. */
  readonly answer?: Answer
  readonly piece?: number
  readonly m?: number
}
export interface CoasterReading extends RideReading {
  readonly thrills: readonly ThrillAt[]
  readonly answers: readonly Answer[]
  /** Those close by who do nothing, and why. */
  readonly quiet: readonly Quiet[]
  readonly run: TrackRun
  /** What makes it, whatever it is; null for a track with nothing to it. */
  readonly top: ThrillAt | null
  /** More want to ride it than it has seats for. */
  readonly full: boolean
}

const round2 = (n: number): number => Math.round(n * 100) / 100
const ramp = (x: number, from: number, to: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)))

/** What falls, rises and curves give, each where it is. */
function feels(run: TrackRun): ThrillAt[] {
  const T = COASTER_THRILL, { points, pieces } = run, out: ThrillAt[] = []
  // Falls: from where it begins to go down to where it stops.
  const falls: { from: TrackPoint; to: TrackPoint; m: number }[] = []
  let top = points[0]!, low = points[0]!
  const close = (): void => { if (top.h - low.h >= T.fallFrom) falls.push({ from: top, to: low, m: top.h - low.h }) }
  for (const p of points) {
    if (p.h < low.h - 1e-6) low = p
    else if (p.h > low.h + 0.5) { close(); top = low = p }
  }
  close()
  const best = falls.reduce((m, f) => Math.max(m, f.m), 0)
  let one = false
  for (const f of falls) {
    const first: boolean = !one && f.m === best
    one ||= first
    out.push({ why: 'fall', at: (f.from.s + f.to.s) / 2, worth: round2(f.m * (first ? T.best : T.other)), m: Math.round(f.m) })
  }
  const fast = points.reduce((a, b) => (b.v > a.v + 1e-9 ? b : a), points[0]!)
  if (fast.v > T.speedFrom) out.push({ why: 'speed', at: fast.s, worth: round2((fast.v - T.speedFrom) * T.speed), m: Math.round(fast.v * 3.6) })
  // Rises that lift one out of the seat: a stretch of crest taken fast.
  const lifts: { at: number; least: number }[] = []
  let lift: { at: number; least: number } | null = null
  for (const p of points) {
    const weight = 1 + (p.v * p.v * p.crest) / COASTER_RUN.g
    if (weight < T.lift && p.piece >= 0) { if (!lift) lifts.push((lift = { at: p.s, least: weight })); else if (weight < lift.least) { lift.at = p.s; lift.least = weight } } else if (weight > 0.8) lift = null
  }
  lifts.sort((a, b) => a.least - b.least || a.at - b.at).forEach((l, i) => { const worth = T.lifts[i]; if (worth) out.push({ why: 'lift', at: l.at, worth }) })
  let pressed = 0
  const rough = roughIn(run)
  for (const r of rough) out.push({ why: 'rough', at: r.at, worth: -T.roughs, piece: r.piece, m: Math.max(1, Math.round(r.over)) })
  pieces.forEach((q, k) => {
    let most = 0, at = q.a
    for (let i = q.a + 1; i < q.b; i++) { const p = points[i]!, g = (p.v * p.v * Math.abs(p.bend)) / COASTER_RUN.g; if (g > most) { most = g; at = i } }
    if (!rough.some((r) => r.piece === k) &&most > T.press && pressed < T.pressedMost - 1e-9) { pressed += T.pressed; out.push({ why: 'press', at: points[at]!.s, worth: T.pressed, piece: k }) }
  })
  return out
}

const sampled = new WeakMap<TrackRun, readonly (Sample & { readonly v: number })[]>()
/** The points a rider looks about him from. */
function samplesOf(run: TrackRun): readonly (Sample & { readonly v: number })[] {
  const was = sampled.get(run)
  if (was) return was
  const out: (Sample & { v: number })[] = []
  let next = 0
  for (const p of run.points) if (p.s >= next - 1e-9 || p === run.points.at(-1)) { out.push({ x: p.x, y: p.y, s: p.s, h: p.h + 1 + LINE.hangM, v: p.v, ...(p.glass ? { glass: true } : {}) }); next = p.s + STEP }
  sampled.set(run, out)
  return out
}

/** The share of parties that would ride at a Thrill: families to about 5, the bold from there, over 9 only a few. */
export function coasterTaste(thrill: number): number {
  const { families, bold, soft, few, fewShare, share } = COASTER_TASTE
  const all = share.families * (1 - ramp(thrill, families - soft, families + soft)) + share.bold * ramp(thrill, bold - soft, bold + soft) + share.any
  return (all * (1 - (1 - fewShare) * ramp(thrill, few, few + 0.8))) / (share.families + share.any)
}

/** What reads a coaster that stands or one only drawn. */
export type DrawnCoaster = Pick<FbCoaster, 'station' | 'track'> & Partial<Pick<FbCoaster, 'id' | 'trains' | 'fareM' | 'news' | 'glass' | 'zoo'>>
/** Null where the track is none. One not yet whole is read as far as it is laid. */
export function readCoaster(park: FbPark, c: DrawnCoaster): CoasterReading | null {
  const run = runFor(c)
  if (!run) return null
  const older = new Set<string>()
  for (const o of park.coasters ?? []) if (o.id < (c.id ?? Infinity)) for (const m of readCoasters(park).get(o.id)!.marks) if (m.mark === 'sight') older.add(m.thing.key)
  const trains = Math.min(c.trains ?? 1, trainsMost(run)), rounds = roundsAMonth(run, trains), bearing = bearingOf(park, c, c.glass ? rounds : 0)
  const samples = samplesOf(run)
  const { marks, hidden, best, worst, view } = showsOf(park, samples, run.long, { ring: true, older, share: (p) => ((p as (typeof samples)[number]).v >= COASTER_SEES.fast ? COASTER_SEES.fastShare : 1), bearing })
  const { answers, quiet } = answersTo(park, run.points, bearing)
  const thrills = [...feels(run), ...answers.map((a): ThrillAt => ({ why: 'answer', at: a.at, worth: a.worth, answer: a }))].sort((a, b) => a.at - b.at)
  const thrill = Math.min(COASTER_THRILL.most, Math.max(0, round2(COASTER_THRILL.base + thrills.reduce((n, t) => n + t.worth, 0))))
  const top = thrills.reduce<ThrillAt | null>((a, b) => (b.worth > 0 && (!a || b.worth > a.worth) ? b : a), null)
  const riders = rounds * COASTER_RUN.people
  const worthM = view * COASTER_DRAW.worthM.view + thrill * COASTER_DRAW.worthM.thrill
  const fareM = c.fareM ?? Math.floor(worthM / LINE_DRAW.fareStepM + 1e-6) * LINE_DRAW.fareStepM
  const taste = coasterTaste(thrill)
  const news = c.news !== undefined && park.day - c.news < LINE_DRAW.newsDays ? 1 + LINE_DRAW.news : 1
  const wanted = (COASTER_DRAW.thrill * thrill + COASTER_DRAW.view * view) * taste * fareShare(fareM, worthM) * news * (c.zoo ? 1 + LINE_DRAW.fromZoo : 1), seats = riders * COASTER_RUN.full * (park.about?.per ?? 1)
  return { id: c.id ?? -1, long: run.long, view, thrill, riders, marks, hidden, best, worst, worthM, fareM, taste, guests: Math.round(Math.min(wanted, seats)), full: Math.round(wanted) > Math.round(seats), thrills, answers, quiet, run, top }
}

const readings = new WeakMap<FbPark, Map<number, CoasterReading>>()
/** Every coaster of the park, by its id: each read after the ones that stood before it. */
export function readCoasters(park: FbPark): ReadonlyMap<number, CoasterReading> {
  let out = readings.get(park)
  if (!out) {
    readings.set(park, (out = new Map()))
    for (const c of park.coasters ?? []) out.set(c.id, readCoaster(park, c)!)
  }
  return out
}
/** Every coaster of a site as it reads with what else stands about it (`lent`): whoever walks there asks by the site alone. */
export function readCoastersAs(site: FbPark, lent: FbPark): void { readings.set(site, new Map(readCoasters(lent))) }
export const coasterById = (park: Pick<FbPark, 'coasters'>, id: number): FbCoaster | undefined => park.coasters?.find((c) => c.id === id)

/** How much a ride has to stir one for it to count: for less nobody goes to its fence, and no line of the page says so ("Archie may escape sooner: too close to this ride" stood at 0.3, and by the rules he did not, 2027-01-02). */
const STIRRED = 0.4
export const disturbs = (a: Parameters<typeof stirs>[0]): boolean => stirs(a) >= STIRRED
/** Whether a ride that runs drives the animal of a pen to its fence. */
export const isStirred = (park: FbPark, pen: number): boolean => stirredBy(park, pen) >= STIRRED
/** How much sooner a pen's animal tries its fence for the trains that go by it, 0 for one no open coaster stirs. */
export function stirredBy(park: FbPark, pen: number): number {
  let most = 0
  for (const c of park.coasters ?? []) {
    if (c.open === undefined) continue
    const a = readCoasters(park).get(c.id)!.answers.find((x) => x.pen === pen)
    if (a) most = Math.max(most, stirs(a))
  }
  // A gondola stirs nobody but whom it goes to in glass (R351).
  for (const l of park.lines ?? []) {
    const a = l.open && l.posts.some((p) => p.what === 'mouth') ? readLines(park).get(l.id)!.answers.find((x) => x.pen === pen) : undefined
    if (a) most = Math.max(most, stirs(a))
  }
  return most
}
/** Whether a coaster's trains are among what stirs it. */
export const trainStirs = (park: FbPark, pen: number): boolean => (park.coasters ?? []).some((c) => c.open !== undefined && readCoasters(park).get(c.id)!.answers.some((a) => a.pen === pen))
/** The same of one answer: a long race stirs more than a short one. Whoever is on a range tries no fence by day, and nothing says it does ("The herd will try the fence sooner for it", day-4, 2026-12-26: it never could). */
export function stirs(a: Pick<Answer, 'pen' | 'species' | 'from' | 'to' | 'glass'>): number {
  if (a.pen <= herdKey(0, 'herd')) return 0
  if (a.glass !== undefined) return GLASS_ANSWERS[a.species].stirs
  const spec = answerOf(a.species)
  return spec.stirs * (spec.aSquare ? 0.5 + 0.5 * Math.min(1, (a.to - a.from) / spec.squares) : 1)
}
