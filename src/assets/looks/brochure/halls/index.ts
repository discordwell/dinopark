/** R352: whose drawing of the areas' own halls is worn (./seam.ts). A look tool may ask for the other hand's by `globalThis.__hallHand` before the page draws (tools/look/hall-frames.ts). */
import { HALL_IDS } from '../../../../core/data/halls.ts'
import type { Drawn, HallHand } from './seam.ts'
import { handA } from './a.ts'
import { handB } from './b.ts'

const WORN: 'a' | 'b' = 'b'

export const hallHand = (): HallHand => (((globalThis as { __hallHand?: string }).__hallHand ?? WORN) === 'a' ? handA : handB)
/** The hall of a variant (its place in HALL_IDS); the first for one that has no art of its own. */
export const drawn = (variant: number): Drawn => { const id = HALL_IDS[variant]; return id === undefined || id === 'woods' || id === 'townroad' ? 'hatchery' : id }
