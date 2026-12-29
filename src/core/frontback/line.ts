/**
 * The gondola as the rules read it (11 section 2, R288): where its cable hangs, and what it is worth to ride it. What a cabin
 * passes and how well it sees it is rideSight.ts's, for every ride alike.
 *
 * Lengths are in squares along the cable from the first station; a point is in squares on the plan, its height in metres.
 */
import { CABIN_KINDS, LINE, LINE_CABINS, LINE_DRAW, RIDE_TASTE, RIDE_THRILL, type CabinKind } from '../data/gondola.ts'
import { GLASS_TIRES, TUNNEL } from '../data/tunnel.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import { atTheGlass, type Answer, type Quiet } from './answers.ts'
import { bearingOf, inGlass, lineWays } from './tunnel.ts'
import { FB_SPECIES, TAGS, type Tag } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { herdName, xOf, yOf, type Elsewhere, type FbLine, type FbPark, type LinePost } from './park.ts'
import { STEP, apart, lifeOf, showsOf, type At, type RideReading, type Sample, type SightMark } from './rideSight.ts'

// ------------------------------------------------------------------ the cable

/** Where the cable passes over a post: the middle of its ground. */
export const postAt = (p: LinePost): At => { const at = elsewhere(p); return at ? { x: at.x, y: at.y } : p.what === 'station' ? { x: xOf(p.corner) + LINE.side / 2, y: yOf(p.corner) + LINE.side / 2 } : { x: xOf(p.cell) + 0.5, y: yOf(p.cell) + 0.5 } }
/** Metres over the ground a hand holds the end of a cable. */
const HELD_M = 1.5
export const headM = (park: Pick<FbPark, 'terrain'>, p: LinePost): number =>
  elsewhere(p)?.hand ? HELD_M : p.what === 'station' ? LINE.headM.station : p.what === 'mouth' ? LINE.hangM + TUNNEL.floorM : (p.high ? LINE.headM.high : LINE.headM.low) + (onRidge(park, p) ? LINE.ridgeM : 0)
/** Where a post stands that is on other ground than this; undefined for one that stands here. */
export const elsewhere = (p: LinePost): Elsewhere | undefined => (p.what === 'mouth' ? undefined : p.at)
/** Whether a line goes from one zone to another. */
export const goesOut = (posts: readonly LinePost[]): boolean => posts.some((p) => elsewhere(p) !== undefined)
/** Whether a tower has a ridge under it, wherever it stands. */
export const onRidge = (park: Pick<FbPark, 'terrain'>, p: Extract<LinePost, { what: 'mast' }>): boolean => (p.at ? p.at.ridge : park.terrain[p.cell] === 'ridge')

/** Squares from one post to another, middle to middle. */
export const spanOf = (a: LinePost, b: LinePost): number => apart(postAt(a), postAt(b))

export interface Span { readonly from: number; readonly to: number; /** Squares along the cable where it begins, and how many it has. */ readonly s: number; readonly long: number; readonly a: At; readonly b: At; readonly ha: number; readonly hb: number; /** Metres its middle hangs below a straight line. */ readonly sag: number; /** It runs in a glass tunnel (R351). */ readonly glass?: true }
export interface Rope { readonly spans: readonly Span[]; readonly long: number }

type Shape = Pick<FbLine, 'posts' | 'ring'>
export function ropeOf(park: Pick<FbPark, 'terrain'>, line: Shape): Rope {
  const spans: Span[] = []
  let s = 0
  const n = line.posts.length
  for (let i = 0; i < (line.ring ? n : n - 1); i++) {
    const a = line.posts[i]!, b = line.posts[(i + 1) % n]!, long = spanOf(a, b)
    spans.push({ from: i, to: (i + 1) % n, s, long, a: postAt(a), b: postAt(b), ha: headM(park, a), hb: headM(park, b), sag: sagOf(line.posts, i, long), ...(inGlass(line.posts, i) ? { glass: true as const } : {}) })
    s += long
  }
  return { spans, long: s }
}

