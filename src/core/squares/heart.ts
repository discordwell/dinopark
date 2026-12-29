/**
 * The house that comes with a zone, fitted onto the squares he bought (data/heartPlans.ts): the block where the ground is best for it, the halt on an outer side as near the block as can be
 * and with free land before it, the keepers' yard a little way off, and a walk from the one to the other. What the island's ground had there is cleared for it; the rest of it stays as he
 * saw it. The same squares on the same ground give the same plan. Pure.
 */
import type { Terrain } from '../../contract/park.ts'
import { NET, type HeartPiece, type HeartSpec, type Kind } from '../data/areas.ts'
import { HEART_PLANS } from '../data/heartPlans.ts'
import { BLOCK, SQUARE_CELLS } from '../data/squares.ts'
import { H, N, TURNS, W, cellOf, endsOf, squareCells, xOf, yOf, type Turn } from '../frontback/park.ts'
import * as exact from '../geom/exactMath.ts'
import { squareOfCell } from './zones.ts'

type Cell = readonly [x: number, y: number]
interface House { readonly x: number; readonly y: number; readonly turn: Turn }

/** What each ground costs to build on or to go over: an open cell nothing. */
const BAD: Readonly<Record<Terrain, number>> = { open: 0, forest: 1, water: 6, ridge: 9 }
/** Cells of walk a halt with somebody else's land, the sea or the lake before it is worth less, and one at the corner of its square. */
const SHUT_IN = 40, CORNER = 3
/** So many rocks in the rope's reach a net's place should have, and what each one short of that weighs: more than the worst ground under the whole of it. */
const ROCKS = 3, NO_ROCK = 1000

export interface Fitted { readonly heart: HeartSpec; readonly terrain: readonly Terrain[] }

