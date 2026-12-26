/**
 * What the guests at a platform see of the works round it (R289), and the memory that keeps it (D217). For every place a pen might go the lane to it is tried, and
 * for every lane every platform is asked again; but whether a square is seen hangs on nothing but what stands between the platform and it. So each answer is kept by
 * that, whatever park it was worked out in, and a line of sight is traced once for all the parks that are alike there.
 */
import { STARS, type BuildingKind } from '../data/frontBack.ts'
import { LOOKS, STANDS_M } from '../data/scenery.ts'
import { eyesAt, gardenOf, worksSeen, type Seen } from './hides.ts'
import { H, KIND, TURNS, W, cellOf, isLane, xOf, yOf, type FbPark, type FbPiece, type Turn } from './park.ts'

const R = STARS.unspoiltCells, SIDE = 2 * R + 1
/** A square that is looked at, from the platform: its place in the square of squares round it, and how many squares of the site on from the platform's all those lie that are between the two, both among them. */
interface Look { readonly x: number; readonly y: number; readonly at: number; readonly between: readonly number[] }
const far = (l: Pick<Look, 'x' | 'y'>): number => Math.max(Math.abs(l.x), Math.abs(l.y))
/** Nearest first, then as the site counts them. */
const ROUND: readonly Look[] = Array.from({ length: SIDE * SIDE }, (_, at): Look => {
  const x = (at % SIDE) - R, y = Math.floor(at / SIDE) - R, between: number[] = []
  for (let j = Math.min(0, y); j <= Math.max(0, y); j++) for (let i = Math.min(0, x); i <= Math.max(0, x); i++) between.push(j * W + i)
  return { x, y, at, between }
}).sort((a, b) => far(a) - far(b) || a.at - b.at)

/** What stood between, and whether the square was seen past it. */
interface Kept { readonly seed: number; readonly stood: Float64Array; readonly seen: boolean }
/** By what the player had laid out; and by the platform, the way it faces and the square. */
type Memory = Map<number, Kept[]>
const byDecor = new WeakMap<readonly FbPiece[], Memory>()
const bare: Memory = new Map()
/** Ways the ground between two squares is remembered, and squares whose ground is, where nothing is laid out. */
const WAYS = 24, MOST = 20_000

/** What stands on a square, as a number: everything that `hides` and `lookedAt` read of it. `gone`: where his garden is not as it was laid. */
const standsOn = (park: Seen, cell: number, gone: Garden['trimmed']): number => landOn(park, cell) + 2 ** 20 * (gone.get(cell)?.mark ?? 0)
function landOn(park: Seen, cell: number): number {
  const k = park.kind[cell]!
  if (k === KIND.building) return k + 8 * houseOn(park, park.owner[cell]!)
  // A lane under a walk is looked at where it comes out, on the sides on which a lane goes on.
  if (k === KIND.under) return k + 8 * (ARMS.reduce((m, [i, j], n) => { const c = cellOf(xOf(cell) + i, yOf(cell) + j); return c >= 0 && isLane(park.kind[c]!) ? m | (1 << n) : m }, 0) + (park.terrain[cell] === 'ridge' ? 16 : 0))
  return k + 8 * (park.terrain[cell] === 'ridge' ? 1 : k === KIND.free && park.terrain[cell] === 'forest' ? 2 : 0)
}
const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const HOUSES = Object.keys(STANDS_M.building) as readonly BuildingKind[]
/** A house by its kind and its corner; what a ride stands on is looked through. */
function houseOn(park: Seen, id: number): number {
  if (park.lines?.some((l) => l.id === id) || park.coasters?.some((c) => c.id === id)) return 1
  const b = park.buildings.find((x) => x.id === id)
  return b ? 3 + b.corner * HOUSES.length + HOUSES.indexOf(b.kind) : 2
}

type Garden = ReturnType<typeof gardenOf>
function memoryOf({ whole }: Garden): Memory {
  if (!whole) { if (bare.size > MOST) bare.clear(); return bare }
  let of = byDecor.get(whole)
  if (!of) byDecor.set(whole, (of = new Map()))
  return of
}

/** The works cells within the unspoilt distance of `spot`, nearest first, whatever stands between. */
export function spoilersOf(works: Uint8Array, spot: number): number[] {
  const out: number[] = []
  if (spot < 0) return out
  const x0 = xOf(spot), y0 = yOf(spot)
  for (const { x, y } of ROUND) { const c = cellOf(x0 + x, y0 + y); if (c >= 0 && works[c]) out.push(c) }
  return out
}

/** What stands on each square of a ground, as somebody asks (standsOn); -1 where nobody has. For whoever asks from many platforms of one ground. */
export type Stood = Float64Array
/** None asked yet; or as it was before a lane was laid on these squares: there it is asked again, and beside them, where a lane under a walk may go on now. */
export function stoodOn(was?: Stood, laid: readonly number[] = []): Stood {
  const out = was?.slice() ?? new Float64Array(W * H).fill(-1)
  for (const c of laid) { out[c] = -1; for (const [i, j] of ARMS) { const n = cellOf(xOf(c) + i, yOf(c) + j); if (n >= 0) out[n] = -1 } }
  return out
}

/**
 * R289: of the works within the unspoilt distance of a platform, those its guests see, nearest first: a hedge, a wall, a
 * house or a wood that stands between hides them (hides.ts). In a park without `sightlines` all of them count, as they always did.
 */
export function worksInView(park: Seen & Pick<FbPark, 'sightlines'>, works: Uint8Array, spot: number, turn?: Turn, stood: Stood = stoodOn()): number[] {
  if (!park.sightlines) return spoilersOf(works, spot)
  const out: number[] = []
  if (spot < 0) return out
  const x0 = xOf(spot), y0 = yOf(spot)
  let memory: Memory | null = null, garden: Garden | null = null
  for (const { x, y, at, between } of ROUND) {
    const c = cellOf(x0 + x, y0 + y)
    if (c < 0 || !works[c]) continue
    if (!memory || !garden) { garden = gardenOf(park); memory = memoryOf(garden) }
    for (let i = 0; i < between.length; i++) { const b = spot + between[i]!; if (stood[b] === -1) stood[b] = standsOn(park, b, garden.trimmed) }
    const key = ((spot * SIDE * SIDE + at) * (TURNS.length + 1)) + (turn ? TURNS.indexOf(turn) + 1 : 0)
    let ways = memory.get(key)
    if (!ways) memory.set(key, (ways = []))
    let kept: Kept | null = null
    for (let w = 0; w < ways.length && !kept; w++) {
      const as = ways[w]!
      let i = as.seed === park.mapSeed ? 0 : -1
      while (i >= 0 && i < between.length && as.stood[i] === stood[spot + between[i]!]) i++
      if (i === between.length) kept = as
    }
    if (!kept) {
      if (ways.length >= WAYS) ways.shift()
      ways.push((kept = { seed: park.mapSeed, stood: Float64Array.from(between, (b) => stood[spot + b]!), seen: worksSeen(park, eyesAt(spot, turn), c) > LOOKS.glimpse }))
    }
    if (kept.seen) out.push(c)
  }
  return out
}
