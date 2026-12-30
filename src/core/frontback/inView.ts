/**
 * What the guests at a platform see of the works round it (R289), and the memory that keeps it (D217). For every place a pen might go the lane to it is tried, and
 * for every lane every platform is asked again; but whether a square is seen hangs on nothing but what stands between the platform and it. So each answer is kept by
 * that, whatever park it was worked out in, and a line of sight is traced once for all the parks that are alike there.
 */
import { FB_BUILDING, STARS, type BuildingKind } from '../data/frontBack.ts'
import { LOOKS, STANDS_M } from '../data/scenery.ts'
import { eyesAt, gardenOf, worksSeen, type Seen } from './hides.ts'
import { H, KIND, TURNS, W, cellOf, isLane, xOf, yOf, type FbPark, type FbPiece, type Turn } from './park.ts'

const R = STARS.unspoiltCells, SIDE = 2 * R + 1
/** A square that is looked at, from the platform, and how many squares of the site on from the platform's it lies; and as many for all that lie between the two, both among them. */
interface Look { readonly x: number; readonly y: number; readonly on: number; readonly between: readonly number[] }
const far = (l: Pick<Look, 'x' | 'y'>): number => Math.max(Math.abs(l.x), Math.abs(l.y))
/** Nearest first, then as the site counts them. */
const ROUND: readonly Look[] = Array.from({ length: SIDE * SIDE }, (_, at): Look => {
  const x = (at % SIDE) - R, y = Math.floor(at / SIDE) - R, between: number[] = []
  for (let j = Math.min(0, y); j <= Math.max(0, y); j++) for (let i = Math.min(0, x); i <= Math.max(0, x); i++) between.push(j * W + i)
  return { x, y, on: y * W + x, between }
}).sort((a, b) => far(a) - far(b) || a.on - b.on)
/** Which of them a square is, by its row and its column among them. */
const LOOK_AT = Array.from({ length: SIDE * SIDE }, (_, at) => ROUND.findIndex(({ x, y }) => x === (at % SIDE) - R && y === Math.floor(at / SIDE) - R))

/** What stood between a platform and a square, and whether that was seen past it. */
interface Kept { readonly seed: number; readonly stood: Float64Array; readonly seen: boolean }
/** By the platform, the way it faces and the square. One for each garden the player laid out. */
type Memory = Map<number, Kept[]>
const byGarden = new WeakMap<readonly FbPiece[], Memory>(), bare: Memory = new Map()
/** Ways that the ground between two squares is remembered, and how many such grounds, before all of them are forgotten. */
const WAYS = 32, MOST = 20_000
function memoryOf({ whole }: Garden): Memory {
  let of = whole ? byGarden.get(whole) : bare
  if (!of) byGarden.set(whole!, (of = new Map()))
  if (of.size > MOST) of.clear()
  return of
}

const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const HOUSES = Object.keys(STANDS_M.building) as readonly BuildingKind[]
type Garden = ReturnType<typeof gardenOf>
/** What the garden's own number is counted by on a square, over what else stands there: a house by its corner is far below it. */
const MARK = 1 << 20
/** What stands on a square, as a number: everything that `hides` and `lookedAt` read of it, by its kind first. */
function standsOn({ park, kind, terrain, garden: { trimmed: gone } }: Lookout, cell: number): number {
  const k = kind[cell]!, land = terrain[cell], ridge = land === 'ridge'
  let more = 0
  if (k === KIND.building) more = houseOn(park, park.owner[cell]!)
  else if (k === KIND.under) {
    // A lane under a walk is looked at where it comes out, on the sides on which a lane goes on in the open; nowhere where it goes on under the walk alone.
    let on = 0, bridged = false
    ARMS.forEach(([i, j], n) => { const c = cellOf(xOf(cell) + i, yOf(cell) + j), l = c < 0 ? KIND.free : kind[c]!; if (l === KIND.lane) on += 1 << n; else if (isLane(l)) bridged = true })
    more = on + (ridge ? 16 : 0) + (bridged && on === 0 ? 32 : 0)
  } else if (ridge) more = 1
  else if (k === KIND.free && land === 'forest') more = 2
  return k + 8 * more + (gone.size ? MARK * (gone.get(cell)?.mark ?? 0) : 0)
}
/** A house by its kind and its corner; what a ride stands on is looked through. */
function houseOn(park: Seen, id: number): number {
  if (park.lines?.some((l) => l.id === id) || park.coasters?.some((c) => c.id === id)) return 1
  const b = park.buildings.find((x) => x.id === id)
  return b ? HOUSES.length * (1 + b.corner) + HOUSES.indexOf(b.kind) : 2
}
/** Whether what stands on a square is works, as rules.ts worksMask has it. */
function isWorks(from: Lookout, cell: number): boolean {
  const k = from.kind[cell]!
  if (k !== KIND.building) return k === KIND.lane || k === KIND.under
  const house = Math.floor(standing(from, cell) / 8) % (MARK / 8)
  return house >= HOUSES.length && FB_BUILDING[HOUSES[house % HOUSES.length]!].works
}

