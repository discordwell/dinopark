/**
 * What a ride shows (11 sections 2 and 2b): the one reader of a gondola's cable and of a coaster's track. It takes the ride as
 * points along its way, each with how high a rider's eyes are, and says what he passes and how well he sees it, which works
 * spoil it and where nothing new comes for a while. The View is the sum of its marks, and every mark has its place on the ride,
 * so no number on the screen is without its reason.
 *
 * Lengths are in squares along the ride from where it begins; a point is in squares on the plan, its height in metres.
 */
import { LINE, RIDE_SEES } from '../data/gondola.ts'
import { GLASS_VIEW } from '../data/tunnel.ts'
import { FB_BUILDING, FB_SPECIES, type BuildingKind } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { LOOKS, SCENERY, SCENERY_DOES, SPOT, type SceneryKind, type Worth } from '../data/scenery.ts'
import { crossed, hides, worksSeen, type Point3 } from './hides.ts'
import { lookoutFor, standsOver, standsSame, type Lookout } from './inView.ts'
import { H, KIND, W, buildingById, cellOf, isLane, sideOf, xOf, yOf, type FbPark, type FbPiece, type RangeLife } from './park.ts'
import { cornerSpot, middleOf, pieceAt, spanOf as groundOf, sxOf, syOf, trimmedFrom } from './pieces.ts'
import { furnitureOf } from './scenery.ts'
import { glassShare, placeAt, type Bearing } from './tunnel.ts'

export interface At { readonly x: number; readonly y: number }
export const apart = (a: At, b: At): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
/** Squares between two samples of a ride. */
export const STEP = 0.25
/** A moment of a ride. `h`: metres of cable from which a cabin would hang with its floor where this rider's is, so that every ride is measured by the gondola's two heights. */
export interface Sample extends At { readonly s: number; readonly h: number; /** In a glass tunnel (R351). */ readonly glass?: true }

/** How high the cable hangs between a low tower (0) and a high one (1). */
const upOf = (h: number): number => Math.min(1, Math.max(0, (h - LINE.headM.low) / (LINE.headM.high - LINE.headM.low)))
export const isClose = (h: number): boolean => h < RIDE_SEES.closeM
/** Where a rider's eyes are, in metres of the walked world (hides.ts). */
const eyeAt = (p: Sample): Point3 => ({ x: p.x * CELL_WORLD_METRES, y: p.h - LINE.hangM + 1.4, z: p.y * CELL_WORLD_METRES })

// ------------------------------------------------------------------ what can be seen

/** Who goes about without a pen of its own (RIDE_SEES.roams); a herd is the mammoths in the zoo and a range's on the island. */
export type Roaming = 'herd' | 'pack' | 'hunt' | 'flock' | 'young' | 'riders'
export type SightKind = 'animal' | Roaming | 'water' | 'woods' | 'rocks' | Worth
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
  /** How many of them go about there; absent for what stays in its place. */
  readonly heads?: number
  /** Seen on a line from zone to zone: what it is called where it stands, for whoever asks by another ground (areas/farRead.ts). */
  readonly name?: string
}
/** Its ground in squares: from the west and north edges to the east and south. */
type Box = readonly [number, number, number, number]

/** What is to be seen of the land itself, square by square: the water and the rocks, which stay, and the woods as they stand, whichever park of this ground had them so. */
interface Land { readonly kept: ReadonlySet<number> | undefined; readonly water: readonly Box[]; readonly rocks: readonly Box[]; readonly forest: readonly number[]; readonly stood: { readonly free: Uint8Array; readonly woods: readonly Box[] }[] }
const lands = new WeakMap<FbPark['terrain'], Land>()
function landOf(park: FbPark): { readonly water: readonly Box[]; readonly woods: readonly Box[]; readonly rocks: readonly Box[] } {
  const kept = park.about?.kept, on = (cells: readonly number[]): Box[] => cells.map((c) => [xOf(c), yOf(c), xOf(c) + 1, yOf(c) + 1])
  let of = lands.get(park.terrain)
  if (!of || of.kept !== kept) {
    const all = (t: string): number[] => park.terrain.flatMap((x, c) => (x === t && !kept?.has(c) ? [c] : []))
    lands.set(park.terrain, (of = { kept, water: on(all('water')), rocks: on(all('ridge')), forest: all('forest'), stood: [] }))
  }
  const { forest, stood } = of, free = Uint8Array.from(forest, (c) => (park.kind[c] === KIND.free ? 1 : 0))
  let as = stood.find((s) => s.free.every((v, i) => v === free[i]))
  if (!as) {
    if (stood.length >= 12) stood.shift()
    stood.push((as = { free, woods: on(forest.filter((_, i) => free[i])) }))
  }
  return { water: of.water, rocks: of.rocks, woods: as.woods }
}