/** Metres a cable's middle hangs below a straight line, from post `i` on: none in glass, where it lies on its rollers, and little where it comes down to that. */
export function sagOf(posts: readonly LinePost[], i: number, long: number): number {
  // One that goes on farther than the longest over a herd is drawn tighter: by its length it had hung through the ground.
  const as = Math.min(long, LINE.overHerd) / LINE.reach, full = LINE.sagM * as * as
  if (inGlass(posts, i)) return 0
  return posts[i]!.what === 'mouth' || posts[(i + 1) % posts.length]!.what === 'mouth' ? full * TUNNEL.sag : full
}
/**
 * Where a cabin is let out into a long dive (R361): off one high tower towards the next a long way on, or down from a high one to a low one.
 * `at` is in squares along the cable, `way` how it goes there, `deep` 1 to 5.
 */
export function divesOf(rope: Rope, posts: readonly LinePost[]): readonly { readonly at: number; readonly way: 1 | -1; readonly deep: number }[] {
  const high = (i: number): boolean => { const p = posts[i]!; return p.what === 'mast' && p.high }
  return rope.spans.flatMap((q) => {
    const a = high(q.from), b = high(q.to), from = { at: q.s, way: 1 as const }, back = { at: q.s + q.long, way: -1 as const }
    if (a && b) { const deep = Math.min(5, 3 + (q.long - RIDE_THRILL.longFrom)); return q.long >= RIDE_THRILL.longFrom ? [{ ...from, deep }, { ...back, deep }] : [] }
    return a !== b ? [{ ...(a ? from : back), deep: 2 }] : []
  })
}
/** Squares from a station's middle a cabin goes level, over its deck and under its canopy, and within which the cable is then where it hangs by itself. */
const LEVEL = { to: 1.13, till: 2 } as const
const eased = (x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
/**
 * Metres over the ground its cabins' cable is at `t` of the way from post `a` to post `b`. It hangs as `ropeAt` has it but for a square or two round a station, where
 * that let it down through the deck, or up through the canopy: there it runs level till a cabin is out from between the two (R405).
 */
export function cableM(q: Pick<Span, 'ha' | 'hb' | 'sag' | 'long'>, a: LinePost['what'], b: LinePost['what'], t: number): number {
  const { ha, hb, long } = q, y = ha + (hb - ha) * t - q.sag * 4 * t * (1 - t)
  if (a !== 'station' && b !== 'station') return y
  // Where a tower stands close by, it has to begin its climb before it is off the deck.
  const to = Math.min(LEVEL.to, long * 0.55)
  const near = (is: boolean, d: number, level: number, other: boolean): number => (is ? (level - y) * (1 - eased((d - to) / (Math.max(to + 0.1, Math.min(LEVEL.till, long - (other ? to : 0))) - to))) : 0)
  const one = near(a === 'station', t * long, ha, b === 'station'), other = near(b === 'station', (1 - t) * long, hb, a === 'station')
  return y + (Math.abs(one) > Math.abs(other) ? one : other)
}
export interface RopeAt extends At { /** Metres of cable over the ground. */ readonly h: number; readonly span: number }
/** The cable `s` squares along it. */
export function ropeAt(rope: Rope, s: number): RopeAt {
  let i = 0
  while (i < rope.spans.length - 1 && s > rope.spans[i + 1]!.s) i++
  const q = rope.spans[i]!
  const t = q.long > 0 ? Math.min(1, Math.max(0, (s - q.s) / q.long)) : 0
  return { x: q.a.x + (q.b.x - q.a.x) * t, y: q.a.y + (q.b.y - q.a.y) * t, h: q.ha + (q.hb - q.ha) * t - q.sag * 4 * t * (1 - t), span: i }
}

const sampled = new WeakMap<readonly LinePost[], { readonly terrain: FbPark['terrain']; readonly ring: boolean; readonly rope: Rope; readonly samples: readonly Sample[] }>()
/** A line's cable and its samples, kept while its posts and the ground they stand on are the same: what is worked out by them is kept too (rideSight.ts). */
function ropeWith(park: FbPark, line: Shape): { readonly rope: Rope; readonly samples: readonly Sample[] } {
  let out = sampled.get(line.posts)
  if (!out || out.terrain !== park.terrain || out.ring !== line.ring) {
    const rope = ropeOf(park, line)
    sampled.set(line.posts, (out = { terrain: park.terrain, ring: line.ring, rope, samples: samplesOf(rope) }))
  }
  return out
}
export function samplesOf(rope: Rope): Sample[] {
  const out: Sample[] = []
  const n = Math.max(1, Math.ceil(rope.long / STEP))
  for (let i = 0; i <= n; i++) { const s = (rope.long * i) / n; out.push({ ...ropeAt(rope, s), s }) }
  return out
}

/** What adds to the Thrill, and where. */
export interface ThrillMark { readonly why: 'over' | 'long' | 'fall' | 'cabin' | 'glass'; readonly at: number; readonly worth: number; readonly pen: number | null; /** Of a herd or a pack on its range, what it is called. */ readonly name?: string; /** Who comes to its glass. */ readonly answer?: Answer }

export interface LineReading extends RideReading {
  readonly thrills: readonly ThrillMark[]
  /** The sorts three different animals under it share. */
  readonly themes: readonly Tag[]
  /** Who comes to its glass (R351), and who does not and why. */
  readonly answers: readonly Answer[]
  readonly quiet: readonly Quiet[]
}

const round2 = (n: number): number => Math.round(n * 100) / 100

const ramp = (x: number, from: number, to: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)))
/** The share of parties that would ride at a Thrill: families to about 4, the bold from about 5, some whatever it is. */
export function tasteOf(thrill: number): number {
  const { families, bold, any } = tastesOf(thrill)
  return families + bold + any
}
/** The same, by who they are. */
export function tastesOf(thrill: number): { readonly families: number; readonly bold: number; readonly any: number } {
  const { families, bold, soft, share } = RIDE_TASTE, whole = share.families + share.any
  return { families: (share.families * (1 - ramp(thrill, families - soft, families + soft))) / whole, bold: (share.bold * ramp(thrill, bold - soft, bold + soft)) / whole, any: share.any / whole }
}

