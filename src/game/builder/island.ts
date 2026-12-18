/**
 * Unit `park-screens`. The island the park stands on (art/land, brochure.md "The island"): the plan's
 * terrain with its river banks and forest edges formed, and flowers on the open meadow. The builder, the
 * console and the paper map draw the same pieces; the coast round them is laid with the way in (wayIn.ts).
 */
import { landForms, meadowPieces, scrubPieces } from '../../assets/looks/brochure/index.ts'
import type { EntityView, MeadowView } from '../../contract/view.ts'
import { cellAt } from '../../core/ids.ts'
import { besideLife, walkLife } from './walkLife.ts'

/** The plan's still entities with their shores and forest edges formed; a new array, keys kept. */
export const islandForms = (still: readonly EntityView[]): EntityView[] => landForms(still)

/**
 * The meadow's flowers and its low scrub (art/ground: flowering scrub, and shell with pale flowers toward the
 * coast) on the cells `meadow` leaves clear, seeded by the map, so the same park grows the same meadow.
 */
export function meadowFlowers(site: { readonly width: number; readonly height: number }, meadow: MeadowView): EntityView[] {
  const clear = new Set<number>(meadow.clear)
  const open = (i: number, j: number) => {
    const cell = cellAt(i, j)
    return cell !== null && clear.has(cell)
  }
  return [...meadowPieces(site.width, site.height, meadow.seed, open), ...scrubPieces(site.width, site.height, meadow.seed, open)]
}

/** What the day lays on the island: the meadow's flowers, and the life beside the walk they step aside for. */
export interface DayGround {
  readonly flowers: readonly EntityView[]
  readonly life: readonly EntityView[]
  /** The life's flags, which swing (`flutter`); the rest of the life is still. */
  readonly flags: readonly EntityView[]
}

const NOTHING: DayGround = { flowers: [], life: [], flags: [] }

/** The day's ground for a site, laid again only when the meadow or the walks across it change. */
export function dayGround(site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }): (meadow: MeadowView | undefined) => DayGround {
  let last: { key: string; ground: DayGround } | null = null
  return (meadow) => {
    if (!meadow) return NOTHING
    const key = `${meadow.seed}:${meadow.clear.join(',')}:${meadow.walks.map((w) => w.points.map((p) => `${p.x},${p.z}`).join(';')).join('|')}`
    if (last?.key !== key) {
      const life = walkLife(site, meadow).day
      last = { key, ground: { flowers: besideLife(meadowFlowers(site, meadow), life), life, flags: life.filter((e) => e.clip === 'flutter') } }
    }
    return last.ground
  }
}