const things = new WeakMap<FbPark, readonly Thing[]>()
/** Everything in the park a rider could count, what the player set out for show (11 section 3) among it. */
export function thingsOf(park: FbPark): readonly Thing[] {
  let out = things.get(park)
  if (out) return out
  const list: Thing[] = park.pens.map((p) => {
    const side = sideOf(p), x = xOf(p.corner), y = yOf(p.corner)
    return { key: `pen:${p.id}`, kind: 'animal', sort: p.species, pen: p.id, species: p.species, boxes: [[x, y, x + side, y + side]], topM: 2 }
  })
  const land = landOf(park)
  for (const kind of ['water', 'woods', 'rocks'] as const) if (land[kind].length) list.push({ key: kind, kind, sort: kind, pen: null, species: null, boxes: land[kind], topM: kind === 'water' ? 0 : 5 })
  list.push(...roamingIn(park))
  if (park.herd) list.push({ key: `pen:${park.herd.id}`, kind: 'herd', sort: 'herd', pen: park.herd.id, species: null, boxes: park.herd.cells.map((c) => [xOf(c), yOf(c), xOf(c) + 1, yOf(c) + 1] as const), topM: 2 })
  list.push(...shownBy(park))
  things.set(park, (out = list))
  return out
}

/** The range a herd or a pack that is seen lives on. */
export const lifeOf = (park: FbPark, thing: Thing): RangeLife | undefined => (thing.heads === undefined ? undefined : park.about?.herds.find((g) => thing.key === `${thing.kind}:${g.id}`))
/** Whoever goes about on the island: a range's herd, its pack and the hunt between them are three things to see, on one ground. */
function roamingIn({ about }: FbPark): Thing[] {
  if (!about) return []
  const on = (cells: readonly number[]): readonly Box[] => cells.map((c) => [xOf(c), yOf(c), xOf(c) + 1, yOf(c) + 1] as const)
  const thing = (kind: Roaming, id: number | null, sort: string, boxes: readonly Box[], heads: number, topM = 2): Thing => ({ key: id === null ? kind : `${kind}:${id}`, kind, sort, pen: null, species: null, boxes, topM, heads })
  return [
    ...about.herds.flatMap((g) => {
      const boxes = on(g.cells)
      return [...(g.herd ? [thing('herd', g.id, `herd:${g.herd.species}`, boxes, g.herd.n)] : []), ...(g.pack ? [thing('pack', g.id, `herd:${g.pack.species}`, boxes, g.pack.n)] : []), ...(g.hunts ? [thing('hunt', g.id, 'hunt', boxes, 1)] : [])]
    }),
    ...(about.net?.flyers.length ? [thing('flock', null, 'flock', on(about.net.cells), about.net.flyers.length, 12)] : []),
    ...(about.young ? [thing('young', null, 'young', on(about.young.cells), about.young.n, 1)] : []),
    ...(about.loop ? [thing('riders', null, 'riders', on(about.loop.cells), about.loop.n, 3)] : []),
  ]
}

