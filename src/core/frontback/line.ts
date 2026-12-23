/**
 * The gondola as the rules read it (11 section 2, R288): where its cable hangs, what a cabin passes and how well it sees
 * it, and what that is worth. The View is the sum of its marks: each different thing seen adds, keepers' works and dull
 * stretches take away, and every mark has its place on the ride, so no number on the screen is without its reason.
 *
 * Lengths are in squares along the cable from the first station; a point is in squares on the plan, its height in metres.
 */
import { CABIN_KINDS, LINE, LINE_CABINS, LINE_DRAW, RIDE_SEES, RIDE_TASTE, RIDE_THRILL, type CabinKind } from '../data/gondola.ts'
import { FB_BUILDING, FB_SPECIES, TAGS, type BuildingKind, type Tag } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { LOOKS, SCENERY, SCENERY_DOES, SPOT, type SceneryKind, type Worth } from '../data/scenery.ts'
import { hides, worksSeen, type Point3 } from './hides.ts'
import { H, KIND, W, buildingById, isLane, sideOf, xOf, yOf, type FbLine, type FbPark, type LinePost } from './park.ts'
import { cornerSpot, laidOn, middleOf, spanOf as groundOf, sxOf, syOf } from './pieces.ts'
import { furnitureOf } from './scenery.ts'

// ------------------------------------------------------------------ the cable

export interface At { readonly x: number; readonly y: number }
/** Where the cable passes over a post: the middle of its ground. */
export const postAt = (p: LinePost): At => (p.what === 'station' ? { x: xOf(p.corner) + LINE.side / 2, y: yOf(p.corner) + LINE.side / 2 } : { x: xOf(p.cell) + 0.5, y: yOf(p.cell) + 0.5 })
export const headM = (park: Pick<FbPark, 'terrain'>, p: LinePost): number =>
  p.what === 'station' ? LINE.headM.station : (p.high ? LINE.headM.high : LINE.headM.low) + (park.terrain[p.cell] === 'ridge' ? LINE.ridgeM : 0)

const apart = (a: At, b: At): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
/** Squares from one post to another, middle to middle. */
export const spanOf = (a: LinePost, b: LinePost): number => apart(postAt(a), postAt(b))

export interface Span { readonly from: number; readonly to: number; /** Squares along the cable where it begins, and how many it has. */ readonly s: number; readonly long: number; readonly a: At; readonly b: At; readonly ha: number; readonly hb: number }
export interface Rope { readonly spans: readonly Span[]; readonly long: number }

type Shape = Pick<FbLine, 'posts' | 'ring'>
export function ropeOf(park: Pick<FbPark, 'terrain'>, line: Shape): Rope {
  const spans: Span[] = []
  let s = 0
  const n = line.posts.length
  for (let i = 0; i < (line.ring ? n : n - 1); i++) {
    const a = line.posts[i]!, b = line.posts[(i + 1) % n]!, long = spanOf(a, b)
    spans.push({ from: i, to: (i + 1) % n, s, long, a: postAt(a), b: postAt(b), ha: headM(park, a), hb: headM(park, b) })
    s += long
  }
  return { spans, long: s }
}

export interface RopeAt extends At { /** Metres of cable over the ground. */ readonly h: number; readonly span: number }
/** The cable `s` squares along it. */
export function ropeAt(rope: Rope, s: number): RopeAt {
  let i = 0
  while (i < rope.spans.length - 1 && s > rope.spans[i + 1]!.s) i++
  const q = rope.spans[i]!
  const t = q.long > 0 ? Math.min(1, Math.max(0, (s - q.s) / q.long)) : 0
  const sag = LINE.sagM * (q.long / LINE.reach) * (q.long / LINE.reach)
  return { x: q.a.x + (q.b.x - q.a.x) * t, y: q.a.y + (q.b.y - q.a.y) * t, h: q.ha + (q.hb - q.ha) * t - sag * 4 * t * (1 - t), span: i }
}

