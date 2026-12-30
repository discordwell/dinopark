/**
 * What stands between two points of the park (R289: "real lines of sight, not a radius"). One function for everybody who
 * asks: a pen's stars (the works its guests see from their platform), the hand (what a hedge would hide, and from whom)
 * and a line's cabins, which look down from their own height.
 *
 * Points are in metres of the walked world, 24 to a cell, x to the east and z to the south, y up from the ground.
 * Only + - * / and comparisons, so every machine sees the same.
 */
import { LOOKS, SCENERY, SPOT, STANDS_M } from '../data/scenery.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { createRng } from '../rng.ts'
import { H, KIND, W, cellOf, isLane, linesHere, xOf, yOf, type FbPark, type FbPiece, type Turn } from './park.ts'
import { boxesOf, joinsOf, kindOn, middleOf, pieceAt, spanOf, spotAt, sxOf, syOf, trimmedFrom } from './pieces.ts'

const M = CELL_WORLD_METRES

export interface Point3 {
  readonly x: number
  readonly y: number
  readonly z: number
}

/** What a line of sight ends at. */
export type Hider =
  | { readonly what: 'building'; readonly id: number }
  | { readonly what: 'ridge'; readonly cell: number }
  | { readonly what: 'trees'; readonly cell: number }
  /** One of the player's own pieces (pieces.ts), by its id: a hedge, a wall, a roof over a yard. */
  | { readonly what: 'piece'; readonly id: number }

/** Something solid: its ground, and from what height to what height it stands. */
export interface Body {
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly from: number
  readonly to: number
  readonly is: Hider
}

/** A tree of a wood: its place, and the rolls the plan draws it by. */
export interface WoodTree {
  readonly x: number
  readonly z: number
  readonly facing: number
  readonly size: number
  readonly look: number
}
/** The trees of a forest cell, by the seed and the cell alone: the plan draws these and no others, so what is seen is what hides. */
export function treesOf(seed: number, cell: number, count: number = STANDS_M.treesACell): WoodTree[] {
  const rng = createRng(seed).fork(`builder-trees:${cell}`)
  return Array.from({ length: count }, () => {
    const x = (xOf(cell) + 0.12 + 0.76 * rng.next()) * M
    const z = (yOf(cell) + 0.12 + 0.76 * rng.next()) * M
    return { x, z, facing: rng.next(), size: rng.next(), look: rng.next() }
  })
}

/** How far round what the player lays a wood is cleared, in metres. */
const CLEARED = 1.5
/** The trees of a forest cell that still stand: none where the player has laid something. */
export function treesStanding(park: Pick<FbPark, 'mapSeed' | 'decor'>, cell: number, count?: number): WoodTree[] {
  const trees = treesOf(park.mapSeed, cell, count)
  const near = laidOver(park.decor, cell)?.ground
  return near ? trees.filter((t) => !near.some((g) => t.x > g.x0 - CLEARED && t.x < g.x1 + CLEARED && t.z > g.z0 - CLEARED && t.z < g.z1 + CLEARED)) : trees
}

const NONE: readonly Body[] = []
const woods = new Map<string, readonly Body[]>()
function woodOf(park: Pick<FbPark, 'mapSeed' | 'decor'>, cell: number): readonly Body[] {
  const body = (t: WoodTree): Body => {
    const { half, tall } = STANDS_M.tree
    return { x0: t.x - half, x1: t.x + half, z0: t.z - half, z1: t.z + half, from: 0, to: tall, is: { what: 'trees', cell } }
  }
  if (laidOver(park.decor, cell)?.ground) return treesStanding(park, cell).map(body)
  const key = `${park.mapSeed}:${cell}`
  let out = woods.get(key)
  if (!out) {
    out = treesOf(park.mapSeed, cell).map(body)
    if (woods.size > 2000) woods.clear()
    woods.set(key, out)
  }
  return out
}