/** What the player set out for show: each fountain, arch, topiary and statue, and the beds that lie together as gardens. */
const shown = new WeakMap<readonly FbPiece[], readonly Thing[]>()
function shownBy({ decor }: Pick<FbPark, 'decor'>): readonly Thing[] {
  if (!decor?.length) return []
  const was = shown.get(decor)
  if (was) return was
  // Where some of it went, the same things where they stood but for that: what a ride passes is kept by the thing.
  const { of, gone } = trimmedFrom(decor), whole = gone.size ? shownBy({ decor: of }) : null, went = new Set([...gone].map((p) => p.id))
  const list = whole ? whole.filter((t) => t.piece !== undefined && !went.has(t.piece)) : decor.flatMap((p) => showpiece(p) ?? [])
  const garden = whole && ![...gone].some((p) => p.kind === 'flowers') ? whole.find((t) => t.kind === 'garden') : gardenIn(decor)
  if (garden) list.push(garden)
  shown.set(decor, list)
  return list
}
const S = SPOT.metres / CELL_WORLD_METRES
function showpiece(p: FbPiece): Thing | null {
  if (p.kind !== 'fountain' && p.kind !== 'arch' && p.kind !== 'topiary' && p.kind !== 'statue') return null
  const at = middleOf(p), [w, d] = groundOf(p.kind, p.turn), x = at.x / CELL_WORLD_METRES, y = at.z / CELL_WORLD_METRES
  return { key: `piece:${p.id}`, kind: p.kind, sort: p.kind, pen: null, species: null, piece: p.id, boxes: [[x - (w * S) / 2, y - (d * S) / 2, x + (w * S) / 2, y + (d * S) / 2]], topM: SCENERY[p.kind].body?.to ?? 6 }
}
const bedBoxes = new WeakMap<FbPiece, Box>()
/** A bed's ground: one value for as long as it lies there, by which what a ride passes of it is kept. */
function bedOf(p: FbPiece): Box {
  let out = bedBoxes.get(p)
  if (!out) bedBoxes.set(p, (out = [sxOf(p.spot) * S, syOf(p.spot) * S, (sxOf(p.spot) + 1) * S, (syOf(p.spot) + 1) * S]))
  return out
}
/** So many beds lying together are a garden: those with that many no further off than a bed between. */
function gardenIn(decor: readonly FbPiece[]): Thing | undefined {
  const beds = decor.flatMap((p) => (p.kind === 'flowers' ? [bedOf(p)] : []))
  const together = beds.filter((a) => beds.filter((b) => Math.abs(a[0] - b[0]) < 2.5 * S && Math.abs(a[1] - b[1]) < 2.5 * S).length >= SCENERY_DOES.gardenBeds)
  return together.length ? { key: 'garden', kind: 'garden', sort: 'garden', pen: null, species: null, boxes: together, topM: 0.5 } : undefined
}
/** Whether something stands between a rider and a thing on its own ground; what is part of the thing, or stands in the pen with it, does not count. */
function hidden(park: FbPark, eye: Point3, thing: Thing, box: Box): boolean {
  const by = hides(park, eye, inTheMiddle(thing, box))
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

const grids = new WeakMap<readonly Box[], Int16Array | null>()
/** Which of many boxes lies on each square of the site, -1 for none, where each of them is one square, as land and ranges are; null for any other. */
function gridOf(boxes: readonly Box[]): Int16Array | null {
  let out = grids.get(boxes)
  if (out !== undefined) return out
  out = boxes.length > 4 ? new Int16Array(W * H).fill(-1) : null
  for (let i = 0; out && i < boxes.length; i++) {
    const [x0, y0, x1, y1] = boxes[i]!, c = Number.isInteger(x0) && Number.isInteger(y0) && x1 === x0 + 1 && y1 === y0 + 1 ? cellOf(x0, y0) : -1
    if (c < 0) out = null
    else if (out[c]! < 0) out[c] = i
  }
  grids.set(boxes, out)
  return out
}
/** The first and the last square of a row, or of a column, that a point has within reach. */
const lowest = (at: number, reach: number): number => Math.max(0, Math.ceil(at - reach - 1))
const highest = (at: number, reach: number, end: number): number => Math.min(end - 1, Math.floor(at + reach))
/** How far the nearest of a thing's boxes is, and which it is, the first of those as near; Infinity where none is within `reach`. A ride asks this at every quarter of a square, and a wood is hundreds of boxes (D217). */
function nearest(p: At, boxes: readonly Box[], reach: number): { readonly gap: number; readonly box: Box } {
  const grid = gridOf(boxes)
  let gap = Infinity, at = 0
  if (!grid) boxes.forEach((b, i) => { const g = gapTo(p, b); if (g < gap) { gap = g; at = i } })
  else for (let y = lowest(p.y, reach), y1 = highest(p.y, reach, H), x0 = lowest(p.x, reach), x1 = highest(p.x, reach, W); y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = grid[y * W + x]!
    if (i < 0) continue
    const g = gapTo(p, boxes[i]!)
    if (g < gap || (g === gap && i < at)) { gap = g; at = i }
  }
  return { gap, box: boxes[at]! }
}

/** A sample of a ride from which a thing is near enough to be seen: which it is, how far off, and the nearest of its boxes. */
interface Pass { readonly i: number; readonly gap: number; readonly box: Box }
const passed = new WeakMap<readonly Sample[], { readonly pens: Map<number, readonly Pass[]>; readonly rest: WeakMap<readonly Box[], readonly Pass[]>; readonly beds: WeakMap<Box, readonly Pass[]> }>()
/** Where a ride passes a thing that stays where it is, or one that lives: kept as long as the ride is the same, for what else stands about changes nothing of it (D217). */
function passesBy(samples: readonly Sample[], { boxes, kind }: Pick<Thing, 'boxes' | 'kind'>): readonly Pass[] {
  let of = passed.get(samples)
  if (!of) passed.set(samples, (of = { pens: new Map(), rest: new WeakMap(), beds: new WeakMap() }))
  // A pen's one box is made anew with every park.
  const [x0, y0, x1] = boxes[0]!, pen = kind === 'animal' ? (y0 * W + x0) * W + x1 - x0 : -1
  let out = pen < 0 ? of.rest.get(boxes) : of.pens.get(pen)
  if (!out) {
    const { near, far } = still(kind) ? RIDE_SEES.still : RIDE_SEES.live, { beds } = of
    const along = (all: readonly Box[]): readonly Pass[] => samples.flatMap((p, i) => { const reach = near + (far - near) * upOf(p.h), { gap, box } = nearest(p, all, reach); return gap > reach ? [] : [{ i, gap, box }] })
    if (kind === 'garden') {
      // Bed by bed: with some of them gone the rest lie where they lay.
      const best: Pass[] = []
      for (const b of boxes) {
        let by = beds.get(b)
        if (!by) beds.set(b, (by = along([b])))
        for (const q of by) if (!best[q.i] || q.gap < best[q.i]!.gap) best[q.i] = q
      }
      // Without the samples it passes none from.
      out = best.filter((q) => q !== undefined)
    } else out = along(boxes)
    if (pen < 0) of.rest.set(boxes, out)
    else of.pens.set(pen, out)
  }
  return out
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
  /** From inside its home, through the glass. */
  readonly within?: true
  /** What the player set in its pen that brings it under the cable there, or null. */
  readonly brought: SceneryKind | null
  /** Which of its sort it is on this ride, from 1; and whether an older line shows it already. */
  readonly nth: number
  readonly sold: boolean
  /** Of whoever goes about: from where to where along the ride they are in sight. */
  readonly along?: readonly [number, number]
  /** And how many squares of it are right over their ground. */
  readonly right?: number
}
/** Keepers' works that show. */
export interface WorksMark {
  readonly mark: 'works'
  readonly at: number
  readonly from: number
  readonly to: number
  readonly worth: number
  /** The square of it that is nearest; on a line from zone to zone -1, and `spot` is its middle by the squares of whoever asks. */
  readonly cell: number
  readonly spot?: At
  /** Every square of them that is seen: what a roof would have to go over. */
  readonly cells: readonly number[]
  readonly what: BuildingKind | 'lane'
}
/** A stretch with nothing new. */
export interface DullMark { readonly mark: 'dull'; readonly at: number; readonly from: number; readonly to: number; readonly worth: number }
/** The best of them last. */
export interface FinaleMark { readonly mark: 'finale'; readonly at: number; readonly worth: number; readonly thing: Thing }
export type Mark = SightMark | WorksMark | DullMark | FinaleMark

/** What every ride says of itself, whatever carries its people: what the guests, the card and the strip read. */
export interface RideReading {
  /** The ride's id, or -1 for one that is only drawn. */
  readonly id: number
  readonly long: number
  readonly view: number
  readonly thrill: number
  /** People it can take up an hour. */
  readonly riders: number
  readonly marks: readonly Mark[]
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
}

/** What stays where it is and does nothing: seen from less far, and worth less. */
const LIVE = ['animal', 'herd', 'pack', 'hunt', 'flock', 'young', 'riders'] as const satisfies readonly SightKind[]
export const still = (k: SightKind): k is Exclude<SightKind, 'animal' | Roaming> => !(LIVE as readonly SightKind[]).includes(k)
const round2 = (n: number): number => Math.round(n * 100) / 100

/** Where a ride shows a thing best, what of its pen brought it there, and where it would have, were it not hidden; of whoever goes about, from where to where it is in sight, and how far right under the ride. */
interface Looked { readonly top: { readonly sample: Sample; readonly gap: number; readonly close: boolean; readonly rank: number; readonly within?: number } | null; readonly brought: { readonly kind: SceneryKind; readonly d: number } | null; readonly first: Sample | null; readonly from: number; readonly to: number; readonly right: number }
/** The same with what stood on the squares that were looked over, for as long as the ride passes the thing so. */
interface Kept<T> { readonly garden: readonly FbPiece[] | null; readonly seed: number; readonly glass: boolean; readonly stood: Float64Array; readonly found: T }
interface Memory<T> { readonly over: Int16Array; readonly ways: Kept<T>[] }
/** What was found the last times the same stood on those squares, or what is found now (D217). */
function recalled<T>(from: Lookout, { over, ways }: Memory<T>, glass: boolean, find: () => T): T {
  const { garden: { whole }, park: { mapSeed } } = from
  for (const w of ways) if (w.garden === whole && w.seed === mapSeed && w.glass === glass && standsSame(from, over, w.stood)) return w.found
  if (ways.length >= 12) ways.shift()
  const found = find()
  ways.push({ garden: whole, seed: mapSeed, glass, stood: standsOver(from, over), found })
  return found
}
const lookedOver = new WeakMap<readonly Pass[], Memory<Looked>>(), spoiledOver = new WeakMap<readonly Sample[], Memory<readonly WorksMark[]>>()
const cellsIn = ([x0, y0, x1, y1]: Box): number[] => Array.from({ length: (x1 - x0) * (y1 - y0) }, (_, i) => cellOf(x0 + (i % (x1 - x0)), y0 + Math.floor(i / (x1 - x0))))
const onceEach = (cells: readonly number[]): Int16Array => Int16Array.from(new Set(cells))
const inTheMiddle = (thing: Thing, box: Box): Point3 => ({ x: ((box[0] + box[2]) / 2) * CELL_WORLD_METRES, y: thing.topM, z: ((box[1] + box[3]) / 2) * CELL_WORLD_METRES })

/** Where a ride that passes a thing shows it best. */
function lookedAt(park: FbPark, samples: readonly Sample[], thing: Thing, passes: readonly Pass[], glass: boolean, share?: RideLook['share'], bearing?: Bearing): Looked {
  let top: Looked['top'] = null
  // What the player set in its pen that a low cabin passes: the animal is looked at there. Its mark stays where the ride shows it best, so that a rack never costs a line by moving it.
  let brought: Looked['brought'] = null
  const own = thing.kind === 'animal' ? furnitureOf(park, thing.pen!).map((q) => ({ kind: q.kind, x: middleOf(q).x / CELL_WORLD_METRES, y: middleOf(q).z / CELL_WORLD_METRES })) : []
  let first: Sample | null = null
  // Whoever goes about is in sight as long as the ride is near its ground, and is looked for a few times on the way.
  let from = Infinity, to = -Infinity, right = 0
  for (const { i, gap, box } of passes) {
    const sample = samples[i]!
    // Nobody looks out through blinds.
    if (sample.glass && bearing?.blinds) continue
    // Through a glass floor what lies straight below is close, however high.
    const close = isClose(sample.h) || (glass && gap === 0)
    const middle = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 }
    if (thing.heads !== undefined && (i % 4 === 0 || i === samples.length - 1) && !hidden(park, eyeAt(sample), thing, box)) { from = Math.min(from, sample.s); to = Math.max(to, sample.s); if (gap === 0) right += 4 * STEP }
    if (close) for (const p of own) { const d = apart(sample, p); if (d <= RIDE_SEES.brought.squares && (!brought || d < brought.d) && !hidden(park, eyeAt(sample), thing, box)) brought = { kind: p.kind, d } }
    // Close before far, slowly before fast, over it before beside it, and over its middle before its edge.
    // Seen from between them, in the glass that goes through where it lives.
    const within = sample.glass && gap === 0 && thing.kind in GLASS_VIEW ? placeAt(park, cellOf(Math.floor(sample.x), Math.floor(sample.y))) : undefined
    const rank = (within ? -50 : 0) + (close ? 0 : 100) + (share && share(sample) < 1 ? 30 : 0) + gap * 4 + 0.1 * apart(sample, middle)
    if (top && rank >= top.rank) continue
    if (hidden(park, eyeAt(sample), thing, box)) { first ??= sample; continue }
    top = { sample, gap, close, rank, ...(within ? { within: glassShare(bearing?.worn(within) ?? 0) } : {}) }
  }
  return { top, brought, first, from, to, right }
}
/** The sights of a ride, each once where it is seen best, in the order the line comes to them, before they are weighed against each other. */
function looks(park: FbPark, samples: readonly Sample[], glass: boolean, share?: RideLook['share'], bearing?: Bearing): { seen: Omit<SightMark, 'nth' | 'sold'>[]; behind: { pen: number; at: number }[] } {
  const seen: Omit<SightMark, 'nth' | 'sold'>[] = [], behind: { pen: number; at: number }[] = []
  // Whoever goes about, and what is seen from inside a tunnel, is looked for anew each time.
  const lookout = lookoutFor(park), open = !samples.some((p) => p.glass)
  for (const thing of thingsOf(park)) {
    const passes = passesBy(samples, thing)
    if (!passes.length) continue
    let memory = open && thing.heads === undefined ? lookedOver.get(passes) ?? null : undefined
    // What stands in a pen counts among what is looked over, for it may bring the animal there.
    if (memory === null) lookedOver.set(passes, (memory = { over: onceEach([...passes.flatMap(({ i, box }) => crossed(eyeAt(samples[i]!), inTheMiddle(thing, box))), ...(thing.kind === 'animal' ? cellsIn(thing.boxes[0]!) : [])]), ways: [] }))
    const look = (): Looked => lookedAt(park, samples, thing, passes, glass, share, bearing), { top, brought, first, from, to, right } = memory ? recalled(lookout, memory, glass, look) : look()
    if (!top) { if (first && thing.pen !== null) behind.push({ pen: thing.pen, at: first.s }); continue }
    const each = thing.heads === undefined ? RIDE_SEES.worth[thing.kind as Exclude<SightKind, Exclude<Roaming, 'herd'>>] : roamWorth(thing.kind as Roaming, thing.heads, to - from, right), by = brought?.kind ?? null
    seen.push({ mark: 'sight', thing, at: top.sample.s, worth: ((top.within === undefined ? (top.close ? each.close : each.far) : each.close + (GLASS_VIEW[thing.kind as keyof typeof GLASS_VIEW] - each.close) * top.within) + (by ? RIDE_SEES.brought.worth : 0)) * (share ? share(top.sample) : 1), close: top.close, over: top.gap === 0, brought: by, ...(top.within === undefined ? {} : { within: true }), ...(from <= to ? { along: [from, to] as const, right } : {}) })
  }
  spread(seen)
  return { seen: seen.sort((a, b) => a.at - b.at || (a.thing.key < b.thing.key ? -1 : 1)), behind }
}

