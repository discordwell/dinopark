/** R402: whose hand the areas' own ways down are drawn by. */
import { WAY_IDS, type WayBelow, type WayIn } from '../../../../core/data/waysIn.ts'
import { handA } from './a.ts'
import { plain } from './plain.ts'
import type { WayHand } from './seam.ts'

export { plain }
export const hand: WayHand = handA
/** The way and the rest of a piece's variant: ten to a way. */
export const signedWay = (variant: number): WayIn => WAY_IDS[(Math.floor(Math.max(0, variant) / 10) % 10) % WAY_IDS.length]!
/** The same for a piece of one that goes under the ground: the cable has none of these pieces. */
export const drawnWay = (variant: number): readonly [WayBelow, number] => { const way = signedWay(variant); return [way === 'cable' ? 'feed' : way, Math.max(0, variant) % 10] }
