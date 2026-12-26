/**
 * Who can see whom over a ground (R277): over grass, water, paths, fences and other pens; a house, a wood no fence stands round and a ridge stop it, and so
 * does what the player laid to hide his works (R310). Sight goes both ways: a square seen from another sees it. The hatchery asks it on the island
 * (areas/sight.ts); and two of a kind, wherever they stand (R387), who have a pen each and call to one another over the rail.
 */
import { HATCHERY } from '../data/hatchery.ts'
import { LOOKS } from '../data/scenery.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { pieceHides, type Point3 } from './hides.ts'
import { KIND, N, W, cheb, sideOf, squareCells, xOf, yOf, type FbPark, type FbPiece } from './park.ts'

/** What stops a look: `shut`, the squares nothing sees through (buildings, resorts, the heart's houses, woods and ridges), and the player's own pieces. */
export interface Screens {
  readonly shut: Uint8Array
  readonly laid: readonly FbPiece[] | undefined
}
/** `open`: a building one looks over or between the legs of. */
export function screensOf({ kind, owner, terrain, decor, lines, coasters }: FbPark, open: (owner: number) => boolean = () => false): Screens {
  const out = new Uint8Array(N)
  for (let c = 0; c < N; c++) {
    // One looks between the legs of a gondola and under its decks, as the garden's lines do.
    if (kind[c] === KIND.building) out[c] = open(owner[c]!) || lines?.some((l) => l.id === owner[c]) || coasters?.some((x) => x.id === owner[c]) ? 0 : 1
    else if (terrain[c] === 'ridge' || (terrain[c] === 'forest' && kind[c] === KIND.free)) out[c] = 1
  }
  return { shut: out, laid: decor }
}

/** The middle of a square, at the height of an animal's eyes: what hides the works from people hides one animal from another. */
const eyeOn = (c: number): Point3 => ({ x: (xOf(c) + 0.5) * CELL_WORLD_METRES, y: LOOKS.eyeM, z: (yOf(c) + 0.5) * CELL_WORLD_METRES })

/**
 * Whether the line between the middles of two squares meets no screen. It is walked from the lower square to the higher,
 * so both ends give one answer; where it passes exactly through a corner, two screens that touch there shut it.
 */
export function clearLine(by: Screens, a: number, b: number): boolean {
  if (a > b) return clearLine(by, b, a)
  const { shut } = by
  let x = xOf(a), y = yOf(a)
  const x1 = xOf(b), y1 = yOf(b)
  const nx = Math.abs(x1 - x), ny = Math.abs(y1 - y), sx = x1 > x ? 1 : -1, sy = y1 > y ? 1 : -1
  for (let ix = 0, iy = 0; ix < nx || iy < ny;) {
    // Which side of the square the line leaves by: the side, or both at once through the corner.
    const d = (1 + 2 * ix) * ny - (1 + 2 * iy) * nx
    if (d === 0) {
      if (shut[y * W + x + sx] && shut[(y + sy) * W + x]) return false
      x += sx; y += sy; ix++; iy++
    } else if (d < 0) { x += sx; ix++ } else { y += sy; iy++ }
    if (shut[y * W + x] && (x !== x1 || y !== y1)) return false
  }
  return !by.laid || !pieceHides(by.laid, eyeOn(a), eyeOn(b))
}

/** Whether something on one set of squares sees something on another, within sight. */
export function sees(by: Screens, from: readonly number[], to: readonly number[], far: number = HATCHERY.sight): boolean {
  return from.some((a) => to.some((b) => cheb(a, b) <= far && clearLine(by, a, b)))
}

const NOBODY: ReadonlyMap<number, readonly number[]> = new Map()
const kept = new WeakMap<FbPark, ReadonlyMap<number, readonly number[]>>()
/** Of each pen, those of its animal's kind in other pens that it sees and that see it, the nearest first. No number of the game turns on it. */
export function kinOf(park: FbPark): ReadonlyMap<number, readonly number[]> {
  let out = kept.get(park)
  if (out) return out
  const many = new Map<string, number>()
  for (const p of park.pens) many.set(p.species, (many.get(p.species) ?? 0) + 1)
  const some = park.pens.filter((p) => many.get(p.species)! > 1)
  if (some.length) {
    const by = screensOf(park), cells = new Map(some.map((p) => [p.id, squareCells(p.corner, sideOf(p)) ?? []] as const)), all = new Map<number, number[]>()
    const apart = (a: number, b: number): number => Math.min(...cells.get(a)!.flatMap((c) => cells.get(b)!.map((d) => cheb(c, d))))
    for (const [i, p] of some.entries()) for (const q of some.slice(i + 1)) {
      if (p.species !== q.species || !sees(by, cells.get(p.id)!, cells.get(q.id)!)) continue
      all.set(p.id, [...(all.get(p.id) ?? []), q.id])
      all.set(q.id, [...(all.get(q.id) ?? []), p.id])
    }
    for (const [id, kin] of all) kin.sort((a, b) => apart(id, a) - apart(id, b) || a - b)
    out = all
  }
  kept.set(park, (out ??= NOBODY))
  return out
}
