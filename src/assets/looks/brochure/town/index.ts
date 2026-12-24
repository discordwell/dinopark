// The town past its gate (R355): the hand that draws it. Two were made side by side; a look tool may ask for the other (`__townHand`), play never does.
import { handA } from './a.ts'
import { handB } from './b.ts'
import type { TownHand } from './seam.ts'

export const townHand: TownHand = (globalThis as { __townHand?: string }).__townHand === 'a' ? handA : handB
export type { TownHand } from './seam.ts'