/** `squares`: the zone's, by their place in the block (0 to 5); `free`: of the squares round and in the block, by column and row of the block, whether nobody owns it and one can stand on it; `hung`: cells no house is set on, for cabins pass over them. */
export function fitHeart(kind: Kind, squares: readonly number[], terrain: readonly Terrain[], free: (x: number, y: number) => boolean, hung: ReadonlySet<number> = new Set()): Fitted | null {
  const plan = HEART_PLANS[kind], has = new Set(squares), ours = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && has.has(squareOfCell(x, y))
  const taken = new Set<number>()
  const box = (x: number, y: number, w: number, d: number): Cell[] => Array.from({ length: w * d }, (_, i): Cell => [x + (i % w), y + Math.floor(i / w)])
  const bad = (cells: readonly Cell[]): number => cells.reduce((n, [x, y]) => n + BAD[terrain[cellOf(x, y)] ?? 'ridge'], 0)
  /** Of all the places a box can have inside the zone the one with the best ground, by `less` where two are alike. */
  const place = (w: number, d: number, less: (x: number, y: number) => number): Cell | null => {
    let best: { readonly at: Cell; readonly worth: number } | null = null
    for (let y = 0; y + d <= H; y++) for (let x = 0; x + w <= W; x++) {
      const cells = box(x, y, w, d)
      if (!cells.every(([a, b]) => ours(a, b) && !taken.has(cellOf(a, b)) && !hung.has(cellOf(a, b)))) continue
      const worth = bad(cells) + less(x, y)
      if (best === null || worth < best.worth - 1e-9) best = { at: [x, y], worth }
    }
    return best?.at ?? null
  }

  // The block: into a corner of the zone rather than its middle, so that the rest stays in one piece.
  const xs = squares.map((s) => s % BLOCK.w), ys = squares.map((s) => Math.floor(s / BLOCK.w)), west = Math.min(...xs) * SQUARE_CELLS, north = Math.min(...ys) * SQUARE_CELLS
  const crags = plan?.net == null ? [] : Array.from({ length: N }, (_, c) => c).filter((c) => terrain[c] === 'ridge' && ours(xOf(c), yOf(c)))
  /** How many rocks beside the block a rope from the net's own would reach, of those next to each other one: the block's ground is cleared, and a cell round it. */
  const rocksBy = (x: number, y: number): number => {
    const own = plan!.net!.rocks.map(([a, b]): Cell => [x + a, y + b]), hung: Cell[] = []
    for (const c of crags) {
      const [a, b] = [xOf(c), yOf(c)]
      if ((a >= x - 1 && a <= x + plan!.w && b >= y - 1 && b <= y + plan!.d) || !own.some(([p, q]) => exact.hypot2(p - a, q - b) <= NET.reach) || hung.some(([p, q]) => Math.abs(p - a) <= 1 && Math.abs(q - b) <= 1)) continue
      hung.push([a, b])
    }
    return hung.length
  }
  // The net's by its rocks first and the ground second: a player had a mast in his tray and no rock to set it on (690, 2026-12-28).
  const at = plan === undefined ? null : place(plan.w, plan.d, (x, y) => (x - west) * 0.06 + (y - north) * 0.06 + (plan.net === null ? 0 : NO_ROCK * Math.max(0, ROCKS - rocksBy(x, y))))
  if (plan !== undefined && at === null) return null
  const [bx, by] = at ?? [0, 0], shift = ([x, y]: Cell): Cell => [bx + x, by + y]
  const moved = (p: HeartPiece): HeartPiece => ({ ...p, x: bx + p.x, y: by + p.y })
  const pieces = plan?.pieces.map(moved) ?? [], walks = plan?.paths.map((run) => run.map(shift)) ?? []
  const gates = plan?.front == null ? [] : box(bx + plan.front[0], by + plan.front[1], plan.front[2], plan.front[3]), rocks = plan?.net?.rocks.map(shift) ?? []
  for (const p of pieces) for (const [x, y] of box(p.x, p.y, p.w, p.d)) taken.add(cellOf(x, y))
  for (const [x, y] of [...gates, ...rocks]) taken.add(cellOf(x, y))
  const walked = new Set(walks.flat().map(([x, y]) => cellOf(x, y)))

  /** The places of a two by two house on the zone's outer sides, its back to the outside. */
  const sides = (): { readonly at: House; readonly door: number; readonly open: boolean }[] => {
    const out: { at: House; door: number; open: boolean }[] = []
    for (let y = 0; y + 2 <= H; y++) for (let x = 0; x + 2 <= W; x++) for (const turn of TURNS) {
      const cells = box(x, y, 2, 2)
      // Whole within one square along its side: which stretch of the grid its road comes by is then plain.
      if (!cells.every(([a, b]) => ours(a, b) && !taken.has(cellOf(a, b)) && !walked.has(cellOf(a, b)) && !hung.has(cellOf(a, b))) || squareOfCell(x, y) !== squareOfCell(x + 1, y + 1)) continue
      const behind: readonly Cell[] = turn === 'south' ? [[x, y - 1], [x + 1, y - 1]] : turn === 'north' ? [[x, y + 2], [x + 1, y + 2]] : turn === 'east' ? [[x - 1, y], [x - 1, y + 1]] : [[x + 2, y], [x + 2, y + 1]]
      if (behind.some(([a, b]) => ours(a, b))) continue
      const door = endsOf(cellOf(x, y), 2, turn).front
      if (door < 0 || !ours(xOf(door), yOf(door)) || taken.has(door)) continue
      const [a, b] = behind[0]!
      out.push({ at: { x, y, turn }, door, open: free(Math.floor(a / SQUARE_CELLS), Math.floor(b / SQUARE_CELLS)) })
    }
    return out
  }
  const far = (a: number, b: number): number => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b))
  const cornered = ({ x, y, turn }: House): number => { const k = (turn === 'south' || turn === 'north' ? x : y) % SQUARE_CELLS; return k < 2 || k > 6 ? CORNER : 0 }
  const least = <T>(all: readonly T[], of: (t: T) => number): T | null => all.reduce<{ readonly t: T; readonly n: number } | null>((m, t) => { const n = of(t); return m === null || n < m.n - 1e-9 ? { t, n } : m }, null)?.t ?? null
  const root = walks[0]?.[0], middle = cellOf(west + 5, north + 5)
  const doorway = (s: { readonly at: House; readonly door: number }): number => bad([...box(s.at.x, s.at.y, 2, 2), [xOf(s.door), yOf(s.door)]])
  /** The cheapest way over the zone from one cell to the other, round whatever stands; null where there is none. */
  const way = (from: number, to: number, not: ReadonlySet<number>): Cell[] | null => {
    const cost = new Map([[from, 0]]), back = new Map<number, number>(), open = new Set([from])
    while (open.size > 0) {
      let c = -1
      for (const o of open) if (c < 0 || cost.get(o)! < cost.get(c)!) c = o
      if (c === to) { const line: Cell[] = []; for (let p: number | undefined = c; p !== undefined; p = back.get(p)) line.unshift([xOf(p), yOf(p)]); return line }
      open.delete(c)
      for (const [x, y] of [[xOf(c), yOf(c) - 1], [xOf(c) + 1, yOf(c)], [xOf(c), yOf(c) + 1], [xOf(c) - 1, yOf(c)]] as const) {
        const n = cellOf(x, y)
        if (n < 0 || !ours(x, y) || (taken.has(n) && n !== to) || not.has(n)) continue
        const d = cost.get(c)! + (walked.has(n) ? 0.2 : 1) + BAD[terrain[n]!]
        if (d < (cost.get(n) ?? Infinity) - 1e-9) { cost.set(n, d); back.set(n, c); open.add(n) }
      }
    }
    return null
  }
  // The best halt from which one gets to the house at all, and the way there.
  const none = new Set<number>(), paths: (readonly Cell[])[] = [...walks], to = root === undefined ? middle : cellOf(root[0], root[1])
  const worth = new Map(sides().map((s) => [s, far(s.door, to) + (s.open ? 0 : SHUT_IN) + cornered(s.at) + doorway(s)] as const))
  let halt: { readonly at: House; readonly door: number } | null = null
  for (const [s] of [...worth].sort((a, b) => a[1] - b[1])) {
    const stands = box(s.at.x, s.at.y, 2, 2).map(([x, y]) => cellOf(x, y))
    for (const c of stands) taken.add(c)
    const line = root === undefined ? [] : way(s.door, to, none)
    if (line !== null) {
      halt = s
      if (line.length > 0) paths.unshift(line)
      for (const c of [s.door, ...line.map(([x, y]) => cellOf(x, y))]) walked.add(c)
      break
    }
    for (const c of stands) taken.delete(c)
  }
  if (halt === null) return null
  // The keepers come in by a side of their own, neither on the guests' heels nor at the other end of the zone.
  const guests = halt.door, lane = plan?.lane == null ? null : shift(plan.lane), keepers = least(sides().filter((s) => !walked.has(s.door)), (s) => {
    const off = far(s.door, guests)
    return (lane === null ? Math.abs(off - 9) : far(s.door, cellOf(lane[0], lane[1]))) + (off < 5 ? 20 : 0) + doorway(s)
  })
  if (keepers === null) return null
  for (const [x, y] of box(keepers.at.x, keepers.at.y, 2, 2)) taken.add(cellOf(x, y))
  const lanes: (readonly Cell[])[] = []
  if (lane !== null) {
    const line = way(keepers.door, cellOf(lane[0], lane[1]), walked)
    if (line !== null) lanes.push(line)
    for (const [x, y] of line ?? []) taken.add(cellOf(x, y))
  }
  taken.add(keepers.door)
  for (const c of walked) taken.add(c)
  // Houses more, each near the block on ground of its own, where there is room.
  for (const { from, piece } of plan?.more ?? []) {
    const one = squares.length < from ? null : houseNear(piece, (w, d) => place(w, d, (x, y) => (Math.abs(x + w / 2 - bx - plan!.w / 2) + Math.abs(y + d / 2 - by - plan!.d / 2)) * 0.3))
    if (one === null) continue
    pieces.push(one)
    for (const [x, y] of box(one.x, one.y, one.w, one.d)) taken.add(cellOf(x, y))
  }

  const heart: HeartSpec = {
    halt: halt.at, keepers: keepers.at, control: null, pieces, paths, lanes, pens: [],
    ride: plan?.ride == null ? null : { out: shift(plan.ride.out), in: shift(plan.ride.in) }, jeepGate: plan?.jeepGate?.map(shift) ?? null,
    ...(rocks.length === 0 ? {} : { net: { rocks, masts: rocks, flyers: plan!.net!.flyers } }),
  }
  return { heart, terrain: cleared(heart, terrain, gates) }
}

