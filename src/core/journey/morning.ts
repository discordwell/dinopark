/**
 * The morning after the night across the island (R339: "the morning after counts all four areas"): what each of its areas has to tell, from how
 * he left it (`Journey.past`) and the night's card. Pure.
 */
import type { EndingCard } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import type { NightReport } from '../frontback/morning.ts'
import { squareCells } from '../frontback/park.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { HeartId } from '../data/areas.ts'

export interface AreaMorning { readonly area: HeartId; readonly report: NightReport }

/** The building of an area nearest to where a man fell; -1 for the room the player sat in. */
function nearest(isle: Pick<Isle, 'areas'>, area: HeartId, at: Vec2 | null): number {
  let best = { id: -1, d: Infinity }
  if (at !== null) for (const b of areaOf(isle, area)?.site.buildings ?? []) for (const c of squareCells(b.corner, BUILDING_SIDE) ?? []) {
    const d = distance(cellCentreWorld(c as SiteCell, M), at)
    if (d < best.d) best = { id: b.id, d }
  }
  return best.id
}

/** One report an area, the landing's first: the men the cut took, and who fell on a road, are told of there. */
export function morningsOf(isle: Pick<Isle, 'areas'>, journey: Journey, card: EndingCard): readonly AreaMorning[] {
  const named = new Set(journey.past.flatMap((p) => p.fallen.map((f) => f.name)))
  const first = card.fates.filter((f) => f.fate === 'culled' || (f.fate === 'died' && !named.has(f.name)))
    .map((f) => ({ name: f.name, building: -1, ...(f.fate === 'culled' && f.shown === false ? { cut: true as const } : {}) }))
  return journey.past.map((p, i): AreaMorning => ({
    area: p.area,
    report: { ending: card.ending, broken: p.broken, dead: p.dead, fallen: [...(i === 0 ? first : []), ...p.fallen.map((f) => ({ name: f.name, building: nearest(isle, p.area, f.at) }))] },
  }))
}
