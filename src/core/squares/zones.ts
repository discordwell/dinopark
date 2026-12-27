/**
 * Zones on the island's grid (R449, data/squares.ts): which squares a zone has, whether some squares can be one, what they are large enough for and what they cost. The day's rules, the
 * page's grid and the night's roads all read a zone as `ZoneOn`. Pure.
 */
import { HEART, KINDS, SQUARE_M, zoneOf, type HeartId, type Kind } from '../data/areas.ts'
import { BLOCK, GRID, LAND_M, SQUARES, SQUARES_MOST, SQUARE_CELLS, USE, USES, colOf, rowOf, squareAt, squareIs, type SquareLand, type Use } from '../data/squares.ts'
import type { Turn } from '../frontback/park.ts'

/** A zone as it lies on the island: its squares by their numbers in the grid, and where on its site its road comes in. */
export interface ZoneOn {
  readonly id: HeartId
  readonly squares: readonly number[]
  readonly halt: { readonly x: number; readonly y: number; readonly turn: Turn }
}

/** Where the zone each kind is known by lies when nothing else is said of it: whole blocks of six, for the tests and the scripted players that name a zone by its kind alone. The landing's is the game's own. */
const USUAL: Readonly<Record<Kind, readonly [x: number, y: number]>> = {
  landing: [0, 3], stables: [3, 2], safari: [0, 5], aviary: [2, 0], hatchery: [7, 2], high: [5, 0], woods: [8, 0], townroad: [7, 5], resort: [3, 5],
}
/** The north-west square of a zone's site. It may lie off the grid's edge. */
export const blockOf = (id: HeartId): { readonly x: number; readonly y: number } => { const { kind, at } = zoneOf(id); return at ?? { x: USUAL[kind][0], y: USUAL[kind][1] } }
/** The same in metres of the island: where the site's cell 0 begins. */
export const siteAt = (id: HeartId): { readonly x: number; readonly z: number } => { const b = blockOf(id); return { x: b.x * SQUARE_M, z: b.y * SQUARE_M } }
/** Every square of a block, on the grid or off it (-1). */
export const blockSquares = (b: { readonly x: number; readonly y: number }): readonly number[] => Array.from({ length: SQUARES_MOST }, (_, i) => squareAt(b.x + (i % BLOCK.w), b.y + Math.floor(i / BLOCK.w)))
/** A zone named by its kind alone: its whole block, its kind's own halt. */
export const wholeZone = (id: HeartId): ZoneOn => ({ id, squares: blockSquares(blockOf(id)).filter((q) => q >= 0), halt: HEART[zoneOf(id).kind].halt })

/** Which of its block's squares are the zone's, by their place in the block (0 to 5). */
export const inBlock = (id: HeartId, squares: readonly number[]): readonly number[] => { const block = blockSquares(blockOf(id)); return squares.map((q) => block.indexOf(q)).filter((i) => i >= 0).sort((a, b) => a - b) }
/** Which square of the block a cell of the site lies on. */
export const squareOfCell = (x: number, y: number): number => Math.floor(y / SQUARE_CELLS) * BLOCK.w + Math.floor(x / SQUARE_CELLS)

export const besides = (q: number): readonly number[] => { const x = colOf(q), y = rowOf(q); return [squareAt(x, y - 1), squareAt(x + 1, y), squareAt(x, y + 1), squareAt(x - 1, y)] }
/** Whether one can walk from any of them to any other without leaving them. */
export function joined(squares: readonly number[]): boolean {
  if (squares.length === 0) return false
  const left = new Set(squares), queue = [squares[0]!]
  left.delete(squares[0]!)
  while (queue.length > 0) for (const n of besides(queue.pop()!)) if (left.delete(n)) queue.push(n)
  return left.size === 0
}
/** How far apart two sets of squares lie: 0 where they touch or share one, else the squares between them. */
export function gapOf(a: readonly number[], b: readonly number[]): number {
  let least = Infinity
  for (const p of a) for (const q of b) least = Math.min(least, Math.max(Math.abs(colOf(p) - colOf(q)), Math.abs(rowOf(p) - rowOf(q))) - 1)
  return Math.max(0, least)
}
/** Whether two zones have a side of a square in common. */
export const touch = (a: readonly number[], b: readonly number[]): boolean => a.some((q) => besides(q).some((n) => n >= 0 && b.includes(n)))

