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

/**
 * One report an area, the landing's first: the men the cut took, and who fell on a road, are told of there. Whoever stood in the town and said his name is alive in the
 * morning as he is on the card (cardView.ts), whatever the cut's books make of him: day-4, 2026-12-26, "Reyes and Lindqvist stood before me under the lamp a minute ago,
 * ALIVE ... After that roll call this is the one sentence that must not be wrong."
 */
export function morningsOf(isle: Pick<Isle, 'areas'>, journey: Journey, card: EndingCard): readonly AreaMorning[] {
  const named = new Set(journey.past.flatMap((p) => p.fallen.map((f) => f.name)))
  const first = card.fates.filter((f) => card.there?.includes(f.member) !== true && (f.fate === 'culled' || (f.fate === 'died' && !named.has(f.name))))
    .map((f) => ({ name: f.name, building: -1, ...((at) => (at ? { road: at } : {}))(journey.fell?.find((x) => x.name === f.name)?.at), ...(f.fate === 'culled' && f.shown === false ? { cut: true as const } : {}) }))
  // R427: whoever fell is missed where it lived, wherever it fell: also on a range of an area the night did not go through.
  const fell = (area: HeartId, here: NightReport['dead']): NightReport['dead'] => (journey.hunters === undefined ? here : journey.hunters.fell.filter((h) => h.area === area).map((h) => ({ home: h.home, count: h.n })))
  const elsewhere = [...new Set(journey.hunters?.fell.map((h) => h.area))].filter((a) => !journey.past.some((p) => p.area === a) && areaOf(isle, a) !== undefined)
  return [...journey.past.map((p, i): AreaMorning => ({
    area: p.area,
    report: { ending: card.ending, broken: p.broken, dead: fell(p.area, p.dead), ...(p.seen ? { seen: p.seen } : {}), ...(p.held ? { held: p.held } : {}), ...(p.struck ? { struck: p.struck } : {}), fallen: [...(i === 0 ? first : []), ...p.fallen.map((f) => ({ name: f.name, building: nearest(isle, p.area, f.at) }))], ...(p.knows === undefined ? {} : { knows: p.knows }), ...((did) => (did.length === 0 ? {} : { did }))((journey.did ?? []).filter((d) => d.area === p.area).map((d) => d.what)) },
  })), ...elsewhere.map((area): AreaMorning => ({ area, report: { ending: card.ending, broken: [], dead: fell(area, []), fallen: [] } }))]
}

/** The dead of the whole night, for the first words of the morning, wherever they fell: "DANA is not named at all" (day-4), who had fallen in the second area. */
export const allTheFallen = (mornings: readonly AreaMorning[]): NightReport['fallen'] => mornings.flatMap((m) => m.report.fallen)
