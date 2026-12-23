// The gondola (R288): the hand it is drawn by, its inks by name, and its cable.
import { handB } from './b.ts'
import type { GondolaHand } from './seam.ts'

export const gondola: GondolaHand = handB
export { span, wayPast, type HungAt } from './cable.ts'
export { GONDOLA, type CabinLook, type GondolaHand, type LineInks } from './seam.ts'
/** The rules name a line's colours (src/core/data/gondola.ts LINE_INKS); these are they. */
export const lineInk = {
  red: '#ed4034', gold: '#ffb928', blue: '#2ec4c7', mint: '#94ebe3', cream: '#fff5d5', lime: '#a7cf39', orange: '#ff793a', sea: '#136372',
} as const