/** Whether a ride can come right over where they go about, or only past it: nothing hangs over the net, and a yard and a loop are looked at from beside. */
const GROUND: Readonly<Record<Roaming, 'under' | 'round'>> = { herd: 'under', pack: 'under', hunt: 'under', flock: 'round', young: 'round', riders: 'round' }
/** What so many of them are worth who are in sight for `long` squares, of which it is `right` right over them. */
function roamWorth(kind: Roaming, heads: number, long: number, right: number): { readonly close: number; readonly far: number } {
  const R = RIDE_SEES.roams, { close, far, full } = R[kind], share = (R.one + (1 - R.one) * (full > 1 ? Math.min(1, (heads - 1) / (full - 1)) : 1)) * (R.glimpse + (1 - R.glimpse) * Math.min(1, Math.max(0, long) / (GROUND[kind] === 'under' ? R.long : R.long / 2))) * (GROUND[kind] === 'under' ? R.beside + (1 - R.beside) * Math.min(1, right / R.right) : 1)
  return { close: close * share, far: far * share }
}
/** The pack, the herd and the hunt go about on one ground: they are come upon one after another, not all three at the same square. */
function spread(seen: Omit<SightMark, 'nth' | 'sold'>[]): void {
  const PLACE: Partial<Record<SightKind, number>> = { pack: 0.2, herd: 0.5, hunt: 0.8 }
  seen.forEach((m, i) => {
    const on = seen.filter((o) => o.thing.boxes === m.thing.boxes), part = PLACE[m.thing.kind]
    // In the glass between them they are where the glass is, the pack a moment before the herd.
    if (m.within) { if (on.length > 1 && m.thing.kind === 'pack') seen[i] = { ...m, at: Math.max(0, m.at - 1) } } else if (on.length > 1 && m.along && part !== undefined) seen[i] = { ...m, at: m.along[0] + (m.along[1] - m.along[0]) * part }
  })
}

