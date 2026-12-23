/**
 * Who can see whom over an area's ground (R277, the hatchery's question). An animal sees HATCHERY.sight squares from
 * its pen, over grass, water, paths, fences and other pens; a house, a wood no fence stands round and a ridge stop it,
 * and so does what the player laid to hide his works (R310): a hedge, a wall, a row of trees, by the garden's own lines
 * (frontback/hides.ts). Sight goes both ways: a square seen from another sees it.
 */
import { HATCHERY } from '../data/hatchery.ts'
import { HEART } from '../data/areas.ts'
import { LOOKS } from '../data/scenery.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { pieceHides, type Point3 } from '../frontback/hides.ts'
import { KIND, N, W, cellOf, cheb, xOf, yOf, type FbPiece } from '../frontback/park.ts'
import { PIECE_ID, nurseryCells } from './site.ts'
import type { Area } from './state.ts'

/** What stops a look over an area: `shut`, the squares nothing sees through (buildings, resorts, the heart's houses, woods and ridges), and the player's own pieces. */
export interface Screens {
  readonly shut: Uint8Array
  readonly laid: readonly FbPiece[] | undefined
}
export function screens(area: Pick<Area, 'id' | 'site' | 'nursery'>): Screens {
  const { kind, owner, terrain } = area.site
  const pieces = HEART[area.id].pieces
  const out = new Uint8Array(N)
  for (let c = 0; c < N; c++) {
    if (kind[c] === KIND.building) {
      const piece = owner[c]! >= PIECE_ID ? pieces[owner[c]! - PIECE_ID] : undefined
      // A yard with a rail and a strip are looked over.
      // One looks between the legs of a gondola and under its decks, as the garden's lines do.
      out[c] = (piece && (piece.walls === 'rail' || piece.walls === 'open')) || area.site.lines?.some((l) => l.id === owner[c]) || area.site.coasters?.some((x) => x.id === owner[c]) ? 0 : 1
    } else if (terrain[c] === 'ridge' || (terrain[c] === 'forest' && kind[c] === KIND.free)) out[c] = 1
  }
  // A nursery's lamp room is a house; its yard has a rail.
  if (area.nursery) for (const c of nurseryCells(area.nursery).yard) out[c] = 0
  return { shut: out, laid: area.site.decor }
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

/** Every square seen from these. */
export function seenFrom(by: Screens, from: readonly number[]): Uint8Array {
  const out = new Uint8Array(N), r = HATCHERY.sight
  if (!from.length) return out
  const x0 = Math.min(...from.map(xOf)) - r, x1 = Math.max(...from.map(xOf)) + r, y0 = Math.min(...from.map(yOf)) - r, y1 = Math.max(...from.map(yOf)) + r
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cellOf(x, y)
    if (c >= 0 && sees(by, from, [c])) out[c] = 1
  }
  return out
}