/** A ground as it is looked over: what stands on each square, as somebody asks, -1 where nobody has; and the works in view from its platforms, likewise. */
export interface Lookout {
  readonly park: Seen & Pick<FbPark, 'sightlines'>
  readonly kind: Uint8Array
  readonly terrain: FbPark['terrain']
  readonly stood: Float64Array
  readonly garden: Garden
  readonly inView: Map<number, readonly number[]>
  /** What was in view on the ground this one was made of, and the squares on which it is not as that was: from a platform that is near to none of them it is so still. */
  readonly before: { readonly inView: Map<number, readonly number[]>; readonly laid: readonly number[] } | null
}
export const lookoutOf = (park: Lookout['park']): Lookout => ({ park, kind: park.kind, terrain: park.terrain, stood: new Float64Array(W * H).fill(-1), garden: gardenOf(park), inView: new Map(), before: null })
/** The same once something was laid on these squares, which makes `park` of it: there it is asked again, and beside them, where a lane under a walk may go on now. */
export function lookoutWith(was: Pick<Lookout, 'stood' | 'garden' | 'inView'>, park: Lookout['park'], laid: readonly number[], garden = was.garden): Lookout {
  const stood = was.stood.slice()
  for (const c of laid) { stood[c] = -1; for (const [i, j] of ARMS) { const n = cellOf(xOf(c) + i, yOf(c) + j); if (n >= 0) stood[n] = -1 } }
  return { park, kind: park.kind, terrain: park.terrain, stood, garden, inView: new Map(), before: { inView: was.inView, laid } }
}
/** `was`: without the park it was of, which nobody is to be kept from forgetting. */
interface LookoutKept { readonly park: Lookout['park']; was: Pick<Lookout, 'stood' | 'garden' | 'inView'> | null; readonly laid: readonly number[]; /** Worked out when somebody looks. */ out: Lookout | null }
const lookouts = new WeakMap<Uint8Array, LookoutKept>()
/** The lookout of a park that is done, kept with its ground: worked out from that of the park it was before, where only these squares were laid anew and some of his garden may have gone. */
export const keepLookout = (park: Lookout['park'], { stood, garden, inView }: Lookout, laid: readonly number[]): void => { lookouts.set(park.kind, { park, was: { stood, garden, inView }, laid, out: null }) }
function lookoutSince(kept: LookoutKept): Lookout {
  const { park, laid } = kept, was = kept.was!, garden = gardenOf(park)
  kept.was = null
  return (kept.out = garden.whole === was.garden.whole ? lookoutWith(was, park, [...laid, ...garden.trimmed.keys(), ...was.garden.trimmed.keys()], garden) : lookoutOf(park))
}
/** That one, or one nobody has looked from yet. */
export function lookoutFor(park: Lookout['park']): Lookout {
  const had = lookouts.get(park.kind), as = had?.park
  return had && as && as.owner === park.owner && as.terrain === park.terrain && as.decor === park.decor && as.lines === park.lines && as.coasters === park.coasters && as.mapSeed === park.mapSeed && as.sightlines === park.sightlines ? had.out ?? lookoutSince(had) : lookoutOf(park)
}
/** What stands on some squares, as numbers that differ where it does. */
export function standsOver(from: Lookout, cells: ArrayLike<number>): Float64Array {
  const out = new Float64Array(cells.length)
  for (let i = 0; i < out.length; i++) out[i] = standing(from, cells[i]!)
  return out
}
/** Whether the same stands on them there. */
export function standsSame(from: Lookout, cells: ArrayLike<number>, stood: Float64Array): boolean {
  let i = 0
  while (i < stood.length && standing(from, cells[i]!) === stood[i]) i++
  return i === stood.length
}
const standing = (from: Lookout, cell: number): number => { const { stood } = from, had = stood[cell]!; return had === -1 ? (stood[cell] = standsOn(from, cell)) : had }