/** What of the keepers' works stands on a square and shows, or null. */
function worksOn(park: FbPark, c: number): { readonly cell: number; readonly what: BuildingKind | 'lane'; readonly id: number } | null {
  const k = park.kind[c]!
  // A lane that dives under a path does not show.
  if (isLane(k)) return k === KIND.under ? null : { cell: c, what: 'lane', id: -1 }
  const b = k === KIND.building ? buildingById(park, park.owner[c]!) : undefined
  return b && FB_BUILDING[b.kind].works ? { cell: c, what: b.kind, id: b.id } : null
}

/** The keepers' works a ride shows, kept with what stands on all the squares it has within reach. */
function spoils(park: FbPark, samples: readonly Sample[], glass: boolean): readonly WorksMark[] {
  let memory = spoiledOver.get(samples)
  if (!memory) {
    const over: number[] = []
    for (const p of samples) { const reach = worksReach(p); for (let y = lowest(p.y, reach); y <= highest(p.y, reach, H); y++) for (let x = lowest(p.x, reach); x <= highest(p.x, reach, W); x++) over.push(y * W + x) }
    spoiledOver.set(samples, (memory = { over: onceEach(over), ways: [] }))
  }
  return recalled(lookoutFor(park), memory, glass, () => spoiled(park, samples, glass))
}
const worksReach = (p: Sample): number => RIDE_SEES.works.near + (RIDE_SEES.works.far - RIDE_SEES.works.near) * upOf(p.h)
/** Each house once, where it is nearest; each stretch of lane by its length. */
function spoiled(park: FbPark, samples: readonly Sample[], glass: boolean): WorksMark[] {
  const houses = new Map<number, { at: number; gap: number; cell: number; cells: Set<number>; what: BuildingKind; from: number; to: number }>()
  const lanes: { from: number; to: number; cell: number; cells: Set<number> }[] = []
  let open: (typeof lanes)[number] | null = null
  // Whoever hangs over a planted roof sees the roof. By lines of sight alone a cabin where the cable sags looked in under its
  // edge, or from inside it, and a roof over the very squares that were seen gave nothing (played by hand, 2026-12-23).
  const roofOver = pieceAt(park.decor, true)
  for (const p of samples) {
    const reach = worksReach(p)
    const lane: number[] = []
    for (let y = lowest(p.y, reach), y1 = highest(p.y, reach, H), x0 = lowest(p.x, reach), x1 = highest(p.x, reach, W); y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w = worksOn(park, y * W + x)
      if (!w) continue
      const box = [xOf(w.cell), yOf(w.cell), xOf(w.cell) + 1, yOf(w.cell) + 1] as const
      const gap = gapTo(p, box)
      if (gap > reach || roofOver(cornerSpot(w.cell))) continue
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
const WONDER: Readonly<Record<Roaming, number>> = { herd: 200, pack: 260, hunt: 380, flock: 260, young: 200, riders: 150 }
const wonder = ({ thing, worth, within }: Pick<SightMark, 'thing' | 'worth' | 'within'>): number => worth * (within ? 1.8 : 1) * (thing.species ? FB_SPECIES[thing.species].crowd : thing.heads !== undefined ? WONDER[thing.kind as Roaming] : thing.kind === 'herd' ? 500 : 40)

/** How a ride looks at what it passes. */
export interface RideLook {
  /** Through its floor what lies straight below is close, however high; works too. */
  readonly glass?: boolean
  /** It ends where it began: only one end of it is an end. */
  readonly ring: boolean
  /** Sights another ride already shows (Thing.key): they count half. */
  readonly older?: ReadonlySet<string>
  /** It goes by there too fast to be looked at: the share that is left of what it is worth, 1 for all of it. */
  readonly share?: (p: Sample) => number
  /** How those behind its glass bear it. */
  readonly bearing?: Bearing
}
/** Squares between two places of a ride from which somebody is seen going about. */
function inSight(sights: readonly SightMark[], from: number, to: number): number {
  let sum = 0, last = from
  for (const [a, b] of sights.flatMap((m) => (m.along ? [m.along] : [])).sort((p, q) => p[0] - q[0])) { const lo = Math.max(a, last), hi = Math.min(b, to); if (hi > lo) { sum += hi - lo; last = hi } }
  return sum
}
export interface Shows {
  readonly marks: readonly Mark[]
  readonly sights: readonly SightMark[]
  readonly hidden: readonly { readonly pen: number; readonly at: number }[]
  readonly best: SightMark | null
  readonly worst: WorksMark | DullMark | null
  readonly view: number
}
/** What a ride passes on one ground, before it is weighed: a line from zone to zone goes over several (areas/farRead.ts). `beds`: where along it samples lie over beds laid out together. */
export interface Passing { readonly seen: readonly Omit<SightMark, 'nth' | 'sold'>[]; readonly behind: Shows['hidden']; readonly works: readonly WorksMark[]; readonly beds: readonly number[] }
export function passingOn(park: FbPark, samples: readonly Sample[], look: Omit<RideLook, 'ring' | 'older'>): Passing {
  const { seen, behind } = looks(park, samples, look.glass === true, look.share, look.bearing), beds = thingsOf(park).find((t) => t.kind === 'garden')
  return { seen, behind, works: spoils(park, samples, look.glass === true), beds: beds ? passesBy(samples, beds).map(({ i }) => samples[i]!.s) : [] }
}
export const showsOf = (park: FbPark, samples: readonly Sample[], long: number, look: RideLook): Shows => weighed(passingOn(park, samples, look), long, look)
/** All that a ride passes from one end to the other, weighed against each other. */
export function weighed({ seen, behind, works, beds }: Passing, long: number, look: Pick<RideLook, 'ring' | 'older'>): Shows {
  const count = new Map<string, number>()
  const sights = seen.map((m): SightMark => {
    const nth = (count.get(m.thing.sort) ?? 0) + 1, sold = look.older?.has(m.thing.key) === true
    count.set(m.thing.sort, nth)
    return { ...m, nth, sold, worth: round2(m.worth * RIDE_SEES.again[Math.min(nth, RIDE_SEES.again.length) - 1]! * (sold ? RIDE_SEES.sold : 1)) }
  })
  const marks: Mark[] = [...sights, ...works]
  // Nothing new for a while: between the stations, whatever is seen again. Going over beds he has laid out together is something for as long as it lasts, though a
  // garden counts once (day-5, D186: her fields lay right under a stretch, and the card still said "nothing new after the first tower").
  const overBeds = (from: number, to: number): number => beds.filter((s) => s > from && s < to).length * STEP
  const fresh = [0, ...sights.map((m) => m.at), long]
  for (let i = 1; i < fresh.length; i++) {
    const from = fresh[i - 1]!, to = fresh[i]!, over = to - from - RIDE_SEES.dullAfter - Math.min(RIDE_SEES.roams.holds, inSight(sights, from, to)) - overBeds(from, to)
    if (over > 0.5) marks.push({ mark: 'dull', at: (from + to) / 2, from, to, worth: -round2(Math.min(RIDE_SEES.dullMost, RIDE_SEES.dull * over)) })
  }
  const best = sights.reduce<SightMark | null>((a, b) => (!a || wonder(b) > wonder(a) ? b : a), null)
  const live = sights.filter((m) => !still(m.thing.kind))
  // Both ends of a ride that goes there and back are an end.
  const atEnd = best && (long - best.at <= RIDE_SEES.dullAfter && best === live.at(-1) || (!look.ring && best.at <= RIDE_SEES.dullAfter && best === live[0]))
  if (best && live.length > 1 && atEnd) marks.push({ mark: 'finale', at: best.at, worth: RIDE_SEES.finale, thing: best.thing })
  marks.sort((a, b) => a.at - b.at)
  const view = Math.min(RIDE_SEES.most, Math.max(0, round2(marks.reduce((n, m) => n + m.worth, 0))))
  const bad = marks.filter((m): m is WorksMark | DullMark => m.mark === 'works' || m.mark === 'dull')
  const worst = bad.reduce<WorksMark | DullMark | null>((a, b) => (!a || b.worth < a.worth ? b : a), null)
  return { marks, sights, hidden: behind, best, worst, view }
}