/** Squares between two samples of a ride. */
const STEP = 0.25
export interface Sample extends RopeAt { readonly s: number }
export function samplesOf(rope: Rope): Sample[] {
  const out: Sample[] = []
  const n = Math.max(1, Math.ceil(rope.long / STEP))
  for (let i = 0; i <= n; i++) { const s = (rope.long * i) / n; out.push({ ...ropeAt(rope, s), s }) }
  return out
}

/** How high the cable hangs between a low tower (0) and a high one (1). */
const upOf = (h: number): number => Math.min(1, Math.max(0, (h - LINE.headM.low) / (LINE.headM.high - LINE.headM.low)))
export const isClose = (h: number): boolean => h < RIDE_SEES.closeM
/** Where a rider's eyes are, in metres of the walked world (hides.ts). */
const eyeAt = (p: RopeAt): Point3 => ({ x: p.x * CELL_WORLD_METRES, y: p.h - LINE.hangM + 1.4, z: p.y * CELL_WORLD_METRES })

/** The park as if no gondola stood in it, its paths as they are: what the night is cut from until it has a use for one (11 section 6). */
export function withoutLines(park: FbPark): FbPark {
  if (!park.lines?.length) return park
  const { lines, lineBack: _, ...rest } = park, ids = new Set(lines.map((l) => l.id)), kind = park.kind.slice(), owner = park.owner.slice()
  for (let c = 0; c < kind.length; c++) if (ids.has(owner[c]!)) { kind[c] = KIND.free; owner[c] = -1 }
  return { ...rest, kind, owner }
}

// ------------------------------------------------------------------ what can be seen

export type SightKind = 'animal' | 'herd' | 'water' | 'woods' | 'rocks' | Worth
/** A thing that counts when a cabin sees it: where it stands, in squares. `sort`: things of one sort are each other's second. */
export interface Thing {
  readonly key: string
  readonly kind: SightKind
  readonly sort: string
  /** The pen it lives in, or null. */
  readonly pen: number | null
  readonly species: SpeciesId | null
  readonly boxes: readonly Box[]
  /** Metres over the ground where it is looked at. */
  readonly topM: number
  /** The player's own piece, by its id. */
  readonly piece?: number
}
/** Its ground in squares: from the west and north edges to the east and south. */
type Box = readonly [number, number, number, number]

const things = new WeakMap<FbPark, readonly Thing[]>()
/** Everything in the park a rider could count, what the player set out for show (11 section 3) among it. */
export function thingsOf(park: FbPark): readonly Thing[] {
  let out = things.get(park)
  if (out) return out
  const list: Thing[] = park.pens.map((p) => {
    const side = sideOf(p), x = xOf(p.corner), y = yOf(p.corner)
    return { key: `pen:${p.id}`, kind: 'animal', sort: p.species, pen: p.id, species: p.species, boxes: [[x, y, x + side, y + side]], topM: 2 }
  })
  const land = (kind: 'water' | 'woods' | 'rocks', terrain: string): void => {
    const boxes: [number, number, number, number][] = []
    for (let c = 0; c < W * H; c++) if (park.terrain[c] === terrain && !park.about?.kept.has(c) && (terrain !== 'forest' || park.kind[c] === KIND.free)) boxes.push([xOf(c), yOf(c), xOf(c) + 1, yOf(c) + 1])
    if (boxes.length) list.push({ key: kind, kind, sort: kind, pen: null, species: null, boxes, topM: kind === 'water' ? 0 : 5 })
  }
  land('water', 'water')
  land('woods', 'forest')
  land('rocks', 'ridge')
  for (const g of park.about?.herds ?? []) list.push({ key: `herd:${g.id}`, kind: 'herd', sort: `herd:${g.species}`, pen: null, species: null, boxes: g.cells.map((c) => [xOf(c), yOf(c), xOf(c) + 1, yOf(c) + 1] as const), topM: 2 })
  if (park.herd) list.push({ key: `pen:${park.herd.id}`, kind: 'herd', sort: 'herd', pen: park.herd.id, species: null, boxes: park.herd.cells.map((c) => [xOf(c), yOf(c), xOf(c) + 1, yOf(c) + 1] as const), topM: 2 })
  list.push(...shownBy(park))
  things.set(park, (out = list))
  return out
}

