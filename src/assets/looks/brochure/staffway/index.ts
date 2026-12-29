/** The looks there are of the keepers' tunnels, and how an entity's variant names a piece of one. */
import { a } from './a.ts'
import { b } from './b.ts'
import { FROM, LIT, OVER, YARD, type Door, type Mouth, type Run, type Staffway } from './seam.ts'

export * from './seam.ts'

const LOOKS = { a, b } as const satisfies Record<string, Staffway>
export type StaffwayLook = keyof typeof LOOKS
export const STAFFWAY_LOOKS = Object.keys(LOOKS) as readonly StaffwayLook[]

/** Look, state and the piece's own number, in tenths of a thousand: a piece of a look is one variant of its asset. */
const code = (look: StaffwayLook, lit: Run['lit'], own: number): number => STAFFWAY_LOOKS.indexOf(look) * 1000 + LIT.indexOf(lit) * 100 + own
const read = (variant: number): { readonly look: Staffway; readonly lit: Run['lit']; readonly own: number } => ({ look: LOOKS[STAFFWAY_LOOKS[Math.floor(variant / 1000)] ?? 'a'], lit: LIT[Math.floor(variant / 100) % 10] ?? 'still', own: variant % 100 })

export const runVariant = (look: StaffwayLook, r: Run): number => code(look, r.lit, OVER.indexOf(r.over) * 16 + r.joins)
export const doorVariant = (look: StaffwayLook, d: Door): number => code(look, d.lit, FROM.indexOf(d.from))
export const mouthVariant = (look: StaffwayLook, d: Mouth): number => code(look, d.lit, YARD.indexOf(d.yard))

export const runOf = (variant: number): { readonly look: Staffway; readonly run: Run } => { const { look, lit, own } = read(variant); return { look, run: { joins: (own % 16) as Run['joins'], over: OVER[Math.floor(own / 16)] ?? 'grass', lit } } }
export const doorOf = (variant: number): { readonly look: Staffway; readonly door: Door } => { const { look, lit, own } = read(variant); return { look, door: { from: FROM[own] ?? 'behind', lit } } }
export const mouthOf = (variant: number): { readonly look: Staffway; readonly mouth: Mouth } => { const { look, lit, own } = read(variant); return { look, mouth: { yard: YARD[own] ?? 'front', lit } } }