/** What fewer or more ride at a fare, against what the ride is worth to them. [11: good value at half its worth, refused above twice, free always taken] */
export function fareShare(fareM: number, worthM: number): number {
  if (fareM <= 0) return LINE_DRAW.free
  if (worthM <= 0) return 0
  const f = fareM / worthM
  return f <= 0.5 ? LINE_DRAW.good : f <= 1 ? LINE_DRAW.good + (LINE_DRAW.fair - LINE_DRAW.good) * (f - 0.5) * 2 : Math.max(0, LINE_DRAW.fair * (2 - f))
}

/** Ticks a cabin takes from one end to the other and back, or once round a ring, its stands among them (cabins.ts goes by the same). */
export function roundTicks(line: Shape, long: number): number {
  const stations = line.posts.filter((p) => p.what === 'station').length
  const [ways, stands] = line.ring ? [1, stations] : [2, 2 * (stations - 1)]
  return Math.max(1, Math.round(ways * long * LINE_CABINS.ticksACell) + stands * LINE_CABINS.standTicks)
}
/** Trains' worth of cabins that go by any one place of a line in a month. */
export const passesOf = (line: Pick<FbLine, 'posts' | 'ring' | 'cabins'>, long: number): number => (MONTH_TICKS / roundTicks(line, long)) * line.cabins * (line.ring ? 1 : 2) * GLASS_TIRES.cabin
/** Cabins that come with so much cable, so that a longer line carries as many. */
export const cabinsFirst = (long: number): number => Math.max(LINE_CABINS.first, Math.ceil(long / LINE_CABINS.firstFor - 1e-6))
/** Cabins a line of so much cable can have. */
export const cabinsMost = (line: Shape, long: number): number => Math.max(cabinsFirst(long), Math.floor((long * (line.ring ? 1 : 2)) / LINE_CABINS.aCabin))
/** People who can ride for the ride in a month: a cabinful for each time a cabin sets out. */
export const ridersAMonth = (line: Pick<FbLine, 'posts' | 'ring' | 'cabin' | 'cabins'>, long: number): number =>
  Math.round((line.cabins * LINE_CABINS.seats[line.cabin] * MONTH_TICKS) / roundTicks(line, long))