/** Why some squares cannot be a zone: one of them is not for sale; they do not touch; they do not fit in one block. */
export type SquaresNo = 'taken' | 'apart' | 'wide'
export const spread = (squares: readonly number[]): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } => {
  const xs = squares.map(colOf), ys = squares.map(rowOf), x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 }
}
export function squaresRefused(squares: readonly number[], owned: ReadonlySet<number>): SquaresNo | null {
  if (squares.some((q) => squareIs(q) !== 'land' || owned.has(q))) return 'taken'
  if (!joined(squares)) return 'apart'
  const { w, h } = spread(squares)
  return w > BLOCK.w || h > BLOCK.h ? 'wide' : null
}

/**
 * The block a zone on these squares is numbered in: of those that hold them all the one with most land round them that he could still add. Of two alike the one that begins farther
 * north, then farther west.
 */
export function blockFor(squares: readonly number[], owned: ReadonlySet<number>): { readonly x: number; readonly y: number } {
  const { x, y, w, h } = spread(squares)
  let best = { x, y, free: -1 }
  for (let by = y - (BLOCK.h - h); by <= y; by++) for (let bx = x - (BLOCK.w - w); bx <= x; bx++) {
    const free = blockSquares({ x: bx, y: by }).filter((q) => squareIs(q) === 'land' && !owned.has(q)).length
    if (free > best.free) best = { x: bx, y: by, free }
  }
  return { x: best.x, y: best.y }
}
/** The squares a zone can still take: of its block, for sale, and beside one it has or one it could take. */
export function canAdd(id: HeartId, squares: readonly number[], owned: ReadonlySet<number>): readonly number[] {
  const free = new Set(blockSquares(blockOf(id)).filter((q) => squareIs(q) === 'land' && !owned.has(q))), out: number[] = [], queue = [...squares]
  while (queue.length > 0) for (const n of besides(queue.pop()!)) if (free.delete(n)) { out.push(n); queue.push(n) }
  return out.sort((a, b) => a - b)
}

/** What such squares are too few for, or have not: how many a kind wants, or that one of them has to be rock; null where it goes. */
export const lacksFor = (use: Use, grounds: readonly SquareLand[]): { readonly least: number } | { readonly rock: true } | null => {
  const { least, rock } = USE[use]
  return grounds.length < least ? { least } : rock === true && !grounds.includes('high') ? { rock: true } : null
}
export const usesFor = (grounds: readonly SquareLand[]): readonly Use[] => USES.filter((u) => lacksFor(u, grounds) === null)
/** The ground most of them have; of two alike the first one's. */
export function mostly(grounds: readonly SquareLand[]): SquareLand {
  const n = (g: SquareLand): number => grounds.filter((x) => x === g).length
  return grounds.reduce((a, b) => (n(b) > n(a) ? b : a))
}

const TOWN_SQUARES = SQUARES.filter((q) => squareIs(q) === 'town')
/** How many squares one lies from the town. */
export const fromTown = (q: number): number => Math.min(...TOWN_SQUARES.map((t) => Math.max(Math.abs(colOf(t) - colOf(q)), Math.abs(rowOf(t) - rowOf(q)))))
/** What one costs him who has so many: dearer toward the town, and a little for each he has. */
export const squareM = (q: number, has: number): number => LAND_M.from.find(([from]) => fromTown(q) >= from)![1] * (1 + LAND_M.more * has)
/** What some cost together, to a tenth of a million. */
export const squaresM = (squares: readonly number[], has: number): number => Math.round(squares.reduce((n, q, i) => n + squareM(q, has + i), 0) * 10) / 10

/** All that is his of the grid, and whose each is. */
export function holders(zones: readonly Pick<ZoneOn, 'id' | 'squares'>[]): ReadonlyMap<number, HeartId> {
  return new Map(zones.flatMap((z) => z.squares.map((q) => [q, z.id] as const)))
}
export const inGrid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < GRID.w && y < GRID.h
export const isKind = (k: string): k is Kind => (KINDS as readonly string[]).includes(k)
