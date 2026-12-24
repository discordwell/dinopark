/** What a click would take up of what the player planted, said before it: the walk to a new pen had cut his hedge in two, and he saw it a day later (day-2, 2026-12-24). */
import type { SceneryKind } from '../data/scenery.ts'
import type { Laid } from '../frontback/actions.ts'
import type { FbPark } from '../frontback/park.ts'
import { cellOfSpot, spotsOf } from '../frontback/pieces.ts'
import { CUTS, YOUR_PLANTS } from './runWords.ts'

export interface Cut { readonly text: string; /** "your hedge and your flowers" */ readonly what: string; readonly cells: readonly number[] }
/** Null where nothing goes. `laid`: the ways the click lays, which are named where it is they that cut. */
export function cutBy(was: FbPark, now: FbPark, laid: Pick<Laid, 'path' | 'lane'>): Cut | null {
  if (!was.decor?.length || was.decor === now.decor) return null
  const stays = new Set(now.decor?.map((p) => p.id)), gone = was.decor.filter((p) => !stays.has(p.id))
  if (!gone.length) return null
  const cells = [...new Set(gone.flatMap((p) => (spotsOf(p) ?? []).map(cellOfSpot)))]
  const by = cells.some((c) => laid.path.includes(c)) ? 'walk' : cells.some((c) => laid.lane.includes(c)) ? 'lane' : 'self'
  const many = new Map<SceneryKind, number>()
  for (const p of gone) many.set(p.kind, (many.get(p.kind) ?? 0) + 1)
  const kinds = [...many].sort((a, b) => b[1] - a[1]).map(([k]) => k)
  return { text: CUTS[by](kinds), what: YOUR_PLANTS(kinds), cells }
}
