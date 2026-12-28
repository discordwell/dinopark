/**
 * Where the breeds he has named stand painted (D390). day-7, 2026-12-27: "The nurse says the breed's name is painted on the door. Went to look for the door, could not
 * find it: the Lake House stands before it." So over the door of the nursery, or of the hatchery's egg hall, in the breed's colours; and where a house stands between it
 * and the view, as far along the ridge or as high over it as it takes to be read. Drawn only.
 */
import { BOARD, boardSize, type NameBoard, type Plank } from '../../assets/looks/brochure/areas/nameBoard.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { ROOF_SIGN, roofSignWide } from '../../assets/looks/brochure/island/arrival.ts'
import { natural } from '../../assets/looks/brochure/island/portraits.ts'
import type { Area, Breed } from '../../core/areas/state.ts'
import { NURSERY, heartOf } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { xOf, yOf, type Turn } from '../../core/frontback/park.ts'
import { YAW } from '../../core/frontback/meadow.ts'
import { COVERS, housesOf, isBehind, type House } from './behind.ts'
import { THE_BREED } from './breedWords.ts'

const DARK = '#231e37'

/** A breed as it is painted: of the colour all of them share, or of its kind's own, with what they wear at both ends. */
export function plankOf(b: Breed): Plank {
  const of = (trait: string): string[] => b.shows.flatMap(([t, c]) => (t === trait ? [c] : [])), [body, back] = of('coat') as Coat[], wears = of('marking')[0] as Exclude<Plank['wears'], null> | undefined
  return { text: THE_BREED(b.name), ground: body ? coatInk[body] : natural[b.species], mark: back ? coatInk[back] : DARK, wears: wears ?? null }
}

/** The house with the nurse's door in an area: its middle and its half side, metres of the site, and how it is turned; null where there is none. */
export function nurseHouse(area: Pick<Area, 'id' | 'nursery'>): { readonly x: number; readonly z: number; readonly half: number; readonly turn: Turn; readonly scale: number } | null {
  const n = area.nursery
  if (n) return { x: (xOf(n.corner) + NURSERY.side / 2) * M, z: (yOf(n.corner) + NURSERY.side / 2) * M, half: (NURSERY.side / 2) * M, turn: n.turn, scale: 0.97 }
  const p = heartOf(area).pieces.find((q) => q.what === 'incubator')
  return p ? { x: (p.x + p.w / 2) * M, z: (p.y + p.d / 2) * M, half: (p.w / 2) * M, turn: p.turn, scale: 1 } : null
}

/** What may stand before it: the area's houses but this one, and the names over the resorts' roofs. */
function before(area: Area, own: { readonly x: number; readonly z: number }): readonly House[] {
  const signs = area.resorts.flatMap((r): House[] => {
    if (r.name === undefined || r.given) return []
    const x = (xOf(r.corner) + r.side / 2) * M, z = (yOf(r.corner) + r.side / 2) * M, wide = roofSignWide(r.name) / 2, at = place({ x, z, turn: r.turn, scale: 1 }, 0, ROOF_SIGN.z), along = r.turn === 'north' || r.turn === 'south'
    return [{ x0: at.x - (along ? wide : 1), x1: at.x + (along ? wide : 1), z0: at.z - (along ? 1 : wide), z1: at.z + (along ? 1 : wide), high: ROOF_SIGN.top }]
  })
  return [...housesOf(area).filter((h) => !(h.x0 < own.x && own.x < h.x1 && h.z0 < own.z && own.z < h.z1)), ...signs]
}
/** A point of a house's own ground in the site's metres. */
const place = (h: { readonly x: number; readonly z: number; readonly turn: Turn; readonly scale: number }, x: number, z: number): { readonly x: number; readonly z: number } => {
  const s = Math.sin(YAW[h.turn]) * h.scale, c = Math.cos(YAW[h.turn]) * h.scale
  return { x: h.x + x * c + z * s, z: h.z - x * s + z * c }
}

/** Metres along the ridge and over it the board may stand from the middle of it, over the door first. */
const ALONG = [0, -8, 8, -16, 16] as const, UP = [0, 6, 12, 18, 24, 30] as const
/** How many of ten places on a board so placed, its corners among them, the houses hide. */
function hidden(houses: readonly House[], h: NonNullable<ReturnType<typeof nurseHouse>>, { planks, x, up }: NameBoard): number {
  const { wide, plank } = boardSize(planks), low = BOARD.foot + up, high = low + plank * planks.length
  let n = 0
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const y of [low, high]) { const at = place(h, x + (a * wide) / 2, BOARD.z); if (isBehind(houses, at.x, at.z, 2 * y * h.scale)) n++ }
  return n
}
export const hiddenOf = (area: Area, board: NameBoard): number => { const h = nurseHouse(area); return h ? hidden(before(area, h), h, board) : 0 }
/** The board over an area's nursery, for the breeds there are; null with none, or no such house. */
export function boardOf(area: Area, breeds: readonly Breed[]): NameBoard | null {
  const h = breeds.length ? nurseHouse(area) : null
  if (!h) return null
  const planks = breeds.map(plankOf), houses = before(area, h)
  let best: { readonly x: number; readonly up: number; readonly n: number } | null = null
  for (const up of UP) for (const x of ALONG) {
    const n = hidden(houses, h, { planks, x, up })
    if (n === 0) return { planks, x, up }
    if (!best || n < best.n) best = { x, up, n }
  }
  return { planks, x: best!.x, up: best!.up }
}
/** The middle of that board on the picture, as a place of the site's ground: whatever is as high up is seen over the ground so far behind it. */
export function boardAt(area: Area, breeds: readonly Breed[]): { readonly x: number; readonly z: number; readonly half: number } | null {
  const b = boardOf(area, breeds), h = nurseHouse(area)
  if (!b || !h) return null
  const { wide, plank } = boardSize(b.planks), at = place(h, b.x, BOARD.z), back = (BOARD.foot + b.up + (plank * b.planks.length) / 2) * COVERS
  return { x: at.x - back, z: at.z - back, half: wide * 0.75 }
}