/** What the player set out for show: each fountain, arch, topiary and statue, and the beds that lie together as gardens. */
function shownBy({ decor }: FbPark): Thing[] {
  const list: Thing[] = [], beds: Box[] = []
  const S = SPOT.metres / CELL_WORLD_METRES
  for (const p of decor ?? []) {
    if (p.kind === 'flowers') { beds.push([sxOf(p.spot) * S, syOf(p.spot) * S, (sxOf(p.spot) + 1) * S, (syOf(p.spot) + 1) * S]); continue }
    if (p.kind !== 'fountain' && p.kind !== 'arch' && p.kind !== 'topiary' && p.kind !== 'statue') continue
    const at = middleOf(p), [w, d] = groundOf(p.kind, p.turn), x = at.x / CELL_WORLD_METRES, y = at.z / CELL_WORLD_METRES
    list.push({ key: `piece:${p.id}`, kind: p.kind, sort: p.kind, pen: null, species: null, piece: p.id, boxes: [[x - (w * S) / 2, y - (d * S) / 2, x + (w * S) / 2, y + (d * S) / 2]], topM: SCENERY[p.kind].body?.to ?? 6 })
  }
  // So many beds lying together are a garden: those with that many no further off than a bed between.
  const together = beds.filter((a) => beds.filter((b) => Math.abs(a[0] - b[0]) < 2.5 * S && Math.abs(a[1] - b[1]) < 2.5 * S).length >= SCENERY_DOES.gardenBeds)
  if (together.length) list.push({ key: 'garden', kind: 'garden', sort: 'garden', pen: null, species: null, boxes: together, topM: 0.5 })
  return list
}
/** Whether something stands between a rider and a thing on its own ground; what is part of the thing, or stands in the pen with it, does not count. */
function hidden(park: FbPark, eye: Point3, thing: Thing, box: Box): boolean {
  const by = hides(park, eye, { x: ((box[0] + box[2]) / 2) * CELL_WORLD_METRES, y: thing.topM, z: ((box[1] + box[3]) / 2) * CELL_WORLD_METRES })
  if (!by || by.what === 'building') return by !== null
  if (by.what === 'piece') {
    const p = park.decor!.find((q) => q.id === by.id)!, at = middleOf(p)
    return by.id !== thing.piece && gapTo({ x: at.x / CELL_WORLD_METRES, y: at.z / CELL_WORLD_METRES }, box) > 0
  }
  return gapTo({ x: xOf(by.cell) + 0.5, y: yOf(by.cell) + 0.5 }, box) > 0
}

const gapTo = (p: At, [x0, y0, x1, y1]: Box): number => {
  const dx = Math.max(x0 - p.x, 0, p.x - x1), dy = Math.max(y0 - p.y, 0, p.y - y1)
  return Math.sqrt(dx * dx + dy * dy)
}

// ------------------------------------------------------------------ the marks

/** One thing a ride shows, where it shows it best. */
export interface SightMark {
  readonly mark: 'sight'
  readonly thing: Thing
  readonly at: number
  /** What it adds to the View. */
  readonly worth: number
  /** Passed low and near. */
  readonly close: boolean
  /** Straight over it. */
  readonly over: boolean
  /** What the player set in its pen that brings it under the cable there, or null. */
  readonly brought: SceneryKind | null
  /** Which of its sort it is on this ride, from 1; and whether an older line shows it already. */
  readonly nth: number
  readonly sold: boolean
}
/** Keepers' works that show. */
export interface WorksMark {
  readonly mark: 'works'
  readonly at: number
  readonly from: number
  readonly to: number
  readonly worth: number
  readonly cell: number
  /** Every square of them that is seen: what a roof would have to go over. */
  readonly cells: readonly number[]
  readonly what: BuildingKind | 'lane'
}
/** A stretch with nothing new. */
export interface DullMark { readonly mark: 'dull'; readonly at: number; readonly from: number; readonly to: number; readonly worth: number }
/** The best of them last. */
export interface FinaleMark { readonly mark: 'finale'; readonly at: number; readonly worth: number; readonly thing: Thing }
export type Mark = SightMark | WorksMark | DullMark | FinaleMark