/**
 * The houses that a zone grown to so many squares (`squares`, by their place in the block) wants and has not: each on `free` cells of it, near what stands, its ground cleared. Those there
 * is no room for are left out. Null where nothing is wanted or fits.
 */
export function housesMore(kind: Kind, heart: HeartSpec, squares: readonly number[], terrain: readonly Terrain[], free: (cell: number) => boolean): Fitted | null {
  const has = new Set(squares), taken = new Set<number>(), pieces = [...heart.pieces], first = heart.pieces[0]
  for (const { from, piece } of HEART_PLANS[kind]?.more ?? []) {
    if (squares.length < from || pieces.some((p) => p.key === piece.key) || first === undefined) continue
    const one = houseNear(piece, (w, d) => {
      let best: { readonly at: Cell; readonly worth: number } | null = null
      for (let y = 0; y + d <= H; y++) for (let x = 0; x + w <= W; x++) {
        const cells = Array.from({ length: w * d }, (_, i) => cellOf(x + (i % w), y + Math.floor(i / w)))
        if (!cells.every((c) => has.has(squareOfCell(xOf(c), yOf(c))) && free(c) && !taken.has(c))) continue
        const worth = cells.reduce((n, c) => n + BAD[terrain[c]!], 0) + (Math.abs(x + w / 2 - first.x) + Math.abs(y + d / 2 - first.y)) * 0.3
        if (best === null || worth < best.worth - 1e-9) best = { at: [x, y], worth }
      }
      return best?.at ?? null
    })
    if (one === null) continue
    pieces.push(one)
    for (let j = 0; j < one.d; j++) for (let i = 0; i < one.w; i++) taken.add(cellOf(one.x + i, one.y + j))
  }
  if (pieces.length === heart.pieces.length) return null
  const out = [...terrain]
  for (const p of pieces.slice(heart.pieces.length)) for (let j = -1; j <= p.d; j++) for (let i = -1; i <= p.w; i++) { const c = cellOf(p.x + i, p.y + j); if (c >= 0) out[c] = 'open' }
  return { heart: { ...heart, pieces }, terrain: out }
}