/** Whether a square is seen from a platform: traced where nobody has yet with the same between them. `as`: the park as it is looked at, where that is not the one that stands there. */
function isSeen(from: Lookout, memory: Memory, spot: number, facing: number, look: number, as?: () => Seen): boolean {
  const { park, stood } = from, { mapSeed } = park, { between, on } = ROUND[look]!, key = (spot * ROUND.length + look) * (TURNS.length + 1) + facing
  for (let i = 0; i < between.length; i++) standing(from, spot + between[i]!)
  let ways = memory.get(key)
  if (!ways) memory.set(key, (ways = []))
  for (const was of ways) {
    let i = was.seed === mapSeed ? 0 : -1
    while (i >= 0 && i < between.length && was.stood[i] === stood[spot + between[i]!]) i++
    if (i === between.length) return was.seen
  }
  if (ways.length >= WAYS) ways.shift()
  const seen = worksSeen(as?.() ?? park, eyesAt(spot, facing ? TURNS[facing - 1] : undefined), spot + on) > LOOKS.glimpse
  ways.push({ seed: mapSeed, stood: Float64Array.from(between, (b) => stood[spot + b]!), seen })
  return seen
}
/** Whether a platform would see a lane that lay on this one free square within the unspoilt distance of it, and on no other that is free now. */
export function wouldSee(from: Lookout, spot: number, turn: Turn, cell: number): boolean {
  const x = xOf(cell) - xOf(spot), y = yOf(cell) - yOf(spot), { park, stood, garden } = from
  if (Math.abs(x) > R || Math.abs(y) > R) return false
  const look = LOOK_AT[(y + R) * SIDE + x + R]!, was = stood[cell]!
  stood[cell] = KIND.lane + (garden.trimmed.size ? MARK * (garden.trimmed.get(cell)?.mark ?? 0) : 0)
  const seen = isSeen(from, memoryOf(garden), spot, TURNS.indexOf(turn) + 1, look, () => { const kind = park.kind.slice(); kind[cell] = KIND.lane; return { ...park, kind } })
  stood[cell] = was
  return seen
}

/** The cells within the unspoilt distance of `spot`, nearest first. */
export const cellsRound = (spot: number): readonly number[] => looksFrom(spot).cells
/** Those on the site, and which look each is. */
interface Looks { readonly cells: readonly number[]; readonly looks: readonly number[] }
const looksAt: Looks[] = []
function looksFrom(spot: number): Looks {
  let out = looksAt[spot]
  if (!out) {
    const looks = ROUND.flatMap(({ x, y }, i) => (cellOf(xOf(spot) + x, yOf(spot) + y) < 0 ? [] : [i]))
    looksAt[spot] = out = { looks, cells: looks.map((i) => spot + ROUND[i]!.on) }
  }
  return out
}

/**
 * R289: of the works within the unspoilt distance of a platform, those its guests see, nearest first: a hedge, a wall, a
 * house or a wood that stands between hides them (hides.ts). In a park without `sightlines` all of them count, as they always did.
 * `among`: only of the squares marked there.
 */
export function worksInView(from: Lookout, spot: number, turn?: Turn, among?: Uint8Array): readonly number[] {
  if (spot < 0) return []
  const facing = turn ? TURNS.indexOf(turn) + 1 : 0
  if (among) return lookedOver(from, spot, facing, among)
  const key = spot * (TURNS.length + 1) + facing, { before } = from
  let out = from.inView.get(key)
  if (!out) {
    const as = before && !before.laid.some((c) => Math.abs(xOf(c) - xOf(spot)) <= R + 1 && Math.abs(yOf(c) - yOf(spot)) <= R + 1) ? before.inView : null
    out = as?.get(key) ?? lookedOver(from, spot, facing)
    from.inView.set(key, out)
    as?.set(key, out)
  }
  return out
}
function lookedOver(from: Lookout, spot: number, facing: number, among?: Uint8Array): readonly number[] {
  const out: number[] = [], { cells, looks } = looksFrom(spot), open = !from.park.sightlines
  let memory: Memory | null = null
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]!
    if ((!among || among[c]) && isWorks(from, c) && (open || isSeen(from, (memory ??= memoryOf(from.garden)), spot, facing, looks[i]!))) out.push(c)
  }
  return out
}