/** What adds to the Thrill, and where. */
export interface ThrillMark { readonly why: 'over' | 'long' | 'fall' | 'cabin'; readonly at: number; readonly worth: number; readonly pen: number | null }

export interface LineReading {
  /** The line's id, or -1 for one that is only drawn. */
  readonly id: number
  readonly long: number
  readonly view: number
  readonly thrill: number
  /** People it can take up an hour. */
  readonly riders: number
  readonly marks: readonly Mark[]
  readonly thrills: readonly ThrillMark[]
  /** Animals near enough that something hides. */
  readonly hidden: readonly { readonly pen: number; readonly at: number }[]
  /** What makes the ride, and what does it most harm; null when nothing does. */
  readonly best: SightMark | null
  readonly worst: WorksMark | DullMark | null
  /** $M a ride is worth to a rider, and what is asked. */
  readonly worthM: number
  readonly fareM: number
  /** Of ten who might, how many would ride it at its Thrill (0 to 1, against a gentle line's). */
  readonly taste: number
  /** Guests a day it brings. */
  readonly guests: number
  /** The sorts three different animals under it share. */
  readonly themes: readonly Tag[]
}

/** What stays where it is and does nothing: seen from less far, and worth less. */
const still = (k: SightKind): k is Exclude<SightKind, 'animal' | 'herd'> => k !== 'animal' && k !== 'herd'
const round2 = (n: number): number => Math.round(n * 100) / 100

/** The sights of a ride, each once where it is seen best, in the order the line comes to them, before they are weighed against each other. */
function looks(park: FbPark, samples: readonly Sample[], glass: boolean): { seen: Omit<SightMark, 'nth' | 'sold'>[]; behind: { pen: number; at: number }[] } {
  const seen: Omit<SightMark, 'nth' | 'sold'>[] = [], behind: { pen: number; at: number }[] = []
  for (const thing of thingsOf(park)) {
    let top: { sample: Sample; gap: number; close: boolean; rank: number } | null = null
    // What the player set in its pen that a low cabin passes: the animal is looked at there. Its mark stays where the ride shows it best, so that a rack never costs a line by moving it.
    let brought: { kind: SceneryKind; d: number } | null = null
    const own = thing.kind === 'animal' ? furnitureOf(park, thing.pen!).map((p) => ({ kind: p.kind, x: middleOf(p).x / CELL_WORLD_METRES, y: middleOf(p).z / CELL_WORLD_METRES })) : []
    let first: Sample | null = null
    for (const sample of samples) {
      const up = upOf(sample.h)
      const { near, far } = still(thing.kind) ? RIDE_SEES.still : RIDE_SEES.live
      const reach = near + (far - near) * up
      let gap = Infinity, box = thing.boxes[0]!
      for (const b of thing.boxes) { const g = gapTo(sample, b); if (g < gap) { gap = g; box = b } }
      if (gap > reach) continue
      // Through a glass floor what lies straight below is close, however high.
      const close = isClose(sample.h) || (glass && gap === 0)
      const middle = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 }
      if (close) for (const p of own) { const d = apart(sample, p); if (d <= RIDE_SEES.brought.squares && (!brought || d < brought.d) && !hidden(park, eyeAt(sample), thing, box)) brought = { kind: p.kind, d } }
      // Close before far, over it before beside it, and over its middle before its edge.
      const rank = (close ? 0 : 100) + gap * 4 + 0.1 * apart(sample, middle)
      if (top && rank >= top.rank) continue
      if (hidden(park, eyeAt(sample), thing, box)) { first ??= sample; continue }
      top = { sample, gap, close, rank }
    }
    if (!top) { if (first && thing.pen !== null) behind.push({ pen: thing.pen, at: first.s }); continue }
    const each = RIDE_SEES.worth[thing.kind], by = (brought as { kind: SceneryKind } | null)?.kind ?? null
    seen.push({ mark: 'sight', thing, at: top.sample.s, worth: (top.close ? each.close : each.far) + (by ? RIDE_SEES.brought.worth : 0), close: top.close, over: top.gap === 0, brought: by })
  }
  return { seen: seen.sort((a, b) => a.at - b.at || (a.thing.key < b.thing.key ? -1 : 1)), behind }
}

