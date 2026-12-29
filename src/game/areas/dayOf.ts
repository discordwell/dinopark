/** The day's exhibits, walks and flowers for an area's site, as the zoo's day lays them (builder/dayPlan.ts), without the suburb round it. The ground's colours are the whole island's (isleGround.ts). */
import { serviceApproaches } from '../../assets/looks/brochure/index.ts'
import type { EntityView, ExhibitRecord, MeadowView } from '../../contract/view.ts'
import { H, W } from '../../core/frontback/park.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { penExhibits } from '../builder/exhibits.ts'
import { layoutKey, ownGround } from '../builder/dayPlan.ts'
import { islandForms } from '../builder/island.ts'
import { besideLife, isScatter } from '../builder/walkLife.ts'

const SITE = { width: W, height: H, cellWorldMetres: CELL_WORLD_METRES }
export interface AreaDay {
  readonly key: string
  readonly park: readonly EntityView[]
  readonly flowers: readonly EntityView[]
  readonly flags: readonly EntityView[]
}

export function areaDay(): (still: readonly EntityView[], pens: readonly ExhibitRecord[], meadow: MeadowView, all: readonly EntityView[]) => AreaDay {
  const groundOf = ownGround(SITE)
  const exhibitsOf = penExhibits()
  let last: AreaDay | null = null, from: { readonly still: readonly EntityView[]; readonly pens: readonly ExhibitRecord[]; readonly meadow: MeadowView } | null = null
  return (still, pens, meadow, all) => {
    // The same things in the same places, asked in every picture.
    if (last && from && from.pens === pens && from.meadow === meadow && from.still.length === still.length && still.every((e, i) => e === from!.still[i])) return last
    from = { still, pens, meadow }
    const day = groundOf(meadow), key = layoutKey(still, pens, meadow, day)
    if (last?.key === key) return last
    const plan = serviceApproaches(exhibitsOf(still, pens, all))
    const near = day.life.length === 0 ? plan : [...besideLife(plan.filter(isScatter), day.life), ...plan.filter((e) => !isScatter(e)), ...day.life.filter((e) => e.clip === null)]
    const { rides } = meadow, forms = islandForms(near)
    last = { key, park: rides?.clears(forms) ?? forms, flowers: day.flowers, flags: rides?.clears(day.flags) ?? day.flags }
    return last
  }
}
