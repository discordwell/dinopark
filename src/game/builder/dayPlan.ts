/**
 * Unit `park-screens`. The park as the day draws it, from what stands (brochure.md "The island", "Day and
 * paper", and "Inside the fence"): each pen its animal's exhibit, the buildings on their courts and joined
 * to the roads and walks, the ground coloured by the forests, water and ridges near it, ridges cut level
 * where a walk or road crosses, the suburb round the zoo (art/zoo), and the open
 * meadow's flowers and scrub. The builder, the console and the paper map lay the same plan.
 */
import { groundFields, serviceApproaches } from '../../assets/looks/brochure/index.ts'
import { WORN, isWorn } from '../../core/data/corners.ts'
import type { EntityView, ExhibitRecord, MeadowView } from '../../contract/view.ts'
import { penExhibits } from './exhibits.ts'
import { dayGround, islandForms } from './island.ts'
import { besideLife, clearOf, isScatter } from './walkLife.ts'
import { hallOf, wayIn, type Site } from './wayIn.ts'

export type GroundField = ReturnType<typeof groundFields>

export interface DayPlan {
  /** Changes whenever anything in `park` does, for the still shadow pass. */
  readonly key: string
  /** The still scenery that casts the projected shadow: the formed terrain, the exhibits, the buildings on their courts, the walks and their life, the way in. */
  readonly park: readonly EntityView[]
  /** The suburb round the zoo, the flowers and scrub: one unshadowed layer. */
  readonly island: readonly EntityView[]
  /** The walk's flags, which swing. */
  readonly flags: readonly EntityView[]
  /** The ground's colour field, bound with `lookStock('builder').setGround` before each day camera draws. */
  readonly field: GroundField
}

/** The terrain that colours the ground: forest, water and ridge, by centre. */
const SHAPES_GROUND: ReadonlySet<string> = new Set(['ground.forest', 'ground.water', 'ground.ridge'])

type Ground = ReturnType<ReturnType<typeof dayGround>>
/** The day's own dressing of a site, less what stands where the player has laid something of his (R299). */
export function ownGround(site: Parameters<typeof dayGround>[0]): (meadow: MeadowView | undefined) => Ground {
  const laidBare = dayGround(site)
  let dressed: { of: Ground; wears: MeadowView['wears']; day: Ground } | null = null
  /** The walk's stands in what their corner wears (R350); it is in their keys, by which they are drawn again. */
  const groundOf = (meadow: MeadowView | undefined): Ground => {
    const bare = laidBare(meadow), wears = meadow?.wears
    if (!wears) return bare
    if (dressed?.of !== bare || dressed.wears !== wears) {
      const m = site.cellWorldMetres, as = (e: EntityView): EntityView => { const w = isWorn(e.asset) ? wears.get(Math.floor(e.at.z / m) * site.width + Math.floor(e.at.x / m)) : undefined; return w ? { ...e, key: `${e.key}:${w}`, variant: WORN + w } : e }
      const life = bare.life.map(as)
      dressed = { of: bare, wears, day: { flowers: bare.flowers, life, flags: life.filter((e) => e.clip === 'flutter') } }
    }
    return dressed.day
  }
  let stepped: { of: Ground; over: MeadowView["over"]; day: Ground } | null = null
  return (meadow) => {
    const own = groundOf(meadow), over = meadow?.over ?? []
    if (!over.length) return own
    if (stepped?.of !== own || stepped.over !== meadow!.over) stepped = { of: own, over, day: { flowers: clearOf(own.flowers, over), life: clearOf(own.life, over), flags: clearOf(own.flags, over) } }
    return stepped.day
  }
}
/** All that a site's still scenery is laid from: one key, one layout. */
export const layoutKey = (still: readonly EntityView[], pens: readonly ExhibitRecord[], meadow: MeadowView | undefined, day: Ground): string =>
  `${still.map((e) => `${e.key}@${e.at.x},${e.at.z}:${e.variant ?? 0}`).join('|')}#${pens.map((p) => `${p.pen}:${p.species}:${p.x},${p.z},${p.span}:${p.feeding?.x},${p.feeding?.z}:${p.look?.ground},${p.look?.plants}`).join('|')}#${day.life.length}:${day.flowers.length}:${meadow?.over?.length || meadow?.wears ? day.life.map((e) => e.key).join('|') : ''}${meadow?.rides ? `#${meadow.rides.key}` : ''}`

/**
 * Lays the day plan for a site, again only when what stands changes: `still` is the plan's still scenery
 * (splitStill's), `pens` each pen's exhibit record, `all` every entity (an exhibit keeps clear of the glass
 * and the keepers' hatches among them).
 */
export function dayPlanner(site: Site): (still: readonly EntityView[], pens: readonly ExhibitRecord[], meadow: MeadowView | undefined, all: readonly EntityView[]) => DayPlan {
  const groundOf = ownGround(site)
  const exhibitsOf = penExhibits()
  let field: { key: string; field: GroundField } | null = null
  let last: DayPlan | null = null
  return (still, pens, meadow, all) => {
    const day = groundOf(meadow), key = layoutKey(still, pens, meadow, day)
    if (last?.key === key) return last
    const terrain = still.filter((e) => SHAPES_GROUND.has(e.asset))
    const fieldKey = terrain.map((e) => `${e.asset}@${e.at.x},${e.at.z}`).join('|')
    if (field?.key !== fieldKey) field = { key: fieldKey, field: groundFields(site.width, site.height, terrain) }
    // The pens' exhibits in place of their plain floors, then the courts under the buildings and the joins of roads and walks.
    const plan = serviceApproaches(exhibitsOf(still, pens, all))
    // The meadow's scatter steps aside for the walk's life; ridges crossed by a walk or a road are cut (islandForms).
    const near = day.life.length === 0 ? plan : [...besideLife(plan.filter(isScatter), day.life), ...plan.filter((e) => !isScatter(e)), ...day.life.filter((e) => e.clip === null)]
    const ring = wayIn(site, hallOf(still))
    const clears = (all: readonly EntityView[]): readonly EntityView[] => meadow?.rides?.clears(all) ?? all
    last = {
      key,
      park: clears([...islandForms(near), ...ring.filter((e) => e.asset !== 'ground.suburb')]),
      island: [...ring.filter((e) => e.asset === 'ground.suburb'), ...day.flowers],
      flags: clears(day.flags),
      field: field.field,
    }
    return last
  }
}