const works = new WeakMap<FbPark, readonly { readonly cell: number; readonly what: BuildingKind | 'lane'; readonly id: number }[]>()
function worksOf(park: FbPark): readonly { readonly cell: number; readonly what: BuildingKind | 'lane'; readonly id: number }[] {
  let out = works.get(park)
  if (!out) {
    const list: { cell: number; what: BuildingKind | 'lane'; id: number }[] = []
    for (let c = 0; c < W * H; c++) {
      const k = park.kind[c]!
      // A lane that dives under a path does not show.
      if (isLane(k) && k !== KIND.under) list.push({ cell: c, what: 'lane', id: -1 })
      else if (k === KIND.building) { const b = buildingById(park, park.owner[c]!); if (b && FB_BUILDING[b.kind].works) list.push({ cell: c, what: b.kind, id: b.id }) }
    }
    works.set(park, (out = list))
  }
  return out
}

/** The keepers' works a ride shows: each house once, where it is nearest; each stretch of lane by its length. */
function spoils(park: FbPark, samples: readonly Sample[], glass: boolean): WorksMark[] {
  const houses = new Map<number, { at: number; gap: number; cell: number; cells: Set<number>; what: BuildingKind; from: number; to: number }>()
  const lanes: { from: number; to: number; cell: number; cells: Set<number> }[] = []
  let open: (typeof lanes)[number] | null = null
  // Whoever hangs over a planted roof sees the roof. By lines of sight alone a cabin where the cable sags looked in under its
  // edge, or from inside it, and a roof over the very squares that were seen gave nothing (played by hand, 2026-12-23).
  const roofed = laidOn(park.decor, true)
  for (const p of samples) {
    const reach = RIDE_SEES.works.near + (RIDE_SEES.works.far - RIDE_SEES.works.near) * upOf(p.h)
    const lane: number[] = []
    for (const w of worksOf(park)) {
      const box = [xOf(w.cell), yOf(w.cell), xOf(w.cell) + 1, yOf(w.cell) + 1] as const
      const gap = gapTo(p, box)
      if (gap > reach || roofed.has(cornerSpot(w.cell))) continue
      if (worksSeen(park, [eyeAt(p)], w.cell) <= LOOKS.glimpse) continue
      if (w.what === 'lane') { lane.push(w.cell); continue }
      const h = houses.get(w.id)
      if (!h) houses.set(w.id, { at: p.s, gap, cell: w.cell, cells: new Set([w.cell]), what: w.what, from: p.s, to: p.s })
      else { h.to = p.s; h.cells.add(w.cell); if (gap < h.gap) { h.gap = gap; h.at = p.s; h.cell = w.cell } }
    }
    if (!lane.length) { open = null; continue }
    if (open) open.to = p.s
    else lanes.push((open = { from: p.s, to: p.s, cell: lane[0]!, cells: new Set() }))
    for (const c of lane) open.cells.add(c)
  }
  const w = RIDE_SEES.works, more = glass ? w.throughGlass : 1
  return [
    ...[...houses.values()].map((h): WorksMark => ({ mark: 'works', at: h.at, from: h.from, to: h.to, worth: -round2(w.house * more), cell: h.cell, cells: [...h.cells], what: h.what })),
    ...lanes.map((l): WorksMark => ({ mark: 'works', at: (l.from + l.to) / 2, from: l.from, to: l.to, worth: -round2(Math.min(w.laneMost, w.lane * Math.max(1, l.to - l.from)) * more), cell: l.cell, cells: [...l.cells], what: 'lane' })),
  ].sort((a, b) => a.at - b.at)
}

