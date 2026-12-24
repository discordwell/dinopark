/** The walk before a pen in the pen's look (R350): what each piece of it is drawn like for the code it carries (core/data/corners.ts). */
import { WEARS, WORN } from '../../../../core/data/corners.ts'
import { PLANT_FORMS } from '../../../../core/view/cornerView.ts'
import { define } from '../definition.ts'
import { Cut, instance } from '../ink.ts'
import type { LitDef } from '../lights.ts'
import { stone, verge } from './ground.ts'
import { lamp, lampGlass } from './lamp.ts'
import { plant } from './plants.ts'
import { roof } from './roof.ts'
import { dressAt, type CornerHand } from './seam.ts'

export { dressAt, dressOf, stonesOfCode, type Dress, type Gable } from './seam.ts'
export { cornerWalk, stoneInk } from './walk.ts'

export const corner: CornerHand = { roof, lamp, lampGlass, plant, stone, verge }

/** What such a piece wears; null: as it comes. */
export const wornDress = (variant: number): ReturnType<typeof dressAt> => (variant > WORN && variant < WORN + WEARS ? dressAt(variant - WORN) : null)

/** The light of a corner's lamps on the ground at dusk, where their glass is coloured. */
export const wornLight = (wears: number): { readonly ink?: string } => { const light = dressAt(wears)?.light; return light ? { ink: light } : {} }

export const cornerAssets: readonly LitDef[] = [define('corner.plant', (press, variant) => {
  const m = new Cut(press), d = dressAt(Math.floor(variant / PLANT_FORMS))
  if (d) corner.plant(m, d, variant % PLANT_FORMS)
  return instance(m.finish())
})]
