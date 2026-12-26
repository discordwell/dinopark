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

/** What stood between a platform and a square, and whether that was seen past it. */
interface Kept { readonly seed: number; readonly stood: Float64Array; readonly seen: boolean }
/** All that stood round a platform, in the order of ROUND, and what was seen of it: 1, or 2 where it is not, as far as anybody has asked. */
interface Whole { readonly seed: number; readonly stood: Float64Array; readonly seen: Uint8Array }
/** By the platform and the way it faces; and by the square as well. One for each garden the player laid out. */
interface Memory { readonly round: Map<number, Whole[]>; readonly squares: Map<number, Kept[]> }
const newMemory = (): Memory => ({ round: new Map(), squares: new Map() })
const byGarden = new WeakMap<readonly FbPiece[], Memory>(), bare = newMemory()
/** Ways that the ground is remembered, and squares whose ground is, before it is all forgotten. */
const WAYS = { round: 16, square: 8 } as const, MOST = 20_000
function memoryOf({ whole }: Garden): Memory {
  let of = whole ? byGarden.get(whole) : bare
  if (!of) byGarden.set(whole!, (of = newMemory()))
  if (of.squares.size > MOST) { of.squares.clear(); of.round.clear() }
  return of
}

const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const HOUSES = Object.keys(STANDS_M.building) as readonly BuildingKind[]
type Garden = ReturnType<typeof gardenOf>
/** What stands on a square, as a number: everything that `hides` and `lookedAt` read of it, by its kind first. */
function standsOn(park: Seen, cell: number, gone: Garden['trimmed']): number {
  const k = park.kind[cell]!, ridge = park.terrain[cell] === 'ridge'
  let more = 0
  if (k === KIND.building) more = houseOn(park, park.owner[cell]!)
  else if (k === KIND.under) {
    // A lane under a walk is looked at where it comes out, on the sides on which a lane goes on.
    if (ridge) more = 16
    ARMS.forEach(([i, j], n) => { const c = cellOf(xOf(cell) + i, yOf(cell) + j); if (c >= 0 && isLane(park.kind[c]!)) more += 1 << n })
  } else if (ridge) more = 1
  else if (k === KIND.free && park.terrain[cell] === 'forest') more = 2
  return k + 8 * more + (gone.size ? 2 ** 20 * (gone.get(cell)?.mark ?? 0) : 0)
}
/** A house by its kind and its corner; what a ride stands on is looked through. */
function houseOn(park: Seen, id: number): number {
  if (park.lines?.some((l) => l.id === id) || park.coasters?.some((c) => c.id === id)) return 1
  const b = park.buildings.find((x) => x.id === id)
  return b ? HOUSES.length * (1 + b.corner) + HOUSES.indexOf(b.kind) : 2
}
/** Whether what stands there is works, as rules.ts worksMask has it. */
function isWorks(stands: number): boolean {
  const k = stands % 8, house = Math.floor(stands / 8) % 2 ** 17
  return k === KIND.lane || k === KIND.under || (k === KIND.building && house >= HOUSES.length && FB_BUILDING[HOUSES[house % HOUSES.length]!].works)
}

/** A ground as it is looked over: what stands on each square, as somebody asks; -1 where nobody has. One for all the platforms of it. */
export interface Lookout { readonly park: Seen & Pick<FbPark, 'sightlines'>; readonly stood: Float64Array; readonly garden: Garden }
export const lookoutOf = (park: Lookout['park']): Lookout => ({ park, stood: new Float64Array(W * H).fill(-1), garden: gardenOf(park) })
/** The same once something was laid on these squares, which makes `park` of it: there it is asked again, and beside them, where a lane under a walk may go on now. */
export function lookoutWith(was: Lookout, park: Lookout['park'], laid: readonly number[]): Lookout {
  const stood = was.stood.slice()
  for (const c of laid) { stood[c] = -1; for (const [i, j] of ARMS) { const n = cellOf(xOf(c) + i, yOf(c) + j); if (n >= 0) stood[n] = -1 } }
  return { park, stood, garden: was.garden }
}
const standing = ({ park, stood, garden }: Lookout, cell: number): number => (stood[cell] === -1 ? (stood[cell] = standsOn(park, cell, garden.trimmed)) : stood[cell]!)