/** What reads a line that stands or one only drawn. */
export type Drawn = Pick<FbLine, 'posts' | 'ring' | 'cabin' | 'cabins'> & Partial<Pick<FbLine, 'id' | 'fareM' | 'news' | 'theme' | 'glass' | 'zoo'>>
export const asDrawn = (park: Pick<FbPark, 'terrain'>, posts: readonly LinePost[], ring: boolean): Drawn => ({ posts, ring, cabin: CABIN_KINDS[0], cabins: cabinsFirst(ropeOf(park, { posts, ring }).long) })

export function readLine(park: FbPark, line: Drawn): LineReading {
  const { rope, samples: open } = ropeWith(park, line)
  const glass = line.posts.some((p) => p.what === 'mouth') ? lineWays(park, line) : []
  const samples = glass.length ? open.map((p) => (glass.some(({ way }) => p.s >= way[0]!.s && p.s <= way.at(-1)!.s) ? { ...p, glass: true as const } : p)) : open, bearing = bearingOf(park, line, line.glass ? passesOf(line, rope.long) : 0)
  // What the lines that stood before it show already.
  const older = new Set<string>()
  for (const l of park.lines ?? []) if (l.id < (line.id ?? Infinity)) for (const m of readLines(park).get(l.id)!.marks) if (m.mark === 'sight') older.add(m.thing.key)
  const { marks, sights, hidden: behind, best, worst, view } = showsOf(park, samples, rope.long, { glass: line.cabin === 'glass', ring: line.ring, older, bearing })

  const { answers, quiet } = glass.length ? atTheGlass(park, samples.map((p) => ({ ...p, v: 0 })), bearing) : NOBODY
  const thrills = [...answers.map((answer): ThrillMark => ({ why: 'glass', at: answer.at, worth: round2(answer.worth * TUNNEL.lineThrill), pen: answer.pen, answer })), ...thrillsUnder(park, sights), ...thrillsOf(rope, line)].sort((a, b) => a.at - b.at)
  const species = new Set(sights.flatMap((m) => (m.thing.species ? [m.thing.species] : [])))
  const themes = TAGS.filter((t) => [...species].filter((s) => FB_SPECIES[s].tags.includes(t)).length >= 3)
  return { id: line.id ?? -1, long: rope.long, view, marks, thrills, hidden: behind, best, worst, themes, answers, quiet, ...drawsBy(line, rope.long, view, thrills, park.day, themes, park.about?.per ?? 1) }
}
/** Whom its riders are afraid over: those it goes low and right over. */
export function thrillsUnder(park: FbPark, sights: readonly Pick<SightMark, 'thing' | 'close' | 'over' | 'within' | 'at'>[]): ThrillMark[] {
  const T = RIDE_THRILL
  return sights.flatMap((m): ThrillMark[] => {
    const life = lifeOf(park, m.thing), of = m.thing.kind === 'pack' ? 'pack' as const : 'herd' as const, species = m.thing.species ?? (m.thing.kind === 'hunt' ? undefined : life?.[of]?.species)
    if (!m.close || !m.over || !species || m.within) return []
    const { tags } = FB_SPECIES[species], hunter = tags.includes('hunter'), large = tags.includes('large')
    // Small plant-eaters on their range are a thing to look at, not to be afraid over.
    if (life && !hunter && !large) return []
    return [{ why: 'over', at: m.at, worth: hunter ? (large ? T.over.largeHunter : T.over.hunter) : large ? T.over.large : T.over.other, pen: m.thing.pen, ...(life ? { name: herdName(life, of) } : {}) }]
  })
}
/** What of the Thrill is the line's own: its long high spans, its falls and its cabins. */
export function thrillsOf(rope: Rope, line: Pick<Drawn, 'posts' | 'cabin'>): ThrillMark[] {
  const thrills: ThrillMark[] = [], T = RIDE_THRILL
  for (const q of rope.spans) {
    const a = line.posts[q.from]!, b = line.posts[q.to]!
    // One that goes further than that hangs low over a herd: what is under it is its thrill. (Drawn there and back over a pack it had been 5.0, too much for families and too tame for the bold.)
    if (a.what === 'mast' && b.what === 'mast' && a.high && b.high && q.long >= T.longFrom && q.long <= LINE.reach + 1e-9) thrills.push({ why: 'long', at: q.s + q.long / 2, worth: T.long, pen: null })
    if ((a.what === 'mast' && a.high) !== (b.what === 'mast' && b.high)) thrills.push({ why: 'fall', at: q.s + q.long / 2, worth: T.fall, pen: null })
  }
  if (T.cabin[line.cabin] > 0) thrills.push({ why: 'cabin', at: 0, worth: T.cabin[line.cabin], pen: null })
  return thrills
}
/** Who rides it, for what it shows and how it feels, and for what: `day` the park's, `per` how many of the zoo's guests one there stands for. */
export function drawsBy(line: Drawn, long: number, view: number, thrills: readonly ThrillMark[], day: number, themes: readonly Tag[], per: number): Pick<LineReading, 'thrill' | 'riders' | 'worthM' | 'fareM' | 'taste' | 'guests'> {
  const thrill = Math.min(RIDE_THRILL.most, round2(RIDE_THRILL.base + thrills.reduce((n, t) => n + t.worth, 0)))
  const riders = ridersAMonth(line, long)
  const worthM = view * LINE_DRAW.worthM.view + thrill * LINE_DRAW.worthM.thrill
  const fareM = line.fareM ?? Math.floor(worthM / LINE_DRAW.fareStepM + 1e-6) * LINE_DRAW.fareStepM
  const taste = tasteOf(thrill)
  const news = line.news !== undefined && day - line.news < LINE_DRAW.newsDays ? 1 + LINE_DRAW.news : 1
  const theme = line.theme && themes.includes(line.theme) ? 1 + LINE_DRAW.theme : 1
  const wanted = LINE_DRAW.aPoint * view * taste * fareShare(fareM, worthM) * news * theme * (line.zoo ? 1 + LINE_DRAW.fromZoo : 1)
  return { thrill, riders, worthM, fareM, taste, guests: Math.round(Math.min(wanted, riders * LINE_DRAW.full * per)) }
}
const NOBODY: { readonly answers: readonly Answer[]; readonly quiet: readonly Quiet[] } = { answers: [], quiet: [] }