interface Square {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}
/** What the player laid over a cell, in the order he did: what of it is solid, and its ground; none of either where there is none. */
interface Over { readonly bodies?: readonly Body[]; readonly ground?: readonly Square[]; /** The pieces, and what of these things is another's elsewhere, as a number: 0 for the garden as he laid it. */ readonly pieces: readonly FbPiece[]; readonly mark: number }
type Laid = ReadonlyMap<number, Over>
/** The cells a body or a piece's ground stands on. */
function cellsOf(b: Square): number[] {
  const out: number[] = []
  for (let y = Math.floor(b.z0 / M); y * M < b.z1; y++) for (let x = Math.floor(b.x0 / M); x * M < b.x1; x++) out.push(cellOf(x, y))
  return out
}
/** A piece's solid parts, by the sides it joins on, and its ground; a roof over the works takes up none. */
function partsOf(p: FbPiece, kinds: { readonly under: ReturnType<typeof kindOn>; readonly over: ReturnType<typeof kindOn> }): { readonly bodies: readonly Body[]; readonly ground: Square | null } {
  const over = SCENERY[p.kind].place === 'works', bodies = boxesOf(p, joinsOf(p, over ? kinds.over : kinds.under)).map((box): Body => ({ ...box, is: { what: 'piece', id: p.id } }))
  if (over) return { bodies, ground: null }
  const { x, z } = middleOf(p), [w, d] = spanOf(p.kind, p.turn)
  return { bodies, ground: { x0: x - (w * SPOT.metres) / 2, x1: x + (w * SPOT.metres) / 2, z0: z - (d * SPOT.metres) / 2, z1: z + (d * SPOT.metres) / 2 } }
}
const laid = new WeakMap<readonly FbPiece[], Laid>()
/** Numbers for the ways a cell of a garden has been left with some of it gone. */
const marked = new WeakMap<readonly FbPiece[], Map<string, number>>()
const NOTHING: Laid = new Map()
const kindsOf = (decor: readonly FbPiece[]): Parameters<typeof partsOf>[1] => ({ under: kindOn(decor), over: kindOn(decor, true) })
/** The whole of a garden, cell by cell. */
function wholeOf(decor: readonly FbPiece[]): Laid {
  let out = laid.get(decor)
  if (out) return out
  const of = new Map<number, { bodies?: Body[]; ground?: Square[]; pieces: FbPiece[]; mark: number }>(), kinds = kindsOf(decor)
  const at = (cell: number, p: FbPiece) => { let o = of.get(cell); if (!o) of.set(cell, (o = { pieces: [], mark: 0 })); if (o.pieces.at(-1) !== p) o.pieces.push(p); return o }
  for (const p of decor) {
    const { bodies, ground } = partsOf(p, kinds)
    for (const b of bodies) for (const c of cellsOf(b)) (at(c, p).bodies ??= []).push(b)
    if (ground) for (const c of cellsOf(ground)) (at(c, p).ground ??= []).push(ground)
  }
  laid.set(decor, (out = of))
  return out
}
/** Where a garden with some of it gone is not as the whole it was: the cells something went from, and those of what it was joined to. */
function trimmedAt(decor: readonly FbPiece[]): Laid {
  let out = laid.get(decor)
  if (out) return out
  const { of, gone } = trimmedFrom(decor), whole = wholeOf(of), why = new Map<number, Set<number>>(), at = pieceAt(of), had = kindsOf(of), kinds = kindsOf(decor)
  const mark = (p: FbPiece, as: typeof kinds, id: number): void => {
    const { bodies, ground } = partsOf(p, as)
    for (const c of [...bodies.flatMap(cellsOf), ...(ground ? cellsOf(ground) : [])]) { const ids = why.get(c); if (ids) ids.add(id); else why.set(c, new Set([id])) }
  }
  for (const p of gone) {
    mark(p, had, p.id)
    if (SCENERY[p.kind].run) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q = at(spotAt(sxOf(p.spot) + i, syOf(p.spot) + j))
      if (q?.kind === p.kind && !gone.has(q)) { mark(q, had, p.id); mark(q, kinds, p.id) }
    }
  }
  let marks = marked.get(of)
  if (!marks) marked.set(of, (marks = new Map()))
  const now = new Map<number, Over>()
  for (const [cell, ids] of why) {
    const key = `${cell}:${[...ids].sort((a, b) => a - b).join()}`, pieces = (whole.get(cell)?.pieces ?? []).filter((p) => !gone.has(p)), parts = pieces.map((p) => partsOf(p, kinds))
    let n = marks.get(key)
    if (!n) marks.set(key, (n = marks.size + 1))
    const bodies = parts.flatMap((q) => q.bodies.filter((b) => cellsOf(b).includes(cell))), ground = parts.flatMap((q) => (q.ground && cellsOf(q.ground).includes(cell) ? [q.ground] : []))
    now.set(cell, { ...(bodies.length ? { bodies } : {}), ...(ground.length ? { ground } : {}), pieces, mark: n })
  }
  laid.set(decor, (out = now))
  return out
}
let asked: { readonly decor: readonly FbPiece[]; readonly whole: Laid; readonly trimmed: Laid } | null = null
/** What the player laid over a cell; undefined where he laid nothing. A look asks this of every square it crosses, and of one garden for a long time. */
function laidOver(decor: readonly FbPiece[] | undefined, cell: number): Over | undefined {
  if (!decor?.length) return undefined
  if (asked?.decor !== decor) { const { of, gone } = trimmedFrom(decor); asked = { decor, whole: wholeOf(of), trimmed: gone.size ? trimmedAt(decor) : NOTHING } }
  return asked.trimmed.get(cell) ?? asked.whole.get(cell)
}
/** The garden that a park's scenery was before anything was built over it, and where it is not as that was, as numbers that differ where the scenery does: what is kept of what is seen is kept by these. */
export function gardenOf({ decor }: Pick<FbPark, 'decor'>): { readonly whole: readonly FbPiece[] | null; readonly trimmed: ReadonlyMap<number, { readonly mark: number }> } {
  if (!decor?.length) return { whole: null, trimmed: NOTHING }
  const { of, gone } = trimmedFrom(decor)
  return { whole: of, trimmed: gone.size ? trimmedAt(decor) : NOTHING }
}

