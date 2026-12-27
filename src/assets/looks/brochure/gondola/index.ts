// The gondola (R288): its pieces, its inks by name, and its cable.
export { gondola } from './pieces.ts'
export { themeBoard } from './themed.ts'
export { run, span, wayPast, type HungAt } from './cable.ts'
export { GONDOLA, type CabinLook, type GondolaHand, type LineInks } from './seam.ts'
/** The rules name a line's colours (src/core/data/gondola.ts LINE_INKS); these are they. */
export const lineInk = {
  red: '#ed4034', gold: '#ffb928', blue: '#2ec4c7', mint: '#94ebe3', cream: '#fff5d5', lime: '#a7cf39', orange: '#ff793a', sea: '#136372',
} as const