const now = new Float64Array(ROUND.length)
/** What is known of the ground round a platform as it stands. */
function wholeAt(from: Lookout, memory: Memory, spot: number, facing: number): Whole {
  const { mapSeed } = from.park, x0 = xOf(spot), y0 = yOf(spot), key = spot * (TURNS.length + 1) + facing
  let ways = memory.round.get(key)
  if (!ways) memory.round.set(key, (ways = []))
  for (let i = 0; i < ROUND.length; i++) now[i] = cellOf(x0 + ROUND[i]!.x, y0 + ROUND[i]!.y) < 0 ? -2 : standing(from, spot + ROUND[i]!.on)
  for (const as of ways) {
    let i = as.seed === mapSeed ? 0 : -1
    while (i >= 0 && i < ROUND.length && as.stood[i] === now[i]) i++
    if (i === ROUND.length) return as
  }
  if (ways.length >= WAYS.round) ways.shift()
  const whole: Whole = { seed: mapSeed, stood: now.slice(), seen: new Uint8Array(ROUND.length) }
  ways.push(whole)
  return whole
}
/** Whether a square is seen from a platform whose ground was read: traced where nobody has yet with the same between them. */
function isSeen({ park, stood }: Lookout, memory: Memory, spot: number, facing: number, look: number): boolean {
  const { between, on } = ROUND[look]!, key = (spot * ROUND.length + look) * (TURNS.length + 1) + facing
  let ways = memory.squares.get(key)
  if (!ways) memory.squares.set(key, (ways = []))
  for (const as of ways) {
    let i = as.seed === park.mapSeed ? 0 : -1
    while (i >= 0 && i < between.length && as.stood[i] === stood[spot + between[i]!]) i++
    if (i === between.length) return as.seen
  }
  if (ways.length >= WAYS.square) ways.shift()
  const seen = worksSeen(park, eyesAt(spot, facing ? TURNS[facing - 1] : undefined), spot + on) > LOOKS.glimpse
  ways.push({ seed: park.mapSeed, stood: Float64Array.from(between, (b) => stood[spot + b]!), seen })
  return seen
}

/** The cells within the unspoilt distance of `spot`, nearest first. */
export const cellsRound = (spot: number): number[] => ROUND.map(({ x, y }) => cellOf(xOf(spot) + x, yOf(spot) + y)).filter((c) => c >= 0)

/**
 * R289: of the works within the unspoilt distance of a platform, those its guests see, nearest first: a hedge, a wall, a
 * house or a wood that stands between hides them (hides.ts). In a park without `sightlines` all of them count, as they always did.
 * `among`: only of the squares marked there.
 */
export function worksInView(from: Lookout, spot: number, turn?: Turn, among?: Uint8Array): number[] {
  const out: number[] = [], facing = turn ? TURNS.indexOf(turn) + 1 : 0
  if (spot < 0) return out
  const x0 = xOf(spot), y0 = yOf(spot)
  let whole: Whole | null = null, memory: Memory | null = null
  for (let i = 0; i < ROUND.length; i++) {
    const { x, y, on } = ROUND[i]!
    if (cellOf(x0 + x, y0 + y) < 0 || (among && !among[spot + on]) || !isWorks(standing(from, spot + on))) continue
    if (from.park.sightlines) {
      if (!whole || !memory) whole = wholeAt(from, (memory = memoryOf(from.garden)), spot, facing)
      if ((whole.seen[i] ||= isSeen(from, memory, spot, facing, i) ? 1 : 2) !== 1) continue
    }
    out.push(spot + on)
  }
  return out
}
