/** R402: whose hand the areas' own ways down are drawn by. */
import { WAY_IDS, type WayIn } from '../../../../core/data/waysIn.ts'
import { handA } from './a.ts'
import { plain } from './plain.ts'
import type { WayHand } from './seam.ts'

export { plain }
export const hand: WayHand = handA
/** The way and the rest of a piece's variant: ten to a way. */
export const drawnWay = (variant: number): readonly [WayIn, number] => [WAY_IDS[(Math.floor(Math.max(0, variant) / 10) % 10) % WAY_IDS.length]!, Math.max(0, variant) % 10]
