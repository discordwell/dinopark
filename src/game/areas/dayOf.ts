/** The day's ground, exhibits, walks and flowers for an area's site, as the zoo's day lays them (builder/dayPlan.ts), without the suburb round it. */
import { groundFields, serviceApproaches } from '../../assets/looks/brochure/index.ts'
import type { EntityView, ExhibitRecord, MeadowView } from '../../contract/view.ts'
import type { AreaSpec } from '../../core/data/areas.ts'
import { H, W } from '../../core/frontback/park.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { penExhibits } from '../builder/exhibits.ts'
import { dayGround, islandForms } from '../builder/island.ts'
import { besideLife, isScatter } from '../builder/walkLife.ts'

const SITE = { width: W, height: H, cellWorldMetres: CELL_WORLD_METRES }
export type GroundField = ReturnType<typeof groundFields>
export interface AreaDay {
  readonly key: string
  readonly park: readonly EntityView[]
  readonly flowers: readonly EntityView[]
  readonly flags: readonly EntityView[]
  readonly field: GroundField
}

/** The soils of the ground's colour field (looks/brochure/fields.ts `soil`): a plain is dry grass, not a lawn. */
const SOIL = { meadow: 0, seed: 1, scrub: 2, shell: 3, ochre: 4 } as const
const DRY: Readonly<Record<number, number>> = { [SOIL.meadow]: SOIL.ochre, [SOIL.seed]: SOIL.scrub, [SOIL.scrub]: SOIL.ochre }
/** The cliffs are cold and windy: the darker grass, with the green showing through it (R275). */
const HIGH: Readonly<Record<number, number>> = { [SOIL.meadow]: SOIL.scrub, [SOIL.seed]: SOIL.meadow }

export function areaDay(land: AreaSpec['land']): (still: readonly EntityView[], pens: readonly ExhibitRecord[], meadow: MeadowView, all: readonly EntityView[]) => AreaDay {
  const groundOf = dayGround(SITE)
  const exhibitsOf = penExhibits()
  let field: { key: string; field: GroundField } | null = null
  let last: AreaDay | null = null
  return (still, pens, meadow, all) => {
    const day = groundOf(meadow)
    const key = `${still.map((e) => `${e.key}@${e.at.x},${e.at.z}:${e.variant ?? 0}`).join('|')}#${pens.map((p) => `${p.pen}:${p.x},${p.z}`).join('|')}#${day.life.length}:${day.flowers.length}`
    if (last?.key === key) return last
    const terrain = still.filter((e) => e.asset === 'ground.forest' || e.asset === 'ground.water' || e.asset === 'ground.ridge')
    const fieldKey = terrain.map((e) => `${e.asset}@${e.at.x},${e.at.z}`).join('|')
    if (field?.key !== fieldKey) {
      const made = groundFields(W, H, terrain)
      const soils = land === 'plain' ? DRY : land === 'cliff' || land === 'high' ? HIGH : null
      if (soils) for (let i = 3; i < made.data.length; i += 4) made.data[i] = soils[made.data[i]!] ?? made.data[i]!
      field = { key: fieldKey, field: made }
    }
    const plan = serviceApproaches(exhibitsOf(still, pens, all))
    const near = day.life.length === 0 ? plan : [...besideLife(plan.filter(isScatter), day.life), ...plan.filter((e) => !isScatter(e)), ...day.life.filter((e) => e.clip === null)]
    last = { key, park: islandForms(near), flowers: day.flowers, flags: day.flags, field: field.field }
    return last
  }
}