/** A house with its own ground and a cell free all round it, either way round. */
function houseNear(piece: HeartPiece, place: (w: number, d: number) => Cell | null): HeartPiece | null {
  for (const across of [piece.w > piece.d, piece.w <= piece.d]) {
    const [long, short] = [Math.max(piece.w, piece.d), Math.min(piece.w, piece.d)], [w, d] = across ? [long, short] : [short, long], at = place(w + 2, d + 2)
    if (at !== null) return { ...piece, x: at[0] + 1, y: at[1] + 1, w, d, turn: across ? 'south' : 'east' }
  }
  return null
}

/** The ground with what stands on it cleared, and a cell round every house; the net's rocks are rock. */
function cleared(h: HeartSpec, terrain: readonly Terrain[], gates: readonly Cell[]): Terrain[] {
  const out = [...terrain], open = (x: number, y: number): void => { const c = cellOf(x, y); if (c >= 0) out[c] = 'open' }
  const round = (x: number, y: number, w: number, d: number): void => { for (let j = -1; j <= d; j++) for (let i = -1; i <= w; i++) open(x + i, y + j) }
  for (const p of h.pieces) round(p.x, p.y, p.w, p.d)
  for (const s of [h.halt, h.keepers]) for (const c of [...squareCells(cellOf(s.x, s.y), 2)!, endsOf(cellOf(s.x, s.y), 2, s.turn).front]) if (c >= 0) out[c] = 'open'
  for (const run of [...h.paths, ...h.lanes]) for (const [x, y] of run) { const c = cellOf(x, y); if (out[c] !== 'water') open(x, y) }
  for (const [x, y] of gates) for (let i = -1; i <= 1; i++) open(x + i, y)
  for (const [x, y] of h.net?.rocks ?? []) out[cellOf(x, y)] = 'ridge'
  return out.slice(0, N)
}
