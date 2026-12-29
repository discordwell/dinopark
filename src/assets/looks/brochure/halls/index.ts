/** R354: the drawing of the areas' own keepers' halls (./seam.ts): the design model's, kept over the session's in all five when both stood on the page side by side (2026-12-24). */
import { HALL_IDS } from '../../../../core/data/halls.ts'
import type { Drawn } from './seam.ts'

export { handA as hall } from './a.ts'
/** The hall of a variant (its place in HALL_IDS; from there on it is a later zone's room, ./later). */
export const drawn = (variant: number): Drawn => HALL_IDS[variant] ?? 'hatchery'
