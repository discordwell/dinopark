/** The pieces of the keepers' tunnels, and how an entity's variant names one. */
import { Cut, tile, type Press } from '../ink.ts'
import { DUG, FROM, YARD, type Door, type Dug, type Joins, type Mouth, type Quarter } from './seam.ts'

export * from './seam.ts'
export { cart, door, grate, mouth } from './ends.ts'
export { DEEP, bore, stairs, type Bore } from './bore.ts'

const quarter = (n: number): Quarter => (Math.floor(n) % 4) as Quarter
export const doorVariant = (d: Door): number => FROM.indexOf(d.from) + 10 * d.turn
export const doorOf = (variant: number): Door => { const v = Math.max(0, variant); return { from: FROM[v % 10] ?? 'behind', turn: quarter(v / 10) } }
export const mouthVariant = (d: Mouth): number => YARD.indexOf(d.yard) + 10 * d.turn
export const mouthOf = (variant: number): Mouth => { const v = Math.max(0, variant); return { yard: YARD[v % 10] ?? 'front', turn: quarter(v / 10) } }
export const boreVariant = (joins: Joins, turn: Quarter, pick: Quarter, dug: Dug, ends: boolean): number => joins + 16 * (turn + 4 * (pick + 4 * (DUG.indexOf(dug) + 3 * Number(ends))))
export const boreOf = (variant: number): { readonly joins: Joins; readonly turn: Quarter; readonly pick: Quarter; readonly dug: Dug; readonly ends: boolean } => {
  const v = Math.max(0, variant), n = Math.floor(v / 256)
  return { joins: (v % 16) as Joins, turn: quarter(v / 16), pick: quarter(v / 64), dug: DUG[n % 3] ?? 'there', ends: n >= 3 }
}
/** The way up from below to a door (0 to 9) or to an arch (from 100 on): the same numbers as theirs. */
export const stairsVariant = (up: 'door' | 'mouth', variant: number, dug: Dug): number => variant + (up === 'mouth' ? 100 : 0) + 1000 * DUG.indexOf(dug)

/** Where a piece shines of an evening: the middle of each patch of it that is cut in `tile.evening`, and how broad that is. */
export type Shine = readonly [x: number, y: number, z: number, r: number]
/** Patches nearer to one another than this, metres, are one light: the frame of one grating. */
const APART = 3.7
export function shinesOf(draw: (m: Cut) => void): readonly Shine[] {
  const m = new Cut({ night: false, stock: undefined } as unknown as Press), all: { x: number; y: number; z: number; n: number; r: number }[] = []
  draw(m)
  m.facets(([a, b, c], _, surface) => {
    if (Math.round(surface) !== tile.evening) return
    const [x, y, z] = [0, 1, 2].map((k) => (a[k]! + b[k]! + c[k]!) / 3) as [number, number, number], r = Math.max(Math.hypot(a[0] - x, a[2] - z), Math.hypot(b[0] - x, b[2] - z), Math.hypot(c[0] - x, c[2] - z))
    const near = all.find((q) => Math.hypot(q.x - x, q.y - y, q.z - z) < APART)
    if (!near) { all.push({ x, y, z, n: 1, r }); return }
    near.r = Math.max(near.r, r + Math.hypot(near.x - x, near.z - z)); near.x += (x - near.x) / ++near.n; near.y += (y - near.y) / near.n; near.z += (z - near.z) / near.n
  })
  return all.map(({ x, y, z, r }) => [x, y, z, r] as const)
}