/** What `hides` reads of a park. */
export type Seen = Pick<FbPark, 'mapSeed' | 'terrain' | 'kind' | 'owner' | 'buildings' | 'decor' | 'lines' | 'farLines' | 'coasters'>

/** What stands on a cell and stops a look: a building whole, a ridge, a wood nothing was cleared from, what the player laid. Pens are looked through. */
export function bodiesOn(park: Seen, cell: number): readonly Body[] {
  const own = park.decor?.length ? laidOver(park.decor, cell)?.bodies : undefined, land = landOn(park, cell)
  return own ? (land.length ? [...land, ...own] : own) : land
}
function landOn(park: Seen, cell: number): readonly Body[] {
  const k = park.kind[cell]!, t = park.terrain[cell]
  if (k === KIND.building) {
    // One looks between the legs of a gondola's towers and under its decks, and through a coaster's.
    if (linesHere(park).some((l) => l.id === park.owner[cell]) || park.coasters?.some((c) => c.id === park.owner[cell])) return NONE
    const b = park.buildings.find((x) => x.id === park.owner[cell])
    const side = b ? BUILDING_SIDE : 1, corner = b ? b.corner : cell
    const x0 = xOf(corner) * M, z0 = yOf(corner) * M
    return [{ x0, z0, x1: x0 + side * M, z1: z0 + side * M, from: 0, to: b ? STANDS_M.building[b.kind] : STANDS_M.other, is: { what: 'building', id: park.owner[cell]! } }]
  }
  if (t === 'ridge') return [{ x0: xOf(cell) * M, z0: yOf(cell) * M, x1: (xOf(cell) + 1) * M, z1: (yOf(cell) + 1) * M, from: 0, to: STANDS_M.ridge, is: { what: 'ridge', cell } }]
  if (t === 'forest' && k === KIND.free) return woodOf(park, cell)
  return NONE
}

const holds = (b: Body, p: Point3): boolean => p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1 && p.y >= b.from && p.y <= b.to

/** How far along the line from `a` to `c` (0 to 1) it goes into the body, or -1 when it misses it. */
export function meets(b: Omit<Body, 'is'>, a: Point3, c: Point3): number {
  let lo = 0, hi = 1
  const slab = (from: number, to: number, p: number, d: number): boolean => {
    if (d === 0) return p >= from && p <= to
    const s = (from - p) / d, t = (to - p) / d
    lo = Math.max(lo, Math.min(s, t))
    hi = Math.min(hi, Math.max(s, t))
    return lo <= hi
  }
  return slab(b.x0, b.x1, a.x, c.x - a.x) && slab(b.z0, b.z1, a.z, c.z - a.z) && slab(b.from, b.to, a.y, c.y - a.y) ? lo : -1
}

/**
 * The first thing that stands between two points, or null when one sees the other. What an end is inside of does not
 * count: a yard is not hidden by its own walls, nor a cabin by the tower it hangs from.
 */
