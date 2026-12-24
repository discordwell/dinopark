/** The walk before a pen in the pen's look (R350): what each piece of it is drawn like for the code it carries (core/data/corners.ts). */
import type { AssetName } from '../../../../contract/asset-names.ts'
import type { EntityView, Vec3 } from '../../../../contract/view.ts'
import { WEARS, readWear, wearCode } from '../../../../core/data/corners.ts'
import { define } from '../definition.ts'
import { Cut, instance } from '../ink.ts'
import type { LitDef } from '../lights.ts'
import { hand } from './hand.ts'
import { dressAt, type CornerHand } from './seam.ts'

export { dressAt, dressOf, stonesOfCode, type Dress, type Gable } from './seam.ts'
export { cornerWalk, stoneInk } from './walk.ts'

/** Who draws it; the art page can put another hand's pieces in their place (lookspage/corner). */
export const corner: CornerHand = { ...hand }

/** A stand, a parasol, a flag or a lamp of the walk's own says what it wears over this, clear of the night's faces on their banners (WALK_LAMP). */
export const WORN = 1000
/** And over their own variants: a themed tower (tower.ts), and a piece the player laid himself (garden/index.ts). */
export const TOWER_WEARS = 24
export const PIECE_WEARS = 1024
const STANDS: ReadonlySet<string> = new Set(['prop.ices', 'prop.parasol', 'prop.flags', 'prop.flowerbed'])
/** Whether a piece of the walk's own life wears its corner. */
export const isWorn = (asset: string): boolean => STANDS.has(asset)
/** What such a piece wears; null: as it comes. */
export const wornDress = (variant: number): ReturnType<typeof dressAt> => (variant > WORN && variant < WORN + WEARS ? dressAt(variant - WORN) : null)

/** The light of a corner's lamps on the ground at dusk, where their glass is coloured. */
export const wornLight = (wears: number): { readonly ink?: string } => { const light = dressAt(wears)?.light; return light ? { ink: light } : {} }

export const CORNER_PLANT: AssetName = 'corner.plant'
const FORMS = 5
/** What grows at one place of the walk's edge in a corner: something low, and here and there a bush. `k`: which of the square's eight places it is. */
export function cornerPlant(key: string, wears: number, at: Vec3, k: number, cell: number): EntityView[] {
  const w = readWear(wears)!, shows = wearCode({ ...w, fence: 0, sign: 0, ink: 0 }), n = (cell * 7 + k * 5) % 11, form = n === 3 || n === 8 ? 4 : n % 4
  if (n === 5) return []
  return [{ key: `${key}:${shows}:${form}`, asset: CORNER_PLANT, at, facing: (n * 1.7) % 6.28, clip: null, clipTime: 0, scale: form === 4 ? 0.9 + (n % 3) * 0.08 : 1 + (n % 3) * 0.12, length: null, tint: 'none', variant: shows * FORMS + form }]
}
export const cornerAssets: readonly LitDef[] = [define(CORNER_PLANT, (press, variant) => {
  const m = new Cut(press), d = dressAt(Math.floor(variant / FORMS))
  if (d) corner.plant(m, d, variant % FORMS)
  return instance(m.finish())
})]