/** How much people want to see it: what makes one sight the best of a ride. */
const wonder = (m: Pick<SightMark, 'thing' | 'worth'>): number => m.worth * (m.thing.species ? FB_SPECIES[m.thing.species].crowd : m.thing.kind === 'herd' ? 500 : 40)

const ramp = (x: number, from: number, to: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)))
/** The share of parties that would ride at a Thrill: families to about 4, the bold from about 5, some whatever it is. */
export function tasteOf(thrill: number): number {
  const { families, bold, soft, share } = RIDE_TASTE
  const all = share.families * (1 - ramp(thrill, families - soft, families + soft)) + share.bold * ramp(thrill, bold - soft, bold + soft) + share.any
  return all / (share.families + share.any)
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
/** Cabins that come with so much cable, so that a longer line carries as many. */
export const cabinsFirst = (long: number): number => Math.max(LINE_CABINS.first, Math.ceil(long / LINE_CABINS.firstFor - 1e-6))
/** Cabins a line of so much cable can have. */
export const cabinsMost = (line: Shape, long: number): number => Math.max(cabinsFirst(long), Math.floor((long * (line.ring ? 1 : 2)) / LINE_CABINS.aCabin))
/**
 * People who can ride for the ride, an hour (`hourTicks` the running clock's): a cabinful for each time a cabin sets out. On a
 * line that goes there and back nearly all of them get on at the end nearer the gate, and cabins come home half empty.
 */
export const ridersAnHour = (line: Pick<FbLine, 'posts' | 'ring' | 'cabin' | 'cabins'>, long: number, hourTicks: number): number =>
  Math.round((line.cabins * LINE_CABINS.seats[line.cabin] * hourTicks) / roundTicks(line, long))

/** Ticks an hour of the open day (RUN_CLOCK.hourTicks), and the hours a line carries. */
const HOUR_TICKS = 70
const OPEN_HOURS = 10

/** What reads a line that stands or one only drawn. */
export type Drawn = Pick<FbLine, 'posts' | 'ring' | 'cabin' | 'cabins'> & Partial<Pick<FbLine, 'id' | 'fareM' | 'news' | 'theme'>>
export const asDrawn = (park: Pick<FbPark, 'terrain'>, posts: readonly LinePost[], ring: boolean): Drawn => ({ posts, ring, cabin: CABIN_KINDS[0], cabins: cabinsFirst(ropeOf(park, { posts, ring }).long) })

export function readLine(park: FbPark, line: Drawn): LineReading {
  const rope = ropeOf(park, line)
  const samples = samplesOf(rope)
  const { seen, behind } = looks(park, samples, line.cabin === 'glass')
  // What the lines that stood before it show already.
  const older = new Set<string>()
  for (const l of park.lines ?? []) if (l.id < (line.id ?? Infinity)) for (const m of readLines(park).get(l.id)!.marks) if (m.mark === 'sight') older.add(m.thing.key)
  const count = new Map<string, number>()
  const sights = seen.map((m): SightMark => {
    const nth = (count.get(m.thing.sort) ?? 0) + 1, sold = older.has(m.thing.key)
    count.set(m.thing.sort, nth)
    return { ...m, nth, sold, worth: round2(m.worth * RIDE_SEES.again[Math.min(nth, RIDE_SEES.again.length) - 1]! * (sold ? RIDE_SEES.sold : 1)) }
  })
  const marks: Mark[] = [...sights, ...spoils(park, samples, line.cabin === 'glass')]
  // Nothing new for a while: between the stations, whatever is seen again.
  const fresh = [0, ...sights.map((m) => m.at), rope.long]
  for (let i = 1; i < fresh.length; i++) {
    const from = fresh[i - 1]!, to = fresh[i]!, over = to - from - RIDE_SEES.dullAfter
    if (over > 0.5) marks.push({ mark: 'dull', at: (from + to) / 2, from, to, worth: -round2(Math.min(RIDE_SEES.dullMost, RIDE_SEES.dull * over)) })
  }
  const best = sights.reduce<SightMark | null>((a, b) => (!a || wonder(b) > wonder(a) ? b : a), null)
  const live = sights.filter((m) => !still(m.thing.kind))
  // Both ends of a line that goes there and back are an end.
  const atEnd = best && (rope.long - best.at <= RIDE_SEES.dullAfter && best === live.at(-1) || (!line.ring && best.at <= RIDE_SEES.dullAfter && best === live[0]))
  if (best && live.length > 1 && atEnd) marks.push({ mark: 'finale', at: best.at, worth: RIDE_SEES.finale, thing: best.thing })
  marks.sort((a, b) => a.at - b.at)
  const view = Math.min(RIDE_SEES.most, Math.max(0, round2(marks.reduce((n, m) => n + m.worth, 0))))
  const bad = marks.filter((m): m is WorksMark | DullMark => m.mark === 'works' || m.mark === 'dull')
  const worst = bad.reduce<WorksMark | DullMark | null>((a, b) => (!a || b.worth < a.worth ? b : a), null)

  const thrills: ThrillMark[] = []
  const T = RIDE_THRILL
  for (const m of sights) {
    if (!m.close || !m.over || !m.thing.species) continue
    const { tags } = FB_SPECIES[m.thing.species], hunter = tags.includes('hunter'), large = tags.includes('large')
    thrills.push({ why: 'over', at: m.at, worth: hunter ? (large ? T.over.largeHunter : T.over.hunter) : large ? T.over.large : T.over.other, pen: m.thing.pen })
  }
  for (const q of rope.spans) {
    const a = line.posts[q.from]!, b = line.posts[q.to]!
    if (a.what === 'mast' && b.what === 'mast' && a.high && b.high && q.long >= T.longFrom) thrills.push({ why: 'long', at: q.s + q.long / 2, worth: T.long, pen: null })
    if ((a.what === 'mast' && a.high) !== (b.what === 'mast' && b.high)) thrills.push({ why: 'fall', at: q.s + q.long / 2, worth: T.fall, pen: null })
  }
  if (T.cabin[line.cabin] > 0) thrills.push({ why: 'cabin', at: 0, worth: T.cabin[line.cabin], pen: null })
  thrills.sort((a, b) => a.at - b.at)
  const thrill = Math.min(T.most, round2(T.base + thrills.reduce((n, t) => n + t.worth, 0)))

  const species = new Set(sights.flatMap((m) => (m.thing.species ? [m.thing.species] : [])))
  const themes = TAGS.filter((t) => [...species].filter((s) => FB_SPECIES[s].tags.includes(t)).length >= 3)
  const riders = ridersAnHour(line, rope.long, HOUR_TICKS)
  const worthM = view * LINE_DRAW.worthM.view + thrill * LINE_DRAW.worthM.thrill
  const fareM = line.fareM ?? Math.floor(worthM / LINE_DRAW.fareStepM + 1e-6) * LINE_DRAW.fareStepM
  const taste = tasteOf(thrill)
  const news = line.news !== undefined && park.day - line.news < LINE_DRAW.newsDays ? 1 + LINE_DRAW.news : 1
  const theme = line.theme && themes.includes(line.theme) ? 1 + LINE_DRAW.theme : 1
  const wanted = LINE_DRAW.aPoint * view * taste * fareShare(fareM, worthM) * news * theme
  return { id: line.id ?? -1, long: rope.long, view, thrill, riders, marks, thrills, hidden: behind, best, worst, worthM, fareM, taste, guests: Math.round(Math.min(wanted, riders * OPEN_HOURS)), themes }
}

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