export const hides = (park: Seen, from: Point3, to: Point3): Hider | null => first((cell) => bodiesOn(park, cell), from, to)
/** The same of the player's own pieces alone: for who looks by another rule over the land itself (areas/sight.ts). */
export const pieceHides = (decor: readonly FbPiece[] | undefined, from: Point3, to: Point3): Hider | null =>
  (decor?.length ? first((cell) => laidOver(decor, cell)?.bodies ?? NONE, from, to) : null)
function first(on: (cell: number) => readonly Body[], from: Point3, to: Point3): Hider | null {
  let best: Hider | null = null, near = Infinity
  // The cells the line crosses, in order; a body is found by any cell it stands on.
  let x = Math.floor(from.x / M), y = Math.floor(from.z / M)
  const x1 = Math.floor(to.x / M), y1 = Math.floor(to.z / M)
  const dx = to.x - from.x, dz = to.z - from.z
  const sx = dx > 0 ? 1 : -1, sy = dz > 0 ? 1 : -1
  for (let guard = 0; guard <= W + H; guard++) {
    if (x >= 0 && y >= 0 && x < W && y < H) {
      for (const b of on(y * W + x)) {
        if (holds(b, from) || holds(b, to)) continue
        const t = meets(b, from, to)
        if (t >= 0 && t < near) { near = t; best = b.is }
      }
    }
    if (x === x1 && y === y1) break
    // Where along the line the next cell to the side, and the next up or down, begins.
    const tx = x === x1 ? Infinity : ((sx > 0 ? x + 1 : x) * M - from.x) / dx
    const ty = y === y1 ? Infinity : ((sy > 0 ? y + 1 : y) * M - from.z) / dz
    if (tx <= ty) x += sx
    else y += sy
  }
  return best
}

/** The cells a look crosses, on which `first` asks what stands. */
export function crossed(from: Point3, to: Point3): number[] {
  const out: number[] = []
  first((cell) => { out.push(cell); return NONE }, from, to)
  return out
}

/** The eyes at a pen's platform: its middle, and either end of its rail (`turn` the side the pen's front faces). */
export function eyesAt(spot: number, turn?: Turn): readonly Point3[] {
  const x = (xOf(spot) + 0.5) * M, z = (yOf(spot) + 0.5) * M, y = LOOKS.eyeM
  if (!turn) return [{ x, y, z }]
  const along = turn === 'north' || turn === 'south' ? [LOOKS.aside, 0] as const : [0, LOOKS.aside] as const
  return [{ x, y, z }, { x: x - along[0], y, z: z - along[1] }, { x: x + along[0], y, z: z + along[1] }]
}

/** The four places on a cell of works that are looked at, as high as they are seen. */
export function lookedAt(park: Seen, cell: number): Point3[] {
  const b = isLane(park.kind[cell]!) ? undefined : park.buildings.find((x) => x.id === park.owner[cell])
  const y = b ? LOOKS.building[b.kind] : LOOKS.lane
  const x = (xOf(cell) + 0.5) * M, z = (yOf(cell) + 0.5) * M, s = LOOKS.spread
  if (park.kind[cell] === KIND.under) {
    // Where a lane goes under the walk it is seen on either side of it, not through the paving: nor on a side where the next square is a bridge as well (jobs-4, 2026-12-30: a walk laid along a staff path
    // showed more of it than there had been to see).
    const { beside: far, across } = LOOKS.crossing
    const arms = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).flatMap(([i, j]) => { const n = cellOf(xOf(cell) + i, yOf(cell) + j), k = n < 0 ? KIND.free : park.kind[n]!; return isLane(k) ? [[i, j, k] as const] : [] })
    if (arms.length) return arms.filter(([, , k]) => k === KIND.lane).flatMap(([i, j]) => [-across, across].map((a) => ({ x: x + i * far + j * a, y, z: z + j * far + i * a })))
  }
  return ([[-s, -s], [s, -s], [-s, s], [s, s]] as const).map(([i, j]) => ({ x: x + i, y, z: z + j }))
}

/** How much of the works on a cell these eyes see, 0 to 1: of the looks from each eye at four places on it, those nothing stops. */
export function worksSeen(park: Seen, eyes: readonly Point3[], cell: number): number {
  const at = lookedAt(park, cell)
  if (!at.length) return 0
  let seen = 0
  for (const eye of eyes) for (const p of at) if (!hides(park, eye, p)) seen++
  return seen / (eyes.length * at.length)
}