const readings = new WeakMap<FbPark, Map<number, LineReading>>()
/** Every line of the park, by its id: each read after the ones that stood before it. */
export function readLines(park: FbPark): ReadonlyMap<number, LineReading> {
  let out = readings.get(park)
  if (!out) {
    readings.set(park, (out = new Map()))
    for (const l of park.lines ?? []) out.set(l.id, readLine(park, l))
  }
  return out
}
/** The animals a line is on the posters for, three kinds of the sort it is named for, in the order it comes to them; none while it has no theme, or no three of it under it any more. */
export function postersOf(park: FbPark, line: FbLine): readonly SpeciesId[] {
  const r = line.theme && line.open ? readLines(park).get(line.id) : undefined
  if (!r || !line.theme || !r.themes.includes(line.theme)) return []
  const kinds = r.marks.flatMap((m) => (m.mark === 'sight' && m.thing.species && FB_SPECIES[m.thing.species].tags.includes(line.theme!) ? [m.thing.species] : []))
  return [...new Set(kinds)].slice(0, 3)
}
/** Every line of a site as it reads with what else stands about it (`lent`): whoever walks there asks by the site alone. */
export function readLinesAs(site: FbPark, lent: FbPark): ReadonlyMap<number, LineReading> {
  const out = new Map(readLines(lent))
  readings.set(site, out)
  return out
}
export const lineById = (park: Pick<FbPark, 'lines'>, id: number): FbLine | undefined => park.lines?.find((l) => l.id === id)
/** The doors guests get on and off at, in the order the line comes to them. */
export const doorsOf = (line: Shape): number[] => line.posts.flatMap((p) => (p.what === 'station' ? [p.door] : []))
export type { CabinKind }
