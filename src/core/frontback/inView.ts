/**
 * What the guests at a platform see of the works round it (R289), and the memory that keeps it (D217). For every place a pen might go the lane to it is tried, and
 * for every lane every platform is asked again; but nothing further off than these few squares changes what is seen from one. So the answer is kept by what stands on
 * the squares round the platform, whatever park they are of, and a line of sight is traced once for all the parks that are alike there.
 */
import { STARS, type BuildingKind } from '../data/frontBack.ts'
import { LOOKS, STANDS_M } from '../data/scenery.ts'
import { eyesAt, worksSeen, type Seen } from './hides.ts'
import { H, KIND, TURNS, W, cellOf, isLane, xOf, yOf, type FbPark, type FbPiece, type Turn } from './park.ts'

const R = STARS.unspoiltCells
/** The square of squares that is remembered: one more on every side than is looked at, for a lane under a walk is looked at where it comes out (hides.ts lookedAt). */
const FAR = R + 1, SIDE = 2 * FAR + 1
/** The squares that are looked at, nearest first, then as the site counts them; `at`: their place among the remembered. */
const ROUND: readonly { readonly x: number; readonly y: number; readonly at: number }[] = Array.from({ length: SIDE * SIDE }, (_, at) => ({ x: (at % SIDE) - FAR, y: Math.floor(at / SIDE) - FAR, at }))
  .filter(({ x, y }) => Math.abs(x) <= R && Math.abs(y) <= R).sort((a, b) => Math.max(Math.abs(a.x), Math.abs(a.y)) - Math.max(Math.abs(b.x), Math.abs(b.y)) || a.at - b.at)

/** One way things stood round a platform: what stood on each square, and which of them are seen, 1, or not, 2, as far as anybody has asked. */
interface Kept { readonly seed: number; readonly stood: Int32Array; readonly seen: Uint8Array }
/** By what the player had laid out, and the platform with the way it faces. */
type Memory = Map<number, Kept[]>
const byDecor = new WeakMap<readonly FbPiece[], Memory>()
const bare: Memory = new Map()
/** Ways a platform's surroundings are remembered: a pen in hand changes them in some twenty. */
const WAYS = 24

const stands = new Int32Array(SIDE * SIDE)
/** What stands round a platform, a number a square: everything that `hides` and `lookedAt` read of it. */
function standsRound(park: Seen, spot: number): void {
  const x0 = xOf(spot) - FAR, y0 = yOf(spot) - FAR
  for (let j = 0, at = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, at++) {
    const cell = cellOf(x0 + i, y0 + j)
    if (cell < 0) { stands[at] = -1; continue }
    const k = park.kind[cell]!
    if (i === 0 || j === 0 || i === SIDE - 1 || j === SIDE - 1) { stands[at] = isLane(k) ? 1 : 0; continue }
    stands[at] = k + 8 * (k === KIND.building ? houseOn(park, park.owner[cell]!) : park.terrain[cell] === 'ridge' ? 1 : k === KIND.free && park.terrain[cell] === 'forest' ? 2 : 0)
  }
}
const HOUSES = Object.keys(STANDS_M.building) as readonly BuildingKind[]
/** A house by its kind and its corner; what a ride stands on is looked through. */
function houseOn(park: Seen, id: number): number {
  if (park.lines?.some((l) => l.id === id) || park.coasters?.some((c) => c.id === id)) return 1
  const b = park.buildings.find((x) => x.id === id)
  return b ? 3 + b.corner * HOUSES.length + HOUSES.indexOf(b.kind) : 2
}

function keptAt(park: Seen, spot: number, turn: Turn | undefined): Kept {
  let memory = bare
  if (park.decor?.length) { const of = byDecor.get(park.decor); if (of) memory = of; else byDecor.set(park.decor, (memory = new Map())) } else if (bare.size > 1000) bare.clear()
  const key = spot * 5 + (turn ? TURNS.indexOf(turn) + 1 : 0)
  let ways = memory.get(key)
  if (!ways) memory.set(key, (ways = []))
  standsRound(park, spot)
  for (let i = ways.length - 1; i >= 0; i--) {
    const { seed, stood } = ways[i]!
    let n = seed === park.mapSeed ? 0 : -1
    while (n >= 0 && n < stands.length && stood[n] === stands[n]) n++
    if (n === stands.length) return ways[i]!
  }
  const now: Kept = { seed: park.mapSeed, stood: stands.slice(), seen: new Uint8Array(stands.length) }
  if (ways.length >= WAYS) ways.shift()
  ways.push(now)
  return now
}

/** The works cells within the unspoilt distance of `spot`, nearest first, whatever stands between. */
export function spoilersOf(works: Uint8Array, spot: number): number[] {
  const out: number[] = []
  if (spot < 0) return out
  const x0 = xOf(spot), y0 = yOf(spot)
  for (const { x, y } of ROUND) { const c = cellOf(x0 + x, y0 + y); if (c >= 0 && works[c]) out.push(c) }
  return out
}

/**
 * R289: of the works within the unspoilt distance of a platform, those its guests see, nearest first: a hedge, a wall, a
 * house or a wood that stands between hides them (hides.ts). In a park without `sightlines` all of them count, as they always did.
 */
export function worksInView(park: Seen & Pick<FbPark, 'sightlines'>, works: Uint8Array, spot: number, turn?: Turn): number[] {
  if (!park.sightlines) return spoilersOf(works, spot)
  const out: number[] = []
  if (spot < 0) return out
  const x0 = xOf(spot), y0 = yOf(spot)
  let kept: Kept | null = null
  for (const { x, y, at } of ROUND) {
    const c = cellOf(x0 + x, y0 + y)
    if (c < 0 || !works[c]) continue
    kept ??= keptAt(park, spot, turn)
    if (((kept.seen[at] ||= worksSeen(park, eyesAt(spot, turn), c) > LOOKS.glimpse ? 1 : 2)) === 1) out.push(c)
  }
  return out
}
